import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FiHome, FiBriefcase, FiPlusSquare, FiUser, FiPlay, FiBell, FiMessageCircle, FiShield } from 'react-icons/fi';
import { useNotifications } from '@shared/hooks/useNotifications';

interface LayoutProps {
    children: React.ReactNode;
    onCreatePost?: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, onCreatePost }) => {
    const router = useRouter();
    const { unreadCount } = useNotifications();
    const isActive = (path: string) => path === '/' ? router.pathname === path : (router.pathname === path || router.pathname.startsWith(path + '/'));

    return (
        <div className="min-h-screen bg-surface-50">
            {/* Top Navigation */}
            <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-lg border-b border-stone-200/60 z-50">
                <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">C</div>
                        <span className="text-base sm:text-lg font-bold text-stone-800 tracking-tight">CoreSetu</span>
                    </Link>
                    <div className="flex items-center gap-1 sm:gap-2">
                        <Link href="/dashboard/verify" className="p-2.5 rounded-lg text-brand-600 hover:text-brand-700 hover:bg-brand-50 transition active:bg-brand-50" title="Verify Profile & Trust Score">
                            <FiShield className="w-5 h-5" />
                        </Link>
                        <Link href="/notifications" className="relative p-2.5 rounded-lg text-stone-500 hover:text-stone-700 hover:bg-stone-100 transition active:bg-stone-100">
                            <FiBell className="w-5 h-5" />
                            {unreadCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-accent-500 text-white text-[10px] font-bold rounded-full px-1">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </Link>
                        <Link href="/profile" className="p-2.5 rounded-lg text-stone-500 hover:text-stone-700 hover:bg-stone-100 transition active:bg-stone-100">
                            <FiUser className="w-5 h-5" />
                        </Link>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="pt-14 pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))]">
                {children}
            </main>

            {/* Bottom Navigation */}
            <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-stone-200/60 z-50" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
                <div className="max-w-6xl mx-auto px-2 h-14 flex items-center justify-around">
                    <Link href="/" className={`p-2.5 rounded-lg transition active:scale-95 ${isActive('/') ? 'text-brand-600' : 'text-stone-400 hover:text-stone-600'}`}>
                        <FiHome className="w-6 h-6" />
                    </Link>
                    <Link href="/jobs" className={`p-2.5 rounded-lg transition active:scale-95 ${isActive('/jobs') ? 'text-brand-600' : 'text-stone-400 hover:text-stone-600'}`}>
                        <FiBriefcase className="w-6 h-6" />
                    </Link>
                    <button onClick={onCreatePost} className="p-2.5 bg-brand-600 text-white rounded-xl hover:bg-brand-700 active:scale-95 transition shadow-sm">
                        <FiPlusSquare className="w-6 h-6" />
                    </button>
                    <Link href="/knowledge" className={`p-2.5 rounded-lg transition active:scale-95 ${isActive('/knowledge') ? 'text-brand-600' : 'text-stone-400 hover:text-stone-600'}`}>
                        <FiPlay className="w-6 h-6" />
                    </Link>
                    <Link href="/chat" className={`p-2.5 rounded-lg transition active:scale-95 ${isActive('/chat') ? 'text-brand-600' : 'text-stone-400 hover:text-stone-600'}`}>
                        <FiMessageCircle className="w-6 h-6" />
                    </Link>
                </div>
            </nav>
        </div>
    );
};

export default Layout;
