import { useState, useMemo } from 'react';
import { DashboardData, Note, PlannerTask } from '../types';
import ProductivityPanel from './ProductivityPanel';
import { BookOpen, Download, Eye, Star, Flame, Target, Clock, ArrowRight, Plus, CheckCircle2, Circle, Trash2, Calendar, Bookmark, Sparkles, Trophy, BarChart3 } from 'lucide-react';

interface Props {
  dashboard: DashboardData | null;
  loading: boolean;
  notes: Note[];
  onSelectNote: (note: Note) => void;
  onNavigateLibrary: () => void;
  onRefresh: () => void;
  authToken: string | null;
  onNotify: (msg: string) => void;
}

const BADGE_INFO: Record<string, { label: string; icon: string }> = {
  'first-upload': { label: 'First Upload', icon: '📤' },
  'five-uploads': { label: '5 Notes Shared', icon: '📚' },
  'first-bookmark': { label: 'First Bookmark', icon: '🔖' },
  'quiz-starter': { label: 'Quiz Starter', icon: '🧠' },
  'quiz-ace': { label: 'Quiz Ace', icon: '🏆' },
  'streak-3': { label: '3-Day Streak', icon: '🔥' },
  'streak-7': { label: '7-Day Streak', icon: '⚡' },
  'planner': { label: 'Planner Pro', icon: '📅' },
};

export default function Dashboard({ dashboard, loading, notes, onSelectNote, onNavigateLibrary, onRefresh, authToken, onNotify }: Props) {
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [addingTask, setAddingTask] = useState(false);
  const [goalMinutes, setGoalMinutes] = useState<number | ''>('');
  const [savingGoal, setSavingGoal] = useState(false);
  const [showGoalForm, setShowGoalForm] = useState(false);

  const stats = dashboard?.stats;
  const totals = dashboard?.totals;

  const studyProgress = useMemo(() => {
    if (!stats) return 0;
    const target = stats.goals.dailyMinutesTarget || 30;
    return Math.min(100, Math.round((stats.studyMinutesToday / target) * 100));
  }, [stats]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !taskTitle.trim()) return;
    setAddingTask(true);
    try {
      const res = await fetch('/api/me/planner', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify({ title: taskTitle.trim(), subject: taskSubject.trim() || 'General', dueDate: taskDue }) });
      if (!res.ok) throw new Error('Could not add task');
      setTaskTitle(''); setTaskSubject(''); setTaskDue('');
      onRefresh(); onNotify('Task added to your planner.');
    } catch { onNotify('Failed to add task.'); } finally { setAddingTask(false); }
  };

  const toggleTask = async (task: PlannerTask) => {
    if (!authToken) return;
    await fetch(`/api/me/planner/${task.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify({ completed: !task.completed }) });
    onRefresh();
  };
  const deleteTask = async (id: string) => {
    if (!authToken) return;
    await fetch(`/api/me/planner/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${authToken}` } });
    onRefresh();
  };
  const saveGoal = async () => {
    if (!authToken || goalMinutes === '' ) return;
    setSavingGoal(true);
    try {
      await fetch('/api/me/goals', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify({ dailyMinutesTarget: Number(goalMinutes) }) });
      setShowGoalForm(false); onRefresh(); onNotify('Study goal updated.');
    } finally { setSavingGoal(false); }
  };

  if (loading || !dashboard) {
    return (
      <div className="space-y-6 fade-in">
        <div className="skeleton h-28 w-full rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[1,2,3,4].map(i=><div key={i} className="skeleton h-28 rounded-2xl" />)}</div>
        <div className="grid lg:grid-cols-3 gap-5"><div className="skeleton h-72 rounded-2xl lg:col-span-2" /><div className="skeleton h-72 rounded-2xl" /></div>
      </div>
    );
  }

  const firstName = dashboard.user.username.split(' ')[0];
  const recent = dashboard.recentlyViewedNotes || [];
  const recommended = dashboard.recommendedNotes || [];
  const tasks = stats?.plannerTasks || [];

  return (
    <div className="space-y-6 fade-in">
      {/* Welcome */}
      <div className="relative overflow-hidden bg-[var(--navy)] text-white rounded-2xl p-6 sm:p-8">
        <div className="absolute right-0 top-0 w-64 h-64 bg-[var(--amber)]/10 rounded-full -translate-y-1/2 translate-x-1/4" />
        <div className="absolute right-24 bottom-0 w-32 h-32 bg-[var(--amber)]/10 rounded-full translate-y-1/2" />
        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-[var(--amber)] text-sm font-semibold mb-1">Welcome back</p>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">Good to see you, {firstName} 👋</h1>
            <p className="mt-2 text-white/70 text-sm max-w-xl">Pick up where you left off, track your goals, and keep your study streak alive.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-white/10 border border-white/10 rounded-xl px-4 py-3 min-w-[120px]">
              <div className="flex items-center gap-2 text-[var(--amber)] mb-1"><Flame size={16} /><span className="text-xs font-semibold uppercase tracking-wide text-white/70">Streak</span></div>
              <p className="font-display font-bold text-2xl text-white tabular-nums">{stats?.streakCount || 0} <span className="text-sm font-medium text-white/60">days</span></p>
            </div>
            <button onClick={onNavigateLibrary} className="btn btn-primary !hidden sm:!inline-flex">Browse notes <ArrowRight size={16} /></button>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Notes uploaded', value: totals?.uploadedNotes ?? 0, icon: BookOpen, color: 'bg-[#eef2fa] text-[var(--navy)]' },
          { label: 'Notes downloaded', value: totals?.downloadedNotes ?? 0, icon: Download, color: 'bg-[var(--amber-soft)] text-[#a06400]' },
          { label: 'Total note views', value: totals?.totalViews ?? 0, icon: Eye, color: 'bg-[#eef7f2] text-[#2f7a57]' },
          { label: 'Avg. rating', value: totals?.averageRating ? totals.averageRating.toFixed(1) : '—', icon: Star, color: 'bg-[#fdf3e7] text-[#c47a1a]' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">{s.label}</p>
                  <p className="mt-2 font-display font-bold text-3xl text-[var(--navy)] tabular-nums">{s.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.color}`}><Icon size={20} /></div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Study goal + streak */}
        <div className="card p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-[var(--amber-soft)] text-[#a06400] flex items-center justify-center"><Target size={18} /></div>
              <h2 className="font-display font-bold text-[var(--navy)]">Daily study goal</h2>
            </div>
            <button onClick={() => { setGoalMinutes(stats?.goals.dailyMinutesTarget || 30); setShowGoalForm(v=>!v); }} className="text-xs font-semibold text-[var(--navy)] hover:underline underline-offset-2">Edit</button>
          </div>
          <div className="flex items-end gap-2 mb-2">
            <span className="font-display font-bold text-3xl text-[var(--navy)] tabular-nums">{stats?.studyMinutesToday || 0}</span>
            <span className="text-[var(--text-muted)] text-sm mb-1">/ {stats?.goals.dailyMinutesTarget || 30} min today</span>
          </div>
          <div className="h-3 bg-[#efe9df] rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[var(--amber)] to-[#f5a623] rounded-full transition-all duration-500" style={{ width: `${studyProgress}%` }} />
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-2">{studyProgress >= 100 ? "Goal reached — great work!" : `${Math.max(0, (stats?.goals.dailyMinutesTarget||30) - (stats?.studyMinutesToday||0))} minutes to reach today's goal.`}</p>

          {showGoalForm && (
            <div className="mt-4 flex items-center gap-2">
              <input type="number" min={5} max={600} value={goalMinutes} onChange={e=>setGoalMinutes(e.target.value === '' ? '' : Number(e.target.value))} className="input !min-h-[40px]" placeholder="Minutes/day" />
              <button onClick={saveGoal} disabled={savingGoal} className="btn btn-navy !min-h-[40px]">{savingGoal?'...':'Save'}</button>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-[var(--border)] grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-[var(--text-muted)] font-medium">Quizzes taken</p>
              <p className="font-display font-bold text-xl text-[var(--navy)] mt-1 tabular-nums">{totals?.quizzesTaken ?? 0}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)] font-medium">Bookmarks</p>
              <p className="font-display font-bold text-xl text-[var(--navy)] mt-1 tabular-nums">{totals?.bookmarksCount ?? 0}</p>
            </div>
          </div>
        </div>

        {/* Recently viewed */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-[#eef2fa] text-[var(--navy)] flex items-center justify-center"><Clock size={18} /></div>
              <h2 className="font-display font-bold text-[var(--navy)]">Recently viewed</h2>
            </div>
            <button onClick={onNavigateLibrary} className="text-xs font-semibold text-[var(--navy)] hover:underline underline-offset-2">All notes</button>
          </div>
          {recent.length === 0 ? (
            <div className="py-10 text-center">
              <div className="w-12 h-12 rounded-xl bg-[var(--cream)] flex items-center justify-center mx-auto text-[var(--text-muted)] mb-3"><BookOpen size={22} /></div>
              <p className="text-sm font-medium text-[var(--navy)]">No notes viewed yet</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">Notes you open will appear here for quick access.</p>
              <button onClick={onNavigateLibrary} className="btn btn-outline mt-4 !min-h-[40px]">Explore library</button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {recent.map(note => (
                <button key={note.id} onClick={() => onSelectNote(note)} className="w-full text-left py-3 flex items-center gap-4 hover:bg-[var(--cream)]/60 -mx-2 px-2 rounded-lg transition-colors group">
                  <div className="w-10 h-10 rounded-lg bg-[var(--cream)] border border-[var(--border)] flex items-center justify-center text-[var(--navy)] shrink-0">
                    <BookOpen size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-[var(--navy)] truncate group-hover:text-[var(--navy-light)]">{note.title}</p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{note.category.replace('-', ' ')} · {note.author}</p>
                  </div>
                  <div className="hidden sm:flex items-center gap-3 text-xs text-[var(--text-muted)] tabular-nums shrink-0">
                    <span className="inline-flex items-center gap-1"><Eye size={13} />{note.views}</span>
                    <span className="inline-flex items-center gap-1"><Star size={13} className="text-[var(--amber)] fill-[var(--amber)]" />{note.rating > 0 ? note.rating : 'New'}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Planner */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-lg bg-[#eef7f2] text-[#2f7a57] flex items-center justify-center"><Calendar size={18} /></div>
            <div>
              <h2 className="font-display font-bold text-[var(--navy)]">Study planner</h2>
              <p className="text-xs text-[var(--text-muted)]">Plan your next study tasks and stay on track.</p>
            </div>
          </div>
          <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-2 mb-4">
            <input value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} placeholder="What will you study?" className="input flex-1" />
            <input value={taskSubject} onChange={e=>setTaskSubject(e.target.value)} placeholder="Subject" className="input sm:w-36" />
            <input type="date" value={taskDue} onChange={e=>setTaskDue(e.target.value)} className="input sm:w-40" />
            <button type="submit" disabled={addingTask || !taskTitle.trim()} className="btn btn-primary"><Plus size={16} /> Add</button>
          </form>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {tasks.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-6 text-center">No tasks yet. Add your first study task above.</p>
            ) : tasks.map(task => (
              <div key={task.id} className={`flex items-center gap-3 p-3 rounded-xl border ${task.completed ? 'bg-[#f7f6f3] border-[var(--border)]' : 'bg-white border-[var(--border)]'}`}>
                <button onClick={() => toggleTask(task)} className={`shrink-0 ${task.completed ? 'text-[#2f9e6f]' : 'text-[#cfc6b8] hover:text-[var(--navy)]'}`}>
                  {task.completed ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium ${task.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--navy)]'}`}>{task.title}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{task.subject}{task.dueDate ? ` · Due ${task.dueDate}` : ''}</p>
                </div>
                <button onClick={() => deleteTask(task.id)} className="p-2 text-[var(--text-muted)] hover:text-[#dc4a4a] hover:bg-[#fdecec] rounded-lg transition-colors"><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
        </div>

        {/* Achievements & activity */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-lg bg-[var(--amber-soft)] text-[#a06400] flex items-center justify-center"><Trophy size={18} /></div>
            <h2 className="font-display font-bold text-[var(--navy)]">Achievements</h2>
          </div>
          <div className="flex flex-wrap gap-2 mb-6">
            {(stats?.achievements || []).length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">Study, upload, and take quizzes to earn badges.</p>
            ) : (stats?.achievements || []).map(a => {
              const info = BADGE_INFO[a] || { label: a, icon: '🏅' };
              return <span key={a} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--amber-soft)] border border-[#f2ddb0] text-xs font-semibold text-[#7a4f00]"><span>{info.icon}</span>{info.label}</span>;
            })}
          </div>

          <div className="border-t border-[var(--border)] pt-4">
            <h3 className="text-sm font-semibold text-[var(--navy)] mb-3 flex items-center gap-2"><BarChart3 size={15} /> Recent activity</h3>
            <div className="space-y-3 max-h-52 overflow-y-auto pr-1">
              {(dashboard.recentActivity || []).length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">Your recent study activity will show here.</p>
              ) : dashboard.recentActivity.map(act => (
                <div key={act.id} className="flex items-start gap-2.5">
                  <span className={`mt-1 w-2 h-2 rounded-full shrink-0 ${act.type==='quiz'?'bg-[var(--amber)]':act.type==='upload'?'bg-[#2f9e6f]':'bg-[#7aa2d6]'}`} />
                  <div>
                    <p className="text-xs text-[var(--text)] leading-relaxed">{act.text}</p>
                    <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{act.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Personal productivity: private notes, quiz history, saved flashcards */}
      <ProductivityPanel authToken={authToken} onNotify={onNotify} onRefresh={onRefresh} stats={stats || null} />

      {/* Recommended */}
      <div className="card p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-[var(--amber-soft)] text-[#a06400] flex items-center justify-center"><Sparkles size={18} /></div>
            <div>
              <h2 className="font-display font-bold text-[var(--navy)]">Recommended for you</h2>
              <p className="text-xs text-[var(--text-muted)]">Based on what you study and what's popular.</p>
            </div>
          </div>
        </div>
        {recommended.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-4">Explore the library to get personalized recommendations.</p>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {recommended.map(note => (
              <button key={note.id} onClick={() => onSelectNote(note)} className="text-left p-4 rounded-xl border border-[var(--border)] hover:border-[#d8cfbf] hover:bg-[#fcfaf7] transition-all group">
                <div className="flex items-center gap-2 mb-2">
                  <span className="pill pill-navy">{note.category.replace('-', ' ')}</span>
                </div>
                <p className="font-display font-bold text-sm text-[var(--navy)] line-clamp-2 group-hover:text-[var(--navy-light)]">{note.title}</p>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 line-clamp-2">{note.description}</p>
                <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span className="truncate mr-2">{note.author}</span>
                  <span className="inline-flex items-center gap-1 shrink-0"><Star size={12} className="text-[var(--amber)] fill-[var(--amber)]" />{note.rating>0?note.rating:'New'}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
