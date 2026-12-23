import React, { useEffect, useState } from 'react';
import { AppShell } from '../components/Layout.tsx';
import { apiFetch, ApiError } from '../lib/api.ts';
import { useApp } from '../context/AppContext.tsx';

interface AdminOverview {
  stats: {
    usersCount: number;
    householdsCount: number;
    schemesCount: number;
    servicesCount: number;
    openFeedbackCount: number;
  };
  schemes: Array<{
    id: number;
    slug: string;
    name: string;
    department: string;
    description: string;
    benefitsSummary: string;
    benefitAmountNote: string;
    officialSourceUrl: string;
    applicationPortalUrl: string;
    sourceVerificationStatus: string;
    lastVerifiedDate: string;
    isActive: boolean;
    version: number;
  }>;
  feedback: Array<{
    id: number;
    category: string;
    priority: string;
    status: string;
    subject: string;
    message: string;
    resolutionNotes: string;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: number;
    actorLabel: string;
    action: string;
    entityType: string;
    entityId: string;
    summary: string;
    createdAt: string;
  }>;
}

export const AdminPage: React.FC = () => {
  const { user } = useApp();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<'schemes' | 'feedback' | 'audit'>('schemes');
  const [editingScheme, setEditingScheme] = useState<AdminOverview['schemes'][number] | null>(null);
  const [changeNote, setChangeNote] = useState('Verified official portal status');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const res = await apiFetch<AdminOverview>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Administrator access is required to view this dashboard.',
      );
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      load();
    }
  }, [user]);

  const handleSaveScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingScheme) return;
    setNotice(null);
    setError(null);
    try {
      await apiFetch(`/api/admin/schemes/${editingScheme.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...editingScheme, changeNote }),
      });
      setEditingScheme(null);
      setNotice('Scheme record updated and new version saved in audit history.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save scheme update.');
    }
  };

  const handleUpdateFeedback = async (id: number, status: string, resolutionNotes: string) => {
    setNotice(null);
    try {
      await apiFetch(`/api/admin/feedback/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, resolutionNotes }),
      });
      setNotice(`Feedback #${id} updated.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update feedback.');
    }
  };

  if (user?.role !== 'admin') {
    return (
      <AppShell title="Administrator dashboard" backTo="/dashboard">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm text-red-900">
          This area is protected by backend role-based access control. Sign in with an authorized
          administrator account to manage schemes, verification status, feedback, and audit logs.
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Administrator dashboard" breadcrumb="Scheme verification, feedback & audit" backTo="/dashboard">
      <div className="space-y-6">
        {error && <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">{error}</div>}
        {notice && <div className="p-4 rounded-lg bg-teal-50 border border-teal-200 text-sm text-teal-900">{notice}</div>}

        {data && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Users', value: data.stats.usersCount },
                { label: 'Households', value: data.stats.householdsCount },
                { label: 'Schemes', value: data.stats.schemesCount },
                { label: 'Services', value: data.stats.servicesCount },
                { label: 'Open feedback', value: data.stats.openFeedbackCount },
              ].map((s) => (
                <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">{s.label}</p>
                  <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
              {(['schemes', 'feedback', 'audit'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`px-4 py-2 text-sm font-medium rounded-md min-h-[40px] capitalize ${
                    tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {t === 'audit' ? 'Audit logs' : t}
                </button>
              ))}
            </div>

            {tab === 'schemes' && (
              <div className="space-y-4">
                {editingScheme && (
                  <form
                    onSubmit={handleSaveScheme}
                    className="bg-white border border-blue-300 rounded-xl p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900">Edit scheme record (v{editingScheme.version})</h3>
                      <button
                        type="button"
                        onClick={() => setEditingScheme(null)}
                        className="text-sm text-slate-600 hover:text-slate-900"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <label className="block font-medium mb-1">Scheme name</label>
                        <input
                          type="text"
                          value={editingScheme.name}
                          onChange={(e) => setEditingScheme({ ...editingScheme, name: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-medium mb-1">Last verified date</label>
                        <input
                          type="date"
                          value={editingScheme.lastVerifiedDate}
                          onChange={(e) =>
                            setEditingScheme({ ...editingScheme, lastVerifiedDate: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-medium mb-1">Official source URL</label>
                        <input
                          type="url"
                          value={editingScheme.officialSourceUrl}
                          onChange={(e) =>
                            setEditingScheme({ ...editingScheme, officialSourceUrl: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-medium mb-1">Verification status</label>
                        <input
                          type="text"
                          value={editingScheme.sourceVerificationStatus}
                          onChange={(e) =>
                            setEditingScheme({
                              ...editingScheme,
                              sourceVerificationStatus: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Version change note</label>
                      <input
                        type="text"
                        value={changeNote}
                        onChange={(e) => setChangeNote(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg min-h-[42px]"
                    >
                      Save new version
                    </button>
                  </form>
                )}

                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                  {data.schemes.map((s) => (
                    <div key={s.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold text-slate-900">{s.name}</p>
                        <p className="text-xs text-slate-500">
                          v{s.version} · Verified {s.lastVerifiedDate} · {s.sourceVerificationStatus}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingScheme(s)}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold rounded-lg min-h-[38px]"
                      >
                        Edit &amp; verify
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'feedback' && (
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                {data.feedback.length === 0 ? (
                  <p className="p-6 text-sm text-slate-600">No citizen feedback submissions yet.</p>
                ) : (
                  data.feedback.map((f) => (
                    <div key={f.id} className="p-5 space-y-3 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-slate-900">
                          #{f.id} · {f.subject}
                        </p>
                        <span className="text-xs text-slate-500">
                          {f.category} · {f.priority} · {new Date(f.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-slate-600">{f.message}</p>
                      <div className="flex flex-wrap items-center gap-3">
                        <select
                          value={f.status}
                          onChange={(e) =>
                            handleUpdateFeedback(f.id, e.target.value, f.resolutionNotes)
                          }
                          className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-xs min-h-[36px]"
                        >
                          <option value="open">Open</option>
                          <option value="in_review">In review</option>
                          <option value="resolved">Resolved</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateFeedback(
                              f.id,
                              'resolved',
                              'Reviewed and updated against official portal guidance.',
                            )
                          }
                          className="text-xs font-semibold text-teal-800 hover:underline"
                        >
                          Mark resolved
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'audit' && (
              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                      <th className="py-3 px-4">Time</th>
                      <th className="py-3 px-4">Actor</th>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-slate-800">{log.actorLabel}</td>
                        <td className="py-3 px-4 text-xs font-mono text-slate-700">{log.action}</td>
                        <td className="py-3 px-4 text-slate-600">{log.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
};
