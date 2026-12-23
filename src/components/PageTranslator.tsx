import React, { useEffect, useRef, useState } from 'react';
import { Globe, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiFetch } from '../lib/api.ts';

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEXTAREA',
  'CODE',
  'PRE',
  'SVG',
  'MATH',
  'IFRAME',
  'HEAD',
  'META',
  'LINK',
]);

const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label', 'alt'] as const;
const RTL_LANGS = new Set(['ur', 'ks', 'sd']);
const LOCAL_CACHE_PREFIX = 'bb_ui_i18n_v1_';
const BATCH_SIZE = 45;
const MAX_CONCURRENT = 2;

const SKIP_EXACT = new Set([
  'BenefitBridge AI',
  'PS-INFRA-01',
  'BHASHINI',
  'API',
  'AI',
  'URL',
  'PDF',
  'OTP',
  'e-KYC',
  'PM-KISAN',
  'PMFBY',
  'KCC',
  'PMMVY',
  'SADAREM',
  'APAAR',
  'DigiLocker',
  'PostgreSQL',
  'React',
  'TypeScript',
  'Express',
  'Gemini',
]);

// Unicode ranges for scripts that indicate a string is ALREADY non-Latin / target-script
const TARGET_SCRIPT_REGEX: Record<string, RegExp> = {
  te: /[\u0C00-\u0C7F]/,
  hi: /[\u0900-\u097F]/,
  mr: /[\u0900-\u097F]/,
  sa: /[\u0900-\u097F]/,
  mai: /[\u0900-\u097F]/,
  ne: /[\u0900-\u097F]/,
  kok: /[\u0900-\u097F]/,
  doi: /[\u0900-\u097F]/,
  brx: /[\u0900-\u097F]/,
  ta: /[\u0B80-\u0BFF]/,
  kn: /[\u0C80-\u0CFF]/,
  ml: /[\u0D00-\u0D7F]/,
  bn: /[\u0980-\u09FF]/,
  as: /[\u0980-\u09FF]/,
  gu: /[\u0A80-\u0AFF]/,
  pa: /[\u0A00-\u0A7F]/,
  or: /[\u0B00-\u0B7F]/,
  ur: /[\u0600-\u06FF]/,
  ks: /[\u0600-\u06FF]/,
  sd: /[\u0600-\u06FF]/,
  sat: /[\u1C50-\u1C7F]/,
  mni: /[\uABC0-\uABFF]/,
};

const ANY_INDIC_REGEX = /[\u0600-\u06FF\u0900-\u0DFF\u1C50-\u1C7F\uABC0-\uABFF]/;

interface NodeTrack {
  source: string;
  applied: string | null;
}

const textTracks = new WeakMap<Text, NodeTrack>();
const attrTracks = new WeakMap<Element, Record<string, NodeTrack>>();
const memoryDicts = new Map<string, Map<string, string>>();
const loadedServerDicts = new Set<string>();

function getDict(lang: string): Map<string, string> {
  let dict = memoryDicts.get(lang);
  if (!dict) {
    dict = new Map<string, string>();
    try {
      const raw = localStorage.getItem(`${LOCAL_CACHE_PREFIX}${lang}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string' && v.trim()) dict.set(k, v);
        }
      }
    } catch {
      // Ignore storage access errors
    }
    memoryDicts.set(lang, dict);
  }
  return dict;
}

function saveDictToStorage(lang: string, dict: Map<string, string>) {
  try {
    // Cap persisted dictionary size to stay safe within localStorage limits
    const entries = Array.from(dict.entries());
    const sliced = entries.length > 2500 ? entries.slice(entries.length - 2500) : entries;
    localStorage.setItem(`${LOCAL_CACHE_PREFIX}${lang}`, JSON.stringify(Object.fromEntries(sliced)));
  } catch {
    // Ignore quota errors
  }
}

function shouldSkipElement(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.getAttribute('data-no-translate') === 'true') return true;
    if (cur.getAttribute('contenteditable') === 'true') return true;
    cur = cur.parentElement;
  }
  return false;
}

function isTranslatableText(raw: string, targetLang: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length < 2) return false;
  if (trimmed.length > 1800) return false;
  if (SKIP_EXACT.has(trimmed)) return false;
  // Skip pure numbers, dates, times, symbols, punctuation
  if (!/[A-Za-z]{2,}/.test(trimmed)) return false;
  // Skip URLs and emails
  if (/^https?:\/\//i.test(trimmed)) return false;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return false;
  if (/^[a-z0-9.-]+\.(gov\.in|nic\.in|org\.in|com|in)$/i.test(trimmed)) return false;
  // Skip ISO dates or currency/numbers with units only
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  // If string is already mostly in target script (or already localized by UiStrings / server), skip
  const scriptRegex = TARGET_SCRIPT_REGEX[targetLang];
  if (scriptRegex && scriptRegex.test(trimmed)) return false;
  // If string contains any Indic/Arabic script already, don't overwrite another language's native name or reply
  if (ANY_INDIC_REGEX.test(trimmed)) return false;
  return true;
}

function applyWithWhitespace(raw: string, translated: string): string {
  const leading = raw.match(/^\s*/)?.[0] ?? '';
  const trailing = raw.match(/\s*$/)?.[0] ?? '';
  return `${leading}${translated}${trailing}`;
}

export const PageTranslator: React.FC = () => {
  const { languageCode, language, strings } = useApp();
  const [translatingCount, setTranslatingCount] = useState(0);
  const [hasFallback, setHasFallback] = useState(false);

  const langRef = useRef(languageCode);
  const isApplyingRef = useRef(false);
  const inFlightTextsRef = useRef<Set<string>>(new Set());
  const failedTextsRef = useRef<Set<string>>(new Set());
  const pendingQueueRef = useRef<Set<string>>(new Set());
  const flushTimerRef = useRef<number | null>(null);
  const activeBatchesRef = useRef(0);
  const titleSourceRef = useRef<string>(document.title);
  const titleAppliedRef = useRef<string | null>(null);

  useEffect(() => {
    langRef.current = languageCode;
    document.documentElement.lang = languageCode;
    document.documentElement.dir = RTL_LANGS.has(languageCode) ? 'rtl' : 'ltr';
  }, [languageCode]);

  useEffect(() => {
    failedTextsRef.current.clear();
    inFlightTextsRef.current.clear();
    pendingQueueRef.current.clear();
    setHasFallback(false);

    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }

    const applyDomPass = (lang: string, enqueueMissing: boolean) => {
      if (isApplyingRef.current) return;
      isApplyingRef.current = true;
      try {
        const dict = lang === 'en' ? null : getDict(lang);

        // Handle document.title
        const curTitle = document.title;
        if (titleAppliedRef.current !== curTitle) {
          titleSourceRef.current = curTitle;
        }
        if (lang === 'en') {
          if (document.title !== titleSourceRef.current) {
            document.title = titleSourceRef.current;
          }
          titleAppliedRef.current = titleSourceRef.current;
        } else if (dict && isTranslatableText(titleSourceRef.current, lang)) {
          const tKey = titleSourceRef.current.trim();
          const hit = dict.get(tKey);
          if (hit) {
            const applied = applyWithWhitespace(titleSourceRef.current, hit);
            document.title = applied;
            titleAppliedRef.current = applied;
          } else if (enqueueMissing && !inFlightTextsRef.current.has(tKey) && !failedTextsRef.current.has(tKey)) {
            pendingQueueRef.current.add(tKey);
          }
        }

        // Walk text nodes inside document.body
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const textNode = node as Text;
          const parent = textNode.parentElement;
          if (!parent || shouldSkipElement(parent)) continue;

          const current = textNode.nodeValue ?? '';
          let track = textTracks.get(textNode);
          if (!track) {
            track = { source: current, applied: null };
            textTracks.set(textNode, track);
          } else if (track.applied !== current) {
            // React updated the node text to something new
            track.source = current;
            track.applied = null;
          }

          if (lang === 'en') {
            if (current !== track.source) {
              track.applied = track.source;
              textNode.nodeValue = track.source;
            }
            continue;
          }

          if (!isTranslatableText(track.source, lang)) continue;
          const key = track.source.trim();
          const hit = dict?.get(key);
          if (hit) {
            const applied = applyWithWhitespace(track.source, hit);
            if (current !== applied) {
              track.applied = applied;
              textNode.nodeValue = applied;
            }
          } else if (enqueueMissing && !inFlightTextsRef.current.has(key) && !failedTextsRef.current.has(key)) {
            pendingQueueRef.current.add(key);
          }
        }

        // Walk translatable attributes (placeholder, title, aria-label, alt)
        const elements = document.body.querySelectorAll('[placeholder], [title], [aria-label], [alt]');
        elements.forEach((el) => {
          if (shouldSkipElement(el)) return;
          let elTrack = attrTracks.get(el);
          if (!elTrack) {
            elTrack = {};
            attrTracks.set(el, elTrack);
          }
          for (const attr of TRANSLATABLE_ATTRS) {
            const val = el.getAttribute(attr);
            if (val === null) continue;
            let track = elTrack[attr];
            if (!track) {
              track = { source: val, applied: null };
              elTrack[attr] = track;
            } else if (track.applied !== val) {
              track.source = val;
              track.applied = null;
            }

            if (lang === 'en') {
              if (val !== track.source) {
                track.applied = track.source;
                el.setAttribute(attr, track.source);
              }
              continue;
            }

            if (!isTranslatableText(track.source, lang)) continue;
            const key = track.source.trim();
            const hit = dict?.get(key);
            if (hit) {
              const applied = applyWithWhitespace(track.source, hit);
              if (val !== applied) {
                track.applied = applied;
                el.setAttribute(attr, applied);
              }
            } else if (enqueueMissing && !inFlightTextsRef.current.has(key) && !failedTextsRef.current.has(key)) {
              pendingQueueRef.current.add(key);
            }
          }
        });
      } finally {
        isApplyingRef.current = false;
      }
    };

    const flushQueue = async () => {
      flushTimerRef.current = null;
      const targetLang = langRef.current;
      if (targetLang === 'en') return;
      if (pendingQueueRef.current.size === 0) return;

      while (activeBatchesRef.current < MAX_CONCURRENT && pendingQueueRef.current.size > 0) {
        const batch: string[] = [];
        for (const item of pendingQueueRef.current) {
          batch.push(item);
          pendingQueueRef.current.delete(item);
          inFlightTextsRef.current.add(item);
          if (batch.length >= BATCH_SIZE) break;
        }
        if (batch.length === 0) break;

        activeBatchesRef.current += 1;
        setTranslatingCount((c) => c + 1);

        void (async () => {
          try {
            const res = await apiFetch<{
              languageCode: string;
              translations: Record<string, string>;
              translationStatus?: 'original' | 'translated' | 'fallback';
            }>('/api/translate/ui', {
              method: 'POST',
              body: JSON.stringify({ lang: targetLang, texts: batch }),
            });

            if (res.translationStatus === 'fallback') {
              setHasFallback(true);
              batch.forEach((t) => failedTextsRef.current.add(t));
            } else {
              const dict = getDict(targetLang);
              let updated = false;
              for (const [src, tr] of Object.entries(res.translations ?? {})) {
                if (typeof tr === 'string' && tr.trim()) {
                  dict.set(src, tr.trim());
                  updated = true;
                }
              }
              // Mark any unreturned strings so we don't loop infinitely
              for (const src of batch) {
                if (!dict.has(src)) {
                  failedTextsRef.current.add(src);
                }
              }
              if (updated) {
                saveDictToStorage(targetLang, dict);
                if (langRef.current === targetLang) {
                  applyDomPass(targetLang, false);
                }
              }
            }
          } catch {
            if (langRef.current === targetLang) {
              setHasFallback(true);
            }
            batch.forEach((t) => failedTextsRef.current.add(t));
          } finally {
            batch.forEach((t) => inFlightTextsRef.current.delete(t));
            activeBatchesRef.current -= 1;
            setTranslatingCount((c) => Math.max(0, c - 1));
            if (pendingQueueRef.current.size > 0 && langRef.current === targetLang) {
              scheduleFlush(80);
            }
          }
        })();
      }
    };

    const scheduleFlush = (delay = 140) => {
      if (langRef.current === 'en') return;
      if (flushTimerRef.current !== null) return;
      flushTimerRef.current = window.setTimeout(() => {
        void flushQueue();
      }, delay);
    };

    let cancelled = false;

    const run = async () => {
      // Immediately apply cached dictionary (or restore English)
      applyDomPass(languageCode, false);

      if (languageCode !== 'en' && !loadedServerDicts.has(languageCode)) {
        try {
          const res = await apiFetch<{ translations: Record<string, string> }>(
            `/api/translate/ui?lang=${encodeURIComponent(languageCode)}`,
          );
          if (!cancelled) {
            const dict = getDict(languageCode);
            for (const [k, v] of Object.entries(res.translations ?? {})) {
              if (typeof v === 'string' && v.trim()) dict.set(k, v.trim());
            }
            loadedServerDicts.add(languageCode);
            saveDictToStorage(languageCode, dict);
          }
        } catch {
          // Proceed with local cache + live batch requests
        }
      }

      if (cancelled) return;
      applyDomPass(languageCode, languageCode !== 'en');
      if (languageCode !== 'en' && pendingQueueRef.current.size > 0) {
        scheduleFlush(60);
      }
    };

    void run();

    // Observe dynamic route changes, React renders, modals, alerts, and table loads
    let observerTimer: number | null = null;
    const observer = new MutationObserver(() => {
      if (isApplyingRef.current) return;
      if (langRef.current === 'en') return;
      if (observerTimer !== null) return;
      observerTimer = window.setTimeout(() => {
        observerTimer = null;
        if (langRef.current === 'en') return;
        applyDomPass(langRef.current, true);
        if (pendingQueueRef.current.size > 0) {
          scheduleFlush(120);
        }
      }, 120);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRS],
    });

    return () => {
      cancelled = true;
      observer.disconnect();
      if (observerTimer !== null) window.clearTimeout(observerTimer);
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
    };
  }, [languageCode]);

  if (languageCode === 'en' || (translatingCount === 0 && !hasFallback)) {
    return null;
  }

  return (
    <div
      data-no-translate="true"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-lg border border-slate-700"
    >
      {translatingCount > 0 ? (
        <>
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-teal-300" />
          <span>
            {language.nativeName}…
          </span>
        </>
      ) : (
        <>
          <Globe className="w-3.5 h-3.5 shrink-0 text-amber-300" />
          <span>{strings.translationFallbackNotice}</span>
        </>
      )}
    </div>
  );
};
