import React from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/Layout.tsx';
import { useApp } from '../context/AppContext.tsx';

export const SettingsPage: React.FC = () => {
  const { user, language, largeTextMode, lowBandwidthMode, setDisplayModes } = useApp();

  return (
    <AppShell title="Settings & accessibility" breadcrumb="Control readability and data use" backTo="/dashboard">
      <div className="max-w-2xl space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          <div className="p-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-slate-900">Preferred language</h2>
              <p className="text-sm text-slate-600">
                Currently using{' '}
                <span data-no-translate="true">
                  {language.nativeName} ({language.name})
                </span>
              </p>
            </div>
            <Link
              to="/languages"
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-medium rounded-lg min-h-[42px] inline-flex items-center whitespace-nowrap"
            >
              Change language
            </Link>
          </div>

          <label className="p-6 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <h2 className="font-semibold text-slate-900">Large readable text</h2>
              <p className="text-sm text-slate-600">
                Increases font sizes across the platform for easier reading on phones and desktops.
              </p>
            </div>
            <input
              type="checkbox"
              checked={largeTextMode}
              onChange={(e) => setDisplayModes({ largeTextMode: e.target.checked })}
              className="h-5 w-5 rounded border-slate-300 text-blue-700"
            />
          </label>

          <label className="p-6 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <h2 className="font-semibold text-slate-900">Low-bandwidth mode</h2>
              <p className="text-sm text-slate-600">
                Pauses editorial photos and decorative media to load faster on slower mobile networks.
              </p>
            </div>
            <input
              type="checkbox"
              checked={lowBandwidthMode}
              onChange={(e) => setDisplayModes({ lowBandwidthMode: e.target.checked })}
              className="h-5 w-5 rounded border-slate-300 text-blue-700"
            />
          </label>

          <div className="p-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-slate-900">Privacy &amp; consent controls</h2>
              <p className="text-sm text-slate-600">
                Review consent records or delete your saved household profile anytime.
              </p>
            </div>
            <Link
              to="/consent"
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-medium rounded-lg min-h-[42px] inline-flex items-center whitespace-nowrap"
            >
              Manage privacy
            </Link>
          </div>
        </div>

        {user && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600 space-y-1">
            <p className="font-semibold text-slate-900">Signed-in account</p>
            <p>
              Name: <span data-no-translate="true">{user.displayName}</span>
            </p>
            {user.email && (
              <p>
                Email: <span data-no-translate="true">{user.email}</span>
              </p>
            )}
            {user.mobile && (
              <p>
                Mobile: <span data-no-translate="true">{user.mobile}</span>
              </p>
            )}
            <p>Role: {user.role}</p>
          </div>
        )}
      </div>
    </AppShell>
  );
};
