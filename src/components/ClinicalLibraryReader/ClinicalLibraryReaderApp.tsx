import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Maximize2,
  Minimize2,
  NotebookPen,
  Search,
  Sparkles,
  Type,
  X,
  Check,
  PanelLeftClose,
  PanelLeftOpen,
  Layers
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { cn } from '../../lib/utils';

export interface BookChapter {
  id: string;
  title: string;
  startPage: number;
  endPage: number;
}

export interface BookTheme {
  id: string;
  title: string;
  chapters: BookChapter[];
}

export interface BookPage {
  page: number;
  text: string;
}

export interface BookData {
  id: 'livro1' | 'livro2';
  shortTitle: string;
  title: string;
  subtitle: string;
  authors: string;
  totalPages: number;
  themes: BookTheme[];
  pages: BookPage[];
}

interface BookmarkItem {
  bookId: 'livro1' | 'livro2';
  chapterId: string;
  chapterTitle: string;
  page: number;
  savedAt: string;
}

interface SearchHit {
  bookId: 'livro1' | 'livro2';
  bookShortTitle: string;
  chapterId: string;
  chapterTitle: string;
  page: number;
  snippet: string;
}

interface ClinicalLibraryReaderAppProps {
  onClose?: () => void;
  initialBookId?: 'livro1' | 'livro2';
}

const BOOKMARKS_KEY = 'cortex_clinical_books_bookmarks_v1';
const NOTES_KEY = 'cortex_clinical_books_notes_v1';
const LAST_POS_KEY = 'cortex_clinical_books_last_pos_v1';

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findChapterForPage(book: BookData, pageNum: number): BookChapter {
  for (const theme of book.themes) {
    for (const ch of theme.chapters) {
      if (pageNum >= ch.startPage && pageNum <= ch.endPage) {
        return ch;
      }
    }
  }
  return book.themes[0]?.chapters[0] || { id: 'p1', title: 'Início', startPage: 1, endPage: 1 };
}

export default function ClinicalLibraryReaderApp({
  onClose,
  initialBookId = 'livro1',
}: ClinicalLibraryReaderAppProps) {
  const [books, setBooks] = useState<{ livro1: BookData | null; livro2: BookData | null }>({
    livro1: null,
    livro2: null,
  });
  const [loading, setLoading] = useState(true);
  const [activeBookId, setActiveBookId] = useState<'livro1' | 'livro2'>(initialBookId);
  const [activeChapterId, setActiveChapterId] = useState<string>('');
  const [expandedThemes, setExpandedThemes] = useState<Record<string, boolean>>({});
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<'toc' | 'bookmarks' | 'notes'>('toc');
  const [fontSize, setFontSize] = useState<number>(15);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'both' | 'current'>('both');
  const [highlightTerm, setHighlightTerm] = useState('');
  const [targetPage, setTargetPage] = useState<number | null>(null);
  const [copiedPage, setCopiedPage] = useState<number | null>(null);
  const [showNoteEditor, setShowNoteEditor] = useState(false);

  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [notesByChapter, setNotesByChapter] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(NOTES_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const readerScrollRef = useRef<HTMLDivElement | null>(null);

  // Lazy-load both books on mount (separate Vite chunks!)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [m1, m2] = await Promise.all([
          import('../../data/books/livro1_contextual_funcional.json'),
          import('../../data/books/livro2_habilidades_psicologicas.json'),
        ]);
        if (!mounted) return;
        const b1 = m1.default as BookData;
        const b2 = m2.default as BookData;
        setBooks({ livro1: b1, livro2: b2 });

        // Expand all themes initially for effortless scanning
        const exp: Record<string, boolean> = {};
        [...b1.themes, ...b2.themes].forEach((t) => {
          exp[t.id] = true;
        });
        setExpandedThemes(exp);

        // Restore last reading position if available
        try {
          const saved = JSON.parse(localStorage.getItem(LAST_POS_KEY) || 'null');
          if (saved && (saved.bookId === 'livro1' || saved.bookId === 'livro2')) {
            setActiveBookId(saved.bookId);
            setActiveChapterId(saved.chapterId);
          } else {
            const initBook = initialBookId === 'livro2' ? b2 : b1;
            setActiveChapterId(initBook.themes[0]?.chapters[0]?.id || '');
          }
        } catch {
          const initBook = initialBookId === 'livro2' ? b2 : b1;
          setActiveChapterId(initBook.themes[0]?.chapters[0]?.id || '');
        }
      } catch (err) {
        console.error('Erro ao carregar livros digitais:', err);
        toast.error('Falha ao carregar o conteúdo dos manuais.');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [initialBookId]);

  const activeBook = books[activeBookId];

  const flatChapters = useMemo(() => {
    if (!activeBook) return [];
    return activeBook.themes.flatMap((t) =>
      t.chapters.map((c) => ({ ...c, themeTitle: t.title }))
    );
  }, [activeBook]);

  const activeChapterIndex = useMemo(() => {
    const idx = flatChapters.findIndex((c) => c.id === activeChapterId);
    return idx >= 0 ? idx : 0;
  }, [flatChapters, activeChapterId]);

  const activeChapter = flatChapters[activeChapterIndex] || null;

  // Persist last position
  useEffect(() => {
    if (!activeBook || !activeChapter) return;
    try {
      localStorage.setItem(
        LAST_POS_KEY,
        JSON.stringify({ bookId: activeBook.id, chapterId: activeChapter.id })
      );
    } catch {
      // ignore
    }
  }, [activeBook, activeChapter]);

  // Persist bookmarks & notes
  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(notesByChapter));
    } catch {
      // ignore
    }
  }, [notesByChapter]);

  // Scroll to target page or top of chapter when chapter changes
  useEffect(() => {
    if (!activeChapter) return;
    if (targetPage !== null) {
      setTimeout(() => {
        const el = document.getElementById(`book-page-${activeBookId}-${targetPage}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        setTargetPage(null);
      }, 80);
    } else if (readerScrollRef.current) {
      readerScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeChapter?.id, activeBookId, targetPage]);

  const chapterPages = useMemo(() => {
    if (!activeBook || !activeChapter) return [];
    return activeBook.pages.filter(
      (p) => p.page >= activeChapter.startPage && p.page <= activeChapter.endPage
    );
  }, [activeBook, activeChapter]);

  // Instant full-text search across 1 or both books
  const searchHits = useMemo<SearchHit[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const targetBooks: BookData[] = [];
    if (searchScope === 'both') {
      if (books.livro1) targetBooks.push(books.livro1);
      if (books.livro2) targetBooks.push(books.livro2);
    } else if (activeBook) {
      targetBooks.push(activeBook);
    }

    const hits: SearchHit[] = [];
    for (const book of targetBooks) {
      for (const page of book.pages) {
        const lower = page.text.toLowerCase();
        const pos = lower.indexOf(q);
        if (pos !== -1) {
          const ch = findChapterForPage(book, page.page);
          const start = Math.max(0, pos - 70);
          const end = Math.min(page.text.length, pos + q.length + 110);
          const snippet =
            (start > 0 ? '…' : '') +
            page.text.slice(start, end).replace(/\s+/g, ' ') +
            (end < page.text.length ? '…' : '');
          hits.push({
            bookId: book.id,
            bookShortTitle: book.shortTitle,
            chapterId: ch.id,
            chapterTitle: ch.title,
            page: page.page,
            snippet,
          });
          if (hits.length >= 60) return hits;
        }
      }
    }
    return hits;
  }, [searchQuery, searchScope, books, activeBook]);

  const handleSwitchBook = (bookId: 'livro1' | 'livro2') => {
    setActiveBookId(bookId);
    const target = books[bookId];
    if (target) {
      setActiveChapterId(target.themes[0]?.chapters[0]?.id || '');
    }
  };

  const handleJumpToHit = (hit: SearchHit) => {
    setActiveBookId(hit.bookId);
    setActiveChapterId(hit.chapterId);
    setTargetPage(hit.page);
    setHighlightTerm(searchQuery.trim());
  };

  const handleToggleBookmark = (pageNum: number) => {
    if (!activeBook || !activeChapter) return;
    const exists = bookmarks.some(
      (b) => b.bookId === activeBook.id && b.page === pageNum
    );
    if (exists) {
      setBookmarks((prev) =>
        prev.filter((b) => !(b.bookId === activeBook.id && b.page === pageNum))
      );
      toast.success(`Marcador removido (p. ${pageNum}).`);
    } else {
      setBookmarks((prev) => [
        {
          bookId: activeBook.id,
          chapterId: activeChapter.id,
          chapterTitle: activeChapter.title,
          page: pageNum,
          savedAt: new Date().toLocaleDateString('pt-BR'),
        },
        ...prev,
      ]);
      toast.success(`Página ${pageNum} salva nos Favoritos!`);
    }
  };

  const handleCopyPage = async (page: BookPage) => {
    if (!activeBook || !activeChapter) return;
    const citation = `${page.text}\n\n— ${activeBook.authors}, "${activeBook.title}", ${activeChapter.title}, p. ${page.page}.`;
    try {
      await navigator.clipboard.writeText(citation);
      setCopiedPage(page.page);
      toast.success(`Página ${page.page} copiada com referência bibliográfica!`);
      setTimeout(() => setCopiedPage(null), 2000);
    } catch {
      toast.error('Não foi possível copiar para a área de transferência.');
    }
  };

  const renderHighlightedParagraph = (paragraph: string) => {
    const term = highlightTerm.trim();
    if (!term || term.length < 2) return paragraph;
    const parts = paragraph.split(new RegExp(`(${escapeRegExp(term)})`, 'gi'));
    return parts.map((part, idx) =>
      part.toLowerCase() === term.toLowerCase() ? (
        <mark
          key={idx}
          className="bg-amber-400/35 text-amber-100 px-1 rounded font-semibold"
        >
          {part}
        </mark>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  const noteKey = activeBook && activeChapter ? `${activeBook.id}:${activeChapter.id}` : '';
  const currentNote = noteKey ? notesByChapter[noteKey] || '' : '';

  if (loading) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-[#0b0f17] text-text-dim gap-3 p-10">
        <div className="w-9 h-9 border-2 border-cyan-500/20 border-t-cyan-400 rounded-full animate-spin" />
        <p className="text-xs font-black uppercase tracking-widest text-cyan-300">
          Carregando acervo completo dos 2 Manuais (589 páginas)...
        </p>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 w-full flex flex-col bg-[#0b0f17] text-text-main overflow-hidden">
      {/* TOP BAR: BOOK SWITCHER + GLOBAL SEARCH + READING CONTROLS */}
      <header className="px-4 py-3 bg-gradient-to-r from-slate-950 via-[#0f172a] to-slate-950 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-text-dim hover:text-white cursor-pointer transition-colors"
            title={sidebarOpen ? 'Ocultar Sumário' : 'Mostrar Sumário'}
          >
            {sidebarOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
          </button>

          {/* Book Switcher Pills */}
          <div className="flex items-center gap-1.5 bg-black/40 p-1 rounded-2xl border border-white/10">
            <button
              type="button"
              onClick={() => handleSwitchBook('livro1')}
              className={cn(
                'px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer flex items-center gap-1.5',
                activeBookId === 'livro1'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-text-dim hover:text-white'
              )}
            >
              <BookOpen size={13} />
              <span>Livro 1: Contextual-Funcional</span>
              <span className="text-[9px] font-mono opacity-75">(197p)</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchBook('livro2')}
              className={cn(
                'px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer flex items-center gap-1.5',
                activeBookId === 'livro2'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-text-dim hover:text-white'
              )}
            >
              <Sparkles size={13} />
              <span>Livro 2: Habilidades (THP)</span>
              <span className="text-[9px] font-mono opacity-75">(392p)</span>
            </button>
          </div>
        </div>

        {/* Search + Typography Controls */}
        <div className="flex items-center gap-2 flex-wrap flex-1 justify-end min-w-[260px]">
          <div className="relative flex-1 max-w-md min-w-[200px]">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Consulta rápida nos 2 livros (ex: desamparo, F26, estressores)..."
              className="w-full pl-9 pr-16 py-2 rounded-xl bg-black/50 border border-white/15 focus:border-cyan-400 text-xs text-white placeholder:text-text-dim/60 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setHighlightTerm('');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-dim hover:text-white p-0.5 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Font size */}
          <div className="flex items-center gap-1 bg-black/40 border border-white/10 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(12, s - 1))}
              className="px-2 py-1 text-[10px] font-black text-text-dim hover:text-white cursor-pointer"
              title="Diminuir fonte"
            >
              A-
            </button>
            <span className="text-[10px] font-mono text-text-dim px-1">{fontSize}</span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(22, s + 1))}
              className="px-2 py-1 text-[10px] font-black text-text-dim hover:text-white cursor-pointer"
              title="Aumentar fonte"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowNoteEditor((v) => !v)}
            className={cn(
              'px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all',
              showNoteEditor || currentNote.trim()
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                : 'bg-white/5 border-white/10 text-text-dim hover:text-white'
            )}
            title="Abrir bloco de notas de estudo deste capítulo"
          >
            <NotebookPen size={13} />
            <span className="hidden sm:inline">Notas</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-text-dim hover:text-white hover:bg-white/10 cursor-pointer"
              title="Fechar biblioteca"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </header>

      {/* SEARCH RESULTS BAR (WHEN SEARCHING) */}
      {searchQuery.trim().length >= 2 && (
        <div className="bg-slate-950/95 border-b border-cyan-500/30 px-4 py-3 max-h-60 overflow-y-auto shrink-0 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-cyan-300">
              {searchHits.length} resultado(s) encontrado(s) para &ldquo;{searchQuery.trim()}&rdquo;
            </span>
            <div className="flex items-center gap-1.5 text-[10px]">
              <button
                type="button"
                onClick={() => setSearchScope('both')}
                className={cn(
                  'px-2.5 py-1 rounded-lg font-bold border cursor-pointer',
                  searchScope === 'both'
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                    : 'bg-white/5 text-text-dim border-white/10'
                )}
              >
                Nos 2 Livros
              </button>
              <button
                type="button"
                onClick={() => setSearchScope('current')}
                className={cn(
                  'px-2.5 py-1 rounded-lg font-bold border cursor-pointer',
                  searchScope === 'current'
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                    : 'bg-white/5 text-text-dim border-white/10'
                )}
              >
                Só Livro Atual
              </button>
            </div>
          </div>

          {searchHits.length === 0 ? (
            <p className="text-xs text-text-dim py-2">
              Nenhum trecho correspondente encontrado. Tente outro termo ou radical (ex.: &ldquo;esquiva&rdquo;, &ldquo;desamparo&rdquo;, &ldquo;F26&rdquo;).
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {searchHits.map((hit, idx) => (
                <button
                  key={`${hit.bookId}-${hit.page}-${idx}`}
                  type="button"
                  onClick={() => handleJumpToHit(hit)}
                  className="text-left p-2.5 rounded-xl bg-white/[0.03] hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-400/40 transition-all cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded font-black uppercase',
                        hit.bookId === 'livro1'
                          ? 'bg-cyan-500/20 text-cyan-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      )}
                    >
                      {hit.bookId === 'livro1' ? 'Livro 1' : 'Livro 2'} • p. {hit.page}
                    </span>
                    <span className="text-text-dim truncate font-semibold">
                      {hit.chapterTitle}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
                    {hit.snippet}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MAIN BODY: SIDEBAR TOC + READER */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT SIDEBAR: DIGITAL TOC / BOOKMARKS / NOTES */}
        {sidebarOpen && activeBook && (
          <aside className="w-72 lg:w-80 border-r border-white/10 bg-slate-950/70 flex flex-col shrink-0 overflow-hidden">
            {/* Sidebar Tabs */}
            <div className="p-2.5 border-b border-white/10 grid grid-cols-3 gap-1">
              {[
                { id: 'toc' as const, label: 'Sumário', icon: Layers },
                { id: 'bookmarks' as const, label: `Favoritos (${bookmarks.length})`, icon: Bookmark },
                {
                  id: 'notes' as const,
                  label: `Notas (${Object.values(notesByChapter).filter((v) => v.trim()).length})`,
                  icon: NotebookPen,
                },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSidebarTab(t.id)}
                  className={cn(
                    'py-1.5 px-2 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all',
                    sidebarTab === t.id
                      ? 'bg-white/10 text-white border border-white/15'
                      : 'text-text-dim hover:text-white'
                  )}
                >
                  <t.icon size={11} />
                  <span className="truncate">{t.label}</span>
                </button>
              ))}
            </div>

            {/* Sidebar Scroll Content */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 scroller-hide">
              {sidebarTab === 'toc' &&
                activeBook.themes.map((theme) => {
                  const isOpen = expandedThemes[theme.id] !== false;
                  return (
                    <div
                      key={theme.id}
                      className="rounded-2xl bg-white/[0.02] border border-white/[0.07] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedThemes((prev) => ({
                            ...prev,
                            [theme.id]: !isOpen,
                          }))
                        }
                        className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.04] cursor-pointer"
                      >
                        <span
                          className={cn(
                            'text-[11px] font-black uppercase tracking-wider',
                            activeBookId === 'livro1' ? 'text-cyan-300' : 'text-emerald-300'
                          )}
                        >
                          {theme.title}
                        </span>
                        <ChevronDown
                          size={14}
                          className={cn(
                            'text-text-dim transition-transform shrink-0',
                            !isOpen && '-rotate-90'
                          )}
                        />
                      </button>

                      {isOpen && (
                        <div className="px-2 pb-2 space-y-1">
                          {theme.chapters.map((ch) => {
                            const isCurrent = activeChapter?.id === ch.id;
                            const hasNote = Boolean(
                              notesByChapter[`${activeBook.id}:${ch.id}`]?.trim()
                            );
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => {
                                  setActiveChapterId(ch.id);
                                  setHighlightTerm('');
                                }}
                                className={cn(
                                  'w-full text-left px-2.5 py-2 rounded-xl text-[11px] transition-all cursor-pointer flex items-start justify-between gap-2',
                                  isCurrent
                                    ? activeBookId === 'livro1'
                                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 font-bold'
                                      : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 font-bold'
                                    : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                                )}
                              >
                                <span className="leading-snug flex-1">{ch.title}</span>
                                <span className="text-[9px] font-mono text-text-dim shrink-0 mt-0.5 flex items-center gap-1">
                                  {hasNote && (
                                    <span
                                      className="w-1.5 h-1.5 rounded-full bg-amber-400"
                                      title="Possui nota de estudo"
                                    />
                                  )}
                                  p.{ch.startPage}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

              {sidebarTab === 'bookmarks' && (
                <div className="space-y-2">
                  {bookmarks.length === 0 ? (
                    <div className="text-center py-10 px-4 text-xs text-text-dim space-y-2">
                      <Bookmark size={24} className="mx-auto opacity-40" />
                      <p>
                        Nenhum favorito salvo ainda. Clique no ícone de marcador em qualquer página para acesso rápido durante atendimentos.
                      </p>
                    </div>
                  ) : (
                    bookmarks.map((bm, i) => (
                      <div
                        key={`${bm.bookId}-${bm.page}-${i}`}
                        className="p-3 rounded-xl bg-white/[0.03] border border-white/10 hover:border-amber-400/40 transition-all space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                            {bm.bookId === 'livro1' ? 'Livro 1' : 'Livro 2'} • p. {bm.page}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setBookmarks((prev) =>
                                prev.filter(
                                  (x) => !(x.bookId === bm.bookId && x.page === bm.page)
                                )
                              )
                            }
                            className="text-text-dim hover:text-rose-400 cursor-pointer"
                          >
                            <X size={12} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveBookId(bm.bookId);
                            setActiveChapterId(bm.chapterId);
                            setTargetPage(bm.page);
                          }}
                          className="text-left text-xs font-bold text-white hover:text-amber-300 transition-colors cursor-pointer block w-full"
                        >
                          {bm.chapterTitle}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}

              {sidebarTab === 'notes' && (
                <div className="space-y-2">
                  {Object.entries(notesByChapter).filter(([, v]) => v.trim()).length === 0 ? (
                    <div className="text-center py-10 px-4 text-xs text-text-dim space-y-2">
                      <NotebookPen size={24} className="mx-auto opacity-40" />
                      <p>
                        Suas anotações pessoais de estudo por capítulo aparecerão aqui.
                      </p>
                    </div>
                  ) : (
                    Object.entries(notesByChapter)
                      .filter(([, v]) => v.trim())
                      .map(([key, val]) => {
                        const [bId, chId] = key.split(':') as ['livro1' | 'livro2', string];
                        const bk = books[bId];
                        const ch = bk?.themes.flatMap((t) => t.chapters).find((c) => c.id === chId);
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              setActiveBookId(bId);
                              setActiveChapterId(chId);
                              setShowNoteEditor(true);
                            }}
                            className="w-full text-left p-3 rounded-xl bg-amber-500/[0.06] border border-amber-500/25 hover:border-amber-400 transition-all space-y-1 cursor-pointer"
                          >
                            <div className="text-[10px] font-black text-amber-300">
                              {bId === 'livro1' ? 'Livro 1' : 'Livro 2'} • {ch?.title || chId}
                            </div>
                            <p className="text-[11px] text-slate-300 line-clamp-3">{val}</p>
                          </button>
                        );
                      })
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* RIGHT EDITORIAL READER CANVAS */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-[#0c111b]">
          {/* Chapter Header Strip */}
          {activeBook && activeChapter && (
            <div className="px-6 py-3.5 bg-slate-950/60 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-text-dim">
                  <span
                    className={
                      activeBookId === 'livro1' ? 'text-cyan-400' : 'text-emerald-400'
                    }
                  >
                    {activeBook.shortTitle}
                  </span>
                  <span>•</span>
                  <span>
                    Páginas {activeChapter.startPage}–{activeChapter.endPage} ({chapterPages.length}{' '}
                    pág.)
                  </span>
                </div>
                <h1 className="text-base sm:text-lg font-black text-white truncate mt-0.5">
                  {activeChapter.title}
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={activeChapterIndex <= 0}
                  onClick={() => {
                    const prev = flatChapters[activeChapterIndex - 1];
                    if (prev) setActiveChapterId(prev.id);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-text-main disabled:opacity-35 flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft size={14} /> Anterior
                </button>
                <button
                  type="button"
                  disabled={activeChapterIndex >= flatChapters.length - 1}
                  onClick={() => {
                    const next = flatChapters[activeChapterIndex + 1];
                    if (next) setActiveChapterId(next.id);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-text-main disabled:opacity-35 flex items-center gap-1 cursor-pointer"
                >
                  Próximo <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Optional Study Notes Drawer */}
          {showNoteEditor && activeChapter && (
            <div className="px-6 py-3 bg-amber-500/[0.06] border-b border-amber-500/25 shrink-0 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <NotebookPen size={12} /> Anotações Clínicas & de Estudo — {activeChapter.title}
                </span>
                <button
                  type="button"
                  onClick={() => setShowNoteEditor(false)}
                  className="text-xs text-text-dim hover:text-white cursor-pointer"
                >
                  Ocultar
                </button>
              </div>
              <textarea
                rows={3}
                value={currentNote}
                onChange={(e) =>
                  setNotesByChapter((prev) => ({
                    ...prev,
                    [noteKey]: e.target.value,
                  }))
                }
                placeholder="Anote insights clínicos, exemplos para sessão ou resumos de estudo deste capítulo (salvo automaticamente)..."
                className="w-full p-3 rounded-xl bg-slate-950/80 border border-amber-500/30 text-xs text-white placeholder:text-text-dim/50 focus:outline-none focus:border-amber-400 resize-none"
              />
            </div>
          )}

          {/* Scrollable Book Pages */}
          <div
            ref={readerScrollRef}
            className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 scroller-hide select-text"
          >
            <div className="max-w-3xl mx-auto space-y-6 pb-20">
              {chapterPages.map((pg) => {
                const isBookmarked = bookmarks.some(
                  (b) => b.bookId === activeBookId && b.page === pg.page
                );
                const paragraphs = pg.text
                  .split(/\n{2,}/)
                  .map((p) => p.trim())
                  .filter(Boolean);

                return (
                  <article
                    key={pg.page}
                    id={`book-page-${activeBookId}-${pg.page}`}
                    className="rounded-3xl bg-[#111827]/85 border border-white/[0.08] p-6 sm:p-8 shadow-xl space-y-4"
                  >
                    {/* Page Header */}
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-text-dim flex items-center gap-1.5">
                        <FileText size={12} className="text-cyan-400" />
                        Página {pg.page} de {activeBook?.totalPages}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyPage(pg)}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-text-dim hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                          title="Copiar texto desta página com citação"
                        >
                          {copiedPage === pg.page ? (
                            <>
                              <Check size={11} className="text-emerald-400" /> Copiado
                            </>
                          ) : (
                            <>
                              <Copy size={11} /> Copiar
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(pg.page)}
                          className={cn(
                            'p-1.5 rounded-lg border cursor-pointer transition-colors',
                            isBookmarked
                              ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                              : 'bg-white/5 border-white/10 text-text-dim hover:text-white'
                          )}
                          title={isBookmarked ? 'Remover dos Favoritos' : 'Marcar página como Favorito'}
                        >
                          <Bookmark
                            size={12}
                            className={isBookmarked ? 'fill-amber-300' : ''}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Page Content */}
                    <div
                      className="space-y-3.5 text-slate-200 leading-relaxed"
                      style={{ fontSize: `${fontSize}px`, lineHeight: 1.72 }}
                    >
                      {paragraphs.length === 0 ? (
                        <p className="text-xs italic text-text-dim">
                          (Página ilustrativa ou em branco no original)
                        </p>
                      ) : (
                        paragraphs.map((para, pIdx) => {
                          const isHeading =
                            para.length < 110 &&
                            (/^[0-9]+\.[0-9.]*\s+/.test(para) ||
                              /^F[0-9]+\s*[-–]/.test(para) ||
                              para === para.toUpperCase());
                          if (isHeading) {
                            return (
                              <h3
                                key={pIdx}
                                className={cn(
                                  'font-black tracking-wide pt-2',
                                  activeBookId === 'livro1' ? 'text-cyan-300' : 'text-emerald-300'
                                )}
                                style={{ fontSize: `${Math.min(22, fontSize + 1)}px` }}
                              >
                                {renderHighlightedParagraph(para)}
                              </h3>
                            );
                          }
                          return (
                            <p key={pIdx} className="text-slate-200/95">
                              {renderHighlightedParagraph(para)}
                            </p>
                          );
                        })
                      )}
                    </div>
                  </article>
                );
              })}

              {/* Bottom Chapter Navigation */}
              {activeChapter && (
                <div className="flex items-center justify-between gap-3 pt-4">
                  <button
                    type="button"
                    disabled={activeChapterIndex <= 0}
                    onClick={() => {
                      const prev = flatChapters[activeChapterIndex - 1];
                      if (prev) setActiveChapterId(prev.id);
                    }}
                    className="px-4 py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-text-main disabled:opacity-30 flex items-center gap-2 cursor-pointer"
                  >
                    <ChevronLeft size={15} />
                    <span>Capítulo Anterior</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeChapterIndex >= flatChapters.length - 1}
                    onClick={() => {
                      const next = flatChapters[activeChapterIndex + 1];
                      if (next) setActiveChapterId(next.id);
                    }}
                    className="px-4 py-2.5 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-bold text-cyan-200 disabled:opacity-30 flex items-center gap-2 cursor-pointer"
                  >
                    <span>Próximo Capítulo</span>
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
