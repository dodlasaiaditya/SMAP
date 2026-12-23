import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import { AppShell } from '../components/Layout.tsx';
import { ReadAloudButton, VoiceInputButton } from '../components/VoiceControls.tsx';
import { apiFetch, ApiError } from '../lib/api.ts';
import { useApp } from '../context/AppContext.tsx';

interface AssistantReplyPayload {
  reply: string;
  detectedIntent: string;
  referencedSchemeSlugs: string[];
  clarificationQuestions: string[];
  missingInformation: string[];
  suggestedNextStep: string;
  officialVerificationNote: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  meta?: Omit<AssistantReplyPayload, 'reply'>;
}

const EXAMPLE_PROMPTS = [
  'What government schemes are available for my family?',
  'I am a farmer. What assistance can I receive?',
  'My son is an engineering student. What support is available?',
  'My mother is 65 years old. Can she receive a pension?',
  'What documents do I need for PM-KISAN?',
];

export const AssistantPage: React.FC = () => {
  const { user, language, languageCode, household, bhashiniNotice } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello! Ask me any question about government schemes, eligibility rules, required documents, or application steps in ${language.name} (${language.nativeName}). I answer using only our verified scheme records and remind you when official verification is required.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;
    setError(null);
    setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);

    if (!user) {
      setError('Please sign in to send questions to the AI assistant.');
      return;
    }

    setSending(true);
    try {
      const res = await apiFetch<{ result: AssistantReplyPayload }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          languageCode,
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .slice(-8)
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const r = res.result;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: r.reply,
          meta: {
            detectedIntent: r.detectedIntent,
            referencedSchemeSlugs: r.referencedSchemeSlugs,
            clarificationQuestions: r.clarificationQuestions,
            missingInformation: r.missingInformation,
            suggestedNextStep: r.suggestedNextStep,
            officialVerificationNote: r.officialVerificationNote,
          },
        },
      ]);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to reach the assistant right now. Please try again.',
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <AppShell
      title="AI conversational assistant"
      breadcrumb={`Grounded in verified scheme records · ${language.nativeName}`}
      backTo="/dashboard"
    >
      <div className="max-w-4xl space-y-5">
        <div className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <span>
            {household
              ? `Using household context: ${household.label}`
              : 'Tip: Save or load your household profile for personalised eligibility answers.'}
          </span>
          <Link to="/profile" className="text-blue-700 font-medium hover:underline">
            {household ? 'Edit profile' : 'Add household'}
          </Link>
        </div>

        {/* Example question buttons */}
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              disabled={sending}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-lg transition-colors text-left"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5 min-h-[380px]">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col gap-2 ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] sm:max-w-[82%] rounded-xl px-4 py-3.5 text-sm leading-relaxed space-y-3 ${
                  m.role === 'user'
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-900'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.text}</p>

                {m.role === 'assistant' && m.meta && (
                  <div className="space-y-3 pt-2 border-t border-slate-200 text-xs text-slate-700">
                    {m.meta.referencedSchemeSlugs.length > 0 && (
                      <div className="space-y-1">
                        <p className="font-semibold text-slate-900">Verified schemes referenced:</p>
                        <div className="flex flex-wrap gap-3">
                          {m.meta.referencedSchemeSlugs.map((slug) => (
                            <Link
                              key={slug}
                              to={`/schemes/${slug}`}
                              className="text-blue-700 font-medium hover:underline"
                            >
                              Open {slug.replace(/-/g, ' ')}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {m.meta.missingInformation.length > 0 && (
                      <div>
                        <p className="font-semibold text-slate-900">Missing information:</p>
                        <p>{m.meta.missingInformation.join(' · ')}</p>
                      </div>
                    )}

                    {m.meta.suggestedNextStep && (
                      <div>
                        <p className="font-semibold text-slate-900">Recommended next step:</p>
                        <p>{m.meta.suggestedNextStep}</p>
                      </div>
                    )}

                    {m.meta.officialVerificationNote && (
                      <p className="text-slate-600">{m.meta.officialVerificationNote}</p>
                    )}

                    {m.meta.clarificationQuestions.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {m.meta.clarificationQuestions.map((cq) => (
                          <button
                            key={cq}
                            type="button"
                            onClick={() => sendMessage(cq)}
                            disabled={sending}
                            className="px-2.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 rounded-md text-slate-800 text-left"
                          >
                            {cq}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {m.role === 'assistant' && <ReadAloudButton text={m.text} />}
            </div>
          ))}

          {sending && (
            <p className="text-sm text-slate-500">Checking verified scheme records and preparing reply…</p>
          )}
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* Input row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask a question in ${language.name} (${language.nativeName})…`}
            className="w-full p-3 border border-slate-300 rounded-lg text-base text-slate-900"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <VoiceInputButton
              onTranscript={(text) => setInput((prev) => (prev ? `${prev} ${text}` : text))}
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-semibold rounded-lg min-h-[44px]"
            >
              <Send className="w-4 h-4" />
              Ask assistant
            </button>
          </div>
          <p className="text-xs text-slate-500">{bhashiniNotice}</p>
        </form>
      </div>
    </AppShell>
  );
};
