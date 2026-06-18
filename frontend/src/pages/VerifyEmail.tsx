import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { Mail, CheckCircle2, AlertTriangle, ArrowRight, Loader } from 'lucide-react';
import { useAuth } from '../store/authStore';

const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, checkAuth } = useAuth();
  const token = searchParams.get('token') || '';
  
  const [verifying, setVerifying] = useState(!!token);
  const [verified, setVerified] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      const verifyToken = async () => {
        try {
          const response = await api.post('/auth/verify-email', { token });
          setVerified(true);
          setMessage(response.data?.message || 'Your email has been verified successfully!');
          // Re-fetch user detail to update verified state in UI
          await checkAuth();
        } catch (err: any) {
          setError(err.response?.data?.message || 'Verification link expired or invalid.');
        } finally {
          setVerifying(false);
        }
      };
      verifyToken();
    }
  }, [token]);

  const handleResend = async () => {
    setError('');
    setMessage('');
    setResending(true);
    try {
      const response = await api.post('/auth/resend-verification', { email: user?.email });
      setMessage(response.data?.message || 'Verification email resent successfully.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to resend verification. Please try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-slate-100 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[150px] -z-10" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[150px] -z-10" />

      <div className="w-full max-w-md bg-slate-900 border border-border p-8 rounded-2xl shadow-2xl relative">
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center mb-4 text-indigo-400">
            <Mail className="w-6 h-6 animate-pulse" />
          </div>
          <h2 className="text-2xl font-bold text-slate-100">Verify Email</h2>
          <p className="text-sm text-slate-400 mt-1">
            {verifying ? 'Verifying your email address...' : 'Confirm your registration details'}
          </p>
        </div>

        {verifying && (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Loader className="w-8 h-8 text-primary animate-spin" />
            <p className="text-xs text-slate-400">Checking verification status against token...</p>
          </div>
        )}

        {!verifying && (
          <>
            {error && (
              <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3.5 rounded-lg flex items-start gap-2.5 mb-5 text-xs">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3.5 rounded-lg flex items-start gap-2.5 mb-5 text-xs">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                <span>{message}</span>
              </div>
            )}

            {verified ? (
              <div className="space-y-4">
                <button
                  onClick={() => navigate('/dashboard')}
                  className="w-full btn-primary py-2.5 text-sm flex justify-center items-center gap-2"
                >
                  Go to Dashboard <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <p className="text-sm text-slate-300 text-center leading-relaxed">
                  We've sent a verification link to your registered email address <strong>{user?.email || 'your email'}</strong>. Please check your inbox and click the link to activate your account.
                </p>
                <div className="space-y-3">
                  <button
                    onClick={handleResend}
                    disabled={resending}
                    className="w-full btn-secondary text-xs py-2 flex justify-center items-center gap-2"
                  >
                    {resending ? 'Resending Link...' : 'Resend Verification Email'}
                  </button>
                  <button
                    onClick={() => navigate('/login')}
                    className="w-full bg-transparent border-0 text-slate-400 hover:text-slate-200 text-xs py-1 transition-colors underline"
                  >
                    Return to Login
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
