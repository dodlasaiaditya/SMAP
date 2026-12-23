import React, { useEffect, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { AppShell } from '../components/Layout.tsx';
import { apiFetch } from '../lib/api.ts';
import { useApp } from '../context/AppContext.tsx';

interface DigitalService {
  id: number;
  slug: string;
  name: string;
  category: string;
  categoryLabel?: string;
  department: string;
  description: string;
  requiredInfoJson: string[];
  documentsJson: string[];
  stepsJson: string[];
  officialPortalUrl: string;
  verificationStatus: string;
  lastVerifiedDate: string;
}

const SERVICE_CATEGORIES = [
  'all',
  'Certificates',
  'Education',
  'Agriculture',
  'Social security',
  'Welfare services',
];

export const DigitalServicesPage: React.FC = () => {
  const { user, language, languageCode, strings } = useApp();
  const [services, setServices] = useState<DigitalService[]>([]);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [translationStatus, setTranslationStatus] = useState<'original' | 'translated' | 'fallback'>('original');
  const [loading, setLoading] = useState(true);

  const loadServices = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (category !== 'all') qs.set('category', category);
      if (query.trim()) qs.set('q', query.trim());
      qs.set('lang', languageCode);
      const res = await apiFetch<{
        services: DigitalService[];
        translationStatus?: 'original' | 'translated' | 'fallback';
      }>(`/api/services?${qs.toString()}`);
      setServices(res.services ?? []);
      setTranslationStatus(res.translationStatus ?? 'original');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, [category, languageCode]);

  const handleSearch = async () => {
    await loadServices();
  };

  return (
    <AppShell
      title="Digital government services navigator"
      breadcrumb="Certificates, portals, and e-KYC guidance"
      backTo={user ? '/dashboard' : '/'}
    >
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Search services (e.g., Income Certificate, NSP, SADAREM)…"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm min-h-[44px]"
              />
            </div>
            <button
              type="button"
              onClick={handleSearch}
              className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg min-h-[44px]"
            >
              Search
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SERVICE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium min-h-[34px] ${
                  category === c ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {c === 'all' ? 'All services' : c}
              </button>
            ))}
          </div>
        </div>

        {translationStatus === 'fallback' && languageCode !== 'en' && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
            {strings.translationFallbackNotice}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-600">
            {languageCode !== 'en'
              ? `${strings.translatingLabel} ${language.nativeName}…`
              : 'Loading verified digital services…'}
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {services.map((svc) => (
              <article
                key={svc.slug}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    {svc.categoryLabel || svc.category} · {svc.verificationStatus} · Verified {svc.lastVerifiedDate}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900">{svc.name}</h2>
                  <p className="text-xs text-slate-600">{svc.department}</p>
                  <p className="text-sm text-slate-700 leading-relaxed">{svc.description}</p>

                  <div className="text-xs text-slate-700 space-y-1 pt-2 border-t border-slate-100">
                    <p className="font-semibold text-slate-900">{strings.requiredDocsLabel}:</p>
                    <p>{svc.documentsJson.join(' · ')}</p>
                  </div>

                  <div className="text-xs text-slate-700 space-y-1">
                    <p className="font-semibold text-slate-900">{strings.stepsLabel}:</p>
                    <ol className="list-decimal pl-4 space-y-1">
                      {svc.stepsJson.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                <a
                  href={svc.officialPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg min-h-[44px]"
                >
                  {strings.openApplicationPortal}
                  <ExternalLink className="w-4 h-4" />
                </a>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};
