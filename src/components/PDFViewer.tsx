import { useState } from 'react';
import { Note } from '../types';
import {
  ZoomIn,
  ZoomOut,
  Search,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';

interface PDFViewerProps {
  note: Note;
  onAskAIAboutPhrase: (phrase: string) => void;
}

type ViewTheme = 'light' | 'sepia' | 'dark';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default function PDFViewer({ note, onAskAIAboutPhrase }: PDFViewerProps) {
  const [zoom, setZoom] = useState(100);
  const [theme, setTheme] = useState<ViewTheme>('light');
  const [page, setPage] = useState(1);
  const [continuousMode, setContinuousMode] = useState(true);
  const [innerSearch, setInnerSearch] = useState('');
  const [highlightedText, setHighlightedText] = useState('');

  const paragraphs = note.content.split(/\n+/).filter((line) => line.trim().length > 0);
  const linesPerPage = 10;
  const totalPages = Math.max(Math.ceil(paragraphs.length / linesPerPage), 1);
  const safePage = Math.min(page, totalPages);
  const visibleLines = continuousMode
    ? paragraphs
    : paragraphs.slice((safePage - 1) * linesPerPage, safePage * linesPerPage);

  const handleTextSelection = () => {
    const selected = window.getSelection()?.toString();
    if (selected && selected.trim().length > 2) {
      setHighlightedText(selected.trim().slice(0, 280));
    }
  };

  const clearSelection = () => {
    setHighlightedText('');
    window.getSelection()?.removeAllRanges();
  };

  const getThemeClasses = () => {
    switch (theme) {
      case 'sepia':
        return 'bg-[#FAF6EE] text-[#3F3120] border-[#E6DEC8]';
      case 'dark':
        return 'bg-slate-950 text-slate-100 border-slate-800';
      default:
        return 'bg-white text-slate-800 border-slate-200';
    }
  };

  const renderHighlightedLine = (text: string) => {
    const query = innerSearch.trim();
    if (!query) return text;
    const escaped = escapeRegExp(query);
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={i} className="bg-amber-200 text-slate-900 px-0.5 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className={`border rounded-2xl flex flex-col overflow-hidden ${getThemeClasses()}`}>
      {/* Reader Controls Toolbar */}
      <div
        className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
          theme === 'dark'
            ? 'border-slate-800 bg-slate-900'
            : theme === 'sepia'
            ? 'border-[#E6DEC8] bg-[#F3ECD9]'
            : 'border-slate-200 bg-slate-50'
        }`}
      >
        {/* Theme + Zoom */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div
            className={`inline-flex rounded-lg p-0.5 border ${
              theme === 'dark' ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'
            }`}
          >
            {(['light', 'sepia', 'dark'] as ViewTheme[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={`min-h-[36px] px-2.5 text-xs font-semibold rounded-md capitalize transition-colors cursor-pointer ${
                  theme === t
                    ? 'bg-blue-600 text-white'
                    : theme === 'dark'
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((prev) => Math.max(prev - 15, 85))}
              aria-label="Decrease text size"
              className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border cursor-pointer ${
                theme === 'dark'
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ZoomOut size={15} />
            </button>
            <span className="text-xs font-mono tabular-nums px-1 min-w-[40px] text-center">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((prev) => Math.min(prev + 15, 145))}
              aria-label="Increase text size"
              className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border cursor-pointer ${
                theme === 'dark'
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ZoomIn size={15} />
            </button>
          </div>
        </div>

        {/* Search & Scroll/Page Toggle */}
        <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
          <div className="relative flex-1 sm:w-44">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="search"
              value={innerSearch}
              onChange={(e) => setInnerSearch(e.target.value)}
              placeholder="Find in note..."
              className={`w-full min-h-[36px] pl-8 pr-3 py-1 text-xs rounded-lg border focus:outline-none ${
                theme === 'dark'
                  ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-400'
                  : 'bg-white border-slate-200 text-slate-800 placeholder:text-slate-400'
              }`}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setContinuousMode((prev) => !prev);
              setPage(1);
            }}
            className={`min-h-[36px] px-2.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
              theme === 'dark'
                ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {continuousMode ? 'Pages' : 'Scroll'}
          </button>
        </div>
      </div>

      {/* Highlighted Selection Banner */}
      {highlightedText && (
        <div className="px-4 py-2.5 bg-blue-600 text-white flex items-center justify-between gap-3">
          <p className="text-xs truncate">
            Selected: <span className="font-semibold">"{highlightedText}"</span>
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onAskAIAboutPhrase(highlightedText);
                clearSelection();
              }}
              className="min-h-[36px] px-3 py-1 bg-white text-blue-700 font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Sparkles size={13} />
              Explain with AI
            </button>
            <button
              type="button"
              onClick={clearSelection}
              aria-label="Clear selection"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Document Body */}
      <div
        onMouseUp={handleTextSelection}
        onTouchEnd={handleTextSelection}
        className="p-5 sm:p-8 overflow-y-auto max-h-[65vh] lg:max-h-[68vh] space-y-3 leading-relaxed select-text"
        style={{ fontSize: `${Math.round((15 * zoom) / 100)}px` }}
      >
        {visibleLines.map((line, index) => {
          const isHeading =
            /^[0-9IVX]+\.\s+[A-Z]/.test(line.trim()) ||
            (line.trim().length < 65 && line.trim() === line.trim().toUpperCase() && /[A-Z]/.test(line));
          return (
            <div key={index} className="group flex items-start justify-between gap-3">
              <p
                className={
                  isHeading
                    ? 'font-display font-bold pt-2 text-[1.05em]'
                    : 'flex-1 whitespace-pre-wrap'
                }
              >
                {renderHighlightedLine(line)}
              </p>
              {!isHeading && line.trim().length > 25 && (
                <button
                  type="button"
                  onClick={() => onAskAIAboutPhrase(line.trim().slice(0, 200))}
                  title="Ask AI Tutor to explain this line"
                  className={`opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 shrink-0 min-h-[32px] px-2 text-[11px] font-semibold rounded-md transition-opacity cursor-pointer ${
                    theme === 'dark'
                      ? 'text-blue-400 hover:bg-slate-800'
                      : 'text-blue-600 hover:bg-blue-50'
                  }`}
                >
                  Ask AI
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Pagination Footer (when in Pages mode) */}
      {!continuousMode && totalPages > 1 && (
        <div
          className={`px-4 py-2.5 border-t flex items-center justify-between text-xs ${
            theme === 'dark' ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="min-h-[40px] px-3 inline-flex items-center gap-1 font-semibold disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft size={15} />
            Previous
          </button>
          <span className="font-mono tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="min-h-[40px] px-3 inline-flex items-center gap-1 font-semibold disabled:opacity-40 cursor-pointer"
          >
            Next
            <ChevronRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
