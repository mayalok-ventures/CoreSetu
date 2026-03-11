import { useEffect } from 'react';

const GOOGLE_AUTH_SCOPE = 'email profile';
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';

export default function AuthGooglePage() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      window.location.href = '/auth/login';
      return;
    }

    const redirectUri = `${window.location.origin}/auth/google/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: GOOGLE_AUTH_SCOPE,
    });
    window.location.href = `${GOOGLE_AUTH_URL}?${params.toString()}`;
  }, []);

  return (
    <div className="flex items-center justify-center min-h-screen text-stone-500">
      Redirecting to Google...
    </div>
  );
}
