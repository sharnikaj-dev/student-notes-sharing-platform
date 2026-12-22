import { useState, useEffect, useCallback } from 'react';
import { Note, User, DashboardData, UserStats } from './types';
import NotesCatalog from './components/NotesCatalog';
import AIPanel from './components/AIPanel';
import PDFViewer from './components/PDFViewer';
import ProfileTab from './components/ProfileTab';
import AuthModal from './components/AuthModal';
import Dashboard from './components/Dashboard';
import LandingPage from './components/LandingPage';
import {
  LayoutDashboard, Library, User as UserIcon, LogOut, Plus, Sparkles,
  ChevronLeft, Star, Download, Eye, Bookmark, BookmarkCheck, Menu, X, GraduationCap, Shield
} from 'lucide-react';

type Page = 'landing' | 'dashboard' | 'library' | 'profile' | 'admin';

export default function App() {
  const [page, setPage] = useState<Page>('landing');
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [mobileStudyPane, setMobileStudyPane] = useState<'reader' | 'ai'>('reader');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(() => localStorage.getItem('edunova_token'));
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [phraseToAskAI, setPhraseToAskAI] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [userRating, setUserRating] = useState<number>(5);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashLoading, setDashLoading] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [adminOverview, setAdminOverview] = useState<any>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3200);
  }, []);

  const fetchNotesList = useCallback(async () => {
    try {
      const res = await fetch('/api/notes', { headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined });
      if (!res.ok) return;
      const data = (await res.json()) as Note[];
      setNotes(data);
      setSelectedNote((prev) => (prev ? data.find((n) => n.id === prev.id) || prev : null));
    } catch {
      showToast('Could not load notes library.');
    } finally {
      setNotesLoading(false);
    }
  }, [showToast, authToken]);

  const fetchDashboard = useCallback(async (token: string) => {
    setDashLoading(true);
    try {
      const res = await fetch('/api/me/dashboard', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = (await res.json()) as DashboardData;
        setDashboard(data);
        setBookmarkedIds(data.stats.bookmarks || []);
      }
    } finally { setDashLoading(false); }
  }, []);

  const fetchAdmin = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/admin/overview', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setAdminOverview(await res.json());
    } catch { /* ignore */ }
  }, []);

  // bootstrap session
  useEffect(() => { void fetchNotesList(); }, [fetchNotesList]);
  useEffect(() => {
    const token = localStorage.getItem('edunova_token');
    if (!token) return;
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) { localStorage.removeItem('edunova_token'); setAuthToken(null); return; }
        const data = await res.json();
        setCurrentUser(data.user); setAuthToken(token); setPage('dashboard');
        void fetchDashboard(token);
      } catch { /* ignore */ }
    })();
  }, [fetchDashboard]);

  const handleAuthSuccess = (user: User, token: string) => {
    setCurrentUser(user); setAuthToken(token);
    localStorage.setItem('edunova_token', token);
    setShowAuthModal(false);
    setPage('dashboard');
    showToast(`Welcome to EduNova, ${user.username.split(' ')[0]}!`);
    void fetchDashboard(token);
  };

  const handleLogout = () => {
    setCurrentUser(null); setAuthToken(null); setDashboard(null); setBookmarkedIds([]);
    localStorage.removeItem('edunova_token');
    setPage('landing'); setSelectedNote(null);
    showToast('Signed out safely.');
  };

  const openAuth = (mode: 'login' | 'register') => { setAuthMode(mode); setShowAuthModal(true); };

  const handleSelectNote = async (note: Note) => {
    setSelectedNote(note); setUserRating(note.myRating || 5); setMobileStudyPane('reader'); setPhraseToAskAI('');
    try {
      await fetch(`/api/notes/${note.id}/action`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) }, body: JSON.stringify({ type: 'view' }) });
      void fetchNotesList();
      if (authToken) void fetchDashboard(authToken);
    } catch { /* ignore */ }
  };

  const handleDownloadNoteFile = async (note: Note) => {
    try {
      await fetch(`/api/notes/${note.id}/action`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) }, body: JSON.stringify({ type: 'download' }) });
      void fetchNotesList(); if (authToken) void fetchDashboard(authToken);
      const element = document.createElement('a');
      const file = new Blob([note.content], { type: 'text/plain;charset=utf-8' });
      element.href = URL.createObjectURL(file);
      element.download = `${note.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_notes.txt`;
      document.body.appendChild(element); element.click(); document.body.removeChild(element);
      URL.revokeObjectURL(element.href);
      showToast('Note downloaded.');
    } catch { showToast('Could not download note.'); }
  };

  const handleRateNote = async () => {
    if (!selectedNote) return;
    if (!currentUser || !authToken) { openAuth('login'); showToast('Sign in to rate notes.'); return; }
    setRatingBusy(true);
    try {
      const res = await fetch(`/api/notes/${selectedNote.id}/rate`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify({ rating: userRating }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit rating.');
      showToast('Rating saved. Thank you!');
      void fetchNotesList();
    } catch (err: any) { showToast(err.message || 'Rating failed.'); }
    finally { setRatingBusy(false); }
  };

  const handleToggleBookmark = async (noteId: string) => {
    if (!currentUser || !authToken) { openAuth('login'); showToast('Sign in to bookmark notes.'); return; }
    try {
      const res = await fetch(`/api/notes/${noteId}/bookmark`, { method: 'POST', headers: { Authorization: `Bearer ${authToken}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update bookmark.');
      setBookmarkedIds(data.bookmarks || []);
      showToast(data.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.');
      void fetchDashboard(authToken);
    } catch (err: any) { showToast(err.message || 'Bookmark failed.'); }
  };

  const handleAskAIPhrase = (phrase: string) => { setPhraseToAskAI(phrase); setMobileStudyPane('ai'); };

  const navigate = (p: Page) => { setPage(p); setSelectedNote(null); setMobileNavOpen(false); if (p === 'admin' && authToken) void fetchAdmin(authToken); if (p === 'dashboard' && authToken) void fetchDashboard(authToken); };

  // Landing page (unauthenticated)
  if (!currentUser && page === 'landing') {
    return (
      <>
        <LandingPage
          notes={notes}
          onGetStarted={() => openAuth('register')}
          onSignIn={() => openAuth('login')}
          onExplore={() => { setPage('library'); }}
          onSelectNote={(n) => { setPage('library'); handleSelectNote(n); }}
        />
        {showAuthModal && <AuthModal initialMode={authMode} onClose={() => setShowAuthModal(false)} onAuthSuccess={handleAuthSuccess} />}
        {toastMsg && <Toast msg={toastMsg} />}
      </>
    );
  }

  const isBookmarked = selectedNote ? bookmarkedIds.includes(selectedNote.id) : false;

  const navItems = [
    { id: 'dashboard' as Page, label: 'Dashboard', icon: LayoutDashboard, auth: true },
    { id: 'library' as Page, label: 'Notes Library', icon: Library, auth: false },
    { id: 'profile' as Page, label: 'My Profile', icon: UserIcon, auth: true },
    ...(currentUser?.role === 'admin' ? [{ id: 'admin' as Page, label: 'Admin', icon: Shield, auth: true }] : []),
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex w-[260px] shrink-0 flex-col bg-[var(--navy)] text-white sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-white/10">
          <button onClick={() => navigate(currentUser ? 'dashboard' : 'landing')} className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-[var(--amber)] flex items-center justify-center text-[var(--navy)] shadow-sm">
              <GraduationCap size={22} />
            </div>
            <div className="text-left">
              <div className="font-display font-extrabold text-lg tracking-tight text-white leading-none">EduNova</div>
              <div className="text-[10px] tracking-[0.18em] uppercase text-white/60 mt-1">Learn smarter</div>
            </div>
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          <p className="px-3 pb-2 text-[10px] font-bold tracking-[0.16em] uppercase text-white/40">Workspace</p>
          {navItems.filter(i => !i.auth || currentUser).map((item) => {
            const Icon = item.icon;
            const active = page === item.id && !selectedNote;
            return (
              <button key={item.id} onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${active ? 'bg-white/12 text-white' : 'text-white/70 hover:bg-white/6 hover:text-white'}`}>
                <Icon size={18} className={active ? 'text-[var(--amber)]' : ''} />
                <span>{item.label}</span>
                {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[var(--amber)]" />}
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-4 border-t border-white/10 space-y-3">
          <button onClick={() => { if (!currentUser) { openAuth('login'); } else { navigate('library'); setUploadModalOpen(true); } }}
            className="w-full btn btn-primary justify-center">
            <Plus size={16} /> Share a note
          </button>
          {currentUser ? (
            <div className="flex items-center gap-3 px-2 pt-1">
              <div className="w-9 h-9 rounded-full bg-[var(--amber)] text-[var(--navy)] flex items-center justify-center font-display font-bold text-sm shrink-0">
                {currentUser.username[0]?.toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white truncate">{currentUser.username}</p>
                <p className="text-[11px] text-white/55 capitalize">{currentUser.role}</p>
              </div>
              <button onClick={handleLogout} className="p-2 text-white/50 hover:text-white hover:bg-white/10 rounded-lg transition-colors" title="Sign out">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button onClick={() => openAuth('login')} className="w-full btn btn-outline !border-white/25 !text-white hover:!bg-white/10">Sign in</button>
          )}
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile top bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-[var(--navy)] text-white px-4 h-14 flex items-center justify-between gap-3">
          <button onClick={() => navigate(currentUser ? 'dashboard' : 'landing')} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[var(--amber)] flex items-center justify-center text-[var(--navy)]"><GraduationCap size={18} /></div>
            <span className="font-display font-extrabold text-base tracking-tight">EduNova</span>
          </button>
          <div className="flex items-center gap-2">
            {currentUser ? (
              <button onClick={() => setMobileNavOpen(v => !v)} className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center">
                {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            ) : (
              <button onClick={() => openAuth('login')} className="btn btn-primary !min-h-[36px] !py-1.5 !px-3 !text-xs">Sign in</button>
            )}
          </div>
        </header>

        {/* Mobile menu */}
        {mobileNavOpen && currentUser && (
          <div className="lg:hidden bg-[var(--navy)] text-white px-4 pb-4 border-t border-white/10 space-y-1">
            {navItems.filter(i => !i.auth || currentUser).map(item => {
              const Icon = item.icon; const active = page === item.id && !selectedNote;
              return <button key={item.id} onClick={() => navigate(item.id)} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium ${active ? 'bg-white/10 text-white' : 'text-white/75'}`}><Icon size={18} className={active?'text-[var(--amber)]':''} />{item.label}</button>;
            })}
            <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-white/75"><LogOut size={18} />Sign out</button>
          </div>
        )}

        {/* Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-[1600px] w-full mx-auto">
          {selectedNote ? (
            <div className="flex flex-col gap-5 fade-in">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[var(--border)]">
                <div className="flex items-start gap-3 min-w-0">
                  <button onClick={() => setSelectedNote(null)} className="mt-0.5 w-10 h-10 rounded-xl border border-[var(--border-strong)] bg-white hover:bg-[#f6f2ea] flex items-center justify-center text-[var(--navy)] shrink-0 transition-colors" aria-label="Back to library">
                    <ChevronLeft size={20} />
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="pill pill-navy">{selectedNote.category.replace('-', ' ')}</span>
                      {selectedNote.semester && <span className="pill">{selectedNote.semester}</span>}
                      {selectedNote.department && <span className="pill">{selectedNote.department}</span>}
                    </div>
                    <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--navy)] leading-snug">{selectedNote.title}</h1>
                    <p className="text-sm text-[var(--text-muted)] mt-1.5">
                      By <span className="font-medium text-[var(--text)]">{selectedNote.author}</span> · {selectedNote.uploadDate} · {selectedNote.fileSize}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap sm:shrink-0">
                  <div className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] bg-white border border-[var(--border)] rounded-xl px-3 min-h-[42px] tabular-nums">
                    <span className="inline-flex items-center gap-1"><Eye size={14} />{selectedNote.views}</span>
                    <span className="w-px h-4 bg-[var(--border)]" />
                    <span className="inline-flex items-center gap-1"><Star size={14} className="fill-[var(--amber)] text-[var(--amber)]" />{selectedNote.rating > 0 ? selectedNote.rating : 'New'}</span>
                  </div>
                  <button onClick={() => handleToggleBookmark(selectedNote.id)} className={`btn ${isBookmarked ? 'btn-primary' : 'btn-outline'} !min-h-[42px]`}>
                    {isBookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                    <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Save'}</span>
                  </button>
                  <button onClick={() => void handleDownloadNoteFile(selectedNote)} className="btn btn-navy !min-h-[42px]">
                    <Download size={16} /> <span className="hidden sm:inline">Download</span>
                  </button>
                </div>
              </div>

              {/* Mobile pane switch */}
              <div className="lg:hidden grid grid-cols-2 gap-1 p-1 bg-[#eae4d9] rounded-xl">
                <button onClick={() => setMobileStudyPane('reader')} className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${mobileStudyPane === 'reader' ? 'bg-white text-[var(--navy)] shadow-sm' : 'text-[var(--text-muted)]'}`}>Read note</button>
                <button onClick={() => setMobileStudyPane('ai')} className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${mobileStudyPane === 'ai' ? 'bg-white text-[var(--navy)] shadow-sm' : 'text-[var(--text-muted)]'}`}>AI study tools</button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className={`lg:col-span-7 flex flex-col gap-4 ${mobileStudyPane === 'reader' ? 'block' : 'hidden lg:flex'}`}>
                  <PDFViewer note={selectedNote} onAskAIAboutPhrase={handleAskAIPhrase} />
                  <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--navy)]">Rate this note</p>
                      <p className="text-xs text-[var(--text-muted)]">Help other students find quality material.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-0.5">
                        {[1,2,3,4,5].map((star) => (
                          <button key={star} onClick={() => setUserRating(star)} aria-label={`Rate ${star} out of 5`} className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[var(--cream)] transition-colors">
                            <Star size={18} className={star <= userRating ? 'fill-[var(--amber)] text-[var(--amber)]' : 'text-[#d6cdc0]'} />
                          </button>
                        ))}
                      </div>
                      <button disabled={ratingBusy} onClick={() => void handleRateNote()} className="btn btn-outline !min-h-[38px] !py-1.5">{ratingBusy ? 'Saving...' : 'Submit'}</button>
                    </div>
                  </div>
                </div>
                <div className={`lg:col-span-5 ${mobileStudyPane === 'ai' ? 'block' : 'hidden lg:block'}`}>
                  <AIPanel note={selectedNote} authToken={authToken} externalAskText={phraseToAskAI} onClearExternalPhrase={() => setPhraseToAskAI('')} onNotify={(msg) => { showToast(msg); if (authToken) void fetchDashboard(authToken); }} />
                </div>
              </div>
            </div>
          ) : page === 'dashboard' && currentUser ? (
            <Dashboard
              dashboard={dashboard}
              loading={dashLoading}
              notes={notes}
              onSelectNote={(n) => void handleSelectNote(n)}
              onNavigateLibrary={() => navigate('library')}
              onRefresh={() => { if (authToken) void fetchDashboard(authToken); }}
              authToken={authToken}
              onNotify={showToast}
            />
          ) : page === 'library' ? (
            <div className="flex flex-col gap-6 fade-in">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <span className="section-kicker">Knowledge hub</span>
                  <h1 className="font-display font-bold text-2xl sm:text-3xl text-[var(--navy)] mt-2 tracking-tight">Notes Library</h1>
                  <p className="text-sm text-[var(--text-muted)] mt-1.5 max-w-2xl">Browse peer-shared lecture notes, filter by subject, and turn any note into an AI-powered study session.</p>
                </div>
                <button onClick={() => { if (!currentUser) openAuth('login'); else setUploadModalOpen(true); }} className="btn btn-primary self-start">
                  <Plus size={16} /> Share a note
                </button>
              </div>
              <NotesCatalog
                notes={notes}
                loading={notesLoading}
                onSelectNote={(note) => void handleSelectNote(note)}
                onRefreshNotes={() => void fetchNotesList()}
                currentUser={currentUser}
                authToken={authToken}
                onTriggerLogin={() => openAuth('login')}
                uploadModalOpen={uploadModalOpen}
                onSetUploadModalOpen={setUploadModalOpen}
                onNotify={showToast}
                bookmarkedIds={bookmarkedIds}
                onToggleBookmark={(id) => void handleToggleBookmark(id)}
              />
            </div>
          ) : page === 'profile' && currentUser ? (
            <ProfileTab
              currentUser={currentUser}
              authToken={authToken}
              notes={notes}
              onSelectNote={(note) => void handleSelectNote(note)}
              onTriggerLogin={() => openAuth('login')}
              onRefreshNotes={() => { void fetchNotesList(); if (authToken) void fetchDashboard(authToken); }}
              onNotify={showToast}
              onLogout={handleLogout}
              bookmarkedIds={bookmarkedIds}
              onToggleBookmark={(id) => void handleToggleBookmark(id)}
            />
          ) : page === 'admin' && currentUser?.role === 'admin' ? (
            <div className="fade-in space-y-6">
              <div>
                <span className="section-kicker">Administration</span>
                <h1 className="font-display font-bold text-2xl sm:text-3xl text-[var(--navy)] mt-2">Platform overview</h1>
                <p className="text-sm text-[var(--text-muted)] mt-1">Monitor platform activity and top-performing notes.</p>
              </div>
              {adminOverview ? (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[{label:'Total users',value:adminOverview.totalUsers},{label:'Total notes',value:adminOverview.totalNotes},{label:'Total views',value:adminOverview.totalViews},{label:'Total downloads',value:adminOverview.totalDownloads}].map(s=>(
                      <div key={s.label} className="card p-5"><p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">{s.label}</p><p className="mt-2 font-display font-bold text-3xl text-[var(--navy)] tabular-nums">{s.value}</p></div>
                    ))}
                  </div>
                  <div className="card p-6">
                    <h3 className="font-display font-bold text-lg text-[var(--navy)] mb-4">Top notes by views</h3>
                    <div className="divide-y divide-[var(--border)]">
                      {adminOverview.topNotes?.map((n: Note) => (
                        <button key={n.id} onClick={() => handleSelectNote(n)} className="w-full text-left py-3 flex items-center justify-between gap-4 hover:bg-[var(--cream)]/50 -mx-2 px-2 rounded-lg transition-colors">
                          <div className="min-w-0">
                            <p className="font-semibold text-[var(--navy)] truncate">{n.title}</p>
                            <p className="text-xs text-[var(--text-muted)]">{n.author} · {n.category}</p>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-[var(--text-muted)] tabular-nums shrink-0">
                            <span className="inline-flex items-center gap-1"><Eye size={13}/>{n.views}</span>
                            <span className="inline-flex items-center gap-1"><Download size={13}/>{n.downloads}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : <div className="card p-10 text-center text-[var(--text-muted)]">Loading admin overview...</div>}
            </div>
          ) : (
            <div className="card p-10 text-center">
              <p className="text-[var(--text-muted)]">Select a section from the menu.</p>
            </div>
          )}
        </main>

        <footer className="hidden lg:block px-8 py-5 border-t border-[var(--border)] text-xs text-[var(--text-muted)]">
          <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-4">
            <span className="font-display font-bold text-[var(--navy)]">EduNova</span>
            <span>AI-powered learning, built for students.</span>
            <span className="tabular-nums">© 2026</span>
          </div>
        </footer>
      </div>

      {/* Mobile bottom nav */}
      {currentUser && !selectedNote && (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[var(--border)] pb-safe">
          <div className="grid grid-cols-4 h-16">
            {[
              {id:'dashboard' as Page, label:'Home', icon:LayoutDashboard},
              {id:'library' as Page, label:'Library', icon:Library},
              {id:'upload' as const, label:'Upload', icon:Plus},
              {id:'profile' as Page, label:'Profile', icon:UserIcon},
            ].map(item => {
              const Icon = item.icon;
              if (item.id === 'upload') {
                return <button key={item.id} onClick={() => { navigate('library'); setUploadModalOpen(true); }} className="flex flex-col items-center justify-center gap-1 text-[var(--navy)]">
                  <span className="w-10 h-10 rounded-xl bg-[var(--amber)] flex items-center justify-center -mt-4 shadow-md border-4 border-[var(--bg)]"><Icon size={20} /></span>
                  <span className="text-[10px] font-semibold">Upload</span>
                </button>;
              }
              return <button key={item.id} onClick={() => navigate(item.id)} className={`flex flex-col items-center justify-center gap-1 ${page === item.id ? 'text-[var(--navy)]' : 'text-[#8a857f]'}`}>
                <Icon size={20} className={page === item.id ? 'text-[var(--navy)]' : ''} />
                <span className={`text-[10px] font-semibold ${page === item.id ? 'text-[var(--navy)]' : ''}`}>{item.label}</span>
              </button>;
            })}
          </div>
        </nav>
      )}

      {showAuthModal && <AuthModal initialMode={authMode} onClose={() => setShowAuthModal(false)} onAuthSuccess={handleAuthSuccess} />}
      {toastMsg && <Toast msg={toastMsg} />}
    </div>
  );
}

function Toast({ msg }: { msg: string }) {
  return (
    <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[var(--navy)] text-white text-sm font-medium py-3 px-5 rounded-xl shadow-lg flex items-center gap-2.5 max-w-[90vw]">
      <Sparkles size={16} className="text-[var(--amber)] shrink-0" />
      <span className="truncate">{msg}</span>
    </div>
  );
}
