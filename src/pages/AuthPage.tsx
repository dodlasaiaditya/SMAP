import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicLayout } from '../components/Layout.tsx';
import { apiFetch, ApiError } from '../lib/api.ts';
import { signInWithGooglePopup } from '../lib/firebase.ts';
import { useApp, type UserProfile } from '../context/AppContext.tsx';

type Mode = 'login' | 'register' | 'forgot' | 'reset';

export const AuthPage: React.FC = () => {
  const { completeAuthLogin, refreshSession, languageCode } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<Mode>('login');
  const [displayName, setDisplayName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [demoCodeShown, setDemoCodeShown] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGooglePopup();
      await refreshSession();
      navigate('/consent');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in could not be completed. Please try again or use email/mobile.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier, password }),
        });
        await completeAuthLogin(res.token, res.user);
        navigate('/dashboard');
      } else if (mode === 'register') {
        const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            displayName,
            identifier,
            password,
            preferredLanguage: languageCode,
          }),
        });
        await completeAuthLogin(res.token, res.user);
        navigate('/languages');
      } else if (mode === 'forgot') {
        const res = await apiFetch<{ message: string; demoResetCode?: string }>(
          '/api/auth/forgot-password',
          {
            method: 'POST',
            body: JSON.stringify({ identifier }),
          },
        );
        setInfo(res.message);
        setDemoCodeShown(res.demoResetCode ?? null);
        setMode('reset');
      } else if (mode === 'reset') {
        const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ identifier, code: resetCode, newPassword: password }),
        });
        setInfo(res.message);
        setDemoCodeShown(null);
        setMode('login');
        setPassword('');
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Something went wrong. Please check your details and try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-5 pt-4">
            <h1 className="text-3xl font-bold text-slate-900">Access BenefitBridge AI</h1>
            <p className="text-slate-600 leading-relaxed">
              Sign in or create a free citizen account to save your household profile, record
              privacy consent, check condition-by-condition scheme eligibility, and track your
              document checklist.
            </p>
            <div className="text-sm text-slate-600 space-y-2 pt-2 border-t border-slate-200">
              <p className="font-semibold text-slate-900">Your privacy comes first</p>
              <p>
                Passwords are stored with salted scrypt cryptographic hashing. Session tokens stay
                in memory for your active session and are revoked on sign-out.
              </p>
              <p>
                Administrators with approved workspace email addresses are automatically granted
                scheme and feedback management access.
              </p>
            </div>
          </div>

          <div className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfo(null);
                }}
                className={`flex-1 py-2.5 text-sm font-medium rounded-md transition-colors min-h-[42px] ${
                  mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setInfo(null);
                }}
                className={`flex-1 py-2.5 text-sm font-medium rounded-md transition-colors min-h-[42px] ${
                  mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create account
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            {info && (
              <div className="p-3.5 rounded-lg border border-teal-200 bg-teal-50 text-sm text-teal-900 space-y-1">
                <p>{info}</p>
                {demoCodeShown && (
                  <p className="font-mono tabular-nums font-semibold">
                    Demo reset code: {demoCodeShown}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-3 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-900 transition-colors min-h-[46px]"
            >
              Continue with Google
            </button>

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <div className="flex-1 h-px bg-slate-200" />
              <span>or use email / mobile number</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="displayName" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Full name
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Example: Lakshmi Rao"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-base min-h-[46px]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="identifier" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Email address or 10-digit mobile number
                </label>
                <input
                  id="identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com or 9876543210"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-base min-h-[46px]"
                />
              </div>

              {mode === 'reset' && (
                <div>
                  <label htmlFor="resetCode" className="block text-sm font-medium text-slate-800 mb-1.5">
                    6-digit reset code
                  </label>
                  <input
                    id="resetCode"
                    type="text"
                    required
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono tabular-nums text-base min-h-[46px]"
                  />
                </div>
              )}

              {mode !== 'forgot' && (
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-slate-800 mb-1.5">
                    {mode === 'reset' ? 'New password (minimum 8 characters)' : 'Password'}
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={mode === 'login' ? 1 : 8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-base min-h-[46px]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-base font-semibold transition-colors min-h-[48px]"
              >
                {loading
                  ? 'Please wait…'
                  : mode === 'login'
                    ? 'Sign in'
                    : mode === 'register'
                      ? 'Create citizen account'
                      : mode === 'forgot'
                        ? 'Generate reset code'
                        : 'Update password'}
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600 pt-1">
              {mode === 'login' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setError(null);
                    setInfo(null);
                  }}
                  className="text-blue-700 hover:underline font-medium"
                >
                  Forgot password?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setInfo(null);
                  }}
                  className="text-blue-700 hover:underline font-medium"
                >
                  Back to sign in
                </button>
              )}
              <Link to="/schemes" className="text-slate-600 hover:text-slate-900">
                Explore schemes without signing in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};
