'use client';

import React from 'react';
import {
  MessageSquare,
  X,
  Send,
  Bot,
  User,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import api, { endpoints } from '@/lib/api';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

const WELCOME_MESSAGE =
  "Bonjour ! 👋 Je suis l'assistant IA de l'**ADL Tunisie**. Posez-moi vos questions sur nos projets, nos rapports ou comment nous rejoindre.";

const QUICK_PROMPTS = [
  "Qu'est-ce que l'ADL Tunisie ?",
  'Quels sont vos projets en cours ?',
  'Comment collaborer ou vous contacter ?',
  'Où consulter vos rapports ?',
];

function formatTime(date: Date): string {
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function createWelcomeMessage(): Message {
  return {
    id: 'welcome',
    role: 'model',
    content: WELCOME_MESSAGE,
    timestamp: formatTime(new Date()),
  };
}

export function ChatbotAI() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<Message[]>(() => [createWelcomeMessage()]);
  const [input, setInput] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Smooth scroll to bottom when messages or loading state change
  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading, isOpen]);

  // Close on Escape & lock background scroll on mobile when open
  React.useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);

    const isMobile = window.innerWidth < 640;
    const prevOverflow = document.body.style.overflow;
    if (isMobile) {
      document.body.style.overflow = 'hidden';
    } else {
      // Auto-focus input on desktop for fast typing
      setTimeout(() => inputRef.current?.focus(), 150);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (isMobile) {
        document.body.style.overflow = prevOverflow;
      }
    };
  }, [isOpen]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: formatTime(new Date()),
    };

    const historyPayload = messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    setInput('');
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await api.post(`${endpoints.chatbot}/chat`, {
        message: trimmed,
        history: historyPayload,
      });

      const replyContent =
        typeof response.data?.data === 'string' && response.data.data.trim()
          ? response.data.data
          : "Je n'ai pas pu générer de réponse pour le moment. Pouvez-vous reformuler votre question ?";

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          content: replyContent,
          timestamp: formatTime(new Date()),
        },
      ]);
    } catch (error: any) {
      const status = error?.response?.status;
      const friendlyError =
        status === 429
          ? 'Vous avez envoyé plusieurs messages rapidement. Merci de patienter quelques secondes avant de réessayer.'
          : "Désolé, une erreur temporaire s'est produite. Veuillez réessayer dans un instant.";

      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          content: friendlyError,
          timestamp: formatTime(new Date()),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    if (isLoading) return;
    setMessages([createWelcomeMessage()]);
    setInput('');
  };

  const showSuggestions = messages.length === 1 && !isLoading;

  return (
    <>
      {/* Chat Window (Full-screen sheet on mobile, floating card on sm+) */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Assistant IA ADL Tunisie"
          className={cn(
            'fixed z-[110] flex flex-col overflow-hidden bg-white dark:bg-slate-950',
            // Mobile: clean full-viewport sheet with dvh support for virtual keyboards
            'inset-0 h-[100dvh] w-full rounded-none',
            // Desktop / Tablet: sleek floating widget above launcher button
            'sm:inset-auto sm:bottom-24 sm:right-6 sm:w-[390px] md:w-[410px] sm:h-[580px] sm:max-h-[calc(100vh-8rem)]',
            'sm:rounded-3xl sm:border sm:border-slate-200/80 dark:sm:border-white/10 sm:shadow-2xl sm:shadow-slate-950/20',
            'animate-in fade-in slide-in-from-bottom-4 duration-300',
          )}
        >
          {/* Header */}
          <div className="shrink-0 px-4 py-3.5 sm:px-5 sm:py-4 bg-gradient-to-r from-royal-600 to-royal-700 text-white flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center backdrop-blur-sm shrink-0">
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-sm sm:text-[15px] leading-tight truncate">
                  Assistant ADL Tunisie
                </h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[11px] text-white/80 font-medium">
                    En ligne · Réponse instantanée
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="Nouvelle conversation"
                  aria-label="Nouvelle conversation"
                  className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition-colors active:scale-95"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Fermer"
                aria-label="Fermer le chat"
                className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition-colors active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 sm:py-5 space-y-4 bg-slate-50/70 dark:bg-slate-950/60"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={cn(
                    'flex items-end gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-300',
                    isUser ? 'flex-row-reverse' : 'flex-row',
                  )}
                >
                  <div
                    className={cn(
                      'w-7 h-7 rounded-xl flex items-center justify-center shrink-0 shadow-sm mb-0.5',
                      isUser
                        ? 'bg-slate-800 dark:bg-slate-700 text-white'
                        : 'bg-royal-600 text-white',
                    )}
                  >
                    {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                  </div>

                  <div
                    className={cn(
                      'flex flex-col max-w-[82%] sm:max-w-[80%]',
                      isUser ? 'items-end' : 'items-start',
                    )}
                  >
                    <div
                      className={cn(
                        'px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl text-[14px] leading-relaxed shadow-sm break-words',
                        isUser
                          ? 'bg-royal-600 text-white rounded-br-sm'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-white/10 rounded-bl-sm prose prose-slate dark:prose-invert prose-sm max-w-none',
                      )}
                    >
                      {isUser ? (
                        <p className="m-0 whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            a: ({ node, ...props }) => (
                              <a
                                {...props}
                                className="text-royal-600 dark:text-royal-400 font-semibold underline underline-offset-2 hover:opacity-80"
                                target="_blank"
                                rel="noopener noreferrer"
                              />
                            ),
                            p: ({ children }) => <p className="m-0 mb-2 last:mb-0">{children}</p>,
                            ul: ({ children }) => (
                              <ul className="my-1.5 pl-4 space-y-1 list-disc">{children}</ul>
                            ),
                            ol: ({ children }) => (
                              <ol className="my-1.5 pl-4 space-y-1 list-decimal">{children}</ol>
                            ),
                            li: ({ children }) => <li className="m-0">{children}</li>,
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 px-1">
                      {msg.timestamp}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Starter Quick Prompts */}
            {showSuggestions && (
              <div className="pt-1 pl-9 space-y-2 animate-in fade-in duration-500">
                <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  Suggestions rapides :
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="text-left text-xs font-medium px-3 py-2 rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/10 hover:border-royal-500/60 hover:text-royal-600 dark:hover:text-royal-400 hover:bg-royal-50/50 dark:hover:bg-royal-950/30 transition-all active:scale-[0.98] shadow-sm"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Typing Indicator */}
            {isLoading && (
              <div className="flex items-end gap-2.5 animate-in fade-in duration-200">
                <div className="w-7 h-7 rounded-xl bg-royal-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-white/10 shadow-sm flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-royal-500 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-royal-500 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-royal-500 animate-bounce" />
                </div>
              </div>
            )}
          </div>

          {/* Input Bar (16px font on mobile prevents iOS Safari auto-zoom) */}
          <form
            onSubmit={handleSubmit}
            className="shrink-0 px-3 py-3 sm:px-4 sm:py-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white dark:bg-slate-950 border-t border-slate-200/70 dark:border-white/10 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Écrivez votre message..."
              aria-label="Votre message"
              maxLength={1000}
              disabled={isLoading}
              className="flex-1 bg-slate-100/90 dark:bg-white/5 border border-transparent focus:border-royal-500/40 rounded-2xl px-4 h-11 text-[16px] sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-royal-600/20 transition-all disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Envoyer"
              className="w-11 h-11 rounded-2xl bg-royal-600 text-white flex items-center justify-center shrink-0 hover:bg-royal-700 transition-all active:scale-95 disabled:opacity-40 disabled:pointer-events-none shadow-md shadow-royal-600/20"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button (hidden on mobile while chat is full-screen open) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Fermer l'assistant IA" : "Ouvrir l'assistant IA"}
        aria-expanded={isOpen}
        className={cn(
          'fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[105] items-center justify-center gap-2.5 rounded-full shadow-xl transition-all duration-300 active:scale-95 group',
          isOpen
            ? 'hidden sm:flex w-12 h-12 bg-white dark:bg-slate-900 text-royal-600 border border-slate-200/80 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-slate-800'
            : 'flex h-12 w-12 sm:w-auto sm:px-5 bg-royal-600 text-white hover:bg-royal-700 hover:shadow-royal-600/30',
        )}
      >
        {isOpen ? (
          <X className="w-5 h-5" />
        ) : (
          <>
            <span className="relative flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-royal-600" />
            </span>
            <span className="hidden sm:inline text-sm font-semibold tracking-tight">
              Assistant IA
            </span>
          </>
        )}
      </button>
    </>
  );
}
