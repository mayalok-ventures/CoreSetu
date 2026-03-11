import { useAuth } from '@shared/hooks/useAuth';
import { useRouter } from 'next/router';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const isAuthPage = router.pathname.startsWith('/auth');

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }

  // Allow access to auth pages regardless of auth state
  if (isAuthPage) {
    return <>{children}</>;
  }

  // Require authentication for protected pages
  if (!user) {
    return (
      <div className="min-h-screen bg-surface-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
