import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check, Search, X, LayoutGrid, MessageCircle, Info } from 'lucide-react';

export interface SelectionBoardItem {
  name: string;
  desc?: string;
  question?: string;
}

export interface SelectionBoardGroup {
  label: string;
  subtitle?: string;
  colorClass?: string;
  items: (string | SelectionBoardItem)[];
}

interface UnifiedSelectionBoardProps {
  title?: string;
  subtitle?: string;
  groups?: SelectionBoardGroup[];
  items?: (string | SelectionBoardItem)[];
  selectedValues: string[];
  onToggle: (name: string, rawItem?: any) => void;
  accent?: 'primary' | 'amber' | 'emerald' | 'rose' | 'cyan';
  isOpen?: boolean;
  onClose?: () => void;
  showSearch?: boolean;
  /** Optional trigger button label if component manages its own open state */
  triggerLabel?: string;
}

const ACCENT_STYLES: Record<NonNullable<UnifiedSelectionBoardProps['accent']>, { active: string; badge: string; btn: string }> = {
  primary: {
    active: 'bg-primary/20 text-primary border-primary shadow-md ring-1 ring-primary/40',
    badge: 'bg-primary/15 text-primary border-primary/30',
    btn: 'bg-primary text-bg-deep hover:bg-primary/90'
  },
  amber: {
    active: 'bg-amber-500/20 text-amber-200 border-amber-400 shadow-md ring-1 ring-amber-400/40',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    btn: 'bg-amber-500 text-black hover:bg-amber-400'
  },
  emerald: {
    active: 'bg-emerald-500/20 text-emerald-200 border-emerald-400 shadow-md ring-1 ring-emerald-400/40',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    btn: 'bg-emerald-500 text-black hover:bg-emerald-400'
  },
  rose: {
    active: 'bg-rose-500/20 text-rose-200 border-rose-400 shadow-md ring-1 ring-rose-400/40',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    btn: 'bg-rose-500 text-white hover:bg-rose-400'
  },
  cyan: {
    active: 'bg-cyan-500/20 text-cyan-200 border-cyan-400 shadow-md ring-1 ring-cyan-400/40',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    btn: 'bg-cyan-500 text-black hover:bg-cyan-400'
  }
};

function normalizeItem(it: string | SelectionBoardItem): SelectionBoardItem {
  if (typeof it === 'string') return { name: it };
  return it;
}

export const UnifiedSelectionBoard: React.FC<UnifiedSelectionBoardProps> = ({
  title,
  subtitle,
  groups,
  items,
  selectedValues,
  onToggle,
  accent = 'primary',
  isOpen: controlledOpen,
  onClose,
  showSearch = true,
  triggerLabel
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [showQuestions, setShowQuestions] = useState(false);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const handleClose = () => {
    setQuery('');
    if (isControlled) {
      onClose?.();
    } else {
      setInternalOpen(false);
    }
  };

  // Close on Escape
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const normalizedSelected = useMemo(
    () => new Set(selectedValues.map(v => v.split(':')[0].trim().toLowerCase())),
    [selectedValues]
  );

  const isSelected = (name: string) => normalizedSelected.has(name.trim().toLowerCase());
  const accentStyle = ACCENT_STYLES[accent];
  const q = query.trim().toLowerCase();

  const totalItemsCount = useMemo(() => {
    if (groups) return groups.reduce((acc, g) => acc + g.items.length, 0);
    return items?.length || 0;
  }, [groups, items]);

  const hasAnyQuestions = useMemo(() => {
    const all = groups ? groups.flatMap(g => g.items) : (items || []);
    return all.some(raw => typeof raw !== 'string' && Boolean(raw.question));
  }, [groups, items]);

  const filteredGroups = useMemo(() => {
    if (!groups) return null;
    if (!q) return groups;
    return groups
      .map(g => ({
        ...g,
        items: g.items.filter(raw => {
          const item = normalizeItem(raw);
          return (
            item.name.toLowerCase().includes(q) ||
            (item.desc && item.desc.toLowerCase().includes(q))
          );
        })
      }))
      .filter(g => g.items.length > 0);
  }, [groups, q]);

  const filteredItems = useMemo(() => {
    if (!items) return null;
    if (!q) return items;
    return items.filter(raw => {
      const item = normalizeItem(raw);
      return (
        item.name.toLowerCase().includes(q) ||
        (item.desc && item.desc.toLowerCase().includes(q))
      );
    });
  }, [items, q]);

  if (totalItemsCount === 0) return null;

  const modalContent = open ? (
    <div
      className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="bg-[#0d1117] border border-white/15 rounded-3xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* TOP HEADER */}
        <div className="px-5 py-4 bg-gradient-to-r from-white/[0.04] via-white/[0.02] to-transparent border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${accentStyle.badge}`}>
              <LayoutGrid size={18} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-wider">
                  {title || 'Quadro Infográfico de Seleção Rápida'}
                </h3>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${accentStyle.badge}`}>
                  {selectedValues.length} marcado(s) • {totalItemsCount} opções
                </span>
              </div>
              <p className="text-[11px] text-text-dim mt-0.5">
                {subtitle || 'Clique em quantos itens desejar para marcar/desmarcar instantaneamente. O quadro permanece aberto até você concluir.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasAnyQuestions && (
              <button
                type="button"
                onClick={() => setShowQuestions(s => !s)}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider border flex items-center gap-1.5 cursor-pointer transition-all ${
                  showQuestions
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-white/5 text-text-dim border-white/10 hover:text-white'
                }`}
              >
                <MessageCircle size={12} />
                <span>{showQuestions ? 'Ocultar Perguntas' : 'Ver Perguntas Clínicas'}</span>
              </button>
            )}

            {showSearch && totalItemsCount > 8 && (
              <div className="relative min-w-[180px] sm:min-w-[230px]">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar no quadro..."
                  autoFocus
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-text-dim/50 focus:outline-none focus:border-primary"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl text-text-dim hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Fechar quadro (ESC)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* LEGEND STRIP */}
        <div className="px-5 py-2 bg-white/[0.02] border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[10px] text-text-dim shrink-0">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="flex items-center gap-1.5">
              <Info size={12} className="text-primary" />
              <strong>Legenda:</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <span className={`w-3 h-3 rounded border inline-flex items-center justify-center ${accentStyle.active}`}>
                <Check size={8} />
              </span>
              Item selecionado (incluído no registro)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border border-white/20 bg-black/40 inline-block" />
              Disponível para seleção (clique para alternar)
            </span>
          </div>
          <span className="font-mono text-[9px] uppercase opacity-70">ESC para fechar</span>
        </div>

        {/* INFOGRAPHIC BODY (MULTI-COLUMN) */}
        <div className="flex-1 overflow-y-auto p-5 scroller-hide">
          {filteredGroups ? (
            filteredGroups.length === 0 ? (
              <div className="text-xs text-text-dim text-center py-12">
                Nenhum item encontrado para "{query}".
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
                {filteredGroups.map((group, gIdx) => (
                  <div
                    key={gIdx}
                    className="rounded-2xl bg-white/[0.02] border border-white/10 p-3.5 space-y-2.5 shadow-sm"
                  >
                    <div className="border-b border-white/[0.07] pb-2 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider rounded-lg border ${
                            group.colorClass || 'text-primary bg-primary/10 border-primary/25'
                          }`}
                        >
                          {group.label}
                        </span>
                        <span className="text-[10px] font-mono text-text-dim">
                          {group.items.length} itens
                        </span>
                      </div>
                      {group.subtitle && (
                        <p className="text-[10px] text-text-dim leading-snug">{group.subtitle}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {group.items.map((raw, idx) => {
                        const item = normalizeItem(raw);
                        const active = isSelected(item.name);
                        return (
                          <button
                            key={`${item.name}-${idx}`}
                            type="button"
                            onClick={() => onToggle(item.name, raw)}
                            className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                              active
                                ? accentStyle.active
                                : 'bg-black/35 text-text-main/90 border-white/[0.07] hover:border-white/25 hover:bg-white/[0.04]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-[11px] font-bold leading-snug">{item.name}</span>
                              <span
                                className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                                  active ? 'bg-current border-current' : 'border-white/20'
                                }`}
                              >
                                {active && <Check size={10} className="text-black" strokeWidth={3} />}
                              </span>
                            </div>
                            {item.desc && (
                              <p className="text-[10px] opacity-75 leading-snug mt-1">{item.desc}</p>
                            )}
                            {showQuestions && item.question && (
                              <p className="text-[9.5px] text-cyan-300/90 italic mt-1.5 pt-1.5 border-t border-white/10 leading-snug">
                                "{item.question}"
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {(filteredItems || []).map((raw, idx) => {
                const item = normalizeItem(raw);
                const active = isSelected(item.name);
                return (
                  <button
                    key={`${item.name}-${idx}`}
                    type="button"
                    onClick={() => onToggle(item.name, raw)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                      active
                        ? accentStyle.active
                        : 'bg-black/35 text-text-main/90 border-white/[0.08] hover:border-white/25 hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-bold leading-snug">{item.name}</span>
                      <span
                        className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          active ? 'bg-current border-current' : 'border-white/20'
                        }`}
                      >
                        {active && <Check size={10} className="text-black" strokeWidth={3} />}
                      </span>
                    </div>
                    {item.desc && (
                      <p className="text-[10px] opacity-75 leading-snug">{item.desc}</p>
                    )}
                    {showQuestions && item.question && (
                      <p className="text-[9.5px] text-cyan-300/90 italic mt-1 pt-1 border-t border-white/10 leading-snug">
                        "{item.question}"
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* FOOTER WITH SELECTED SUMMARY & APPLY BUTTON */}
        <div className="px-5 py-3.5 bg-black/50 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex-1 min-w-0 flex flex-wrap items-center gap-1.5 max-h-16 overflow-y-auto scroller-hide">
            {selectedValues.length === 0 ? (
              <span className="text-[11px] text-text-dim italic">Nenhum item selecionado ainda.</span>
            ) : (
              selectedValues.map((val, idx) => {
                const clean = val.split(':')[0].trim();
                return (
                  <button
                    key={`${clean}-${idx}`}
                    type="button"
                    onClick={() => onToggle(clean)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold cursor-pointer ${accentStyle.badge}`}
                    title="Clique para remover"
                  >
                    <span>{clean}</span>
                    <X size={10} />
                  </button>
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={handleClose}
            className={`px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shrink-0 shadow-lg ${accentStyle.btn}`}
          >
            Concluir ({selectedValues.length})
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      {!isControlled && triggerLabel && (
        <button
          type="button"
          onClick={() => setInternalOpen(true)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all ${accentStyle.badge}`}
        >
          <LayoutGrid size={12} />
          <span>{triggerLabel}</span>
        </button>
      )}
      {modalContent && typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null}
    </>
  );
};
