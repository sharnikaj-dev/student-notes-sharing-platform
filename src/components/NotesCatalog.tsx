import { useState, useRef, DragEvent, ChangeEvent, FormEvent } from 'react';
import { Note, CategoryType, FileType, User } from '../types';
import {
  Search,
  UploadCloud,
  Star,
  Download,
  Eye,
  Plus,
  X,
  AlertCircle,
  Loader2,
  FileText,
} from 'lucide-react';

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
}

const CATEGORIES: { slug: CategoryType; name: string }[] = [
  { slug: 'computer-science', name: 'Computer Science' },
  { slug: 'mathematics', name: 'Mathematics' },
  { slug: 'physics', name: 'Physics' },
  { slug: 'chemistry', name: 'Chemistry' },
  { slug: 'biology', name: 'Biology' },
  { slug: 'history', name: 'History' },
  { slug: 'literature', name: 'Literature' },
  { slug: 'business', name: 'Business' },
];

const CATEGORY_LABEL: Record<CategoryType, string> = {
  'computer-science': 'Computer Science',
  mathematics: 'Mathematics',
  physics: 'Physics',
  chemistry: 'Chemistry',
  biology: 'Biology',
  history: 'History',
  literature: 'Literature',
  business: 'Business',
};

export default function NotesCatalog({
  notes,
  loading,
  onSelectNote,
  onRefreshNotes,
  currentUser,
  authToken,
  onTriggerLogin,
  uploadModalOpen,
  onSetUploadModalOpen,
  onNotify,
}: NotesCatalogProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | 'all'>('all');

  // Upload form state
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadCategory, setUploadCategory] = useState<CategoryType>('computer-science');
  const [uploadContent, setUploadContent] = useState('');
  const [uploadFileType, setUploadFileType] = useState<FileType>('pdf');
  const [tagInput, setTagInput] = useState('');
  const [uploadTags, setUploadTags] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [extractingFile, setExtractingFile] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processSelectedFile = async (file: File) => {
    setUploadError('');
    const extension = file.name.split('.').pop()?.toLowerCase() || '';
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '');

    if (['txt', 'md', 'csv'].includes(extension)) {
      setUploadFileType('txt');
      if (!uploadTitle.trim()) setUploadTitle(cleanTitle);
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (typeof evt.target?.result === 'string') {
          setUploadContent(evt.target.result);
        }
      };
      reader.readAsText(file);
      return;
    }

    if (extension === 'pdf') {
      setUploadFileType('pdf');
      if (!uploadTitle.trim()) setUploadTitle(cleanTitle);

      if (file.size > 5 * 1024 * 1024) {
        setUploadError('PDF exceeds 5 MB. Please upload a smaller PDF or paste your notes directly.');
        return;
      }

      if (!authToken) {
        setUploadError('Please sign in first to extract text from PDF files.');
        return;
      }

      setExtractingFile(true);
      try {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = typeof reader.result === 'string' ? reader.result : '';
            const base64 = result.split(',')[1] || '';
            resolve(base64);
          };
          reader.onerror = () => reject(new Error('Could not read file from device.'));
          reader.readAsDataURL(file);
        });

        const res = await fetch('/api/notes/extract-file', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            base64Data,
            mimeType: 'application/pdf',
            fileName: file.name,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not extract text from PDF.');
        }
        setUploadContent(data.content);
        onNotify('PDF text extracted cleanly.');
      } catch (err: unknown) {
        setUploadError(
          err instanceof Error
            ? `${err.message} You can also paste your lecture text below.`
            : 'PDF extraction failed. Please paste your note text below.'
        );
      } finally {
        setExtractingFile(false);
      }
      return;
    }

    if (['doc', 'docx', 'ppt', 'pptx'].includes(extension)) {
      setUploadFileType(extension.startsWith('ppt') ? 'ppt' : 'doc');
      if (!uploadTitle.trim()) setUploadTitle(cleanTitle);
      setUploadError(
        `Selected ${file.name}. Automatic text extraction supports .pdf and .txt — please paste the key text below so AI study tools can read it.`
      );
      return;
    }

    setUploadError('Unsupported file format. Choose a .pdf or .txt file, or paste your notes below.');
  };

  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      void processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      void processSelectedFile(e.target.files[0]);
    }
  };

  const handleAddTag = () => {
    const trimmed = tagInput.trim().toLowerCase().replace(/^#/, '');
    if (trimmed && !uploadTags.includes(trimmed) && uploadTags.length < 5) {
      setUploadTags([...uploadTags, trimmed]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setUploadTags(uploadTags.filter((item) => item !== tagToRemove));
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setUploadError('');

    if (!currentUser || !authToken) {
      setUploadError('Please sign in first to publish study notes.');
      return;
    }
    if (uploadTitle.trim().length < 3) {
      setUploadError('Please enter a title (at least 3 characters).');
      return;
    }
    if (uploadContent.trim().length < 20) {
      setUploadError('Please add at least 20 characters of study content.');
      return;
    }

    setUploading(true);
    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: uploadTitle.trim(),
          description: uploadDesc.trim(),
          category: uploadCategory,
          fileType: uploadFileType,
          content: uploadContent.trim(),
          tags: uploadTags.length > 0 ? uploadTags : [uploadCategory],
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not publish note.');
      }

      setUploadTitle('');
      setUploadDesc('');
      setUploadContent('');
      setUploadTags([]);
      onSetUploadModalOpen(false);
      onRefreshNotes();
      onNotify('Study note published to library.');
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setUploading(false);
    }
  };

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredNotes = notes.filter((note) => {
    const matchesCategory = selectedCategory === 'all' || note.category === selectedCategory;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return (
      note.title.toLowerCase().includes(normalizedQuery) ||
      note.description.toLowerCase().includes(normalizedQuery) ||
      note.author.toLowerCase().includes(normalizedQuery) ||
      note.tags.some((t) => t.toLowerCase().includes(normalizedQuery))
    );
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Search & Primary Action Bar */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            id="catalog-search-input"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search notes, topics, tags, or authors..."
            className="w-full min-h-[44px] pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <button
          id="open-upload-modal-btn"
          type="button"
          onClick={() => {
            if (!currentUser) {
              onTriggerLogin();
            } else {
              onSetUploadModalOpen(true);
            }
          }}
          className="hidden sm:inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus size={18} />
          <span>Share Study Note</span>
        </button>
      </div>

      {/* Category Filter Strip (Scrollable on Mobile) */}
      <div
        role="tablist"
        aria-label="Filter notes by subject"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'all'}
          onClick={() => setSelectedCategory('all')}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
          }`}
        >
          All Subjects
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat.slug}
            onClick={() => setSelectedCategory(cat.slug)}
            className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === cat.slug
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Results Summary Line */}
      <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-200 pb-3">
        <span className="tabular-nums font-medium">
          Showing {filteredNotes.length} {filteredNotes.length === 1 ? 'study note' : 'study notes'}
          {selectedCategory !== 'all' ? ` in ${CATEGORY_LABEL[selectedCategory]}` : ''}
        </span>
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="text-blue-600 font-semibold hover:underline cursor-pointer"
          >
            Clear search
          </button>
        )}
      </div>

      {/* Notes Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 animate-pulse h-52" />
          ))}
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500">
            <FileText size={22} />
          </div>
          <h3 className="font-display font-bold text-slate-900 text-base">No matching notes found</h3>
          <p className="text-sm text-slate-500 max-w-sm">
            Try a different keyword or subject filter, or upload your own lecture notes to start studying with AI.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className="bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-5 flex flex-col justify-between transition-colors"
            >
              <button
                type="button"
                onClick={() => onSelectNote(note)}
                className="text-left flex flex-col flex-1 cursor-pointer group focus:outline-none"
              >
                {/* Quiet unboxed metadata line */}
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-2.5 flex-wrap">
                  <span className="font-semibold text-blue-700">
                    {CATEGORY_LABEL[note.category]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono uppercase">{note.fileType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{note.uploadDate}</span>
                </div>

                <h3 className="font-display font-bold text-slate-900 text-base leading-snug group-hover:text-blue-700 transition-colors mb-2">
                  {note.title}
                </h3>

                <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed mb-4">
                  {note.description}
                </p>

                {note.tags.length > 0 && (
                  <p className="text-xs text-slate-400 font-mono truncate mt-auto mb-3">
                    {note.tags.slice(0, 3).map((t) => `#${t}`).join('  ')}
                  </p>
                )}
              </button>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 tabular-nums">
                <span className="truncate max-w-[140px] font-medium text-slate-700">
                  {note.author}
                </span>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="inline-flex items-center gap-1" title="Views">
                    <Eye size={13} />
                    {note.views}
                  </span>
                  <span className="inline-flex items-center gap-1" title="Downloads">
                    <Download size={13} />
                    {note.downloads}
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-600 font-semibold" title="Rating">
                    <Star size={13} className="fill-amber-400 stroke-amber-500" />
                    {note.rating > 0 ? note.rating : 'New'}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Upload Sheet / Modal */}
      {uploadModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs sm:p-4"
        >
          <div className="bg-white w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
            {/* Mobile drag affordance */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1 rounded-full bg-slate-300" />
            </div>

            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h3 id="upload-modal-title" className="font-display font-bold text-lg text-slate-900">
                  Share Study Note
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload a PDF or text file, or paste lecture notes directly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSetUploadModalOpen(false)}
                aria-label="Close upload dialog"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-6 overflow-y-auto flex flex-col gap-4 pb-safe">
              {uploadError && (
                <div
                  role="alert"
                  className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl flex items-start gap-2.5 text-xs"
                >
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* File Drop Zone */}
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => !extractingFile && fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
                  dragActive
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-300 hover:border-blue-400 bg-slate-50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.csv,.doc,.docx,.ppt,.pptx"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                {extractingFile ? (
                  <div className="flex flex-col items-center gap-2 text-blue-700 py-1">
                    <Loader2 size={22} className="animate-spin" />
                    <span className="text-xs font-semibold">Extracting text from PDF with Gemini...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5">
                    <UploadCloud size={22} className="text-blue-600" />
                    <span className="text-sm font-semibold text-slate-800">
                      Tap to choose a PDF or TXT file
                    </span>
                    <span className="text-xs text-slate-500">
                      PDFs up to 5 MB are automatically transcribed for AI study tools
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="note-title-input" className="text-xs font-semibold text-slate-700">
                    Note title
                  </label>
                  <input
                    id="note-title-input"
                    type="text"
                    required
                    maxLength={140}
                    placeholder="e.g. Linear Algebra Eigenvalues"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    className="min-h-[44px] px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="note-category-select" className="text-xs font-semibold text-slate-700">
                    Subject
                  </label>
                  <select
                    id="note-category-select"
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value as CategoryType)}
                    className="min-h-[44px] px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="note-desc-input" className="text-xs font-semibold text-slate-700">
                  Short summary (optional)
                </label>
                <input
                  id="note-desc-input"
                  type="text"
                  maxLength={400}
                  placeholder="Key topics covered in this lecture..."
                  value={uploadDesc}
                  onChange={(e) => setUploadDesc(e.target.value)}
                  className="min-h-[44px] px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="note-content-input" className="text-xs font-semibold text-slate-700">
                  Full study note content
                </label>
                <textarea
                  id="note-content-input"
                  required
                  rows={6}
                  placeholder="Paste or review your lecture definitions, formulas, and explanations here..."
                  value={uploadContent}
                  onChange={(e) => setUploadContent(e.target.value)}
                  className="px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-y"
                />
              </div>

              {/* Tags */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="note-tag-input" className="text-xs font-semibold text-slate-700">
                  Tags (up to 5)
                </label>
                <div className="flex gap-2">
                  <input
                    id="note-tag-input"
                    type="text"
                    placeholder="e.g. midterm"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    className="flex-1 min-h-[44px] px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="min-h-[44px] px-4 py-2 text-xs font-semibold border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                {uploadTags.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1 text-xs font-mono text-slate-600">
                    {uploadTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="inline-flex items-center gap-1 py-1 px-2 rounded-md bg-slate-100 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                      >
                        <span>#{tag}</span>
                        <X size={12} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => onSetUploadModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || extractingFile}
                  className="min-h-[44px] px-6 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-xl cursor-pointer"
                >
                  {uploading ? 'Publishing...' : 'Publish Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
