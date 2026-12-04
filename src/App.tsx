import { useState, useEffect, useCallback } from 'react';
import { Note, User } from './types';
import NotesCatalog from './components/NotesCatalog';
import AIPanel from './components/AIPanel';
import PDFViewer from './components/PDFViewer';
import ProfileTab from './components/ProfileTab';
import AuthModal from './components/AuthModal';
import {
  BookOpen,
  User as UserIcon,
  ChevronLeft,
  Star,
  Download,
  Eye,
  Plus,
  Sparkles,
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'catalog' | 'profile'>('catalog');
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [mobileStudyPane, setMobileStudyPane] = useState<'reader' | 'ai'>('reader');

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const [phraseToAskAI, setPhraseToAskAI] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [userRating, setUserRating] = useState<number>(5);
  const [ratingBusy, setRatingBusy] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  const fetchNotesList = useCallback(async () => {
    try {
      const res = await fetch('/api/notes');
      if (!res.ok) return;
      const data = (await res.json()) as Note[];
      setNotes(data);
      setSelectedNote((prev) => {
        if (!prev) return null;
        return data.find((n) => n.id === prev.id) || prev;
      });
    } catch {
      showToast('Could not load notes library.');
    } finally {
      setNotesLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void fetchNotesList();
  }, [fetchNotesList]);

  const handleAuthSuccess = (user: User, token: string) => {
    setCurrentUser(user);
    setAuthToken(token);
    showToast(`Signed in as ${user.username}.`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    setActiveTab('catalog');
    setSelectedNote(null);
    showToast('Signed out.');
  };

  const handleSelectNote = async (note: Note) => {
    setSelectedNote(note);
    setMobileStudyPane('reader');
    setPhraseToAskAI('');

    try {
      const res = await fetch(`/api/notes/${note.id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'view' }),
      });
      if (res.ok) {
        void fetchNotesList();
      }
    } catch {
      // ignore view count failure
    }
  };

  const handleDownloadNoteFile = async (note: Note) => {
    try {
      await fetch(`/api/notes/${note.id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'download' }),
      });
      void fetchNotesList();

      const element = document.createElement('a');
      const file = new Blob([note.content], { type: 'text/plain;charset=utf-8' });
      element.href = URL.createObjectURL(file);
      element.download = `${note.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_notes.txt`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
      URL.revokeObjectURL(element.href);
      showToast('Note downloaded.');
    } catch {
      showToast('Could not download note.');
    }
  };

  const handleRateNote = async () => {
    if (!selectedNote) return;
    if (!currentUser || !authToken) {
      setShowAuthModal(true);
      showToast('Sign in to rate study notes.');
      return;
    }
    setRatingBusy(true);
    try {
      const res = await fetch(`/api/notes/${selectedNote.id}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ rating: userRating }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit rating.');
      }
      showToast('Rating saved.');
      void fetchNotesList();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Rating failed.');
    } finally {
      setRatingBusy(false);
    }
  };

  const handleAskAIPhrase = (phrase: string) => {
    setPhraseToAskAI(phrase);
    setMobileStudyPane('ai');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-50 bg-slate-900 text-white text-xs font-semibold py-3 px-4 rounded-xl shadow-lg flex items-center gap-2"
        >
          <Sparkles size={15} className="text-blue-400 shrink-0" />
          <span className="truncate">{toastMsg}</span>
        </div>
      )}

      {/* Three-Zone Top Navigation Bar (scrolls naturally on mobile to preserve viewport height) */}
      <header className="lg:sticky lg:top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand */}
          <button
            type="button"
            onClick={() => {
              setSelectedNote(null);
              setActiveTab('catalog');
            }}
            className="font-display font-extrabold text-lg tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            EduNotes AI
          </button>

          {/* Zone 2: Desktop Single-line Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => {
                setSelectedNote(null);
                setActiveTab('catalog');
              }}
              className={`min-h-[40px] px-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'catalog' && !selectedNote
                  ? 'text-blue-600 font-semibold border-b-2 border-blue-600'
                  : 'hover:text-slate-900'
              }`}
            >
              Library
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedNote(null);
                setActiveTab('profile');
              }}
              className={`min-h-[40px] px-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'profile' && !selectedNote
                  ? 'text-blue-600 font-semibold border-b-2 border-blue-600'
                  : 'hover:text-slate-900'
              }`}
            >
              Profile
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedNote(null);
                  setActiveTab('profile');
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {currentUser.username}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10">
        {selectedNote ? (
          <div className="flex flex-col gap-5">
            {/* Note Study Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedNote(null)}
                  aria-label="Back to library"
                  className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-700 shrink-0 cursor-pointer"
                >
                  <ChevronLeft size={20} />
                </button>
                <div>
                  <p className="text-xs text-slate-500 mb-1">
                    {selectedNote.author} · {selectedNote.uploadDate} · {selectedNote.fileSize}
                  </p>
                  <h1 className="font-display font-bold text-lg sm:text-2xl text-slate-900 leading-snug">
                    {selectedNote.title}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-3 min-h-[44px] tabular-nums">
                  <Eye size={14} />
                  <span>{selectedNote.views}</span>
                  <span aria-hidden="true">·</span>
                  <Star size={14} className="fill-amber-400 stroke-amber-500" />
                  <span>{selectedNote.rating > 0 ? selectedNote.rating : 'New'}</span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDownloadNoteFile(selectedNote)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download size={15} />
                  <span>Download</span>
                </button>
              </div>
            </div>

            {/* Mobile Study Mode Switcher (Reader vs AI Tools) */}
            <div className="lg:hidden grid grid-cols-2 gap-1 p-1 bg-slate-200/80 rounded-xl">
              <button
                type="button"
                onClick={() => setMobileStudyPane('reader')}
                className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mobileStudyPane === 'reader'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Read Note
              </button>
              <button
                type="button"
                onClick={() => setMobileStudyPane('ai')}
                className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mobileStudyPane === 'ai'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                AI Tutor &amp; Quiz
              </button>
            </div>

            {/* Desktop 2-Column Workspace / Mobile Tabbed Panes */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div
                className={`lg:col-span-7 flex flex-col gap-4 ${
                  mobileStudyPane === 'reader' ? 'block' : 'hidden lg:flex'
                }`}
              >
                <PDFViewer note={selectedNote} onAskAIAboutPhrase={handleAskAIPhrase} />

                {/* Rate Note Strip */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-700">
                    Rate this study note
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setUserRating(star)}
                          aria-label={`Rate ${star} out of 5`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-slate-100 cursor-pointer"
                        >
                          <Star
                            size={18}
                            className={
                              star <= userRating
                                ? 'fill-amber-400 stroke-amber-500'
                                : 'stroke-slate-300'
                            }
                          />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={ratingBusy}
                      onClick={() => void handleRateNote()}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      {ratingBusy ? 'Saving...' : 'Submit'}
                    </button>
                  </div>
                </div>
              </div>

              <div
                className={`lg:col-span-5 ${
                  mobileStudyPane === 'ai' ? 'block' : 'hidden lg:block'
                }`}
              >
                <AIPanel
                  note={selectedNote}
                  externalAskText={phraseToAskAI}
                  onClearExternalPhrase={() => setPhraseToAskAI('')}
                />
              </div>
            </div>
          </div>
        ) : activeTab === 'catalog' ? (
          <div className="flex flex-col gap-6">
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                Student Notes Library
              </h1>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Browse peer lecture notes, extract text from PDFs, and turn any sheet into study guides, flashcards, and practice quizzes.
              </p>
            </div>

            <NotesCatalog
              notes={notes}
              loading={notesLoading}
              onSelectNote={(note) => void handleSelectNote(note)}
              onRefreshNotes={() => void fetchNotesList()}
              currentUser={currentUser}
              authToken={authToken}
              onTriggerLogin={() => setShowAuthModal(true)}
              uploadModalOpen={uploadModalOpen}
              onSetUploadModalOpen={setUploadModalOpen}
              onNotify={showToast}
            />
          </div>
        ) : (
          <ProfileTab
            currentUser={currentUser}
            authToken={authToken}
            notes={notes}
            onSelectNote={(note) => void handleSelectNote(note)}
            onTriggerLogin={() => setShowAuthModal(true)}
            onRefreshNotes={() => void fetchNotesList()}
            onNotify={showToast}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Fixed Mobile Thumb-Zone Bottom Navigation (< 8% of viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-3 h-16 items-center">
          <button
            type="button"
            onClick={() => {
              setSelectedNote(null);
              setActiveTab('catalog');
            }}
            className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
              activeTab === 'catalog' && !selectedNote ? 'text-blue-600' : 'text-slate-500'
            }`}
          >
            <BookOpen size={20} />
            <span>Library</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedNote(null);
              setActiveTab('catalog');
              if (!currentUser) {
                setShowAuthModal(true);
              } else {
                setUploadModalOpen(true);
              }
            }}
            className="h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-blue-600 cursor-pointer"
          >
            <Plus size={22} />
            <span>Share Note</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedNote(null);
              setActiveTab('profile');
            }}
            className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
              activeTab === 'profile' && !selectedNote ? 'text-blue-600' : 'text-slate-500'
            }`}
          >
            <UserIcon size={20} />
            <span>Profile</span>
          </button>
        </div>
      </nav>

      {/* Auth Modal / Bottom Sheet */}
      {showAuthModal && (
        <AuthModal onClose={() => setShowAuthModal(false)} onAuthSuccess={handleAuthSuccess} />
      )}
    </div>
  );
}
