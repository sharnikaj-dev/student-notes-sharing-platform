import { useState, useMemo } from 'react';
import { Note, User } from '../types';
import { User as UserIcon, Calendar, Mail, FileText, Download, Eye, Star, Trash2, Bookmark, BookmarkCheck } from 'lucide-react';

interface ProfileTabProps {
  currentUser: User | null;
  authToken: string | null;
  notes: Note[];
  onSelectNote: (note: Note) => void;
  onTriggerLogin: () => void;
  onRefreshNotes: () => void;
  onNotify: (msg: string) => void;
  onLogout: () => void;
  bookmarkedIds: string[];
  onToggleBookmark: (noteId: string) => void;
}

export default function ProfileTab({ currentUser, authToken, notes, onSelectNote, onTriggerLogin, onRefreshNotes, onNotify, onLogout, bookmarkedIds, onToggleBookmark }: ProfileTabProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'uploads' | 'bookmarks'>('uploads');

  const authoredNotes = useMemo(() => currentUser ? notes.filter((n) => n.authorId === currentUser.id) : [], [notes, currentUser]);
  const bookmarkedNotes = useMemo(() => notes.filter(n => bookmarkedIds.includes(n.id)), [notes, bookmarkedIds]);
  const totalUploads = authoredNotes.length;
  const totalDownloads = authoredNotes.reduce((acc, n) => acc + n.downloads, 0);
  const totalViews = authoredNotes.reduce((acc, n) => acc + n.views, 0);
  const ratedNotes = authoredNotes.filter((n) => n.rating > 0);
  const avgRating = ratedNotes.length > 0 ? (ratedNotes.reduce((acc, n) => acc + n.rating, 0) / ratedNotes.length).toFixed(1) : '—';

  if (!currentUser) {
    return (
      <div className="card p-10 sm:p-14 text-center max-w-md mx-auto flex flex-col items-center gap-4 my-6">
        <div className="w-16 h-16 bg-[var(--cream)] border border-[var(--border)] rounded-2xl flex items-center justify-center text-[var(--navy)]"><UserIcon size={28} /></div>
        <h3 className="font-display font-bold text-[var(--navy)] text-xl">Your profile</h3>
        <p className="text-[var(--text-muted)] text-sm leading-relaxed">Sign in to publish notes, track your learning progress, and manage your bookmarks.</p>
        <button type="button" onClick={onTriggerLogin} className="btn btn-primary">Sign in or register</button>
      </div>
    );
  }

  const handleDelete = async (noteId: string) => {
    if (!authToken) return;
    setDeletingId(noteId);
    try {
      const res = await fetch(`/api/notes/${noteId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${authToken}` } });
      if (!res.ok) { const data = await res.json(); throw new Error(data.error || 'Could not delete note.'); }
      setConfirmDeleteId(null);
      onRefreshNotes();
      onNotify('Note removed from library.');
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete note.');
    } finally { setDeletingId(null); }
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl fade-in">
      {/* Profile header */}
      <div className="card p-6 sm:p-7 flex flex-col md:flex-row gap-5 items-start justify-between">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 bg-[var(--navy)] rounded-2xl flex items-center justify-center text-[var(--amber)] text-2xl font-display font-bold shrink-0">
            {currentUser.username[0]?.toUpperCase()}
          </div>
          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display font-bold text-[var(--navy)] text-2xl">{currentUser.username}</h2>
              <span className="pill pill-amber capitalize">{currentUser.role}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)] pt-1">
              <span className="inline-flex items-center gap-1.5"><Mail size={14} className="text-[#9a948c]" />{currentUser.email}</span>
              <span className="inline-flex items-center gap-1.5"><Calendar size={14} className="text-[#9a948c]" />Member since {currentUser.joinedDate}</span>
            </div>
            {currentUser.bio && <p className="text-sm text-[var(--text-muted)] mt-2 leading-relaxed max-w-2xl">{currentUser.bio}</p>}
          </div>
        </div>
        <button type="button" onClick={onLogout} className="btn btn-danger shrink-0">Sign out</button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Notes shared', value: totalUploads, icon: FileText, color: 'bg-[#eef2fa] text-[var(--navy)]' },
          { label: 'Total views', value: totalViews, icon: Eye, color: 'bg-[#eef7f2] text-[#2f7a57]' },
          { label: 'Downloads', value: totalDownloads, icon: Download, color: 'bg-[var(--amber-soft)] text-[#a06400]' },
          { label: 'Avg. rating', value: avgRating, icon: Star, color: 'bg-[#fdf3e7] text-[#c47a1a]' },
        ].map(s => { const Icon = s.icon; return (
          <div key={s.label} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">{s.label}</p>
                <p className="mt-2 font-display font-bold text-3xl text-[var(--navy)] tabular-nums">{s.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.color}`}><Icon size={20} /></div>
            </div>
          </div>
        ); })}
      </div>

      {/* Tabs */}
      <div className="card overflow-hidden">
        <div className="px-5 pt-4 border-b border-[var(--border)] flex items-center gap-1">
          <button onClick={() => setActiveSection('uploads')} className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${activeSection === 'uploads' ? 'border-[var(--amber)] text-[var(--navy)]' : 'border-transparent text-[var(--text-muted)] hover:text-[var(--navy)]'}`}>
            My uploads ({authoredNotes.length})
          </button>
          <button onClick={() => setActiveSection('bookmarks')} className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${activeSection === 'bookmarks' ? 'border-[var(--amber)] text-[var(--navy)]' : 'border-transparent text-[var(--text-muted)] hover:text-[var(--navy)]'}`}>
            Bookmarks ({bookmarkedNotes.length})
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {activeSection === 'uploads' ? (
            authoredNotes.length === 0 ? (
              <div className="py-10 text-center flex flex-col items-center gap-2 text-[var(--text-muted)]">
                <div className="w-12 h-12 rounded-xl bg-[var(--cream)] flex items-center justify-center mb-1"><FileText size={22} /></div>
                <p className="font-medium text-[var(--navy)]">No notes published yet</p>
                <p className="text-sm">Upload your first note from the Notes Library to share it with others.</p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {authoredNotes.map((note) => (
                  <div key={note.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <button type="button" onClick={() => onSelectNote(note)} className="text-left flex-1 group min-w-0">
                      <p className="text-xs text-[var(--text-muted)] mb-1">{note.category.replace('-', ' ')} · {note.uploadDate}{note.semester ? ` · ${note.semester}` : ''}</p>
                      <p className="font-display font-bold text-sm text-[var(--navy)] group-hover:text-[var(--navy-light)] transition-colors truncate">{note.title}</p>
                      <div className="flex items-center gap-4 text-xs text-[var(--text-muted)] tabular-nums mt-1.5">
                        <span className="inline-flex items-center gap-1"><Eye size={13} />{note.views}</span>
                        <span className="inline-flex items-center gap-1"><Download size={13} />{note.downloads}</span>
                        <span className="inline-flex items-center gap-1 text-[#a06400] font-semibold"><Star size={13} className="fill-[var(--amber)] text-[var(--amber)]" />{note.rating > 0 ? note.rating : 'New'}</span>
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      {confirmDeleteId === note.id ? (
                        <>
                          <button type="button" disabled={deletingId === note.id} onClick={() => handleDelete(note.id)} className="btn btn-danger !min-h-[40px]">{deletingId === note.id ? 'Deleting...' : 'Confirm delete'}</button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)} className="btn btn-ghost !min-h-[40px]">Cancel</button>
                        </>
                      ) : (
                        <button type="button" onClick={() => setConfirmDeleteId(note.id)} className="btn btn-ghost !min-h-[40px] text-[#b83a3a] hover:bg-[#fdecec]"><Trash2 size={15} /> Delete</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            bookmarkedNotes.length === 0 ? (
              <div className="py-10 text-center flex flex-col items-center gap-2 text-[var(--text-muted)]">
                <div className="w-12 h-12 rounded-xl bg-[var(--cream)] flex items-center justify-center mb-1"><Bookmark size={22} /></div>
                <p className="font-medium text-[var(--navy)]">No bookmarks yet</p>
                <p className="text-sm">Bookmark notes from the library to save them here for quick access.</p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {bookmarkedNotes.map((note) => (
                  <div key={note.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <button type="button" onClick={() => onSelectNote(note)} className="text-left flex-1 group min-w-0">
                      <p className="text-xs text-[var(--text-muted)] mb-1">{note.category.replace('-', ' ')} · {note.author}</p>
                      <p className="font-display font-bold text-sm text-[var(--navy)] group-hover:text-[var(--navy-light)] transition-colors truncate">{note.title}</p>
                      <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-1">{note.description}</p>
                    </button>
                    <button type="button" onClick={() => onToggleBookmark(note.id)} className="btn btn-outline !min-h-[40px] shrink-0"><BookmarkCheck size={15} className="text-[#b06a00]" /> Saved</button>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
