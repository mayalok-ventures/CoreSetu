/* ─── Enums & Constants ─── */
export type MessageType = 'text' | 'image' | 'file' | 'post_share' | 'voice' | 'link_preview' | 'system';
export type ConversationType = 'direct' | 'community' | 'hiring_room';
export type ParticipantRole = 'member' | 'admin';
export type MessageRequestStatus = 'pending' | 'accepted' | 'declined' | 'blocked';
export type PrivacyOption = 'everyone' | 'connections' | 'verified_recruiters' | 'nobody';

export const ALLOWED_REACTIONS = ['👍', '✅', '🔖', '❓', '🎯'] as const;
export type AllowedReaction = typeof ALLOWED_REACTIONS[number];

/* ─── User Mini ─── */
export interface ChatUser {
    id: string;
    email: string;
    name?: string;
    username?: string;
    avatar?: string;
    trustLevel?: 'silver' | 'gold' | 'apex';
    trustScore?: number;
    headline?: string;
    profileType?: string;
}

/* ─── Reactions ─── */
export interface ReactionGroup {
    emoji: AllowedReaction;
    count: number;
    reactedByMe: boolean;
    users: string[];
}

/* ─── Reply-To ─── */
export interface ReplyToMessage {
    id: string;
    senderName: string;
    bodyPreview: string;
    messageType: MessageType;
}

/* ─── Message ─── */
export interface Message {
    id: string;
    conversation: string;
    sender: ChatUser;
    content: string | null;
    type: MessageType;
    fileUrl?: string;
    fileName?: string;
    fileSize?: number;
    mediaThumbnailUrl?: string;
    mediaDurationSeconds?: number;
    voiceTranscript?: string;
    linkUrl?: string;
    linkTitle?: string;
    linkDescription?: string;
    linkImageUrl?: string;
    replyTo?: ReplyToMessage | null;
    reactions?: ReactionGroup[];
    readReceipts?: { user: string; readAt: string }[];
    metadata?: Record<string, any>;
    status?: 'sent' | 'delivered' | 'read';
    isEdited?: boolean;
    editedAt?: string;
    isDeleted?: boolean;
    isPinned?: boolean;
    isScheduled?: boolean;
    scheduledFor?: string;
    isSent?: boolean;
    createdAt: string;
    updatedAt: string;
}

/* ─── Conversation ─── */
export interface Conversation {
    id: string;
    type: ConversationType;
    name?: string;
    description?: string;
    avatar?: string;
    members: ChatUser[];
    admins: ChatUser[];
    createdBy?: string;
    lastMessageText?: string;
    lastMessageAt?: string;
    adminOnlyMessages?: boolean;
    unreadCount?: number;
    isPinned?: boolean;
    isMuted?: boolean;
    isStarred?: boolean;
    isArchived?: boolean;
    createdAt: string;
    updatedAt: string;
}

/* ─── Message Request ─── */
export interface MessageRequest {
    id: string;
    fromUser: ChatUser;
    initialMessage: string;
    status: MessageRequestStatus;
    createdAt: string;
}

/* ─── Poll ─── */
export interface PollOption {
    id: string;
    text: string;
    voteCount: number;
    votePercentage: number;
    votedByMe: boolean;
}

export interface Poll {
    id: string;
    question: string;
    options: PollOption[];
    isClosed: boolean;
    totalVotes: number;
    myVoteOptionId: string | null;
    createdAt: string;
}

/* ─── Saved Reply ─── */
export interface SavedReply {
    id: string;
    title: string;
    body: string;
    createdAt: string;
}

/* ─── Privacy ─── */
export interface MessagingPrivacy {
    whoCanMessage: PrivacyOption;
    showActiveStatus: boolean;
    showReadReceipts: boolean;
}

/* ─── Auto Reply ─── */
export interface AutoReplyConfig {
    isActive: boolean;
    message: string;
    activeFrom?: string;
    activeUntil?: string;
}

/* ─── Analytics ─── */
export interface MessagingAnalytics {
    avgResponseTimeMinutes: number;
    totalConversations: number;
    messagesSentThisWeek: number;
    messagesReceivedThisWeek: number;
}

/* ─── Response Envelopes ─── */
export interface MessagesResponse {
    messages: Message[];
    total: number;
}

/* ─── WebSocket Event Types ─── */
export type WSEventType =
    | 'chat_message'
    | 'typing_indicator'
    | 'read_receipt'
    | 'user_status'
    | 'message_edited'
    | 'message_deleted'
    | 'message_pinned'
    | 'reaction_updated'
    | 'joined_conversation'
    | 'error';
