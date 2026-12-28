import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Download,
  ExternalLink,
  GitBranch,
  Layers,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { db } from '../../lib/db';
import { cn } from '../../lib/utils';
import {
  TEN_HPS_LIST,
  ThpEcosystemAssessment,
  ThpPathwayDecision,
  ThpStepStatus,
  ThpStressorLoad,
  buildOrderedStepIds,
  computeThpProgress,
  createDefaultStepRecord,
  createEmptyThpAssessment,
} from './types';
import { thpEcosystemDbWrapper } from './lib/thpEcosystemDbWrapper';
import { exportThpEcosystemFullReport } from './utils/export';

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

export default function ThpEcosystemApp({
  activePatientId,
  lockPatient = false,
  userId,
  openTool,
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

  // Flush on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (pendingFlushRef.current && pendingFlushRef.current.patientId) {
        thpEcosystemDbWrapper.saveDraftLocally(pendingFlushRef.current, userId).catch(() => {});
      }
    };
  }, [userId]);

  // Load settings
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

  // Load patients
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

  // Load & sync assessment when patient changes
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
              ? `Prontuário sincronizado! ${syncedToolsCount} etapa(s) vinculada(s).`
              : 'Prontuário verificado. Nenhum novo registro encontrado ainda.'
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

  // Auto-resync when window regains focus (e.g., clinician just saved a RID or IHS in another Cortex window)
  useEffect(() => {
    if (!selectedPatientId) return undefined;
    const handleFocus = () => {
      thpEcosystemDbWrapper
        .syncWithProntuario(selectedPatientId, assessment)
        .then(({ assessment: synced }) => {
          setAssessment(synced);
        })
        .catch(() => {});
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [selectedPatientId, assessment]);

  const progress = useMemo(() => computeThpProgress(assessment), [assessment]);

  const handleAddExtraRid = () => {
    updateAssessment((prev) => {
      const nextExtra = (prev.extraRidCount || 0) + 1;
      const newRidId = `rid_${4 + nextExtra}`;
      return {
        ...prev,
        extraRidCount: nextExtra,
        steps: {
          ...prev.steps,
          [newRidId]: createDefaultStepRecord(newRidId),
        },
      };
    });
    toast.success(`RID ${4 + (assessment.extraRidCount || 0) + 1} adicionado à trilha!`);
  };

  const handleRemoveExtraRid = (ridId: string) => {
    updateAssessment((prev) => {
      if ((prev.extraRidCount || 0) <= 0) return prev;
      const numToRemove = parseInt(ridId.replace('rid_', ''), 10);
      if (Number.isNaN(numToRemove) || numToRemove <= 4) return prev;

      const nextSteps = { ...prev.steps };
      const totalRids = 4 + (prev.extraRidCount || 0);
      // Shift subsequent custom RIDs down to keep numbering contiguous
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
        ? 'Caminho definido: PME + PDP (Manejo de Estressores + Desenvolvimento Pessoal).'
        : 'Caminho definido: PDP Exclusivo (Plano de Desenvolvimento Pessoal).'
    );
  };

  const handleToggleTargetHp = (hpName: string) => {
    updateAssessment((prev) => {
      const current = prev.diagnosticGate.targetHps || [];
      const next = current.includes(hpName)
        ? current.filter((h) => h !== hpName)
        : [...current, hpName];
      return {
        ...prev,
        diagnosticGate: {
          ...prev.diagnosticGate,
          targetHps: next,
        },
      };
    });
  };

  const handleSaveManual = async () => {
    if (!selectedPatientId) {
      toast.error('Selecione um paciente antes de salvar no prontuário.');
      return;
    }
    setIsSaving(true);
    try {
      await thpEcosystemDbWrapper.saveFinalAssessment(assessment, userId);
      setAutoSaveState('saved');
      setLastSavedTime(
        new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
      toast.success('Trilha do Ecossistema THP salva e sincronizada no prontuário!');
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

    const simFill: Record<string, { status: ThpStepStatus; findings: string; notes: string }> = {
      rid_1: {
        status: 'completed',
        findings: 'Gatilho laboral (cobrança de prazo); ativação de esquema de Padrões Inflexíveis e ansiedade 80%.',
        notes: 'Padrão de esquiva por sobrecarga seguido de alívio imediato e culpa tardia.',
      },
      rid_2: {
        status: 'completed',
        findings: 'Conflito interpessoal familiar; supressão de assertividade com medo de rejeição.',
        notes: 'Necessidade básica de autonomia e respeito aos limites não atendida.',
      },
      rid_3: {
        status: 'completed',
        findings: 'Estressor financeiro recorrente gerando ruminação noturna e privação de sono.',
        notes: 'Identificado ciclo de hipercontrole cognitivo sem resolução prática.',
      },
      rid_4: {
        status: 'completed',
        findings: 'Situação social de exposição; evitação sutil e autocrítica intensa pós-evento.',
        notes: 'Consistência de 4 registros confirma triangulação entre estressores contextuais e déficits de HPs.',
      },
      ihs: {
        status: 'completed',
        findings: 'Força em Conversação e Desenvoltura; déficit clínico em Autoafirmação Assertiva e Enfrentamento.',
        notes: 'Priorizar treinos comportamentais de dizer "não" e expressar desagrado.',
      },
      ysq: {
        status: 'completed',
        findings: 'Esquemas elevados: Padrões Inflexíveis (5.4), Subjugação (4.8) e Fracasso (4.2).',
        notes: 'Coerente com os achados dos RIDs 1–4.',
      },
      ihp: {
        status: 'completed',
        findings: 'FI = 54% (Moderado-Baixo). Menores escores em Autorregulação Emocional, Imunidade Social e Resolutividade.',
        notes: 'Linha de base estabelecida para reavaliação ao final do PDP.',
      },
      linha_vida: {
        status: 'completed',
        findings: 'Histórico de alta exigência parental na adolescência e ruptura profissional recente como marco de sobrecarga.',
        notes: 'Permitiu conectar origem desenvolvimental dos esquemas ao contexto atual.',
      },
      pci: {
        status: 'completed',
        findings: 'Formulação contextual-funcional integrada com metas de curto, médio e longo prazo pactuadas.',
        notes: 'Paciente engajado e com boa aliança terapêutica.',
      },
      diagnostico: {
        status: 'completed',
        findings: 'Funcionamento ansioso-sobrecarregado mantido por estressores crônicos + déficits em 3 HPs centrais.',
        notes: 'Devido à carga ALTA de estressores ativos, definida via PME + PDP.',
      },
      pdp: {
        status: 'in_progress',
        findings: 'Etapa 2/6 em curso: treino de Autorregulação Emocional e Imunidade Social com cartões de bolso.',
        notes: 'Próxima sessão: revisar exercícios de exposição assertiva.',
      },
      pme: {
        status: 'in_progress',
        findings: 'Mapeamento de 4 estressores prioritários (sono, carga de trabalho, finanças, limites familiares).',
        notes: 'Plano de redução imediata de estressores em execução paralela ao PDP.',
      },
    };

    Object.entries(simFill).forEach(([id, data]) => {
      if (simBase.steps[id]) {
        simBase.steps[id] = {
          ...simBase.steps[id],
          status: data.status,
          manualStatusOverride: data.status,
          sessionDate: today,
          keyFindings: data.findings,
          clinicalNotes: data.notes,
        };
      }
    });

    simBase.diagnosticGate = {
      pathway: 'pme_pdp',
      primaryHypothesis:
        'Padrão Contextual-Funcional de Hiperexigência e Subjugação sob sobrecarga ambiental crônica (FI basal = 54%).',
      stressorLoadLevel: 'alto',
      stressorJustification:
        'Estressores ativos no trabalho, sono e finanças reduzem a janela de tolerância; o PME é necessário para estabilizar o contexto enquanto o PDP fortalece as HPs alvo.',
      targetHps: [
        'Autorregulação Emocional',
        'Imunidade Social',
        'Resolutividade / Enfrentamento',
        'Autocontrole',
      ],
      decidedAt: today,
    };
    simBase.synthesisNotes =
      'Caso simulado completo da Trilha THP: coleta dos 4 RIDs, bateria psicométrica (IHS, YSQ, IHP), Linha da Vida e PCI integrados, conduzindo à decisão diagnóstica pela via PME + PDP.';

    setAssessment(simBase);
    scheduleAutoSave(simBase);
    toast.success('Simulação clínica completa da Trilha THP carregada!');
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

  return (
    <div className="flex flex-col h-full w-full bg-[#0b0e14] text-slate-100 overflow-hidden select-none">
      {/* TOP HEADER BAR */}
      <header className="shrink-0 bg-slate-950/90 border-b border-slate-800/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-sm md:text-base font-black tracking-tight text-white truncate">
                Ecossistema THP — Trilha Terapêutica
              </h1>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {progress.percentage}% • {progress.completedCount}/{progress.totalCount}
              </span>
              {assessment.isSimulation && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Simulação
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span>Sincronizado com o Prontuário Eletrônico</span>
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
        <div className="flex items-center gap-2 flex-wrap">
          {!lockPatient && (
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="bg-transparent text-xs text-slate-200 focus:outline-none max-w-[170px]"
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
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold transition-colors disabled:opacity-40"
            title="Sincronizar etapas com os registros salvos no Prontuário Eletrônico"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isSyncing && 'animate-spin')} />
            <span className="hidden sm:inline">Sincronizar</span>
          </button>

          <button
            onClick={handleSimulate}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold transition-colors"
            title="Preencher caso clínico simulado para demonstração"
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Simular</span>
          </button>

          <button
            onClick={handleClearSimulation}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors"
            title="Limpar simulação e restaurar apenas dados reais do prontuário"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Limpar Simulação</span>
          </button>

          <button
            onClick={handleSaveManual}
            disabled={isSaving || !selectedPatientId}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors disabled:opacity-40"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Salvando...' : 'Salvar'}</span>
          </button>

          <button
            onClick={() => exportThpEcosystemFullReport(assessment, settings)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-bold transition-colors"
            title="Exportar dossiê completo da Trilha THP em HTML"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">HTML</span>
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors"
            title="Imprimir resumo"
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

      {/* BODY LAYOUT: LEFT TRAIL STEPPER + RIGHT MAIN WORKSPACE */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR: THERAPEUTIC TRAIL */}
        <aside className="w-64 lg:w-72 shrink-0 bg-slate-950/60 border-r border-slate-800/80 overflow-y-auto p-3 space-y-4 no-print">
          {/* Overview button */}
          <button
            onClick={() => setActiveView('overview')}
            className={cn(
              'w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border transition-all text-left',
              activeView === 'overview'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 shadow-sm'
                : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-900'
            )}
          >
            <span className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-400" />
              Visão Geral da Trilha
            </span>
            <span className="text-[10px] font-mono text-emerald-400">{progress.percentage}%</span>
          </button>

          {/* 4 Phases in strict clinical order */}
          {([1, 2, 3, 4] as const).map((phase) => {
            const phaseStepIds = progress.orderedIds.filter(
              (id) => assessment.steps[id]?.phase === phase
            );
            return (
              <div key={phase} className="space-y-1.5">
                <div className="px-1.5 flex items-center gap-1.5">
                  <span className={cn('w-1.5 h-1.5 rounded-full', PHASE_LABELS[phase].dot)} />
                  <span
                    className={cn(
                      'text-[10px] font-black uppercase tracking-wider',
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
                          onClick={() => setActiveView(id)}
                          className={cn(
                            'flex-1 flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs border transition-all text-left min-w-0',
                            isSelected
                              ? 'bg-cyan-500/15 border-cyan-500/45 text-white font-bold'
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
                                title={`${st.syncedCount} registro(s) sincronizado(s) do prontuário`}
                              >
                                Sync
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
                            className="p-1.5 rounded-lg text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-all"
                            title="Remover RID complementar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {/* "+ Adicionar RID" right below the RIDs */}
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

        {/* RIGHT MAIN CONTENT */}
        <main className="flex-1 overflow-y-auto p-5 md:p-7 select-text">
          {!selectedPatientId && !assessment.isSimulation ? (
            <div className="max-w-lg mx-auto my-12 text-center bg-slate-900/60 border border-slate-800 rounded-2xl p-8 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
                <Compass className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-black text-white">Selecione um Paciente para Iniciar a Trilha THP</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Ao selecionar o paciente, o Ecossistema THP sincroniza automaticamente os registros de{' '}
                <strong>RID, IHS, YSQ, IHP, Linha da Vida, PCI, Diagnóstico, PDP e PME</strong> já salvos no Prontuário Eletrônico.
              </p>
              <button
                onClick={handleSimulate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-bold transition-colors"
              >
                <Zap className="w-4 h-4" />
                Ou testar agora com Simulação Clínica
              </button>
            </div>
          ) : activeView === 'overview' ? (
            /* ========================= OVERVIEW VIEW ========================= */
            <div className="max-w-5xl mx-auto space-y-6">
              {/* Hero Progress & Pathway Card */}
              <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
                      Paciente: {assessment.patientInfo.name} {assessment.patientInfo.age ? `• ${assessment.patientInfo.age}` : ''}
                    </div>
                    <h2 className="text-xl font-black text-white mt-1">
                      Mapa da Trilha Terapêutica THP
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Acompanhamento sequencial integrado ao Prontuário Eletrônico com bifurcação diagnóstica entre <strong>PDP</strong> e <strong>PME + PDP</strong>.
                    </p>
                  </div>

                  {/* Active Pathway Pill */}
                  <div
                    className={cn(
                      'px-4 py-2.5 rounded-xl border text-right',
                      pathway === 'pme_pdp'
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                        : pathway === 'pdp'
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                          : 'bg-slate-800/80 border-slate-700 text-slate-300'
                    )}
                  >
                    <div className="text-[10px] uppercase tracking-wider font-bold opacity-80">
                      Caminho Definido no Diagnóstico
                    </div>
                    <div className="text-sm font-black mt-0.5 flex items-center justify-end gap-1.5">
                      <GitBranch className="w-4 h-4" />
                      {pathway === 'pme_pdp'
                        ? 'PME + PDP'
                        : pathway === 'pdp'
                          ? 'PDP Exclusivo'
                          : 'A definir no Diagnóstico'}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-semibold">
                      Progresso Geral: {progress.completedCount} de {progress.totalCount} etapas concluídas
                      {progress.inProgressCount > 0 ? ` (${progress.inProgressCount} em andamento)` : ''}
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

              {/* Phase Cards Grid */}
              {([1, 2, 3, 4] as const).map((phase) => {
                const phaseStepIds = progress.orderedIds.filter(
                  (id) => assessment.steps[id]?.phase === phase
                );
                return (
                  <section key={phase} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className={cn('text-xs font-black uppercase tracking-wider flex items-center gap-2', PHASE_LABELS[phase].color)}>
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {phaseStepIds.map((id) => {
                        const st = assessment.steps[id];
                        if (!st) return null;
                        const isOptionalPme = id === 'pme' && pathway === 'pdp';

                        return (
                          <div
                            key={id}
                            onClick={() => setActiveView(id)}
                            className={cn(
                              'cursor-pointer rounded-xl border p-4 transition-all hover:border-cyan-500/50 hover:bg-slate-900/90 flex flex-col justify-between gap-3',
                              isOptionalPme
                                ? 'bg-slate-950/40 border-slate-800/50 opacity-70'
                                : st.status === 'completed'
                                  ? 'bg-emerald-950/15 border-emerald-500/30'
                                  : st.status === 'in_progress'
                                    ? 'bg-amber-950/15 border-amber-500/30'
                                    : 'bg-slate-900/60 border-slate-800'
                            )}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-black text-white flex items-center gap-2">
                                  {renderStatusIcon(st.status, isOptionalPme)}
                                  {st.label}
                                </span>
                                {st.syncedCount > 0 ? (
                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                    {st.syncedCount} no prontuário
                                  </span>
                                ) : isOptionalPme ? (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                                    Opcional (PDP)
                                  </span>
                                ) : null}
                              </div>
                              <p className="text-[11px] text-slate-400 line-clamp-2">{st.subtitle}</p>
                            </div>

                            <div className="flex items-center justify-between pt-2 border-t border-slate-800/70 text-[11px]">
                              <span className="text-slate-500 truncate">
                                {st.syncedEntryDate
                                  ? `Último: ${st.syncedEntryDate}`
                                  : st.sessionDate
                                    ? `Data: ${st.sessionDate}`
                                    : st.toolLabel}
                              </span>
                              <span className="text-cyan-400 font-bold flex items-center gap-0.5 shrink-0">
                                Abrir <ArrowRight className="w-3 h-3" />
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}

              {/* Integrative Trail Synthesis */}
              <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-400">
                  <Sparkles className="w-4 h-4" />
                  Síntese Integrativa da Trilha Terapêutica
                </div>
                <textarea
                  value={assessment.synthesisNotes}
                  onChange={(e) =>
                    updateAssessment((prev) => ({ ...prev, synthesisNotes: e.target.value }))
                  }
                  rows={4}
                  placeholder="Registre aqui a visão longitudinal do caso, evolução entre etapas, hipóteses consolidadas e encaminhamentos clínicos..."
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/50"
                />
              </section>
            </div>
          ) : activeStep ? (
            /* ========================= STEP DETAIL VIEW ========================= */
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Step Header Card */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className={cn('text-[10px] font-black uppercase tracking-widest', PHASE_LABELS[activeStep.phase].color)}>
                      {PHASE_LABELS[activeStep.phase].title} • Etapa {activeStepIdx + 1} de {progress.orderedIds.length}
                    </div>
                    <h2 className="text-2xl font-black text-white">{activeStep.label}</h2>
                    <p className="text-xs text-slate-400">{activeStep.subtitle}</p>
                  </div>

                  {/* Direct Launch Tool Button */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {openTool && (
                      <button
                        onClick={() => openTool(activeStep.toolId, selectedPatientId || undefined)}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white text-xs font-black shadow-lg shadow-cyan-950/40 transition-all"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Abrir {activeStep.toolLabel}
                      </button>
                    )}
                    <button
                      onClick={() => loadAndSyncPatient(selectedPatientId, true)}
                      disabled={!selectedPatientId || isSyncing}
                      className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-colors disabled:opacity-40"
                    >
                      <RefreshCw className={cn('w-3.5 h-3.5', isSyncing && 'animate-spin')} />
                      Sincronizar
                    </button>
                  </div>
                </div>

                {/* Status & Date Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Status da Etapa
                    </label>
                    <select
                      value={activeStep.manualStatusOverride || 'auto'}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateAssessment((prev) => {
                          const cur = prev.steps[activeStep.id];
                          if (!cur) return prev;
                          const override = val === 'auto' ? null : (val as ThpStepStatus);
                          const effectiveStatus: ThpStepStatus =
                            override || (cur.syncedCount > 0 ? 'completed' : cur.keyFindings || cur.clinicalNotes ? 'in_progress' : 'pending');
                          return {
                            ...prev,
                            steps: {
                              ...prev.steps,
                              [activeStep.id]: {
                                ...cur,
                                manualStatusOverride: override,
                                status: effectiveStatus,
                              },
                            },
                          };
                        });
                      }}
                      className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                    >
                      <option value="auto">Automático (Sincronizado com Prontuário)</option>
                      <option value="pending">Pendente</option>
                      <option value="in_progress">Em andamento</option>
                      <option value="completed">Concluído</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Data da Sessão / Aplicação
                    </label>
                    <input
                      type="text"
                      value={activeStep.sessionDate || activeStep.syncedEntryDate || ''}
                      onChange={(e) =>
                        updateAssessment((prev) => ({
                          ...prev,
                          steps: {
                            ...prev.steps,
                            [activeStep.id]: {
                              ...prev.steps[activeStep.id],
                              sessionDate: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="DD/MM/AAAA"
                      className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                {/* Synced Prontuário Banner */}
                {activeStep.syncedCount > 0 ? (
                  <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-3.5 space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Vinculado ao Prontuário Eletrônico ({activeStep.syncedCount} registro
                        {activeStep.syncedCount > 1 ? 's' : ''})
                      </span>
                      {activeStep.syncedEntryDate && (
                        <span className="font-mono text-[11px]">{activeStep.syncedEntryDate}</span>
                      )}
                    </div>
                    {activeStep.syncedSummary && (
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {activeStep.syncedSummary}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 text-xs text-slate-400 flex items-center justify-between gap-3">
                    <span>
                      Nenhum registro salvo de <strong>{activeStep.toolLabel}</strong> foi detectado ainda no prontuário deste paciente.
                    </span>
                    {openTool && (
                      <button
                        onClick={() => openTool(activeStep.toolId, selectedPatientId || undefined)}
                        className="text-cyan-400 hover:underline font-bold shrink-0"
                      >
                        Aplicar agora →
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* SPECIAL DIAGNOSTIC DECISION GATE (PDP vs PME+PDP) */}
              {activeStep.id === 'diagnostico' && (
                <div className="bg-gradient-to-br from-amber-950/25 via-slate-900 to-emerald-950/20 border border-amber-500/35 rounded-2xl p-6 space-y-5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-amber-300 text-xs font-black uppercase tracking-wider">
                      <GitBranch className="w-4 h-4" />
                      Decisão Diagnóstica da Trilha — Definição do Caminho Terapêutico
                    </div>
                    <p className="text-xs text-slate-300">
                      Com base nos RIDs, IHS, YSQ, IHP, Linha da Vida, PCI e Diagnóstico Contextual-Funcional, defina se o paciente seguirá diretamente para o <strong>PDP</strong> ou se necessita da via combinada <strong>PME + PDP</strong>.
                    </p>
                  </div>

                  {/* Two Pathway Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => handleSetPathway('pdp')}
                      className={cn(
                        'text-left p-4 rounded-xl border-2 transition-all space-y-2',
                        pathway === 'pdp'
                          ? 'bg-emerald-500/15 border-emerald-400 shadow-lg shadow-emerald-950/40'
                          : 'bg-slate-950/70 border-slate-800 hover:border-emerald-500/40'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-emerald-300">Via 1 • PDP Exclusivo</span>
                        {pathway === 'pdp' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        <strong>Plano de Desenvolvimento Pessoal:</strong> estressores ambientais sob controle ou manejáveis. Foco direto no fortalecimento das Habilidades Psicológicas (10 HPs). O PME permanece opcional.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSetPathway('pme_pdp')}
                      className={cn(
                        'text-left p-4 rounded-xl border-2 transition-all space-y-2',
                        pathway === 'pme_pdp'
                          ? 'bg-amber-500/15 border-amber-400 shadow-lg shadow-amber-950/40'
                          : 'bg-slate-950/70 border-slate-800 hover:border-amber-500/40'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-amber-300">Via 2 • PME + PDP</span>
                        {pathway === 'pme_pdp' && <CheckCircle2 className="w-5 h-5 text-amber-400" />}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        <strong>Plano de Manejo de Estressores + PDP:</strong> sobrecarga de estressores ambientais/contextuais moderada a crítica. Ativa o módulo <strong>PME</strong> como etapa obrigatória em paralelo ao PDP.
                      </p>
                    </button>
                  </div>

                  {/* Stressor Load & Hypothesis */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                        Carga de Estressores
                      </label>
                      <select
                        value={assessment.diagnosticGate.stressorLoadLevel}
                        onChange={(e) =>
                          updateAssessment((prev) => ({
                            ...prev,
                            diagnosticGate: {
                              ...prev.diagnosticGate,
                              stressorLoadLevel: e.target.value as ThpStressorLoad,
                            },
                          }))
                        }
                        className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                      >
                        <option value="baixo">Baixo (favorece PDP)</option>
                        <option value="moderado">Moderado (avaliar PME)</option>
                        <option value="alto">Alto (indica PME + PDP)</option>
                        <option value="critico">Crítico (PME prioritário + PDP)</option>
                      </select>
                    </div>

                    <div className="md:col-span-2 space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Hipótese Diagnóstica Contextual-Funcional
                      </label>
                      <input
                        type="text"
                        value={assessment.diagnosticGate.primaryHypothesis}
                        onChange={(e) =>
                          updateAssessment((prev) => ({
                            ...prev,
                            diagnosticGate: {
                              ...prev.diagnosticGate,
                              primaryHypothesis: e.target.value,
                            },
                          }))
                        }
                        placeholder="Ex: Funcionamento ansioso-evitativo mantido por sobrecarga ambiental e déficits de Autorregulação..."
                        className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Justificativa Clínica da Decisão (PDP vs PME + PDP)
                    </label>
                    <textarea
                      value={assessment.diagnosticGate.stressorJustification}
                      onChange={(e) =>
                        updateAssessment((prev) => ({
                          ...prev,
                          diagnosticGate: {
                            ...prev.diagnosticGate,
                            stressorJustification: e.target.value,
                          },
                        }))
                      }
                      rows={2}
                      placeholder="Fundamente por que o caso segue pelo PDP exclusivo ou pela via PME + PDP..."
                      className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {/* Target 10 HPs Chips */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Habilidades Psicológicas (HPs) Prioritárias para o PDP ({assessment.diagnosticGate.targetHps.length} selecionadas)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {TEN_HPS_LIST.map((hp) => {
                        const selected = assessment.diagnosticGate.targetHps.includes(hp);
                        return (
                          <button
                            key={hp}
                            type="button"
                            onClick={() => handleToggleTargetHp(hp)}
                            className={cn(
                              'px-3 py-1.5 rounded-full text-xs font-semibold border transition-all',
                              selected
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                            )}
                          >
                            {selected ? '✓ ' : '+ '}
                            {hp}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Contextual Pathway Notice inside PDP / PME steps */}
              {(activeStep.id === 'pdp' || activeStep.id === 'pme') && (
                <div
                  className={cn(
                    'rounded-xl border p-4 text-xs flex items-center justify-between gap-3',
                    activeStep.id === 'pme' && pathway === 'pdp'
                      ? 'bg-slate-900/60 border-slate-700 text-slate-300'
                      : activeStep.id === 'pme' && pathway === 'pme_pdp'
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                        : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 shrink-0" />
                    <span>
                      {activeStep.id === 'pdp'
                        ? 'O PDP é o eixo estruturante da intervenção em ambas as vias (PDP exclusivo e PME + PDP).'
                        : pathway === 'pme_pdp'
                          ? 'Etapa ATIVA e PRIORITÁRIA conforme decisão diagnóstica (Via PME + PDP).'
                          : pathway === 'pdp'
                            ? 'O Diagnóstico definiu a via PDP exclusivo — o PME está marcado como opcional, mas permanece disponível se novos estressores surgirem.'
                            : 'Defina o caminho na etapa de Diagnóstico para sinalizar se o PME é obrigatório ou opcional neste caso.'}
                    </span>
                  </div>
                  {openTool && activeStep.id === 'pdp' && (
                    <button
                      onClick={() => openTool('thp-training', selectedPatientId || undefined)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 font-bold shrink-0"
                    >
                      Abrir Treino THP
                    </button>
                  )}
                </div>
              )}

              {/* Clinical Notes & Findings */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5" />
                    Achados-Chave de {activeStep.label}
                  </label>
                  <textarea
                    value={activeStep.keyFindings}
                    onChange={(e) =>
                      updateAssessment((prev) => {
                        const cur = prev.steps[activeStep.id];
                        const nextVal = e.target.value;
                        const nextStatus: ThpStepStatus =
                          cur.manualStatusOverride ||
                          (cur.syncedCount > 0
                            ? 'completed'
                            : nextVal.trim() || cur.clinicalNotes.trim()
                              ? 'in_progress'
                              : 'pending');
                        return {
                          ...prev,
                          steps: {
                            ...prev.steps,
                            [activeStep.id]: {
                              ...cur,
                              keyFindings: nextVal,
                              status: nextStatus,
                            },
                          },
                        };
                      })
                    }
                    rows={3}
                    placeholder="Resuma os principais indicadores, escores, esquemas, estressores ou padrões identificados nesta etapa..."
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Anotações Clínicas &amp; Encaminhamentos para a Próxima Etapa
                  </label>
                  <textarea
                    value={activeStep.clinicalNotes}
                    onChange={(e) =>
                      updateAssessment((prev) => {
                        const cur = prev.steps[activeStep.id];
                        const nextVal = e.target.value;
                        const nextStatus: ThpStepStatus =
                          cur.manualStatusOverride ||
                          (cur.syncedCount > 0
                            ? 'completed'
                            : nextVal.trim() || cur.keyFindings.trim()
                              ? 'in_progress'
                              : 'pending');
                        return {
                          ...prev,
                          steps: {
                            ...prev.steps,
                            [activeStep.id]: {
                              ...cur,
                              clinicalNotes: nextVal,
                              status: nextStatus,
                            },
                          },
                        };
                      })
                    }
                    rows={4}
                    placeholder="Observações de sessão, tarefas de casa combinadas, ajustes necessários..."
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Footer Previous / Next Step Navigation */}
              <div className="flex items-center justify-between pt-2 no-print">
                <button
                  onClick={() => setActiveView(prevStepId || 'overview')}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-300 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {prevStepId ? `Anterior: ${assessment.steps[prevStepId]?.label}` : 'Visão Geral'}
                </button>

                {nextStepId ? (
                  <button
                    onClick={() => setActiveView(nextStepId)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition-colors"
                  >
                    Próxima: {assessment.steps[nextStepId]?.label}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => setActiveView('overview')}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white transition-colors"
                  >
                    Concluir e Ver Mapa Geral
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}
