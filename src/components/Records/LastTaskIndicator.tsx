import React, { useEffect, useState, useCallback } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  History,
  ListChecks,
} from 'lucide-react';
import { tdahEcosystemDbWrapper } from '../TdahEcosystem/lib/ecosystemDbWrapper';
import { tdmEcosystemDbWrapper } from '../TdmEcosystem/lib/tdmDbWrapper';
import { thpEcosystemDbWrapper } from '../ThpEcosystem/lib/thpEcosystemDbWrapper';
import { computeThpProgress } from '../ThpEcosystem/types';
import { HP_TOOLS_CONFIG } from '../HpTrainingTools/hpToolsConfig';
import { cn } from '../../lib/utils';

export interface DetectedTaskStatus {
  id: string;
  label: string;
  category: 'Escala' | 'Ecossistema' | 'Habilidade (THP)' | 'Ferramenta / Registro';
  status: 'completed' | 'in_progress';
  updatedAt: number;
  dateLabel: string;
  progressPct: number;
  progressText: string;
  missingDetails: string[];
  toolId?: string;
  timelineEvent?: any;
}

interface LastTaskIndicatorProps {
  patientId: string;
  timelineEvents: any[];
  onOpenTool?: (toolId: string, patientId?: string | null) => void;
  onSelectEvent?: (event: any) => void;
}

const SCALE_DRAFTS_CONFIG = [
  { key: 'ihp_pr', toolId: 'ihp-pr-digital', label: 'IHP-PR Digital (10 HPs)', total: 172 },
  { key: 'ysq_s3', toolId: 'ysq-smart-ai', label: 'YSQ-S3 (Esquemas de Young)', total: 90 },
  { key: 'ihs', toolId: 'ihs-digital', label: 'IHS-Del-Prette (Habilidades Sociais)', total: 38 },
  { key: 'tdah_asrs18', toolId: 'tdah-asrs18', label: 'ASRS-18 (Triagem TDAH)', total: 18 },
];

const TDAH_STAGE_LABELS: { key: string; label: string }[] = [
  { key: 'asrs18', label: 'ASRS-18' },
  { key: 'anamnese', label: 'Anamnese (<12 anos)' },
  { key: 'etdah', label: 'ETDAH-AD' },
  { key: 'epf', label: 'EPF-TDAH' },
  { key: 'bdefs', label: 'BDEFS (Barkley)' },
  { key: 'heterorrelato', label: 'Heterorrelato' },
  { key: 'diferenciais', label: 'Matriz Diferencial' },
  { key: 'laudo', label: 'Laudo Integrativo CFP' },
];

const TDM_STAGE_LABELS: { key: string; label: string }[] = [
  { key: 'anamnese', label: 'Acolhimento & Remoto' },
  { key: 'phq9', label: 'PHQ-9 / PHQ-2' },
  { key: 'entrevista', label: 'Entrevista DSM-5-TR' },
  { key: 'seguranca', label: 'Segurança & C-SSRS' },
  { key: 'diferenciais', label: 'Diferenciais & Bipolaridade' },
  { key: 'funcionamento', label: 'WHODAS 2.0' },
  { key: 'psicometria', label: 'Psicometria (BDI-II/EBADEP/GAD-7)' },
  { key: 'laudo', label: 'Evolução & Laudo CFP' },
];

function formatRelativeTime(ts: number): string {
  if (!ts || Number.isNaN(ts)) return 'Recente';
  const d = new Date(ts);
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function mapEventTypeToToolId(type: string): string | undefined {
  switch (type) {
    case 'ysq': return 'ysq-smart-ai';
    case 'ihs': return 'ihs-digital';
    case 'ihp_pr': return 'ihp-pr-digital';
    case 'tdah': return 'tdah-asrs18';
    case 'tdah-ecosystem': return 'tdah-ecosystem';
    case 'tdm-ecosystem': return 'tdm-ecosystem';
    case 'thp-ecosystem': return 'thp-ecosystem';
    case 'pci': return 'plano-clinico-integrado';
    case 'dfc': return 'dfc-assistido';
    case 'rid': return 'rid-inteligente';
    case 'linha_vida': return 'linha-vida';
    case 'psidiagnostic': return 'psidiagnostic-pro';
    case 'thp': return 'thp-training';
    case 'psicometrik': return 'biblioteca-avaliacao';
    default: return undefined;
  }
}

export const LastTaskIndicator: React.FC<LastTaskIndicatorProps> = ({
  patientId,
  timelineEvents,
  onOpenTool,
  onSelectEvent,
}) => {
  const [tasks, setTasks] = useState<DetectedTaskStatus[]>([]);

  const scanPatientTasks = useCallback(async () => {
    if (!patientId) {
      setTasks([]);
      return;
    }

    const found: DetectedTaskStatus[] = [];

    // 1. In-progress Scale Drafts (localStorage)
    for (const cfg of SCALE_DRAFTS_CONFIG) {
      try {
        const raw = localStorage.getItem(`cortex_scale_draft_${cfg.key}_${patientId}`);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        const answers = parsed?.answers || {};
        const answeredCount = Object.keys(answers).length;
        if (answeredCount === 0) continue;

        const missingNums: number[] = [];
        for (let i = 1; i <= cfg.total; i++) {
          if (answers[i] === undefined && answers[String(i)] === undefined) {
            missingNums.push(i);
          }
        }
        const pct = Math.round((answeredCount / cfg.total) * 100);
        const updatedAt = parsed.updatedAt || Date.now();
        const isDone = missingNums.length === 0;
        const previewMissing = missingNums.slice(0, 8).map((n) => `#${n}`).join(', ');
        const missingMsg = isDone
          ? ['Todas as questões marcadas — falta apenas clicar em Finalizar/Salvar no prontuário.']
          : [
              `Faltam ${missingNums.length} questão(ões): ${previewMissing}${
                missingNums.length > 8 ? ` e mais ${missingNums.length - 8}` : ''
              }`,
            ];

        found.push({
          id: `draft-${cfg.key}`,
          label: cfg.label,
          category: 'Escala',
          status: 'in_progress',
          updatedAt,
          dateLabel: parsed.savedAt ? `Rascunho salvo às ${parsed.savedAt}` : formatRelativeTime(updatedAt),
          progressPct: pct,
          progressText: `${answeredCount}/${cfg.total} questões (${pct}%)`,
          missingDetails: missingMsg,
          toolId: cfg.toolId,
        });
      } catch {
        // ignore parse errors
      }
    }

    // 2. Ecossistema TDAH
    try {
      const tdah = await tdahEcosystemDbWrapper.getAssessment(patientId);
      if (tdah) {
        const statuses = tdah.stageStatuses || ({} as Record<string, string>);
        const completed = TDAH_STAGE_LABELS.filter((s) => statuses[s.key] === 'completed');
        const pending = TDAH_STAGE_LABELS.filter((s) => statuses[s.key] !== 'completed');
        if (completed.length > 0 || tdah.updatedAt) {
          const ts = tdah.updatedAt ? new Date(tdah.updatedAt).getTime() : 0;
          const pct = Math.round((completed.length / TDAH_STAGE_LABELS.length) * 100);
          found.push({
            id: 'eco-tdah',
            label: 'Ecossistema TDAH Adulto',
            category: 'Ecossistema',
            status: pending.length === 0 ? 'completed' : 'in_progress',
            updatedAt: ts,
            dateLabel: formatRelativeTime(ts),
            progressPct: pct,
            progressText: `${completed.length}/${TDAH_STAGE_LABELS.length} etapas (${pct}%)`,
            missingDetails: pending.map((p) => p.label),
            toolId: 'tdah-ecosystem',
          });
        }
      }
    } catch {
      // ignore
    }

    // 3. Ecossistema TDM (Depressão Maior)
    try {
      const tdm = await tdmEcosystemDbWrapper.getAssessment(patientId);
      if (tdm) {
        const statuses = tdm.stageStatuses || ({} as Record<string, string>);
        const completed = TDM_STAGE_LABELS.filter((s) => statuses[s.key] === 'completed');
        const pending = TDM_STAGE_LABELS.filter((s) => statuses[s.key] !== 'completed');
        if (completed.length > 0 || tdm.updatedAt) {
          const ts = tdm.updatedAt ? new Date(tdm.updatedAt).getTime() : 0;
          const pct = Math.round((completed.length / TDM_STAGE_LABELS.length) * 100);
          found.push({
            id: 'eco-tdm',
            label: 'Ecossistema Depressão Maior (TDM)',
            category: 'Ecossistema',
            status: pending.length === 0 ? 'completed' : 'in_progress',
            updatedAt: ts,
            dateLabel: formatRelativeTime(ts),
            progressPct: pct,
            progressText: `${completed.length}/${TDM_STAGE_LABELS.length} módulos (${pct}%)`,
            missingDetails: pending.map((p) => p.label),
            toolId: 'tdm-ecosystem',
          });
        }
      }
    } catch {
      // ignore
    }

    // 3b. Ecossistema THP — Trilha Terapêutica
    try {
      const thpEco = await thpEcosystemDbWrapper.getAssessment(patientId);
      if (thpEco) {
        const prog = computeThpProgress(thpEco);
        const pendingLabels = prog.activeStepIds
          .filter((id) => thpEco.steps[id]?.status !== 'completed')
          .map((id) => thpEco.steps[id]?.label || id);
        if (prog.completedCount > 0 || prog.inProgressCount > 0 || thpEco.updatedAt) {
          const ts = thpEco.updatedAt ? new Date(thpEco.updatedAt).getTime() : 0;
          found.push({
            id: 'eco-thp',
            label: 'Ecossistema THP (Trilha Terapêutica)',
            category: 'Ecossistema',
            status: pendingLabels.length === 0 ? 'completed' : 'in_progress',
            updatedAt: ts,
            dateLabel: formatRelativeTime(ts),
            progressPct: prog.percentage,
            progressText: `${prog.completedCount}/${prog.totalCount} etapas (${prog.percentage}%)`,
            missingDetails: pendingLabels,
            toolId: 'thp-ecosystem',
          });
        }
      }
    } catch {
      // ignore
    }

    // 4. 10 Ecossistemas HP (THP)
    for (const hp of Object.values(HP_TOOLS_CONFIG)) {
      try {
        const raw = localStorage.getItem(`cortex_hp_ecosystem_${hp.id}_${patientId}`);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!parsed) continue;
        const missing: string[] = [];
        if (!parsed.selectedValues?.length && !parsed.motivationContract?.trim()) missing.push('Etapa 1: Motivação');
        if (!parsed.baselineAnswers || Object.keys(parsed.baselineAnswers).length === 0) missing.push('Etapa 2: Autoconhecimento/Baseline');
        if (!parsed.customRestructuring?.length && !parsed.mentorshipModels?.trim()) missing.push('Etapa 3: Reestruturação');
        if (!parsed.fichaResponses || Object.keys(parsed.fichaResponses).length === 0) missing.push('Etapa 4: Imersão/Fichas');
        if (!parsed.logs?.length && !parsed.rolePlayFeedbackNotes?.trim()) missing.push('Etapa 5: Reversão/Exposição');
        const refChecked = Object.values(parsed.refinementChecked || {}).filter(Boolean).length;
        if (refChecked === 0) missing.push('Etapa 6: Refinamento');

        const doneSteps = 6 - missing.length;
        if (doneSteps === 0) continue;
        const pct = Math.round((doneSteps / 6) * 100);
        const ts = parsed.savedAt ? new Date(parsed.savedAt).getTime() : 0;

        found.push({
          id: `hp-${hp.id}`,
          label: `HP ${hp.number}: ${hp.shortTitle}`,
          category: 'Habilidade (THP)',
          status: missing.length === 0 ? 'completed' : 'in_progress',
          updatedAt: ts,
          dateLabel: ts ? formatRelativeTime(ts) : 'Em andamento',
          progressPct: pct,
          progressText: `${doneSteps}/6 etapas PDP (${pct}%)`,
          missingDetails: missing,
          toolId: hp.id,
        });
      } catch {
        // ignore
      }
    }

    // 5. Most recent saved clinical event in Timeline
    const clinicalEvents = timelineEvents.filter(
      (e) => e.type !== 'appointment' && e.type !== 'attachment'
    );
    if (clinicalEvents.length > 0) {
      const latest = clinicalEvents[0];
      const ts = latest.timestamp || (latest.data ? new Date(latest.data).getTime() : 0);
      const rawContent = String(latest.textoHtml || latest.content || latest.rawEntry?.textoHtml || '');
      const hasAiGap = rawContent.includes('Não foi possível gerar a análise');
      found.push({
        id: `timeline-${latest.id || ts}`,
        label: latest.title || 'Registro Clínico',
        category: 'Ferramenta / Registro',
        status: hasAiGap ? 'in_progress' : 'completed',
        updatedAt: ts,
        dateLabel: formatRelativeTime(ts),
        progressPct: hasAiGap ? 85 : 100,
        progressText: hasAiGap ? 'Salvo (síntese IA pendente)' : 'Concluída e salva no prontuário',
        missingDetails: hasAiGap ? ['Gerar/refazer análise clínica assistida por IA'] : [],
        toolId: mapEventTypeToToolId(latest.type),
        timelineEvent: latest,
      });
    }

    found.sort((a, b) => b.updatedAt - a.updatedAt);
    setTasks(found);
  }, [patientId, timelineEvents]);

  useEffect(() => {
    scanPatientTasks();
    const refresh = () => scanPatientTasks();
    window.addEventListener('cortex-tdah-ecosystem-updated', refresh);
    window.addEventListener('cortex-tdm-ecosystem-updated', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('cortex-tdah-ecosystem-updated', refresh);
      window.removeEventListener('cortex-tdm-ecosystem-updated', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [scanPatientTasks]);

  if (tasks.length === 0) {
    return (
      <div className="mb-6 rounded-2xl bg-bg-sidebar/40 border border-border-subtle px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-text-dim shrink-0">
            <History size={15} />
          </div>
          <div>
            <span className="text-[9px] font-black uppercase tracking-widest text-text-dim block">
              Última Tarefa Realizada
            </span>
            <p className="text-xs text-text-dim">
              Nenhuma escala, ferramenta ou recurso registrado para este paciente ainda.
            </p>
          </div>
        </div>
        {onOpenTool && (
          <button
            type="button"
            onClick={() => onOpenTool('ihp-pr-digital', patientId)}
            className="px-3 py-1.5 rounded-xl bg-primary/15 hover:bg-primary/25 border border-primary/30 text-[10px] font-black uppercase tracking-wider text-primary cursor-pointer"
          >
            Iniciar Avaliação
          </button>
        )}
      </div>
    );
  }

  const latestTask = tasks[0];
  const otherPending = tasks.slice(1).filter((t) => t.status === 'in_progress');
  const isCompleted = latestTask.status === 'completed';

  return (
    <div
      className={cn(
        'mb-6 rounded-2xl border p-4 space-y-3 transition-all shadow-sm',
        isCompleted
          ? 'bg-emerald-500/[0.06] border-emerald-500/30'
          : 'bg-amber-500/[0.07] border-amber-500/35'
      )}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left: Status Icon + Task Info */}
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={cn(
              'w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5',
              isCompleted
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                : 'bg-amber-500/15 border-amber-500/35 text-amber-400'
            )}
          >
            {isCompleted ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[9px] font-black uppercase tracking-widest text-text-dim flex items-center gap-1">
                <Clock size={10} /> Última Tarefa Realizada
              </span>
              <span
                className={cn(
                  'px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border',
                  isCompleted
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/35'
                )}
              >
                {isCompleted ? 'Concluída' : 'Incompleta / Em andamento'}
              </span>
              <span className="text-[10px] font-mono text-text-dim">
                {latestTask.category} • {latestTask.dateLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <h4 className="text-sm font-black text-text-main truncate">
                {latestTask.label}
              </h4>
              <span className="text-[11px] font-bold text-text-dim">
                {latestTask.progressText}
              </span>
            </div>

            {/* Missing details */}
            {latestTask.missingDetails.length > 0 && (
              <div className="text-[11px] text-amber-200/95 leading-snug pt-0.5">
                <strong className="text-amber-300 uppercase text-[10px] tracking-wider mr-1.5">
                  O que faltou concluir:
                </strong>
                {latestTask.missingDetails.join(' • ')}
              </div>
            )}
          </div>
        </div>

        {/* Right: Quick Action Button */}
        <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
          {latestTask.timelineEvent && onSelectEvent && (
            <button
              type="button"
              onClick={() => onSelectEvent(latestTask.timelineEvent)}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Eye size={12} /> Ver Registro
            </button>
          )}
          {latestTask.toolId && onOpenTool && (
            <button
              type="button"
              onClick={() => onOpenTool(latestTask.toolId!, patientId)}
              className={cn(
                'px-3.5 py-2 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all',
                isCompleted
                  ? 'bg-bg-card hover:bg-primary/15 border-border-subtle hover:border-primary/40 text-text-main hover:text-primary'
                  : 'bg-amber-500 hover:bg-amber-400 border-amber-400 text-slate-950 shadow-sm'
              )}
            >
              <ExternalLink size={12} />
              {isCompleted ? 'Reabrir Ferramenta' : 'Continuar Tarefa'}
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar when in progress */}
      {!isCompleted && (
        <div className="h-1.5 w-full bg-black/30 rounded-full overflow-hidden border border-white/5">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full transition-all duration-300"
            style={{ width: `${Math.max(4, latestTask.progressPct)}%` }}
          />
        </div>
      )}

      {/* Other Open Pending Tasks Strip */}
      {otherPending.length > 0 && (
        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-text-dim flex items-center gap-1">
            <ListChecks size={12} className="text-amber-400" />
            Outras pendências abertas ({otherPending.length}):
          </span>
          {otherPending.slice(0, 4).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => p.toolId && onOpenTool?.(p.toolId, patientId)}
              className="px-2.5 py-1 rounded-lg bg-bg-deep/80 hover:bg-amber-500/15 border border-amber-500/25 text-[10px] font-bold text-amber-200 hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors"
              title={`Falta concluir: ${p.missingDetails.join(', ')}`}
            >
              <span>{p.label}</span>
              <span className="font-mono text-amber-400">({p.progressPct}%)</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
