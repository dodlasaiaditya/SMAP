import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/Layout.tsx';
import { apiFetch } from '../lib/api.ts';
import { useApp } from '../context/AppContext.tsx';

interface FeedbackRow {
  id: number;
  category: string;
  priority: string;
  status: string;
  subject: string;
  message: string;
  resolutionNotes: string;
  createdAt: string;
}

const CATEGORIES = [
  'Incorrect information',
  'Translation problem',
  'Technical issue',
  'Eligibility confusion',
  'Application difficulty',
  'General suggestion',
] as const;

export const FeedbackPage: React.FC = () => {
  const { user } = useApp();
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [rows, setRows] = useState<FeedbackRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    try {
      const res = await apiFetch<{ feedback: FeedbackRow[] }>('/api/feedback');
      setRows(res.feedback ?? []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setError(null);
    setConfirmation(null);
    try {
      await apiFetch('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({ category, priority, subject, message }),
      });
      setSubject('');
      setMessage('');
      setConfirmation('Thank you. Your feedback has been saved for administrator review.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell title="Citizen feedback & support" breadcrumb="Help us keep information accurate" backTo="/dashboard">
      <div className="max-w-3xl space-y-8">
        {!user ? (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 space-y-3">
            <p className="text-sm text-blue-950">Please sign in to submit feedback and track resolution notes.</p>
            <Link to="/login" className="inline-block px-4 py-2 bg-blue-700 text-white text-sm font-semibold rounded-lg">
              Sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Report an issue or suggestion</h2>
            {error && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">{error}</div>}
            {confirmation && (
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg text-sm text-teal-900">
                {confirmation}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg bg-white text-sm min-h-[44px]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg bg-white text-sm min-h-[44px]"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
              <input
                type="text"
                required
                minLength={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of the issue"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm min-h-[44px]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Details</label>
              <textarea
                rows={4}
                required
                minLength={10}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Explain what seemed incorrect, confusing, or hard to use…"
                className="w-full p-3.5 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg min-h-[46px]"
            >
              {submitting ? 'Submitting…' : 'Submit feedback'}
            </button>
          </form>
        )}

        {user && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Your submitted feedback</h2>
            {rows.length === 0 ? (
              <p className="text-sm text-slate-600">No feedback submitted yet.</p>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                {rows.map((r) => (
                  <div key={r.id} className="p-5 space-y-1.5 text-sm">
                    <p className="text-xs text-slate-500">
                      {r.category} · Priority: {r.priority} · Status: {r.status.replace('_', ' ')} ·{' '}
                      {new Date(r.createdAt).toLocaleDateString()}
                    </p>
                    <p className="font-semibold text-slate-900">{r.subject}</p>
                    <p className="text-slate-600">{r.message}</p>
                    {r.resolutionNotes && (
                      <p className="text-xs text-teal-800 pt-1">
                        Administrator note: {r.resolutionNotes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </AppShell>
  );
};
