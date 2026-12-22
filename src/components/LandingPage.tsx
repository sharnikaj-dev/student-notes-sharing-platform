import { BookOpen, Sparkles, Brain, FileText, Shield, ArrowRight, Star, Users, Zap, CheckCircle2, GraduationCap, Library } from 'lucide-react';
import { Note } from '../types';

interface Props {
  notes: Note[];
  onGetStarted: () => void;
  onSignIn: () => void;
  onExplore: () => void;
  onSelectNote: (note: Note) => void;
}

export default function LandingPage({ notes, onGetStarted, onSignIn, onExplore, onSelectNote }: Props) {
  const featured = [...notes].sort((a,b)=> (b.rating*b.ratingCount + b.views) - (a.rating*a.ratingCount + a.views)).slice(0,3);
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Nav */}
      <header className="sticky top-0 z-30 bg-[var(--navy)]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--amber)] flex items-center justify-center text-[var(--navy)]"><GraduationCap size={20} /></div>
            <span className="font-display font-extrabold text-lg text-white tracking-tight">EduNova</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-white/75">
            <button onClick={onExplore} className="hover:text-white transition-colors">Explore notes</button>
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how" className="hover:text-white transition-colors">How it works</a>
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={onSignIn} className="btn btn-ghost !text-white/85 hover:!bg-white/10 !min-h-[40px]">Sign in</button>
            <button onClick={onGetStarted} className="btn btn-primary !min-h-[40px]">Get started</button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[var(--navy)] text-white">
        <div className="absolute inset-0 opacity-20" style={{backgroundImage:'radial-gradient(circle at 20% 20%, #ffb547 0%, transparent 35%), radial-gradient(circle at 80% 30%, #7aa2ff 0%, transparent 30%), radial-gradient(circle at 60% 80%, #ffb547 0%, transparent 25%)'}} />
        <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full border border-white/10" />
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full border border-white/10" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 lg:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[var(--amber)] mb-6">
              <Sparkles size={14} /> AI-powered learning platform
            </span>
            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-[1.05] tracking-tight text-white">
              Study smarter.
              <span className="block text-[var(--amber)] mt-1">Share knowledge.</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-white/75 max-w-xl leading-relaxed">
              EduNova brings your lecture notes to life. Upload PDFs, get instant AI summaries, flashcards, quizzes, and a personal tutor — all in one beautiful workspace.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button onClick={onGetStarted} className="btn btn-primary !px-6 !py-3 !text-base">
                Start learning free <ArrowRight size={18} />
              </button>
              <button onClick={onExplore} className="btn !bg-white/10 !text-white !border-white/20 hover:!bg-white/15 !px-6 !py-3 !text-base">
                <Library size={18} /> Explore library
              </button>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-6 text-sm text-white/70">
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-[var(--amber)]" /> Free for students</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-[var(--amber)]" /> AI study tools</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-[var(--amber)]" /> Secure & private</span>
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative">
            <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-3xl p-5 sm:p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs text-white/60 font-medium">Your study workspace</p>
                  <p className="font-display font-bold text-white mt-1">Binary Search Trees</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[var(--amber)] text-[var(--navy)] text-[10px] font-bold uppercase tracking-wide">AI Ready</span>
              </div>
              <div className="bg-white rounded-2xl p-4 text-[var(--text)] space-y-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="pill pill-navy">Summary</span>
                  <span className="pill">Flashcards</span>
                  <span className="pill">Quiz</span>
                  <span className="pill">Tutor</span>
                </div>
                <div className="space-y-2">
                  <div className="h-2.5 bg-[#efe9df] rounded-full w-full" />
                  <div className="h-2.5 bg-[#efe9df] rounded-full w-5/6" />
                  <div className="h-2.5 bg-[#efe9df] rounded-full w-4/6" />
                </div>
                <div className="bg-[var(--amber-soft)] border border-[#f2ddb0] rounded-xl p-3">
                  <p className="text-[10px] font-bold text-[#8a5a00] uppercase tracking-wide mb-1">AI Summary</p>
                  <p className="text-xs text-[#5a4a2a] leading-relaxed">A BST keeps keys ordered: left &lt; root &lt; right. Search and insert average O(log n), worst O(n)...</p>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="bg-[var(--cream)] rounded-lg p-2.5 text-center">
                    <FileText size={16} className="mx-auto text-[var(--navy)]" />
                    <p className="text-[9px] text-[var(--text-muted)] font-medium uppercase mt-1">Your notes</p>
                  </div>
                  <div className="bg-[var(--cream)] rounded-lg p-2.5 text-center">
                    <Sparkles size={16} className="mx-auto text-[var(--navy)]" />
                    <p className="text-[9px] text-[var(--text-muted)] font-medium uppercase mt-1">AI grounded</p>
                  </div>
                  <div className="bg-[var(--cream)] rounded-lg p-2.5 text-center">
                    <BookOpen size={16} className="mx-auto text-[var(--navy)]" />
                    <p className="text-[9px] text-[var(--text-muted)] font-medium uppercase mt-1">Exam prep</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-4 -left-4 bg-white rounded-2xl shadow-lg border border-[var(--border)] p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#eef6f1] flex items-center justify-center text-[#2f9e6f]"><Brain size={20} /></div>
              <div>
                <p className="text-xs font-bold text-[var(--navy)]">AI Tutor ready</p>
                <p className="text-[10px] text-[var(--text-muted)]">Ask anything from your notes</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="bg-white border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { icon: FileText, label: 'Shared notes', value: `${notes.length}` },
            { icon: Brain, label: 'AI study tools', value: '6' },
            { icon: Users, label: 'Built for', value: 'Students' },
            { icon: Zap, label: 'AI grounded in', value: 'Your notes' },
          ].map((s) => (
            <div key={s.label} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--amber-soft)] text-[#a06400] flex items-center justify-center shrink-0"><s.icon size={20} /></div>
              <div>
                <p className="font-display font-bold text-xl text-[var(--navy)] leading-none">{s.value}</p>
                <p className="text-xs text-[var(--text-muted)] mt-1">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="max-w-2xl">
          <span className="section-kicker">Everything you need</span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-[var(--navy)] mt-3 tracking-tight">One platform for your entire study workflow.</h2>
          <p className="mt-4 text-[var(--text-muted)] leading-relaxed">From uploading lecture notes to acing your exams — EduNova gives you the tools to learn effectively.</p>
        </div>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { icon: FileText, title: 'Smart Notes Library', desc: 'Upload, organize, and discover notes by subject, semester, and department. Bookmark favorites and track downloads.' },
            { icon: Sparkles, title: 'AI Study Summaries', desc: 'Turn long notes into clear, structured study guides with key concepts, formulas, and exam-focused takeaways.' },
            { icon: BookOpen, title: 'Flashcards & Quizzes', desc: 'Auto-generate active-recall flashcards and practice quizzes from your actual note content.' },
            { icon: Brain, title: 'Personal AI Tutor', desc: 'Ask questions and get explanations grounded in your uploaded notes, with helpful context and clarity.' },
            { icon: Star, title: 'Progress & Streaks', desc: 'Track study goals, daily streaks, quiz performance, and achievements to stay motivated.' },
            { icon: Shield, title: 'Secure & Reliable', desc: 'Your account and notes are protected with secure authentication. Your API keys stay on the server.' },
          ].map((f) => (
            <div key={f.title} className="card card-hover p-6">
              <div className="w-11 h-11 rounded-xl bg-[var(--amber-soft)] text-[#a06400] flex items-center justify-center mb-4"><f.icon size={22} /></div>
              <h3 className="font-display font-bold text-lg text-[var(--navy)]">{f.title}</h3>
              <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="bg-white border-y border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto">
            <span className="section-kicker justify-center before:hidden"><span className="w-[18px] h-[2px] bg-[var(--amber)] rounded-full inline-block mr-2 align-middle"></span>How it works</span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-[var(--navy)] mt-3 tracking-tight">Get started in minutes.</h2>
          </div>
          <div className="mt-12 grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Upload your notes', desc: 'Add a PDF or paste your lecture content. EduNova extracts and organizes it for you.' },
              { step: '02', title: 'Study with AI', desc: 'Generate summaries, flashcards, quizzes, and ask the AI tutor questions about your material.' },
              { step: '03', title: 'Track your progress', desc: 'Build study streaks, hit daily goals, and see your learning improve over time.' },
            ].map((s) => (
              <div key={s.step} className="relative">
                <div className="text-5xl font-display font-extrabold text-[var(--amber)]/25 mb-3">{s.step}</div>
                <h3 className="font-display font-bold text-xl text-[var(--navy)]">{s.title}</h3>
                <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured notes */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <span className="section-kicker">From the library</span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[var(--navy)] mt-3 tracking-tight">Popular study notes</h2>
            </div>
            <button onClick={onExplore} className="btn btn-outline hidden sm:inline-flex">View all <ArrowRight size={16} /></button>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {featured.map(note => (
              <button key={note.id} onClick={() => onSelectNote(note)} className="card card-hover p-5 text-left group">
                <div className="flex items-center gap-2 mb-3">
                  <span className="pill pill-navy">{note.category.replace('-', ' ')}</span>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono uppercase">{note.fileType}</span>
                </div>
                <h3 className="font-display font-bold text-[var(--navy)] leading-snug group-hover:text-[#1e3563] transition-colors">{note.title}</h3>
                <p className="mt-2 text-sm text-[var(--text-muted)] line-clamp-2">{note.description}</p>
                <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span className="font-medium text-[var(--text)] truncate mr-2">{note.author}</span>
                  <span className="inline-flex items-center gap-1 shrink-0"><Star size={13} className="fill-[var(--amber)] text-[var(--amber)]" />{note.rating > 0 ? note.rating : 'New'}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-[var(--navy)] rounded-3xl px-6 sm:px-10 py-12 sm:py-14 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--amber)]/10 rounded-full -translate-y-1/2 translate-x-1/3" />
          <div className="relative max-w-2xl">
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-white">Ready to transform how you study?</h2>
            <p className="mt-3 text-white/75 leading-relaxed">Join EduNova and turn your notes into a powerful, AI-guided learning experience.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button onClick={onGetStarted} className="btn btn-primary !px-6">Create free account <ArrowRight size={16} /></button>
              <button onClick={onExplore} className="btn !bg-white/10 !text-white !border-white/20 hover:!bg-white/15">Browse notes</button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--border)] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[var(--navy)] flex items-center justify-center text-[var(--amber)]"><GraduationCap size={16} /></div>
            <span className="font-display font-bold text-[var(--navy)]">EduNova</span>
          </div>
          <p className="text-sm text-[var(--text-muted)]">AI-powered learning for every student.</p>
          <p className="text-xs text-[var(--text-muted)]">© 2026 EduNova</p>
        </div>
      </footer>
    </div>
  );
}
