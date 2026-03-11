import { useEffect, useState } from 'react';
import { apiClient } from '@shared/lib/api-client';

export default function BackendStatus() {
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  useEffect(() => {
    const checkBackend = async () => {
      try {
        await apiClient.get('/auth/me', { timeout: 3000 });
        setStatus('online');
      } catch (error) {
        setStatus('offline');
      } finally {
        setLastCheck(new Date());
      }
    };

    checkBackend();
    // Check every 30 seconds
    const interval = setInterval(checkBackend, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = () => {
    switch (status) {
      case 'online': return 'text-green-600';
      case 'offline': return 'text-red-600';
      default: return 'text-yellow-600';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'online': return 'Backend Online';
      case 'offline': return 'Backend Offline - Being Deployed';
      default: return 'Checking Backend...';
    }
  };

  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-2xl font-bold text-center mb-6">CoreSetu Service Status</h1>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <span className="font-medium">Backend API</span>
            <span className={`font-semibold ${getStatusColor()}`}>
              {getStatusText()}
            </span>
          </div>

          {status === 'offline' && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h3 className="font-semibold text-yellow-800 mb-2">Deployment in Progress</h3>
              <p className="text-sm text-yellow-700 mb-3">
                Backend services are currently being deployed. This usually takes 2-5 minutes.
              </p>
              <div className="space-y-2 text-sm text-yellow-700">
                <p>• Manual signup/login will work once backend is online</p>
                <p>• Google OAuth requires backend to be deployed</p>
                <p>• Page will automatically refresh when ready</p>
              </div>
            </div>
          )}

          {status === 'online' && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="font-semibold text-green-800 mb-2">All Systems Operational</h3>
              <p className="text-sm text-green-700">
                All services are running normally. You can now use full functionality including Google OAuth.
              </p>
            </div>
          )}

          {lastCheck && (
            <p className="text-xs text-stone-500 text-center">
              Last checked: {lastCheck.toLocaleTimeString()}
            </p>
          )}

          <div className="pt-4 space-y-2">
            <a href="/auth/login" className="block w-full text-center bg-brand-600 text-white py-2 px-4 rounded-lg hover:bg-brand-700 transition">
              Go to Login
            </a>
            <a href="/auth/register" className="block w-full text-center border border-brand-600 text-brand-600 py-2 px-4 rounded-lg hover:bg-brand-50 transition">
              Create Account
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
