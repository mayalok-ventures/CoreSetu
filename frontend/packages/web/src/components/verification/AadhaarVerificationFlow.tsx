import React, { useState, useRef, useEffect, useCallback } from 'react';
import { FiCheckCircle, FiShield, FiAlertCircle, FiCamera, FiRefreshCcw, FiChevronRight, FiLock } from 'react-icons/fi';

// ---------------------------------------------------------------------------
// Types & API Mock Interfaces
// ---------------------------------------------------------------------------
type Step = 'aadhaar_input' | 'otp_verify' | 'face_liveness' | 'success';

interface ApiResponse {
  success: boolean;
  message?: string;
  transactionId?: string;
  verifiedName?: string;
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------
export default function AadhaarVerificationFlow() {
  const [step, setStep] = useState<Step>('aadhaar_input');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // State: Step 1
  const [aadhaarInput, setAadhaarInput] = useState('');
  const [transactionId, setTransactionId] = useState('');

  // State: Step 2
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [countdown, setCountdown] = useState(30);

  // State: Step 3
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // State: Step 4
  const [verifiedName, setVerifiedName] = useState('');

  // ---------------------------------------------------------------------------
  // Step 1: Aadhaar Input Handlers
  // ---------------------------------------------------------------------------
  const handleAadhaarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow digits, remove all other characters
    const rawValue = e.target.value.replace(/\D/g, '');
    if (rawValue.length > 12) return;

    // Format as XXXX-XXXX-XXXX
    let formatted = rawValue;
    if (rawValue.length > 4) formatted = `${rawValue.slice(0, 4)}-${rawValue.slice(4)}`;
    if (rawValue.length > 8) formatted = `${rawValue.slice(0, 4)}-${rawValue.slice(4, 8)}-${rawValue.slice(8)}`;

    setAadhaarInput(formatted);
    setError(null);
  };

  const submitAadhaar = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawAadhaar = aadhaarInput.replace(/-/g, '');
    if (rawAadhaar.length !== 12) {
      setError('Please enter a valid 12-digit Aadhaar number.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // POST to /api/verify/aadhaar/initiate/
      const res = await fetch('/api/verify/aadhaar/initiate/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aadhaar: rawAadhaar })
      });
      
      if (!res.ok) throw new Error('Failed to initiate verification. Please try again.');
      
      const data = await res.json();
      setTransactionId(data.transactionId || 'mock-txn-id');
      setStep('otp_verify');
      setCountdown(30);
    } catch (err: any) {
      setError(err.message || 'API Timeout or Network Error.');
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Step 2: OTP Verification Handlers
  // ---------------------------------------------------------------------------
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === 'otp_verify' && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown, step]);

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    
    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1); // take only the last typed char
    setOtp(newOtp);
    setError(null);

    // Auto-advance
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const resendOtp = async () => {
    if (countdown > 0) return;
    setLoading(true);
    try {
      // Logic to resend OTP
      setCountdown(30);
      setError(null);
      setOtp(['', '', '', '', '', '']);
    } catch (err) {
      setError('Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  const submitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullOtp = otp.join('');
    if (fullOtp.length !== 6) {
      setError('Please enter the complete 6-digit OTP.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // POST to /api/verify/aadhaar/confirm/
      const res = await fetch('/api/verify/aadhaar/confirm/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId, otp: fullOtp })
      });
      
      if (!res.ok) throw new Error('Incorrect OTP. Please try again.');
      
      const data = await res.json();
      setVerifiedName(data.verifiedName || 'Kunal Kumar');
      setStep('face_liveness');
    } catch (err: any) {
      setError(err.message || 'Verification failed.');
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Step 3: Face Liveness Handlers
  // ---------------------------------------------------------------------------
  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      setCameraError('Camera access denied. Please enable camera permissions to continue.');
    }
  }, []);

  useEffect(() => {
    if (step === 'face_liveness') {
      startCamera();
    }
    return () => {
      // Cleanup camera stream
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [step, startCamera]);

  const captureLiveness = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    setLoading(true);
    setError(null);
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const base64Image = canvas.toDataURL('image/jpeg', 0.8);

        // POST to /api/verify/face-liveness/
        const res = await fetch('/api/verify/face-liveness/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transactionId, image: base64Image })
        });

        if (!res.ok) throw new Error('Liveness check failed. Please ensure adequate lighting and try again.');

        // Stop camera on success
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
          setStream(null);
        }
        setStep('success');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to capture liveness.');
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Render Helpers
  // ---------------------------------------------------------------------------
  const renderError = () => {
    if (!error) return null;
    return (
      <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg flex items-start gap-3 mb-6 animate-fade-in text-sm">
        <FiAlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <p>{error}</p>
      </div>
    );
  };

  return (
    <div className="w-full max-w-xl mx-auto bg-surface-raised border border-navy-800 rounded-2xl overflow-hidden shadow-2xl">
      
      {/* Header */}
      <div className="bg-navy p-6 border-b border-navy-800 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-heading font-bold text-text-primary">Identity Verification</h2>
          <p className="text-text-muted text-sm mt-1">
            {step === 'aadhaar_input' && 'Step 1 of 3: Provide Aadhaar'}
            {step === 'otp_verify' && 'Step 2 of 3: Enter OTP'}
            {step === 'face_liveness' && 'Step 3 of 3: Face Liveness'}
            {step === 'success' && 'Verification Complete'}
          </p>
        </div>
        <div className="w-12 h-12 bg-surface-raised rounded-full flex items-center justify-center text-brand-500">
          <FiShield className="w-6 h-6" />
        </div>
      </div>

      <div className="p-6 md:p-8">
        
        {/* STEP 1: AADHAAR INPUT */}
        {step === 'aadhaar_input' && (
          <form onSubmit={submitAadhaar} className="space-y-6 animate-fade-in">
            {renderError()}
            
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">Aadhaar Number</label>
              <div className="relative">
                <input
                  type="text"
                  value={aadhaarInput}
                  onChange={handleAadhaarChange}
                  placeholder="XXXX-XXXX-XXXX"
                  className="w-full bg-navy border border-navy-800 rounded-lg px-4 py-3 text-lg tracking-widest text-text-primary focus:outline-none focus:border-brand-500 transition-colors"
                  disabled={loading}
                  autoFocus
                />
                <FiLock className="absolute right-4 top-3.5 text-text-muted" />
              </div>
            </div>

            <div className="bg-brand-900/20 border border-brand-500/20 rounded-xl p-4 flex gap-4">
              <FiShield className="w-6 h-6 text-brand-400 flex-shrink-0" />
              <div className="text-sm text-text-muted leading-relaxed">
                <strong className="text-text-primary block mb-1">Privacy First (Offline KYC)</strong>
                We use secure Offline KYC. We <strong className="text-brand-400">never store your Aadhaar number</strong>. 
                We only extract your name, age range, and gender from the UIDAI-signed XML envelope to build your verified profile.
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || aadhaarInput.replace(/-/g, '').length !== 12}
              className="w-full py-3 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed text-surface-dark font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-surface-dark border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>Send OTP <FiChevronRight /></>
              )}
            </button>
          </form>
        )}

        {/* STEP 2: OTP VERIFICATION */}
        {step === 'otp_verify' && (
          <form onSubmit={submitOtp} className="space-y-6 animate-slide-right">
            {renderError()}
            
            <div className="text-center mb-8">
              <p className="text-text-muted">Enter the 6-digit OTP sent to your Aadhaar-linked mobile number.</p>
            </div>

            <div className="flex justify-between gap-2 md:gap-4 max-w-sm mx-auto">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={el => otpRefs.current[index] = el}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  disabled={loading}
                  className="w-12 h-14 md:w-14 md:h-16 bg-navy border border-navy-800 rounded-lg text-center text-2xl font-bold text-text-primary focus:outline-none focus:border-brand-500 focus:bg-surface-raised transition-all"
                />
              ))}
            </div>

            <div className="text-center text-sm">
              {countdown > 0 ? (
                <span className="text-text-muted">Resend OTP in <strong className="text-text-primary">00:{countdown.toString().padStart(2, '0')}</strong></span>
              ) : (
                <button type="button" onClick={resendOtp} disabled={loading} className="text-brand-400 hover:text-brand-300 font-semibold transition-colors">
                  Resend OTP
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || otp.join('').length !== 6}
              className="w-full py-3 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed text-surface-dark font-bold rounded-lg transition-colors flex items-center justify-center gap-2 mt-4"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-surface-dark border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>Verify OTP <FiCheckCircle /></>
              )}
            </button>
          </form>
        )}

        {/* STEP 3: FACE LIVENESS */}
        {step === 'face_liveness' && (
          <div className="space-y-6 animate-slide-right text-center">
            {renderError()}
            
            {!cameraError && (
              <div className="text-center mb-4">
                <p className="text-text-primary font-medium">Look straight at the camera and slowly turn your head left, then right.</p>
              </div>
            )}

            <div className="relative w-full max-w-sm mx-auto aspect-[3/4] bg-navy rounded-2xl overflow-hidden border-2 border-navy-800 shadow-inner">
              {cameraError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                  <FiAlertCircle className="w-10 h-10 text-red-500 mb-3" />
                  <p className="text-text-muted text-sm">{cameraError}</p>
                  <button onClick={startCamera} className="mt-4 px-4 py-2 border border-navy-100 rounded-lg text-sm hover:bg-navy-800 transition-colors flex items-center gap-2">
                    <FiRefreshCcw /> Try Again
                  </button>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="absolute inset-0 w-full h-full object-cover transform -scale-x-100" // Mirrors the video
                  />
                  {/* Oval Mask Overlay */}
                  <div className="absolute inset-0 z-10 pointer-events-none" style={{
                    boxShadow: 'inset 0 0 0 2000px rgba(10, 15, 30, 0.7)'
                  }}>
                    <div className="absolute inset-0 m-auto w-3/4 h-2/3 border-2 border-brand-500/50 rounded-[100%] shadow-[0_0_20px_rgba(20,184,166,0.3)] animate-pulse"
                         style={{ boxShadow: '0 0 0 9999px rgba(10, 15, 30, 0.7)' }}>
                    </div>
                  </div>
                </>
              )}
            </div>
            
            <canvas ref={canvasRef} className="hidden" />

            <button
              onClick={captureLiveness}
              disabled={loading || !!cameraError || !stream}
              className="w-full py-4 bg-electric-500 hover:bg-electric-600 disabled:opacity-50 disabled:cursor-not-allowed text-surface-dark font-bold rounded-lg transition-colors flex items-center justify-center gap-2 mt-4"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-surface-dark border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <FiCamera className="w-5 h-5" /> 
                  Capture & Verify
                </>
              )}
            </button>

            <p className="text-xs text-text-muted">
              We need camera access to prove liveness. This prevents spoofing attacks and guarantees platform trust.
            </p>
          </div>
        )}

        {/* STEP 4: SUCCESS */}
        {step === 'success' && (
          <div className="py-10 text-center animate-slide-up">
            <div className="relative inline-block mb-6">
              <div className="w-24 h-24 bg-brand-500/20 rounded-full flex items-center justify-center animate-pulse">
                <FiCheckCircle className="w-12 h-12 text-brand-500" />
              </div>
              <div className="absolute -top-2 -right-2 bg-trustGold text-surface-dark text-xs font-bold px-2 py-1 rounded-full shadow-lg border border-surface-raised transform rotate-12">
                VERIFIED
              </div>
            </div>
            
            <h2 className="text-3xl font-heading font-bold text-text-primary mb-2">Identity Confirmed</h2>
            <p className="text-text-muted mb-8">
              Aadhaar KYC successfully completed. Matches established for <strong className="text-text-primary">{verifiedName}</strong>.
            </p>

            <button
              onClick={() => window.location.href = '/dashboard/verify'}
              className="w-full py-3 bg-brand-500 hover:bg-brand-600 text-surface-dark font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              Continue Verification <FiChevronRight />
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
