import { useState, useEffect, FormEvent } from 'react';
import { QuizAttempt, UserStats } from '../types';
import { History, Layers, NotebookPen, Trash2, ChevronLeft, ChevronRight, RotateCcw, Save } from 'lucide-react';

interface Props {
  authToken: string | null;
  onNotify: (msg: string) => void;
  onRefresh: () => void;
  stats: UserStats | null;
}

interface PersonalNote { id: string; title: string; content: string; updatedAt: string; noteId?: string }
interface SavedFlashcardSet { id: string; noteId: string; noteTitle: string; cards: { front: string; back: string; hint?: string }[]; savedAt: string }

export default function ProductivityPanel({ authToken, onNotify, onRefresh, stats }: Props) {
  const [section, setSection] = useState<'notes' | 'quiz' | 'cards'>('notes');
  const [personalNotes, setPersonalNotes] = useState<PersonalNote[]>([]);
  const [savedSets, setSavedSets] = useState<SavedFlashcardSet[]>([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [activeSetId, setActiveSetId] = useState<string | null>(null);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const loadData = async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const [pnRes, scRes] = await Promise.all([
        fetch('/api/me/personal-notes', { headers: { Authorization: `Bearer ${authToken}` } }),
        fetch('/api/me/saved-flashcards', { headers: { Authorization: `Bearer ${authToken}` } }),
      ]);
      if (pnRes.ok) setPersonalNotes((await pnRes.json()).notes || []);
      if (scRes.ok) setSavedSets((await scRes.json()).items || []);
    } catch { /* handled by notification below on user actions */ }
    finally { setLoading(false); }
  };

  useEffect(() => { void loadData(); }, [authToken]);

  const addPersonalNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken || !content.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/me/personal-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ title: title.trim() || 'Untitled note', content: content.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save note.');
      setTitle(''); setContent('');
      await loadData();
      onRefresh();
      onNotify('Personal note saved.');
    } catch (err: any) { onNotify(err.message || 'Could not save note.'); }
    finally { setSaving(false); }
  };

  const deletePersonalNote = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/me/personal-notes/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${authToken}` } });
    if (res.ok) { setPersonalNotes((prev) => prev.filter((n) => n.id !== id)); onRefresh(); onNotify('Personal note deleted.'); }
    else onNotify('Could not delete personal note.');
  };

  const quizHistory: QuizAttempt[] = stats?.quizHistory || [];
  const activeSet = savedSets.find((s) => s.id === activeSetId) || savedSets[0] || null;
  const currentCard = activeSet?.cards[cardIdx];

  return (
    <div className="card overflow-hidden">
      <div className="px-5 pt-4 border-b border-[var(--border)] flex items-center gap-1 flex-wrap">
        <button onClick={() => setSection('notes')} className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5 ${section === 'notes' ? 'border-[var(--amber)] text-[var(--navy)]' : 'border-transparent text-[var(--text-muted)] hover:text-[var(--navy)]'}`}>
          <NotebookPen size={15} /> My notes ({personalNotes.length})
        </button>
        <button onClick={() => setSection('quiz')} className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5 ${section === 'quiz' ? 'border-[var(--amber)] text-[var(--navy)]' : 'border-transparent text-[var(--text-muted)] hover:text-[var(--navy)]'}`}>
          <History size={15} /> Quiz history ({quizHistory.length})
        </button>
        <button onClick={() => setSection('cards')} className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5 ${section === 'cards' ? 'border-[var(--amber)] text-[var(--navy)]' : 'border-transparent text-[var(--text-muted)] hover:text-[var(--navy)]'}`}>
          <Layers size={15} /> Saved cards ({savedSets.length})
        </button>
      </div>

      <div className="p-5 sm:p-6">
        {section === 'notes' && (
          <div className="flex flex-col gap-5">
            <form onSubmit={addPersonalNote} className="bg-[#fbf9f6] border border-[var(--border)] rounded-xl p-4 flex flex-col gap-3">
              <div className="grid sm:grid-cols-3 gap-3">
                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Note title (optional)" className="input sm:col-span-1" />
                <textarea value={content} onChange={(e) => setContent(e.target.value)} required maxLength={10000} rows={3} placeholder="Jot down a key takeaway, formula, or revision reminder..." className="input sm:col-span-2 !min-h-[84px] py-2.5 resize-y" />
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={saving || !content.trim()} className="btn btn-primary !min-h-[40px]"><Save size={15} /> {saving ? 'Saving...' : 'Save personal note'}</button>
              </div>
            </form>
            {loading ? <div className="space-y-3"><div className="skeleton h-20 rounded-xl" /><div className="skeleton h-20 rounded-xl" /></div>
            : personalNotes.length === 0 ? <p className="text-sm text-[var(--text-muted)] text-center py-5">No personal notes yet. Your private notes stay linked to your account.</p>
            : <div className="grid sm:grid-cols-2 gap-3">
              {personalNotes.map((n) => (
                <div key={n.id} className="border border-[var(--border)] rounded-xl p-4 bg-white flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display font-bold text-sm text-[var(--navy)]">{n.title}</h4>
                    <button onClick={() => deletePersonalNote(n.id)} aria-label="Delete personal note" className="p-1.5 text-[#9a948c] hover:text-[#b83a3a] hover:bg-[#fdecec] rounded-lg shrink-0"><Trash2 size={14} /></button>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] whitespace-pre-wrap leading-relaxed line-clamp-5">{n.content}</p>
                  <p className="text-[10px] text-[#9a948c] mt-auto pt-1">{n.updatedAt}</p>
                </div>
              ))}
            </div>}
          </div>
        )}

        {section === 'quiz' && (
          quizHistory.length === 0 ? <p className="text-sm text-[var(--text-muted)] text-center py-6">Complete an AI practice quiz and save your result to track performance here.</p>
          : <div className="divide-y divide-[var(--border)]">
            {quizHistory.map((q) => {
              const pct = q.total > 0 ? Math.round((q.score / q.total) * 100) : 0;
              return (
                <div key={q.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--navy)] truncate">{q.noteTitle}</p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{q.completedAt}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-24 h-2 bg-[#efe9df] rounded-full overflow-hidden hidden sm:block"><div className="h-full bg-[var(--amber)] rounded-full" style={{ width: `${pct}%` }} /></div>
                    <span className="pill pill-amber tabular-nums">{q.score}/{q.total} · {pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {section === 'cards' && (
          savedSets.length === 0 ? <p className="text-sm text-[var(--text-muted)] text-center py-6">Generate flashcards in any note's AI workspace and save the set to review it here.</p>
          : <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {savedSets.map((set) => (
                <button key={set.id} onClick={() => { setActiveSetId(set.id); setCardIdx(0); setFlipped(false); }} className={`min-h-[38px] px-3 rounded-full text-xs font-semibold border transition-colors ${activeSet?.id === set.id ? 'bg-[var(--navy)] text-white border-[var(--navy)]' : 'bg-white text-[var(--text-muted)] border-[var(--border)] hover:border-[#cfc5b5]'}`}>
                  {set.noteTitle.length > 34 ? `${set.noteTitle.slice(0, 34)}...` : set.noteTitle}
                </button>
              ))}
            </div>
            {currentCard && (
              <div className="flex flex-col gap-3 max-w-xl mx-auto w-full">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] font-mono tabular-nums">
                  <span>Card {cardIdx + 1} of {activeSet!.cards.length}</span>
                  <span>{flipped ? 'Answer' : 'Prompt'}</span>
                </div>
                <button type="button" onClick={() => setFlipped((p) => !p)} className={`min-h-[180px] w-full p-6 rounded-2xl border text-center flex flex-col items-center justify-center gap-3 ${flipped ? 'bg-[var(--navy)] text-white border-[var(--navy)]' : 'bg-[#fbf9f6] text-[var(--navy)] border-[var(--border-strong)]'}`}>
                  <p className="text-base font-display font-semibold leading-snug">{flipped ? currentCard.back : currentCard.front}</p>
                  <span className={`text-xs ${flipped ? 'text-white/60' : 'text-[#a06400]'}`}>Tap to flip</span>
                </button>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => { setCardIdx((i) => Math.max(0, i - 1)); setFlipped(false); }} disabled={cardIdx === 0} className="btn btn-outline !min-h-[40px] disabled:opacity-40"><ChevronLeft size={14} /> Prev</button>
                  <button onClick={() => { setFlipped(false); }} className="btn btn-ghost !min-h-[40px]"><RotateCcw size={14} /> Flip</button>
                  <button onClick={() => { setCardIdx((i) => Math.min(activeSet!.cards.length - 1, i + 1)); setFlipped(false); }} disabled={cardIdx >= activeSet!.cards.length - 1} className="btn btn-primary !min-h-[40px] disabled:!bg-[#e8e2d8] disabled:!text-[#8a857f]">Next <ChevronRight size={14} /></button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
