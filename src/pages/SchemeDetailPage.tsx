import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { AppShell } from '../components/Layout.tsx';
import { apiFetch } from '../lib/api.ts';
import { useApp } from '../context/AppContext.tsx';

interface SchemeDetail {
  id: number;
  slug: string;
  name: string;
  department: string;
  category: string;
  categoryLabel?: string;
  level: string;
  stateScope: string;
  stateScopeLabel?: string;
  description: string;
  purpose: string;
  benefitsSummary: string;
  benefitAmountNote: string;
  whereToApply: string;
  officialSourceUrl: string;
  applicationPortalUrl: string;
  sourceVerificationStatus: string;
  lastVerifiedDate: string;
  documentsJson: Array<{
    canonicalName?: string;
    name: string;
    required: boolean;
    purpose: string;
    verificationNote?: string;
  }>;
  applicationStepsJson: string[];
}

interface ConditionResult {
  ruleId: string;
  label: string;
  status: string;
  explanation: string;
  observedValue: string;
  sourceLabel: string;
}

interface AssessmentDetail {
  overallStatus: string;
  matchedMemberLabel: string;
  conditionsJson: ConditionResult[];
  missingInfoJson: string[];
  relevanceReason: string;
  assessedAt: string;
}

const CONDITION_LABEL: Record<string, string> = {
  satisfied: 'Satisfied',
  not_satisfied: 'Not satisfied',
  more_information_required: 'More information required',
  official_verification_required: 'Official verification required',
};

const CONDITION_COLOR: Record<string, string> = {
  satisfied: 'text-teal-800 font-semibold',
  not_satisfied: 'text-red-700 font-semibold',
  more_information_required: 'text-amber-800 font-semibold',
  official_verification_required: 'text-blue-800 font-semibold',
};

export const SchemeDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user, language, languageCode, strings } = useApp();

  const [scheme, setScheme] = useState<SchemeDetail | null>(null);
  const [assessment, setAssessment] = useState<AssessmentDetail | null>(null);
  const [docStatusMap, setDocStatusMap] = useState<Record<string, string>>({});
  const [translationStatus, setTranslationStatus] = useState<'original' | 'translated' | 'fallback'>('original');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingDoc, setSavingDoc] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!slug) return;
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch<{
          scheme: SchemeDetail;
          assessment: AssessmentDetail | null;
          documentProgress: Array<{ documentName: string; status: string }>;
          translationStatus?: 'original' | 'translated' | 'fallback';
        }>(`/api/schemes/${slug}?lang=${encodeURIComponent(languageCode)}`);
        setScheme(res.scheme);
        setAssessment(res.assessment);
        setTranslationStatus(res.translationStatus ?? 'original');
        const map: Record<string, string> = {};
        for (const row of res.documentProgress ?? []) {
          map[row.documentName] = row.status;
        }
        setDocStatusMap(map);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load scheme details.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [slug, user, languageCode]);

  const handleDocStatus = async (documentName: string, status: string) => {
    if (!scheme || !user) return;
    setSavingDoc(documentName);
    setDocStatusMap((prev) => ({ ...prev, [documentName]: status }));
    try {
      await apiFetch('/api/documents', {
        method: 'PUT',
        body: JSON.stringify({ schemeId: scheme.id, documentName, status }),
      });
    } catch {
      // Revert only if needed
    } finally {
      setSavingDoc(null);
    }
  };

  if (loading) {
    return (
      <AppShell title={strings.schemes} backTo="/schemes">
        <p className="text-sm text-slate-600">
          {languageCode !== 'en'
            ? `${strings.translatingLabel} ${language.nativeName}…`
            : 'Loading scheme information…'}
        </p>
      </AppShell>
    );
  }

  if (error || !scheme) {
    return (
      <AppShell title="Scheme not found" backTo="/schemes">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm text-red-800">
          {error || 'This scheme record could not be found.'}
        </div>
      </AppShell>
    );
  }

  const getStatusText = (status: string) => {
    if (status === 'satisfied') return strings.statusSatisfied;
    if (status === 'not_satisfied') return strings.statusNotSatisfied;
    if (status === 'more_information_required') return strings.statusMoreInfo;
    if (status === 'official_verification_required') return strings.statusOfficialCheck;
    return CONDITION_LABEL[status] ?? status;
  };

  const docs = scheme.documentsJson ?? [];
  const availableCount = docs.filter((d) => docStatusMap[d.canonicalName || d.name] === 'available').length;

  return (
    <AppShell
      title={scheme.name}
      breadcrumb={`${scheme.categoryLabel || scheme.category} · ${scheme.level === 'state' ? 'State' : 'Central'} · ${scheme.stateScopeLabel || scheme.stateScope}`}
      backTo="/schemes"
    >
      <div className="space-y-8">
        {translationStatus === 'fallback' && languageCode !== 'en' && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
            {strings.translationFallbackNotice}
          </div>
        )}

        {/* Overview */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
          <p className="text-xs text-slate-500">
            {scheme.department} · Last verified {scheme.lastVerifiedDate}
          </p>
          <p className="text-base text-slate-800 leading-relaxed">{scheme.description}</p>
          <div className="grid md:grid-cols-2 gap-6 pt-3 border-t border-slate-200 text-sm">
            <div>
              <h2 className="font-semibold text-slate-900 mb-1">{strings.purposeTitle}</h2>
              <p className="text-slate-600">{scheme.purpose}</p>
            </div>
            <div>
              <h2 className="font-semibold text-slate-900 mb-1">{strings.benefitsSummaryTitle}</h2>
              <p className="text-slate-600">{scheme.benefitsSummary}</p>
              <p className="text-xs text-slate-500 mt-1.5">{scheme.benefitAmountNote}</p>
            </div>
          </div>
        </section>

        {/* Condition-by-condition eligibility */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{strings.eligibilityTitle}</h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Deterministic rule-based check against your confirmed household profile.
              </p>
            </div>
            <Link
              to="/profile"
              className="text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap"
            >
              Update household profile
            </Link>
          </div>

          {!assessment ? (
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700">
              {user
                ? 'Save or load your household profile to run condition-by-condition checks for this scheme.'
                : 'Sign in and save your household profile to see personalised condition checks.'}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm space-y-1">
                <p className="font-semibold text-slate-900">
                  <span className={CONDITION_COLOR[assessment.overallStatus] ?? 'text-slate-800'}>
                    {getStatusText(assessment.overallStatus)}
                  </span>{' '}
                  · {assessment.matchedMemberLabel}
                </p>
                <p className="text-slate-700">{assessment.relevanceReason}</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-600">
                      <th className="py-2.5 pr-4">Condition</th>
                      <th className="py-2.5 pr-4">Result</th>
                      <th className="py-2.5 pr-4">Your profile</th>
                      <th className="py-2.5">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(assessment.conditionsJson ?? []).map((c) => (
                      <tr key={c.ruleId}>
                        <td className="py-3.5 pr-4">
                          <p className="font-medium text-slate-900">{c.label}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{c.explanation}</p>
                        </td>
                        <td className={`py-3.5 pr-4 whitespace-nowrap ${CONDITION_COLOR[c.status] ?? 'text-slate-700'}`}>
                          {getStatusText(c.status)}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700">{c.observedValue}</td>
                        <td className="py-3.5 text-xs text-slate-500">{c.sourceLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Document readiness checklist */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{strings.documentsChecklistTitle}</h2>
              <p className="text-sm text-slate-600">
                Do not enter or upload real Aadhaar or bank details for demonstration purposes.
              </p>
            </div>
            <p className="text-sm font-mono tabular-nums text-slate-700">
              {availableCount} / {docs.length}
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {docs.map((doc) => {
              const dbKey = doc.canonicalName || doc.name;
              const current = docStatusMap[dbKey] || (doc.required ? 'missing' : 'verification_required');
              return (
                <div
                  key={dbKey}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 max-w-2xl">
                    <p className="font-medium text-slate-900">
                      {doc.name}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        · {doc.required ? 'Required' : 'Optional / conditional'}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600">{doc.purpose}</p>
                    {doc.verificationNote && (
                      <p className="text-xs text-amber-800">{doc.verificationNote}</p>
                    )}
                  </div>
                  <select
                    disabled={!user || savingDoc === dbKey}
                    value={current}
                    onChange={(e) => handleDocStatus(dbKey, e.target.value)}
                    aria-label={`Preparation status for ${doc.name}`}
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm min-h-[42px] shrink-0"
                  >
                    <option value="available">{strings.docAvailable}</option>
                    <option value="missing">{strings.docMissing}</option>
                    <option value="required">{strings.docRequired}</option>
                    <option value="verification_required">{strings.docNeedsVerification}</option>
                    <option value="not_applicable">{strings.docNotApplicable}</option>
                  </select>
                </div>
              );
            })}
          </div>
        </section>

        {/* Application steps */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">{strings.howToApplyTitle}</h2>
          <p className="text-sm text-slate-600">
            {strings.whereToApplyLabel}: {scheme.whereToApply}
          </p>
          <ol className="space-y-3 list-decimal pl-5 text-sm text-slate-800 leading-relaxed">
            {(scheme.applicationStepsJson ?? []).map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <p className="text-xs text-slate-500 pt-2">
            BenefitBridge AI provides information and preparation guidance only. Actual application
            submission takes place on the official government portal or designated office.
          </p>
        </section>

        {/* Official Sources */}
        <section className="bg-slate-900 text-white rounded-xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold">{strings.officialSourcesTitle}</h2>
          <p className="text-sm text-slate-300">
            {scheme.sourceVerificationStatus} · {scheme.lastVerifiedDate}
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={scheme.officialSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-900 hover:bg-slate-100 rounded-lg text-sm font-semibold min-h-[44px]"
            >
              {strings.openOfficialSource}
              <ExternalLink className="w-4 h-4" />
            </a>
            <a
              href={scheme.applicationPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-600 text-white hover:bg-teal-700 rounded-lg text-sm font-semibold min-h-[44px]"
            >
              {strings.openApplicationPortal}
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
          <p className="text-xs text-slate-400">{strings.officialDisclaimer}</p>
        </section>
      </div>
    </AppShell>
  );
};
