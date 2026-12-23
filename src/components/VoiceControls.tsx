import React, { useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export const VoiceInputButton: React.FC<{
  onTranscript: (text: string) => void;
  disabled?: boolean;
}> = ({ onTranscript, disabled }) => {
  const { language } = useApp();
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleToggle = () => {
    setNotice(null);
    const w = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!language.browserSttCode) {
      setNotice(
        `Browser voice input is not listed for ${language.name}. Type your message directly — text understanding works in ${language.name}.`,
      );
      return;
    }

    if (!Rec) {
      setNotice('Voice input is not supported in this browser. You can type your question directly.');
      return;
    }

    try {
      const recognition = new Rec();
      recognition.lang = language.browserSttCode;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setListening(true);

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? '';
        if (transcript.trim()) {
          onTranscript(transcript.trim());
        }
      };
      recognition.onerror = () => {
        setNotice('Could not capture voice audio. Check microphone permission or type your text.');
        setListening(false);
      };
      recognition.onend = () => setListening(false);
      recognition.start();
    } catch {
      setListening(false);
      setNotice('Microphone could not start. Please type your message.');
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled || listening}
        className={`inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border transition-colors min-h-[44px] whitespace-nowrap ${
          listening
            ? 'bg-red-50 text-red-700 border-red-200'
            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
        }`}
        aria-label="Speak your input using browser speech fallback"
      >
        {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        <span>{listening ? 'Listening…' : 'Voice input'}</span>
      </button>
      {notice && <p className="text-xs text-amber-800 max-w-xs">{notice}</p>}
    </div>
  );
};

export const ReadAloudButton: React.FC<{ text: string }> = ({ text }) => {
  const { language } = useApp();
  const [speaking, setSpeaking] = useState(false);

  const canSpeak =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    language.browserTtsSupported;

  const handleSpeak = () => {
    if (!canSpeak) return;
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    if (language.browserSttCode) utterance.lang = language.browserSttCode;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
  };

  if (!canSpeak) return null;

  return (
    <button
      type="button"
      onClick={handleSpeak}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-700 transition-colors"
      aria-label={speaking ? 'Stop reading aloud' : 'Read this message aloud'}
    >
      {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
      <span>{speaking ? 'Stop audio' : 'Read aloud (browser)'}</span>
    </button>
  );
};
