import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Cloud, RotateCcw, ArrowDownCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';

export function useScaleAutoSave<T extends Record<string, any>>(
  scaleKey: string,
  patientId: string,
  answers: T,
  setAnswers: React.Dispatch<React.SetStateAction<T>>
) {
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const isHydratingRef = useRef(false);
  const storageKey = patientId ? `cortex_scale_draft_${scaleKey}_${patientId}` : '';

  // Hydrate draft when patientId changes
  useEffect(() => {
    if (!storageKey) {
      setLastSavedAt(null);
      return;
    }
    isHydratingRef.current = true;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.answers && Object.keys(parsed.answers).length > 0) {
          setAnswers(parsed.answers);
          setLastSavedAt(parsed.savedAt || null);
          toast.success(
            `Progresso salvo restaurado (${Object.keys(parsed.answers).length} resposta(s)).`,
            { id: `restore-${storageKey}`, duration: 3000 }
          );
        } else {
          setAnswers({} as T);
          setLastSavedAt(null);
        }
      } else {
        setAnswers({} as T);
        setLastSavedAt(null);
      }
    } catch {
      setAnswers({} as T);
      setLastSavedAt(null);
    } finally {
      setTimeout(() => {
        isHydratingRef.current = false;
      }, 60);
    }
  }, [storageKey]);

  // Auto-save whenever answers change
  useEffect(() => {
    if (!storageKey || isHydratingRef.current) return;
    const count = Object.keys(answers || {}).length;
    if (count === 0) {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // ignore storage errors
      }
      setLastSavedAt(null);
      return;
    }
    const nowStr = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ answers, savedAt: nowStr, updatedAt: Date.now() })
      );
      setLastSavedAt(nowStr);
    } catch {
      // ignore quota errors
    }
  }, [answers, storageKey]);

  const clearDraft = () => {
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // ignore
      }
    }
    setAnswers({} as T);
    setLastSavedAt(null);
  };

  return { lastSavedAt, clearDraft };
}

export function scrollToScaleQuestion(
  domPrefix: string,
  questionId: number | string,
  onHighlight?: (id: number | string) => void
) {
  const el = document.getElementById(`${domPrefix}-${questionId}`);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    onHighlight?.(questionId);
  }
}

interface MissingQuestionsPanelProps {
  totalQuestions: number;
  missingIds: (number | string)[];
  lastSavedAt: string | null;
  onJumpToQuestion: (id: number | string) => void;
  onClearDraft?: () => void;
  answeredCount: number;
}

export const MissingQuestionsPanel: React.FC<MissingQuestionsPanelProps> = ({
  totalQuestions,
  missingIds,
  lastSavedAt,
  onJumpToQuestion,
  onClearDraft,
  answeredCount,
}) => {
  const isComplete = missingIds.length === 0 && answeredCount >= totalQuestions;

  return (
    <div className="space-y-3 border-t border-border-subtle pt-5">
      {/* Auto-save indicator */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-bg-card border border-border-subtle text-[10px]">
        <span className="flex items-center gap-1.5 text-emerald-400 font-bold truncate">
          <Cloud size={12} className="shrink-0" />
          {lastSavedAt ? `Salvo às ${lastSavedAt}` : 'Auto-save ativo'}
        </span>
        {answeredCount > 0 && onClearDraft && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Limpar todas as respostas em andamento deste rascunho?')) {
                onClearDraft();
                toast.success('Rascunho limpo.');
              }
            }}
            className="text-text-dim hover:text-rose-400 flex items-center gap-1 font-bold cursor-pointer shrink-0"
            title="Limpar respostas em andamento"
          >
            <RotateCcw size={10} /> Limpar
          </button>
        )}
      </div>

      {/* Missing Questions Detector */}
      {isComplete ? (
        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-[10px] font-bold text-emerald-300">
          <CheckCircle2 size={14} className="shrink-0" />
          <span>Todas as {totalQuestions} questões respondidas!</span>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-amber-500/[0.08] border border-amber-500/30 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <AlertCircle size={13} className="shrink-0" />
              Pendentes ({missingIds.length})
            </span>
            <button
              type="button"
              onClick={() => onJumpToQuestion(missingIds[0])}
              className="text-[9px] font-black uppercase tracking-wider text-amber-200 hover:text-white flex items-center gap-1 bg-amber-500/20 hover:bg-amber-500/30 px-2 py-0.5 rounded-lg border border-amber-500/35 cursor-pointer transition-colors"
            >
              <ArrowDownCircle size={10} /> Ir p/ #{missingIds[0]}
            </button>
          </div>

          <p className="text-[10px] text-text-dim leading-snug">
            Clique no número da questão para rolar até ela:
          </p>

          <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto scroller-hide pr-0.5">
            {missingIds.slice(0, 40).map((id) => (
              <button
                key={String(id)}
                type="button"
                onClick={() => onJumpToQuestion(id)}
                className="px-1.5 py-0.5 rounded-md bg-bg-deep hover:bg-amber-500/25 border border-amber-500/30 text-[10px] font-mono font-bold text-amber-300 hover:text-white transition-colors cursor-pointer"
                title={`Ir para a questão #${id}`}
              >
                #{id}
              </button>
            ))}
            {missingIds.length > 40 && (
              <span className="text-[9px] font-mono text-text-dim px-1 py-0.5">
                +{missingIds.length - 40} outras
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
