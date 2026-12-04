import { useState, useEffect, useRef, FormEvent } from 'react';
import Markdown from 'react-markdown';
import { Note, Flashcard, QuizQuestion, ChatMessage } from '../types';
import {
  FileText,
  Layers,
  HelpCircle,
  MessageSquare,
  Send,
  RotateCcw,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
} from 'lucide-react';

interface AIPanelProps {
  note: Note;
  externalAskText?: string;
  onClearExternalPhrase?: () => void;
}

type AITab = 'summary' | 'flashcards' | 'quiz' | 'chatbot';

export default function AIPanel({ note, externalAskText, onClearExternalPhrase }: AIPanelProps) {
  const [activeTab, setActiveTab] = useState<AITab>('summary');

  const [summary, setSummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [cardsError, setCardsError] = useState('');
  const [currentCardIdx, setCurrentCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState('');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const fetchSummary = async (forceRefresh = false) => {
    if (summary && !forceRefresh) return;
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const res = await fetch(`/api/notes/${note.id}/ai-summary`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate study guide.');
      setSummary(data.summary);
    } catch (err: unknown) {
      setSummaryError(err instanceof Error ? err.message : 'Unable to reach Gemini study engine.');
    } finally {
      setSummaryLoading(false);
    }
  };

  const fetchFlashcards = async (forceRefresh = false) => {
    if (flashcards.length > 0 && !forceRefresh) return;
    setCardsLoading(true);
    setCardsError('');
    setCurrentCardIdx(0);
    setIsFlipped(false);
    setShowHint(false);
    try {
      const res = await fetch(`/api/notes/${note.id}/ai-flashcards`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate flashcards.');
      setFlashcards(Array.isArray(data.flashcards) ? data.flashcards : []);
    } catch (err: unknown) {
      setCardsError(err instanceof Error ? err.message : 'Unable to generate flashcards.');
    } finally {
      setCardsLoading(false);
    }
  };

  const fetchQuiz = async (forceRefresh = false) => {
    if (quiz.length > 0 && !forceRefresh) return;
    setQuizLoading(true);
    setQuizError('');
    setSelectedAnswers({});
    setQuizSubmitted(false);
    try {
      const res = await fetch(`/api/notes/${note.id}/ai-quiz`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate quiz.');
      setQuiz(Array.isArray(data.quiz) ? data.quiz : []);
    } catch (err: unknown) {
      setQuizError(err instanceof Error ? err.message : 'Unable to generate quiz.');
    } finally {
      setQuizLoading(false);
    }
  };

  useEffect(() => {
    setSummary('');
    setSummaryError('');
    setFlashcards([]);
    setCardsError('');
    setQuiz([]);
    setQuizError('');
    setChatError('');
    setChatMessages([
      {
        id: 'welcome',
        sender: 'ai',
        text: `Ask me anything about "${note.title}" — formulas, definitions, or practice examples.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setActiveTab('summary');
    void fetchSummary(true);
  }, [note.id]);

  useEffect(() => {
    if (externalAskText) {
      setActiveTab('chatbot');
      void triggerAIChat(`Explain this part of the note clearly: "${externalAskText}"`);
      if (onClearExternalPhrase) onClearExternalPhrase();
    }
  }, [externalAskText]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  const triggerAIChat = async (messageText: string) => {
    const trimmed = messageText.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setChatLoading(true);
    setChatError('');

    try {
      const res = await fetch(`/api/notes/${note.id}/ai-chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: chatMessages,
          userMessage: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Tutor request failed.');

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, aiMsg]);
    } catch (err: unknown) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach AI tutor.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const text = chatInput;
    setChatInput('');
    void triggerAIChat(text);
  };

  const handleTabChange = (tab: AITab) => {
    setActiveTab(tab);
    if (tab === 'summary') void fetchSummary();
    if (tab === 'flashcards') void fetchFlashcards();
    if (tab === 'quiz') void fetchQuiz();
  };

  const calculateResult = () =>
    quiz.reduce((score, q) => (selectedAnswers[q.id] === q.answerIndex ? score + 1 : score), 0);

  const renderErrorBox = (errorText: string, onRetry?: () => void) => (
    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col gap-2.5 text-xs">
      <div className="flex items-start gap-2.5 text-amber-900">
        <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">AI study tool unavailable</p>
          <p className="text-amber-800 leading-relaxed break-words">{errorText}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="self-start min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-900 text-white font-semibold hover:bg-amber-800 cursor-pointer"
        >
          Try Again
        </button>
      )}
    </div>
  );

  const currentCard = flashcards[currentCardIdx];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden h-full">
      {/* AI Workspace Tab Switcher */}
      <div
        role="tablist"
        aria-label="AI study tools"
        className="grid grid-cols-4 gap-1 bg-slate-100 p-1.5 border-b border-slate-200 shrink-0"
      >
        {(
          [
            { id: 'summary', label: 'Guide', icon: FileText },
            { id: 'flashcards', label: 'Cards', icon: Layers },
            { id: 'quiz', label: 'Quiz', icon: HelpCircle },
            { id: 'chatbot', label: 'Tutor', icon: MessageSquare },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleTabChange(id)}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Area */}
      <div className="p-4 sm:p-5 flex-1 overflow-y-auto max-h-[65vh] lg:max-h-[68vh]">
        {/* TAB 1: STUDY GUIDE */}
        {activeTab === 'summary' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="font-display font-bold text-slate-900 text-sm">AI Study Guide</h4>
              <button
                type="button"
                disabled={summaryLoading}
                onClick={() => void fetchSummary(true)}
                className="min-h-[36px] px-2.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <RefreshCw size={13} className={summaryLoading ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>
            </div>

            {summaryLoading ? (
              <div className="space-y-3 py-6">
                <div className="h-4 bg-slate-100 rounded w-3/4 animate-pulse" />
                <div className="h-3 bg-slate-100 rounded w-full animate-pulse" />
                <div className="h-3 bg-slate-100 rounded w-5/6 animate-pulse" />
                <div className="h-3 bg-slate-100 rounded w-2/3 animate-pulse" />
              </div>
            ) : summaryError ? (
              renderErrorBox(summaryError, () => void fetchSummary(true))
            ) : (
              <div className="prose prose-sm prose-slate max-w-none text-sm leading-relaxed text-slate-700 [&_h1]:font-display [&_h1]:text-base [&_h1]:font-bold [&_h2]:font-display [&_h2]:text-sm [&_h2]:font-bold [&_h2]:mt-4 [&_h3]:text-sm [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_code]:font-mono [&_code]:text-xs [&_code]:bg-slate-100 [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded">
                <Markdown>{summary}</Markdown>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: FLASHCARDS */}
        {activeTab === 'flashcards' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="font-display font-bold text-slate-900 text-sm">
                Active Recall Flashcards
              </h4>
              <button
                type="button"
                disabled={cardsLoading}
                onClick={() => void fetchFlashcards(true)}
                className="min-h-[36px] px-2.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <RefreshCw size={13} className={cardsLoading ? 'animate-spin' : ''} />
                <span>New Set</span>
              </button>
            </div>

            {cardsLoading ? (
              <div className="h-56 bg-slate-100 rounded-2xl animate-pulse" />
            ) : cardsError ? (
              renderErrorBox(cardsError, () => void fetchFlashcards(true))
            ) : currentCard ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                  <span>
                    Card {currentCardIdx + 1} of {flashcards.length}
                  </span>
                  <span>{isFlipped ? 'Answer' : 'Prompt'}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsFlipped((prev) => !prev)}
                  className={`min-h-[210px] w-full p-6 rounded-2xl border text-center flex flex-col items-center justify-center gap-3 transition-colors cursor-pointer ${
                    isFlipped
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-blue-400'
                  }`}
                >
                  <p className="text-base font-display font-semibold leading-snug">
                    {isFlipped ? currentCard.back : currentCard.front}
                  </p>
                  <span
                    className={`text-xs ${
                      isFlipped ? 'text-slate-400' : 'text-blue-600 font-medium'
                    }`}
                  >
                    Tap card to flip
                  </span>
                </button>

                {!isFlipped && currentCard.hint && (
                  <div className="text-center">
                    {showHint ? (
                      <p className="text-xs text-slate-600 bg-slate-100 rounded-lg px-3 py-2">
                        Hint: {currentCard.hint}
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowHint(true)}
                        className="min-h-[36px] text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        Show hint
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={currentCardIdx === 0}
                    onClick={() => {
                      setCurrentCardIdx((i) => Math.max(0, i - 1));
                      setIsFlipped(false);
                      setShowHint(false);
                    }}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowLeft size={14} />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={currentCardIdx >= flashcards.length - 1}
                    onClick={() => {
                      setCurrentCardIdx((i) => Math.min(flashcards.length - 1, i + 1));
                      setIsFlipped(false);
                      setShowHint(false);
                    }}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer"
                  >
                    Next
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 text-center py-8">No flashcards available yet.</p>
            )}
          </div>
        )}

        {/* TAB 3: QUIZ */}
        {activeTab === 'quiz' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="font-display font-bold text-slate-900 text-sm">Practice Quiz</h4>
              <button
                type="button"
                disabled={quizLoading}
                onClick={() => void fetchQuiz(true)}
                className="min-h-[36px] px-2.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <RefreshCw size={13} className={quizLoading ? 'animate-spin' : ''} />
                <span>New Quiz</span>
              </button>
            </div>

            {quizLoading ? (
              <div className="space-y-3 py-4">
                <div className="h-24 bg-slate-100 rounded-xl animate-pulse" />
                <div className="h-24 bg-slate-100 rounded-xl animate-pulse" />
              </div>
            ) : quizError ? (
              renderErrorBox(quizError, () => void fetchQuiz(true))
            ) : quiz.length > 0 ? (
              <div className="flex flex-col gap-5">
                {quiz.map((q, qIdx) => (
                  <div key={q.id} className="space-y-2.5 pb-4 border-b border-slate-100 last:border-b-0">
                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="flex flex-col gap-2">
                      {q.options.map((option, optIdx) => {
                        const isSelected = selectedAnswers[q.id] === optIdx;
                        const isCorrect = q.answerIndex === optIdx;
                        let style =
                          'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
                        if (quizSubmitted) {
                          if (isCorrect) {
                            style = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                          } else if (isSelected) {
                            style = 'border-rose-400 bg-rose-50 text-rose-900';
                          } else {
                            style = 'border-slate-100 bg-slate-50 text-slate-400';
                          }
                        } else if (isSelected) {
                          style = 'border-blue-600 bg-blue-50 text-blue-900 font-semibold';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`w-full min-h-[44px] text-left px-3.5 py-2.5 text-xs rounded-xl border transition-colors cursor-pointer ${style}`}
                          >
                            <span className="font-mono font-bold mr-2">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {option}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200 leading-relaxed">
                        <span className="font-semibold text-slate-900">Explanation: </span>
                        {q.explanation}
                      </p>
                    )}
                  </div>
                ))}

                {!quizSubmitted ? (
                  <button
                    type="button"
                    disabled={Object.keys(selectedAnswers).length < quiz.length}
                    onClick={() => setQuizSubmitted(true)}
                    className="w-full min-h-[48px] bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold rounded-xl text-sm transition-colors cursor-pointer"
                  >
                    Check Answers
                  </button>
                ) : (
                  <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-300">Score</p>
                      <p className="font-display font-bold text-xl tabular-nums">
                        {calculateResult()} / {quiz.length}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAnswers({});
                        setQuizSubmitted(false);
                      }}
                      className="min-h-[44px] px-4 py-2 bg-white text-slate-900 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw size={13} />
                      Retry
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 text-center py-8">No quiz generated yet.</p>
            )}
          </div>
        )}

        {/* TAB 4: AI TUTOR CHAT */}
        {activeTab === 'chatbot' && (
          <div className="flex flex-col h-[52vh] sm:h-[440px] gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 shrink-0">
              <h4 className="font-display font-bold text-slate-900 text-sm">AI Note Tutor</h4>
              <button
                type="button"
                onClick={() =>
                  setChatMessages([
                    {
                      id: 'welcome',
                      sender: 'ai',
                      text: `Ready for your next question on "${note.title}".`,
                      timestamp: new Date().toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      }),
                    },
                  ])
                }
                className="min-h-[36px] px-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Clear
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {chatMessages.map((msg) => {
                const isAI = msg.sender === 'ai';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[88%] ${
                      isAI ? 'self-start' : 'self-end ml-auto'
                    }`}
                  >
                    <div
                      className={`px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                        isAI
                          ? 'bg-slate-100 text-slate-900 rounded-tl-sm'
                          : 'bg-blue-600 text-white rounded-tr-sm'
                      }`}
                    >
                      {isAI ? (
                        <div className="prose prose-xs max-w-none [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-4 [&_code]:font-mono [&_code]:text-[11px] [&_code]:bg-white/70 [&_code]:px-1 [&_code]:rounded">
                          <Markdown>{msg.text}</Markdown>
                        </div>
                      ) : (
                        msg.text
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 px-1 font-mono tabular-nums">
                      {msg.timestamp}
                    </span>
                  </div>
                );
              })}

              {chatLoading && (
                <div className="bg-slate-100 text-slate-500 px-3.5 py-2.5 rounded-2xl rounded-tl-sm text-xs w-fit">
                  Thinking...
                </div>
              )}

              {chatError && renderErrorBox(chatError)}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSendChat} className="flex gap-2 shrink-0 pt-1">
              <input
                type="text"
                value={chatInput}
                disabled={chatLoading}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask a question about this note..."
                className="flex-1 min-h-[44px] px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || chatLoading}
                aria-label="Send message"
                className="min-w-[44px] min-h-[44px] bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl flex items-center justify-center transition-colors cursor-pointer"
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
