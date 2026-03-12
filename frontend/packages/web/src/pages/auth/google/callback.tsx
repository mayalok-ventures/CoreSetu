import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { apiClient } from '@shared/lib/api-client';

export default function GoogleAuthCallback() {
    const router = useRouter();
    const [error, setError] = useState('');
    const exchangedRef = useRef(false);

    useEffect(() => {
        if (!router.isReady) return;
        if (exchangedRef.current) return;

        const { code } = router.query;
        if (!code || typeof code !== 'string') {
            router.replace('/auth/login');
            return;
        }

        exchangedRef.current = true;
        const redirectUri = `${window.location.origin}/auth/google/callback`;

        apiClient.post('/auth/google/token', { code, redirectUri }, { timeout: 15000 })
            .then(res => {
                console.log('Google OAuth success:', res.data);
                const { access_token, user } = res.data;
                if (access_token) localStorage.setItem('access_token', access_token);

                if (window.opener) {
                    window.opener.postMessage({ type: 'google-auth', token: access_token, user }, window.location.origin);
                    window.close();
                } else {
                    router.replace('/');
                }
            })
            .catch(err => {
                console.error('Google OAuth error:', err?.response?.data || err.message);
                exchangedRef.current = false;
                const msg = err?.response?.data?.message || 'Authentication failed. Please try again.';
                setError(msg);
            });
    }, [router.isReady, router.query]);

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen gap-4">
                <p className="text-red-500">{error}</p>
                <a href="/auth/login" className="text-brand-600 hover:underline">Back to Login</a>
            </div>
        );
    }
    
    return (
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
            <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
            <p className="text-stone-500">Authenticating...</p>
        </div>
    );
}
