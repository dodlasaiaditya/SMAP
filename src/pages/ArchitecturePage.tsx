import React, { useState } from 'react';
import { AppShell } from '../components/Layout.tsx';
import { useApp } from '../context/AppContext.tsx';

const COMPONENTS = [
  { name: 'Citizen Frontend', status: 'Implemented', detail: 'React 19, TypeScript, React Router, Tailwind CSS v4, accessible mobile-first shell.' },
  { name: 'Authentication Service', status: 'Implemented', detail: 'Firebase Google Sign-In (cryptographic server verification) + PostgreSQL scrypt email/mobile password auth and hashed sessions.' },
  { name: 'API Backend Layer', status: 'Implemented', detail: 'Express + TypeScript server (runtime-compatible alternative to Python/FastAPI) with Zod validation, rate limits, and RBAC.' },
  { name: 'Consent & Privacy Service', status: 'Implemented', detail: 'Granular purpose-based consent records persisted in PostgreSQL with edit/delete profile controls.' },
  { name: 'AI Conversational Service', status: 'Implemented', detail: 'Server-side Gemini API (gemini-helium) grounded strictly in verified PostgreSQL scheme records.' },
  { name: 'Household Profile Processor', status: 'Implemented', detail: 'Natural-language text/voice extraction with explicit missing-detail flags and citizen confirmation.' },
  { name: 'Scheme Knowledge Base & Eligibility Engine', status: 'Implemented', detail: '10 verified demonstration schemes and deterministic condition-by-condition rule evaluation.' },
  { name: 'Document Readiness & Services Navigator', status: 'Implemented', detail: 'Persisted per-scheme document checklist and 6 verified digital service guides.' },
  { name: 'Feedback, Admin & Audit Logs', status: 'Implemented', detail: 'Role-protected scheme versioning, feedback triage, and immutable audit log entries.' },
  { name: 'Multilingual Speech (BHASHINI)', status: 'Demo fallback', detail: 'Full 23-language capability registry implemented. Live BHASHINI API hooks ready via server env vars; browser speech APIs act as labelled fallback.' },
  { name: 'SMS/Email Password Reset Gateway', status: 'Demo fallback', detail: 'Reset codes are hashed in PostgreSQL; demo preview shows the code inline until an SMS/SMTP provider is connected.' },
  { name: 'Official Portal Submission Connectors', status: 'Future integration', detail: 'Guidance only — direct government portal submission APIs require formal state/central department onboarding.' },
];

export const ArchitecturePage: React.FC = () => {
  const { user } = useApp();
  const [selected, setSelected] = useState(COMPONENTS[0]);

  return (
    <AppShell
      title="Technical architecture & database map"
      breadcrumb="Runtime stack decisions and live status"
      backTo={user ? '/dashboard' : '/'}
    >
      <div className="space-y-8">
        {/* Stack Adaptation Note */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-2 text-sm">
          <h2 className="text-lg font-bold text-slate-900">Runtime stack adaptation</h2>
          <p className="text-slate-700 leading-relaxed">
            BenefitBridge AI runs inside a Node.js + Vite TypeScript environment backed by hosted{' '}
            <strong>Cloud SQL for PostgreSQL</strong>. Accordingly, the API layer uses{' '}
            <strong>Express + Drizzle ORM</strong> (in place of Python/FastAPI) and styling uses{' '}
            <strong>Tailwind CSS v4</strong> (in place of Bootstrap 5) while preserving responsive
            grid layouts, server-side validation, role-based access control, relational migrations,
            and server-side Gemini AI integration.
          </p>
        </section>

        {/* Interactive Component Map */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Interactive system architecture</h2>
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 grid sm:grid-cols-2 gap-3">
              {COMPONENTS.map((c) => {
                const active = selected.name === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelected(c)}
                    className={`text-left p-4 rounded-xl border transition-colors ${
                      active
                        ? 'bg-blue-50 border-blue-400'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="font-semibold text-sm text-slate-900">{c.name}</p>
                    <p
                      className={`text-xs mt-1 ${
                        c.status === 'Implemented'
                          ? 'text-teal-800'
                          : c.status === 'Demo fallback'
                            ? 'text-amber-800'
                            : 'text-slate-500'
                      }`}
                    >
                      {c.status}
                    </p>
                  </button>
                );
              })}
            </div>
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <p className="text-xs font-medium text-slate-500">Selected component</p>
              <h3 className="text-lg font-bold text-slate-900">{selected.name}</h3>
              <p className="text-sm font-semibold text-teal-800">{selected.status}</p>
              <p className="text-sm text-slate-700 leading-relaxed">{selected.detail}</p>
            </div>
          </div>
        </section>

        {/* Database Relationship Summary */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">PostgreSQL relational schema (13 tables)</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            {[
              { table: 'users', rel: '1 → N sessions, consent_records, feedback, audit_logs · 1 → 1 households' },
              { table: 'sessions', rel: 'N → 1 users (SHA-256 token hashes)' },
              { table: 'password_reset_codes', rel: 'Hashed 6-digit reset codes with expiry' },
              { table: 'households', rel: '1 → N family_members, eligibility_assessments, document_progress' },
              { table: 'family_members', rel: 'N → 1 households (optional sensitive attributes nullable)' },
              { table: 'consent_records', rel: 'N → 1 users (granular purpose history)' },
              { table: 'schemes', rel: '1 → N scheme_versions, eligibility_assessments, document_progress' },
              { table: 'scheme_versions', rel: 'N → 1 schemes (admin change audit snapshots)' },
              { table: 'eligibility_assessments', rel: 'Unique (household_id, scheme_id) rule outputs' },
              { table: 'document_progress', rel: 'Unique (household_id, scheme_id, document_name)' },
              { table: 'digital_services', rel: 'Verified service navigation directory' },
              { table: 'feedback', rel: 'N → 1 users (triaged by admin)' },
              { table: 'audit_logs', rel: 'Security & admin action trail' },
            ].map((item) => (
              <div key={item.table} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="font-mono font-semibold text-slate-900 text-xs">{item.table}</p>
                <p className="text-xs text-slate-600 mt-1">{item.rel}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
};
