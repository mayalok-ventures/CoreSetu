import React, { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import { FiArrowLeft } from 'react-icons/fi';
import { useAuth } from '@shared/hooks/useAuth';
import { useConversations } from '@shared/hooks/useChat';
import InboxContainer from '../../components/messaging/InboxContainer';

export default function ChatIndexPage() {
    const router = useRouter();
    const { user, isLoading: isAuthLoading } = useAuth();
    const { conversations, isLoading: isChatsLoading } = useConversations();
    const [activeId, setActiveId] = useState<string | undefined>(undefined);

    React.useEffect(() => {
        if (router.query.id && typeof router.query.id === 'string' && activeId !== router.query.id) {
            setActiveId(router.query.id);
        }
    }, [router.query.id, activeId]);

    const handleSelectConversation = (id: string) => {
        setActiveId(id);
        if (id) {
            router.push(`/chat?id=${id}`, undefined, { shallow: true });
        } else {
            router.push('/chat', undefined, { shallow: true });
        }
    };

    if (isAuthLoading) {
        return (
            <div className="flex h-screen items-center justify-center bg-white dark:bg-[#111111]">
                <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!user) {
        router.push('/auth/login?redirect=/chat');
        return null;
    }

    return (
        <div className="h-screen flex flex-col bg-white dark:bg-[#1A1A1A]">
            <Head>
                <title>Messages | CoreSetu</title>
                <meta name="description" content="CoreSetu Messaging" />
            </Head>

            {/* Chat Header Bar */}
            <header className="flex-shrink-0 h-14 bg-white dark:bg-[#1A1A1A] border-b border-stone-200 dark:border-stone-800 flex items-center justify-between px-4 z-30">
                <div className="flex items-center gap-3">
                    <Link href="/" className="p-2 -ml-2 rounded-lg text-stone-500 hover:text-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors">
                        <FiArrowLeft className="w-5 h-5" />
                    </Link>
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">C</div>
                        <span className="text-base font-bold text-stone-800 dark:text-white tracking-tight">Messages</span>
                    </div>
                </div>
            </header>

            {/* Chat Content — fills remaining height */}
            <main className="flex-1 min-h-0 flex overflow-hidden">
                <InboxContainer
                    conversations={conversations}
                    isLoading={isChatsLoading}
                    currentUserId={user.id}
                    activeConversationId={activeId}
                    onSelectConversation={handleSelectConversation}
                />
            </main>
        </div>
    );
}
