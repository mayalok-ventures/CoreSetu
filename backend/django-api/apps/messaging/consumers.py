import json

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer


class ChatConsumer(AsyncJsonWebsocketConsumer):

    async def connect(self):
        user = self.scope.get('user')
        if not user or user.is_anonymous:
            await self.close()
            return

        self.user = user
        self.user_group = f'user_{user.pk}'

        # Join personal group for direct notifications
        await self.channel_layer.group_add(self.user_group, self.channel_name)

        # Join groups for every conversation the user belongs to
        self.conversation_groups = []
        conversation_ids = await self._get_conversation_ids()
        for cid in conversation_ids:
            group = f'conversation_{cid}'
            await self.channel_layer.group_add(group, self.channel_name)
            self.conversation_groups.append(group)

        await self.accept()
        
        # Broadcast online status
        for group in self.conversation_groups:
            await self.channel_layer.group_send(group, {
                'type': 'user_status_event',
                'data': {
                    'userId': str(self.user.pk),
                    'status': 'online'
                }
            })

    async def disconnect(self, close_code):
        if hasattr(self, 'user_group'):
            await self.channel_layer.group_discard(self.user_group, self.channel_name)

        for group in getattr(self, 'conversation_groups', []):
            await self.channel_layer.group_discard(group, self.channel_name)
            # Broadcast offline
            if hasattr(self, 'user'):
                await self.channel_layer.group_send(group, {
                    'type': 'user_status_event',
                    'data': {
                        'userId': str(self.user.pk),
                        'status': 'offline'
                    }
                })

    async def receive_json(self, content, **kwargs):
        event_type = content.get('type')

        if event_type == 'typing_start':
            conversation_id = content.get('conversationId')
            if conversation_id:
                await self.channel_layer.group_send(
                    f'conversation_{conversation_id}',
                    {
                        'type': 'typing_event',
                        'data': {
                            'userId': str(self.user.pk),
                            'isTyping': True,
                            'conversationId': str(conversation_id),
                        }
                    },
                )
        elif event_type == 'typing_stop':
            conversation_id = content.get('conversationId')
            if conversation_id:
                await self.channel_layer.group_send(
                    f'conversation_{conversation_id}',
                    {
                        'type': 'typing_event',
                        'data': {
                            'userId': str(self.user.pk),
                            'isTyping': False,
                            'conversationId': str(conversation_id),
                        }
                    },
                )
        elif event_type == 'read_receipt':
            conversation_id = content.get('conversationId')
            message_id = content.get('messageId')
            if conversation_id and message_id:
                await self.channel_layer.group_send(
                    f'conversation_{conversation_id}',
                    {
                        'type': 'read_event',
                        'data': {
                            'readerId': str(self.user.pk),
                            'messageId': str(message_id),
                            'conversationId': str(conversation_id),
                        }
                    },
                )
        elif event_type == 'join_conversation':
            conversation_id = content.get('conversationId')
            if conversation_id:
                group = f'conversation_{conversation_id}'
                await self.channel_layer.group_add(group, self.channel_name)
                if group not in self.conversation_groups:
                    self.conversation_groups.append(group)
        elif event_type == 'leave_conversation':
            conversation_id = content.get('conversationId')
            if conversation_id:
                group = f'conversation_{conversation_id}'
                await self.channel_layer.group_discard(group, self.channel_name)
                if group in self.conversation_groups:
                    self.conversation_groups.remove(group)

    # ─── Event handlers (called by channel layer group_send) ───

    async def chat_message_event(self, event):
        await self.send_json({
            'type': 'chat_message',
            **event['data']
        })

    async def typing_event(self, event):
        data = event['data']
        if data.get('userId') != str(self.user.pk):
            await self.send_json({
                'type': 'typing_indicator',
                **data
            })

    async def read_event(self, event):
        data = event['data']
        if data.get('readerId') != str(self.user.pk):
            await self.send_json({
                'type': 'read_receipt',
                **data
            })
            
    async def message_edited_event(self, event):
        await self.send_json({
            'type': 'message_edited',
            **event['data']
        })

    async def message_deleted_event(self, event):
        await self.send_json({
            'type': 'message_deleted',
            **event['data']
        })

    async def reaction_updated_event(self, event):
        await self.send_json({
            'type': 'reaction_updated',
            **event['data']
        })

    async def message_pinned_event(self, event):
        await self.send_json({
            'type': 'message_pinned',
            **event['data']
        })

    async def user_status_event(self, event):
        data = event['data']
        if data.get('userId') != str(self.user.pk):
            await self.send_json({
                'type': 'user_status',
                **data
            })

    # ─── Helpers ───

    @database_sync_to_async
    def _get_conversation_ids(self):
        from .models import ConversationParticipant
        return list(
            ConversationParticipant.objects.filter(
                user=self.user,
            ).values_list('conversation_id', flat=True)
        )
