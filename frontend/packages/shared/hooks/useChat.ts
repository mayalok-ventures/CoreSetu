import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chatApi } from '../lib/api-client';
import { chatSocket } from '../lib/chat-socket';
import type { Conversation, Message } from '../types/chat';

/* ─── Conversations List ─── */
export function useConversations() {
    const queryClient = useQueryClient();
    const { data, isLoading, refetch } = useQuery({
        queryKey: ['conversations'],
        queryFn: async () => {
            const res = await chatApi.getConversations();
            return res.data;
        },
        staleTime: 10_000,
    });

    // Refresh on new messages
    useEffect(() => {
        const handler = () => { refetch(); };
        chatSocket.on('chat_message', handler);
        return () => { chatSocket.off('chat_message', handler); };
    }, [refetch]);

    return { conversations: data || [], isLoading, refetch };
}

/* ─── Messages for a Conversation ─── */
export function useMessages(conversationId: string | undefined) {
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);

    const { data, isLoading, refetch } = useQuery({
        queryKey: ['messages', conversationId, page],
        queryFn: async () => {
            if (!conversationId) return { messages: [], total: 0 };
            const res = await chatApi.getMessages(conversationId, page);
            return res.data;
        },
        enabled: !!conversationId,
        staleTime: 5_000,
    });

    // Optimistic send
    const sendMutation = useMutation({
        mutationFn: async (dto: Parameters<typeof chatApi.sendMessage>[1]) => {
            if (!conversationId) throw new Error('No conversation');
            const res = await chatApi.sendMessage(conversationId, dto);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
            queryClient.invalidateQueries({ queryKey: ['conversations'] });
        },
    });

    const loadMore = useCallback(() => {
        if (data && data.messages.length < data.total) {
            setPage(p => p + 1);
        }
    }, [data]);

    const messages = data?.messages || [];
    const total = data?.total || 0;
    const hasMore = messages.length < total;

    return {
        messages,
        total,
        isLoading,
        refetch,
        sendMessage: sendMutation.mutateAsync,
        isSending: sendMutation.isPending,
        hasMore,
        loadMore,
        page,
    };
}

/* ─── Chat WebSocket ─── */
export function useChatSocket(conversationId: string | undefined) {
    const queryClient = useQueryClient();
    const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
    const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
    const typingTimeouts = useRef<Map<string, NodeJS.Timeout>>(new Map());

    useEffect(() => {
        chatSocket.connect();
        return () => { /* keep connection alive across pages */ };
    }, []);

    useEffect(() => {
        if (!conversationId) return;

        chatSocket.joinConversation(conversationId);

        const onMessage = (data: any) => {
            if (data.conversationId === conversationId) {
                queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
            }
            queryClient.invalidateQueries({ queryKey: ['conversations'] });
        };

        const onTyping = (data: any) => {
            if (data.conversationId !== conversationId) return;
            if (data.isTyping) {
                setTypingUsers(prev => new Set(prev).add(data.userId));
                // Auto-clear after 5s
                const existing = typingTimeouts.current.get(data.userId);
                if (existing) clearTimeout(existing);
                typingTimeouts.current.set(data.userId, setTimeout(() => {
                    setTypingUsers(prev => {
                        const next = new Set(prev);
                        next.delete(data.userId);
                        return next;
                    });
                }, 5000));
            } else {
                setTypingUsers(prev => {
                    const next = new Set(prev);
                    next.delete(data.userId);
                    return next;
                });
            }
        };

        const onReadReceipt = (data: any) => {
            if (data.conversationId === conversationId) {
                queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
            }
        };

        const onEdited = (data: any) => {
            if (data.conversationId === conversationId) {
                queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
            }
        };

        const onDeleted = (data: any) => {
            if (data.conversationId === conversationId) {
                queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
            }
        };

        const onReaction = (data: any) => {
            if (data.conversationId === conversationId) {
                queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
            }
        };

        const onPinned = (data: any) => {
            if (data.conversationId === conversationId) {
                queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
            }
        };

        const onUserStatus = (data: any) => {
            if (data.status === 'online') {
                setOnlineUsers(prev => new Set(prev).add(data.userId));
            } else {
                setOnlineUsers(prev => {
                    const next = new Set(prev);
                    next.delete(data.userId);
                    return next;
                });
            }
        };

        chatSocket.on('chat_message', onMessage);
        chatSocket.on('typing_indicator', onTyping);
        chatSocket.on('read_receipt', onReadReceipt);
        chatSocket.on('message_edited', onEdited);
        chatSocket.on('message_deleted', onDeleted);
        chatSocket.on('reaction_updated', onReaction);
        chatSocket.on('message_pinned', onPinned);
        chatSocket.on('user_status', onUserStatus);

        return () => {
            chatSocket.leaveConversation(conversationId);
            chatSocket.off('chat_message', onMessage);
            chatSocket.off('typing_indicator', onTyping);
            chatSocket.off('read_receipt', onReadReceipt);
            chatSocket.off('message_edited', onEdited);
            chatSocket.off('message_deleted', onDeleted);
            chatSocket.off('reaction_updated', onReaction);
            chatSocket.off('message_pinned', onPinned);
            chatSocket.off('user_status', onUserStatus);
            typingTimeouts.current.forEach(t => clearTimeout(t));
        };
    }, [conversationId, queryClient]);

    return { typingUsers, onlineUsers };
}

/* ─── Typing Indicator Debounce ─── */
export function useTypingIndicator(conversationId: string | undefined) {
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const isTypingRef = useRef(false);

    const startTyping = useCallback(() => {
        if (!conversationId) return;
        if (!isTypingRef.current) {
            isTypingRef.current = true;
            chatSocket.typingStart(conversationId);
        }
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
            isTypingRef.current = false;
            chatSocket.typingStop(conversationId);
        }, 2000);
    }, [conversationId]);

    const stopTyping = useCallback(() => {
        if (!conversationId) return;
        if (isTypingRef.current) {
            isTypingRef.current = false;
            chatSocket.typingStop(conversationId);
        }
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
    }, [conversationId]);

    useEffect(() => {
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, []);

    return { startTyping, stopTyping };
}

/* ─── Message Mutations ─── */
export function useMessageMutations(conversationId: string | undefined) {
    const queryClient = useQueryClient();

    const invalidate = () => {
        queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };

    const editMessage = useMutation({
        mutationFn: async ({ messageId, content }: { messageId: string; content: string }) => {
            const res = await chatApi.editMessage(messageId, content);
            return res.data;
        },
        onSuccess: invalidate,
    });

    const deleteMessage = useMutation({
        mutationFn: async (messageId: string) => {
            await chatApi.deleteMessage(messageId);
        },
        onSuccess: invalidate,
    });

    const pinMessage = useMutation({
        mutationFn: async (messageId: string) => {
            const res = await chatApi.pinMessage(messageId);
            return res.data;
        },
        onSuccess: invalidate,
    });

    const reactToMessage = useMutation({
        mutationFn: async ({ messageId, emoji }: { messageId: string; emoji: string }) => {
            await chatApi.reactToMessage(messageId, emoji);
        },
        onSuccess: invalidate,
    });

    const forwardMessage = useMutation({
        mutationFn: async ({ messageId, toConversationId }: { messageId: string; toConversationId: string }) => {
            const res = await chatApi.forwardMessage(messageId, toConversationId);
            return res.data;
        },
        onSuccess: invalidate,
    });

    return {
        editMessage: editMessage.mutateAsync,
        deleteMessage: deleteMessage.mutateAsync,
        pinMessage: pinMessage.mutateAsync,
        reactToMessage: reactToMessage.mutateAsync,
        forwardMessage: forwardMessage.mutateAsync,
    };
}
