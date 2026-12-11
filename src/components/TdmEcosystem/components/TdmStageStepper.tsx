import React from 'react';
import {
  CheckCircle2,
  Sparkles,
  BookOpen,
  ClipboardCheck,
  Stethoscope,
  ShieldAlert,
  GitBranch,
  Activity,
  Layers,
  TrendingUp,
  FileText,
  ChevronRight,
  HeartPulse
} from 'lucide-react';
import { TdmEvaluationStage, StageStatus } from '../types';
import { cn } from '../../../lib/utils';

interface TdmStageStepperProps {
  currentStage: TdmEvaluationStage;
  onSelectStage: (stage: TdmEvaluationStage) => void;
  stageStatuses: Record<TdmEvaluationStage, StageStatus>;
  completionPercentage: number;
  pendingSafetyAlertsCount: number;
}

export const TDM_STAGES_CONFIG: {
  id: TdmEvaluationStage;
  label: string;
  shortTitle: string;
  icon: any;
}[] = [
  { id: 'overview', label: 'Painel Integrativo (5 Áreas)', shortTitle: 'Painel', icon: Sparkles },
  { id: 'anamnese', label: '1. Acolhimento & Anamnese', shortTitle: 'Anamnese', icon: BookOpen },
  { id: 'phq9', label: '2. Triagem (PHQ-9 / PHQ-2)', shortTitle: 'PHQ-9', icon: ClipboardCheck },
  { id: 'entrevista', label: '3. Entrevista DSM-5-TR', shortTitle: 'DSM-5-TR', icon: Stethoscope },
  { id: 'seguranca', label: '4. Segurança & C-SSRS', shortTitle: 'Segurança', icon: ShieldAlert },
  { id: 'diferenciais', label: '5. Diferenciais & Bipolaridade', shortTitle: 'Diferenciais', icon: GitBranch },
  { id: 'funcionamento', label: '6. Funcionamento & WHODAS', shortTitle: 'WHODAS 2.0', icon: Activity },
  { id: 'psicometria', label: '7. BDI-II / EBADEP-A / GAD-7', shortTitle: 'Psicometria', icon: Layers },
  { id: 'acompanhamento', label: '8. Acompanhamento Longitudinal', shortTitle: 'Evolução', icon: TrendingUp },
  { id: 'laudo', label: '9. Documentação CFP', shortTitle: 'Laudo CFP', icon: FileText }
];

export default function TdmStageStepper({
  currentStage,
  onSelectStage,
  stageStatuses,
  completionPercentage,
  pendingSafetyAlertsCount
}: TdmStageStepperProps) {
  return (
    <div className="w-full bg-bg-card/80 backdrop-blur-md border-b border-border-subtle p-3 sm:p-4 select-none">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <HeartPulse size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">
                Ecossistema Clínico
              </span>
              <span className="text-[9px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-text-dim font-bold">
                Depressão Maior (TDM) • Adultos
              </span>
              {pendingSafetyAlertsCount > 0 && (
                <button
                  onClick={() => onSelectStage('seguranca')}
                  className="text-[9px] px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 font-black animate-pulse cursor-pointer"
                >
                  {pendingSafetyAlertsCount} alerta(s) de segurança pendente(s)
                </button>
              )}
            </div>
            <h3 className="text-xs font-black uppercase tracking-wider text-text-main">
              Avaliação Clínica, Segurança e Acompanhamento Longitudinal
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[9px] font-black uppercase tracking-wider text-text-dim block">
              Progresso do Percurso
            </span>
            <span className="text-xs font-mono font-bold text-indigo-400">
              {completionPercentage}% Concluído
            </span>
          </div>
          <div className="w-32 h-2 rounded-full bg-white/5 border border-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-sky-400 transition-all duration-500 rounded-full"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto scroller-hide pb-1 scroll-smooth">
        {TDM_STAGES_CONFIG.map((stage, idx) => {
          const Icon = stage.icon;
          const status = stageStatuses[stage.id] || 'pending';
          const isActive = currentStage === stage.id;
          const isDone = status === 'completed';
          const isInProgress = status === 'in_progress';
          const isSafetyAlert = stage.id === 'seguranca' && pendingSafetyAlertsCount > 0;

          return (
            <React.Fragment key={stage.id}>
              <button
                onClick={() => onSelectStage(stage.id)}
                className={cn(
                  'flex items-center gap-1.5 py-2 px-2.5 rounded-xl border text-[10px] font-bold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer shrink-0',
                  isActive
                    ? isSafetyAlert
                      ? 'bg-rose-500 text-white border-rose-400 shadow-md shadow-rose-500/20 font-black'
                      : 'bg-indigo-500 text-white border-indigo-400 shadow-md shadow-indigo-500/20 font-black'
                    : isSafetyAlert
                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/40 hover:bg-rose-500/25'
                    : isDone
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                    : isInProgress
                    ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/20'
                    : 'bg-white/[0.02] text-text-dim border-white/[0.06] hover:bg-white/[0.05] hover:text-text-main'
                )}
              >
                <div className="w-4 h-4 rounded-full flex items-center justify-center shrink-0">
                  {isDone && !isActive && !isSafetyAlert ? (
                    <CheckCircle2 size={13} className="text-emerald-400" />
                  ) : (
                    <Icon size={12} />
                  )}
                </div>
                <span>{stage.shortTitle}</span>
              </button>
              {idx < TDM_STAGES_CONFIG.length - 1 && (
                <ChevronRight size={10} className="text-text-dim/30 shrink-0 hidden sm:block" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
