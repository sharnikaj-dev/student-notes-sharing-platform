import { useState } from 'react';
import { Note } from '../types';
import { ZoomIn, ZoomOut, Search, Sparkles, ChevronLeft, ChevronRight, X } from 'lucide-react';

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
  const visibleLines = continuousMode ? paragraphs : paragraphs.slice((safePage - 1) * linesPerPage, safePage * linesPerPage);

  const handleTextSelection = () => {
    const selected = window.getSelection()?.toString();
    if (selected && selected.trim().length > 2) setHighlightedText(selected.trim().slice(0, 280));
  };
  const clearSelection = () => { setHighlightedText(''); window.getSelection()?.removeAllRanges(); };

  const getThemeClasses = () => {
    switch (theme) {
      case 'sepia': return 'bg-[#FAF6EE] text-[#3F3120] border-[#E6DEC8]';
      case 'dark': return 'bg-[#1f1d24] text-[#f2efe9] border-[#3a3640]';
      default: return 'bg-white text-[var(--text)] border-[var(--border)]';
    }
  };

  const renderHighlightedLine = (text: string) => {
    const query = innerSearch.trim();
    if (!query) return text;
    const regex = new RegExp(`(${escapeRegExp(query)})`, 'gi');
    return text.split(regex).map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? <mark key={i} className="bg-[#ffe08a] text-[var(--navy)] px-0.5 rounded">{part}</mark> : part
    );
  };

  const controlBtn = `min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border transition-colors ${theme === 'dark' ? 'border-[#4a4552] text-[#e8e2d8] hover:bg-[#2d2933]' : 'border-[var(--border)] bg-white text-[var(--text)] hover:bg-[#faf7f2]'}`;

  return (
    <div className={`border rounded-2xl flex flex-col overflow-hidden shadow-sm ${getThemeClasses()}`}>
      <div className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${theme === 'dark' ? 'border-[#3a3640] bg-[#2a272f]' : theme === 'sepia' ? 'border-[#E6DEC8] bg-[#F3ECD9]' : 'border-[var(--border)] bg-[#fbf9f6]'}`}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className={`inline-flex rounded-lg p-0.5 border ${theme === 'dark' ? 'border-[#4a4552] bg-[#1f1d24]' : 'border-[var(--border)] bg-white'}`}>
            {(['light', 'sepia', 'dark'] as ViewTheme[]).map((t) => (
              <button key={t} type="button" onClick={() => setTheme(t)}
                className={`min-h-[36px] px-2.5 text-xs font-semibold rounded-md capitalize transition-colors ${theme === t ? 'bg-[var(--navy)] text-white' : theme === 'dark' ? 'text-[#d8d2c8] hover:text-white' : 'text-[var(--text-muted)] hover:text-[var(--navy)]'}`}>
                {t}
              </button>
            ))}
          </div>
          <div className="inline-flex items-center gap-1">
            <button type="button" onClick={() => setZoom((p) => Math.max(p - 15, 85))} aria-label="Decrease text size" className={controlBtn}><ZoomOut size={15} /></button>
            <span className="text-xs font-mono tabular-nums px-1 min-w-[44px] text-center">{zoom}%</span>
            <button type="button" onClick={() => setZoom((p) => Math.min(p + 15, 150))} aria-label="Increase text size" className={controlBtn}><ZoomIn size={15} /></button>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
          <div className="relative flex-1 sm:w-52">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9a948c] pointer-events-none" />
            <input type="search" value={innerSearch} onChange={(e) => setInnerSearch(e.target.value)} placeholder="Find in note..."
              className={`w-full min-h-[36px] pl-8 pr-3 py-1 text-xs rounded-lg border focus:outline-none focus:ring-2 focus:ring-[rgba(22,40,76,0.12)] ${theme === 'dark' ? 'bg-[#1f1d24] border-[#4a4552] text-[#f2efe9] placeholder:text-[#9a948c]' : 'bg-white border-[var(--border-strong)] text-[var(--text)] placeholder:text-[#9a948c]'}`} />
          </div>
          <button type="button" onClick={() => { setContinuousMode((p) => !p); setPage(1); }}
            className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 ${theme === 'dark' ? 'border-[#4a4552] text-[#e8e2d8] hover:bg-[#2d2933]' : 'border-[var(--border)] bg-white text-[var(--text)] hover:bg-[#faf7f2]'}`}>
            {continuousMode ? 'Pages' : 'Scroll'}
          </button>
        </div>
      </div>

      {highlightedText && (
        <div className="px-4 py-2.5 bg-[var(--navy)] text-white flex items-center justify-between gap-3">
          <p className="text-xs truncate min-w-0">Selected: <span className="font-semibold text-[var(--amber)]">"{highlightedText}"</span></p>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={() => { onAskAIAboutPhrase(highlightedText); clearSelection(); }} className="min-h-[36px] px-3 py-1 bg-[var(--amber)] text-[var(--navy)] font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap">
              <Sparkles size={13} /> Explain with AI
            </button>
            <button type="button" onClick={clearSelection} aria-label="Clear selection" className="min-w-[36px] min-h-[36px] flex items-center justify-center text-white/70 hover:text-white"><X size={16} /></button>
          </div>
        </div>
      )}

      <div onMouseUp={handleTextSelection} onTouchEnd={handleTextSelection} className="p-5 sm:p-8 overflow-y-auto max-h-[65vh] lg:max-h-[68vh] space-y-3 leading-relaxed select-text" style={{ fontSize: `${Math.round((15 * zoom) / 100)}px` }}>
        {visibleLines.map((line, index) => {
          const isHeading = /^[0-9IVX]+\.\s+[A-Z]/.test(line.trim()) || (line.trim().length < 65 && line.trim() === line.trim().toUpperCase() && /[A-Z]/.test(line));
          return (
            <div key={index} className="group flex items-start justify-between gap-3">
              <p className={isHeading ? 'font-display font-bold pt-2 text-[1.05em]' : 'flex-1 whitespace-pre-wrap'}>{renderHighlightedLine(line)}</p>
              {!isHeading && line.trim().length > 25 && (
                <button type="button" onClick={() => onAskAIAboutPhrase(line.trim().slice(0, 200))} title="Ask AI Tutor to explain this line"
                  className={`opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 shrink-0 min-h-[32px] px-2 text-[11px] font-semibold rounded-md transition-opacity ${theme === 'dark' ? 'text-[var(--amber)] hover:bg-[#2d2933]' : 'text-[var(--navy)] hover:bg-[var(--amber-soft)]'}`}>
                  Ask AI
                </button>
              )}
            </div>
          );
        })}
      </div>

      {!continuousMode && totalPages > 1 && (
        <div className={`px-4 py-2.5 border-t flex items-center justify-between text-xs ${theme === 'dark' ? 'border-[#3a3640] bg-[#2a272f]' : 'border-[var(--border)] bg-[#fbf9f6]'}`}>
          <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="min-h-[40px] px-3 inline-flex items-center gap-1 font-semibold disabled:opacity-40"><ChevronLeft size={15} /> Previous</button>
          <span className="font-mono tabular-nums">Page {safePage} of {totalPages}</span>
          <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="min-h-[40px] px-3 inline-flex items-center gap-1 font-semibold disabled:opacity-40">Next <ChevronRight size={15} /></button>
        </div>
      )}
    </div>
  );
}
