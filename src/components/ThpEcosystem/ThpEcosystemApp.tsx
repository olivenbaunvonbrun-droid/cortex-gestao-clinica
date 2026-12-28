import React, { useState, useEffect, useMemo, useRef, useCallback, Suspense } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Download,
  GitBranch,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { db } from '../../lib/db';
import { cn } from '../../lib/utils';
import {
  ThpEcosystemAssessment,
  ThpPathwayDecision,
  ThpStepStatus,
  computeThpProgress,
  createDefaultStepRecord,
  createEmptyThpAssessment,
} from './types';
import { thpEcosystemDbWrapper } from './lib/thpEcosystemDbWrapper';
import { exportThpEcosystemFullReport } from './utils/export';

// Lazy-load the REAL Cortex tools embedded inside each trail step
const RidInteligenteApp = React.lazy(() => import('../RidInteligente/RidInteligenteApp'));
const IhsDigitalApp = React.lazy(() => import('../IhsDigital/IhsDigitalApp'));
const YsqSmartAiApp = React.lazy(() => import('../YsqSmartAi/YsqSmartAiApp'));
const IhpPrDigitalApp = React.lazy(() => import('../IhpPrDigital/IhpPrDigitalApp'));
const LinhaVidaApp = React.lazy(() => import('../LinhaVida/LinhaVidaApp'));
const PlanoClinicoIntegradoApp = React.lazy(() => import('../PlanoClinicoIntegrado/PlanoClinicoIntegradoApp'));
const PsidiagnosticProApp = React.lazy(() => import('../PsidiagnosticPro/PsidiagnosticProApp'));
const BibliotecaAvaliacaoApp = React.lazy(() => import('../BibliotecaAvaliacao/BibliotecaAvaliacaoApp'));

interface ThpEcosystemAppProps {
  activePatientId?: string | null;
  lockPatient?: boolean;
  userId?: string;
  openTool?: (toolId: string, patientId?: string | null) => void;
  onClose?: () => void;
}

function calcAge(birthDate?: string): string {
  if (!birthDate) return '';
  const dob = new Date(birthDate);
  if (Number.isNaN(dob.getTime())) return '';
  const age = Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
  return age >= 0 && age < 130 ? `${age} anos` : '';
}

const PHASE_LABELS: Record<1 | 2 | 3 | 4, { title: string; color: string; dot: string }> = {
  1: { title: 'Fase 1 • Coleta Diária (RIDs)', color: 'text-sky-400', dot: 'bg-sky-400' },
  2: { title: 'Fase 2 • Psicometria & Biografia', color: 'text-indigo-400', dot: 'bg-indigo-400' },
  3: { title: 'Fase 3 • Formulação & Diagnóstico', color: 'text-amber-400', dot: 'bg-amber-400' },
  4: { title: 'Fase 4 • Intervenção (PDP / PME)', color: 'text-emerald-400', dot: 'bg-emerald-400' },
};

function EmbeddedToolLoader({ label }: { label: string }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-slate-400 bg-[#0b0e14]">
      <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
      <span className="text-xs font-bold uppercase tracking-widest">Carregando {label}...</span>
    </div>
  );
}

export default function ThpEcosystemApp({
  activePatientId,
  lockPatient = false,
  userId,
  onClose,
}: ThpEcosystemAppProps) {
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    activePatientId ? String(activePatientId) : ''
  );
  const [activeView, setActiveView] = useState<'overview' | string>('overview');
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [autoSaveState, setAutoSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [lastSavedTime, setLastSavedTime] = useState<string>('');

  const [settings, setSettings] = useState({
    professionalName: 'Psicólogo(a)',
    professionalCRP: '',
    professionalLogo: '',
    professionalSignature: '',
  });

  const [assessment, setAssessment] = useState<ThpEcosystemAssessment>(() =>
    createEmptyThpAssessment(selectedPatientId, {
      professionalName: 'Psicólogo(a)',
      professionalCRP: '',
    })
  );

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingFlushRef = useRef<ThpEcosystemAssessment | null>(null);

  const flushPendingSave = useCallback(
    async (override?: ThpEcosystemAssessment) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      const target = override || pendingFlushRef.current;
      if (!target || !target.patientId) return;
      pendingFlushRef.current = null;
      setAutoSaveState('saving');
      try {
        await thpEcosystemDbWrapper.saveDraftLocally(target, userId);
        setAutoSaveState('saved');
        setLastSavedTime(
          new Date().toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      } catch {
        setAutoSaveState('idle');
      }
    },
    [userId]
  );

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (pendingFlushRef.current && pendingFlushRef.current.patientId) {
        thpEcosystemDbWrapper.saveDraftLocally(pendingFlushRef.current, userId).catch(() => {});
      }
    };
  }, [userId]);

  useEffect(() => {
    db.settings
      .toArray()
      .then((items) => {
        const s: Record<string, any> = {};
        items.forEach((item) => {
          s[item.key] = item.value;
        });
        setSettings({
          professionalName:
            s.appTitle && s.appTitle !== 'Sistema de Gestão para Psicólogos'
              ? s.appTitle
              : 'Psicólogo(a)',
          professionalCRP: s.psychCrp || '',
          professionalLogo: s.appLogo || '',
          professionalSignature: s.psychSignature || '',
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    db.pacientes
      .toArray()
      .then((list) => {
        setPatients(list.filter((p) => p.status !== 'inativo' || String(p.id) === String(activePatientId)));
      })
      .catch(() => {});
  }, [activePatientId]);

  useEffect(() => {
    if (activePatientId) {
      setSelectedPatientId(String(activePatientId));
    }
  }, [activePatientId]);

  const scheduleAutoSave = useCallback(
    (next: ThpEcosystemAssessment) => {
      if (!next.patientId) return;
      thpEcosystemDbWrapper.saveLocalCacheSync(next);
      pendingFlushRef.current = next;
      setAutoSaveState('saving');
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        flushPendingSave(next);
      }, 650);
    },
    [flushPendingSave]
  );

  const updateAssessment = useCallback(
    (updater: (prev: ThpEcosystemAssessment) => ThpEcosystemAssessment) => {
      setAssessment((prev) => {
        const next = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        scheduleAutoSave(next);
        return next;
      });
    },
    [scheduleAutoSave]
  );

  const loadAndSyncPatient = useCallback(
    async (pid: string, showToast = false) => {
      if (!pid) {
        setAssessment(createEmptyThpAssessment('', settings));
        return;
      }
      setIsSyncing(true);
      try {
        const pat = await db.pacientes.get(pid);
        const existing = await thpEcosystemDbWrapper.getAssessment(pid);
        const base = existing || createEmptyThpAssessment(pid, settings);
        const withPatient: ThpEcosystemAssessment = {
          ...base,
          patientId: pid,
          patientInfo: {
            id: pid,
            name: pat?.nome || base.patientInfo.name || 'Paciente',
            age: calcAge(pat?.nascimento) || base.patientInfo.age || '',
            psychologistName: settings.professionalName,
            crp: settings.professionalCRP,
          },
        };
        const { assessment: synced, syncedToolsCount } = await thpEcosystemDbWrapper.syncWithProntuario(
          pid,
          withPatient
        );
        setAssessment(synced);
        thpEcosystemDbWrapper.saveLocalCacheSync(synced);
        if (showToast) {
          toast.success(
            syncedToolsCount > 0
              ? `Prontuário sincronizado! ${syncedToolsCount} etapa(s) detectada(s).`
              : 'Prontuário verificado.'
          );
        }
      } catch (err) {
        console.error('Erro ao carregar Ecossistema THP:', err);
      } finally {
        setIsSyncing(false);
      }
    },
    [settings]
  );

  useEffect(() => {
    loadAndSyncPatient(selectedPatientId, false);
  }, [selectedPatientId, loadAndSyncPatient]);

  // Automatically resync statuses with db.prontuarios whenever switching between trail steps
  const handleSelectView = useCallback(
    (nextView: string) => {
      setActiveView(nextView);
      if (selectedPatientId) {
        thpEcosystemDbWrapper
          .syncWithProntuario(selectedPatientId, assessment)
          .then(({ assessment: synced }) => {
            setAssessment(synced);
          })
          .catch(() => {});
      }
    },
    [selectedPatientId, assessment]
  );

  const progress = useMemo(() => computeThpProgress(assessment), [assessment]);

  const handleAddExtraRid = () => {
    const nextNum = 4 + (assessment.extraRidCount || 0) + 1;
    const newRidId = `rid_${nextNum}`;
    updateAssessment((prev) => ({
      ...prev,
      extraRidCount: (prev.extraRidCount || 0) + 1,
      steps: {
        ...prev.steps,
        [newRidId]: createDefaultStepRecord(newRidId),
      },
    }));
    setActiveView(newRidId);
    toast.success(`RID ${nextNum} adicionado à trilha!`);
  };

  const handleRemoveExtraRid = (ridId: string) => {
    updateAssessment((prev) => {
      if ((prev.extraRidCount || 0) <= 0) return prev;
      const numToRemove = parseInt(ridId.replace('rid_', ''), 10);
      if (Number.isNaN(numToRemove) || numToRemove <= 4) return prev;

      const nextSteps = { ...prev.steps };
      const totalRids = 4 + (prev.extraRidCount || 0);
      for (let i = numToRemove; i < totalRids; i++) {
        const nextRec = nextSteps[`rid_${i + 1}`];
        if (nextRec) {
          nextSteps[`rid_${i}`] = {
            ...nextRec,
            id: `rid_${i}`,
            label: `RID ${i}`,
            isCustomRid: i > 4,
          };
        }
      }
      delete nextSteps[`rid_${totalRids}`];

      return {
        ...prev,
        extraRidCount: Math.max(0, (prev.extraRidCount || 0) - 1),
        steps: nextSteps,
      };
    });
    if (activeView === ridId) setActiveView('overview');
    toast('RID complementar removido da trilha.');
  };

  const handleSetPathway = (pathway: ThpPathwayDecision) => {
    updateAssessment((prev) => {
      const diagStep = prev.steps.diagnostico || createDefaultStepRecord('diagnostico');
      return {
        ...prev,
        diagnosticGate: {
          ...prev.diagnosticGate,
          pathway,
          decidedAt: new Date().toLocaleDateString('pt-BR'),
        },
        steps: {
          ...prev.steps,
          diagnostico: {
            ...diagStep,
            status: diagStep.manualStatusOverride || (pathway !== 'indefinido' ? 'completed' : diagStep.status),
          },
        },
      };
    });
    toast.success(
      pathway === 'pme_pdp'
        ? 'Caminho definido: PME + PDP (Manejo de Estressores + PDP ativado).'
        : 'Caminho definido: PDP Exclusivo (PME marcado como opcional).'
    );
  };

  const handleSaveManual = async () => {
    if (!selectedPatientId) {
      toast.error('Selecione um paciente antes de salvar no prontuário.');
      return;
    }
    setIsSaving(true);
    try {
      const { assessment: synced } = await thpEcosystemDbWrapper.syncWithProntuario(
        selectedPatientId,
        assessment
      );
      await thpEcosystemDbWrapper.saveFinalAssessment(synced, userId);
      setAssessment(synced);
      setAutoSaveState('saved');
      setLastSavedTime(
        new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
      toast.success('Progresso da Trilha THP salvo e sincronizado no prontuário!');
    } catch {
      toast.error('Erro ao salvar no prontuário.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSimulate = () => {
    const today = new Date().toLocaleDateString('pt-BR');
    const simBase = createEmptyThpAssessment(selectedPatientId || 'sim', settings);
    simBase.patientInfo = { ...assessment.patientInfo };
    simBase.isSimulation = true;

    const doneIds = ['rid_1', 'rid_2', 'rid_3', 'rid_4', 'ihs', 'ysq', 'ihp', 'linha_vida', 'pci', 'diagnostico'];
    doneIds.forEach((id) => {
      if (simBase.steps[id]) {
        simBase.steps[id] = {
          ...simBase.steps[id],
          status: 'completed',
          manualStatusOverride: 'completed',
          sessionDate: today,
        };
      }
    });
    simBase.steps.pdp.status = 'in_progress';
    simBase.steps.pdp.manualStatusOverride = 'in_progress';
    simBase.steps.pme.status = 'in_progress';
    simBase.steps.pme.manualStatusOverride = 'in_progress';

    simBase.diagnosticGate = {
      pathway: 'pme_pdp',
      primaryHypothesis: 'Padrão Contextual-Funcional sob sobrecarga ambiental (Simulação).',
      stressorLoadLevel: 'alto',
      stressorJustification: 'Carga elevada de estressores indica via combinada PME + PDP.',
      targetHps: ['Autorregulação Emocional', 'Imunidade Social', 'Resolutividade / Enfrentamento'],
      decidedAt: today,
    };

    setAssessment(simBase);
    scheduleAutoSave(simBase);
    setActiveView('overview');
    toast.success('Simulação de progresso da Trilha THP aplicada!');
  };

  const handleClearSimulation = async () => {
    const empty = createEmptyThpAssessment(selectedPatientId, settings);
    empty.patientInfo = { ...assessment.patientInfo };
    if (selectedPatientId) {
      const { assessment: synced } = await thpEcosystemDbWrapper.syncWithProntuario(
        selectedPatientId,
        empty
      );
      setAssessment(synced);
      scheduleAutoSave(synced);
    } else {
      setAssessment(empty);
    }
    setActiveView('overview');
    toast.success('Simulação limpa e trilha resincronizada com o prontuário.');
  };

  const activeStep = activeView !== 'overview' ? assessment.steps[activeView] : null;
  const activeStepIdx = activeStep ? progress.orderedIds.indexOf(activeStep.id) : -1;
  const prevStepId = activeStepIdx > 0 ? progress.orderedIds[activeStepIdx - 1] : null;
  const nextStepId =
    activeStepIdx >= 0 && activeStepIdx < progress.orderedIds.length - 1
      ? progress.orderedIds[activeStepIdx + 1]
      : null;

  const pathway = assessment.diagnosticGate.pathway;

  const renderStatusIcon = (status: ThpStepStatus, isOptionalPme: boolean) => {
    if (isOptionalPme) return <Circle className="w-4 h-4 text-slate-500 shrink-0" />;
    if (status === 'completed') return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />;
    if (status === 'in_progress') return <Clock className="w-4 h-4 text-amber-400 shrink-0" />;
    return <Circle className="w-4 h-4 text-slate-600 shrink-0" />;
  };

  const renderEmbeddedRealTool = () => {
    if (!activeStep) return null;
    const pid = selectedPatientId || undefined;

    switch (activeStep.kind) {
      case 'rid':
        return (
          <RidInteligenteApp
            key={`${activeStep.id}_${pid || 'none'}`}
            activePatientId={pid}
            lockPatient={true}
            userId={userId}
          />
        );
      case 'ihs':
        return (
          <IhsDigitalApp
            key={`ihs_${pid || 'none'}`}
            activePatientId={pid}
            lockPatient={true}
            userId={userId}
          />
        );
      case 'ysq':
        return (
          <YsqSmartAiApp
            key={`ysq_${pid || 'none'}`}
            activePatientId={pid}
            lockPatient={true}
            userId={userId}
          />
        );
      case 'ihp':
        return (
          <IhpPrDigitalApp
            key={`ihp_${pid || 'none'}`}
            activePatientId={pid}
            lockPatient={true}
            userId={userId}
          />
        );
      case 'linha_vida':
        return (
          <LinhaVidaApp
            key={`linha_vida_${pid || 'none'}`}
            activePatientId={pid}
            lockPatient={true}
            userId={userId}
          />
        );
      case 'pci':
        return (
          <PlanoClinicoIntegradoApp
            key={`pci_${pid || 'none'}`}
            activePatientId={pid}
            lockPatient={true}
            userId={userId}
          />
        );
      case 'diagnostico':
        return (
          <PsidiagnosticProApp
            key={`diagnostico_${pid || 'none'}`}
            activePatientId={pid}
            lockPatient={true}
            userId={userId}
          />
        );
      case 'pdp':
        return (
          <BibliotecaAvaliacaoApp
            key={`pdp_${pid || 'none'}`}
            embeddedToolId="acompanhamento_pdp"
            activePatientId={pid}
            lockPatient={true}
            userId={userId}
          />
        );
      case 'pme':
        return (
          <BibliotecaAvaliacaoApp
            key={`pme_${pid || 'none'}`}
            embeddedToolId="acompanhamento_pme"
            activePatientId={pid}
            lockPatient={true}
            userId={userId}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#0b0e14] text-slate-100 overflow-hidden select-none">
      {/* TOP HEADER BAR */}
      <header className="shrink-0 bg-slate-950/90 border-b border-slate-800/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0">
            <Compass className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-sm font-black tracking-tight text-white truncate">
                Ecossistema THP — Trilha Terapêutica
              </h1>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {progress.percentage}% • {progress.completedCount}/{progress.totalCount}
              </span>
              {pathway !== 'indefinido' && (
                <span
                  className={cn(
                    'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border',
                    pathway === 'pme_pdp'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  )}
                >
                  Via: {pathway === 'pme_pdp' ? 'PME + PDP' : 'PDP Exclusivo'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[10px] text-slate-400">
              <span>Ferramentas reais integradas ao Prontuário</span>
              <span>•</span>
              <span className={autoSaveState === 'saving' ? 'text-amber-400' : 'text-emerald-400'}>
                {autoSaveState === 'saving'
                  ? 'Salvando...'
                  : lastSavedTime
                    ? `Auto-save às ${lastSavedTime}`
                    : 'Auto-save ativo'}
              </span>
            </div>
          </div>
        </div>

        {/* Patient Selector + Action Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {!lockPatient && (
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1">
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="bg-transparent text-xs text-slate-200 focus:outline-none max-w-[160px]"
              >
                <option value="" className="bg-slate-900">
                  Selecionar paciente...
                </option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id} className="bg-slate-900">
                    {p.nome}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            onClick={() => loadAndSyncPatient(selectedPatientId, true)}
            disabled={!selectedPatientId || isSyncing}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold transition-colors disabled:opacity-40"
            title="Sincronizar etapas com o Prontuário Eletrônico"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isSyncing && 'animate-spin')} />
            <span className="hidden sm:inline">Sincronizar</span>
          </button>

          <button
            onClick={handleSimulate}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold transition-colors"
            title="Simular progresso da trilha"
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Simular</span>
          </button>

          <button
            onClick={handleClearSimulation}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors"
            title="Limpar simulação"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Limpar</span>
          </button>

          <button
            onClick={handleSaveManual}
            disabled={isSaving || !selectedPatientId}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors disabled:opacity-40"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Salvando...' : 'Salvar'}</span>
          </button>

          <button
            onClick={() => exportThpEcosystemFullReport(assessment, settings)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-bold transition-colors"
            title="Exportar Dossiê da Trilha em HTML"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">HTML</span>
          </button>

          <button
            onClick={() => window.print()}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
            title="Imprimir"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Fechar Ecossistema THP"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* BODY: LEFT TRAIL SIDEBAR + RIGHT EMBEDDED REAL TOOL */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR: THERAPEUTIC TRAIL */}
        <aside className="w-56 lg:w-64 shrink-0 bg-slate-950/70 border-r border-slate-800/80 overflow-y-auto p-2.5 space-y-3.5 no-print">
          <button
            onClick={() => handleSelectView('overview')}
            className={cn(
              'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition-all text-left',
              activeView === 'overview'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-900'
            )}
          >
            <span className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-400" />
              Mapa da Trilha
            </span>
            <span className="text-[10px] font-mono text-emerald-400">{progress.percentage}%</span>
          </button>

          {([1, 2, 3, 4] as const).map((phase) => {
            const phaseStepIds = progress.orderedIds.filter(
              (id) => assessment.steps[id]?.phase === phase
            );
            return (
              <div key={phase} className="space-y-1">
                <div className="px-1.5 flex items-center gap-1.5">
                  <span className={cn('w-1.5 h-1.5 rounded-full', PHASE_LABELS[phase].dot)} />
                  <span
                    className={cn(
                      'text-[9.5px] font-black uppercase tracking-wider',
                      PHASE_LABELS[phase].color
                    )}
                  >
                    {PHASE_LABELS[phase].title}
                  </span>
                </div>

                <div className="space-y-1">
                  {phaseStepIds.map((id) => {
                    const st = assessment.steps[id];
                    if (!st) return null;
                    const isSelected = activeView === id;
                    const isOptionalPme = id === 'pme' && pathway === 'pdp';
                    const isPriorityPme = id === 'pme' && pathway === 'pme_pdp';

                    return (
                      <div key={id} className="flex items-center gap-1 group">
                        <button
                          onClick={() => handleSelectView(id)}
                          className={cn(
                            'flex-1 flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg text-xs border transition-all text-left min-w-0',
                            isSelected
                              ? 'bg-cyan-500/20 border-cyan-400/60 text-white font-bold shadow-sm'
                              : isOptionalPme
                                ? 'bg-slate-900/30 border-slate-800/50 text-slate-500 hover:text-slate-300'
                                : 'bg-slate-900/50 border-slate-800/80 text-slate-300 hover:bg-slate-900 hover:border-slate-700'
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {renderStatusIcon(st.status, isOptionalPme)}
                            <span className="truncate">{st.label}</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {st.syncedCount > 0 && (
                              <span
                                className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/25"
                                title={`${st.syncedCount} registro(s) salvo(s) no prontuário`}
                              >
                                ✓
                              </span>
                            )}
                            {id === 'diagnostico' && pathway !== 'indefinido' && (
                              <span
                                className={cn(
                                  'text-[9px] font-bold px-1.5 py-0.5 rounded',
                                  pathway === 'pme_pdp'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-emerald-500/20 text-emerald-300'
                                )}
                              >
                                {pathway === 'pme_pdp' ? 'PME+PDP' : 'PDP'}
                              </span>
                            )}
                            {isPriorityPme && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                                Ativo
                              </span>
                            )}
                            {isOptionalPme && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-500">
                                Opcional
                              </span>
                            )}
                          </div>
                        </button>

                        {st.isCustomRid && (
                          <button
                            onClick={() => handleRemoveExtraRid(id)}
                            className="p-1 rounded-lg text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-all"
                            title="Remover RID complementar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {phase === 1 && (
                    <button
                      onClick={handleAddExtraRid}
                      className="w-full mt-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-sky-500/40 bg-sky-500/5 hover:bg-sky-500/15 text-sky-300 text-[11px] font-bold transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Adicionar RID {4 + (assessment.extraRidCount || 0) + 1}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </aside>

        {/* RIGHT MAIN WORKSPACE */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-[#0b0e14]">
          {!selectedPatientId && !assessment.isSimulation ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="max-w-md text-center bg-slate-900/60 border border-slate-800 rounded-2xl p-8 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
                  <Compass className="w-7 h-7" />
                </div>
                <h2 className="text-lg font-black text-white">Selecione um Paciente</h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Escolha um paciente no seletor acima para iniciar a Trilha THP. Todas as ferramentas reais (<strong>RID, IHS, YSQ, IHP, Linha da Vida, PCI, Diagnóstico, PDP e PME</strong>) abrirão integradas diretamente aqui, sincronizadas com o prontuário.
                </p>
              </div>
            </div>
          ) : activeView === 'overview' ? (
            /* ========================= OVERVIEW MAP ========================= */
            <div className="flex-1 overflow-y-auto p-5 md:p-7 select-text">
              <div className="max-w-5xl mx-auto space-y-6">
                {/* Progress & Pathway Banner */}
                <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 border border-slate-800 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
                        Paciente: {assessment.patientInfo.name}{' '}
                        {assessment.patientInfo.age ? `• ${assessment.patientInfo.age}` : ''}
                      </div>
                      <h2 className="text-xl font-black text-white mt-1">
                        Trilha Terapêutica THP — Visão Integrada
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">
                        Clique em qualquer etapa abaixo ou na barra lateral para abrir a ferramenta completa do Cortex diretamente dentro da trilha.
                      </p>
                    </div>

                    {/* Diagnostic Pathway Quick Selector */}
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 flex items-center gap-1">
                        <GitBranch className="w-3.5 h-3.5 text-amber-400" />
                        Caminho pós-Diagnóstico
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSetPathway('pdp')}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-xs font-bold border transition-all',
                            pathway === 'pdp'
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                          )}
                        >
                          PDP Exclusivo
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetPathway('pme_pdp')}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-xs font-bold border transition-all',
                            pathway === 'pme_pdp'
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                          )}
                        >
                          PME + PDP
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-semibold">
                        Progresso: {progress.completedCount} de {progress.totalCount} etapas concluídas
                      </span>
                      <span className="font-mono font-black text-emerald-400">{progress.percentage}%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400 transition-all duration-500"
                        style={{ width: `${progress.percentage}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* 4 Phases Clickable Cards */}
                {([1, 2, 3, 4] as const).map((phase) => {
                  const phaseStepIds = progress.orderedIds.filter(
                    (id) => assessment.steps[id]?.phase === phase
                  );
                  return (
                    <section key={phase} className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3
                          className={cn(
                            'text-xs font-black uppercase tracking-wider flex items-center gap-2',
                            PHASE_LABELS[phase].color
                          )}
                        >
                          <span className={cn('w-2 h-2 rounded-full', PHASE_LABELS[phase].dot)} />
                          {PHASE_LABELS[phase].title}
                        </h3>
                        {phase === 1 && (
                          <button
                            onClick={handleAddExtraRid}
                            className="text-[11px] font-bold text-sky-300 hover:text-sky-200 flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Adicionar RID
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {phaseStepIds.map((id) => {
                          const st = assessment.steps[id];
                          if (!st) return null;
                          const isOptionalPme = id === 'pme' && pathway === 'pdp';

                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => handleSelectView(id)}
                              className={cn(
                                'text-left rounded-xl border p-3.5 transition-all hover:border-cyan-400/60 hover:bg-slate-900/90 flex flex-col justify-between gap-2.5',
                                isOptionalPme
                                  ? 'bg-slate-950/40 border-slate-800/50 opacity-70'
                                  : st.status === 'completed'
                                    ? 'bg-emerald-950/15 border-emerald-500/30'
                                    : st.status === 'in_progress'
                                      ? 'bg-amber-950/15 border-amber-500/30'
                                      : 'bg-slate-900/60 border-slate-800'
                              )}
                            >
                              <div className="flex items-center justify-between gap-2 w-full">
                                <span className="text-sm font-black text-white flex items-center gap-2">
                                  {renderStatusIcon(st.status, isOptionalPme)}
                                  {st.label}
                                </span>
                                {st.syncedCount > 0 && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                    {st.syncedCount} salvo{st.syncedCount > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center justify-between w-full text-[11px] pt-2 border-t border-slate-800/70">
                                <span className="text-slate-400 truncate">
                                  {st.syncedEntryDate || st.toolLabel}
                                </span>
                                <span className="text-cyan-400 font-bold shrink-0">Abrir →</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          ) : activeStep ? (
            /* ========================= EMBEDDED REAL TOOL VIEW ========================= */
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {/* Slim Contextual Trail Strip */}
              <div className="shrink-0 bg-slate-900/95 border-b border-slate-800 px-4 py-2 flex flex-wrap items-center justify-between gap-2 no-print">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={cn('text-[10px] font-black uppercase tracking-wider', PHASE_LABELS[activeStep.phase].color)}>
                    Etapa {activeStepIdx + 1}/{progress.orderedIds.length}
                  </span>
                  <span className="text-xs font-black text-white">{activeStep.label}</span>
                  {activeStep.syncedCount > 0 ? (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      {activeStep.syncedCount} no prontuário {activeStep.syncedEntryDate ? `• ${activeStep.syncedEntryDate}` : ''}
                    </span>
                  ) : (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                      Ainda sem registro salvo
                    </span>
                  )}
                </div>

                {/* Inline Diagnostic Pathway Selector when on Diagnóstico */}
                {activeStep.id === 'diagnostico' && (
                  <div className="flex items-center gap-1.5 bg-slate-950 border border-amber-500/35 rounded-lg px-2.5 py-1">
                    <GitBranch className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="text-[10px] font-bold uppercase text-amber-300 hidden sm:inline">
                      Definir Caminho:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSetPathway('pdp')}
                      className={cn(
                        'px-2 py-0.5 rounded text-[11px] font-bold transition-colors',
                        pathway === 'pdp'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      )}
                    >
                      PDP
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetPathway('pme_pdp')}
                      className={cn(
                        'px-2 py-0.5 rounded text-[11px] font-bold transition-colors',
                        pathway === 'pme_pdp'
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      )}
                    >
                      PME + PDP
                    </button>
                  </div>
                )}

                {/* Prev / Next Trail Navigation */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSelectView(prevStepId || 'overview')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">
                      {prevStepId ? assessment.steps[prevStepId]?.label : 'Mapa'}
                    </span>
                  </button>
                  {nextStepId && (
                    <button
                      type="button"
                      onClick={() => handleSelectView(nextStepId)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition-colors"
                    >
                      <span className="hidden sm:inline">
                        {assessment.steps[nextStepId]?.label}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* ACTUAL EMBEDDED CORTEX TOOL */}
              <div className="flex-1 min-h-0 overflow-y-auto relative">
                <Suspense fallback={<EmbeddedToolLoader label={activeStep.toolLabel} />}>
                  {renderEmbeddedRealTool()}
                </Suspense>
              </div>
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}
