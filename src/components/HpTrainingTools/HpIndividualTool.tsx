import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  Save,
  FileText,
  ChevronRight,
  Shield,
  Activity,
  Brain,
  BookOpen,
  Award,
  Check,
  Copy,
  AlertTriangle,
  User,
  ArrowRight,
  Flame,
  X,
  Zap,
  TrendingDown,
  Layers,
  MessageSquare,
  CheckCircle,
  Target,
  Volume2,
  Printer,
  Eraser,
  Compass,
  Plus,
  Trash2,
  ClipboardCheck,
  MessageCircle
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { db, Paciente } from '../../lib/db';
import { HP_TOOLS_CONFIG, HpConfigItem } from './hpToolsConfig';
import { generateHpTrainingFeedback } from '../../services/geminiService';
import { PDP_STAGES, THP_HP_ECOSYSTEM_CATALOG } from '../../data/contextualFunctionalManual';
import { buildHpEcosystemPrintHtml } from './hpEcosystemReport';
import { HpToolsTrackPanel } from './HpToolsTrackPanel';
import { HP_TRACK_RESOURCES } from './hpTrackCatalog';
import { getManualWorksheetsForHp } from './manualWorksheetsCatalog';
import { PocketCardGeneratorModal } from '../Common/PocketCardGeneratorModal';

interface HpIndividualToolProps {
  hpId: string;
  activePatientId?: string;
  userId?: string;
  onClose?: () => void;
}

interface PracticeLogItem {
  id: string;
  date: string;
  exerciseTitle: string;
  notes: string;
  difficulty: number;
  aiFeedback?: string;
}

type PdpTabId = 'ferramentas' | 'motivacao' | 'autoconhecimento' | 'reestruturacao' | 'imersao' | 'reversao' | 'refinamento';

const DEFAULT_FOUR_LEVELS = {
  level1Topography: '',
  level2Antecedents: '',
  level3Consequences: '',
  level4History: ''
};

const DEFAULT_EXPOSURE_STATUS: Record<number, 'nao_iniciado' | 'em_treino' | 'conquistado'> = {
  1: 'em_treino',
  2: 'nao_iniciado',
  3: 'nao_iniciado',
  4: 'nao_iniciado'
};

export default function HpIndividualTool({ hpId, activePatientId, userId, onClose }: HpIndividualToolProps) {
  const config: HpConfigItem = HP_TOOLS_CONFIG[hpId] || HP_TOOLS_CONFIG['hp-autoconhecimento'];
  const manual = THP_HP_ECOSYSTEM_CATALOG[config.id];
  const IconComponent = config.icon;

  // Active Patient State
  const [patients, setPatients] = useState<Paciente[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(activePatientId || '');
  const [selectedPatient, setSelectedPatient] = useState<Paciente | null>(null);

  // Active PDP Stage Tab (Trilha de Ferramentas + 6 Etapas do PDP)
  const [activeTab, setActiveTab] = useState<PdpTabId>('ferramentas');
  const [completedTrackIds, setCompletedTrackIds] = useState<Record<string, boolean>>({});
  const [autoSavedAt, setAutoSavedAt] = useState<string | null>(null);
  const [isPocketCardOpen, setIsPocketCardOpen] = useState<boolean>(false);
  const isHydratingRef = useRef(false);

  // Etapa 1: Motivação & Valores
  const [selectedValues, setSelectedValues] = useState<string[]>([]);
  const [motivationContract, setMotivationContract] = useState<string>('');

  // Etapa 2: Autoconhecimento (Baseline + 4 Níveis)
  const [baselineAnswers, setBaselineAnswers] = useState<Record<string, number>>({});
  const [baselineSavedAt, setBaselineSavedAt] = useState<string | null>(null);
  const [fourLevels, setFourLevels] = useState(DEFAULT_FOUR_LEVELS);

  // Etapa 3: Reestruturação & Mentoriação
  const [customRestructuring, setCustomRestructuring] = useState<{ limiting: string; healthy: string }[]>([]);
  const [newLimiting, setNewLimiting] = useState('');
  const [newHealthy, setNewHealthy] = useState('');
  const [mentorshipModels, setMentorshipModels] = useState('');

  // Etapa 4: Imersão, Fichas Oficiais & Instrumento Interativo
  const [fichaResponses, setFichaResponses] = useState<Record<string, { answer: string; completed: boolean }>>({});
  const [immersionDone, setImmersionDone] = useState<Record<string, boolean>>({});

  // Etapa 5: Reversão (Role-Play, Exposição & Experienciação)
  const [reversaoSubTab, setReversaoSubTab] = useState<'roleplay' | 'exposure' | 'practice'>('roleplay');
  const [selectedRolePlayTier, setSelectedRolePlayTier] = useState<1 | 2>(1);
  const [rolePlayFeedbackNotes, setRolePlayFeedbackNotes] = useState<string>('');
  const [rolePlayDifficulty, setRolePlayDifficulty] = useState<number>(3);
  const [exposureStatus, setExposureStatus] = useState<Record<number, 'nao_iniciado' | 'em_treino' | 'conquistado'>>(DEFAULT_EXPOSURE_STATUS);
  const [logs, setLogs] = useState<PracticeLogItem[]>([]);
  const [newLogExercise, setNewLogExercise] = useState<string>(config.deliberateExercises[0]?.title || '');
  const [newLogNotes, setNewLogNotes] = useState<string>('');
  const [newLogDifficulty, setNewLogDifficulty] = useState<number>(3);

  // Etapa 6: Refinamento, Supervisor IA & Histórico
  const [refinementChecked, setRefinementChecked] = useState<Record<number, boolean>>({});
  const [externalFeedback, setExternalFeedback] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiResponse, setAiResponse] = useState<string>('');
  const [aiMode, setAiMode] = useState<'feedback' | 'simulation' | 'coping_card' | 'ecosystem_report'>('ecosystem_report');

  // Interactive Widgets State
  const [breathActive, setBreathActive] = useState<boolean>(false);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [breathSeconds, setBreathSeconds] = useState<number>(4);
  const [subjectiveDistress, setSubjectiveDistress] = useState<number>(5);
  const [urgeActive, setUrgeActive] = useState<boolean>(false);
  const [urgeTimeLeft, setUrgeTimeLeft] = useState<number>(180);
  const [thoughtInput, setThoughtInput] = useState<string>('');
  const [evFor, setEvFor] = useState<string>('');
  const [evAgainst, setEvAgainst] = useState<string>('');
  const [altThought, setAltThought] = useState<string>('');
  const [refusalReason, setRefusalReason] = useState<string>('');
  const [generatedRefusal, setGeneratedRefusal] = useState<string>('');
  const [savoringActivity, setSavoringActivity] = useState<string>('');
  const [savoringSenses, setSavoringSenses] = useState<string>('');

  // Load Patients
  useEffect(() => {
    const loadPatients = async () => {
      try {
        const list = (await db.pacientes.toArray()).filter(
          p => p.status !== 'inativo' || String(p.id) === String(activePatientId)
        );
        setPatients(list);
        if (activePatientId) {
          setSelectedPatientId(activePatientId);
        } else if (list.length > 0 && !selectedPatientId) {
          setSelectedPatientId(list[0].id);
        }
      } catch (err) {
        console.error('Erro ao carregar pacientes:', err);
      }
    };
    loadPatients();
  }, [activePatientId]);

  const getStorageKey = (patientId: string) => `cortex_hp_ecosystem_${config.id}_${patientId}`;
  const getLegacyStorageKey = (patientId: string) => `cortex_hp_${config.id}_${patientId}`;

  const resetLocalState = () => {
    setSelectedValues([]);
    setMotivationContract('');
    setBaselineAnswers({});
    setBaselineSavedAt(null);
    setFourLevels(DEFAULT_FOUR_LEVELS);
    setCustomRestructuring([]);
    setMentorshipModels('');
    setFichaResponses({});
    setImmersionDone({});
    setRolePlayFeedbackNotes('');
    setRolePlayDifficulty(3);
    setExposureStatus(DEFAULT_EXPOSURE_STATUS);
    setLogs([]);
    setRefinementChecked({});
    setExternalFeedback('');
    setAiResponse('');
    setCompletedTrackIds({});
    setThoughtInput('');
    setEvFor('');
    setEvAgainst('');
    setAltThought('');
    setRefusalReason('');
    setGeneratedRefusal('');
    setSavoringActivity('');
    setSavoringSenses('');
  };

  // Load persisted data on patient or HP change
  useEffect(() => {
    setNewLogExercise(config.deliberateExercises[0]?.title || '');
    if (!selectedPatientId) return;
    const p = patients.find(it => it.id === selectedPatientId) || null;
    setSelectedPatient(p);

    isHydratingRef.current = true;
    try {
      const raw = localStorage.getItem(getStorageKey(selectedPatientId)) || localStorage.getItem(getLegacyStorageKey(selectedPatientId));
      if (raw) {
        const data = JSON.parse(raw);
        setSelectedValues(data.selectedValues || []);
        setMotivationContract(data.motivationContract || '');
        setBaselineAnswers(data.baselineAnswers || {});
        setBaselineSavedAt(data.baselineSavedAt || null);
        setFourLevels(data.fourLevels || DEFAULT_FOUR_LEVELS);
        setCustomRestructuring(data.customRestructuring || []);
        setMentorshipModels(data.mentorshipModels || '');
        setFichaResponses(data.fichaResponses || {});
        setImmersionDone(data.immersionDone || {});
        setRolePlayFeedbackNotes(data.rolePlayFeedbackNotes || '');
        setRolePlayDifficulty(data.rolePlayDifficulty || 3);
        setExposureStatus(data.exposureStatus || DEFAULT_EXPOSURE_STATUS);
        setLogs(data.logs || []);
        setRefinementChecked(data.refinementChecked || {});
        setExternalFeedback(data.externalFeedback || '');
        setAiResponse(data.aiResponse || '');
        setCompletedTrackIds(data.completedTrackIds || {});
        if (data.updatedAt) {
          setAutoSavedAt(new Date(data.updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
        }
      } else {
        resetLocalState();
        setAutoSavedAt(null);
      }
    } catch (err) {
      console.error('Erro ao ler dados do ecossistema HP:', err);
    } finally {
      setTimeout(() => {
        isHydratingRef.current = false;
      }, 150);
    }
  }, [selectedPatientId, patients, config.id]);

  // Auto-save debounced to localStorage
  useEffect(() => {
    if (!selectedPatientId || isHydratingRef.current) return undefined;
    const timer = setTimeout(() => {
      try {
        const now = new Date();
        const payload = {
          hpId: config.id,
          hpName: config.name,
          patientId: selectedPatientId,
          selectedValues,
          motivationContract,
          baselineAnswers,
          baselineSavedAt,
          fourLevels,
          customRestructuring,
          mentorshipModels,
          fichaResponses,
          immersionDone,
          rolePlayFeedbackNotes,
          rolePlayDifficulty,
          exposureStatus,
          logs,
          refinementChecked,
          externalFeedback,
          aiResponse,
          completedTrackIds,
          updatedAt: now.toISOString()
        };
        localStorage.setItem(getStorageKey(selectedPatientId), JSON.stringify(payload));
        setAutoSavedAt(now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
      } catch (err) {
        console.error('Erro no auto-save do ecossistema HP:', err);
      }
    }, 350);
    const totalTrackResources =
    (HP_TRACK_RESOURCES[config.id]?.linkedTools.length || 0) + getManualWorksheetsForHp(config.id).length;
  const completedTrackCount = Object.values(completedTrackIds).filter(Boolean).length;

  return () => clearTimeout(timer);
  }, [
    selectedPatientId,
    config.id,
    config.name,
    selectedValues,
    motivationContract,
    baselineAnswers,
    baselineSavedAt,
    fourLevels,
    customRestructuring,
    mentorshipModels,
    fichaResponses,
    immersionDone,
    rolePlayFeedbackNotes,
    rolePlayDifficulty,
    exposureStatus,
    logs,
    refinementChecked,
    externalFeedback,
    aiResponse,
    completedTrackIds
  ]);

  // Score Calculations
  const calculateBaselineScore = () => {
    const questionKeys = config.baselineQuestions.map(q => q.id);
    let total = 0;
    questionKeys.forEach(key => {
      total += baselineAnswers[key] || 1;
    });
    const maxScore = questionKeys.length * 5;
    const percentage = Math.round((total / maxScore) * 100);
    return { total, maxScore, percentage };
  };

  const { total: totalScore, maxScore: maxPossible, percentage } = calculateBaselineScore();

  const getBaselineClassification = (pct: number) => {
    if (pct < 45) return { label: 'Déficit Significativo (Alvo Prioritário)', color: 'text-rose-400', badge: 'bg-rose-500/10 border-rose-500/30 text-rose-300' };
    if (pct <= 70) return { label: 'Repertório Moderado (Em Desenvolvimento)', color: 'text-amber-400', badge: 'bg-amber-500/10 border-amber-500/30 text-amber-300' };
    return { label: 'Habilidade Consolidada (Maestria)', color: 'text-emerald-400', badge: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' };
  };

  const classification = getBaselineClassification(percentage);

  const refinementTotal = manual?.refinementChecklist.length || 0;
  const refinementCount = Object.values(refinementChecked).filter(Boolean).length;
  const refinementPct = refinementTotal > 0 ? Math.round((refinementCount / refinementTotal) * 100) : 0;

  // Simulate full 6-stage PDP Ecosystem
  const handleSimulate = () => {
    const nowStr = new Date().toLocaleString('pt-BR');
    setSelectedValues((manual?.behavioralValues || []).slice(0, 3).map(v => v.name));
    setMotivationContract(
      `Comprometo-me a desenvolver ${config.name} com autorresponsabilidade, substituindo padrões automáticos de esquiva/punição por práticas deliberadas diárias alinhadas às minhas 6D's.`
    );

    const simulatedBaseline: Record<string, number> = { q1: 2, q2: 2, q3: 3, q4: 2 };
    setBaselineAnswers(simulatedBaseline);
    setBaselineSavedAt(nowStr);
    setFourLevels({
      level1Topography: `Pensamento automático recorrente: "${config.cognitiveHierarchy.automaticThought}". Tensão corporal em ombros/peito e tendência à resposta ${config.rolePlayScenarios[0]?.dysfunctionalType.toLowerCase() || 'evitativa'}.`,
      level2Antecedents: `Situações de cobrança, exposição avaliativa ou conflito interpessoal sob privação de descanso e necessidade frustrada de reconhecimento/autonomia.`,
      level3Consequences: `Curto prazo: alívio imediato da tensão (R-). Longo prazo: armadilha de reforço com queda de autoeficácia, sobrecarga e prejuízo nas dimensões DP/DI/DO.`,
      level4History: `Histórico ontogenético e sociogenético marcado por regras rígidas de perfeccionismo e pouca modelagem de ${config.name} na família de origem.`
    });

    setCustomRestructuring([
      {
        limiting: config.cognitiveHierarchy.intermediateRule,
        healthy: config.cognitiveHierarchy.healthyAdultReframing
      }
    ]);
    setMentorshipModels(`Observar colegas/mentores com alta maestria em ${config.name}, anotando postura não-verbal, escolhas verbais e gestão de limites.`);

    const simFichas: Record<string, { answer: string; completed: boolean }> = {};
    (manual?.manualFichas || []).forEach((f, idx) => {
      simFichas[f.code] = {
        completed: idx < 2,
        answer: idx < 2
          ? `Ficha ${f.code} aplicada em sessão: paciente identificou claramente os gatilhos e formulou resposta funcional alinhada aos valores da habilidade.`
          : ''
      };
    });
    setFichaResponses(simFichas);

    const simImmersion: Record<string, boolean> = {};
    (manual?.immersionSources || []).forEach((s, idx) => {
      simImmersion[s.title] = idx === 0;
    });
    setImmersionDone(simImmersion);

    if (config.interactiveToolType === 'evidence_matrix') {
      setThoughtInput(config.cognitiveHierarchy.automaticThought);
      setEvFor('Houve uma cobrança pontual na última reunião.');
      setEvAgainst('Histórico consistente de entregas de qualidade e avaliações positivas nos últimos 2 anos.');
      setAltThought(config.cognitiveHierarchy.healthyAdultReframing);
    } else if (config.interactiveToolType === 'assertive_shield') {
      setRefusalReason('Pedido de última hora fora do horário acordado');
      setGeneratedRefusal('Compreendo a urgência, mas minha agenda hoje já está fechada com prioridades pessoais. Posso avaliar apenas na segunda-feira.');
    } else if (config.interactiveToolType === 'savoring_scheduler') {
      setSavoringActivity('Café sem telas na varanda por 10 minutos observando a manhã');
      setSavoringSenses('Aroma do café, calor da caneca, ar fresco e desaceleração respiratória.');
    }

    setRolePlayFeedbackNotes(
      `Ensaio Comportamental (Tier 1): Paciente treinou postura não-verbal estável e Estrutura Verbal Tripla. Na 2ª repetição manteve tom sereno e sustentou o comportamento-alvo sem justificativas defensivas.`
    );
    setRolePlayDifficulty(3);
    setExposureStatus({ 1: 'conquistado', 2: 'em_treino', 3: 'nao_iniciado', 4: 'nao_iniciado' });

    const simLogs: PracticeLogItem[] = [
      {
        id: `log-sim-1-${Date.now()}`,
        date: new Date().toLocaleDateString('pt-BR'),
        exerciseTitle: `Reversão (Role-Play): ${config.rolePlayScenarios[0]?.title || 'Ensaio Comportamental'}`,
        difficulty: 3,
        notes: 'Ensaio realizado em consultório com boa assimilação da postura corporal e princípio libertador.'
      },
      {
        id: `log-sim-2-${Date.now()}`,
        date: new Date(Date.now() - 86400000 * 2).toLocaleDateString('pt-BR'),
        exerciseTitle: `Exposição Nível 1: ${config.exposureHierarchy[0]?.title || 'Exposição Graduada'}`,
        difficulty: 2,
        notes: 'Tarefa cumprida no ambiente natural; SUDS reduziu de 5 para 2 após execução.'
      }
    ];
    setLogs(simLogs);
    setRefinementChecked({ 0: true, 1: true, 2: false, 3: false, 4: false });
    setExternalFeedback('Pessoa de confiança relatou melhora visível na clareza e calma durante conversas desafiadoras nesta semana.');

    toast.success(`Simulação completa das 6 Etapas do PDP preenchida para ${config.name}!`);
  };

  // Clear Simulation / Reset HP Ecosystem
  const handleClearSimulation = () => {
    resetLocalState();
    if (selectedPatientId) {
      localStorage.removeItem(getStorageKey(selectedPatientId));
      localStorage.removeItem(getLegacyStorageKey(selectedPatientId));
    }
    setAutoSavedAt(null);
    toast.success(`Simulação e rascunho de ${config.name} limpos com sucesso.`);
  };

  // Print Ecosystem Report
  const handlePrintReport = () => {
    const html = buildHpEcosystemPrintHtml({
      config,
      manual,
      patientName: selectedPatient?.nome || 'Paciente',
      baselinePercentage: percentage,
      baselineScore: totalScore,
      baselineMax: maxPossible,
      baselineLabel: classification.label,
      selectedValues,
      motivationContract,
      fourLevels,
      customRestructuring,
      mentorshipModels,
      fichaResponses,
      immersionDone,
      rolePlayTier: selectedRolePlayTier,
      rolePlayNotes: rolePlayFeedbackNotes,
      rolePlayDifficulty,
      exposureStatus,
      refinementChecked,
      externalFeedback,
      aiResponse,
      logs
    });

    const win = window.open('', '_blank');
    if (win) {
      win.document.write(html);
      win.document.close();
      setTimeout(() => win.print(), 350);
    } else {
      toast.error('Pop-up bloqueado pelo navegador. Permita pop-ups para imprimir o relatório.');
    }
  };

  // Add Practice Log
  const handleAddLog = () => {
    if (!newLogNotes.trim()) {
      toast.error('Preencha as reflexões da prática antes de salvar.');
      return;
    }
    const item: PracticeLogItem = {
      id: `log_${Date.now()}`,
      date: new Date().toLocaleDateString('pt-BR'),
      exerciseTitle: newLogExercise,
      notes: newLogNotes,
      difficulty: newLogDifficulty
    };
    setLogs(prev => [item, ...prev]);
    setNewLogNotes('');
    toast.success('Treino prático registrado no histórico!');
  };

  const handleSaveRolePlayRehearsal = () => {
    if (!rolePlayFeedbackNotes.trim()) {
      toast.error('Digite as anotações do ensaio de role-play antes de salvar.');
      return;
    }
    const currentScenario = config.rolePlayScenarios.find(s => s.tier === selectedRolePlayTier) || config.rolePlayScenarios[0];
    const item: PracticeLogItem = {
      id: `roleplay_${Date.now()}`,
      date: new Date().toLocaleDateString('pt-BR'),
      exerciseTitle: `Reversão / Role-Play (Tier ${selectedRolePlayTier}): ${currentScenario.title}`,
      notes: rolePlayFeedbackNotes,
      difficulty: rolePlayDifficulty
    };
    setLogs(prev => [item, ...prev]);
    toast.success('Ensaio de Role-Play registrado no histórico!');
  };

  // Save to Medical Record (Prontuário)
  const handleSaveToProntuario = async () => {
    if (!selectedPatientId || !selectedPatient) {
      toast.error('Selecione um paciente para registrar no prontuário.');
      return;
    }

    try {
      const activePatient = await db.pacientes.get(selectedPatientId);
      if (!activePatient) {
        toast.error('Paciente não encontrado no banco.');
        return;
      }

      const fichasDone = Object.entries(fichaResponses)
        .filter(([, v]) => v.completed || v.answer.trim())
        .map(([code, v]) => `- [${v.completed ? 'Concluída' : 'Em andamento'}] ${code}: ${v.answer || 'Aplicada em sessão'}`)
        .join('\n');

      const evolucaoTexto = `
[ECOSSISTEMA DE TREINAMENTO DE HABILIDADE PSICOLÓGICA (THP — PROTOCOLO PDP 6 ETAPAS)]
Habilidade Foco: ${config.shortTitle} (${manual ? `Habilidade ${manual.classification}` : `HP #${config.number}`})
Dimensões 6D: ${manual?.linkedDimensions.join(', ') || 'Transversal'}
Data: ${new Date().toLocaleDateString('pt-BR')}

1. MOTIVAÇÃO & VALORES:
Valores Prioritários: ${selectedValues.length > 0 ? selectedValues.join(', ') : 'Não selecionados'}
Contrato de Autorresponsabilidade: ${motivationContract || 'Em construção'}

2. AUTOCONHECIMENTO (BASELINE & 4 NÍVEIS):
Baseline: ${percentage}% (${totalScore}/${maxPossible} pts) — ${classification.label}
- 1º Nível (Topografia): ${fourLevels.level1Topography || 'Não registrado'}
- 2º Nível (Antecedentes/Necessidades): ${fourLevels.level2Antecedents || 'Não registrado'}
- 3º Nível (Consequências/Armadilhas): ${fourLevels.level3Consequences || 'Não registrado'}
- 4º Nível (Histórico Formativo): ${fourLevels.level4History || 'Não registrado'}

3. REESTRUTURAÇÃO & MENTORIAÇÃO:
Modelos/Mentores: ${mentorshipModels || 'Não registrado'}
Reestruturações Personalizadas: ${customRestructuring.length > 0 ? customRestructuring.map(r => `"${r.limiting}" -> "${r.healthy}"`).join(' | ') : 'Tabela base do manual trabalhada'}

4. IMERSÃO & FICHAS OFICIAIS:
${fichasDone || 'Nenhuma ficha preenchida nesta sessão.'}

5. REVERSÃO (ROLE-PLAY & EXPOSIÇÃO):
Ensaio (Tier ${selectedRolePlayTier}, Dificuldade ${rolePlayDifficulty}/5): ${rolePlayFeedbackNotes || 'Não registrado'}
Exposição Graduada:
${config.exposureHierarchy.map(e => `- Nível ${e.level} (SUDS ${e.suds}): ${e.title} -> ${exposureStatus[e.level] || 'nao_iniciado'}`).join('\n')}

6. REFINAMENTO & MAESTRIA:
Checklist de Maestria: ${refinementCount}/${refinementTotal} (${refinementPct}%)
Feedback Extraconsultório: ${externalFeedback || 'Não registrado'}
      `.trim();

      const novaEvolucao = {
        id: `evolucao_hp_${Date.now()}`,
        data: new Date().toISOString(),
        tipo: 'evolucao' as const,
        conteudo: evolucaoTexto,
        titulo: `Ecossistema THP: ${config.shortTitle}`,
        tags: ['THP', 'Ecossistema HP', 'PDP 6 Etapas', config.shortTitle]
      };

      const evolucoesAtuais = activePatient.evolucoes || [];
      await db.pacientes.update(selectedPatientId, {
        evolucoes: [novaEvolucao, ...evolucoesAtuais],
        updatedAt: new Date().toISOString()
      });

      toast.success('Evolução completa do Ecossistema HP salva no Prontuário!');
    } catch (e: any) {
      console.error('Erro ao salvar no prontuário:', e);
      toast.error('Falha ao salvar no prontuário: ' + (e.message || e));
    }
  };

  // AI Coach trigger
  const handleTriggerAiCoach = async (mode: 'feedback' | 'simulation' | 'coping_card' | 'ecosystem_report') => {
    setAiMode(mode);
    setAiLoading(true);
    try {
      const exerciseTitle = newLogExercise || config.deliberateExercises[0]?.title || config.name;
      const context = `
Paciente: ${selectedPatient?.nome || 'Paciente'}
Baseline da HP: ${percentage}% (${classification.label}) | Maestria Refinamento: ${refinementPct}% (${refinementCount}/${refinementTotal})
Valores Prioritários: ${selectedValues.join(', ') || 'Não selecionados'}
Compromisso Motivacional: ${motivationContract || 'Não registrado'}
4 Níveis de Autoconhecimento:
- 1º Topografia: ${fourLevels.level1Topography || 'Não registrado'}
- 2º Antecedentes/Necessidades: ${fourLevels.level2Antecedents || 'Não registrado'}
- 3º Consequências/Armadilhas: ${fourLevels.level3Consequences || 'Não registrado'}
- 4º Histórico Formativo: ${fourLevels.level4History || 'Não registrado'}
Role-Play (Tier ${selectedRolePlayTier}, Dificuldade ${rolePlayDifficulty}/5): ${rolePlayFeedbackNotes || 'Não registrado'}
Exposição: ${config.exposureHierarchy.map(e => `N${e.level}:${exposureStatus[e.level] || 'nao_iniciado'}`).join(', ')}
Feedback Extraconsultório: ${externalFeedback || 'Não registrado'}
Último Registro Prático: "${newLogNotes || (logs[0]?.notes ?? 'Treino inicial da habilidade')}"
      `.trim();

      const res = await generateHpTrainingFeedback({
        hpId: config.id,
        hpName: config.name,
        patientName: selectedPatient?.nome,
        exerciseTitle,
        userContext: context,
        mode
      });

      setAiResponse(res);
      toast.success('Análise do Supervisor IA gerada com sucesso!');
    } catch (err: any) {
      console.error('Erro ao gerar supervisão de HP:', err);
      toast.error('Erro na IA: ' + (err.message || err));
    } finally {
      setAiLoading(false);
    }
  };

  // Breathing Guide Loop (HP2)
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (breathActive) {
      if (breathPhase === 'inhale') {
        if (breathSeconds > 1) timer = setTimeout(() => setBreathSeconds(s => s - 1), 1000);
        else { setBreathPhase('hold'); setBreathSeconds(7); }
      } else if (breathPhase === 'hold') {
        if (breathSeconds > 1) timer = setTimeout(() => setBreathSeconds(s => s - 1), 1000);
        else { setBreathPhase('exhale'); setBreathSeconds(8); }
      } else if (breathPhase === 'exhale') {
        if (breathSeconds > 1) timer = setTimeout(() => setBreathSeconds(s => s - 1), 1000);
        else { setBreathPhase('inhale'); setBreathSeconds(4); }
      }
    }
    const totalTrackResources =
    (HP_TRACK_RESOURCES[config.id]?.linkedTools.length || 0) + getManualWorksheetsForHp(config.id).length;
  const completedTrackCount = Object.values(completedTrackIds).filter(Boolean).length;

  return () => clearTimeout(timer);
  }, [breathActive, breathPhase, breathSeconds]);

  // Urge Surfing Timer (HP6)
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (urgeActive && urgeTimeLeft > 0) {
      timer = setTimeout(() => setUrgeTimeLeft(t => t - 1), 1000);
    } else if (urgeActive && urgeTimeLeft === 0) {
      setUrgeActive(false);
      toast.success('Onda do impulso superada com sucesso! Parabéns pelo autocontrole.');
    }
    const totalTrackResources =
    (HP_TRACK_RESOURCES[config.id]?.linkedTools.length || 0) + getManualWorksheetsForHp(config.id).length;
  const completedTrackCount = Object.values(completedTrackIds).filter(Boolean).length;

  return () => clearTimeout(timer);
  }, [urgeActive, urgeTimeLeft]);

  const currentScenario = config.rolePlayScenarios.find(s => s.tier === selectedRolePlayTier) || config.rolePlayScenarios[0];
  const currentStageMeta = PDP_STAGES.find(s => s.id === activeTab) || PDP_STAGES[0];

  const toggleValue = (valName: string) => {
    setSelectedValues(prev => prev.includes(valName) ? prev.filter(v => v !== valName) : [...prev, valName]);
  };

  const totalTrackResources =
    (HP_TRACK_RESOURCES[config.id]?.linkedTools.length || 0) + getManualWorksheetsForHp(config.id).length;
  const completedTrackCount = Object.values(completedTrackIds).filter(Boolean).length;

  return (
    <div className="flex flex-col h-full bg-[#0d1117] text-text-main font-sans select-none overflow-hidden border border-white/[0.08] rounded-xl shadow-2xl">
      {/* TOP BAR */}
      <div className={`p-4 bg-gradient-to-r ${config.gradient} border-b ${config.borderColor} flex flex-wrap items-center justify-between gap-3 shrink-0`}>
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-lg ${config.badgeColor}`}>
            <IconComponent className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${config.badgeColor}`}>
                HP #{config.number} • Ecossistema PDP
              </span>
              {manual && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-text-muted">
                  {manual.classification} • {manual.linkedDimensions[0]}
                </span>
              )}
              {autoSavedAt && (
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  Auto-salvo {autoSavedAt}
                </span>
              )}
            </div>
            <h2 className="text-base font-bold text-white tracking-wide mt-0.5">{config.name}</h2>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5">
            <User className="w-3.5 h-3.5 text-text-muted" />
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer max-w-[150px] truncate"
            >
              <option value="" disabled className="bg-surface-dark">Selecione o paciente...</option>
              {patients.map(p => (
                <option key={p.id} value={p.id} className="bg-surface-dark">{p.nome}</option>
              ))}
            </select>
          </div>

          <button
            onClick={handleSimulate}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-semibold transition-all cursor-pointer"
            title="Simular preenchimento completo das 6 Etapas do PDP"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Simular</span>
          </button>

          <button
            onClick={handleClearSimulation}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-all cursor-pointer"
            title="Limpar simulação e resetar campos desta habilidade"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Limpar Simulação</span>
          </button>

          <button
            onClick={() => setIsPocketCardOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-400/40 text-xs font-semibold transition-all cursor-pointer"
            title="Gerar Cartão de Bolso (PNG) ou Missão WhatsApp desta Habilidade"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Cartão WhatsApp</span>
          </button>

          <button
            onClick={handleSaveToProntuario}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#10b981]/20 hover:bg-[#10b981]/30 text-[#10b981] border border-[#10b981]/40 text-xs font-semibold transition-all cursor-pointer"
            title="Salvar evolução estruturada no Prontuário"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Salvar</span>
          </button>

          <button
            onClick={handlePrintReport}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-semibold transition-all cursor-pointer"
            title="Gerar e imprimir relatório completo do Ecossistema HP"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir</span>
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-text-muted hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Fechar janela"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 6-STAGE PDP + TOOLS TRACK NAVIGATION STEPPER */}
      <div className="flex items-center border-b border-white/[0.06] bg-black/25 px-4 shrink-0 overflow-x-auto gap-1">
        <button
          onClick={() => setActiveTab('ferramentas')}
          className={`flex items-center gap-2 px-3 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'ferramentas'
              ? 'border-amber-400 text-amber-300 bg-amber-500/10'
              : 'border-transparent text-amber-300/80 hover:text-amber-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Trilha de Ferramentas</span>
          <span className="text-[10px] px-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-200 font-mono">
            {completedTrackCount}/{totalTrackResources}
          </span>
        </button>

        {PDP_STAGES.map(stage => {
          const isActive = activeTab === stage.id;
          const totalTrackResources =
    (HP_TRACK_RESOURCES[config.id]?.linkedTools.length || 0) + getManualWorksheetsForHp(config.id).length;
  const completedTrackCount = Object.values(completedTrackIds).filter(Boolean).length;

  return (
            <button
              key={stage.id}
              onClick={() => setActiveTab(stage.id)}
              className={`flex items-center gap-2 px-3 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                isActive ? 'border-cyan-400 text-white bg-white/[0.03]' : 'border-transparent text-text-muted hover:text-text-main'
              }`}
            >
              <span className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center ${
                isActive ? 'bg-cyan-500 text-black' : 'bg-white/10 text-text-muted'
              }`}>
                {stage.number}
              </span>
              <span>{stage.shortTitle.replace(/^\d+\.\s*/, '')}</span>
              {stage.id === 'autoconhecimento' && percentage > 0 && (
                <span className={`text-[10px] px-1.5 rounded-full border ${classification.badge}`}>{percentage}%</span>
              )}
              {stage.id === 'refinamento' && refinementTotal > 0 && (
                <span className="text-[10px] px-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                  {refinementPct}%
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Stage Objective Strip */}
      <div className="px-5 py-2 bg-white/[0.015] border-b border-white/[0.05] flex items-center justify-between gap-4 shrink-0">
        <div className="text-[11px] text-text-muted">
          {activeTab === 'ferramentas' ? (
            <>
              <strong className="text-amber-400 uppercase tracking-wider mr-2">Trilha Terapêutica Completa ({totalTrackResources} Ferramentas):</strong>
              Todos os questionários, gráficos, fichas oficiais (F1–F40), protocolos e simuladores de {config.name} com relatório por IA e salvamento no prontuário.
            </>
          ) : (
            <>
              <strong className="text-cyan-400 uppercase tracking-wider mr-2">Etapa {currentStageMeta.number} PDP — {currentStageMeta.title}:</strong>
              {currentStageMeta.objective}
            </>
          )}
        </div>
        <span className="text-[10px] font-mono text-text-dim hidden md:inline whitespace-nowrap">
          FI = (10 HPs × 6D's) / 5P's
        </span>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">

        {/* TRILHA COMPLETA DE FERRAMENTAS E RECURSOS DA HP */}
        {activeTab === 'ferramentas' && (
          <HpToolsTrackPanel
            hpId={config.id}
            hpName={config.name}
            patientId={selectedPatientId}
            patientName={selectedPatient?.nome || 'Paciente'}
            patientAge={selectedPatient?.nascimento ? new Date().getFullYear() - new Date(selectedPatient.nascimento).getFullYear() : 30}
            userId={userId}
            completedTrackIds={completedTrackIds}
            onMarkCompleted={(id) => setCompletedTrackIds(prev => ({ ...prev, [id]: true }))}
          />
        )}

        {/* ETAPA 1: MOTIVAÇÃO & PSICOEDUCAÇÃO */}
        {activeTab === 'motivacao' && (
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-text-muted">Definição Clínica & Alvo no Sistema THP</span>
                <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${config.badgeColor}`}>
                  Poubel & Rodrigues • TCC 4ª Geração
                </span>
              </div>
              <p className="text-sm leading-relaxed text-text-main font-medium">{config.definition}</p>
              <div className="p-3 bg-white/[0.02] rounded-lg border border-white/[0.05] text-xs">
                <strong className="text-white">Objetivo Terapêutico:</strong> {config.objective}
              </div>
              <div className="p-3.5 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent rounded-lg border border-amber-500/30 flex items-start gap-3">
                <Shield className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Princípio Filosófico Libertador</div>
                  <div className="text-xs text-text-main font-medium mt-0.5">"{config.corePremise}"</div>
                </div>
              </div>
            </div>

            {/* Valores Comportamentais do Manual (Quadro Único Clicável) */}
            {manual && (
              <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                    <Compass className="w-4 h-4" />
                    <span>Valores Comportamentais da Habilidade (Clique para priorizar com o paciente)</span>
                  </h4>
                  <span className="text-[11px] text-text-muted">{selectedValues.length} selecionado(s)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {manual.behavioralValues.map(val => {
                    const active = selectedValues.includes(val.name);
                    const totalTrackResources =
    (HP_TRACK_RESOURCES[config.id]?.linkedTools.length || 0) + getManualWorksheetsForHp(config.id).length;
  const completedTrackCount = Object.values(completedTrackIds).filter(Boolean).length;

  return (
                      <button
                        key={val.name}
                        type="button"
                        onClick={() => toggleValue(val.name)}
                        className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400 text-white shadow-sm'
                            : 'bg-black/30 border-white/10 text-text-muted hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{val.name}</span>
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-text-muted mt-1 leading-snug">{val.description}</p>
                      </button>
                    );
                  })}
                </div>
                {manual.keyManualConcepts.length > 0 && (
                  <div className="pt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-dim mr-1">Conceitos Nucleares do Manual:</span>
                    {manual.keyManualConcepts.map((c, idx) => (
                      <span key={idx} className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-text-main">
                        {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* EIDs & Neurobiologia */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Esquemas Iniciais Desadaptativos (EIDs) Combatidos</span>
                </h4>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {config.eidsCombated.map((eid, idx) => (
                    <span key={idx} className="text-xs px-2.5 py-1 rounded-md bg-rose-500/10 text-rose-300 border border-rose-500/20 font-medium">
                      {eid}
                    </span>
                  ))}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5" />
                  <span>Substrato Neurobiológico & Processos</span>
                </h4>
                <p className="text-xs text-text-muted leading-relaxed pt-1">{config.neurobiology}</p>
              </div>
            </div>

            {/* Sinais de Déficit vs Benefícios */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-rose-500/[0.02] border border-rose-500/20 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Sinais Clínicos de Déficit</span>
                </h4>
                <ul className="space-y-1.5">
                  {config.deficitSigns.map((sign, idx) => (
                    <li key={idx} className="text-xs text-text-muted flex items-start gap-2">
                      <span className="text-rose-400 font-bold">•</span>
                      <span>{sign}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-emerald-500/[0.02] border border-emerald-500/20 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Benefícios da Maestria</span>
                </h4>
                <ul className="space-y-1.5">
                  {config.masteryBenefits.map((benefit, idx) => (
                    <li key={idx} className="text-xs text-text-muted flex items-start gap-2">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Contrato de Motivação & Autorresponsabilidade */}
            <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
                Contrato de Motivação & Autorresponsabilidade (Etapa 1 PDP)
              </label>
              <textarea
                value={motivationContract}
                onChange={(e) => setMotivationContract(e.target.value)}
                rows={3}
                placeholder="Por que desenvolver esta habilidade agora? Quais ganhos nas 6D's e 5P's o paciente busca alcançar?"
                className="w-full p-3 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-400 resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setActiveTab('autoconhecimento')}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                <span>Avançar para Etapa 2: Autoconhecimento & 4 Níveis</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ETAPA 2: AUTOCONHECIMENTO (BASELINE + 4 NÍVEIS) */}
        {activeTab === 'autoconhecimento' && (
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Baseline Score Card */}
            <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-white">Escala Diagnóstica de Linha de Base (Baseline)</h3>
                  <p className="text-xs text-text-muted mt-0.5">
                    Avalie a frequência atual dos comportamentos-alvo (1 = Nunca a 5 = Sempre).
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-xl font-black text-white font-mono">{percentage}%</div>
                    <div className="text-[10px] text-text-muted">{totalScore} de {maxPossible} pts</div>
                  </div>
                  <div className={`px-3 py-1 rounded-lg border text-xs font-bold ${classification.badge}`}>
                    {classification.label}
                  </div>
                </div>
              </div>

              <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    percentage < 45 ? 'bg-rose-500' : percentage <= 70 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${percentage}%` }}
                />
              </div>

              <div className="space-y-3">
                {config.baselineQuestions.map((q, idx) => {
                  const currentVal = baselineAnswers[q.id] || 1;
                  const labels = ['Nunca', 'Raramente', 'Às vezes', 'Frequentemente', 'Sempre'];
                  const totalTrackResources =
    (HP_TRACK_RESOURCES[config.id]?.linkedTools.length || 0) + getManualWorksheetsForHp(config.id).length;
  const completedTrackCount = Object.values(completedTrackIds).filter(Boolean).length;

  return (
                    <div key={q.id} className="p-3.5 rounded-xl bg-black/30 border border-white/[0.06] space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-xs text-text-main font-medium">
                          <strong className="text-cyan-400 mr-1.5">{idx + 1}.</strong>
                          {q.statement}
                        </span>
                        <span className="text-xs font-mono font-bold text-white bg-white/10 px-2 py-0.5 rounded shrink-0">
                          {currentVal} / 5
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        {[1, 2, 3, 4, 5].map(val => (
                          <button
                            key={val}
                            onClick={() => {
                              setBaselineAnswers(prev => ({ ...prev, [q.id]: val }));
                              setBaselineSavedAt(new Date().toLocaleString('pt-BR'));
                            }}
                            className={`py-1.5 px-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer flex flex-col items-center ${
                              currentVal === val
                                ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-300'
                                : 'bg-white/[0.02] border-white/5 text-text-muted hover:bg-white/[0.05]'
                            }`}
                          >
                            <span className="font-mono text-sm leading-none">{val}</span>
                            <span className="text-[9px] opacity-70 mt-0.5">{labels[val - 1]}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4 Níveis de Autoconhecimento (Manual Contextual-Funcional & THP) */}
            <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <span>Mapeamento nos 4 Níveis de Autoconhecimento (Poubel & Rodrigues)</span>
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Formulação funcional do déficit em {config.name}: da topografia observável às contingências mantenedoras e história formativa.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    1º Nível — Topografia (Pensamentos, Emoções e Ações)
                  </label>
                  <textarea
                    value={fourLevels.level1Topography}
                    onChange={(e) => setFourLevels(p => ({ ...p, level1Topography: e.target.value }))}
                    rows={3}
                    placeholder="O que o paciente pensa, sente no corpo e faz quando a habilidade falha?"
                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-sky-400 resize-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    2º Nível — Contexto, Antecedentes & Necessidades
                  </label>
                  <textarea
                    value={fourLevels.level2Antecedents}
                    onChange={(e) => setFourLevels(p => ({ ...p, level2Antecedents: e.target.value }))}
                    rows={3}
                    placeholder="Quais gatilhos, operações estabelecedoras e necessidades emocionais frustradas antecedem o padrão?"
                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-amber-400 resize-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                    3º Nível — Consequências Mantenedoras & Armadilhas de Reforço
                  </label>
                  <textarea
                    value={fourLevels.level3Consequences}
                    onChange={(e) => setFourLevels(p => ({ ...p, level3Consequences: e.target.value }))}
                    rows={3}
                    placeholder="Que alívio imediato (R-/R+) mantém o padrão e qual punição tardia ocorre nas 6D's?"
                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-rose-400 resize-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-purple-400">
                    4º Nível — Histórico Formativo (Filo / Onto / Sociogênese)
                  </label>
                  <textarea
                    value={fourLevels.level4History}
                    onChange={(e) => setFourLevels(p => ({ ...p, level4History: e.target.value }))}
                    rows={3}
                    placeholder="Como esse padrão foi modelado ou reforçado na história de vida e cultura do paciente?"
                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-purple-400 resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setActiveTab('reestruturacao')}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                <span>Avançar para Etapa 3: Reestruturação & Mentoriação</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ETAPA 3: REESTRUTURAÇÃO & MENTORIAÇÃO */}
        {activeTab === 'reestruturacao' && (
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Tabela de Reestruturação Cognitiva do Manual */}
            {manual && (
              <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-rose-400" />
                    <span>Tabela de Reestruturação Cognitiva Específica (Manual THP)</span>
                  </h3>
                  <p className="text-xs text-text-muted mt-0.5">
                    Confronto direto entre pensamentos limitantes típicos deste déficit e Raciocínio Realisticamente Otimista (RRO).
                  </p>
                </div>

                <div className="space-y-2.5">
                  {manual.cognitiveRestructuringTable.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl bg-black/30 border border-white/[0.07]">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400">Pensamento Limitante</span>
                          {row.distortionTag && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 font-semibold">{row.distortionTag}</span>
                          )}
                        </div>
                        <p className="text-xs text-rose-200/90 italic">"{row.limitingThought}"</p>
                      </div>
                      <div className="space-y-1 border-t md:border-t-0 md:border-l border-white/10 pt-2 md:pt-0 md:pl-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Reestruturação RRO (Saudável)</span>
                        <p className="text-xs text-emerald-200 font-medium">"{row.healthyReframing}"</p>
                      </div>
                    </div>
                  ))}

                  {customRestructuring.map((row, idx) => (
                    <div key={`custom-${idx}`} className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl bg-cyan-500/[0.04] border border-cyan-500/20 relative">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400">Pensamento do Paciente</span>
                        <p className="text-xs text-rose-200 italic">"{row.limiting}"</p>
                      </div>
                      <div className="space-y-1 border-t md:border-t-0 md:border-l border-white/10 pt-2 md:pt-0 md:pl-3 pr-7">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">RRO Construído em Sessão</span>
                        <p className="text-xs text-emerald-200 font-medium">"{row.healthy}"</p>
                      </div>
                      <button
                        onClick={() => setCustomRestructuring(prev => prev.filter((_, i) => i !== idx))}
                        className="absolute top-3 right-3 text-text-muted hover:text-rose-400 cursor-pointer"
                        title="Remover"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add custom restructuring */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2 pt-2 border-t border-white/[0.06]">
                  <input
                    type="text"
                    value={newLimiting}
                    onChange={(e) => setNewLimiting(e.target.value)}
                    placeholder="Novo pensamento limitante do paciente..."
                    className="md:col-span-5 p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-rose-400"
                  />
                  <input
                    type="text"
                    value={newHealthy}
                    onChange={(e) => setNewHealthy(e.target.value)}
                    placeholder="Nova resposta RRO / Adulto Saudável..."
                    className="md:col-span-5 p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    onClick={() => {
                      if (!newLimiting.trim() || !newHealthy.trim()) {
                        toast.error('Preencha o pensamento limitante e a resposta RRO.');
                        return;
                      }
                      setCustomRestructuring(prev => [...prev, { limiting: newLimiting.trim(), healthy: newHealthy.trim() }]);
                      setNewLimiting('');
                      setNewHealthy('');
                      toast.success('Reestruturação adicionada!');
                    }}
                    className="md:col-span-2 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar
                  </button>
                </div>
              </div>
            )}

            {/* Frases de Mentalidade Saudável & Cartões de Enfrentamento */}
            <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Mentalidade Saudável & Cartões de Enfrentamento</span>
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {[...(manual?.healthyMindsetQuotes || []), ...config.powerPhrases].slice(0, 6).map((phrase, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-black/30 border border-white/10 text-xs text-text-muted flex flex-col justify-between">
                    <span className="italic leading-relaxed">"{phrase}"</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(phrase);
                        toast.success('Frase copiada!');
                      }}
                      className="mt-2 text-[10px] text-cyan-400 self-end hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Copiar
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Seta Descendente + Plano de Mentoriação */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-400">Hierarquia Cognitiva (Seta Descendente)</h4>
                <div className="text-xs space-y-2">
                  <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
                    <strong className="text-rose-300 block text-[10px] uppercase">Pensamento Automático</strong>
                    "{config.cognitiveHierarchy.automaticThought}"
                  </div>
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <strong className="text-amber-300 block text-[10px] uppercase">Regra Intermediária</strong>
                    "{config.cognitiveHierarchy.intermediateRule}"
                  </div>
                  <div className="p-2.5 rounded-lg bg-purple-500/10 border border-purple-500/20">
                    <strong className="text-purple-300 block text-[10px] uppercase">Crença Central</strong>
                    "{config.cognitiveHierarchy.coreBelief}"
                  </div>
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                    <strong className="text-emerald-300 block text-[10px] uppercase">Adulto Saudável (Alvo)</strong>
                    "{config.cognitiveHierarchy.healthyAdultReframing}"
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.08] flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400">Plano de Mentoriação & Modelos de Referência</h4>
                  <p className="text-xs text-text-muted">
                    Quem o paciente admira por demonstrar alta maestria em {config.name}? Que comportamentos observáveis dessa pessoa podem ser modelados?
                  </p>
                  <textarea
                    value={mentorshipModels}
                    onChange={(e) => setMentorshipModels(e.target.value)}
                    rows={7}
                    placeholder="Liste mentores, figuras públicas, colegas ou personagens e descreva o que observar e modelar..."
                    className="w-full p-3 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400 resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setActiveTab('imersao')}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                <span>Avançar para Etapa 4: Imersão, Fichas & Instrumento</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ETAPA 4: IMERSÃO, FICHAS OFICIAIS & INSTRUMENTO INTERATIVO */}
        {activeTab === 'imersao' && (
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Fichas Oficiais do Manual THP */}
            {manual && (
              <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-amber-400" />
                    <span>Fichas & Protocolos Oficiais do Manual THP ({config.name})</span>
                  </h3>
                  <p className="text-xs text-text-muted mt-0.5">
                    Aplique em sessão ou como tarefa intersessão. As respostas são salvas automaticamente e entram no relatório.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {manual.manualFichas.map(ficha => {
                    const state = fichaResponses[ficha.code] || { answer: '', completed: false };
                    const totalTrackResources =
    (HP_TRACK_RESOURCES[config.id]?.linkedTools.length || 0) + getManualWorksheetsForHp(config.id).length;
  const completedTrackCount = Object.values(completedTrackIds).filter(Boolean).length;

  return (
                      <div
                        key={ficha.code}
                        className={`p-4 rounded-xl border space-y-2.5 transition-all ${
                          state.completed ? 'bg-emerald-500/[0.04] border-emerald-500/30' : 'bg-black/30 border-white/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              {ficha.code}
                            </span>
                            <h4 className="text-xs font-bold text-white mt-1.5">{ficha.title}</h4>
                            <p className="text-[11px] text-text-muted mt-0.5">{ficha.objective}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setFichaResponses(prev => ({
                                ...prev,
                                [ficha.code]: { ...state, completed: !state.completed }
                              }))
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer shrink-0 ${
                              state.completed
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                : 'bg-white/5 text-text-muted border-white/10 hover:text-white'
                            }`}
                          >
                            {state.completed ? '✓ Concluída' : 'Marcar concluída'}
                          </button>
                        </div>
                        <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-[11px] text-cyan-200 italic">
                          Pergunta clínica: "{ficha.promptQuestion}"
                        </div>
                        <textarea
                          value={state.answer}
                          onChange={(e) =>
                            setFichaResponses(prev => ({
                              ...prev,
                              [ficha.code]: { ...state, answer: e.target.value }
                            }))
                          }
                          rows={2}
                          placeholder="Registre a resposta ou síntese desta ficha..."
                          className="w-full p-2.5 bg-black/50 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400 resize-none"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Fontes de Imersão */}
            {manual && (
              <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400">Fontes de Imersão & Modelagem (Com Filtro de Personalização)</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {manual.immersionSources.map((src, idx) => {
                    const done = !!immersionDone[src.title];
                    const totalTrackResources =
    (HP_TRACK_RESOURCES[config.id]?.linkedTools.length || 0) + getManualWorksheetsForHp(config.id).length;
  const completedTrackCount = Object.values(completedTrackIds).filter(Boolean).length;

  return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setImmersionDone(prev => ({ ...prev, [src.title]: !done }))}
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                          done ? 'bg-emerald-500/10 border-emerald-500/40' : 'bg-black/30 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">{src.type}</span>
                          <span className={`text-[10px] font-bold ${done ? 'text-emerald-400' : 'text-text-dim'}`}>
                            {done ? '✓ Feito' : 'Pendente'}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white mt-1">{src.title}</div>
                        <p className="text-[11px] text-text-muted mt-1 leading-snug">{src.focus}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Instrumento Interativo Específico da HP */}
            <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" />
                  <span>Instrumento Interativo da Habilidade ({config.name})</span>
                </h3>
                <span className="text-[10px] uppercase font-bold text-text-muted">Prática Deliberada Guiada</span>
              </div>

              {config.interactiveToolType === 'breathing_protocol' && (
                <div className="flex flex-col items-center py-4 space-y-5">
                  <motion.div
                    animate={{
                      scale: breathPhase === 'inhale' ? 1.3 : breathPhase === 'hold' ? 1.3 : 1.0,
                      opacity: breathPhase === 'inhale' ? 0.9 : breathPhase === 'hold' ? 0.75 : 0.45
                    }}
                    transition={{ duration: breathPhase === 'inhale' ? 4 : breathPhase === 'hold' ? 0 : 8, ease: 'easeInOut' }}
                    className="w-40 h-40 rounded-full bg-gradient-to-tr from-rose-600/30 to-purple-600/30 border-2 border-rose-500/40 flex items-center justify-center shadow-2xl"
                  >
                    <div className="text-center">
                      <div className="text-2xl font-black font-mono text-white">{breathSeconds}s</div>
                      <div className="text-xs font-bold uppercase tracking-wider text-rose-300 mt-1">
                        {breathPhase === 'inhale' ? 'Inspire (Nariz)' : breathPhase === 'hold' ? 'Segure o Ar' : 'Expire (Boca)'}
                      </div>
                    </div>
                  </motion.div>
                  <button
                    onClick={() => {
                      setBreathActive(!breathActive);
                      if (!breathActive) { setBreathPhase('inhale'); setBreathSeconds(4); }
                    }}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg cursor-pointer ${
                      breathActive ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {breathActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{breathActive ? 'Pausar Respiração' : 'Iniciar Ciclo 4-7-8'}</span>
                  </button>
                  <div className="w-full max-w-md p-3 bg-white/[0.02] rounded-lg border border-white/[0.05] space-y-1.5">
                    <div className="flex justify-between text-xs text-text-muted">
                      <span>Termômetro SUDS (Desconforto):</span>
                      <strong className="text-rose-400 font-mono">{subjectiveDistress} / 10</strong>
                    </div>
                    <input type="range" min="0" max="10" value={subjectiveDistress} onChange={(e) => setSubjectiveDistress(Number(e.target.value))} className="w-full accent-rose-500 cursor-pointer" />
                  </div>
                </div>
              )}

              {config.interactiveToolType === 'urge_surfing' && (
                <div className="flex flex-col items-center py-4 space-y-4">
                  <div className="text-3xl font-black font-mono text-indigo-400">
                    {Math.floor(urgeTimeLeft / 60)}:{(urgeTimeLeft % 60).toString().padStart(2, '0')}
                  </div>
                  <div className="text-xs text-text-muted text-center">Observe a onda do impulso sem ceder nem lutar. Ela sobe, atinge o pico e decai.</div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setUrgeActive(!urgeActive)}
                      className={`flex items-center gap-2 px-5 py-2 rounded-xl font-bold text-xs cursor-pointer ${
                        urgeActive ? 'bg-rose-600 text-white' : 'bg-indigo-600 text-white'
                      }`}
                    >
                      {urgeActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{urgeActive ? 'Pausar' : 'Iniciar Onda de 3 Minutos'}</span>
                    </button>
                    <button
                      onClick={() => { setUrgeActive(false); setUrgeTimeLeft(180); }}
                      className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-text-muted cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {config.interactiveToolType === 'evidence_matrix' && (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={thoughtInput}
                    onChange={(e) => setThoughtInput(e.target.value)}
                    placeholder="Pensamento catastrófico a testar..."
                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <textarea value={evFor} onChange={(e) => setEvFor(e.target.value)} placeholder="Evidências fatuais a favor..." rows={3} className="w-full p-2.5 bg-black/40 border border-rose-500/30 rounded-lg text-xs text-white resize-none" />
                    <textarea value={evAgainst} onChange={(e) => setEvAgainst(e.target.value)} placeholder="Evidências fatuais contra..." rows={3} className="w-full p-2.5 bg-black/40 border border-emerald-500/30 rounded-lg text-xs text-white resize-none" />
                  </div>
                  <input
                    type="text"
                    value={altThought}
                    onChange={(e) => setAltThought(e.target.value)}
                    placeholder="Interpretação probabilística alternativa (RRO)..."
                    className="w-full p-2.5 bg-black/40 border border-amber-500/30 rounded-lg text-xs text-white"
                  />
                </div>
              )}

              {config.interactiveToolType === 'assertive_shield' && (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={refusalReason}
                    onChange={(e) => setRefusalReason(e.target.value)}
                    placeholder="Situação ou pedido abusivo/indesejado..."
                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white"
                  />
                  <div className="text-xs text-emerald-300 font-mono bg-black/40 p-3 rounded-lg border border-emerald-500/20">
                    {generatedRefusal || '"Agradeço por lembrar de mim, mas minha agenda e prioridades atuais não permitem assumir este compromisso. Não poderei ajudar desta vez."'}
                  </div>
                </div>
              )}

              {config.interactiveToolType === 'savoring_scheduler' && (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={savoringActivity}
                    onChange={(e) => setSavoringActivity(e.target.value)}
                    placeholder="Atividade prazerosa sustentável (Lista F39)..."
                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white"
                  />
                  <textarea
                    value={savoringSenses}
                    onChange={(e) => setSavoringSenses(e.target.value)}
                    placeholder="Sensações registradas nos 5 sentidos durante o Savoring..."
                    rows={2}
                    className="w-full p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white resize-none"
                  />
                </div>
              )}

              {['trigger_tracker', 'self_compassion', 'problem_solver', 'cnv_builder', 'active_listener'].includes(config.interactiveToolType) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {config.deliberateExercises.map((ex, idx) => (
                    <div
                      key={idx}
                      onClick={() => setNewLogExercise(ex.title)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        newLogExercise === ex.title
                          ? 'bg-cyan-500/15 border-cyan-400 text-white'
                          : 'bg-black/30 border-white/10 text-text-muted hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">{ex.title}</div>
                      <div className="text-[11px] mt-1 opacity-80">{ex.description}</div>
                      <div className="text-[10px] font-mono text-cyan-400 mt-2">Duração: {ex.suggestedDuration}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setActiveTab('reversao')}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                <span>Avançar para Etapa 5: Reversão (Role-Play & Exposição)</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ETAPA 5: REVERSÃO (SIMULAÇÃO, EXPOSIÇÃO & EXPERIENCIAÇÃO) */}
        {activeTab === 'reversao' && (
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3 overflow-x-auto">
              <button
                onClick={() => setReversaoSubTab('roleplay')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  reversaoSubTab === 'roleplay' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-white/[0.02] text-text-muted border border-white/[0.05]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> 1. Simulação / Role-Play (Tiers 1 e 2)
              </button>
              <button
                onClick={() => setReversaoSubTab('exposure')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  reversaoSubTab === 'exposure' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-white/[0.02] text-text-muted border border-white/[0.05]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> 2. Exposição Graduada (SUDS)
              </button>
              <button
                onClick={() => setReversaoSubTab('practice')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  reversaoSubTab === 'practice' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'bg-white/[0.02] text-text-muted border border-white/[0.05]'
                }`}
              >
                <Save className="w-3.5 h-3.5" /> 3. Experienciação (Contexto Natural)
              </button>
            </div>

            {reversaoSubTab === 'roleplay' && (
              <div className="space-y-5">
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Target className="w-4 h-4 text-amber-400" />
                      <span>{currentScenario.title}</span>
                    </h3>
                    <p className="text-xs text-text-muted mt-0.5">{currentScenario.context}</p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-black/40 p-1 rounded-lg border border-white/10">
                    <button
                      onClick={() => setSelectedRolePlayTier(1)}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${selectedRolePlayTier === 1 ? 'bg-amber-500 text-black' : 'text-text-muted'}`}
                    >
                      Tier 1: Cotidiano
                    </button>
                    <button
                      onClick={() => setSelectedRolePlayTier(2)}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${selectedRolePlayTier === 2 ? 'bg-rose-500 text-white' : 'text-text-muted'}`}
                    >
                      Tier 2: Alta Pressão
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-rose-500/[0.03] border border-rose-500/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-rose-400">Resposta Disfuncional</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">{currentScenario.dysfunctionalType}</span>
                    </div>
                    <p className="text-xs italic text-rose-200/90 bg-black/40 p-3 rounded-lg border border-rose-500/20">"{currentScenario.dysfunctionalExample}"</p>
                  </div>
                  <div className="p-4 rounded-xl bg-emerald-500/[0.03] border border-emerald-500/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-emerald-400">Comportamento-Alvo (Adulto Saudável)</span>
                    </div>
                    <p className="text-xs font-semibold text-emerald-200 bg-black/40 p-3 rounded-lg border border-emerald-500/20">"{currentScenario.targetResponse}"</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-lg bg-black/30 border border-white/10 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300"><Volume2 className="w-3.5 h-3.5" /> Postura Não-Verbal</div>
                    <ul className="space-y-1 text-[11px] text-text-muted">
                      {currentScenario.nonVerbalTips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-1.5"><Check className="w-3 h-3 text-cyan-400 shrink-0 mt-0.5" />{tip}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3.5 rounded-lg bg-black/30 border border-white/10 space-y-1 text-[11px]">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300"><MessageSquare className="w-3.5 h-3.5" /> Estrutura Verbal Tripla</div>
                    <div><strong className="text-text-muted">Posição:</strong> {currentScenario.verbalStructure.statement}</div>
                    <div><strong className="text-text-muted">Justificativa:</strong> {currentScenario.verbalStructure.justification}</div>
                    <div><strong className="text-text-muted">Ação:</strong> {currentScenario.verbalStructure.actionOrRequest}</div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300"><Shield className="w-3.5 h-3.5" /> Princípio Libertador</div>
                    <p className="text-xs italic text-text-main">"{currentScenario.liberatingPrinciple}"</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.08] grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="md:col-span-3">
                    <label className="text-xs font-semibold text-text-muted">Anotações do Ensaio Comportamental em Sessão:</label>
                    <textarea
                      value={rolePlayFeedbackNotes}
                      onChange={(e) => setRolePlayFeedbackNotes(e.target.value)}
                      rows={3}
                      placeholder="Registre postura, tom de voz, latência e evolução entre as repetições..."
                      className="w-full mt-1 p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white resize-none"
                    />
                  </div>
                  <div className="flex flex-col justify-between">
                    <div>
                      <label className="text-xs font-semibold text-text-muted">Dificuldade (1-5):</label>
                      <select
                        value={rolePlayDifficulty}
                        onChange={(e) => setRolePlayDifficulty(Number(e.target.value))}
                        className="w-full mt-1 p-2 bg-surface-dark border border-white/10 rounded-lg text-xs text-white"
                      >
                        <option value={1}>1 - Muito Fácil</option>
                        <option value={2}>2 - Fácil</option>
                        <option value={3}>3 - Moderado</option>
                        <option value={4}>4 - Difícil</option>
                        <option value={5}>5 - Muito Difícil</option>
                      </select>
                    </div>
                    <button
                      onClick={handleSaveRolePlayRehearsal}
                      className="w-full mt-2 py-2 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Registrar no Histórico
                    </button>
                  </div>
                </div>
              </div>
            )}

            {reversaoSubTab === 'exposure' && (
              <div className="space-y-3">
                {config.exposureHierarchy.map(step => {
                  const status = exposureStatus[step.level] || 'nao_iniciado';
                  const totalTrackResources =
    (HP_TRACK_RESOURCES[config.id]?.linkedTools.length || 0) + getManualWorksheetsForHp(config.id).length;
  const completedTrackCount = Object.values(completedTrackIds).filter(Boolean).length;

  return (
                    <div
                      key={step.level}
                      className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                        status === 'conquistado'
                          ? 'bg-emerald-500/[0.04] border-emerald-500/30'
                          : status === 'em_treino'
                            ? 'bg-amber-500/[0.04] border-amber-500/30'
                            : 'bg-white/[0.02] border-white/[0.06]'
                      }`}
                    >
                      <div className="space-y-1 max-w-2xl">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-white/10 text-white">Nível {step.level}</span>
                          <span className="text-xs font-bold text-white">{step.title}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-rose-500/20 text-rose-300 font-bold">SUDS: {step.suds}/10</span>
                        </div>
                        <p className="text-xs text-text-muted">{step.description}</p>
                        <div className="text-[11px] text-cyan-400"><strong>Alvo:</strong> {step.targetSkill}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(['nao_iniciado', 'em_treino', 'conquistado'] as const).map(st => (
                          <button
                            key={st}
                            onClick={() => setExposureStatus(prev => ({ ...prev, [step.level]: st }))}
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                              status === st
                                ? st === 'conquistado'
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  : st === 'em_treino'
                                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                    : 'bg-white/15 text-white border-white/25'
                                : 'text-text-muted border-transparent hover:text-white'
                            }`}
                          >
                            {st === 'nao_iniciado' ? 'Não iniciado' : st === 'em_treino' ? 'Em treino' : 'Conquistado'}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {reversaoSubTab === 'practice' && (
              <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-4">
                <h3 className="text-sm font-bold text-white">Registro de Experienciação no Contexto Natural</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-xs font-semibold text-text-muted">Exercício / Situação Praticada:</label>
                    <input type="text" value={newLogExercise} onChange={(e) => setNewLogExercise(e.target.value)} className="w-full mt-1 p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-text-muted">Dificuldade (1 a 5):</label>
                    <select value={newLogDifficulty} onChange={(e) => setNewLogDifficulty(Number(e.target.value))} className="w-full mt-1 p-2.5 bg-surface-dark border border-white/10 rounded-lg text-xs text-white">
                      <option value={1}>1 - Muito Fácil</option>
                      <option value={2}>2 - Fácil</option>
                      <option value={3}>3 - Moderado</option>
                      <option value={4}>4 - Difícil</option>
                      <option value={5}>5 - Muito Difícil</option>
                    </select>
                  </div>
                </div>
                <textarea
                  value={newLogNotes}
                  onChange={(e) => setNewLogNotes(e.target.value)}
                  rows={3}
                  placeholder="Descreva o contexto natural, o comportamento emitido e a consequência observada..."
                  className="w-full p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white resize-none"
                />
                <div className="flex justify-end">
                  <button onClick={handleAddLog} className="flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">
                    <Check className="w-4 h-4" /> Salvar Registro de Experienciação
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                onClick={() => setActiveTab('refinamento')}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                <span>Avançar para Etapa 6: Refinamento, Supervisor IA & Histórico</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ETAPA 6: REFINAMENTO, SUPERVISOR IA & HISTÓRICO */}
        {activeTab === 'refinamento' && (
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Checklist de Maestria & Feedback Extraconsultório */}
            {manual && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <ClipboardCheck className="w-4 h-4" />
                      <span>Checklist de Refinamento & Maestria</span>
                    </h4>
                    <span className="text-xs font-mono font-bold text-emerald-300">{refinementCount}/{refinementTotal} ({refinementPct}%)</span>
                  </div>
                  <div className="space-y-2">
                    {manual.refinementChecklist.map((item, idx) => {
                      const checked = !!refinementChecked[idx];
                      const totalTrackResources =
    (HP_TRACK_RESOURCES[config.id]?.linkedTools.length || 0) + getManualWorksheetsForHp(config.id).length;
  const completedTrackCount = Object.values(completedTrackIds).filter(Boolean).length;

  return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setRefinementChecked(prev => ({ ...prev, [idx]: !checked }))}
                          className={`w-full text-left p-2.5 rounded-lg border text-xs flex items-start gap-2.5 transition-all cursor-pointer ${
                            checked ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200' : 'bg-black/30 border-white/10 text-text-muted hover:text-white'
                          }`}
                        >
                          <CheckCircle className={`w-4 h-4 shrink-0 mt-0.5 ${checked ? 'text-emerald-400' : 'text-white/20'}`} />
                          <span>{item}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400">Feedback Extraconsultório & Complementação</h4>
                    <p className="text-xs text-text-muted">
                      Registre feedbacks de pessoas de confiança e o plano de transição de reforçamento contínuo para consequências naturais.
                    </p>
                    <textarea
                      value={externalFeedback}
                      onChange={(e) => setExternalFeedback(e.target.value)}
                      rows={6}
                      placeholder="Ex: Pessoas próximas relataram maior clareza e calma; reforçadores naturais já começam a manter o novo repertório..."
                      className="w-full p-3 bg-black/40 border border-white/10 rounded-lg text-xs text-white resize-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Supervisor IA */}
            <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <span>Supervisor Clínico IA — Ecossistema {config.name}</span>
                  </h3>
                  <p className="text-xs text-text-muted mt-0.5">
                    Núcleo Contextual-Funcional & Manual THP (Poubel & Rodrigues).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleTriggerAiCoach('ecosystem_report')}
                    disabled={aiLoading}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      aiMode === 'ecosystem_report' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-white/[0.03] text-text-muted border-white/10'
                    }`}
                  >
                    Síntese Clínica do Ecossistema
                  </button>
                  <button
                    onClick={() => handleTriggerAiCoach('feedback')}
                    disabled={aiLoading}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      aiMode === 'feedback' ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-white/[0.03] text-text-muted border-white/10'
                    }`}
                  >
                    Feedback PDP
                  </button>
                  <button
                    onClick={() => handleTriggerAiCoach('simulation')}
                    disabled={aiLoading}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      aiMode === 'simulation' ? 'bg-purple-500/20 text-purple-300 border-purple-500/40' : 'bg-white/[0.03] text-text-muted border-white/10'
                    }`}
                  >
                    Role-Play IA
                  </button>
                  <button
                    onClick={() => handleTriggerAiCoach('coping_card')}
                    disabled={aiLoading}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      aiMode === 'coping_card' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-white/[0.03] text-text-muted border-white/10'
                    }`}
                  >
                    Cartão de Enfrentamento
                  </button>
                </div>
              </div>

              <div className="min-h-[180px] p-4 rounded-xl bg-black/40 border border-white/[0.08] relative">
                {aiLoading ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center space-y-3 bg-black/60 rounded-xl">
                    <div className="w-7 h-7 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs text-cyan-300 font-medium">Elaborando supervisão contextual-funcional...</span>
                  </div>
                ) : aiResponse ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">Parecer do Supervisor THP</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(aiResponse.replace(/<[^>]*>/g, ' '));
                          toast.success('Texto copiado!');
                        }}
                        className="flex items-center gap-1 text-[11px] text-text-muted hover:text-white cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Copiar
                      </button>
                    </div>
                    <div className="text-xs text-text-main leading-relaxed space-y-2 select-text" dangerouslySetInnerHTML={{ __html: aiResponse }} />
                  </div>
                ) : (
                  <div className="py-8 text-center text-xs text-text-muted">
                    Clique em <strong>Síntese Clínica do Ecossistema</strong> ou em um dos modos acima para gerar análise baseada nas 6 Etapas do PDP.
                  </div>
                )}
              </div>
            </div>

            {/* Histórico */}
            <div className="p-5 rounded-xl bg-white/[0.02] border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-text-muted" />
                  <span>Histórico de Práticas & Ensaios ({logs.length})</span>
                </h3>
              </div>
              {logs.length === 0 ? (
                <p className="text-xs text-text-muted py-4 text-center">Nenhum registro adicionado ainda. Registre ensaios ou experiências na Etapa 5 (Reversão).</p>
              ) : (
                <div className="space-y-2.5">
                  {logs.map(log => (
                    <div key={log.id} className="p-3.5 rounded-xl bg-black/30 border border-white/[0.06] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{log.exerciseTitle}</span>
                        <span className="text-[10px] font-mono text-text-muted">{log.date}</span>
                      </div>
                      <p className="text-xs text-text-muted leading-relaxed">{log.notes}</p>
                      <div className="flex items-center justify-between text-[10px] text-text-dim pt-1">
                        <span>Dificuldade: <strong>{log.difficulty}/5</strong></span>
                        <button
                          onClick={() => {
                            setLogs(prev => prev.filter(l => l.id !== log.id));
                            toast.success('Registro removido.');
                          }}
                          className="text-rose-400/80 hover:text-rose-400 cursor-pointer"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <PocketCardGeneratorModal
        isOpen={isPocketCardOpen}
        onClose={() => setIsPocketCardOpen(false)}
        preset={{
          template: 'mentalidade',
          patientName: selectedPatient?.nome || '',
          badge: `THP • HP ${config.number} — ${config.shortTitle.toUpperCase()}`,
          title: `Cartão de Treino: ${config.shortTitle}`,
          premise:
            config.rolePlayScenarios[0]?.liberatingPrinciple ||
            'A prática consciente desta habilidade transforma reações automáticas em escolhas alinhadas aos meus valores.',
          actions: config.deliberateExercises.slice(0, 3).map(e => `${e.title}: ${e.description.slice(0, 90)}`),
          footerNote: `Ecossistema THP — ${config.name} • Cortex Gestão Clínica`
        }}
      />
    </div>
  );
}
