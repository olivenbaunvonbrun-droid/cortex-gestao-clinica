import React, { useState, useMemo } from 'react';
import {
  Activity,
  BarChart3,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Compass,
  Edit3,
  Eye,
  FileText,
  Folder,
  GitBranch,
  Layers,
  MessageCircle,
  Plus,
  Save,
  Shield,
  Sparkles,
  Stethoscope,
  Target,
  TrendingUp,
  X
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import type { Patient, MedicalRecord, Attachment } from '../../lib/db';
import { cn, formatDate } from '../../lib/utils';
import { PocketCardGeneratorModal } from '../Common/PocketCardGeneratorModal';

export interface ClinicalDiagnosisRecord {
  topographic: string;
  contextualFunctional: string;
  priorityHps: string;
  updatedAt?: string;
}

interface PatientEcosystemDashboardProps {
  patient: Patient;
  record: MedicalRecord;
  timelineEvents: any[];
  attachments: Attachment[];
  treatmentPlan: { goals: { text: string; completed: boolean }[]; notes: string };
  longitudinalSummary: string;
  onSaveDiagnosis: (diag: ClinicalDiagnosisRecord) => Promise<void>;
  onSelectEvent: (event: any) => void;
  onSwitchTab: (tab: 'ecosystem' | 'evolutions' | 'timeline' | 'documents' | 'treatment' | 'longitudinal') => void;
  openTool?: (toolId: string, patientId?: string | null) => void;
}

function extractAutoDiagnosis(record: MedicalRecord): { topographic: string; functional: string; source: string } {
  const saved: ClinicalDiagnosisRecord | undefined = record.anamneseData?.clinicalDiagnosis;
  if (saved && (saved.topographic?.trim() || saved.contextualFunctional?.trim())) {
    return {
      topographic: saved.topographic || '',
      functional: saved.contextualFunctional || '',
      source: 'Definido no Prontuário'
    };
  }

  for (const entry of record.entradas || []) {
    const meta = entry.metadata || {};
    if (meta.pciData?.diagTopo || meta.pciData?.diagFunc) {
      return {
        topographic: meta.pciData.diagTopo || '',
        functional: meta.pciData.diagFunc || '',
        source: 'Extraído do PCI'
      };
    }
    if (meta.tdmEcosystemData?.laudo?.hipoteseDiagnostica) {
      return {
        topographic: meta.tdmEcosystemData.laudo.hipoteseDiagnostica,
        functional: 'Transtorno por Desamparo Generalizado (ref. TDM)',
        source: 'Extraído do Ecossistema TDM'
      };
    }
    if (meta.tdahEcosystemData?.laudo?.conclusao) {
      return {
        topographic: meta.tdahEcosystemData.laudo.conclusao.slice(0, 180),
        functional: '',
        source: 'Extraído do Ecossistema TDAH'
      };
    }
    if (meta.psidiagnosticData?.diagnosis || meta.psidiagnosticData?.hipotese) {
      return {
        topographic: meta.psidiagnosticData.diagnosis || meta.psidiagnosticData.hipotese,
        functional: '',
        source: 'Extraído do Psicodiagnóstico'
      };
    }
  }

  return { topographic: '', functional: '', source: '' };
}

const SCALE_TOOLS_CATALOG = [
  { type: 'ysq', toolId: 'ysq-smart', label: 'YSQ-S3 (Esquemas)', category: 'Escala' },
  { type: 'ihs', toolId: 'ihs-digital', label: 'IHS-Del-Prette', category: 'Escala' },
  { type: 'ihp_pr', toolId: 'ihp-pr-digital', label: 'IHP-PR (10 HPs)', category: 'Escala' },
  { type: 'tdah', toolId: 'tdah-asrs18', label: 'ASRS-18 (TDAH)', category: 'Escala' },
  { type: 'tdah-ecosystem', toolId: 'tdah-ecosystem', label: 'Ecossistema TDAH', category: 'Ecossistema' },
  { type: 'tdm-ecosystem', toolId: 'tdm-ecosystem', label: 'Ecossistema TDM (Depressão)', category: 'Ecossistema' }
];

const FORMULATION_TOOLS_CATALOG = [
  { type: 'pci', toolId: 'plano-clinico', label: 'PCI (Plano Clínico)', category: 'Formulação' },
  { type: 'dfc', toolId: 'dfc-assistido', label: 'DFC (Conceitualização)', category: 'Formulação' },
  { type: 'rid', toolId: 'rid-inteligente', label: 'RID Inteligente', category: 'Formulação' },
  { type: 'linha_vida', toolId: 'linha-vida', label: 'Linha da Vida', category: 'Biografia' },
  { type: 'psidiagnostic', toolId: 'psidiagnostic-pro', label: 'Psicodiagnóstico', category: 'Diagnóstico' }
];

export const PatientEcosystemDashboard: React.FC<PatientEcosystemDashboardProps> = ({
  patient,
  record,
  timelineEvents,
  attachments,
  treatmentPlan,
  longitudinalSummary,
  onSaveDiagnosis,
  onSelectEvent,
  onSwitchTab,
  openTool
}) => {
  const autoDiag = useMemo(() => extractAutoDiagnosis(record), [record]);
  const savedDiag: ClinicalDiagnosisRecord | undefined = record.anamneseData?.clinicalDiagnosis;

  const [isEditingDiag, setIsEditingDiag] = useState(false);
  const [diagTopo, setDiagTopo] = useState(savedDiag?.topographic ?? autoDiag.topographic);
  const [diagFunc, setDiagFunc] = useState(savedDiag?.contextualFunctional ?? autoDiag.functional);
  const [priorityHps, setPriorityHps] = useState(savedDiag?.priorityHps ?? '');
  const [isSavingDiag, setIsSavingDiag] = useState(false);
  const [isPocketCardOpen, setIsPocketCardOpen] = useState(false);

  // Sync local edit state when patient changes
  React.useEffect(() => {
    setDiagTopo(savedDiag?.topographic ?? autoDiag.topographic);
    setDiagFunc(savedDiag?.contextualFunctional ?? autoDiag.functional);
    setPriorityHps(savedDiag?.priorityHps ?? '');
    setIsEditingDiag(false);
  }, [patient.id, savedDiag?.topographic, savedDiag?.contextualFunctional, savedDiag?.priorityHps, autoDiag.topographic, autoDiag.functional]);

  // Categorized entries from timelineEvents
  const clinicalEvents = useMemo(
    () => timelineEvents.filter(e => e.type !== 'appointment' && e.type !== 'attachment'),
    [timelineEvents]
  );

  const evolutionsEvents = useMemo(
    () => clinicalEvents.filter(e => e.type === 'evolution' || e.type === 'registro_atendimento'),
    [clinicalEvents]
  );

  const scaleEvents = useMemo(
    () => clinicalEvents.filter(e => ['ysq', 'ihs', 'ihp_pr', 'tdah', 'tdah-ecosystem', 'tdm-ecosystem'].includes(e.type)),
    [clinicalEvents]
  );

  const formulationEvents = useMemo(
    () => clinicalEvents.filter(e => ['pci', 'dfc', 'rid', 'linha_vida', 'psidiagnostic'].includes(e.type)),
    [clinicalEvents]
  );

  const interventionEvents = useMemo(
    () => clinicalEvents.filter(e => ['thp', 'psicometrik'].includes(e.type)),
    [clinicalEvents]
  );

  // 5-Stage Patient Progress Track
  const hasIntake = Boolean(patient.contratoTerapeuticoHtml || evolutionsEvents.length > 0 || formulationEvents.some(e => e.type === 'linha_vida'));
  const hasScales = scaleEvents.length > 0;
  const hasDiagnosisOrFormulation = Boolean(autoDiag.topographic || autoDiag.functional || formulationEvents.length > 0);
  const hasIntervention = Boolean(interventionEvents.length > 0 || treatmentPlan.goals.length > 0);
  const hasLongitudinal = Boolean(longitudinalSummary?.trim() || evolutionsEvents.length >= 3);

  const journeySteps = [
    {
      num: 1,
      title: 'Acolhimento & Biografia',
      done: hasIntake,
      detail: hasIntake ? `${evolutionsEvents.length} sessão(ões) / cadastro ativo` : 'Iniciar registro inicial',
      actionLabel: 'Registrar Sessão',
      onClick: () => onSwitchTab('evolutions')
    },
    {
      num: 2,
      title: 'Escalas & Psicometria',
      done: hasScales,
      detail: hasScales ? `${scaleEvents.length} avaliação(ões) aplicada(s)` : 'Nenhuma escala aplicada',
      actionLabel: 'Aplicar IHP-PR',
      onClick: () => openTool?.('ihp-pr-digital', patient.id)
    },
    {
      num: 3,
      title: 'Formulação & Diagnóstico',
      done: hasDiagnosisOrFormulation,
      detail: autoDiag.topographic ? 'Hipótese definida' : formulationEvents.length > 0 ? `${formulationEvents.length} formulação(ões)` : 'Pendente',
      actionLabel: 'Abrir PCI',
      onClick: () => openTool?.('plano-clinico', patient.id)
    },
    {
      num: 4,
      title: 'Intervenção & HPs',
      done: hasIntervention,
      detail: `${interventionEvents.length} recurso(s) • ${treatmentPlan.goals.filter(g => g.completed).length}/${treatmentPlan.goals.length} metas`,
      actionLabel: 'Plano & Metas',
      onClick: () => onSwitchTab('treatment')
    },
    {
      num: 5,
      title: 'Evolução Longitudinal',
      done: hasLongitudinal,
      detail: longitudinalSummary ? 'Síntese IA gerada' : `${evolutionsEvents.length} evolução(ões)`,
      actionLabel: 'Perfil IA',
      onClick: () => onSwitchTab('longitudinal')
    }
  ];

  const completedStepsCount = journeySteps.filter(s => s.done).length;
  const journeyPct = Math.round((completedStepsCount / journeySteps.length) * 100);

  // Longitudinal Before x After Comparator (IHP-PR or YSQ-S3)
  const longitudinalComparison = useMemo(() => {
    const extractIhpScores = (ev: any): Record<string, number> | null => {
      const meta = ev?.rawEntry?.metadata || ev?.metadata || {};
      const ihp = meta.ihpData || meta.ihpPrData || meta.results;
      if (!ihp) return null;
      const out: Record<string, number> = {};
      if (Array.isArray(ihp.habilidades)) {
        for (const h of ihp.habilidades) {
          if (h?.name && typeof h?.score === 'number') out[h.name.slice(0, 14)] = Math.round(h.score);
        }
      } else if (ihp.scores && typeof ihp.scores === 'object') {
        for (const [k, v] of Object.entries(ihp.scores)) {
          if (typeof v === 'number') out[k.slice(0, 14)] = Math.round(v);
        }
      } else if (ihp.subscaleScores && typeof ihp.subscaleScores === 'object') {
        for (const [k, v] of Object.entries(ihp.subscaleScores)) {
          if (typeof v === 'number') out[k.slice(0, 14)] = Math.round(v);
        }
      }
      return Object.keys(out).length > 0 ? out : null;
    };

    const extractYsqScores = (ev: any): Record<string, number> | null => {
      const meta = ev?.rawEntry?.metadata || ev?.metadata || {};
      const ysq = meta.ysqData || meta.results;
      if (!ysq) return null;
      const out: Record<string, number> = {};
      if (Array.isArray(ysq.schemas)) {
        for (const s of ysq.schemas.slice(0, 8)) {
          if (s?.name && typeof s?.average === 'number') out[s.name.slice(0, 14)] = Number(s.average.toFixed(1));
        }
      } else if (ysq.schemaAverages && typeof ysq.schemaAverages === 'object') {
        for (const [k, v] of Object.entries(ysq.schemaAverages).slice(0, 8)) {
          if (typeof v === 'number') out[k.slice(0, 14)] = Number(v.toFixed(1));
        }
      }
      return Object.keys(out).length > 0 ? out : null;
    };

    const ihpList = scaleEvents.filter(e => e.type === 'ihp_pr');
    if (ihpList.length >= 2) {
      const latest = extractIhpScores(ihpList[0]);
      const first = extractIhpScores(ihpList[ihpList.length - 1]);
      if (latest && first) {
        const keys = Array.from(new Set([...Object.keys(first), ...Object.keys(latest)])).slice(0, 10);
        return {
          instrument: 'IHP-PR (10 Habilidades Psicológicas)',
          mode: 'compare' as const,
          firstDate: formatDate(ihpList[ihpList.length - 1].data),
          latestDate: formatDate(ihpList[0].data),
          data: keys.map(k => ({ name: k, Antes: first[k] ?? 0, Atual: latest[k] ?? 0 }))
        };
      }
    }

    const ysqList = scaleEvents.filter(e => e.type === 'ysq');
    if (ysqList.length >= 2) {
      const latest = extractYsqScores(ysqList[0]);
      const first = extractYsqScores(ysqList[ysqList.length - 1]);
      if (latest && first) {
        const keys = Array.from(new Set([...Object.keys(first), ...Object.keys(latest)])).slice(0, 8);
        return {
          instrument: 'YSQ-S3 (Média dos Esquemas)',
          mode: 'compare' as const,
          firstDate: formatDate(ysqList[ysqList.length - 1].data),
          latestDate: formatDate(ysqList[0].data),
          data: keys.map(k => ({ name: k, Antes: first[k] ?? 0, Atual: latest[k] ?? 0 }))
        };
      }
    }

    if (ihpList.length === 1) {
      const latest = extractIhpScores(ihpList[0]);
      if (latest) {
        return {
          instrument: 'IHP-PR (Perfil Atual — Linha de Base)',
          mode: 'single' as const,
          firstDate: formatDate(ihpList[0].data),
          latestDate: formatDate(ihpList[0].data),
          data: Object.entries(latest).slice(0, 10).map(([k, v]) => ({ name: k, Atual: v }))
        };
      }
    }

    return null;
  }, [scaleEvents]);

  // Live FI = (10 HPs × 6D's) / 5P's operational summary
  const fiMetrics = useMemo(() => {
    const goalsTotal = treatmentPlan.goals.length;
    const goalsDone = treatmentPlan.goals.filter(g => g.completed).length;
    const hpsScore = Math.min(100, Math.round(journeyPct * 0.6 + Math.min(40, interventionEvents.length * 10)));
    const sixDsScore = goalsTotal > 0 ? Math.round((goalsDone / goalsTotal) * 100) : Math.min(100, evolutionsEvents.length * 15);
    const hasActiveDiagnosis = Boolean(autoDiag.topographic || autoDiag.functional);
    return { hpsScore, sixDsScore, hasActiveDiagnosis };
  }, [journeyPct, interventionEvents.length, treatmentPlan.goals, evolutionsEvents.length, autoDiag.topographic, autoDiag.functional]);

  const pocketCardPreset = useMemo(() => {
    const pendingGoals = treatmentPlan.goals.filter(g => !g.completed).map(g => g.text).slice(0, 3);
    const hpList = savedDiag?.priorityHps?.trim();
    return {
      template: 'missao' as const,
      patientName: patient.nome,
      badge: hpList ? `MISSÃO THP • ${hpList.slice(0, 32).toUpperCase()}` : 'MISSÃO INTERSESSÃO • CORTEX',
      title: 'Meu Plano Prático da Semana',
      premise: autoDiag.functional
        ? `Foco funcional: substituir armadilhas de alívio imediato por ações alinhadas aos meus valores.`
        : 'Pequenas repetições conscientes entre sessões constroem novas habilidades psicológicas duradouras.',
      actions:
        pendingGoals.length > 0
          ? pendingGoals
          : [
              'Observar e registrar 1 gatilho emocional relevante da semana.',
              'Praticar a habilidade psicológica alvo em pelo menos 1 situação real.',
              'Preservar 1 atividade de bem-estar nas 6D\'s (saúde, lazer ou vínculos).'
            ],
      footerNote: 'Compartilhe seus aprendizados na próxima sessão. — Cortex Gestão Clínica'
    };
  }, [patient.nome, savedDiag?.priorityHps, treatmentPlan.goals, autoDiag.functional]);

  const handleSaveDiagClick = async () => {
    setIsSavingDiag(true);
    try {
      await onSaveDiagnosis({
        topographic: diagTopo.trim(),
        contextualFunctional: diagFunc.trim(),
        priorityHps: priorityHps.trim(),
        updatedAt: new Date().toISOString()
      });
      setIsEditingDiag(false);
    } finally {
      setIsSavingDiag(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-400">
      {/* 1. PAINEL DE DIAGNÓSTICO & FORMULAÇÃO DO PACIENTE */}
      <div className="rounded-3xl bg-gradient-to-br from-primary/10 via-bg-sidebar/70 to-indigo-500/10 border border-primary/25 p-6 space-y-4 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary shrink-0">
              <Stethoscope size={18} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-primary">
                  Diagnóstico & Direção Clínica do Caso
                </span>
                {autoDiag.source && (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-text-dim">
                    {autoDiag.source}
                  </span>
                )}
              </div>
              <p className="text-xs text-text-dim mt-0.5">
                Consolidação rápida do diagnóstico topográfico (DSM-5-TR/CID-11), formulação contextual-funcional e HPs alvo.
              </p>
            </div>
          </div>

          {!isEditingDiag ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPocketCardOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[10px] font-black uppercase tracking-wider text-emerald-300 transition-all cursor-pointer"
                title="Gerar Cartão de Bolso (PNG) ou Missão Intersessão para WhatsApp"
              >
                <MessageCircle size={12} /> Cartão / Missão WhatsApp
              </button>
              <button
                type="button"
                onClick={() => setIsEditingDiag(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-bg-card hover:bg-primary/15 border border-border-subtle hover:border-primary/40 text-[10px] font-black uppercase tracking-wider text-text-main hover:text-primary transition-all cursor-pointer"
              >
                <Edit3 size={12} /> {autoDiag.topographic || autoDiag.functional ? 'Atualizar Diagnóstico' : 'Definir Diagnóstico'}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditingDiag(false)}
                className="px-3 py-1.5 rounded-xl bg-bg-card border border-border-subtle text-[10px] font-bold text-text-dim hover:text-text-main cursor-pointer flex items-center gap-1"
              >
                <X size={12} /> Cancelar
              </button>
              <button
                type="button"
                disabled={isSavingDiag}
                onClick={handleSaveDiagClick}
                className="px-3.5 py-1.5 rounded-xl bg-primary text-bg-deep text-[10px] font-black uppercase tracking-wider cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Save size={12} /> {isSavingDiag ? 'Salvando...' : 'Salvar no Prontuário'}
              </button>
            </div>
          )}
        </div>

        {!isEditingDiag ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-bg-card/80 border border-border-subtle space-y-1">
              <span className="text-[9px] font-black uppercase tracking-widest text-amber-400 block">
                Hipótese / Diagnóstico Topográfico
              </span>
              <p className="text-xs font-semibold text-text-main leading-relaxed">
                {autoDiag.topographic || 'Ainda não definido — clique em "Definir Diagnóstico" ou aplique PCI / Psicodiagnóstico.'}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-bg-card/80 border border-border-subtle space-y-1">
              <span className="text-[9px] font-black uppercase tracking-widest text-cyan-400 block">
                Diagnóstico Contextual-Funcional
              </span>
              <p className="text-xs font-semibold text-text-main leading-relaxed">
                {autoDiag.functional || 'Contingências mantenedoras e função do comportamento ainda não registradas.'}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-bg-card/80 border border-border-subtle space-y-1">
              <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400 block">
                Habilidades Psicológicas Prioritárias (THP)
              </span>
              <p className="text-xs font-semibold text-text-main leading-relaxed">
                {savedDiag?.priorityHps || 'Defina as HPs prioritárias da trilha terapêutica deste paciente.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-amber-400">Diagnóstico Topográfico (DSM-5-TR / CID-11)</label>
              <textarea
                rows={3}
                value={diagTopo}
                onChange={(e) => setDiagTopo(e.target.value)}
                placeholder="Ex: Transtorno Depressivo Maior (moderado) / TDAH apresentação combinada..."
                className="w-full p-3 rounded-xl bg-bg-deep border border-border-subtle text-xs text-text-main focus:outline-none focus:border-primary resize-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-cyan-400">Diagnóstico Contextual-Funcional</label>
              <textarea
                rows={3}
                value={diagFunc}
                onChange={(e) => setDiagFunc(e.target.value)}
                placeholder="Ex: Transtorno por Desamparo Generalizado mantido por esquiva (R-) e armadilhas de reforço..."
                className="w-full p-3 rounded-xl bg-bg-deep border border-border-subtle text-xs text-text-main focus:outline-none focus:border-primary resize-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-emerald-400">HPs Prioritárias na Trilha (10 HPs)</label>
              <textarea
                rows={3}
                value={priorityHps}
                onChange={(e) => setPriorityHps(e.target.value)}
                placeholder="Ex: Autorregulação Emocional, RRO, Imunidade Social, Autocontrole..."
                className="w-full p-3 rounded-xl bg-bg-deep border border-border-subtle text-xs text-text-main focus:outline-none focus:border-primary resize-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* 2. KPIs VISUAIS DO ECOSSISTEMA DO PACIENTE */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onSwitchTab('evolutions')}
          className="p-4 rounded-2xl bg-bg-sidebar/50 hover:bg-bg-sidebar border border-border-subtle text-left transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-text-dim mb-1.5">
            <span className="text-[9px] font-black uppercase tracking-widest">Sessões & Evoluções</span>
            <FileText size={14} className="text-primary" />
          </div>
          <div className="text-2xl font-display font-black text-text-main">{evolutionsEvents.length}</div>
          <div className="text-[10px] text-text-dim mt-0.5">Registros clínicos ativos</div>
        </button>

        <button
          type="button"
          onClick={() => onSwitchTab('timeline')}
          className="p-4 rounded-2xl bg-bg-sidebar/50 hover:bg-bg-sidebar border border-border-subtle text-left transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-text-dim mb-1.5">
            <span className="text-[9px] font-black uppercase tracking-widest">Escalas & Testes</span>
            <ClipboardCheck size={14} className="text-amber-400" />
          </div>
          <div className="text-2xl font-display font-black text-text-main">{scaleEvents.length}</div>
          <div className="text-[10px] text-text-dim mt-0.5">Avaliações psicométricas</div>
        </button>

        <button
          type="button"
          onClick={() => onSwitchTab('treatment')}
          className="p-4 rounded-2xl bg-bg-sidebar/50 hover:bg-bg-sidebar border border-border-subtle text-left transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-text-dim mb-1.5">
            <span className="text-[9px] font-black uppercase tracking-widest">Recursos & HPs</span>
            <Layers size={14} className="text-emerald-400" />
          </div>
          <div className="text-2xl font-display font-black text-text-main">{formulationEvents.length + interventionEvents.length}</div>
          <div className="text-[10px] text-text-dim mt-0.5">
            {treatmentPlan.goals.filter(g => g.completed).length}/{treatmentPlan.goals.length} metas concluídas
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSwitchTab('documents')}
          className="p-4 rounded-2xl bg-bg-sidebar/50 hover:bg-bg-sidebar border border-border-subtle text-left transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-text-dim mb-1.5">
            <span className="text-[9px] font-black uppercase tracking-widest">Documentos & Anexos</span>
            <Folder size={14} className="text-cyan-400" />
          </div>
          <div className="text-2xl font-display font-black text-text-main">{attachments.length}</div>
          <div className="text-[10px] text-text-dim mt-0.5">Arquivos e laudos anexos</div>
        </button>
      </div>

      {/* 3. TRILHA DE PROGRESSO CLÍNICO DO PACIENTE (5 ETAPAS) */}
      <div className="rounded-3xl bg-bg-sidebar/40 border border-border-subtle p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-black uppercase tracking-widest text-text-main flex items-center gap-2">
              <Compass size={15} className="text-primary" /> Trilha de Progresso do Paciente no Ecossistema
            </h3>
            <p className="text-[11px] text-text-dim mt-0.5">
              Acompanhamento visual automático das etapas clínicas já concluídas e próximos passos sugeridos.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase text-text-dim">{completedStepsCount}/5 etapas</span>
            <span className="text-sm font-black font-mono text-primary bg-primary/15 border border-primary/30 px-2.5 py-0.5 rounded-full">
              {journeyPct}%
            </span>
          </div>
        </div>

        <div className="h-2 bg-bg-deep rounded-full overflow-hidden border border-border-subtle">
          <div
            className="h-full bg-gradient-to-r from-primary via-cyan-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${journeyPct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {journeySteps.map(step => (
            <div
              key={step.num}
              className={cn(
                'p-3.5 rounded-2xl border flex flex-col justify-between gap-2.5 transition-all',
                step.done
                  ? 'bg-emerald-500/[0.06] border-emerald-500/35'
                  : 'bg-bg-card/60 border-border-subtle hover:border-primary/30'
              )}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className={cn('text-[9px] font-black uppercase tracking-wider', step.done ? 'text-emerald-400' : 'text-text-dim')}>
                    Etapa {step.num}
                  </span>
                  <CheckCircle2 size={14} className={step.done ? 'text-emerald-400' : 'text-text-dim/30'} />
                </div>
                <div className="text-xs font-bold text-text-main leading-snug">{step.title}</div>
                <div className="text-[10px] text-text-dim leading-snug">{step.detail}</div>
              </div>
              <button
                type="button"
                onClick={step.onClick}
                className="w-full py-1.5 px-2.5 rounded-xl bg-bg-deep hover:bg-primary/15 border border-border-subtle hover:border-primary/40 text-[10px] font-bold text-text-main hover:text-primary transition-all cursor-pointer"
              >
                {step.actionLabel}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 3.5 PAINEL VIVO DA EQUAÇÃO FI + COMPARATIVO LONGITUDINAL ANTES × DEPOIS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Painel Equação FI */}
        <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-indigo-500/[0.08] via-bg-sidebar/50 to-cyan-500/[0.06] border border-indigo-500/25 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300 flex items-center gap-1.5">
                <Sparkles size={13} /> Equação da Felicidade Integral (THP)
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200">
                FI = (10 HPs × 6D&apos;s) / 5P&apos;s
              </span>
            </div>
            <p className="text-[11px] text-text-dim leading-relaxed">
              Bússola clínica integrando desenvolvimento das <strong>10 Habilidades Psicológicas</strong>, equilíbrio nas <strong>6 Dimensões da Vida</strong> e manejo das <strong>5 Patologias / Vulnerabilidades</strong>.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl bg-bg-card/70 border border-border-subtle">
              <div className="text-[9px] font-black uppercase tracking-wider text-cyan-400">10 HPs</div>
              <div className="text-lg font-black text-text-main mt-0.5">{fiMetrics.hpsScore}%</div>
              <div className="text-[10px] text-text-dim">Treino ativo</div>
            </div>
            <div className="p-3 rounded-2xl bg-bg-card/70 border border-border-subtle">
              <div className="text-[9px] font-black uppercase tracking-wider text-emerald-400">6D&apos;s / Metas</div>
              <div className="text-lg font-black text-text-main mt-0.5">{fiMetrics.sixDsScore}%</div>
              <div className="text-[10px] text-text-dim">Avanço funcional</div>
            </div>
            <div className="p-3 rounded-2xl bg-bg-card/70 border border-border-subtle">
              <div className="text-[9px] font-black uppercase tracking-wider text-amber-400">5P&apos;s</div>
              <div className="text-lg font-black text-text-main mt-0.5">{fiMetrics.hasActiveDiagnosis ? 'Mapeado' : 'Em foco'}</div>
              <div className="text-[10px] text-text-dim">Risco / função</div>
            </div>
          </div>

          {openTool && (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => openTool('atlas-contextual', patient.id)}
                className="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-[10px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <GitBranch size={12} /> Atlas Contextual
              </button>
              <button
                type="button"
                onClick={() => openTool('arsenal-thp', patient.id)}
                className="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-[10px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <Shield size={12} /> Arsenal THP
              </button>
            </div>
          )}
        </div>

        {/* Comparativo Longitudinal Antes x Depois */}
        <div className="lg:col-span-7 rounded-3xl bg-bg-sidebar/40 border border-border-subtle p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-text-main flex items-center gap-2">
                <BarChart3 size={14} className="text-emerald-400" /> Comparativo Longitudinal (Antes × Depois)
              </h4>
              <p className="text-[11px] text-text-dim mt-0.5">
                {longitudinalComparison
                  ? longitudinalComparison.mode === 'compare'
                    ? `${longitudinalComparison.instrument}: ${longitudinalComparison.firstDate} → ${longitudinalComparison.latestDate}`
                    : `${longitudinalComparison.instrument} (${longitudinalComparison.latestDate}) — aplique novamente para ver evolução comparada.`
                  : 'Aplique o IHP-PR ou YSQ-S3 duas vezes ao longo do tratamento para visualizar automaticamente o ganho terapêutico.'}
              </p>
            </div>
            {openTool && (
              <button
                type="button"
                onClick={() => openTool('ihp-pr-digital', patient.id)}
                className="px-3 py-1.5 rounded-xl bg-bg-deep hover:bg-primary/15 border border-border-subtle hover:border-primary/40 text-[10px] font-bold text-text-main hover:text-primary cursor-pointer"
              >
                + Reaplicar IHP-PR
              </button>
            )}
          </div>

          {longitudinalComparison ? (
            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={longitudinalComparison.data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={42} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(148,163,184,0.25)',
                      borderRadius: '12px',
                      fontSize: '11px',
                      color: '#f8fafc'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  {longitudinalComparison.mode === 'compare' && (
                    <Bar dataKey="Antes" fill="#64748b" radius={[4, 4, 0, 0]} />
                  )}
                  <Bar dataKey="Atual" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[160px] rounded-2xl bg-bg-card/40 border border-dashed border-border-subtle flex flex-col items-center justify-center text-center p-4 gap-2">
              <BarChart3 size={24} className="text-text-dim/40" />
              <p className="text-xs text-text-dim max-w-md">
                Assim que o paciente tiver aplicações salvas de <strong>IHP-PR</strong> ou <strong>YSQ-S3</strong>, o gráfico de evolução Antes × Depois aparecerá aqui para facilitar devolutivas visuais.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 4. MAPA 360° DE ESCALAS, TESTES, FORMULAÇÕES E RECURSOS DO PACIENTE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Escalas & Ecossistemas Diagnósticos */}
        <div className="rounded-3xl bg-bg-sidebar/40 border border-border-subtle p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-2">
              <Activity size={14} /> Escalas, Testes & Ecossistemas
            </h4>
            <span className="text-[10px] font-mono text-text-dim">{scaleEvents.length} registro(s)</span>
          </div>

          <div className="space-y-2">
            {SCALE_TOOLS_CATALOG.map(item => {
              const matched = scaleEvents.filter(e => e.type === item.type);
              const latest = matched[0];
              return (
                <div
                  key={item.type}
                  className={cn(
                    'p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all',
                    latest ? 'bg-amber-500/[0.05] border-amber-500/30' : 'bg-bg-card/50 border-border-subtle'
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={cn('w-2 h-2 rounded-full shrink-0', latest ? 'bg-emerald-400' : 'bg-text-dim/30')} />
                      <span className="text-xs font-bold text-text-main truncate">{item.label}</span>
                      {matched.length > 1 && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                          {matched.length}x
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-text-dim pl-4 mt-0.5">
                      {latest ? `Última aplicação: ${formatDate(latest.data)}` : 'Ainda não aplicado'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {latest && (
                      <button
                        type="button"
                        onClick={() => onSelectEvent(latest)}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Eye size={11} /> Ver
                      </button>
                    )}
                    {openTool && (
                      <button
                        type="button"
                        onClick={() => openTool(item.toolId, patient.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-bg-deep hover:bg-primary/15 text-text-dim hover:text-primary border border-border-subtle text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={11} /> {latest ? 'Nova' : 'Aplicar'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Formulação Clínica, Recursos Terapêuticos & Ferramentas */}
        <div className="rounded-3xl bg-bg-sidebar/40 border border-border-subtle p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              <Brain size={14} /> Formulação, THP & Recursos Terapêuticos
            </h4>
            <span className="text-[10px] font-mono text-text-dim">{formulationEvents.length + interventionEvents.length} registro(s)</span>
          </div>

          <div className="space-y-2">
            {FORMULATION_TOOLS_CATALOG.map(item => {
              const matched = formulationEvents.filter(e => e.type === item.type);
              const latest = matched[0];
              return (
                <div
                  key={item.type}
                  className={cn(
                    'p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all',
                    latest ? 'bg-cyan-500/[0.05] border-cyan-500/30' : 'bg-bg-card/50 border-border-subtle'
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={cn('w-2 h-2 rounded-full shrink-0', latest ? 'bg-emerald-400' : 'bg-text-dim/30')} />
                      <span className="text-xs font-bold text-text-main truncate">{item.label}</span>
                      {matched.length > 1 && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                          {matched.length}x
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-text-dim pl-4 mt-0.5">
                      {latest ? `Último registro: ${formatDate(latest.data)}` : 'Ainda não aplicado'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {latest && (
                      <button
                        type="button"
                        onClick={() => onSelectEvent(latest)}
                        className="px-2.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Eye size={11} /> Ver
                      </button>
                    )}
                    {openTool && (
                      <button
                        type="button"
                        onClick={() => openTool(item.toolId, patient.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-bg-deep hover:bg-primary/15 text-text-dim hover:text-primary border border-border-subtle text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={11} /> {latest ? 'Abrir' : 'Aplicar'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Biblioteca Psicometrik / THP Applied Items */}
            <div className="p-3 rounded-2xl border bg-emerald-500/[0.04] border-emerald-500/25 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <Target size={13} /> Ferramentas THP & Biblioteca Aplicadas ({interventionEvents.length})
                </span>
                {openTool && (
                  <button
                    type="button"
                    onClick={() => openTool('thp-training', patient.id)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-[10px] font-bold cursor-pointer"
                  >
                    Abrir THP
                  </button>
                )}
              </div>
              {interventionEvents.length === 0 ? (
                <p className="text-[10px] text-text-dim">Nenhuma ferramenta da Biblioteca Psicometrik ou THP salva ainda.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {interventionEvents.slice(0, 8).map((ev, idx) => (
                    <button
                      key={ev.timestamp || idx}
                      type="button"
                      onClick={() => onSelectEvent(ev)}
                      className="px-2.5 py-1 rounded-lg bg-bg-deep hover:bg-emerald-500/15 border border-border-subtle hover:border-emerald-500/40 text-[10px] font-semibold text-text-main truncate max-w-[230px] cursor-pointer"
                      title={`${ev.title} (${formatDate(ev.data)})`}
                    >
                      {ev.title.replace(/^Biblioteca Psicometrik - /, '')}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 5. ÚLTIMAS EVOLUÇÕES E ATALHO RÁPIDO */}
      <div className="rounded-3xl bg-bg-sidebar/40 border border-border-subtle p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-text-main flex items-center gap-2">
            <TrendingUp size={14} className="text-primary" /> Últimos Registros Clínicos
          </h4>
          <button
            type="button"
            onClick={() => onSwitchTab('evolutions')}
            className="text-[10px] font-black uppercase tracking-wider text-primary hover:underline cursor-pointer"
          >
            + Nova Evolução / Ver Todos →
          </button>
        </div>

        {clinicalEvents.length === 0 ? (
          <div className="p-6 rounded-2xl bg-bg-card/40 border border-border-subtle text-center text-xs text-text-dim">
            Nenhum registro clínico salvo para este paciente ainda. Clique em <strong>Evoluções</strong> ou aplique uma escala acima para iniciar a trilha.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {clinicalEvents.slice(0, 4).map((ev, idx) => (
              <button
                key={ev.timestamp || idx}
                type="button"
                onClick={() => onSelectEvent(ev)}
                className="p-3.5 rounded-2xl bg-bg-card/70 hover:bg-bg-card border border-border-subtle hover:border-primary/40 text-left transition-all cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-text-main truncate">{ev.title}</div>
                  <div className="text-[10px] text-text-dim mt-0.5">{formatDate(ev.data)}</div>
                </div>
                <Eye size={14} className="text-primary shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
      <PocketCardGeneratorModal
        isOpen={isPocketCardOpen}
        onClose={() => setIsPocketCardOpen(false)}
        preset={pocketCardPreset}
      />
    </div>
  );
};
