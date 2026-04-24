from datetime import timedelta

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from django.db.models import Count, F, Q
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import User
from apps.users.serializers import UserMiniSerializer

from .models import (
    AutoReply,
    Conversation,
    ConversationAnalytics,
    ConversationParticipant,
    Message,
    MessageRequest,
    MessagingPrivacy,
    Poll,
    SavedReply,
)
from .serializers import (
    AutoReplySerializer,
    ConversationAnalyticsSerializer,
    ConversationDetailSerializer,
    ConversationListSerializer,
    CreateConversationSerializer,
    MessageRequestSerializer,
    MessageSerializer,
    MessagingPrivacySerializer,
    PollSerializer,
    SavedReplySerializer,
    SendMessageSerializer,
)

ALLOWED_REACTIONS = ['👍', '✅', '🔖', '❓', '🎯']
EDIT_WINDOW_SECONDS = 15 * 60  # 15 minutes
MAX_HIRING_ROOM = 20


# ─── Helpers ─────────────────────────────────────────────────────────

def _get_participant(user, conversation):
    try:
        return ConversationParticipant.objects.get(conversation=conversation, user=user)
    except ConversationParticipant.DoesNotExist:
        return None


def _is_member(user, conversation):
    return ConversationParticipant.objects.filter(conversation=conversation, user=user).exists()


def _is_admin(user, conversation):
    return ConversationParticipant.objects.filter(
        conversation=conversation, user=user, role='admin',
    ).exists()


def _serialize_conversation_list(conversations, request):
    user = request.user
    result = []
    for c in conversations:
        participant = _get_participant(user, c)
        if participant and participant.is_archived:
            continue
        c._current_participant = participant
        # Calc unread
        last_read = participant.last_read_at if participant else None
        if last_read:
            unread = Message.objects.filter(
                conversation=c, created_at__gt=last_read,
            ).exclude(sender=user).count()
        else:
            unread = Message.objects.filter(conversation=c).exclude(sender=user).count()
        c._unread_count = unread
        result.append(c)
    return ConversationListSerializer(result, many=True, context={'request': request}).data


def _send_auto_reply(conversation, sender_id):
    if conversation.type != 'direct':
        return
    other = ConversationParticipant.objects.filter(
        conversation=conversation,
    ).exclude(user_id=sender_id).first()
    if not other:
        return
    try:
        auto_reply = AutoReply.objects.get(owner=other.user, is_active=True)
    except AutoReply.DoesNotExist:
        return
    if not auto_reply.message:
        return
    # Time window check
    if auto_reply.active_from and auto_reply.active_until:
        now = timezone.localtime()
        current_time = now.strftime('%H:%M')
        if auto_reply.active_from <= current_time <= auto_reply.active_until:
            return  # Within office hours, don't send
    Message.objects.create(
        conversation=conversation,
        sender=other.user,
        content=auto_reply.message,
        type='system',
        metadata={'autoReply': True},
    )
    conversation.last_message_text = auto_reply.message
    conversation.last_message_at = timezone.now()
    conversation.save(update_fields=['last_message_text', 'last_message_at'])


# ─── CONVERSATIONS ───────────────────────────────────────────────────


class ConversationListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CreateConversationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        conv_type = data.get('type', 'direct')
        member_ids = data['member_ids']

        # Direct chat: reuse existing
        if conv_type == 'direct':
            if len(member_ids) != 1:
                return Response(
                    {'detail': 'Direct chat requires exactly one other member'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            other_id = member_ids[0]
            existing = Conversation.objects.filter(
                type='direct',
                participants__user=request.user,
            ).filter(
                participants__user_id=other_id,
            ).annotate(
                member_count=Count('participants'),
            ).filter(member_count=2).first()

            if existing:
                return Response(
                    ConversationDetailSerializer(existing, context={'request': request}).data,
                )

        if conv_type == 'hiring_room' and len(member_ids) > MAX_HIRING_ROOM - 1:
            return Response(
                {'detail': f'Hiring Room cannot exceed {MAX_HIRING_ROOM} participants'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        conversation = Conversation.objects.create(
            type=conv_type,
            name=data.get('name', ''),
            description=data.get('description', ''),
            created_by=request.user,
        )

        # Add creator as admin
        ConversationParticipant.objects.create(
            conversation=conversation, user=request.user, role='admin',
        )
        # Add other members
        for mid in member_ids:
            if str(mid) != str(request.user.pk):
                try:
                    User.objects.get(pk=mid)
                    ConversationParticipant.objects.get_or_create(
                        conversation=conversation, user_id=mid,
                        defaults={'role': 'member'},
                    )
                except (User.DoesNotExist, ValueError):
                    pass

        conversation = Conversation.objects.prefetch_related(
            'participants__user',
        ).get(pk=conversation.pk)
        return Response(
            ConversationDetailSerializer(conversation, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    def get(self, request):
        conversations = Conversation.objects.filter(
            participants__user=request.user,
        ).prefetch_related(
            'participants__user',
        ).distinct().order_by('-last_message_at', '-created_at')

        data = _serialize_conversation_list(conversations, request)
        return Response(data)


class ConversationDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        try:
            conversation = Conversation.objects.prefetch_related(
                'participants__user',
            ).get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if not _is_member(request.user, conversation):
            return Response({'detail': 'You are not a member of this conversation'}, status=status.HTTP_403_FORBIDDEN)

        return Response(ConversationDetailSerializer(conversation, context={'request': request}).data)

    def put(self, request, id):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if not _is_admin(request.user, conversation):
            return Response({'detail': 'Only admins can update conversation'}, status=status.HTTP_403_FORBIDDEN)

        for field, attr in [('name', 'name'), ('description', 'description'),
                            ('avatar', 'avatar'), ('adminOnlyMessages', 'admin_only_messages')]:
            if field in request.data:
                setattr(conversation, attr, request.data[field])
        conversation.save()

        conversation = Conversation.objects.prefetch_related('participants__user').get(pk=id)
        return Response(ConversationDetailSerializer(conversation, context={'request': request}).data)

    def delete(self, request, id):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if conversation.created_by_id != request.user.pk:
            return Response({'detail': 'Only the creator can delete this conversation'}, status=status.HTTP_403_FORBIDDEN)

        Message.objects.filter(conversation=conversation).delete()
        conversation.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class LeaveConversationView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, id):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        ConversationParticipant.objects.filter(conversation=conversation, user=request.user).delete()

        if not ConversationParticipant.objects.filter(conversation=conversation).exists():
            Message.objects.filter(conversation=conversation).delete()
            conversation.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)


# ─── CONVERSATION PREFS ─────────────────────────────────────────────


class ToggleConversationPrefView(APIView):
    permission_classes = [IsAuthenticated]

    def _toggle(self, request, id, pref_field):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        participant = _get_participant(request.user, conversation)
        if not participant:
            return Response({'detail': 'Not a member'}, status=status.HTTP_403_FORBIDDEN)

        current = getattr(participant, pref_field)
        setattr(participant, pref_field, not current)
        participant.save(update_fields=[pref_field])
        return Response({pref_field: not current})


class PinConversationView(ToggleConversationPrefView):
    def post(self, request, id):
        return self._toggle(request, id, 'is_pinned')


class MuteConversationView(ToggleConversationPrefView):
    def post(self, request, id):
        return self._toggle(request, id, 'is_muted')


class StarConversationView(ToggleConversationPrefView):
    def post(self, request, id):
        return self._toggle(request, id, 'is_starred')


class ArchiveConversationView(ToggleConversationPrefView):
    def post(self, request, id):
        return self._toggle(request, id, 'is_archived')


# ─── PARTICIPANTS ────────────────────────────────────────────────────


class MemberView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id, memberId):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if conversation.type == 'direct':
            return Response({'detail': 'Cannot add members to direct chats'}, status=status.HTTP_400_BAD_REQUEST)
        if not _is_admin(request.user, conversation):
            return Response({'detail': 'Only admins can add members'}, status=status.HTTP_403_FORBIDDEN)

        member_count = ConversationParticipant.objects.filter(conversation=conversation).count()
        if conversation.type == 'hiring_room' and member_count >= MAX_HIRING_ROOM:
            return Response(
                {'detail': f'Hiring Room cannot exceed {MAX_HIRING_ROOM} participants'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if ConversationParticipant.objects.filter(conversation=conversation, user_id=memberId).exists():
            conversation = Conversation.objects.prefetch_related('participants__user').get(pk=id)
            return Response(ConversationDetailSerializer(conversation, context={'request': request}).data)

        ConversationParticipant.objects.create(
            conversation=conversation, user_id=memberId, role='member',
        )
        conversation = Conversation.objects.prefetch_related('participants__user').get(pk=id)
        return Response(ConversationDetailSerializer(conversation, context={'request': request}).data)

    def delete(self, request, id, memberId):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if conversation.type == 'direct':
            return Response({'detail': 'Cannot remove members from direct chats'}, status=status.HTTP_400_BAD_REQUEST)
        if not _is_admin(request.user, conversation):
            return Response({'detail': 'Only admins can remove members'}, status=status.HTTP_403_FORBIDDEN)

        ConversationParticipant.objects.filter(conversation=conversation, user_id=memberId).delete()
        conversation = Conversation.objects.prefetch_related('participants__user').get(pk=id)
        return Response(ConversationDetailSerializer(conversation, context={'request': request}).data)


class AddAdminView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        admin_id = request.data.get('adminId')
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if not _is_admin(request.user, conversation):
            return Response({'detail': 'Only admins can add other admins'}, status=status.HTTP_403_FORBIDDEN)

        try:
            participant = ConversationParticipant.objects.get(conversation=conversation, user_id=admin_id)
        except ConversationParticipant.DoesNotExist:
            return Response({'detail': 'User must be a member to become an admin'}, status=status.HTTP_403_FORBIDDEN)

        participant.role = 'admin'
        participant.save(update_fields=['role'])
        return Response({'message': 'Admin added successfully'})


class RemoveAdminView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, id, adminId):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if conversation.created_by_id != request.user.pk and str(request.user.pk) != str(adminId):
            return Response({'detail': 'Only creator can remove admins'}, status=status.HTTP_403_FORBIDDEN)

        ConversationParticipant.objects.filter(
            conversation=conversation, user_id=adminId,
        ).update(role='member')
        return Response({'message': 'Admin removed successfully'})


# ─── MESSAGES ────────────────────────────────────────────────────────


class MessageListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if not _is_member(request.user, conversation):
            return Response({'detail': 'You are not a member of this conversation'}, status=status.HTTP_403_FORBIDDEN)

        if conversation.admin_only_messages and not _is_admin(request.user, conversation):
            return Response({'detail': 'Only admins can send messages in this conversation'}, status=status.HTTP_403_FORBIDDEN)

        serializer = SendMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if data.get('type') == 'voice' and data.get('media_duration_seconds') and data['media_duration_seconds'] > 120:
            return Response({'detail': 'Voice messages cannot exceed 2 minutes'}, status=status.HTTP_400_BAD_REQUEST)

        message = Message.objects.create(
            conversation=conversation,
            sender=request.user,
            content=data.get('content', ''),
            type=data.get('type', 'text'),
            file_url=data.get('file_url', ''),
            file_name=data.get('file_name', ''),
            file_size=data.get('file_size'),
            metadata=data.get('metadata', {}),
            reply_to_id=data.get('reply_to_id'),
            media_thumbnail_url=data.get('media_thumbnail_url', ''),
            media_duration_seconds=data.get('media_duration_seconds'),
            link_url=data.get('link_url', ''),
            status='sent',
        )

        # Update conversation last message
        content = data.get('content', '')
        msg_type = data.get('type', 'text')
        last_text = content or {
            'image': '🖼 Image', 'file': '📄 File', 'voice': '🎤 Voice note',
            'post_share': '📌 Shared a post',
        }.get(msg_type, '')
        conversation.last_message_text = last_text[:500]
        conversation.last_message_at = timezone.now()
        conversation.save(update_fields=['last_message_text', 'last_message_at'])

        # Auto-reply check (fire and forget)
        try:
            _send_auto_reply(conversation, request.user.pk)
        except Exception:
            pass

        message = Message.objects.select_related('sender', 'reply_to__sender').get(pk=message.pk)
        message_data = MessageSerializer(message).data
        
        # Broadcast real-time event
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f'conversation_{conversation.id}',
            {
                'type': 'chat_message_event',
                'data': {
                    'message': message_data,
                    'conversationId': str(conversation.id)
                }
            }
        )
        
        return Response(message_data, status=status.HTTP_201_CREATED)

    def get(self, request, id):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if not _is_member(request.user, conversation):
            return Response({'detail': 'You are not a member of this conversation'}, status=status.HTTP_403_FORBIDDEN)

        # Mark delivered
        Message.objects.filter(
            conversation=conversation, status='sent',
        ).exclude(sender=request.user).update(status='delivered')

        page = int(request.query_params.get('page', 1))
        limit = int(request.query_params.get('limit', 50))
        offset = (page - 1) * limit

        qs = Message.objects.filter(
            conversation=conversation, is_sent=True,
        ).select_related('sender', 'reply_to__sender').order_by('-created_at')

        total = qs.count()
        messages = qs[offset:offset + limit]

        return Response({
            'messages': MessageSerializer(messages, many=True).data,
            'total': total,
        })


class PinnedMessagesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if not _is_member(request.user, conversation):
            return Response({'detail': 'You are not a member'}, status=status.HTTP_403_FORBIDDEN)

        messages = Message.objects.filter(
            conversation=conversation, is_pinned=True, is_sent=True,
        ).select_related('sender').order_by('-created_at')[:20]
        return Response(MessageSerializer(messages, many=True).data)


class SearchMessagesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        q = request.query_params.get('q', '')
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if not _is_member(request.user, conversation):
            return Response({'detail': 'You are not a member'}, status=status.HTTP_403_FORBIDDEN)

        messages = Message.objects.filter(
            conversation=conversation,
            content__icontains=q,
            is_deleted=False,
            is_sent=True,
        ).select_related('sender').order_by('-created_at')[:30]
        return Response(MessageSerializer(messages, many=True).data)


class SharedFilesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if not _is_member(request.user, conversation):
            return Response({'detail': 'You are not a member'}, status=status.HTTP_403_FORBIDDEN)

        messages = Message.objects.filter(
            conversation=conversation,
            type__in=['file', 'image', 'voice'],
            is_deleted=False,
            is_sent=True,
        ).select_related('sender').order_by('-created_at')[:50]
        return Response(MessageSerializer(messages, many=True).data)


# ─── MESSAGE ACTIONS ─────────────────────────────────────────────────


class MessageActionView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, id):
        try:
            message = Message.objects.get(pk=id)
        except (Message.DoesNotExist, ValueError):
            return Response({'detail': 'Message not found'}, status=status.HTTP_404_NOT_FOUND)

        if message.sender_id != request.user.pk:
            return Response({'detail': 'You can only edit your own messages'}, status=status.HTTP_403_FORBIDDEN)
        if message.type != 'text':
            return Response({'detail': 'You can only edit text messages'}, status=status.HTTP_400_BAD_REQUEST)
        if message.is_deleted:
            return Response({'detail': 'Cannot edit a deleted message'}, status=status.HTTP_400_BAD_REQUEST)

        elapsed = (timezone.now() - message.created_at).total_seconds()
        if elapsed > EDIT_WINDOW_SECONDS:
            return Response(
                {'detail': 'Edit window expired. Messages can only be edited within 15 minutes of sending.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        message.content = request.data.get('content', message.content)
        message.is_edited = True
        message.edited_at = timezone.now()
        message.save(update_fields=['content', 'is_edited', 'edited_at', 'updated_at'])

        message = Message.objects.select_related('sender').get(pk=id)
        message_data = MessageSerializer(message).data
        
        # Broadcast real-time event
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f'conversation_{message.conversation_id}',
            {
                'type': 'message_edited_event',
                'data': {
                    'message': message_data,
                    'conversationId': str(message.conversation_id)
                }
            }
        )
        
        return Response(message_data)

    def delete(self, request, id):
        try:
            message = Message.objects.get(pk=id)
        except (Message.DoesNotExist, ValueError):
            return Response({'detail': 'Message not found'}, status=status.HTTP_404_NOT_FOUND)

        if message.sender_id != request.user.pk:
            return Response({'detail': 'You can only delete your own messages'}, status=status.HTTP_403_FORBIDDEN)

        message.is_deleted = True
        message.deleted_at = timezone.now()
        message.deleted_by = request.user
        message.content = ''
        message.reactions = []
        message.save(update_fields=[
            'is_deleted', 'deleted_at', 'deleted_by', 'content', 'reactions', 'updated_at',
        ])
        
        # Broadcast real-time event
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f'conversation_{message.conversation_id}',
            {
                'type': 'message_deleted_event',
                'data': {
                    'messageId': str(id),
                    'conversationId': str(message.conversation_id)
                }
            }
        )
        
        return Response(status=status.HTTP_204_NO_CONTENT)


class PinMessageView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            message = Message.objects.get(pk=id)
        except (Message.DoesNotExist, ValueError):
            return Response({'detail': 'Message not found'}, status=status.HTTP_404_NOT_FOUND)

        try:
            conversation = Conversation.objects.get(pk=message.conversation_id)
        except Conversation.DoesNotExist:
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        is_admin = _is_admin(request.user, conversation)
        is_direct = conversation.type == 'direct'
        if not is_admin and not is_direct:
            return Response({'detail': 'Only admins can pin messages'}, status=status.HTTP_403_FORBIDDEN)

        message.is_pinned = not message.is_pinned
        message.save(update_fields=['is_pinned', 'updated_at'])
        
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f'conversation_{message.conversation_id}',
            {
                'type': 'message_pinned_event',
                'data': {
                    'messageId': str(id),
                    'isPinned': message.is_pinned,
                    'conversationId': str(message.conversation_id)
                }
            }
        )
        
        return Response({'isPinned': message.is_pinned})


class ReactToMessageView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        emoji = request.data.get('emoji', '')
        if emoji not in ALLOWED_REACTIONS:
            return Response(
                {'detail': f"Reaction '{emoji}' is not allowed on CoreSetu."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            message = Message.objects.get(pk=id)
        except (Message.DoesNotExist, ValueError):
            return Response({'detail': 'Message not found'}, status=status.HTTP_404_NOT_FOUND)

        user_id_str = str(request.user.pk)
        reactions = list(message.reactions or [])

        # Find existing reaction with same emoji from this user
        existing_idx = None
        for i, r in enumerate(reactions):
            if str(r.get('user')) == user_id_str and r.get('emoji') == emoji:
                existing_idx = i
                break

        if existing_idx is not None:
            reactions.pop(existing_idx)
        else:
            reactions.append({
                'user': user_id_str,
                'emoji': emoji,
                'createdAt': timezone.now().isoformat(),
            })

        message.reactions = reactions
        message.save(update_fields=['reactions', 'updated_at'])

        # Group reactions for response
        grouped = {}
        for r in reactions:
            e = r.get('emoji')
            if e not in grouped:
                grouped[e] = {'emoji': e, 'count': 0, 'reactedByMe': False, 'users': []}
            grouped[e]['count'] += 1
            if str(r.get('user')) == user_id_str:
                grouped[e]['reactedByMe'] = True
            if len(grouped[e]['users']) < 3:
                grouped[e]['users'].append(str(r.get('user')))

        reactions_list = list(grouped.values())
        
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f'conversation_{message.conversation_id}',
            {
                'type': 'reaction_updated_event',
                'data': {
                    'messageId': str(id),
                    'reactions': reactions_list,
                    'conversationId': str(message.conversation_id)
                }
            }
        )
        
        return Response({'reactions': reactions_list})


class ForwardMessageView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            original = Message.objects.select_related('sender').get(pk=id)
        except (Message.DoesNotExist, ValueError):
            return Response({'detail': 'Message not found'}, status=status.HTTP_404_NOT_FOUND)

        to_conversation_id = request.data.get('conversationId')
        try:
            to_conversation = Conversation.objects.get(pk=to_conversation_id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Target conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if not _is_member(request.user, to_conversation):
            return Response({'detail': 'You are not a member of the target conversation'}, status=status.HTTP_403_FORBIDDEN)

        sender_name = ''
        if original.sender:
            sender_name = original.sender.name or original.sender.email or 'Unknown'

        forwarded = Message.objects.create(
            conversation=to_conversation,
            sender=request.user,
            content=original.content,
            type=original.type,
            file_url=original.file_url,
            file_name=original.file_name,
            file_size=original.file_size,
            metadata={**(original.metadata or {}), 'forwarded': True, 'originalSender': sender_name},
            status='sent',
        )

        to_conversation.last_message_text = '↗️ Forwarded message'
        to_conversation.last_message_at = timezone.now()
        to_conversation.save(update_fields=['last_message_text', 'last_message_at'])

        forwarded = Message.objects.select_related('sender').get(pk=forwarded.pk)
        return Response(MessageSerializer(forwarded).data)


class MarkMessageReadView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request, id):
        try:
            message = Message.objects.get(pk=id)
        except (Message.DoesNotExist, ValueError):
            return Response({'detail': 'Message not found'}, status=status.HTTP_404_NOT_FOUND)

        if not _is_member(request.user, Conversation(pk=message.conversation_id)):
            # Quick check
            if not ConversationParticipant.objects.filter(
                conversation_id=message.conversation_id, user=request.user,
            ).exists():
                return Response({'detail': 'Not a member'}, status=status.HTTP_403_FORBIDDEN)

        user_id_str = str(request.user.pk)
        read_receipts = list(message.read_receipts or [])
        already_read = any(str(r.get('user')) == user_id_str for r in read_receipts)
        if not already_read:
            read_receipts.append({'user': user_id_str, 'readAt': timezone.now().isoformat()})
            message.read_receipts = read_receipts
            message.status = 'read'
            message.save(update_fields=['read_receipts', 'status', 'updated_at'])

            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                f'conversation_{message.conversation_id}',
                {
                    'type': 'read_event',
                    'data': {
                        'readerId': user_id_str,
                        'messageId': str(id),
                        'conversationId': str(message.conversation_id)
                    }
                }
            )

        return Response({'success': True})


class UnreadCountView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        if not ConversationParticipant.objects.filter(
            conversation_id=id, user=request.user,
        ).exists():
            return Response({'detail': 'Not a member'}, status=status.HTTP_403_FORBIDDEN)

        user_id_str = str(request.user.pk)
        count = Message.objects.filter(
            conversation_id=id, is_sent=True,
        ).exclude(sender=request.user).exclude(
            read_receipts__contains=[{'user': user_id_str}],
        ).count()
        return Response({'count': count})


class MarkConversationReadView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request, id):
        try:
            participant = ConversationParticipant.objects.get(
                conversation_id=id, user=request.user,
            )
        except ConversationParticipant.DoesNotExist:
            return Response({'detail': 'Not a member'}, status=status.HTTP_403_FORBIDDEN)

        now = timezone.now()
        user_id_str = str(request.user.pk)

        # Update all unread messages
        unread_messages = Message.objects.filter(
            conversation_id=id, is_sent=True,
        ).exclude(sender=request.user)

        for msg in unread_messages:
            read_receipts = list(msg.read_receipts or [])
            already_read = any(str(r.get('user')) == user_id_str for r in read_receipts)
            if not already_read:
                read_receipts.append({'user': user_id_str, 'readAt': now.isoformat()})
                msg.read_receipts = read_receipts
                msg.status = 'read'
                msg.save(update_fields=['read_receipts', 'status', 'updated_at'])

        participant.last_read_at = now
        participant.save(update_fields=['last_read_at'])
        return Response({'success': True})


# ─── MESSAGE REQUESTS ────────────────────────────────────────────────


class MessageRequestListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        requests_qs = MessageRequest.objects.filter(
            to_user=request.user, status='pending',
        ).select_related('from_user').order_by('-created_at')
        return Response(MessageRequestSerializer(requests_qs, many=True).data)

    def post(self, request):
        to_user_id = request.data.get('toUserId')
        message = request.data.get('message', '')

        # Spam check
        recent_declined = MessageRequest.objects.filter(
            from_user=request.user,
            status='declined',
            created_at__gte=timezone.now() - timedelta(hours=24),
        ).count()
        if recent_declined >= 5:
            return Response(
                {'detail': 'You have sent too many declined requests. Your account is under review.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        existing = MessageRequest.objects.filter(
            from_user=request.user, to_user_id=to_user_id, status='pending',
        ).first()
        if existing:
            return Response({'detail': 'A pending request already exists'}, status=status.HTTP_400_BAD_REQUEST)

        msg_request = MessageRequest.objects.create(
            from_user=request.user,
            to_user_id=to_user_id,
            initial_message=message,
        )
        msg_request = MessageRequest.objects.select_related('from_user').get(pk=msg_request.pk)
        return Response(MessageRequestSerializer(msg_request).data, status=status.HTTP_201_CREATED)


class AcceptMessageRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            msg_request = MessageRequest.objects.get(pk=id)
        except (MessageRequest.DoesNotExist, ValueError):
            return Response({'detail': 'Request not found'}, status=status.HTTP_404_NOT_FOUND)

        if msg_request.to_user_id != request.user.pk:
            return Response({'detail': 'Not your request'}, status=status.HTTP_403_FORBIDDEN)

        msg_request.status = 'accepted'
        msg_request.resolved_at = timezone.now()
        msg_request.save(update_fields=['status', 'resolved_at', 'updated_at'])

        # Create conversation and send initial message
        conversation = Conversation.objects.create(
            type='direct', created_by=request.user,
        )
        ConversationParticipant.objects.create(
            conversation=conversation, user=request.user, role='admin',
        )
        ConversationParticipant.objects.create(
            conversation=conversation, user=msg_request.from_user, role='member',
        )
        Message.objects.create(
            conversation=conversation,
            sender=msg_request.from_user,
            content=msg_request.initial_message,
            type='text',
        )
        conversation.last_message_text = msg_request.initial_message[:500]
        conversation.last_message_at = timezone.now()
        conversation.save(update_fields=['last_message_text', 'last_message_at'])

        conversation = Conversation.objects.prefetch_related('participants__user').get(pk=conversation.pk)
        return Response(ConversationDetailSerializer(conversation, context={'request': request}).data)


class DeclineMessageRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            msg_request = MessageRequest.objects.get(pk=id)
        except (MessageRequest.DoesNotExist, ValueError):
            return Response({'detail': 'Request not found'}, status=status.HTTP_404_NOT_FOUND)

        if msg_request.to_user_id != request.user.pk:
            return Response({'detail': 'Not your request'}, status=status.HTTP_403_FORBIDDEN)

        msg_request.status = 'declined'
        msg_request.resolved_at = timezone.now()
        msg_request.save(update_fields=['status', 'resolved_at', 'updated_at'])
        return Response(status=status.HTTP_204_NO_CONTENT)


class BlockMessageRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            msg_request = MessageRequest.objects.get(pk=id)
        except (MessageRequest.DoesNotExist, ValueError):
            return Response({'detail': 'Request not found'}, status=status.HTTP_404_NOT_FOUND)

        if msg_request.to_user_id != request.user.pk:
            return Response({'detail': 'Not your request'}, status=status.HTTP_403_FORBIDDEN)

        msg_request.status = 'blocked'
        msg_request.resolved_at = timezone.now()
        msg_request.save(update_fields=['status', 'resolved_at', 'updated_at'])
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─── POLLS ───────────────────────────────────────────────────────────


class PollListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            conversation = Conversation.objects.get(pk=id)
        except (Conversation.DoesNotExist, ValueError):
            return Response({'detail': 'Conversation not found'}, status=status.HTTP_404_NOT_FOUND)

        if conversation.type != 'hiring_room':
            return Response({'detail': 'Polls are only available in Hiring Rooms'}, status=status.HTTP_403_FORBIDDEN)

        question = request.data.get('question', '')
        options = request.data.get('options', [])

        poll = Poll.objects.create(
            conversation=conversation,
            created_by=request.user,
            question=question,
            options=[{'id': str(i), 'text': text, 'votes': []} for i, text in enumerate(options)],
        )
        return Response(PollSerializer(poll, context={'request': request}).data, status=status.HTTP_201_CREATED)

    def get(self, request, id):
        if not ConversationParticipant.objects.filter(
            conversation_id=id, user=request.user,
        ).exists():
            return Response({'detail': 'Not a member'}, status=status.HTTP_403_FORBIDDEN)

        polls = Poll.objects.filter(conversation_id=id).order_by('-created_at')
        return Response(PollSerializer(polls, many=True, context={'request': request}).data)


class PollVoteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            poll = Poll.objects.get(pk=id)
        except (Poll.DoesNotExist, ValueError):
            return Response({'detail': 'Poll not found'}, status=status.HTTP_404_NOT_FOUND)

        if poll.is_closed:
            return Response({'detail': 'This poll is closed'}, status=status.HTTP_403_FORBIDDEN)

        option_id = request.data.get('optionId', '')
        user_id_str = str(request.user.pk)
        options = list(poll.options or [])

        # Remove previous vote
        for opt in options:
            votes = [str(v) for v in opt.get('votes', [])]
            if user_id_str in votes:
                votes.remove(user_id_str)
                opt['votes'] = votes

        # Add new vote
        target = None
        for opt in options:
            if str(opt.get('id')) == option_id:
                target = opt
                break
        if not target:
            return Response({'detail': 'Option not found'}, status=status.HTTP_404_NOT_FOUND)

        target['votes'] = list(target.get('votes', [])) + [user_id_str]
        poll.options = options
        poll.save(update_fields=['options'])

        # Return all polls for this conversation
        polls = Poll.objects.filter(conversation=poll.conversation).order_by('-created_at')
        return Response(PollSerializer(polls, many=True, context={'request': request}).data)


class PollCloseView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        try:
            poll = Poll.objects.get(pk=id)
        except (Poll.DoesNotExist, ValueError):
            return Response({'detail': 'Poll not found'}, status=status.HTTP_404_NOT_FOUND)

        if poll.created_by_id != request.user.pk:
            return Response({'detail': 'Only the poll creator can close it'}, status=status.HTTP_403_FORBIDDEN)

        poll.is_closed = True
        poll.save(update_fields=['is_closed'])
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─── SAVED REPLIES ───────────────────────────────────────────────────


class SavedReplyListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        replies = SavedReply.objects.filter(owner=request.user).order_by('-created_at')
        return Response(SavedReplySerializer(replies, many=True).data)

    def post(self, request):
        title = request.data.get('title', '')
        body = request.data.get('body', '')
        reply = SavedReply.objects.create(owner=request.user, title=title, body=body)
        return Response(SavedReplySerializer(reply).data, status=status.HTTP_201_CREATED)


class SavedReplyDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, id):
        try:
            reply = SavedReply.objects.get(pk=id, owner=request.user)
        except (SavedReply.DoesNotExist, ValueError):
            return Response({'detail': 'Saved reply not found'}, status=status.HTTP_404_NOT_FOUND)

        reply.title = request.data.get('title', reply.title)
        reply.body = request.data.get('body', reply.body)
        reply.save()
        return Response(SavedReplySerializer(reply).data)

    def delete(self, request, id):
        deleted, _ = SavedReply.objects.filter(pk=id, owner=request.user).delete()
        if not deleted:
            return Response({'detail': 'Saved reply not found'}, status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─── AUTO REPLY ──────────────────────────────────────────────────────


class AutoReplyView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            auto_reply = AutoReply.objects.get(owner=request.user)
            return Response(AutoReplySerializer(auto_reply).data)
        except AutoReply.DoesNotExist:
            return Response({
                'isActive': False, 'message': '',
                'activeFrom': None, 'activeUntil': None,
            })

    def put(self, request):
        auto_reply, _ = AutoReply.objects.update_or_create(
            owner=request.user,
            defaults={
                'is_active': request.data.get('isActive', False),
                'message': request.data.get('message', ''),
                'active_from': request.data.get('activeFrom', ''),
                'active_until': request.data.get('activeUntil', ''),
            },
        )
        return Response(AutoReplySerializer(auto_reply).data)

    def delete(self, request):
        AutoReply.objects.filter(owner=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─── PRIVACY ─────────────────────────────────────────────────────────


class PrivacyView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            privacy = MessagingPrivacy.objects.get(user=request.user)
            return Response(MessagingPrivacySerializer(privacy).data)
        except MessagingPrivacy.DoesNotExist:
            return Response({
                'whoCanMessage': 'everyone',
                'showActiveStatus': True,
                'showReadReceipts': True,
            })

    def put(self, request):
        privacy, _ = MessagingPrivacy.objects.update_or_create(
            user=request.user,
            defaults={
                'who_can_message': request.data.get('whoCanMessage', 'everyone'),
                'show_active_status': request.data.get('showActiveStatus', True),
                'show_read_receipts': request.data.get('showReadReceipts', True),
            },
        )
        return Response(MessagingPrivacySerializer(privacy).data)


# ─── ANALYTICS ───────────────────────────────────────────────────────


class AnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        analytics, _ = ConversationAnalytics.objects.get_or_create(user=request.user)
        return Response(ConversationAnalyticsSerializer(analytics).data)
