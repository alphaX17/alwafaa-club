import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mic, Send, Sparkles, X } from 'lucide-react';
import { postAction } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { sanitizeExternalUrl, toInternalRoute } from '../utils/security';

const MAX_SESSION_QUESTIONS = 12;
const MAX_PROMPT_CHARS = 600;
const QUOTA_WINDOW_MS = 60 * 60 * 1000;
const QUOTA_STORAGE_KEY = 'nadi_ai_session_quota';

function getQuotaState() {
  try {
    const raw = localStorage.getItem(QUOTA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.count === 'number' && parsed.resetAt && Date.now() < parsed.resetAt) {
        return parsed;
      }
    }
  } catch {}
  const fresh = { count: MAX_SESSION_QUESTIONS, resetAt: Date.now() + QUOTA_WINDOW_MS };
  try {
    localStorage.setItem(QUOTA_STORAGE_KEY, JSON.stringify(fresh));
  } catch {}
  return fresh;
}

function saveQuotaState(state) {
  try {
    localStorage.setItem(QUOTA_STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

/**
 * Safely parse AI text into React nodes (no innerHTML / dangerouslySetInnerHTML).
 * Supports **bold**, https:// URLs, emails, and internal *.html page names.
 */
function renderFormattedReply(rawText) {
  const lines = String(rawText || '').split('\n');
  const tokenRegex =
    /(https?:\/\/[^\s<>"'`]+|[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+|\b(?:resources|books|scholarship|faculty|guidance|archive)\.html\b|\*\*[^*]+\*\*)/g;

  return lines.map((line, lineIdx) => {
    const parts = [];
    let lastIndex = 0;
    let match;
    tokenRegex.lastIndex = 0;

    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];

      if (token.startsWith('http://') || token.startsWith('https://')) {
        const safeHref = sanitizeExternalUrl(token);
        if (safeHref) {
          parts.push(
            <a
              key={`${lineIdx}-${match.index}`}
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold-500 hover:underline font-bold break-all"
            >
              {token}
            </a>
          );
        } else {
          parts.push(token);
        }
      } else if (token.includes('@') && !token.startsWith('**')) {
        parts.push(
          <a
            key={`${lineIdx}-${match.index}`}
            href={`mailto:${token}`}
            className="text-gold-500 hover:underline font-bold"
          >
            {token}
          </a>
        );
      } else if (token.endsWith('.html')) {
        parts.push(
          <Link
            key={`${lineIdx}-${match.index}`}
            to={toInternalRoute(token)}
            className="text-gold-500 underline font-bold hover:opacity-80"
          >
            {token}
          </Link>
        );
      } else if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(<strong key={`${lineIdx}-${match.index}`}>{token.slice(2, -2)}</strong>);
      } else {
        parts.push(token);
      }

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }

    return (
      <span key={lineIdx}>
        {parts}
        {lineIdx < lines.length - 1 && <br />}
      </span>
    );
  });
}

export default function AIAssistant() {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [messages, setMessages] = useState([]);
  const [quota, setQuota] = useState(getQuotaState);
  const [speechSupported, setSpeechSupported] = useState(false);

  const historyRef = useRef([]);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    setSpeechSupported(true);

    const rec = new SpeechRecognition();
    rec.lang = 'ar-LB';
    rec.continuous = true;
    rec.interimResults = true;

    let baseTranscript = '';

    rec.onstart = () => {
      setIsRecording(true);
      baseTranscript = inputRef.current?.value || '';
    };

    rec.onresult = (event) => {
      let currentFinal = '';
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          currentFinal += `${event.results[i][0].transcript} `;
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      if (currentFinal) {
        baseTranscript = `${baseTranscript ? `${baseTranscript.trim()} ` : ''}${currentFinal.trim()}`;
      }
      const nextVoiceText = `${baseTranscript}${interim ? ` ${interim}` : ''}`.trim();
      setInput(nextVoiceText.slice(0, MAX_PROMPT_CHARS));
    };

    rec.onerror = (e) => {
      if (e.error !== 'no-speech') {
        setIsRecording(false);
      }
    };

    rec.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = rec;
    return () => {
      try {
        rec.stop();
      } catch {}
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setQuota(getQuotaState());
      if (window.innerWidth >= 640) {
        inputRef.current?.focus();
      }
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      stopVoice();
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isBusy]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
    el.scrollTop = el.scrollHeight;
  }, [input, isOpen]);

  function stopVoice() {
    if (recognitionRef.current && isRecording) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    setIsRecording(false);
  }

  function toggleVoice() {
    if (!recognitionRef.current) return;
    if (!isRecording) {
      try {
        setInput('');
        recognitionRef.current.start();
      } catch {
        stopVoice();
      }
    } else {
      stopVoice();
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const userPrompt = input.trim();
    if (!userPrompt || isBusy) return;
    if (userPrompt.length > MAX_PROMPT_CHARS) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          isUser: false,
          text: `الاستفسار طويل جداً، يرجى الاختصار إلى ${MAX_PROMPT_CHARS} حرف كحد أقصى.`,
        },
      ]);
      return;
    }

    setMessages((prev) => [...prev, { id: Date.now(), isUser: true, text: userPrompt }]);
    setInput('');
    stopVoice();

    const currentQuota = getQuotaState();
    if (currentQuota.count <= 0) {
      const remainingMins = Math.max(1, Math.ceil((currentQuota.resetAt - Date.now()) / 60000));
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          isUser: false,
          text: `وصلت إلى الحد الأقصى للاستفسارات في هذه الجلسة (${MAX_SESSION_QUESTIONS} استفساراً).\n\nسيتجدد رصيدك تلقائياً خلال **${remainingMins} دقيقة** حرصاً على إتاحة خدمة الذكاء الاصطناعي لجميع الطلاب بالتساوي.\n\nيمكنك في هذه الأثناء مراجعة صفحات الموقع أو التواصل المباشر مع ممثلي الاختصاصات في صفحة guidance.html.`,
        },
      ]);
      return;
    }

    const updatedQuota = { ...currentQuota, count: currentQuota.count - 1 };
    saveQuotaState(updatedQuota);
    setQuota(updatedQuota);
    setIsBusy(true);

    const nextHistory = [
      ...historyRef.current,
      { role: 'user', parts: [{ text: userPrompt }] },
    ].slice(-4);
    historyRef.current = nextHistory;

    try {
      const data = await postAction({
        action: 'ask_ai',
        prompt: userPrompt,
        history: nextHistory.slice(0, -1),
      });

      if (data && data.status === 'success' && data.reply) {
        setMessages((prev) => [...prev, { id: Date.now() + 2, isUser: false, text: data.reply }]);
        historyRef.current = [
          ...nextHistory,
          { role: 'model', parts: [{ text: data.reply }], sig: data.turnSig || '' },
        ].slice(-4);
      } else {
        historyRef.current = nextHistory.slice(0, -1);
        const errMsg =
          (data && data.message) ||
          'تعذر الاتصال بالمساعد الذكي في الوقت الحالي. يرجى تكرار المحاولة بعد لحظات.';
        setMessages((prev) => [...prev, { id: Date.now() + 2, isUser: false, text: errMsg }]);
      }
    } catch {
      historyRef.current = nextHistory.slice(0, -1);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 2,
          isUser: false,
          text: 'تعذر الاتصال بخادم النادي السحابي. يرجى التحقق من اتصالك بالإنترنت وإعادة المحاولة.',
        },
      ]);
    } finally {
      setIsBusy(false);
      if (window.innerWidth >= 640) {
        setTimeout(() => inputRef.current?.focus(), 20);
      }
    }
  }

  const remainingMins = Math.max(1, Math.ceil((quota.resetAt - Date.now()) / 60000));
  const quotaBadgeText =
    quota.count <= 0
      ? t('ai.quotaReset', { mins: remainingMins })
      : t('ai.quotaRemaining', { count: quota.count });
  const quotaBadgeClass =
    quota.count <= 0
      ? 'text-rose-500 font-bold font-mono'
      : quota.count <= 3
        ? 'text-amber-500 font-bold font-mono'
        : 'text-gold-600 dark:text-gold-400 font-bold font-mono';

  const placeholderText = isRecording
    ? t('ai.listening')
    : quota.count <= 0
      ? t('ai.quotaExhausted', { mins: remainingMins })
      : t('ai.inputPlaceholder');

  return (
    <>
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity"
        />
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={t('ai.floatingBtn')}
        className="fixed bottom-5 left-5 z-50 flex items-center gap-2 px-5 py-2.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0e1726]/95 backdrop-blur-md text-slate-900 dark:text-white text-xs font-bold shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer"
      >
        <Sparkles className="w-4 h-4 text-gold-500" />
        <span>{t('ai.floatingBtn')}</span>
      </button>

      {isOpen && (
        <div className="fixed bottom-16 left-4 sm:bottom-20 sm:left-6 z-50 flex flex-col items-start pointer-events-none">
          <div className="pointer-events-auto mb-3 w-[calc(100vw-2rem)] sm:w-[380px] max-w-sm h-[70dvh] sm:h-[480px] max-h-[540px] rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1427] shadow-2xl flex flex-col overflow-hidden transition-all">
            {/* Header */}
            <div className="p-3.5 bg-slate-100 dark:bg-[#0e1726] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gold-500/15 text-gold-500 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>{t('ai.windowTitle')}</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono bg-gold-500/10 text-gold-500 border border-gold-500/20">
                      {t('ai.badgeModel')}
                    </span>
                  </h3>
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span>{t('ai.statusConnected')}</span>
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">•</span>
                    <span className={quotaBadgeClass}>{quotaBadgeText}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={t('nav.closeMenu')}
                className="p-1.5 rounded-full text-slate-500 hover:text-red-500 hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div
              data-lenis-prevent
              className="flex-1 p-3.5 sm:p-4 overflow-y-auto space-y-3 text-xs leading-relaxed custom-scrollbar"
            >
              <div className="flex items-start gap-2 max-w-[90%]">
                <div className="p-3.5 rounded-2xl rounded-tr-none bg-slate-100 dark:bg-[#131e3a] text-slate-800 dark:text-slate-200 border border-slate-200/50 dark:border-slate-800 text-xs leading-relaxed">
                  {t('ai.greeting')}
                </div>
              </div>

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={msg.isUser ? 'flex justify-end' : 'flex items-start gap-2 max-w-[90%]'}
                >
                  <div
                    className={
                      msg.isUser
                        ? 'p-3 rounded-2xl rounded-tl-none bg-clubNavy-light dark:bg-gold-500 text-white dark:text-slate-950 font-medium text-xs leading-relaxed'
                        : 'p-3 rounded-2xl rounded-tr-none bg-slate-100 dark:bg-[#131e3a] text-slate-800 dark:text-slate-200 border border-slate-200/50 dark:border-slate-800 text-xs leading-relaxed'
                    }
                  >
                    {msg.isUser ? msg.text : renderFormattedReply(msg.text)}
                  </div>
                </div>
              ))}

              {isBusy && (
                <div className="flex items-center gap-2 max-w-[90%] text-slate-400 text-[11px] p-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-gold-500 animate-ping" />
                  <span>{t('ai.loading')}</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSubmit}
              className="p-2 sm:p-2.5 bg-slate-50 dark:bg-[#080e1c] border-t border-slate-200 dark:border-slate-800 flex items-end gap-1.5 sm:gap-2 shrink-0"
            >
              <textarea
                ref={inputRef}
                data-lenis-prevent
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                maxLength={MAX_PROMPT_CHARS}
                disabled={isBusy}
                placeholder={placeholderText}
                required
                className="flex-1 text-base sm:text-xs py-2.5 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-gold-500 transition resize-none leading-relaxed max-h-32 overflow-y-auto custom-scrollbar"
              />

              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleVoice}
                  title={t('ai.voiceTooltip')}
                  className={`p-2.5 rounded-full transition shrink-0 cursor-pointer ${
                    isRecording
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-gold-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>
              )}

              <button
                type="submit"
                disabled={isBusy}
                title={t('ai.sendTooltip')}
                className="p-2.5 rounded-full bg-[#0d172a] dark:bg-gold-500 text-white dark:text-slate-950 hover:opacity-90 transition shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
