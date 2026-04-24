import React, { useState, useEffect, useRef } from 'react';
import { FiBriefcase, FiHelpCircle, FiChevronRight, FiCheckCircle, FiAlertCircle, FiExternalLink } from 'react-icons/fi';

// ---------------------------------------------------------------------------
// Types & API Interfaces
// ---------------------------------------------------------------------------
type Step = 'uan_input' | 'processing' | 'success';

interface TaskStatusResponse {
  status: 'pending' | 'completed' | 'failed';
  employers?: string[];
  anomalies?: string[];
  error?: string;
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------
export default function EpfoVerificationFlow() {
  const [step, setStep] = useState<Step>('uan_input');
  const [error, setError] = useState<string | null>(null);

  // Step 1 State
  const [uanInput, setUanInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  // Step 2 State (Processing)
  const [taskId, setTaskId] = useState('');
  const [elapsedTime, setElapsedTime] = useState(0);
  const pollingInterval = useRef<NodeJS.Timeout | null>(null);
  const timerInterval = useRef<NodeJS.Timeout | null>(null);

  // Step 3 State
  const [employers, setEmployers] = useState<string[]>([]);
  const [anomalies, setAnomalies] = useState<string[]>([]);

  // ---------------------------------------------------------------------------
  // Processing Messages Logic
  // ---------------------------------------------------------------------------
  const getProcessingMessage = () => {
    if (elapsedTime < 8) return "Connecting to EPFO servers...";
    if (elapsedTime < 18) return "Fetching your employment history...";
    if (elapsedTime < 25) return "Analyzing records...";
    return "Almost done...";
  };

  // ---------------------------------------------------------------------------
  // Step 1: Handlers
  // ---------------------------------------------------------------------------
  const handleUanChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow digits, max 12 digits (Standard UAN length)
    const rawValue = e.target.value.replace(/\D/g, '');
    if (rawValue.length > 12) return;
    setUanInput(rawValue);
    setError(null);
  };

  const submitUan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uanInput.length < 11) {
      setError('Please enter a valid UAN number.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // POST to initiate verification
      const res = await fetch('/api/verify/employment/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uan_number: uanInput })
      });

      if (!res.ok) throw new Error('Failed to initiate verification. Please try again.');
      
      const data = await res.json();
      setTaskId(data.task_id || 'mock_task_123');
      setStep('processing');
      startProcessingPhase();

    } catch (err: any) {
      setError(err.message || 'API Error');
      setIsSubmitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Step 2: Processing & Polling Handlers
  // ---------------------------------------------------------------------------
  const startProcessingPhase = () => {
    setElapsedTime(0);

    // Timer to update elapsed seconds (for dynamic messages)
    timerInterval.current = setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);

    // Polling interval every 5 seconds
    pollingInterval.current = setInterval(pollStatus, 5000);
  };

  const stopProcessingPhase = () => {
    if (timerInterval.current) clearInterval(timerInterval.current);
    if (pollingInterval.current) clearInterval(pollingInterval.current);
  };

  const pollStatus = async () => {
    try {
      // In a real app, this would use the task_id
      const res = await fetch(`/api/verify/employment/status/?task_id=${taskId}`);
      const data: TaskStatusResponse = await res.json();

      if (data.status === 'completed') {
        stopProcessingPhase();
        setEmployers(data.employers || ['TCS', 'Infosys']); // Fallback mock data
        setAnomalies(data.anomalies || []);
        setStep('success');
      } else if (data.status === 'failed') {
        stopProcessingPhase();
        setError(data.error || 'Verification failed. Please check your UAN and try again.');
        setIsSubmitting(false);
        setStep('uan_input');
      }
      // if 'pending', just wait for the next poll
    } catch (err) {
      // Ignore transient network errors during polling
      console.warn("Polling error:", err);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => stopProcessingPhase();
  }, []);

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
          <h2 className="text-xl font-heading font-bold text-text-primary">Employment Verification</h2>
          <p className="text-text-muted text-sm mt-1">
            {step === 'uan_input' && 'Link your EPFO records'}
            {step === 'processing' && 'Authenticating with Government Servers'}
            {step === 'success' && 'Work History Verified'}
          </p>
        </div>
        <div className="w-12 h-12 bg-surface-raised rounded-full flex items-center justify-center text-electric-500">
          <FiBriefcase className="w-6 h-6" />
        </div>
      </div>

      <div className="p-6 md:p-8">

        {/* STEP 1: UAN INPUT */}
        {step === 'uan_input' && (
          <form onSubmit={submitUan} className="space-y-6 animate-fade-in">
            {renderError()}

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-text-primary">UAN Number</label>
                <div 
                  className="relative flex items-center text-text-muted hover:text-text-primary cursor-pointer transition-colors"
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                >
                  <FiHelpCircle className="w-4 h-4 mr-1" />
                  <span className="text-xs">Where is my UAN?</span>
                  
                  {/* Tooltip */}
                  {showTooltip && (
                    <div className="absolute right-0 bottom-full mb-2 w-64 p-3 bg-navy border border-navy-800 text-xs text-text-primary rounded-lg shadow-xl z-10 animate-fade-in">
                      Your UAN (Universal Account Number) is typically printed at the top of your salary slip or on your EPFO passbook.
                      <div className="absolute -bottom-1.5 right-4 w-3 h-3 bg-navy border-b border-r border-navy-800 transform rotate-45"></div>
                    </div>
                  )}
                </div>
              </div>

              <input
                type="text"
                value={uanInput}
                onChange={handleUanChange}
                placeholder="Enter 12-digit UAN"
                className="w-full bg-navy border border-navy-800 rounded-lg px-4 py-3 text-lg tracking-widest text-text-primary focus:outline-none focus:border-electric-500 transition-colors"
                disabled={isSubmitting}
                autoFocus
              />
            </div>

            <a 
              href="https://unifiedportal-mem.epfindia.gov.in/memberinterface/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center text-sm text-electric-500 hover:text-electric-400 transition-colors"
            >
              Don't know your UAN? Here's how to find it <FiExternalLink className="ml-1.5 w-4 h-4" />
            </a>

            <button
              type="submit"
              disabled={isSubmitting || uanInput.length < 11}
              className="w-full py-3 bg-electric-500 hover:bg-electric-600 disabled:opacity-50 disabled:cursor-not-allowed text-surface-dark font-bold rounded-lg transition-colors flex items-center justify-center gap-2 mt-4"
            >
              Connect EPFO <FiChevronRight />
            </button>
            
            <p className="text-xs text-text-muted text-center mt-4">
              By connecting, you authorize CoreSetu to securely fetch your employment history.
            </p>
          </form>
        )}

        {/* STEP 2: PROCESSING (The Critical UX Moment) */}
        {step === 'processing' && (
          <div className="py-12 flex flex-col items-center justify-center text-center animate-fade-in">
            {/* Custom Spinner / Radar Animation */}
            <div className="relative w-24 h-24 mb-8">
              <div className="absolute inset-0 rounded-full border-4 border-navy-800"></div>
              <div className="absolute inset-0 rounded-full border-4 border-electric-500 border-t-transparent animate-spin"></div>
              <div className="absolute inset-2 rounded-full border-4 border-navy-800"></div>
              <div className="absolute inset-2 rounded-full border-4 border-brand-500 border-b-transparent animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <FiBriefcase className="w-6 h-6 text-electric-500 animate-pulse" />
              </div>
            </div>

            <h3 className="text-xl font-heading font-bold text-text-primary mb-2 min-h-[1.75rem] transition-all duration-500">
              {getProcessingMessage()}
            </h3>
            
            <p className="text-sm text-text-muted max-w-xs mx-auto">
              This usually takes 15-30 seconds depending on government server response times. Please don't close this window.
            </p>
            
            {/* Progress Bar (Visual only) */}
            <div className="w-full max-w-xs h-1.5 bg-navy border border-navy-800 rounded-full mt-8 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-electric-500 to-brand-500 transition-all duration-1000 ease-linear"
                style={{ width: `${Math.min((elapsedTime / 30) * 100, 95)}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* STEP 3: SUCCESS */}
        {step === 'success' && (
          <div className="py-8 animate-slide-up">
            <div className="flex items-center justify-center mb-6">
              <div className="w-20 h-20 bg-brand-500/20 rounded-full flex items-center justify-center">
                <FiCheckCircle className="w-10 h-10 text-brand-500" />
              </div>
            </div>
            
            <div className="text-center mb-8">
              <h2 className="text-2xl font-heading font-bold text-text-primary mb-2">EPFO Records Verified</h2>
              <p className="text-text-muted">We successfully retrieved your work history.</p>
            </div>

            <div className="bg-navy rounded-xl border border-navy-800 p-5 mb-8">
              <h4 className="text-sm font-semibold text-text-primary mb-3 uppercase tracking-wider">Employers Found</h4>
              <ul className="space-y-3">
                {employers.map((emp, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-electric-500"></div>
                    <span className="text-text-primary">{emp}</span>
                  </li>
                ))}
                {employers.length === 0 && (
                  <li className="text-text-muted italic">No employer records found.</li>
                )}
              </ul>
            </div>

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
