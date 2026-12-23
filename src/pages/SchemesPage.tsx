import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { AppShell } from '../components/Layout.tsx';
import { apiFetch } from '../lib/api.ts';
import { useApp } from '../context/AppContext.tsx';
import { INDIAN_STATES, INDIAN_UNION_TERRITORIES } from '../shared/states.ts';

interface SchemeRow {
  id: number;
  slug: string;
  name: string;
  department: string;
  category: string;
  categoryLabel?: string;
  level: 'central' | 'state';
  stateScope: string;
  description: string;
  sourceVerificationStatus: string;
  lastVerifiedDate: string;
  assessment: {
    overallStatus: string;
    matchedMemberLabel: string;
    relevanceReason: string;
  } | null;
}

const CATEGORIES = [
  'all',
  'Agriculture',
  'Education',
  'Scholarships',
  'Pension',
  'Social security',
  'Disability assistance',
  'Women and child welfare',
];

const STATUS_LABEL: Record<string, string> = {
  satisfied: 'All checked conditions satisfied',
  official_verification_required: 'Official verification required',
  more_information_required: 'More information required',
  not_satisfied: 'Not matched currently',
};

export const SchemesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, household, refreshHousehold, language, languageCode, strings } = useApp();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [level, setLevel] = useState<'all' | 'central' | 'state'>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [schemes, setSchemes] = useState<SchemeRow[]>([]);
  const [translationStatus, setTranslationStatus] = useState<'original' | 'translated' | 'fallback'>('original');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rerunning, setRerunning] = useState(false);

  const fetchSchemes = async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (query.trim()) qs.set('q', query.trim());
      if (category !== 'all') qs.set('category', category);
      if (level !== 'all') qs.set('level', level);
      qs.set('lang', languageCode);
      const res = await apiFetch<{
        schemes: SchemeRow[];
        translationStatus?: 'original' | 'translated' | 'fallback';
      }>(`/api/schemes?${qs.toString()}`);
      setSchemes(res.schemes ?? []);
      setTranslationStatus(res.translationStatus ?? 'original');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load schemes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchemes();
  }, [category, level, user, household?.updatedAt, languageCode]);

  const handleRerun = async () => {
    setRerunning(true);
    try {
      await apiFetch('/api/assessments/rerun', { method: 'POST' });
      await refreshHousehold();
      await fetchSchemes();
    } finally {
      setRerunning(false);
    }
  };

  return (
    <AppShell
      title="Government scheme discovery"
      breadcrumb="Household-matched records and official portals"
      backTo={user ? '/dashboard' : '/'}
    >
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchSchemes()}
                placeholder={strings.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm min-h-[44px]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
              {(['all', 'central', 'state'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md min-h-[36px] whitespace-nowrap ${
                    level === lvl ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl === 'all' ? 'All levels' : lvl === 'central' ? 'Central' : 'State (AP)'}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter schemes by state or union territory"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="px-3 py-2.5 border border-slate-300 rounded-lg bg-white text-sm text-slate-900 min-h-[44px] shrink-0"
            >
              <option value="all">All states &amp; UTs</option>
              <optgroup label="States (28)">
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Union Territories (8)">
                {INDIAN_UNION_TERRITORIES.map((ut) => (
                  <option key={ut} value={ut}>
                    {ut}
                  </option>
                ))}
              </optgroup>
            </select>

            <button
              type="button"
              onClick={fetchSchemes}
              className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg min-h-[44px] whitespace-nowrap"
            >
              {strings.searchButton}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  if (cat === 'all') searchParams.delete('category');
                  else searchParams.set('category', cat);
                  setSearchParams(searchParams, { replace: true });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors min-h-[34px] whitespace-nowrap ${
                  category === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat === 'all' ? strings.allCategories : cat}
              </button>
            ))}
          </div>
        </div>

        {household && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-700">
            <p>
              Showing rule-based assessments for <strong>{household.label}</strong>.
            </p>
            <button
              type="button"
              onClick={handleRerun}
              disabled={rerunning}
              className="text-blue-700 font-semibold hover:underline"
            >
              {rerunning ? 'Recalculating…' : 'Rerun eligibility checks'}
            </button>
          </div>
        )}

        {translationStatus === 'fallback' && languageCode !== 'en' && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {strings.translationFallbackNotice}
          </div>
        )}

        {error && (
          <div role="alert" className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
            {languageCode === 'en'
              ? 'Loading verified government schemes…'
              : `${strings.translatingLabel} ${language.nativeName}…`}
          </div>
        ) : schemes.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
            <p className="font-semibold text-slate-900">No schemes match your current filter</p>
            <p className="text-sm text-slate-600">Try clearing the search text or choosing "All categories".</p>
          </div>
        ) : (() => {
          const visibleSchemes =
            stateFilter === 'all'
              ? schemes
              : schemes.filter(
                  (s) =>
                    s.stateScope.toLowerCase() === 'all india' ||
                    s.stateScope.toLowerCase() === stateFilter.toLowerCase(),
                );

          if (visibleSchemes.length === 0) {
            return (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
                <p className="font-semibold text-slate-900">No schemes match your current filter</p>
                <p className="text-sm text-slate-600">
                  Try choosing &quot;All states &amp; UTs&quot; or clearing the search text.
                </p>
              </div>
            );
          }

          return (
            <div className="space-y-4">
              {visibleSchemes.map((scheme) => (
              <Link
                key={scheme.slug}
                to={`/schemes/${scheme.slug}`}
                className="block bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-6 transition-colors space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 max-w-3xl">
                    <p className="text-xs text-slate-500">
                      {scheme.categoryLabel || scheme.category} · {scheme.level === 'state' ? 'State' : 'Central'} ·{' '}
                      {scheme.stateScope} · Verified {scheme.lastVerifiedDate}
                    </p>
                    <h2 className="text-lg font-bold text-slate-900">{scheme.name}</h2>
                    <p className="text-sm text-slate-600">{scheme.description}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 whitespace-nowrap shrink-0">
                    {strings.openDetails}
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600">
                    {scheme.assessment ? (
                      <>
                        <strong className="text-slate-900">
                          {scheme.assessment.overallStatus === 'satisfied'
                            ? strings.statusSatisfied
                            : scheme.assessment.overallStatus === 'official_verification_required'
                              ? strings.statusOfficialCheck
                              : scheme.assessment.overallStatus === 'more_information_required'
                                ? strings.statusMoreInfo
                                : scheme.assessment.overallStatus === 'not_satisfied'
                                  ? strings.statusNotSatisfied
                                  : STATUS_LABEL[scheme.assessment.overallStatus] ??
                                    scheme.assessment.overallStatus}
                        </strong>{' '}
                        · {scheme.assessment.matchedMemberLabel} · {scheme.assessment.relevanceReason}
                      </>
                    ) : (
                      scheme.department
                    )}
                  </span>
                  <span className="text-slate-500">{scheme.sourceVerificationStatus}</span>
                </div>
              </Link>
              ))}
            </div>
          );
        })()}
      </div>
    </AppShell>
  );
};
