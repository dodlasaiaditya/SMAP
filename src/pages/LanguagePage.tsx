import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Search } from 'lucide-react';
import { AppShell } from '../components/Layout.tsx';
import { useApp } from '../context/AppContext.tsx';

export const LanguagePage: React.FC = () => {
  const { languages, languageCode, setLanguageCode, bhashiniNotice, user } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const filtered = languages.filter(
    (l) =>
      l.name.toLowerCase().includes(query.toLowerCase()) ||
      l.nativeName.toLowerCase().includes(query.toLowerCase()) ||
      l.script.toLowerCase().includes(query.toLowerCase()),
  );

  const handleSelect = async (code: string) => {
    await setLanguageCode(code);
  };

  return (
    <AppShell
      title="Preferred language & capability registry"
      breadcrumb="Step 1 of onboarding"
      backTo={user ? '/dashboard' : '/'}
    >
      <div className="space-y-6">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5 text-sm text-amber-950">
          <p className="font-semibold mb-1">Multilingual service mode</p>
          <p>{bhashiniNotice}</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search all 23 languages (e.g., Telugu, Hindi, Odia)…"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm min-h-[44px]"
            />
          </div>

          <button
            type="button"
            onClick={() => navigate(user ? '/consent' : '/schemes')}
            className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg min-h-[44px] whitespace-nowrap"
          >
            {user ? 'Continue to privacy consent' : 'Continue with selected language'}
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4">Script</th>
                  <th className="py-3 px-4">UI Translation</th>
                  <th className="py-3 px-4">AI Text</th>
                  <th className="py-3 px-4">Browser Voice Input</th>
                  <th className="py-3 px-4">Browser Read Aloud</th>
                  <th className="py-3 px-4 text-right">Select</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((lang) => {
                  const selected = lang.code === languageCode;
                  return (
                    <tr
                      key={lang.code}
                      className={selected ? 'bg-blue-50/60' : 'hover:bg-slate-50'}
                    >
                      <td className="py-3.5 px-4" data-no-translate="true">
                        <p className="font-semibold text-slate-900">{lang.nativeName}</p>
                        <p className="text-xs text-slate-500">{lang.name}</p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600" data-no-translate="true">{lang.script}</td>
                      <td className="py-3.5 px-4 text-teal-800 font-medium">
                        {lang.uiTranslated ? 'Full site' : 'English fallback'}
                      </td>
                      <td className="py-3.5 px-4 text-teal-800 font-medium">Available</td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {lang.browserSttCode ? `Fallback (${lang.browserSttCode})` : 'Not listed'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {lang.browserTtsSupported ? 'Fallback available' : 'Not listed'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleSelect(lang.code)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold min-h-[38px] whitespace-nowrap ${
                            selected
                              ? 'bg-blue-700 text-white'
                              : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                          {selected ? 'Selected' : 'Use'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
