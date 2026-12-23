import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AppShell } from '../components/Layout.tsx';
import { apiFetch } from '../lib/api.ts';
import { useApp } from '../context/AppContext.tsx';

interface SchemeItem {
  id: number;
  slug: string;
  name: string;
  category: string;
  categoryLabel?: string;
  level: string;
  department: string;
  sourceVerificationStatus: string;
  assessment: {
    overallStatus: string;
    matchedMemberLabel: string;
    relevanceReason: string;
    missingInfoJson: string[];
  } | null;
}

const STATUS_LABELS: Record<string, string> = {
  satisfied: 'All checked conditions satisfied',
  official_verification_required: 'Official verification required',
  more_information_required: 'More information required',
  not_satisfied: 'Not matched currently',
};

export const DashboardPage: React.FC = () => {
  const { user, household, members, language, languageCode, strings, refreshHousehold } = useApp();
  const [schemes, setSchemes] = useState<SchemeItem[]>([]);
  const [docItems, setDocItems] = useState<Array<{ status: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [demoLoading, setDemoLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const schemeRes = await apiFetch<{ schemes: SchemeItem[] }>(
        `/api/schemes?lang=${encodeURIComponent(languageCode)}`,
      );
      setSchemes(schemeRes.schemes ?? []);
      if (user) {
        const docRes = await apiFetch<{ items: Array<{ status: string }> }>('/api/documents');
        setDocItems(docRes.items ?? []);
      }
    } catch {
      // Handled by empty states
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user, household?.updatedAt, languageCode]);

  const handleLoadDemo = async () => {
    setDemoLoading(true);
    try {
      await apiFetch('/api/household/load-demo', { method: 'POST' });
      await refreshHousehold();
      await loadData();
    } finally {
      setDemoLoading(false);
    }
  };

  const completionPercent = household
    ? Math.min(
        100,
        [
          Boolean(household.state),
          Boolean(household.district),
          household.annualIncomeInr !== null,
          members.length > 0,
          household.confirmed,
        ].filter(Boolean).length * 20,
      )
    : 0;

  const relevantSchemes = schemes.filter(
    (s) => s.assessment && s.assessment.overallStatus !== 'not_satisfied',
  );
  const availableDocs = docItems.filter((d) => d.status === 'available').length;
  const totalMissingInfoCount = relevantSchemes.reduce(
    (acc, s) => acc + ((s.assessment?.missingInfoJson as string[])?.length ?? 0),
    0,
  );

  return (
    <AppShell title={strings.dashboard} breadcrumb={`Preferred language: ${language.nativeName}`}>
      <div className="space-y-8">
        {/* Welcome banner */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-900">
              {strings.welcomeBack}
              {user ? `, ${user.displayName}` : ''}
            </h2>
            <p className="text-slate-600">
              {household
                ? `Active profile: ${household.label}${household.district ? ` · ${household.district}, ${household.state}` : ''}.`
                : 'Start by creating your household profile or loading the fictional Visakhapatnam demonstration family to see scheme matching in action.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/assistant"
              className="px-5 py-3 bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold rounded-lg min-h-[44px] inline-flex items-center whitespace-nowrap"
            >
              {strings.askAssistant}
            </Link>
            <Link
              to="/profile"
              className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-semibold rounded-lg min-h-[44px] inline-flex items-center whitespace-nowrap"
            >
              {household ? 'Edit household' : 'Create household'}
            </Link>
          </div>
        </section>

        {/* Summary metrics */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
            <p className="text-xs text-slate-500">Profile completion</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {completionPercent}%
            </p>
            <p className="text-xs text-slate-600">
              {household?.confirmed ? 'Confirmed by citizen' : 'Needs confirmation'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
            <p className="text-xs text-slate-500">Relevant schemes found</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {household ? relevantSchemes.length : '—'}
            </p>
            <p className="text-xs text-slate-600">Out of {schemes.length} verified records</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
            <p className="text-xs text-slate-500">Missing profile details</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {household ? totalMissingInfoCount : '—'}
            </p>
            <p className="text-xs text-slate-600">Across matched scheme checks</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
            <p className="text-xs text-slate-500">Documents marked ready</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {availableDocs}
            </p>
            <p className="text-xs text-slate-600">Tracked in your checklists</p>
          </div>
        </section>

        {/* Demo Household quick prompt if none exists */}
        {!household && user && (
          <section className="bg-blue-50 border border-blue-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-semibold text-blue-950">Try the fictional Visakhapatnam family</h3>
              <p className="text-sm text-blue-900">
                Father (45, farmer), Mother (40, self-employed), Daughter (15, Class 10), Son (19,
                engineering), Grandmother (65), annual income ₹1,20,000. Fully editable and labelled as demo data.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLoadDemo}
              disabled={demoLoading}
              className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg min-h-[44px] whitespace-nowrap shrink-0"
            >
              {demoLoading ? 'Loading…' : 'Load demo household'}
            </button>
          </section>
        )}

        {/* Recommended schemes list */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-xl font-bold text-slate-900">
              {household ? 'Recommended schemes for your household' : 'Verified schemes catalogue'}
            </h3>
            <Link to="/schemes" className="text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap">
              View all schemes
            </Link>
          </div>

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
              Loading schemes…
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {(household ? relevantSchemes : schemes).slice(0, 5).map((s) => (
                <Link
                  key={s.slug}
                  to={`/schemes/${s.slug}`}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500">
                      {s.categoryLabel || s.category} · {s.level === 'state' ? 'State (AP)' : 'Central'}
                      {s.assessment ? ` · ${s.assessment.matchedMemberLabel}` : ''}
                    </p>
                    <h4 className="font-semibold text-slate-900">{s.name}</h4>
                    <p className="text-sm text-slate-600">
                      {s.assessment ? s.assessment.relevanceReason : s.department}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-sm font-medium text-blue-700">
                    <span className="text-xs text-slate-700 font-normal">
                      {s.assessment
                        ? s.assessment.overallStatus === 'satisfied'
                          ? strings.statusSatisfied
                          : s.assessment.overallStatus === 'not_satisfied'
                            ? strings.statusNotSatisfied
                            : s.assessment.overallStatus === 'more_information_required'
                              ? strings.statusMoreInfo
                              : s.assessment.overallStatus === 'official_verification_required'
                                ? strings.statusOfficialCheck
                                : STATUS_LABELS[s.assessment.overallStatus] ?? s.assessment.overallStatus
                        : strings.openDetails}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </Link>
              ))}
              {household && relevantSchemes.length === 0 && (
                <div className="p-6 text-sm text-slate-600">
                  No matching schemes found for the current household fields. Update your household
                  profile or browse all 10 schemes to check optional conditions.
                </div>
              )}
            </div>
          )}
        </section>

        {/* Action plan shortcuts */}
        <section className="grid md:grid-cols-3 gap-5">
          {[
            {
              title: strings.actionPlan,
              body: 'Open any matched scheme to mark documents as ready and follow numbered application steps.',
              to: '/schemes',
              cta: 'Open action plan',
            },
            {
              title: strings.services,
              body: 'Need an Income Certificate, Community Certificate, or PM-KISAN e-KYC? Follow official guides.',
              to: '/services',
              cta: 'Browse digital services',
            },
            {
              title: strings.feedback,
              body: 'Report incorrect details, translation issues, or confusion so administrators can verify them.',
              to: '/feedback',
              cta: 'Send feedback',
            },
          ].map((item) => (
            <div key={item.title} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <h4 className="font-semibold text-slate-900">{item.title}</h4>
                <p className="text-sm text-slate-600">{item.body}</p>
              </div>
              <Link to={item.to} className="text-sm font-semibold text-blue-700 hover:underline">
                {item.cta}
              </Link>
            </div>
          ))}
        </section>

        <p className="text-xs text-slate-500">{strings.officialDisclaimer}</p>
      </div>
    </AppShell>
  );
};
