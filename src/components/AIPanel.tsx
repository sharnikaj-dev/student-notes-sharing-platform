import { useState, useEffect, useRef, FormEvent } from 'react';
import Markdown from 'react-markdown';
import { Note, Flashcard, QuizQuestion, ChatMessage } from '../types';
import { FileText, Layers, HelpCircle, MessageSquare, Send, RotateCcw, AlertTriangle, ArrowRight, ArrowLeft, RefreshCw, Sparkles, ListChecks, CalendarRange, Save, History } from 'lucide-react';

interface AIPanelProps {
  note: Note;
  authToken: string | null;
  onNotify: (msg: string) => void;
  externalAskText?: string;
  onClearExternalPhrase?: () => void;
}

type AITab = 'summary' | 'flashcards' | 'quiz' | 'questions' | 'plan' | 'chatbot';

export default function AIPanel({ note, authToken, onNotify, externalAskText, onClearExternalPhrase }: AIPanelProps) {
  const [activeTab, setActiveTab] = useState<AITab>('summary');

  const [summary, setSummary] = useState(''); const [summaryLoading, setSummaryLoading] = useState(false); const [summaryError, setSummaryError] = useState('');
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]); const [cardsLoading, setCardsLoading] = useState(false); const [cardsError, setCardsError] = useState('');
  const [currentCardIdx, setCurrentCardIdx] = useState(0); const [isFlipped, setIsFlipped] = useState(false); const [showHint, setShowHint] = useState(false);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]); const [quizLoading, setQuizLoading] = useState(false); const [quizError, setQuizError] = useState('');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({}); const [quizSubmitted, setQuizSubmitted] = useState(false); const [quizSaved, setQuizSaved] = useState(false);
  const [importantQs, setImportantQs] = useState(''); const [iqLoading, setIqLoading] = useState(false); const [iqError, setIqError] = useState('');
  const [studyPlan, setStudyPlan] = useState(''); const [planLoading, setPlanLoading] = useState(false); const [planError, setPlanError] = useState('');
  const [planDays, setPlanDays] = useState(5); const [planHours, setPlanHours] = useState(1.5);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]); const [chatInput, setChatInput] = useState(''); const [chatLoading, setChatLoading] = useState(false); const [chatError, setChatError] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const authHeaders = () => ({ 'Content-Type': 'application/json', ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) });
  const jsonHeaders = () => (authToken ? { Authorization: `Bearer ${authToken}` } : undefined);

  const fetchSummary = async (forceRefresh = false) => {
    if (summary && !forceRefresh) return;
    setSummaryLoading(true); setSummaryError('');
    try { const res = await fetch(`/api/notes/${note.id}/ai-summary`, { method: 'POST', headers: jsonHeaders() }); const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Could not generate study guide.'); setSummary(data.summary); }
    catch (err: unknown) { setSummaryError(err instanceof Error ? err.message : 'Unable to reach AI study engine.'); }
    finally { setSummaryLoading(false); }
  };
  const fetchFlashcards = async (forceRefresh = false) => {
    if (flashcards.length > 0 && !forceRefresh) return;
    setCardsLoading(true); setCardsError(''); setCurrentCardIdx(0); setIsFlipped(false); setShowHint(false);
    try { const res = await fetch(`/api/notes/${note.id}/ai-flashcards`, { method: 'POST', headers: jsonHeaders() }); const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Could not generate flashcards.'); setFlashcards(Array.isArray(data.flashcards) ? data.flashcards : []); }
    catch (err: unknown) { setCardsError(err instanceof Error ? err.message : 'Unable to generate flashcards.'); }
    finally { setCardsLoading(false); }
  };
  const fetchQuiz = async (forceRefresh = false) => {
    if (quiz.length > 0 && !forceRefresh) return;
    setQuizLoading(true); setQuizError(''); setSelectedAnswers({}); setQuizSubmitted(false); setQuizSaved(false);
    try { const res = await fetch(`/api/notes/${note.id}/ai-quiz`, { method: 'POST', headers: jsonHeaders() }); const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Could not generate quiz.'); setQuiz(Array.isArray(data.quiz) ? data.quiz : []); }
    catch (err: unknown) { setQuizError(err instanceof Error ? err.message : 'Unable to generate quiz.'); }
    finally { setQuizLoading(false); }
  };
  const fetchImportantQuestions = async (forceRefresh = false) => {
    if (importantQs && !forceRefresh) return;
    setIqLoading(true); setIqError('');
    try { const res = await fetch(`/api/notes/${note.id}/ai-important-questions`, { method: 'POST', headers: jsonHeaders() }); const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Could not generate questions.'); setImportantQs(data.questions || ''); }
    catch (err: unknown) { setIqError(err instanceof Error ? err.message : 'Unable to generate important questions.'); }
    finally { setIqLoading(false); }
  };
  const fetchStudyPlan = async (forceRefresh = false) => {
    if (studyPlan && !forceRefresh) return;
    setPlanLoading(true); setPlanError('');
    try { const res = await fetch(`/api/notes/${note.id}/ai-study-plan`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ days: planDays, minutesPerDay: Math.round(planHours * 60) }) }); const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Could not generate study plan.'); setStudyPlan(data.plan || ''); }
    catch (err: unknown) { setPlanError(err instanceof Error ? err.message : 'Unable to generate study plan.'); }
    finally { setPlanLoading(false); }
  };

  useEffect(() => {
    setSummary(''); setSummaryError(''); setFlashcards([]); setCardsError(''); setQuiz([]); setQuizError(''); setChatError('');
    setImportantQs(''); setIqError(''); setStudyPlan(''); setPlanError(''); setQuizSubmitted(false); setSelectedAnswers({}); setQuizSaved(false);
    setChatMessages([{ id: 'welcome', sender: 'ai', text: `Ask me anything about "${note.title}" — concepts, formulas, definitions, or exam-focused explanations.`, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    setActiveTab('summary');
    void fetchSummary(true);
  }, [note.id]);

  useEffect(() => { if (externalAskText) { setActiveTab('chatbot'); void triggerAIChat(`Explain this part of the note clearly: "${externalAskText}"`); onClearExternalPhrase?.(); } }, [externalAskText]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMessages, chatLoading]);

  const triggerAIChat = async (messageText: string) => {
    const trimmed = messageText.trim(); if (!trimmed) return;
    const userMsg: ChatMessage = { id: `usr-${Date.now()}`, sender: 'user', text: trimmed, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
    const nextHistory = [...chatMessages, userMsg]; setChatMessages(nextHistory); setChatLoading(true); setChatError('');
    try {
      const res = await fetch(`/api/notes/${note.id}/ai-chat`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ messages: chatMessages, userMessage: trimmed }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Tutor request failed.');
      setChatMessages((prev) => [...prev, { id: `ai-${Date.now()}`, sender: 'ai', text: data.text, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    } catch (err: unknown) { setChatError(err instanceof Error ? err.message : 'Unable to reach AI tutor.'); }
    finally { setChatLoading(false); }
  };

  const handleSendChat = (e: FormEvent) => { e.preventDefault(); if (!chatInput.trim() || chatLoading) return; const text = chatInput; setChatInput(''); void triggerAIChat(text); };
  const handleTabChange = (tab: AITab) => { setActiveTab(tab); if (tab==='summary') void fetchSummary(); if (tab==='flashcards') void fetchFlashcards(); if (tab==='quiz') void fetchQuiz(); if (tab==='questions') void fetchImportantQuestions(); if (tab==='plan') void fetchStudyPlan(); };
  const score = quiz.reduce((s, q) => (selectedAnswers[q.id] === q.answerIndex ? s + 1 : s), 0);

  const saveQuizResult = async () => {
    if (!authToken) { onNotify('Sign in to save quiz results to your profile.'); return; }
    try {
      const res = await fetch('/api/me/quiz-history', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ noteId: note.id, noteTitle: note.title, score, total: quiz.length }) });
      if (!res.ok) throw new Error();
      setQuizSaved(true); onNotify('Quiz result saved to your progress history.');
    } catch { onNotify('Could not save quiz result.'); }
  };

  const saveFlashcardsSet = async () => {
    if (!authToken) { onNotify('Sign in to save flashcards.'); return; }
    if (flashcards.length === 0) return;
    try {
      const res = await fetch('/api/me/saved-flashcards', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ noteId: note.id, noteTitle: note.title, cards: flashcards }) });
      if (!res.ok) throw new Error();
      onNotify('Flashcards saved to your account.');
    } catch { onNotify('Could not save flashcards.'); }
  };

  const renderErrorBox = (errorText: string, onRetry?: () => void) => (
    <div className="p-4 bg-[#fff8ec] border border-[#f2ddb0] rounded-xl flex flex-col gap-2.5 text-xs">
      <div className="flex items-start gap-2.5 text-[#7a4f00]">
        <AlertTriangle size={16} className="text-[#d48a00] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">AI study tool unavailable</p>
          <p className="leading-relaxed break-words">{errorText}</p>
        </div>
      </div>
      {onRetry && <button type="button" onClick={onRetry} className="self-start btn btn-navy !min-h-[36px] !text-xs">Try again</button>}
    </div>
  );

  const currentCard = flashcards[currentCardIdx];
  const tabs: {id: AITab; label: string; icon: any}[] = [
    { id: 'summary', label: 'Guide', icon: FileText },
    { id: 'flashcards', label: 'Cards', icon: Layers },
    { id: 'quiz', label: 'Quiz', icon: HelpCircle },
    { id: 'questions', label: 'Questions', icon: ListChecks },
    { id: 'plan', label: 'Plan', icon: CalendarRange },
    { id: 'chatbot', label: 'Tutor', icon: MessageSquare },
  ];

  return (
    <div className="card flex flex-col overflow-hidden h-full">
      <div role="tablist" aria-label="AI study tools" className="grid grid-cols-3 sm:grid-cols-6 gap-1 bg-[#f7f3ec] p-1.5 border-b border-[var(--border)] shrink-0">
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button key={id} type="button" role="tab" aria-selected={active} onClick={() => handleTabChange(id)}
              className={`min-h-[42px] flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${active ? 'bg-white text-[var(--navy)] shadow-sm border border-[var(--border)]' : 'text-[var(--text-muted)] hover:text-[var(--navy)]'}`}>
              <Icon size={14} /><span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-5 flex-1 overflow-y-auto max-h-[70vh] lg:max-h-[72vh]">
        {activeTab === 'summary' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <div className="flex items-center gap-2"><Sparkles size={16} className="text-[#b06a00]" /><h4 className="font-display font-bold text-[var(--navy)] text-sm">AI study guide</h4></div>
              <button type="button" disabled={summaryLoading} onClick={() => void fetchSummary(true)} className="btn btn-ghost !min-h-[36px] !text-xs text-[var(--navy)]"><RefreshCw size={13} className={summaryLoading ? 'animate-spin' : ''} /> Refresh</button>
            </div>
            {summaryLoading ? <div className="space-y-3 py-6"><div className="skeleton h-4 w-3/4" /><div className="skeleton h-3 w-full" /><div className="skeleton h-3 w-5/6" /><div className="skeleton h-3 w-2/3" /><div className="skeleton h-3 w-4/5" /></div>
            : summaryError ? renderErrorBox(summaryError, () => void fetchSummary(true))
            : <div className="prose prose-sm max-w-none text-sm leading-relaxed text-[var(--text)] [&_h1]:font-display [&_h1]:text-base [&_h1]:font-bold [&_h1]:text-[var(--navy)] [&_h2]:font-display [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-[var(--navy)] [&_h2]:mt-4 [&_h3]:text-sm [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_code]:font-mono [&_code]:text-xs [&_code]:bg-[#f7f3ec] [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_strong]:text-[var(--navy)]"><Markdown>{summary}</Markdown></div>}
          </div>
        )}

        {activeTab === 'flashcards' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)] gap-2 flex-wrap">
              <h4 className="font-display font-bold text-[var(--navy)] text-sm">Active recall flashcards</h4>
              <div className="flex items-center gap-1">
                <button type="button" disabled={cardsLoading || flashcards.length===0} onClick={saveFlashcardsSet} className="btn btn-ghost !min-h-[36px] !text-xs"><Save size={13}/> Save set</button>
                <button type="button" disabled={cardsLoading} onClick={() => void fetchFlashcards(true)} className="btn btn-ghost !min-h-[36px] !text-xs text-[var(--navy)]"><RefreshCw size={13} className={cardsLoading ? 'animate-spin' : ''} /> New set</button>
              </div>
            </div>
            {cardsLoading ? <div className="h-56 skeleton rounded-2xl" />
            : cardsError ? renderErrorBox(cardsError, () => void fetchFlashcards(true))
            : currentCard ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] font-mono tabular-nums"><span>Card {currentCardIdx + 1} of {flashcards.length}</span><span>{isFlipped ? 'Answer' : 'Prompt'}</span></div>
                <button type="button" onClick={() => setIsFlipped((p) => !p)} className={`min-h-[220px] w-full p-6 rounded-2xl border text-center flex flex-col items-center justify-center gap-3 transition-all ${isFlipped ? 'bg-[var(--navy)] text-white border-[var(--navy)]' : 'bg-[#fbf9f6] text-[var(--navy)] border-[var(--border-strong)] hover:border-[var(--navy)]'}`}>
                  <p className="text-base font-display font-semibold leading-snug max-w-lg">{isFlipped ? currentCard.back : currentCard.front}</p>
                  <span className={`text-xs ${isFlipped ? 'text-white/60' : 'text-[#a06400] font-medium'}`}>Tap card to flip</span>
                </button>
                {!isFlipped && currentCard.hint && <div className="text-center">{showHint ? <p className="text-xs text-[var(--text-muted)] bg-[#f7f3ec] rounded-lg px-3 py-2">Hint: {currentCard.hint}</p> : <button type="button" onClick={() => setShowHint(true)} className="min-h-[36px] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--navy)]">Show hint</button>}</div>}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button type="button" disabled={currentCardIdx === 0} onClick={() => { setCurrentCardIdx((i) => Math.max(0, i - 1)); setIsFlipped(false); setShowHint(false); }} className="btn btn-outline disabled:opacity-40"><ArrowLeft size={14} /> Previous</button>
                  <button type="button" disabled={currentCardIdx >= flashcards.length - 1} onClick={() => { setCurrentCardIdx((i) => Math.min(flashcards.length - 1, i + 1)); setIsFlipped(false); setShowHint(false); }} className="btn btn-primary disabled:!bg-[#e8e2d8] disabled:!text-[#8a857f]">Next <ArrowRight size={14} /></button>
                </div>
              </div>
            ) : <p className="text-xs text-[var(--text-muted)] text-center py-8">No flashcards available yet.</p>}
          </div>
        )}

        {activeTab === 'quiz' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)] gap-2 flex-wrap">
              <h4 className="font-display font-bold text-[var(--navy)] text-sm">Practice quiz</h4>
              <div className="flex items-center gap-1">
                {quizSubmitted && <button type="button" disabled={quizSaved} onClick={saveQuizResult} className="btn btn-ghost !min-h-[36px] !text-xs"><History size={13}/> {quizSaved ? 'Saved' : 'Save result'}</button>}
                <button type="button" disabled={quizLoading} onClick={() => void fetchQuiz(true)} className="btn btn-ghost !min-h-[36px] !text-xs text-[var(--navy)]"><RefreshCw size={13} className={quizLoading ? 'animate-spin' : ''} /> New quiz</button>
              </div>
            </div>
            {quizLoading ? <div className="space-y-3 py-4"><div className="h-24 skeleton rounded-xl" /><div className="h-24 skeleton rounded-xl" /></div>
            : quizError ? renderErrorBox(quizError, () => void fetchQuiz(true))
            : quiz.length > 0 ? (
              <div className="flex flex-col gap-5">
                {quiz.map((q, qIdx) => (
                  <div key={q.id} className="space-y-2.5 pb-4 border-b border-[var(--border)] last:border-b-0">
                    <p className="text-sm font-semibold text-[var(--navy)] leading-snug">{qIdx + 1}. {q.question}</p>
                    <div className="flex flex-col gap-2">
                      {q.options.map((option, optIdx) => {
                        const isSelected = selectedAnswers[q.id] === optIdx; const isCorrect = q.answerIndex === optIdx;
                        let style = 'border-[var(--border-strong)] bg-white text-[var(--text)] hover:bg-[#faf7f2]';
                        if (quizSubmitted) { if (isCorrect) style = 'border-[#7bc9a6] bg-[#eef9f4] text-[#1f6a4a] font-semibold'; else if (isSelected) style = 'border-[#f0b5b5] bg-[#fdecec] text-[#a63a3a]'; else style = 'border-[var(--border)] bg-[#faf9f7] text-[#9a948c]'; }
                        else if (isSelected) style = 'border-[var(--navy)] bg-[#eef2fa] text-[var(--navy)] font-semibold';
                        return <button key={optIdx} type="button" disabled={quizSubmitted} onClick={() => setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))} className={`w-full min-h-[44px] text-left px-3.5 py-2.5 text-xs rounded-xl border transition-colors ${style}`}><span className="font-mono font-bold mr-2">{String.fromCharCode(65 + optIdx)}.</span>{option}</button>;
                      })}
                    </div>
                    {quizSubmitted && <p className="text-xs text-[var(--text-muted)] bg-[#fbf9f6] rounded-xl p-3 border border-[var(--border)] leading-relaxed"><span className="font-semibold text-[var(--navy)]">Explanation: </span>{q.explanation}</p>}
                  </div>
                ))}
                {!quizSubmitted ? (
                  <button type="button" disabled={Object.keys(selectedAnswers).length < quiz.length} onClick={() => setQuizSubmitted(true)} className="btn btn-navy w-full !min-h-[48px] disabled:!bg-[#e8e2d8] disabled:!text-[#8a857f]">Check answers</button>
                ) : (
                  <div className="bg-[var(--navy)] text-white p-4 rounded-xl flex items-center justify-between gap-4">
                    <div><p className="text-xs text-white/70">Your score</p><p className="font-display font-bold text-2xl tabular-nums">{score} / {quiz.length}</p><p className="text-xs text-[var(--amber)] mt-0.5">{Math.round((score/quiz.length)*100)}%</p></div>
                    <button type="button" onClick={() => { setSelectedAnswers({}); setQuizSubmitted(false); setQuizSaved(false); }} className="btn btn-primary !min-h-[44px]"><RotateCcw size={14} /> Retry</button>
                  </div>
                )}
              </div>
            ) : <p className="text-xs text-[var(--text-muted)] text-center py-8">No quiz generated yet.</p>}
          </div>
        )}

        {activeTab === 'questions' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <div><h4 className="font-display font-bold text-[var(--navy)] text-sm">Important exam questions</h4><p className="text-xs text-[var(--text-muted)] mt-0.5">Generated from your note content.</p></div>
              <button type="button" disabled={iqLoading} onClick={() => { setImportantQs(''); void fetchImportantQuestions(true); }} className="btn btn-ghost !min-h-[36px] !text-xs text-[var(--navy)]"><RefreshCw size={13} className={iqLoading ? 'animate-spin' : ''} /> Regenerate</button>
            </div>
            {iqLoading ? <div className="space-y-3 py-6"><div className="skeleton h-4 w-5/6" /><div className="skeleton h-4 w-full" /><div className="skeleton h-4 w-4/5" /><div className="skeleton h-4 w-full" /></div>
            : iqError ? renderErrorBox(iqError, () => { setImportantQs(''); void fetchImportantQuestions(true); })
            : <div className="prose prose-sm max-w-none text-sm leading-relaxed text-[var(--text)] [&_h2]:font-display [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-[var(--navy)] [&_h2]:mt-4 [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1.5 [&_strong]:text-[var(--navy)]"><Markdown>{importantQs}</Markdown></div>}
          </div>
        )}

        {activeTab === 'plan' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)] gap-3 flex-wrap">
              <div><h4 className="font-display font-bold text-[var(--navy)] text-sm">Personalized study plan</h4><p className="text-xs text-[var(--text-muted)] mt-0.5">A realistic plan based on this note.</p></div>
            </div>
            <div className="flex flex-wrap items-end gap-3 bg-[#fbf9f6] border border-[var(--border)] rounded-xl p-3">
              <div><label className="label !mb-1">Days</label><input type="number" min={1} max={30} value={planDays} onChange={e=>setPlanDays(Number(e.target.value))} className="input !min-h-[40px] !w-24" /></div>
              <div><label className="label !mb-1">Hours/day</label><input type="number" min={0.5} max={12} step={0.5} value={planHours} onChange={e=>setPlanHours(Number(e.target.value))} className="input !min-h-[40px] !w-28" /></div>
              <button type="button" disabled={planLoading} onClick={() => { setStudyPlan(''); void fetchStudyPlan(true); }} className="btn btn-primary !min-h-[40px]"><CalendarRange size={15}/> {planLoading ? 'Generating...' : 'Generate plan'}</button>
            </div>
            {planLoading ? <div className="space-y-3 py-6"><div className="skeleton h-4 w-4/5" /><div className="skeleton h-4 w-full" /><div className="skeleton h-4 w-5/6" /><div className="skeleton h-4 w-full" /></div>
            : planError ? renderErrorBox(planError, () => { setStudyPlan(''); void fetchStudyPlan(true); })
            : studyPlan ? <div className="prose prose-sm max-w-none text-sm leading-relaxed text-[var(--text)] [&_h2]:font-display [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-[var(--navy)] [&_h2]:mt-4 [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1.5 [&_strong]:text-[var(--navy)]"><Markdown>{studyPlan}</Markdown></div>
            : <p className="text-sm text-[var(--text-muted)] py-6 text-center">Choose your timeline and generate a study plan tailored to this note.</p>}
          </div>
        )}

        {activeTab === 'chatbot' && (
          <div className="flex flex-col h-[54vh] sm:h-[460px] gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)] shrink-0">
              <div><h4 className="font-display font-bold text-[var(--navy)] text-sm">AI tutor</h4><p className="text-[11px] text-[var(--text-muted)]">Grounded in this note's content.</p></div>
              <button type="button" onClick={() => setChatMessages([{ id: 'welcome', sender: 'ai', text: `Ready for your next question on "${note.title}".`, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }])} className="btn btn-ghost !min-h-[36px] !text-xs">Clear</button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {chatMessages.map((msg) => {
                const isAI = msg.sender === 'ai';
                return (
                  <div key={msg.id} className={`flex flex-col max-w-[88%] ${isAI ? 'self-start' : 'self-end ml-auto'}`}>
                    <div className={`px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${isAI ? 'bg-[#f7f3ec] text-[var(--text)] border border-[var(--border)] rounded-tl-sm' : 'bg-[var(--navy)] text-white rounded-tr-sm'}`}>
                      {isAI ? <div className="prose prose-xs max-w-none [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_code]:font-mono [&_code]:text-[11px] [&_code]:bg-white/70 [&_code]:px-1 [&_code]:rounded [&_strong]:text-[var(--navy)]"><Markdown>{msg.text}</Markdown></div> : msg.text}
                    </div>
                    <span className="text-[10px] text-[var(--text-muted)] mt-1 px-1 font-mono tabular-nums">{msg.timestamp}</span>
                  </div>
                );
              })}
              {chatLoading && <div className="bg-[#f7f3ec] border border-[var(--border)] text-[var(--text-muted)] px-3.5 py-2.5 rounded-2xl rounded-tl-sm text-xs w-fit">Thinking...</div>}
              {chatError && renderErrorBox(chatError)}
              <div ref={chatEndRef} />
            </div>
            <form onSubmit={handleSendChat} className="flex gap-2 shrink-0 pt-1">
              <input type="text" value={chatInput} disabled={chatLoading} onChange={(e) => setChatInput(e.target.value)} placeholder="Ask a question about this note..." className="input flex-1" />
              <button type="submit" disabled={!chatInput.trim() || chatLoading} aria-label="Send message" className="btn btn-primary !px-3 min-w-[44px]"><Send size={16} /></button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
