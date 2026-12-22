import { useState, useRef, DragEvent, ChangeEvent, FormEvent, useMemo } from 'react';
import { Note, CategoryType, FileType, User } from '../types';
import { Search, UploadCloud, Star, Download, Eye, Plus, X, AlertCircle, Loader2, FileText, Bookmark, BookmarkCheck, SlidersHorizontal } from 'lucide-react';

interface NotesCatalogProps {
  notes: Note[];
  loading: boolean;
  onSelectNote: (note: Note) => void;
  onRefreshNotes: () => void;
  currentUser: User | null;
  authToken: string | null;
  onTriggerLogin: () => void;
  uploadModalOpen: boolean;
  onSetUploadModalOpen: (open: boolean) => void;
  onNotify: (msg: string) => void;
  bookmarkedIds: string[];
  onToggleBookmark: (noteId: string) => void;
}

const CATEGORIES: { slug: CategoryType; name: string }[] = [
  { slug: 'computer-science', name: 'Computer Science' }, { slug: 'mathematics', name: 'Mathematics' },
  { slug: 'physics', name: 'Physics' }, { slug: 'chemistry', name: 'Chemistry' },
  { slug: 'biology', name: 'Biology' }, { slug: 'history', name: 'History' },
  { slug: 'literature', name: 'Literature' }, { slug: 'business', name: 'Business' },
];
const CATEGORY_LABEL: Record<CategoryType, string> = { 'computer-science':'Computer Science', mathematics:'Mathematics', physics:'Physics', chemistry:'Chemistry', biology:'Biology', history:'History', literature:'Literature', business:'Business' };

export default function NotesCatalog({ notes, loading, onSelectNote, onRefreshNotes, currentUser, authToken, onTriggerLogin, uploadModalOpen, onSetUploadModalOpen, onNotify, bookmarkedIds, onToggleBookmark }: NotesCatalogProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | 'all'>('all');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest'|'popular'|'top-rated'>('newest');
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadCategory, setUploadCategory] = useState<CategoryType>('computer-science');
  const [uploadContent, setUploadContent] = useState('');
  const [uploadFileType, setUploadFileType] = useState<FileType>('pdf');
  const [uploadSemester, setUploadSemester] = useState('');
  const [uploadDepartment, setUploadDepartment] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [uploadTags, setUploadTags] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [extractingFile, setExtractingFile] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const semesters = useMemo(() => Array.from(new Set(notes.map(n => n.semester).filter(Boolean))) as string[], [notes]);
  const departments = useMemo(() => Array.from(new Set(notes.map(n => n.department).filter(Boolean))) as string[], [notes]);

  const processSelectedFile = async (file: File) => {
    setUploadError('');
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
    if (['txt','md','csv'].includes(ext)) {
      setUploadFileType('txt'); if (!uploadTitle.trim()) setUploadTitle(cleanTitle);
      const reader = new FileReader(); reader.onload = (e) => { if (typeof e.target?.result === 'string') setUploadContent(e.target.result); }; reader.readAsText(file); return;
    }
    if (ext === 'pdf') {
      setUploadFileType('pdf'); if (!uploadTitle.trim()) setUploadTitle(cleanTitle);
      if (file.size > 5*1024*1024) { setUploadError('PDF exceeds 5 MB. Please upload a smaller PDF or paste your notes.'); return; }
      if (!authToken) { setUploadError('Please sign in to extract text from PDF files.'); return; }
      setExtractingFile(true);
      try {
        const base64Data = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => { const result = typeof r.result === 'string' ? r.result : ''; resolve(result.split(',')[1] || ''); }; r.onerror = () => reject(new Error('Could not read file.')); r.readAsDataURL(file); });
        const res = await fetch('/api/notes/extract-file', { method:'POST', headers:{'Content-Type':'application/json', Authorization:`Bearer ${authToken}`}, body: JSON.stringify({ base64Data, mimeType:'application/pdf', fileName:file.name }) });
        const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Could not extract text.');
        setUploadContent(data.content); onNotify('PDF text extracted successfully.');
      } catch (err:any) { setUploadError((err.message || 'PDF extraction failed.') + ' You can paste the note text below.'); }
      finally { setExtractingFile(false); }
      return;
    }
    if (['doc','docx','ppt','pptx'].includes(ext)) { setUploadFileType(ext.startsWith('ppt') ? 'ppt' : 'doc'); if (!uploadTitle.trim()) setUploadTitle(cleanTitle); setUploadError('Auto-extraction supports PDF/TXT. Please paste the key content below so AI tools can use it.'); return; }
    setUploadError('Unsupported format. Use .pdf or .txt, or paste notes below.');
  };

  const handleDrag = (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); setDragActive(e.type==='dragenter' || e.type==='dragover'); };
  const handleDrop = (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); if (e.dataTransfer.files?.[0]) void processSelectedFile(e.dataTransfer.files[0]); };
  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => { if (e.target.files?.[0]) void processSelectedFile(e.target.files[0]); };
  const handleAddTag = () => { const t = tagInput.trim().toLowerCase().replace(/^#/, ''); if (t && !uploadTags.includes(t) && uploadTags.length < 8) { setUploadTags([...uploadTags,t]); setTagInput(''); } };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault(); setUploadError('');
    if (!currentUser || !authToken) { setUploadError('Please sign in to publish notes.'); return; }
    if (uploadTitle.trim().length < 3) { setUploadError('Please enter a title (at least 3 characters).'); return; }
    if (uploadContent.trim().length < 20) { setUploadError('Please add at least 20 characters of content.'); return; }
    setUploading(true);
    try {
      const res = await fetch('/api/notes', { method:'POST', headers:{'Content-Type':'application/json', Authorization:`Bearer ${authToken}`}, body: JSON.stringify({ title:uploadTitle.trim(), description:uploadDesc.trim(), category:uploadCategory, fileType:uploadFileType, content:uploadContent.trim(), tags: uploadTags.length?uploadTags:[uploadCategory], semester:uploadSemester.trim(), department:uploadDepartment.trim() }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Could not publish note.');
      setUploadTitle(''); setUploadDesc(''); setUploadContent(''); setUploadTags([]); setUploadSemester(''); setUploadDepartment('');
      onSetUploadModalOpen(false); onRefreshNotes(); onNotify('Note published to the library.');
    } catch (err:any) { setUploadError(err.message || 'Unable to save note.'); } finally { setUploading(false); }
  };

  const filteredNotes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    let list = notes.filter(note => {
      if (selectedCategory !== 'all' && note.category !== selectedCategory) return false;
      if (semesterFilter !== 'all' && (note.semester||'') !== semesterFilter) return false;
      if (deptFilter !== 'all' && (note.department||'') !== deptFilter) return false;
      if (showBookmarksOnly && !bookmarkedIds.includes(note.id)) return false;
      if (!q) return true;
      return note.title.toLowerCase().includes(q) || note.description.toLowerCase().includes(q) || note.author.toLowerCase().includes(q) || note.tags.some(t=>t.toLowerCase().includes(q)) || (note.department||'').toLowerCase().includes(q) || (note.semester||'').toLowerCase().includes(q);
    });
    list.sort((a,b) => {
      if (sortBy==='popular') return (b.views + b.downloads*2) - (a.views + a.downloads*2);
      if (sortBy==='top-rated') return (b.rating*Math.max(1,b.ratingCount)) - (a.rating*Math.max(1,a.ratingCount)) || b.ratingCount-a.ratingCount;
      return (b.uploadTimestamp||0) - (a.uploadTimestamp||0);
    });
    return list;
  }, [notes, searchTerm, selectedCategory, semesterFilter, deptFilter, sortBy, showBookmarksOnly, bookmarkedIds]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9a948c] pointer-events-none" />
          <input type="search" value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} placeholder="Search by title, subject, tag, author..." className="input !pl-11 !pr-4" />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={()=>setShowFilters(v=>!v)} className={`btn ${showFilters ? 'btn-navy' : 'btn-outline'}`}><SlidersHorizontal size={16}/> Filters</button>
          <select value={sortBy} onChange={(e)=>setSortBy(e.target.value as any)} className="input !w-auto min-w-[160px]">
            <option value="newest">Newest first</option>
            <option value="popular">Most popular</option>
            <option value="top-rated">Top rated</option>
          </select>
        </div>
      </div>
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        <button onClick={()=>setSelectedCategory('all')} className={`min-h-[38px] px-4 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${selectedCategory==='all'?'bg-[var(--navy)] text-white border-[var(--navy)]':'bg-white text-[var(--text-muted)] border-[var(--border)] hover:border-[#cfc5b5]'}`}>All subjects</button>
        {CATEGORIES.map(cat => (<button key={cat.slug} onClick={()=>setSelectedCategory(cat.slug)} className={`min-h-[38px] px-4 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${selectedCategory===cat.slug?'bg-[var(--navy)] text-white border-[var(--navy)]':'bg-white text-[var(--text-muted)] border-[var(--border)] hover:border-[#cfc5b5]'}`}>{cat.name}</button>))}
      </div>
      {showFilters && (
        <div className="card p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 fade-in">
          <div><label className="label">Semester</label><select value={semesterFilter} onChange={e=>setSemesterFilter(e.target.value)} className="input"><option value="all">All semesters</option>{semesters.map(s=><option key={s} value={s}>{s}</option>)}</select></div>
          <div><label className="label">Department</label><select value={deptFilter} onChange={e=>setDeptFilter(e.target.value)} className="input"><option value="all">All departments</option>{departments.map(d=><option key={d} value={d}>{d}</option>)}</select></div>
          <div className="flex items-end"><button onClick={()=>{ if(!currentUser){ onTriggerLogin(); return; } setShowBookmarksOnly(v=>!v); }} className={`btn w-full ${showBookmarksOnly?'btn-primary':'btn-outline'}`}>{showBookmarksOnly?<BookmarkCheck size={16}/>:<Bookmark size={16}/>} Bookmarked only</button></div>
          <div className="flex items-end"><button onClick={()=>{ setSemesterFilter('all'); setDeptFilter('all'); setShowBookmarksOnly(false); setSelectedCategory('all'); setSearchTerm(''); }} className="btn btn-ghost w-full">Clear filters</button></div>
        </div>
      )}
      <div className="flex items-center justify-between text-sm text-[var(--text-muted)]">
        <span className="tabular-nums">Showing <span className="font-semibold text-[var(--navy)]">{filteredNotes.length}</span> {filteredNotes.length===1?'note':'notes'}</span>
        {searchTerm && <button onClick={()=>setSearchTerm('')} className="text-[var(--navy)] font-semibold hover:underline underline-offset-2">Clear search</button>}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{[1,2,3,4,5,6].map(i=><div key={i} className="card p-5 h-56"><div className="skeleton h-4 w-24 mb-4"/><div className="skeleton h-5 w-full mb-2"/><div className="skeleton h-5 w-2/3 mb-4"/><div className="skeleton h-4 w-full mb-2"/><div className="skeleton h-4 w-4/5"/></div>)}</div>
      ) : filteredNotes.length === 0 ? (
        <div className="card p-12 text-center flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-[var(--cream)] flex items-center justify-center text-[var(--text-muted)]"><FileText size={26} /></div>
          <h3 className="font-display font-bold text-[var(--navy)] text-lg">No notes found</h3>
          <p className="text-sm text-[var(--text-muted)] max-w-sm">Try adjusting your filters, or be the first to share a note on this topic.</p>
          <button onClick={()=>{ if(!currentUser) onTriggerLogin(); else onSetUploadModalOpen(true); }} className="btn btn-primary mt-2"><Plus size={16}/> Share a note</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredNotes.map((note) => {
            const bookmarked = bookmarkedIds.includes(note.id);
            return (
              <article key={note.id} className="card card-hover p-5 flex flex-col justify-between group">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="pill pill-navy">{CATEGORY_LABEL[note.category]}</span>
                    {note.semester && <span className="pill">{note.semester}</span>}
                  </div>
                  <button onClick={(e)=>{ e.stopPropagation(); onToggleBookmark(note.id); }} className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${bookmarked ? 'bg-[var(--amber-soft)] text-[#b06a00]' : 'bg-[var(--cream)] text-[#a8a29a] hover:text-[var(--navy)]'}`} aria-label={bookmarked?'Remove bookmark':'Bookmark note'}>
                    {bookmarked ? <BookmarkCheck size={17}/> : <Bookmark size={17}/>}
                  </button>
                </div>
                <button onClick={()=>onSelectNote(note)} className="text-left flex-1">
                  <h3 className="font-display font-bold text-[var(--navy)] text-base leading-snug group-hover:text-[var(--navy-light)] transition-colors mb-2">{note.title}</h3>
                  <p className="text-sm text-[var(--text-muted)] line-clamp-3 leading-relaxed mb-3">{note.description}</p>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {note.tags.slice(0,3).map(t=><span key={t} className="text-[10px] font-mono text-[#8a857f] bg-[#f7f3ec] px-1.5 py-0.5 rounded">#{t}</span>)}
                    {note.department && <span className="text-[10px] text-[#8a857f] bg-[#f7f3ec] px-1.5 py-0.5 rounded">{note.department}</span>}
                  </div>
                </button>
                <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--text-muted)] tabular-nums">
                  <div className="min-w-0 mr-3">
                    <p className="font-medium text-[var(--text)] truncate">{note.author}</p>
                    <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{note.uploadDate}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="inline-flex items-center gap-1"><Eye size={13}/>{note.views}</span>
                    <span className="inline-flex items-center gap-1"><Download size={13}/>{note.downloads}</span>
                    <span className="inline-flex items-center gap-1 text-[#a06400] font-semibold"><Star size={13} className="fill-[var(--amber)] text-[var(--amber)]"/>{note.rating>0?note.rating:'New'}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {uploadModalOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="upload-modal-title" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#16284c]/45 backdrop-blur-sm sm:p-4">
          <div className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-[var(--border)] shadow-2xl max-h-[94vh] flex flex-col overflow-hidden">
            <div className="sm:hidden pt-3 pb-1 flex justify-center"><div className="w-10 h-1 rounded-full bg-[#ddd5c8]"/></div>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <div>
                <h3 id="upload-modal-title" className="font-display font-bold text-xl text-[var(--navy)]">Share a study note</h3>
                <p className="text-sm text-[var(--text-muted)] mt-0.5">Upload a PDF/TXT or paste your notes. Add details to help others find it.</p>
              </div>
              <button onClick={()=>onSetUploadModalOpen(false)} aria-label="Close" className="w-10 h-10 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--navy)] hover:bg-[var(--cream)] rounded-lg"><X size={20}/></button>
            </div>
            <form onSubmit={handleUploadSubmit} className="p-6 overflow-y-auto flex flex-col gap-4 pb-safe">
              {uploadError && <div role="alert" className="bg-[#fdecec] border border-[#f2d6d6] text-[#b83a3a] p-3 rounded-xl flex items-start gap-2.5 text-sm"><AlertCircle size={16} className="shrink-0 mt-0.5"/><span>{uploadError}</span></div>}
              <div onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop} onClick={()=>!extractingFile && fileInputRef.current?.click()} className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${dragActive ? 'border-[var(--amber)] bg-[var(--amber-soft)]' : 'border-[#d8d0c2] hover:border-[var(--navy)] bg-[#fbf9f6]'}`}>
                <input ref={fileInputRef} type="file" accept=".pdf,.txt,.md,.csv,.doc,.docx,.ppt,.pptx" onChange={handleFileSelect} className="hidden" />
                {extractingFile ? (
                  <div className="flex flex-col items-center gap-2 text-[var(--navy)] py-2"><Loader2 size={24} className="animate-spin text-[var(--amber)]"/><span className="text-sm font-semibold">Extracting text from PDF...</span><span className="text-xs text-[var(--text-muted)]">This may take a moment.</span></div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-xl bg-[var(--amber-soft)] text-[#a06400] flex items-center justify-center"><UploadCloud size={22}/></div>
                    <span className="text-sm font-semibold text-[var(--navy)]">Click to upload or drag and drop</span>
                    <span className="text-xs text-[var(--text-muted)]">PDF (up to 5 MB) or TXT. PDFs are auto-extracted for AI study tools.</span>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label htmlFor="note-title" className="label">Note title *</label><input id="note-title" type="text" required maxLength={140} placeholder="e.g. Data Structures: BST" value={uploadTitle} onChange={e=>setUploadTitle(e.target.value)} className="input"/></div>
                <div><label htmlFor="note-category" className="label">Subject *</label><select id="note-category" value={uploadCategory} onChange={e=>setUploadCategory(e.target.value as CategoryType)} className="input">{CATEGORIES.map(c=><option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label htmlFor="note-sem" className="label">Semester <span className="font-normal text-[var(--text-muted)]">(optional)</span></label><input id="note-sem" type="text" placeholder="e.g. Semester 3" value={uploadSemester} onChange={e=>setUploadSemester(e.target.value)} className="input"/></div>
                <div><label htmlFor="note-dept" className="label">Department <span className="font-normal text-[var(--text-muted)]">(optional)</span></label><input id="note-dept" type="text" placeholder="e.g. CSE" value={uploadDepartment} onChange={e=>setUploadDepartment(e.target.value)} className="input"/></div>
              </div>
              <div><label htmlFor="note-desc" className="label">Short description <span className="font-normal text-[var(--text-muted)]">(optional)</span></label><input id="note-desc" type="text" maxLength={400} placeholder="What does this note cover?" value={uploadDesc} onChange={e=>setUploadDesc(e.target.value)} className="input"/></div>
              <div><label htmlFor="note-content" className="label">Note content *</label><textarea id="note-content" required rows={7} placeholder="Paste or review the note content here..." value={uploadContent} onChange={e=>setUploadContent(e.target.value)} className="input !min-h-[160px] py-3 font-mono text-[13px] leading-relaxed resize-y"/></div>
              <div>
                <label htmlFor="note-tag" className="label">Tags <span className="font-normal text-[var(--text-muted)]">(up to 8)</span></label>
                <div className="flex gap-2"><input id="note-tag" type="text" placeholder="e.g. algorithms" value={tagInput} onChange={e=>setTagInput(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); handleAddTag(); } }} className="input flex-1"/><button type="button" onClick={handleAddTag} className="btn btn-outline">Add</button></div>
                {uploadTags.length>0 && <div className="flex flex-wrap gap-2 mt-2">{uploadTags.map(tag=><button key={tag} type="button" onClick={()=>setUploadTags(uploadTags.filter(t=>t!==tag))} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f7f3ec] border border-[var(--border)] text-xs text-[var(--text)] hover:bg-[#fdecec] hover:text-[#b83a3a]">#{tag} <X size={12}/></button>)}</div>}
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
                <button type="button" onClick={()=>onSetUploadModalOpen(false)} className="btn btn-ghost">Cancel</button>
                <button type="submit" disabled={uploading || extractingFile} className="btn btn-primary">{uploading ? 'Publishing...' : 'Publish note'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
