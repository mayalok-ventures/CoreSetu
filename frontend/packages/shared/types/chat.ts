export interface ChatUser {
    id: string;
    email: string;
    name?: string;
    avatar?: string;
}

export interface Conversation {
    id: string;
    type: 'direct' | 'community';
    name?: string;
    description?: string;
    avatar?: string;
    members: ChatUser[];
    admins: ChatUser[];
    createdBy?: string;
    lastMessageText?: string;
    lastMessageAt?: string;
    adminOnlyMessages?: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface Message {
    id: string;
    conversation: string;
    sender: ChatUser;
    content: string;
    type: 'text' | 'image' | 'file';
    fileUrl?: string;
    fileName?: string;
    fileSize?: number;
    status?: 'sent' | 'delivered' | 'read';
    isEdited?: boolean;
    editedAt?: string;
    isDeleted?: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface MessagesResponse {
    messages: Message[];
    total: number;
}
