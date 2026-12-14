import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronRight,
  Info,
  LayoutGrid,
  MessageCircle,
  Search,
  X
} from 'lucide-react';
import { Window, WindowSnapState } from '../ui/Window';
import type { SelectionBoardGroup, SelectionBoardItem } from './UnifiedSelectionBoard';

export type BoardAccent = 'primary' | 'amber' | 'emerald' | 'rose' | 'cyan';

export interface ClinicalBoardTab {
  id: string;
  label: string;
  shortLabel?: string;
  subtitle?: string;
  accent?: BoardAccent;
  groups?: SelectionBoardGroup[];
  items?: (string | SelectionBoardItem)[];
  selectedValues: string[];
  onToggle: (name: string, rawItem?: any) => void;
  showSearch?: boolean;
}

interface ClinicalBoardWindowProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  tabs: ClinicalBoardTab[];
  activeTabId: string;
  onTabChange: (tabId: string) => void;
  defaultWidth?: number;
  defaultHeight?: number;
}

const ACCENT_STYLES: Record<
  BoardAccent,
  { active: string; badge: string; tabActive: string; btn: string }
> = {
  primary: {
    active: 'bg-primary/20 text-primary border-primary shadow-md ring-1 ring-primary/40',
    badge: 'bg-primary/15 text-primary border-primary/30',
    tabActive: 'bg-primary text-bg-deep border-primary shadow-sm',
    btn: 'bg-primary text-bg-deep hover:bg-primary/90',
  },
  amber: {
    active: 'bg-amber-500/20 text-amber-200 border-amber-400 shadow-md ring-1 ring-amber-400/40',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    tabActive: 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm',
    btn: 'bg-amber-500 text-black hover:bg-amber-400',
  },
  emerald: {
    active: 'bg-emerald-500/20 text-emerald-200 border-emerald-400 shadow-md ring-1 ring-emerald-400/40',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    tabActive: 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm',
    btn: 'bg-emerald-500 text-black hover:bg-emerald-400',
  },
  rose: {
    active: 'bg-rose-500/20 text-rose-200 border-rose-400 shadow-md ring-1 ring-rose-400/40',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    tabActive: 'bg-rose-500 text-white border-rose-400 shadow-sm',
    btn: 'bg-rose-500 text-white hover:bg-rose-400',
  },
  cyan: {
    active: 'bg-cyan-500/20 text-cyan-200 border-cyan-400 shadow-md ring-1 ring-cyan-400/40',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    tabActive: 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm',
    btn: 'bg-cyan-500 text-black hover:bg-cyan-400',
  },
};

function normalizeItem(it: string | SelectionBoardItem): SelectionBoardItem {
  if (typeof it === 'string') return { name: it };
  return it;
}

export const ClinicalBoardWindow: React.FC<ClinicalBoardWindowProps> = ({
  isOpen,
  onClose,
  title = 'Quadro Clínico Infográfico Unificado',
  tabs,
  activeTabId,
  onTabChange,
  defaultWidth = 1040,
  defaultHeight = 700,
}) => {
  const [query, setQuery] = useState('');
  const [showQuestions, setShowQuestions] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [snapState, setSnapState] = useState<WindowSnapState>(null);

  const activeTabIndex = Math.max(
    0,
    tabs.findIndex((t) => t.id === activeTabId)
  );
  const activeTab = tabs[activeTabIndex] || tabs[0];

  // Clear search when switching tabs
  useEffect(() => {
    setQuery('');
  }, [activeTabId]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const normalizedSelected = useMemo(
    () =>
      new Set(
        (activeTab?.selectedValues || []).map((v) =>
          v.split(':')[0].trim().toLowerCase()
        )
      ),
    [activeTab?.selectedValues]
  );

  const isSelected = (name: string) =>
    normalizedSelected.has(name.trim().toLowerCase());

  const totalItemsCount = useMemo(() => {
    if (!activeTab) return 0;
    if (activeTab.groups) {
      return activeTab.groups.reduce((acc, g) => acc + g.items.length, 0);
    }
    return activeTab.items?.length || 0;
  }, [activeTab]);

  const hasAnyQuestions = useMemo(() => {
    if (!activeTab) return false;
    const all = activeTab.groups
      ? activeTab.groups.flatMap((g) => g.items)
      : activeTab.items || [];
    return all.some((raw) => typeof raw !== 'string' && Boolean(raw.question));
  }, [activeTab]);

  const q = query.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    if (!activeTab?.groups) return null;
    if (!q) return activeTab.groups;
    return activeTab.groups
      .map((g) => ({
        ...g,
        items: g.items.filter((raw) => {
          const item = normalizeItem(raw);
          return (
            item.name.toLowerCase().includes(q) ||
            (item.desc && item.desc.toLowerCase().includes(q))
          );
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [activeTab?.groups, q]);

  const filteredItems = useMemo(() => {
    if (!activeTab?.items) return null;
    if (!q) return activeTab.items;
    return activeTab.items.filter((raw) => {
      const item = normalizeItem(raw);
      return (
        item.name.toLowerCase().includes(q) ||
        (item.desc && item.desc.toLowerCase().includes(q))
      );
    });
  }, [activeTab?.items, q]);

  const totalSelectedAllTabs = useMemo(
    () => tabs.reduce((acc, t) => acc + (t.selectedValues?.length || 0), 0),
    [tabs]
  );

  if (!isOpen || !activeTab) return null;

  const accentStyle = ACCENT_STYLES[activeTab.accent || 'primary'];
  const nextTab = tabs[(activeTabIndex + 1) % tabs.length];

  return createPortal(
    <Window
      title={`${title} — ${activeTab.label}`}
      isMinimized={false}
      isMaximized={isMaximized}
      snapState={snapState}
      onSnapChange={setSnapState}
      zIndex={260}
      onClose={onClose}
      onMinimize={onClose}
      onMaximize={() => setIsMaximized((m) => !m)}
      onFocus={() => {}}
      defaultWidth={defaultWidth}
      defaultHeight={defaultHeight}
    >
      <div className="flex flex-col h-full bg-[#0d1117] text-text-main select-none">
        {/* TAB BAR (ALL CLINICAL DIMENSIONS IN ONE WINDOW) */}
        <div className="px-3 py-2.5 bg-slate-950/90 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto scroller-hide shrink-0">
          {tabs.map((tab) => {
            const isTabActive = tab.id === activeTab.id;
            const tabAccent = ACCENT_STYLES[tab.accent || 'primary'];
            const count = tab.selectedValues?.length || 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  isTabActive
                    ? tabAccent.tabActive
                    : 'bg-white/[0.03] text-text-dim border-white/10 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <span>{tab.shortLabel || tab.label}</span>
                {count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[9px] font-black font-mono ${
                      isTabActive
                        ? 'bg-black/25 text-current'
                        : 'bg-primary/20 text-primary border border-primary/30'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* SUBHEADER WITH SEARCH & CLINICAL QUESTIONS TOGGLE */}
        <div className="px-4 py-3 bg-gradient-to-r from-white/[0.03] via-transparent to-transparent border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${accentStyle.badge}`}
            >
              <LayoutGrid size={15} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs sm:text-sm font-black text-white uppercase tracking-wider truncate">
                  {activeTab.label}
                </h3>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${accentStyle.badge}`}
                >
                  {activeTab.selectedValues.length} marcado(s) • {totalItemsCount} opções
                </span>
              </div>
              {activeTab.subtitle && (
                <p className="text-[11px] text-text-dim truncate mt-0.5">
                  {activeTab.subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasAnyQuestions && (
              <button
                type="button"
                onClick={() => setShowQuestions((s) => !s)}
                className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider border flex items-center gap-1.5 cursor-pointer transition-all ${
                  showQuestions
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-white/5 text-text-dim border-white/10 hover:text-white'
                }`}
              >
                <MessageCircle size={12} />
                <span>{showQuestions ? 'Ocultar Perguntas' : 'Perguntas Clínicas'}</span>
              </button>
            )}

            {activeTab.showSearch !== false && totalItemsCount > 6 && (
              <div className="relative min-w-[170px] sm:min-w-[220px]">
                <Search
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Buscar em ${activeTab.shortLabel || activeTab.label}...`}
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-text-dim/50 focus:outline-none focus:border-primary"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-text-dim hover:text-white cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* LEGEND STRIP */}
        <div className="px-4 py-1.5 bg-white/[0.02] border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[10px] text-text-dim shrink-0">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="flex items-center gap-1.5">
              <Info size={11} className="text-primary" />
              <strong>Legenda:</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className={`w-3 h-3 rounded border inline-flex items-center justify-center ${accentStyle.active}`}
              >
                <Check size={8} />
              </span>
              Selecionado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border border-white/20 bg-black/40 inline-block" />
              Clique para marcar/desmarcar
            </span>
          </div>
          <span className="font-mono text-[9px] uppercase opacity-75">
            Arraste pela barra superior ou redimensione pelas bordas • Total geral: {totalSelectedAllTabs}
          </span>
        </div>

        {/* INFOGRAPHIC MULTI-COLUMN BODY */}
        <div className="flex-1 overflow-y-auto p-4 scroller-hide">
          {filteredGroups ? (
            filteredGroups.length === 0 ? (
              <div className="text-xs text-text-dim text-center py-12">
                Nenhum item encontrado para &ldquo;{query}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 items-start">
                {filteredGroups.map((group, gIdx) => (
                  <div
                    key={`${activeTab.id}-g-${gIdx}`}
                    className="rounded-2xl bg-white/[0.02] border border-white/10 p-3 space-y-2 shadow-sm"
                  >
                    <div className="border-b border-white/[0.07] pb-2 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 text-[9.5px] font-black uppercase tracking-wider rounded-lg border ${
                            group.colorClass ||
                            'text-primary bg-primary/10 border-primary/25'
                          }`}
                        >
                          {group.label}
                        </span>
                        <span className="text-[10px] font-mono text-text-dim">
                          {group.items.length} itens
                        </span>
                      </div>
                      {group.subtitle && (
                        <p className="text-[10px] text-text-dim leading-snug">
                          {group.subtitle}
                        </p>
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
                            onClick={() => activeTab.onToggle(item.name, raw)}
                            className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                              active
                                ? accentStyle.active
                                : 'bg-black/35 text-text-main/90 border-white/[0.07] hover:border-white/25 hover:bg-white/[0.04]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-[11px] font-bold leading-snug">
                                {item.name}
                              </span>
                              <span
                                className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                                  active ? 'bg-current border-current' : 'border-white/20'
                                }`}
                              >
                                {active && (
                                  <Check size={10} className="text-black" strokeWidth={3} />
                                )}
                              </span>
                            </div>
                            {item.desc && (
                              <p className="text-[10px] opacity-75 leading-snug mt-1">
                                {item.desc}
                              </p>
                            )}
                            {showQuestions && item.question && (
                              <p className="text-[9.5px] text-cyan-300/90 italic mt-1.5 pt-1.5 border-t border-white/10 leading-snug">
                                &ldquo;{item.question}&rdquo;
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(filteredItems || []).map((raw, idx) => {
                const item = normalizeItem(raw);
                const active = isSelected(item.name);
                return (
                  <button
                    key={`${item.name}-${idx}`}
                    type="button"
                    onClick={() => activeTab.onToggle(item.name, raw)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                      active
                        ? accentStyle.active
                        : 'bg-black/35 text-text-main/90 border-white/[0.08] hover:border-white/25 hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-bold leading-snug">
                        {item.name}
                      </span>
                      <span
                        className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          active ? 'bg-current border-current' : 'border-white/20'
                        }`}
                      >
                        {active && (
                          <Check size={10} className="text-black" strokeWidth={3} />
                        )}
                      </span>
                    </div>
                    {item.desc && (
                      <p className="text-[10px] opacity-75 leading-snug">{item.desc}</p>
                    )}
                    {showQuestions && item.question && (
                      <p className="text-[9.5px] text-cyan-300/90 italic mt-1 pt-1 border-t border-white/10 leading-snug">
                        &ldquo;{item.question}&rdquo;
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* FOOTER WITH SELECTED CHIPS + NEXT TAB + CONCLUDE */}
        <div className="px-4 py-3 bg-slate-950/90 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap flex-1 min-w-0">
            {activeTab.selectedValues.length === 0 ? (
              <span className="text-[11px] text-text-dim">
                Nenhum item selecionado nesta aba ainda.
              </span>
            ) : (
              <>
                <span className="text-[10px] font-bold uppercase text-text-dim mr-1">
                  Selecionados:
                </span>
                {activeTab.selectedValues.slice(0, 6).map((val, idx) => {
                  const clean = val.split(':')[0].trim();
                  return (
                    <button
                      key={`${clean}-${idx}`}
                      type="button"
                      onClick={() => activeTab.onToggle(clean)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer hover:opacity-80 ${accentStyle.badge}`}
                      title="Clique para remover"
                    >
                      <span className="max-w-[140px] truncate">{clean}</span>
                      <X size={10} />
                    </button>
                  );
                })}
                {activeTab.selectedValues.length > 6 && (
                  <span className="text-[10px] text-text-dim font-mono">
                    +{activeTab.selectedValues.length - 6}
                  </span>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {tabs.length > 1 && nextTab && (
              <button
                type="button"
                onClick={() => onTabChange(nextTab.id)}
                className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-text-main flex items-center gap-1 cursor-pointer transition-all"
              >
                <span>Próxima: {nextTab.shortLabel || nextTab.label}</span>
                <ChevronRight size={13} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer transition-all shadow-md ${accentStyle.btn}`}
            >
              Concluir ({totalSelectedAllTabs})
            </button>
          </div>
        </div>
      </div>
    </Window>,
    document.body
  );
};
