import React, { useState, useMemo } from 'react';
import { LayoutGrid } from 'lucide-react';
import { ClinicalBoardWindow } from './ClinicalBoardWindow';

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

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const handleClose = () => {
    if (isControlled) {
      onClose?.();
    } else {
      setInternalOpen(false);
    }
  };

  const accentStyle = ACCENT_STYLES[accent];

  const totalItemsCount = useMemo(() => {
    if (groups) return groups.reduce((acc, g) => acc + g.items.length, 0);
    return items?.length || 0;
  }, [groups, items]);

  if (totalItemsCount === 0) return null;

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
      <ClinicalBoardWindow
        isOpen={open}
        onClose={handleClose}
        title={title || 'Quadro Infográfico de Seleção Rápida'}
        activeTabId="single"
        onTabChange={() => {}}
        tabs={[
          {
            id: 'single',
            label: title || 'Opções Disponíveis',
            subtitle,
            accent,
            groups,
            items,
            selectedValues,
            onToggle,
            showSearch,
          },
        ]}
      />
    </>
  );
};
