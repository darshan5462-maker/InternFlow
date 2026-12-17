import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { KeyRound, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { getErrorMessage } from '../../utils/formatters';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState('request'); // 'request' | 'reset'
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devTokenNotice, setDevTokenNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      if (data.data?.resetToken) {
        setDevTokenNotice(data.data.resetToken);
        setToken(data.data.resetToken);
      }
      setStep('reset');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        token,
        password: newPassword
      });
      toast.success(data.message);
      navigate('/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-sm">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
            Reset Password
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {step === 'request'
              ? 'Enter your account email to generate a reset token'
              : 'Enter the reset token and choose a new password'}
          </p>
        </div>

        <div className="card p-6 sm:p-8">
          <div className="flex gap-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 mb-6 text-xs font-medium">
            <button
              type="button"
              onClick={() => setStep('request')}
              className={`flex-1 py-1.5 rounded-md transition ${
                step === 'request'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              1. Request Token
            </button>
            <button
              type="button"
              onClick={() => setStep('reset')}
              className={`flex-1 py-1.5 rounded-md transition ${
                step === 'reset'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              2. Reset Password
            </button>
          </div>

          {step === 'request' ? (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label className="label-text">Account Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? 'Generating...' : 'Send Reset Token'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              {devTokenNotice && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Development Mode Reset Token Generated</p>
                    <p className="mt-0.5 break-all font-mono">{devTokenNotice}</p>
                  </div>
                </div>
              )}
              <div>
                <label className="label-text">Reset Token</label>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste reset token"
                  className="input-field font-mono text-xs"
                />
              </div>
              <div>
                <label className="label-text">New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars, uppercase & number"
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? 'Updating Password...' : 'Reset Password'}
              </button>
            </form>
          )}

          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 text-center text-sm">
            <Link
              to="/login"
              className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
