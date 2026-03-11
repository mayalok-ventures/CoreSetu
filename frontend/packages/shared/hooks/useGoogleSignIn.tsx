import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { setAuthToken } from '../lib/api-client';
import { useAuth } from './useAuth';

const GOOGLE_CLIENT_ID = '6750906250-nkfq7atnpe8g49jsbrhtsrslcgeq28kv.apps.googleusercontent.com';
const POPUP_WIDTH = 500;
const POPUP_HEIGHT = 600;

export function useGoogleSignIn() {
  const router = useRouter();
  const { updateUser, refreshUser } = useAuth();
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const popupRef = useRef<Window | null>(null);

  const signInWithGoogle = useCallback(() => {
    if (typeof window === 'undefined') return;
    const redirectUri = `${window.location.origin}/auth/callback`;
    const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=email%20profile&prompt=select_account`;
    const left = Math.round((window.screen.width - POPUP_WIDTH) / 2);
    const top = Math.round((window.screen.height - POPUP_HEIGHT) / 2);
    const popup = window.open(
      url,
      'google-signin',
      `width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${left},top=${top},toolbar=no,menubar=no,scrollbars=yes`
    );
    if (!popup) {
      window.location.href = url;
      return;
    }
    popupRef.current = popup;
    setIsPopupOpen(true);
  }, []);

  useEffect(() => {
    if (!isPopupOpen) return;

    const handleMessage = (event: MessageEvent) => {
      console.log('Message received:', event.data);
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || data.type !== 'google-auth') return;

      console.log('Google auth message:', data);
      setIsPopupOpen(false);
      popupRef.current = null;
      const { token, user } = data;
      if (token) {
        localStorage.setItem('access_token', token);
        setAuthToken(token);
      }
      if (user) {
        updateUser(user);
        refreshUser().then(() => {
          router.push('/');
        });
      }
    };

    const checkClosed = setInterval(() => {
      if (popupRef.current?.closed) {
        setIsPopupOpen(false);
        popupRef.current = null;
      }
    }, 300);

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      clearInterval(checkClosed);
    };
  }, [isPopupOpen, router, updateUser]);

  return { signInWithGoogle, isPopupOpen };
}
