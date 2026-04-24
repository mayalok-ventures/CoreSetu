const getWsURL = (): string => {
    if (typeof window === 'undefined') return '';
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    // Django Channels endpoint
    return apiUrl.replace(/^http/, 'ws').replace(/\/+$/, '') + '/ws/chat/';
};

type EventHandler = (...args: any[]) => void;

class ChatSocketManager {
    private socket: WebSocket | null = null;
    private handlers = new Map<string, Set<EventHandler>>();
    private reconnectAttempts = 0;
    private maxReconnects = 5;
    private _isConnected = false;
    private reconnectTimer: NodeJS.Timeout | null = null;

    get isConnected(): boolean { return this._isConnected; }

    connect(): void {
        if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) return;
        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        if (!token) return;

        let wsUrl = getWsURL();
        if (!wsUrl) return;
        
        wsUrl += `?token=${token}`;

        try {
            this.socket = new WebSocket(wsUrl);

            this.socket.onopen = () => {
                this._isConnected = true;
                this.reconnectAttempts = 0;
                this._emitLocal('connect', null);
            };

            this.socket.onclose = () => {
                this._isConnected = false;
                this._emitLocal('disconnect', null);
                this.scheduleReconnect();
            };

            this.socket.onerror = (error) => {
                this._isConnected = false;
                this._emitLocal('connect_error', error);
                // Rely on close to trigger reconnect
            };

            this.socket.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    // Match the structure sent by Django
                    if (data && data.type) {
                        this._emitLocal(data.type, data);
                    }
                } catch (err) {
                    console.error('Failed to parse websocket message', err);
                }
            };
        } catch (e) {
            console.error('WebSocket connection error:', e);
            this.scheduleReconnect();
        }
    }

    private scheduleReconnect(): void {
        if (this.reconnectAttempts >= this.maxReconnects) return;
        
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
        }
        
        const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);
        this.reconnectAttempts++;
        
        this.reconnectTimer = setTimeout(() => {
            if (!this._isConnected) {
                this.connect();
            }
        }, delay);
    }

    disconnect(): void {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
        this._isConnected = false;
    }

    on(event: string, handler: EventHandler): void {
        if (!this.handlers.has(event)) this.handlers.set(event, new Set());
        this.handlers.get(event)!.add(handler);
    }

    off(event: string, handler: EventHandler): void {
        this.handlers.get(event)?.delete(handler);
    }

    private _emitLocal(event: string, data: any): void {
        const eventHandlers = this.handlers.get(event);
        if (eventHandlers) {
            eventHandlers.forEach(handler => handler(data));
        }
    }

    emit(event: string, data: any): void {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify({ type: event, ...data }));
        }
    }

    joinConversation(conversationId: string): void {
        this.emit('join_conversation', { conversationId });
    }

    leaveConversation(conversationId: string): void {
        this.emit('leave_conversation', { conversationId });
    }

    sendMessage(data: {
        conversationId: string;
        content?: string;
        type?: string;
        replyToId?: string;
        fileUrl?: string;
        fileName?: string;
        fileSize?: number;
        mediaDurationSeconds?: number;
        linkUrl?: string;
        metadata?: Record<string, any>;
    }): void {
        this.emit('send_message', data);
    }

    typingStart(conversationId: string): void {
        this.emit('typing_start', { conversationId });
    }

    typingStop(conversationId: string): void {
        this.emit('typing_stop', { conversationId });
    }

    sendReadReceipt(conversationId: string, messageId: string): void {
        this.emit('read_receipt', { conversationId, messageId });
    }

    sendReaction(conversationId: string, messageId: string, emoji: string): void {
        this.emit('react', { conversationId, messageId, emoji });
    }

    editMessage(conversationId: string, messageId: string, content: string): void {
        this.emit('edit_message', { conversationId, messageId, content });
    }

    deleteMessage(conversationId: string, messageId: string): void {
        this.emit('delete_message', { conversationId, messageId });
    }

    pinMessage(conversationId: string, messageId: string): void {
        this.emit('pin_message', { conversationId, messageId });
    }
}

// Singleton
export const chatSocket = new ChatSocketManager();
