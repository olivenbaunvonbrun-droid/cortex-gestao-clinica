import React, { useState, useMemo } from 'react';
import { Check, Search, ChevronDown, ChevronUp } from 'lucide-react';

export interface SelectionBoardItem {
  name: string;
  desc?: string;
  question?: string;
}

export interface SelectionBoardGroup {
  label: string;
  colorClass?: string;
  items: (string | SelectionBoardItem)[];
}

interface UnifiedSelectionBoardProps {
  title?: string;
  groups?: SelectionBoardGroup[];
  items?: (string | SelectionBoardItem)[];
  selectedValues: string[];
  onToggle: (name: string, rawItem?: any) => void;
  accent?: 'primary' | 'amber' | 'emerald' | 'rose' | 'cyan';
  defaultExpanded?: boolean;
  showSearch?: boolean;
  maxHeightClass?: string;
  compact?: boolean;
}

const ACCENT_STYLES: Record<NonNullable<UnifiedSelectionBoardProps['accent']>, { active: string; badge: string }> = {
  primary: {
    active: 'bg-primary/20 text-primary border-primary/60 shadow-sm',
    badge: 'bg-primary/15 text-primary border-primary/30'
  },
  amber: {
    active: 'bg-amber-500/20 text-amber-300 border-amber-400/70 shadow-sm',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
  },
  emerald: {
    active: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/70 shadow-sm',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
  },
  rose: {
    active: 'bg-rose-500/20 text-rose-300 border-rose-400/70 shadow-sm',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
  },
  cyan: {
    active: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/70 shadow-sm',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
  }
};

function normalizeItem(it: string | SelectionBoardItem): SelectionBoardItem {
  if (typeof it === 'string') return { name: it };
  return it;
}

export const UnifiedSelectionBoard: React.FC<UnifiedSelectionBoardProps> = ({
  title,
  groups,
  items,
  selectedValues,
  onToggle,
  accent = 'primary',
  defaultExpanded = true,
  showSearch = true,
  maxHeightClass = 'max-h-64',
  compact = false
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [query, setQuery] = useState('');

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

  return (
    <div className="w-full rounded-2xl bg-bg-card/60 border border-border-subtle/80 overflow-hidden">
      {/* Board Header */}
      <div className="px-3 py-2 bg-bg-sidebar/60 border-b border-border-subtle/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded(e => !e)}
            className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-text-main hover:text-primary transition-colors cursor-pointer"
          >
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            <span>{title || 'Quadro Único de Seleção Rápida'}</span>
          </button>
          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md border ${accentStyle.badge}`}>
            {selectedValues.length} marcado(s)
          </span>
        </div>

        {expanded && showSearch && totalItemsCount > 10 && (
          <div className="relative flex-1 min-w-[140px] max-w-[220px]">
            <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-dim" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrar quadro..."
              className="w-full pl-7 pr-2 py-1 rounded-lg bg-bg-deep border border-border-subtle text-[10px] text-text-main placeholder:text-text-dim/50 focus:outline-none focus:border-primary"
            />
          </div>
        )}
      </div>

      {/* Board Body: all options visible at once */}
      {expanded && (
        <div className={`p-2.5 ${maxHeightClass} overflow-y-auto space-y-2.5 scroller-hide`}>
          {filteredGroups ? (
            filteredGroups.length === 0 ? (
              <div className="text-[10px] text-text-dim text-center py-3">Nenhum item encontrado para "{query}".</div>
            ) : (
              filteredGroups.map((group, gIdx) => (
                <div key={gIdx} className="space-y-1.5 pb-2 border-b border-border-subtle/30 last:border-0 last:pb-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 text-[8.5px] font-black uppercase tracking-wider rounded border ${
                        group.colorClass || 'text-primary bg-primary/10 border-primary/20'
                      }`}
                    >
                      {group.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((raw, idx) => {
                      const item = normalizeItem(raw);
                      const active = isSelected(item.name);
                      const tooltip = [item.desc, item.question ? `Pergunta: "${item.question}"` : '']
                        .filter(Boolean)
                        .join(' — ');
                      return (
                        <button
                          key={`${item.name}-${idx}`}
                          type="button"
                          title={tooltip || item.name}
                          onClick={() => onToggle(item.name, raw)}
                          className={`inline-flex items-center gap-1 ${
                            compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1 text-[10.5px]'
                          } rounded-lg border font-bold transition-all cursor-pointer text-left ${
                            active
                              ? accentStyle.active
                              : 'bg-bg-deep/80 text-text-main/85 border-border-subtle/70 hover:border-primary/40 hover:text-text-main'
                          }`}
                        >
                          {active && <Check size={10} className="shrink-0" />}
                          <span>{item.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {(filteredItems || []).map((raw, idx) => {
                const item = normalizeItem(raw);
                const active = isSelected(item.name);
                const tooltip = [item.desc, item.question ? `Pergunta: "${item.question}"` : '']
                  .filter(Boolean)
                  .join(' — ');
                return (
                  <button
                    key={`${item.name}-${idx}`}
                    type="button"
                    title={tooltip || item.name}
                    onClick={() => onToggle(item.name, raw)}
                    className={`inline-flex items-center gap-1 ${
                      compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1 text-[10.5px]'
                    } rounded-lg border font-bold transition-all cursor-pointer text-left ${
                      active
                        ? accentStyle.active
                        : 'bg-bg-deep/80 text-text-main/85 border-border-subtle/70 hover:border-primary/40 hover:text-text-main'
                    }`}
                  >
                    {active && <Check size={10} className="shrink-0" />}
                    <span>{item.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
