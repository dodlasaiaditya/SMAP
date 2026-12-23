import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, signOutFirebase } from '../lib/firebase.ts';
import { apiFetch, getSessionToken, setSessionToken } from '../lib/api.ts';
import {
  getLanguageByCode,
  getUiStrings,
  LANGUAGE_REGISTRY,
  type LanguageCapability,
  type UiStrings,
} from '../shared/languages.ts';

export interface UserProfile {
  id: number;
  email: string | null;
  mobile: string | null;
  displayName: string;
  role: 'citizen' | 'admin';
  preferredLanguage: string;
  lowBandwidthMode: boolean;
  largeTextMode: boolean;
}

export interface FamilyMember {
  id?: number;
  relation: string;
  nameLabel: string;
  age: number | null;
  gender: 'male' | 'female' | 'other' | 'not_provided';
  occupation: string;
  educationLevel: string;
  isStudent: boolean;
  institutionType: string;
  isFarmer: boolean;
  cultivatesLand: boolean | null;
  isWidow: boolean | null;
  hasDisability: boolean | null;
  disabilityPercent: number | null;
  socialCategory: string;
  religion: string;
  maritalStatus: string;
  isPregnantOrLactating: boolean | null;
  annualIncomeInr: number | null;
  notes: string;
}

export interface HouseholdProfile {
  id?: number;
  label: string;
  isDemo: boolean;
  state: string;
  district: string;
  ruralUrban: 'rural' | 'urban' | 'not_provided';
  annualIncomeInr: number | null;
  landOwnedAcres: string | null;
  rationCardType: string;
  housingType: string;
  confirmed: boolean;
  confirmedAt?: string | null;
  updatedAt?: string;
}

export interface ConsentRecord {
  id: number;
  purpose: string;
  granted: boolean;
  version: string;
  statementText: string;
  grantedAt: string;
}

interface AppContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  languageCode: string;
  language: LanguageCapability;
  strings: UiStrings;
  lowBandwidthMode: boolean;
  largeTextMode: boolean;
  bhashiniConfigured: boolean;
  bhashiniNotice: string;
  household: HouseholdProfile | null;
  members: FamilyMember[];
  consents: ConsentRecord[];
  hasGivenCoreConsent: boolean;
  setLanguageCode: (code: string) => Promise<void>;
  setDisplayModes: (modes: { lowBandwidthMode?: boolean; largeTextMode?: boolean }) => Promise<void>;
  refreshSession: () => Promise<void>;
  refreshHousehold: () => Promise<void>;
  refreshConsents: () => Promise<void>;
  completeAuthLogin: (token: string, profile: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
  languages: LanguageCapability[];
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [languageCode, setLanguageCodeState] = useState(() => {
    try {
      return localStorage.getItem('bb_preferred_lang') || 'en';
    } catch {
      return 'en';
    }
  });
  const [lowBandwidthMode, setLowBandwidthMode] = useState(false);
  const [largeTextMode, setLargeTextMode] = useState(false);
  const [bhashiniConfigured, setBhashiniConfigured] = useState(false);
  const [bhashiniNotice, setBhashiniNotice] = useState(
    'Demo mode: BHASHINI credentials are not yet configured. Multilingual AI text interaction uses Gemini, and voice input/read-aloud uses supported browser speech APIs as a labelled fallback.',
  );
  const [household, setHousehold] = useState<HouseholdProfile | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (largeTextMode) {
      root.classList.add('large-text');
    } else {
      root.classList.remove('large-text');
    }
  }, [largeTextMode]);

  useEffect(() => {
    apiFetch<{ bhashiniConfigured: boolean; modeNotice: string }>('/api/languages')
      .then((res) => {
        setBhashiniConfigured(res.bhashiniConfigured);
        setBhashiniNotice(res.modeNotice);
      })
      .catch(() => {
        // Keep conservative default notice
      });
  }, []);

  const refreshHousehold = useCallback(async () => {
    try {
      const res = await apiFetch<{ household: HouseholdProfile | null; members: FamilyMember[] }>(
        '/api/household',
      );
      setHousehold(res.household);
      setMembers(res.members ?? []);
    } catch {
      setHousehold(null);
      setMembers([]);
    }
  }, []);

  const refreshConsents = useCallback(async () => {
    try {
      const res = await apiFetch<{ consents: ConsentRecord[] }>('/api/consents');
      setConsents(res.consents ?? []);
    } catch {
      setConsents([]);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/auth/me');
      setUser(res.user);
      const nextLang = res.user.preferredLanguage || 'en';
      setLanguageCodeState(nextLang);
      try {
        localStorage.setItem('bb_preferred_lang', nextLang);
      } catch {
        // Ignore storage error
      }
      setLowBandwidthMode(Boolean(res.user.lowBandwidthMode));
      setLargeTextMode(Boolean(res.user.largeTextMode));
      await Promise.all([refreshHousehold(), refreshConsents()]);
    } catch {
      setUser(null);
      setHousehold(null);
      setMembers([]);
      setConsents([]);
    }
  }, [refreshConsents, refreshHousehold]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser || getSessionToken()) {
        await refreshSession();
      } else {
        setUser(null);
        setHousehold(null);
        setMembers([]);
        setConsents([]);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, [refreshSession]);

  const completeAuthLogin = useCallback(
    async (token: string, profile: UserProfile) => {
      setSessionToken(token);
      setUser(profile);
      const nextLang = profile.preferredLanguage || 'en';
      setLanguageCodeState(nextLang);
      try {
        localStorage.setItem('bb_preferred_lang', nextLang);
      } catch {
        // Ignore storage error
      }
      setLowBandwidthMode(Boolean(profile.lowBandwidthMode));
      setLargeTextMode(Boolean(profile.largeTextMode));
      await Promise.all([refreshHousehold(), refreshConsents()]);
    },
    [refreshConsents, refreshHousehold],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Proceed with local sign out
    }
    setSessionToken(null);
    await signOutFirebase().catch(() => undefined);
    setUser(null);
    setHousehold(null);
    setMembers([]);
    setConsents([]);
  }, []);

  const setLanguageCode = useCallback(
    async (code: string) => {
      setLanguageCodeState(code);
      try {
        localStorage.setItem('bb_preferred_lang', code);
      } catch {
        // Ignore storage error
      }
      if (user) {
        try {
          const res = await apiFetch<{ user: UserProfile }>('/api/auth/preferences', {
            method: 'PATCH',
            body: JSON.stringify({ preferredLanguage: code }),
          });
          setUser(res.user);
        } catch {
          // Keep selected language for current session
        }
      }
    },
    [user],
  );

  const setDisplayModes = useCallback(
    async (modes: { lowBandwidthMode?: boolean; largeTextMode?: boolean }) => {
      if (modes.lowBandwidthMode !== undefined) setLowBandwidthMode(modes.lowBandwidthMode);
      if (modes.largeTextMode !== undefined) setLargeTextMode(modes.largeTextMode);
      if (user) {
        try {
          const res = await apiFetch<{ user: UserProfile }>('/api/auth/preferences', {
            method: 'PATCH',
            body: JSON.stringify(modes),
          });
          setUser(res.user);
        } catch {
          // Keep toggled preference locally
        }
      }
    },
    [user],
  );

  const latestConsentByPurpose = new Map<string, boolean>();
  for (const c of consents) {
    if (!latestConsentByPurpose.has(c.purpose)) {
      latestConsentByPurpose.set(c.purpose, c.granted);
    }
  }
  const hasGivenCoreConsent = Boolean(latestConsentByPurpose.get('profile_storage'));

  const language = getLanguageByCode(languageCode);
  const strings = getUiStrings(languageCode);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        languageCode,
        language,
        strings,
        lowBandwidthMode,
        largeTextMode,
        bhashiniConfigured,
        bhashiniNotice,
        household,
        members,
        consents,
        hasGivenCoreConsent,
        setLanguageCode,
        setDisplayModes,
        refreshSession,
        refreshHousehold,
        refreshConsents,
        completeAuthLogin,
        logout,
        languages: LANGUAGE_REGISTRY,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
