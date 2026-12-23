import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/Layout.tsx';
import { apiFetch } from '../lib/api.ts';
import { useApp } from '../context/AppContext.tsx';

const CONSENT_ITEMS = [
  {
    purpose: 'profile_storage' as const,
    title: 'Save my household profile',
    statement:
      'Store the household details I review and confirm so I do not have to re-enter them on future visits. I can edit or delete this profile at any time.',
    requiredForDashboard: true,
  },
  {
    purpose: 'eligibility_matching' as const,
    title: 'Run rule-based eligibility checks',
    statement:
      'Compare my confirmed household profile against verified government scheme conditions to show satisfied, missing, and official-verification items.',
    requiredForDashboard: true,
  },
  {
    purpose: 'ai_assistance' as const,
    title: 'Use AI for plain-language explanations',
    statement:
      'Allow the server-side Gemini assistant to interpret my natural-language questions and explain verified scheme rules in my preferred language.',
    requiredForDashboard: false,
  },
  {
    purpose: 'optional_attributes' as const,
    title: 'Optional scheme-specific details',
    statement:
      'I understand that caste, religion, and disability details are completely optional, never inferred, and may be left as "Prefer not to disclose".',
    requiredForDashboard: false,
  },
];

export const ConsentPage: React.FC = () => {
  const { user, consents, refreshConsents } = useApp();
  const navigate = useNavigate();

  const [choices, setChoices] = useState<Record<string, boolean>>({
    profile_storage: true,
    eligibility_matching: true,
    ai_assistance: true,
    optional_attributes: false,
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (consents.length > 0) {
      const next: Record<string, boolean> = {};
      for (const c of consents) {
        if (next[c.purpose] === undefined) next[c.purpose] = c.granted;
      }
      setChoices((prev) => ({ ...prev, ...next }));
    }
  }, [consents]);

  const handleSave = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch('/api/consents', {
        method: 'POST',
        body: JSON.stringify({
          records: CONSENT_ITEMS.map((item) => ({
            purpose: item.purpose,
            granted: Boolean(choices[item.purpose]),
            statementText: item.statement,
          })),
        }),
      });
      await refreshConsents();
      setMessage('Your consent preferences have been saved securely.');
      setTimeout(() => navigate('/dashboard'), 450);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save consent preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="Consent and privacy" breadcrumb="Step 2 of onboarding" backTo="/languages">
      <div className="max-w-3xl space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            How BenefitBridge AI uses your information
          </h2>
          <p className="text-slate-700 leading-relaxed">
            Your information helps us identify government schemes that may be relevant to your
            household. You control what information you share. We ask your permission before saving
            or using your personal details. You can review and correct your information at any time.
          </p>
          <p className="text-sm text-slate-600">
            For demonstration purposes, never enter real Aadhaar numbers, bank account numbers, or
            sensitive identity numbers.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}
        {message && (
          <div className="p-4 rounded-lg bg-teal-50 border border-teal-200 text-sm text-teal-900">
            {message}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {CONSENT_ITEMS.map((item) => (
            <label
              key={item.purpose}
              className="flex items-start gap-4 p-5 sm:p-6 cursor-pointer hover:bg-slate-50 transition-colors"
            >
              <input
                type="checkbox"
                checked={Boolean(choices[item.purpose])}
                onChange={(e) =>
                  setChoices((prev) => ({ ...prev, [item.purpose]: e.target.checked }))
                }
                className="mt-1 h-5 w-5 rounded border-slate-300 text-blue-700 focus:ring-blue-700 shrink-0"
              />
              <div className="space-y-1">
                <p className="font-semibold text-slate-900">{item.title}</p>
                <p className="text-sm text-slate-600 leading-relaxed">{item.statement}</p>
              </div>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg min-h-[46px]"
          >
            {saving ? 'Saving…' : user ? 'Save consent and continue' : 'Sign in to save consent'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/schemes')}
            className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium rounded-lg min-h-[46px]"
          >
            Browse public schemes without saving data
          </button>
        </div>

        {consents.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="text-base font-semibold text-slate-900">Recorded consent history</h3>
            <div className="divide-y divide-slate-100 text-sm">
              {consents.slice(0, 8).map((c) => (
                <div key={c.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                  <span className="text-slate-800 font-medium">{c.purpose.replace(/_/g, ' ')}</span>
                  <span className="text-slate-600 tabular-nums font-mono text-xs">
                    {c.granted ? 'Granted' : 'Declined'} · {new Date(c.grantedAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
};
