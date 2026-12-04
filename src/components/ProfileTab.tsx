import { useState } from 'react';
import { Note, User } from '../types';
import { User as UserIcon, Calendar, Mail, FileText, Download, Eye, Star, Trash2 } from 'lucide-react';

interface ProfileTabProps {
  currentUser: User | null;
  authToken: string | null;
  notes: Note[];
  onSelectNote: (note: Note) => void;
  onTriggerLogin: () => void;
  onRefreshNotes: () => void;
  onNotify: (msg: string) => void;
  onLogout: () => void;
}

export default function ProfileTab({
  currentUser,
  authToken,
  notes,
  onSelectNote,
  onTriggerLogin,
  onRefreshNotes,
  onNotify,
  onLogout,
}: ProfileTabProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (!currentUser) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center max-w-md mx-auto flex flex-col items-center gap-4 my-4">
        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-500">
          <UserIcon size={28} />
        </div>
        <h3 className="font-display font-bold text-slate-900 text-lg">Scholar Profile</h3>
        <p className="text-slate-600 text-sm leading-relaxed">
          Sign in or register to publish study notes, track views and downloads, and manage your shared library.
        </p>
        <button
          type="button"
          onClick={onTriggerLogin}
          className="min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-6 rounded-xl text-sm transition-colors cursor-pointer"
        >
          Sign In or Register
        </button>
      </div>
    );
  }

  const authoredNotes = notes.filter((n) => n.authorId === currentUser.id);
  const totalUploads = authoredNotes.length;
  const totalDownloads = authoredNotes.reduce((acc, n) => acc + n.downloads, 0);
  const totalViews = authoredNotes.reduce((acc, n) => acc + n.views, 0);
  const ratedNotes = authoredNotes.filter((n) => n.rating > 0);
  const avgRating =
    ratedNotes.length > 0
      ? (ratedNotes.reduce((acc, n) => acc + n.rating, 0) / ratedNotes.length).toFixed(1)
      : '—';

  const handleDelete = async (noteId: string) => {
    if (!authToken) return;
    setDeletingId(noteId);
    try {
      const res = await fetch(`/api/notes/${noteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Could not delete note.');
      }
      setConfirmDeleteId(null);
      onRefreshNotes();
      onNotify('Note removed from library.');
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete note.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      {/* Identity Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row gap-5 items-start justify-between">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white text-2xl font-display font-bold shrink-0">
            {currentUser.username[0]?.toUpperCase()}
          </div>
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display font-bold text-slate-900 text-xl">{currentUser.username}</h2>
            <p className="text-xs text-slate-500 font-medium capitalize">
              {currentUser.role} · Joined {currentUser.joinedDate}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Mail size={14} className="text-slate-400" />
                {currentUser.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} className="text-slate-400" />
                Member since {currentUser.joinedDate}
              </span>
            </div>
            {currentUser.bio && (
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">{currentUser.bio}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="min-h-[44px] px-4 py-2 text-xs font-semibold text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-xl transition-colors shrink-0 cursor-pointer"
        >
          Sign Out
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 font-medium">Shared Notes</p>
          <p className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
            {totalUploads}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 font-medium">Total Reads</p>
          <p className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
            {totalViews}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 font-medium">Downloads</p>
          <p className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
            {totalDownloads}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 font-medium">Average Rating</p>
          <p className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
            {avgRating}
          </p>
        </div>
      </div>

      {/* Authored Notes */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h3 className="font-display font-bold text-slate-900 text-base mb-4">Your Published Notes</h3>
        {authoredNotes.length === 0 ? (
          <div className="py-8 text-center flex flex-col items-center gap-2 text-slate-500">
            <FileText size={24} className="text-slate-400" />
            <p className="text-sm">You have not published any notes yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {authoredNotes.map((note) => (
              <div
                key={note.id}
                className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onSelectNote(note)}
                  className="text-left flex-1 cursor-pointer group"
                >
                  <p className="text-xs text-slate-500 mb-1">
                    {note.category} · {note.uploadDate}
                  </p>
                  <p className="font-display font-bold text-sm text-slate-900 group-hover:text-blue-700 transition-colors">
                    {note.title}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-slate-500 tabular-nums mt-1.5">
                    <span className="inline-flex items-center gap-1">
                      <Eye size={13} />
                      {note.views}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Download size={13} />
                      {note.downloads}
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                      <Star size={13} className="fill-amber-400 stroke-amber-500" />
                      {note.rating > 0 ? note.rating : 'New'}
                    </span>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {confirmDeleteId === note.id ? (
                    <>
                      <button
                        type="button"
                        disabled={deletingId === note.id}
                        onClick={() => handleDelete(note.id)}
                        className="min-h-[44px] px-3 py-2 text-xs font-semibold bg-rose-600 text-white rounded-xl hover:bg-rose-700 cursor-pointer"
                      >
                        {deletingId === note.id ? 'Deleting...' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[44px] px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(note.id)}
                      aria-label={`Delete ${note.title}`}
                      className="min-h-[44px] min-w-[44px] px-3 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                    >
                      <Trash2 size={15} />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
