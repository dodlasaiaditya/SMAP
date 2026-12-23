import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../components/Layout.tsx';
import { VoiceInputButton } from '../components/VoiceControls.tsx';
import { apiFetch, ApiError } from '../lib/api.ts';
import { useApp, type FamilyMember, type HouseholdProfile } from '../context/AppContext.tsx';
import {
  ALL_INDIAN_STATES_AND_UTS,
  INDIAN_STATES,
  INDIAN_UNION_TERRITORIES,
} from '../shared/states.ts';

const EMPTY_MEMBER: FamilyMember = {
  relation: 'Family Member',
  nameLabel: 'Member',
  age: null,
  gender: 'not_provided',
  occupation: '',
  educationLevel: '',
  isStudent: false,
  institutionType: 'not_provided',
  isFarmer: false,
  cultivatesLand: null,
  isWidow: null,
  hasDisability: null,
  disabilityPercent: null,
  socialCategory: 'prefer_not_to_disclose',
  religion: 'prefer_not_to_disclose',
  maritalStatus: 'not_provided',
  isPregnantOrLactating: null,
  annualIncomeInr: null,
  notes: '',
};

interface ExtractedResponse {
  state: string | null;
  district: string | null;
  ruralUrban: 'rural' | 'urban' | 'not_provided';
  annualIncomeInr: number | null;
  landOwnedAcres: string | null;
  members: Array<{
    relation: string;
    nameLabel: string;
    age: number | null;
    gender: 'male' | 'female' | 'other' | 'not_provided';
    occupation: string;
    educationLevel: string;
    isStudent: boolean;
    isFarmer: boolean;
    isWidow: boolean | null;
    hasDisability: boolean | null;
    disabilityPercent: number | null;
    isPregnantOrLactating: boolean | null;
  }>;
  missingDetails: string[];
  clarificationQuestions: string[];
  extractionNote: string;
}

export const HouseholdProfilePage: React.FC = () => {
  const { user, household, members, languageCode, refreshHousehold } = useApp();
  const navigate = useNavigate();

  const [freeText, setFreeText] = useState(
    'I am a farmer in Visakhapatnam, Andhra Pradesh. My wife is self-employed. My daughter studies in Class 10, my son studies engineering, and my mother is 65 years old. Our annual household income is around 120000 rupees.',
  );
  const [form, setForm] = useState<HouseholdProfile>({
    label: 'My Household',
    isDemo: false,
    state: 'Andhra Pradesh',
    district: '',
    ruralUrban: 'not_provided',
    annualIncomeInr: null,
    landOwnedAcres: null,
    rationCardType: 'not_provided',
    housingType: 'not_provided',
    confirmed: false,
  });
  const [memberList, setMemberList] = useState<FamilyMember[]>([]);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [missingDetails, setMissingDetails] = useState<string[]>([]);
  const [clarifications, setClarifications] = useState<string[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (household) {
      setForm({
        label: household.label,
        isDemo: household.isDemo,
        state: household.state,
        district: household.district,
        ruralUrban: household.ruralUrban,
        annualIncomeInr: household.annualIncomeInr,
        landOwnedAcres: household.landOwnedAcres,
        rationCardType: household.rationCardType,
        housingType: household.housingType,
        confirmed: household.confirmed,
      });
    }
    if (members.length > 0) {
      setMemberList(members);
    }
  }, [household, members]);

  const handleExtract = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setExtracting(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await apiFetch<{ extracted: ExtractedResponse }>('/api/ai/extract-profile', {
        method: 'POST',
        body: JSON.stringify({ description: freeText, languageCode }),
      });
      const ex = res.extracted;
      setForm((prev) => ({
        ...prev,
        state: ex.state ?? prev.state,
        district: ex.district ?? prev.district,
        ruralUrban: ex.ruralUrban !== 'not_provided' ? ex.ruralUrban : prev.ruralUrban,
        annualIncomeInr: ex.annualIncomeInr ?? prev.annualIncomeInr,
        landOwnedAcres: ex.landOwnedAcres ?? prev.landOwnedAcres,
        confirmed: false,
      }));
      if (ex.members.length > 0) {
        setMemberList(
          ex.members.map((m) => ({
            ...EMPTY_MEMBER,
            ...m,
            institutionType: 'not_provided',
            cultivatesLand: null,
            socialCategory: 'prefer_not_to_disclose',
            religion: 'prefer_not_to_disclose',
            maritalStatus: 'not_provided',
            annualIncomeInr: null,
            notes: '',
          })),
        );
      }
      setMissingDetails(ex.missingDetails ?? []);
      setClarifications(ex.clarificationQuestions ?? []);
      setAiNote(ex.extractionNote ?? null);
      setStatusMessage(
        'Extracted details loaded below. Please review, edit any missing fields, and confirm before saving.',
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to parse your description automatically. You can fill in the form manually below.',
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleLoadDemo = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await apiFetch('/api/household/load-demo', { method: 'POST' });
      await refreshHousehold();
      setStatusMessage('Fictional Visakhapatnam demo household loaded and eligibility checks updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load demo household.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (confirmNow: boolean) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setSaving(true);
    setError(null);
    setStatusMessage(null);
    try {
      await apiFetch('/api/household', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          confirmed: confirmNow,
          members: memberList,
        }),
      });
      await refreshHousehold();
      setStatusMessage(
        confirmNow
          ? 'Household profile confirmed and saved. All scheme eligibility assessments have been recalculated.'
          : 'Household draft saved.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save household profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      await apiFetch('/api/household', { method: 'DELETE' });
      await refreshHousehold();
      setMemberList([]);
      setForm({
        label: 'My Household',
        isDemo: false,
        state: '',
        district: '',
        ruralUrban: 'not_provided',
        annualIncomeInr: null,
        landOwnedAcres: null,
        rationCardType: 'not_provided',
        housingType: 'not_provided',
        confirmed: false,
      });
      setStatusMessage('Your saved household profile and assessments have been deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete household profile.');
    } finally {
      setSaving(false);
    }
  };

  const updateMember = (idx: number, patch: Partial<FamilyMember>) => {
    setMemberList((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  };

  return (
    <AppShell
      title="Household profile intelligence"
      breadcrumb="Review and confirm before matching"
      backTo="/dashboard"
    >
      <div className="space-y-8">
        {!user && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-blue-950">
              Sign in to extract, save, and assess your household profile securely.
            </p>
            <Link
              to="/login"
              className="px-4 py-2 bg-blue-700 text-white text-sm font-semibold rounded-lg whitespace-nowrap"
            >
              Sign in
            </Link>
          </div>
        )}

        {/* Step 1: Natural-language description */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                01. Describe your family in your own words
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Speak or type naturally. We never silently infer age, income, caste, religion, or
                disability.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLoadDemo}
              disabled={saving}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-medium rounded-lg min-h-[42px] whitespace-nowrap"
            >
              Load Visakhapatnam demo family
            </button>
          </div>

          <textarea
            rows={4}
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            placeholder="Example: I am a farmer. My wife is self-employed. My daughter studies in Class 10, my son studies engineering, and my mother is 65 years old."
            className="w-full p-3.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-base"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExtract}
              disabled={extracting || !freeText.trim()}
              className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:bg-teal-400 text-white text-sm font-semibold rounded-lg min-h-[44px]"
            >
              {extracting ? 'Extracting details…' : 'Extract structured profile with AI'}
            </button>
            <VoiceInputButton
              onTranscript={(text) => setFreeText((prev) => (prev ? `${prev} ${text}` : text))}
              disabled={extracting}
            />
          </div>

          {(aiNote || missingDetails.length > 0 || clarifications.length > 0) && (
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-sm">
              {aiNote && <p className="text-slate-800">{aiNote}</p>}
              {missingDetails.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-900">Missing details to review:</p>
                  <ul className="list-disc pl-5 text-slate-700">
                    {missingDetails.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              )}
              {clarifications.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-900">Helpful clarification questions:</p>
                  <ul className="list-disc pl-5 text-slate-700">
                    {clarifications.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        {error && (
          <div role="alert" className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}
        {statusMessage && (
          <div className="p-4 rounded-lg bg-teal-50 border border-teal-200 text-sm text-teal-900 flex flex-wrap items-center justify-between gap-2">
            <span>{statusMessage}</span>
            <Link to="/schemes" className="font-semibold text-teal-900 underline whitespace-nowrap">
              View matched schemes
            </Link>
          </div>
        )}

        {/* Step 2: Household-level details */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-lg font-bold text-slate-900">02. Review household information</h2>
          {form.isDemo && (
            <p className="text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 inline-block">
              Fictional demonstration data — editable and safe to replace with your real details
            </p>
          )}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Profile label</label>
              <input
                type="text"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm min-h-[44px]"
              />
            </div>
            <div>
              <label htmlFor="household-state" className="block text-sm font-medium text-slate-700 mb-1">
                State / Union Territory
              </label>
              <select
                id="household-state"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm min-h-[44px] bg-white text-slate-900"
              >
                <option value="">Select state or union territory</option>
                {form.state && !ALL_INDIAN_STATES_AND_UTS.includes(form.state) && (
                  <option value={form.state}>{form.state}</option>
                )}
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
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">District</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="Visakhapatnam"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Annual household income (₹)
              </label>
              <input
                type="number"
                value={form.annualIncomeInr ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    annualIncomeInr: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="e.g. 120000"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Area</label>
              <select
                value={form.ruralUrban}
                onChange={(e) =>
                  setForm({
                    ...form,
                    ruralUrban: e.target.value as 'rural' | 'urban' | 'not_provided',
                  })
                }
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm min-h-[44px] bg-white"
              >
                <option value="not_provided">Not provided</option>
                <option value="rural">Rural</option>
                <option value="urban">Urban</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Land owned (acres, optional)
              </label>
              <input
                type="text"
                value={form.landOwnedAcres ?? ''}
                onChange={(e) => setForm({ ...form, landOwnedAcres: e.target.value || null })}
                placeholder="e.g. 2.5"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm min-h-[44px]"
              />
            </div>
          </div>
        </section>

        {/* Step 3: Family Members */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              03. Household members ({memberList.length})
            </h2>
            <button
              type="button"
              onClick={() => setMemberList((prev) => [...prev, { ...EMPTY_MEMBER }])}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg text-sm font-medium min-h-[42px]"
            >
              <Plus className="w-4 h-4" />
              Add member
            </button>
          </div>

          {memberList.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
              No household members added yet. Extract from text above, load the demo family, or add
              members manually.
            </div>
          ) : (
            <div className="space-y-4">
              {memberList.map((m, idx) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900">
                      {m.nameLabel || m.relation || `Member ${idx + 1}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setMemberList((prev) => prev.filter((_, i) => i !== idx))}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Label</label>
                      <input
                        type="text"
                        value={m.nameLabel}
                        onChange={(e) => updateMember(idx, { nameLabel: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm min-h-[40px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Relation</label>
                      <input
                        type="text"
                        value={m.relation}
                        onChange={(e) => updateMember(idx, { relation: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm min-h-[40px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Age</label>
                      <input
                        type="number"
                        value={m.age ?? ''}
                        onChange={(e) =>
                          updateMember(idx, {
                            age: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums min-h-[40px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Occupation</label>
                      <input
                        type="text"
                        value={m.occupation}
                        onChange={(e) => updateMember(idx, { occupation: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm min-h-[40px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Education</label>
                      <input
                        type="text"
                        value={m.educationLevel}
                        onChange={(e) => updateMember(idx, { educationLevel: e.target.value })}
                        placeholder="e.g. Class 10, Engineering"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm min-h-[40px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Category (optional)
                      </label>
                      <select
                        value={m.socialCategory}
                        onChange={(e) => updateMember(idx, { socialCategory: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white min-h-[40px]"
                      >
                        <option value="prefer_not_to_disclose">Prefer not to disclose</option>
                        <option value="not_sure">Not sure</option>
                        <option value="not_provided">Not provided</option>
                        <option value="SC">SC</option>
                        <option value="ST">ST</option>
                        <option value="BC">BC</option>
                        <option value="EBC">EBC</option>
                        <option value="General">General</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Religion (optional)
                      </label>
                      <select
                        value={m.religion}
                        onChange={(e) => updateMember(idx, { religion: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white min-h-[40px]"
                      >
                        <option value="prefer_not_to_disclose">Prefer not to disclose</option>
                        <option value="not_sure">Not sure</option>
                        <option value="not_provided">Not provided</option>
                        <option value="Hindu">Hindu</option>
                        <option value="Muslim">Muslim</option>
                        <option value="Christian">Christian</option>
                        <option value="Sikh">Sikh</option>
                        <option value="Buddhist">Buddhist</option>
                        <option value="Jain">Jain</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Gender</label>
                      <select
                        value={m.gender}
                        onChange={(e) =>
                          updateMember(idx, {
                            gender: e.target.value as 'male' | 'female' | 'other' | 'not_provided',
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white min-h-[40px]"
                      >
                        <option value="not_provided">Not provided</option>
                        <option value="female">Female</option>
                        <option value="male">Male</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-5 pt-1 text-sm text-slate-700">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={m.isStudent}
                        onChange={(e) => updateMember(idx, { isStudent: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 text-blue-700"
                      />
                      Student
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={m.isFarmer}
                        onChange={(e) => updateMember(idx, { isFarmer: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 text-blue-700"
                      />
                      Farmer
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={m.isWidow === true}
                        onChange={(e) =>
                          updateMember(idx, { isWidow: e.target.checked ? true : false })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-blue-700"
                      />
                      Widow (optional)
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={m.hasDisability === true}
                        onChange={(e) =>
                          updateMember(idx, { hasDisability: e.target.checked ? true : false })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-blue-700"
                      />
                      Disability (optional)
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={m.isPregnantOrLactating === true}
                        onChange={(e) =>
                          updateMember(idx, {
                            isPregnantOrLactating: e.target.checked ? true : false,
                          })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-blue-700"
                      />
                      Pregnant / lactating mother (optional)
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Confirm / Delete actions */}
        <section className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={saving}
              className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg min-h-[46px]"
            >
              {saving ? 'Saving…' : 'Confirm profile & run eligibility checks'}
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={saving}
              className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-medium rounded-lg min-h-[46px]"
            >
              Save draft
            </button>
          </div>
          {household && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg min-h-[44px]"
            >
              Delete my saved profile
            </button>
          )}
        </section>
      </div>
    </AppShell>
  );
};
