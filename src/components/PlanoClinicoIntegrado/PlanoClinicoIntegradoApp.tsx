import React, { useState, useEffect } from 'react';
import { 
  Layers, 
  History as HistoryIcon, 
  User, 
  FileText, 
  Zap, 
  Trash2,
  Users,
  Brain,
  ChevronRight,
  Sparkles,
  Save,
  Plus,
  Compass,
  Heart,
  Activity,
  Eraser,
  HelpCircle,
  Upload,
  X,
  Loader2,
  ListFilter,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PatientData, PciRecord, PciPhase } from './types';
import { buildPciAutoFillFromProntuario, PciAutoFillResult } from './lib/pciAutoFillEngine';
import { analyzePciAssessment, generateClinicalFieldFilling, generateClinicalFieldQuestions } from '../../services/geminiService';
import { ClinicalQuestionsModal, QuestionItem } from '../Common/ClinicalQuestionsModal';
import { UnifiedSelectionBoard } from '../Common/UnifiedSelectionBoard';
import { ClinicalBoardWindow, ClinicalBoardTab } from '../Common/ClinicalBoardWindow';
import { MANUAL_EMOTIONAL_NEEDS } from '../../data/contextualFunctionalManual';
import { exportToHtml } from './utils/export';
import { cn } from '../../lib/utils';
import { db } from '../../lib/db';
import { dbWrapper } from './lib/pciDbWrapper';
import { TCC_CONCEPTS } from './constants';
import { STRESSOR_GROUPS, STRESSOR_SUGGESTIONS } from '../RidInteligente/constants';
import { CLINICAL_SUGGESTIONS_DB } from '../BibliotecaAvaliacao/components/ClinicalSuggestionsHelper';
import { Toaster, toast } from 'react-hot-toast';

// Helper components
import { ResultView } from './components/ResultView';
import { HistoryView } from './components/HistoryView';

export interface PciFieldContextType {
  onFillField: (label: string, currentValue: string | undefined, onChange: (v: string) => void, fieldSuggestions?: any[]) => void;
  onAskField: (label: string, fieldSuggestions?: any[]) => void;
  onOpenUnifiedTab?: (tabId: string) => void;
  fillingLabel: string | null;
  askingLabel: string | null;
}

export const PciFieldContext = React.createContext<PciFieldContextType | null>(null);

interface PlanoClinicoIntegradoAppProps {
  activePatientId?: string | null;
  lockPatient?: boolean;
  userId?: string;
  onClose?: () => void;
}

export default function PlanoClinicoIntegradoApp({ activePatientId, lockPatient = false, userId, onClose }: PlanoClinicoIntegradoAppProps) {
  const [activeTab, setActiveTab] = useState<'test' | 'history'>('test');
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [unifiedBoardTab, setUnifiedBoardTab] = useState<string | null>(null);
  
  // Single form state
  const [formState, setFormState] = useState<Omit<PciRecord, 'id' | 'createdAt'>>({
    patient: {
      name: '',
      age: '',
      psychologistName: '',
      crp: '',
      logoUrl: '',
      signatureUrl: ''
    },
    approach: 'Terapia Cognitivo-Comportamental (TCC)',
    date: new Date().toISOString().split('T')[0],
    phase: 'triagem',
    idade: '',
    escolaridade: '',
    estadoCivil: 'Solteiro(a)',
    familiaOrigem: '',
    rotina: '',
    eventoQueixas: '',
    ridSituacao: '',
    ridPensamento: '',
    ridEmocao: '',
    ridEmocaoIntensidade: 50,
    ridComportamento: '',
    ridConsequencias: '',
    ridConsequenciasLP: '',
    satisfacaoPessoal: 50,
    satisfacaoInterpessoal: 50,
    satisfacaoOcupacional: 50,
    satisfacaoMaterial: 50,
    satisfacaoRecreativa: 50,
    satisfacaoExistencial: 50,
    necessidadesIdentificadas: '',
    esquemasCognitivos: '',
    crencasCentrais: '',
    crencasPerifericas: '',
    excessosComp: '',
    deficitsHab: '',
    historicoFormativo: '',
    instrumentos: '',
    diagTopo: '',
    diagFunc: '',
    projetoTerap: '',
    relacionamentoTerap: '',
    evolucao: '',
    aiAnalysis: ''
  });

  const [records, setRecords] = useState<PciRecord[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentResult, setCurrentResult] = useState<PciRecord | null>(null);

  // Import Modal States
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [importFiles, setImportFiles] = useState<File[]>([]);
  const [isImporting, setIsImporting] = useState(false);

  // Controle de ativação do Dropdown de Sessões de Atendimento
  const [isAutoFillEnabled, setIsAutoFillEnabled] = useState(false);
  const [sessionRecords, setSessionRecords] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [isExtractingSession, setIsExtractingSession] = useState(false);

  // Autopreenchimento determinístico via RIDs + IHS + YSQ + IHP do Prontuário
  const [prontuarioAutoFill, setProntuarioAutoFill] = useState<PciAutoFillResult | null>(null);
  const [isLoadingAutoFill, setIsLoadingAutoFill] = useState(false);
  const [showAutoFillPreview, setShowAutoFillPreview] = useState(false);
  const [selectedAutoFillKeys, setSelectedAutoFillKeys] = useState<string[]>([]);
  const [autoFillOverwrite, setAutoFillOverwrite] = useState(false);

  const loadProntuarioAutoFill = async (pid: string) => {
    if (!pid) {
      setProntuarioAutoFill(null);
      setSelectedAutoFillKeys([]);
      return;
    }
    setIsLoadingAutoFill(true);
    try {
      const res = await buildPciAutoFillFromProntuario(pid);
      setProntuarioAutoFill(res);
      setSelectedAutoFillKeys(res.items.map((it) => String(it.key)));
    } catch (err) {
      console.error('Erro ao escanear RIDs e escalas para o PCI:', err);
    } finally {
      setIsLoadingAutoFill(false);
    }
  };

  useEffect(() => {
    loadProntuarioAutoFill(selectedPatientId);
  }, [selectedPatientId]);

  const applyProntuarioAutoFill = (overwrite: boolean, keysToApply?: string[]) => {
    if (!prontuarioAutoFill || prontuarioAutoFill.items.length === 0) {
      toast.error('Nenhum dado de RID, IHS, YSQ ou IHP encontrado no prontuário deste paciente.');
      return;
    }
    const allowedKeys = new Set(keysToApply || selectedAutoFillKeys);
    let appliedCount = 0;

    setFormState((prev) => {
      const next = { ...prev } as any;
      for (const item of prontuarioAutoFill.items) {
        if (!allowedKeys.has(String(item.key))) continue;
        const currentVal = next[item.key];
        const isEmpty =
          currentVal === undefined ||
          currentVal === null ||
          (typeof currentVal === 'string' && currentVal.trim() === '') ||
          (item.key === 'ridEmocaoIntensidade' && currentVal === 50);

        if (overwrite || isEmpty) {
          next[item.key] = item.value;
          appliedCount++;
        }
      }
      return next;
    });

    if (appliedCount > 0) {
      toast.success(
        `${appliedCount} campo(s) do PCI preenchido(s) automaticamente com dados reais de RIDs e escalas!`
      );
      setShowAutoFillPreview(false);
    } else {
      toast('Todos os campos selecionados já estavam preenchidos. Ative "Substituir existentes" para atualizar.', {
        icon: 'ℹ️',
      });
    }
  };

  // Estados dos botões de preenchimento e perguntas clínicas para o PCI
  const [fillingLabel, setFillingLabel] = useState<string | null>(null);
  const [askingLabel, setAskingLabel] = useState<string | null>(null);
  const [questionsModal, setQuestionsModal] = useState<{
    isOpen: boolean;
    fieldLabel: string;
    questions: QuestionItem[];
  }>({
    isOpen: false,
    fieldLabel: '',
    questions: []
  });

  const getSuggestionsForPciField = (label: string) => {
    const l = label.toLowerCase();
    if (l.includes('esquema') || l.includes('eid')) {
      return [
        ...(CLINICAL_SUGGESTIONS_DB.esquemas?.items || []),
        ...(CLINICAL_SUGGESTIONS_DB.esquemas_adaptativos?.items || []),
        ...(CLINICAL_SUGGESTIONS_DB.modos_esquematicos?.items || [])
      ];
    }
    if (l.includes('necessidade')) {
      return [
        ...(CLINICAL_SUGGESTIONS_DB.necessidades_emocionais_frustradas?.items || []),
        ...(CLINICAL_SUGGESTIONS_DB.necessidades_emocionais_atendidas?.items || []),
        ...(CLINICAL_SUGGESTIONS_DB.necessidades_infantil?.items || []),
        ...(CLINICAL_SUGGESTIONS_DB.necessidades_adulto?.items || [])
      ];
    }
    if (l.includes('crença') || l.includes('crenca') || l.includes('regra')) {
      return [
        ...(CLINICAL_SUGGESTIONS_DB.crencas_centrais?.items || []),
        ...(CLINICAL_SUGGESTIONS_DB.crencas_intermediarias?.items || [])
      ];
    }
    if (l.includes('distorç') || l.includes('distorc') || l.includes('viés') || l.includes('vies') || l.includes('pensamento')) {
      return [
        ...(CLINICAL_SUGGESTIONS_DB.distorcoes?.items || []),
        ...(CLINICAL_SUGGESTIONS_DB.vieses_cognitivos?.items || []),
        ...(CLINICAL_SUGGESTIONS_DB.pensamentos_automaticos_negativos?.items || [])
      ];
    }
    if (l.includes('comportamento') || l.includes('enfrentamento') || l.includes('excesso') || l.includes('déficit') || l.includes('deficit')) {
      return [
        ...(CLINICAL_SUGGESTIONS_DB.enfrentamento?.items || []),
        ...(CLINICAL_SUGGESTIONS_DB.padroes_comportamentais_disfuncionais?.items || []),
        ...(CLINICAL_SUGGESTIONS_DB.padroes_comportamentais_funcionais?.items || [])
      ];
    }
    if (l.includes('afeto') || l.includes('emoção') || l.includes('emocao') || l.includes('sentimento')) {
      return [
        ...(CLINICAL_SUGGESTIONS_DB.sentimentos?.items || []),
        ...(CLINICAL_SUGGESTIONS_DB.sentimentos_funcionais?.items || [])
      ];
    }
    if (l.includes('estilo parental') || l.includes('família') || l.includes('familia')) {
      return CLINICAL_SUGGESTIONS_DB.estilos_parentais?.items || [];
    }
    return [
      ...(CLINICAL_SUGGESTIONS_DB.parametros_avancados?.items || []),
      ...(CLINICAL_SUGGESTIONS_DB.fatores_protetivos?.items || [])
    ];
  };

  const handleContextFill = async (
    label: string, 
    currentValue: string | undefined, 
    onChange: (v: string) => void,
    fieldSuggestions?: any[]
  ) => {
    const situation = formState.eventoQueixas?.trim() || formState.ridSituacao?.trim();
    if (!situation && !label.toLowerCase().includes('queixa') && !label.toLowerCase().includes('situação')) {
      toast.error("Preencha primeiro 'Evento Precipitador & Queixas' (Seção 02) ou 'Situação (Contexto)' para que a IA possa analisar e sugerir o preenchimento.", { duration: 4500 });
      return;
    }

    setFillingLabel(label);
    try {
      const availableSuggestions = (fieldSuggestions && fieldSuggestions.length > 0)
        ? fieldSuggestions
        : getSuggestionsForPciField(label);

      const res = await generateClinicalFieldFilling({
        tool: 'PCI',
        field: label,
        fieldLabel: label,
        situation: situation || currentValue || 'Avaliação clínica integral',
        patientContext: {
          name: formState.patient?.name,
          age: formState.idade,
          queixa: formState.eventoQueixas
        },
        availableSuggestions
      });

      // Extrai apenas os nomes das sugestões do catálogo selecionadas pela IA, sem justificativas e sem limites
      const selected = (res.selectedSuggestions && res.selectedSuggestions.length > 0)
        ? res.selectedSuggestions
        : (res.tags && res.tags.length > 0)
          ? res.tags
          : (res.itens && res.itens.length > 0)
            ? res.itens.map(it => it.nome)
            : [];

      // Higienização para garantir apenas o nome puro, sem justificativas ou descrições anexadas
      const cleanItems = selected
        .map(item => item.split(':')[0].replace(/^[•\s*-]+/, '').trim())
        .filter(Boolean);

      if (cleanItems.length > 0) {
        const currentParts = (currentValue || '')
          .split(';')
          .map(v => v.trim())
          .filter(Boolean);

        const existingSet = new Set(currentParts);
        cleanItems.forEach(it => existingSet.add(it));
        const newVal = Array.from(existingSet).join('; ');
        onChange(newVal);
        toast.success(`Campo "${label}" preenchido com as sugestões selecionadas!`);
      } else if (res.text && !res.text.trim().startsWith('{')) {
        const cleanText = res.text.replace(/^[•\s*-]+/, '').trim();
        const newVal = (currentValue && currentValue.trim()) ? `${currentValue}; ${cleanText}` : cleanText;
        onChange(newVal);
        toast.success(`Campo "${label}" preenchido!`);
      } else {
        toast("Nenhuma sugestão do catálogo correspondeu ao contexto.");
      }
    } catch (err: any) {
      console.error("Erro ao preencher campo do PCI via IA:", err);
      toast.error("Falha ao analisar campo: " + (err.message || err));
    } finally {
      setFillingLabel(null);
    }
  };

  const handleContextAsk = async (label: string, fieldSuggestions?: any[]) => {
    const situation = formState.eventoQueixas?.trim() || formState.ridSituacao?.trim();
    if (!situation && !label.toLowerCase().includes('queixa') && !label.toLowerCase().includes('situação')) {
      toast.error("Preencha primeiro 'Evento Precipitador & Queixas' (Seção 02) ou 'Situação (Contexto)' para que a IA formule perguntas socráticas direcionadas.", { duration: 4500 });
      return;
    }

    setAskingLabel(label);
    try {
      const availableSuggestions = (fieldSuggestions && fieldSuggestions.length > 0)
        ? fieldSuggestions
        : getSuggestionsForPciField(label);

      const questions = await generateClinicalFieldQuestions({
        tool: 'PCI',
        field: label,
        fieldLabel: label,
        situation: situation || 'Avaliação clínica do paciente',
        patientContext: {
          name: formState.patient?.name,
          age: formState.idade
        },
        availableSuggestions
      });

      setQuestionsModal({
        isOpen: true,
        fieldLabel: label,
        questions
      });
    } catch (err: any) {
      console.error("Erro ao gerar perguntas para o PCI:", err);
      toast.error("Falha ao gerar perguntas socráticas: " + (err.message || err));
    } finally {
      setAskingLabel(null);
    }
  };

  useEffect(() => {
    if (!selectedPatientId) {
      setSessionRecords([]);
      setSelectedSessionId('');
      return;
    }
    const loadSessions = async () => {
      try {
        const { dbWrapper: attendanceDb } = await import('../RegistroAtendimento/lib/registroDbWrapper');
        const list = await attendanceDb.getHistory(selectedPatientId);
        setSessionRecords(list || []);
        if (list && list.length > 0) {
          setSelectedSessionId(list[0].id || '');
        } else {
          setSelectedSessionId('');
        }
      } catch (e) {
        console.error("Erro ao carregar registros de atendimento no PCI:", e);
      }
    };
    loadSessions();
  }, [selectedPatientId]);

  const handleExtractFromSelectedSession = async () => {
    if (!selectedSessionId) {
      toast.error("Selecione um registro de atendimento no menu suspenso.");
      return;
    }
    const session = sessionRecords.find(s => String(s.id) === String(selectedSessionId));
    if (!session) {
      toast.error("Registro de atendimento não encontrado.");
      return;
    }

    const f = session.fields || {};
    const cleanHtml = (html?: string) => html ? html.replace(/<[^>]*>/g, " ").trim() : "";

    const sessionContent = `
SESSÃO CLÍNICA: Nº ${f.numeroSessao || 'N/A'} - Data: ${f.dataAtendimento || ''} - Cód: ${f.codigoRegistro || ''}
Paciente: ${f.nomeCliente || formState.patient.name || ''}
Idade: ${f.idadeCliente || formState.idade || ''}
Motivo / Queixa: ${cleanHtml(f.motivoConsulta)}
Relato da Sessão: ${cleanHtml(f.relatoCliente)}
Intervenções Clínicas Realizadas: ${cleanHtml(f.intervencoes)}
Observações Semiológicas: ${cleanHtml(f.observacoes)}
Insights Emergentes: ${cleanHtml(f.insights)}
Percepção do Paciente: ${cleanHtml(f.percepcaoCliente)}
Tarefas Intersessão: ${cleanHtml(f.tarefas)}
Planejamento: ${cleanHtml(f.planejamento)}
Encaminhamentos: ${cleanHtml(f.encaminhamentos)}
    `.trim();

    if (!sessionContent || sessionContent.length < 30) {
      toast.error("O registro selecionado não possui conteúdo clínico suficiente.");
      return;
    }

    setIsExtractingSession(true);
    try {
      const { extractPciFromText } = await import('../../services/geminiService');
      const data = await extractPciFromText(sessionContent);

      setFormState(prev => ({
        ...prev,
        eventoQueixas: data.eventoQueixas || prev.eventoQueixas,
        ridSituacao: data.ridSituacao || prev.ridSituacao,
        ridPensamento: data.ridPensamento || prev.ridPensamento,
        ridEmocao: data.ridEmocao || prev.ridEmocao,
        ridEmocaoIntensidade: data.ridEmocaoIntensidade !== undefined ? data.ridEmocaoIntensidade : prev.ridEmocaoIntensidade,
        ridComportamento: data.ridComportamento || prev.ridComportamento,
        ridConsequencias: data.ridConsequencias || prev.ridConsequencias,
        ridConsequenciasLP: data.ridConsequenciasLP || prev.ridConsequenciasLP,
        esquemasCognitivos: data.esquemasCognitivos || prev.esquemasCognitivos,
        crencasCentrais: data.crencasCentrais || prev.crencasCentrais,
        crencasPerifericas: data.crencasPerifericas || prev.crencasPerifericas,
        excessosComp: data.excessosComp || prev.excessosComp,
        deficitsHab: data.deficitsHab || prev.deficitsHab,
        historicoFormativo: data.historicoFormativo || prev.historicoFormativo,
        necessidadesIdentificadas: data.necessidadesIdentificadas || prev.necessidadesIdentificadas,
        diagTopo: data.diagTopo || prev.diagTopo,
        diagFunc: data.diagFunc || prev.diagFunc,
        projetoTerap: data.projetoTerap || prev.projetoTerap,
        idade: data.idade || f.idadeCliente || prev.idade
      }));

      toast.success("Plano Clínico Integrado preenchido com IA a partir da sessão!");
      if (isImportModalOpen) setIsImportModalOpen(false);
    } catch (err: any) {
      console.error("Erro ao extrair dados para o PCI:", err);
      toast.error("Falha ao extrair dados clínicos com IA: " + (err.message || err));
    } finally {
      setIsExtractingSession(false);
    }
  };

  const [settings, setSettings] = useState({
    professionalName: 'Psicólogo(a)',
    professionalCRP: '',
    professionalLogo: '',
    professionalSignature: ''
  });

  // Load from Dexie settings
  useEffect(() => {
    const loadSystemSettings = async () => {
      try {
        const items = await db.settings.toArray();
        const s: any = {};
        items.forEach(item => {
          s[item.key] = item.value;
        });
        setSettings({
          professionalName: (!s.appTitle || s.appTitle === 'Sistema de Gestão para Psicólogos') ? 'Psicólogo(a)' : s.appTitle,
          professionalCRP: s.psychCrp || '',
          professionalLogo: s.appLogo || '',
          professionalSignature: s.psychSignature || ''
        });
      } catch (err) {
        console.error("Failed to load settings:", err);
      }
    };
    loadSystemSettings();
  }, []);

  // Load patients and pre-select
  useEffect(() => {
    const loadPatients = async () => {
      const all = (await db.pacientes.toArray()).filter(p => p.status !== 'inativo' || String(p.id) === String(activePatientId));
      setPatients(all);
      if (activePatientId) {
        setSelectedPatientId(String(activePatientId));
      }
    };
    loadPatients();
  }, [activePatientId]);

  // Update formState patient data when patient or settings change
  useEffect(() => {
    if (selectedPatientId && patients.length > 0) {
      const patientObj = patients.find(p => String(p.id) === String(selectedPatientId));
      if (patientObj) {
        const age = patientObj.nascimento ? String(new Date().getFullYear() - new Date(patientObj.nascimento).getFullYear()) : '';
        setFormState(prev => ({
          ...prev,
          idade: prev.idade || age,
          patient: {
            name: patientObj.nome,
            age: age,
            psychologistName: settings.professionalName,
            crp: settings.professionalCRP,
            logoUrl: settings.professionalLogo,
            signatureUrl: settings.professionalSignature
          }
        }));
      }
    }
  }, [selectedPatientId, patients, settings]);

  // Load history when selectedPatientId changes
  useEffect(() => {
    const loadHistory = async () => {
      if (selectedPatientId) {
        const loadedHistory = await dbWrapper.getHistory(selectedPatientId);
        setRecords(loadedHistory);
      } else {
        setRecords([]);
      }
    };
    loadHistory();
  }, [selectedPatientId]);

  const handleClear = () => {
    if (window.confirm('Deseja limpar todos os campos do formulário atual?')) {
      setFormState(prev => ({
        ...prev,
        idade: '',
        escolaridade: '',
        estadoCivil: 'Solteiro(a)',
        familiaOrigem: '',
        rotina: '',
        eventoQueixas: '',
        ridSituacao: '',
        ridPensamento: '',
        ridEmocao: '',
        ridEmocaoIntensidade: 50,
        ridComportamento: '',
        ridConsequencias: '',
        ridConsequenciasLP: '',
        satisfacaoPessoal: 50,
        satisfacaoInterpessoal: 50,
        satisfacaoOcupacional: 50,
        satisfacaoMaterial: 50,
        satisfacaoRecreativa: 50,
        satisfacaoExistencial: 50,
        necessidadesIdentificadas: '',
        esquemasCognitivos: '',
        crencasCentrais: '',
        crencasPerifericas: '',
        excessosComp: '',
        deficitsHab: '',
        historicoFormativo: '',
        instrumentos: '',
        diagTopo: '',
        diagFunc: '',
        projetoTerap: '',
        relacionamentoTerap: '',
        evolucao: '',
        aiAnalysis: ''
      }));
      toast.success('Campos do formulário limpos!');
    }
  };

  const handleSimulate = () => {
    if (!selectedPatientId) {
      toast.error('Selecione um paciente para simular!');
      return;
    }
    const patientObj = patients.find(p => String(p.id) === String(selectedPatientId));
    if (!patientObj) return;

    const mockComplaints = [
      "Sinto uma ansiedade constante quando preciso falar em público, meu coração acelera e travo.",
      "Tenho tido insônia e falta de apetite, sinto que nada mais faz sentido no meu trabalho.",
      "Brigo muito com meu parceiro por motivos bobos, me sinto irritado o tempo todo e depois me arrependo."
    ];
    const mockRotinas = [
      "Trabalha em horário comercial, dorme pouco (cerca de 5h por noite), sedentário.",
      "Estudante universitário, rotina irregular, consome muita cafeína, costuma ficar acordado até tarde."
    ];

    setFormState(prev => ({
      ...prev,
      idade: prev.idade || '28',
      escolaridade: 'Superior Completo',
      estadoCivil: 'Solteiro(a)',
      familiaOrigem: 'Família superprotetora, cobrança por alta performance e pouca validação afetiva.',
      rotina: mockRotinas[Math.floor(Math.random() * mockRotinas.length)],
      eventoQueixas: mockComplaints[Math.floor(Math.random() * mockComplaints.length)],
      ridSituacao: 'Durante apresentação de projeto para a diretoria.',
      ridPensamento: 'Vou travar, vão ver que sou um fracasso e serei demitido.',
      ridEmocao: 'Ansiedade severa, taquicardia, sudorese',
      ridEmocaoIntensidade: 85,
      ridComportamento: 'Falar muito rápido, abreviar a apresentação e sentar o mais rápido possível.',
      ridConsequencias: 'Alívio imediato da ansiedade por fugir da exposição.',
      ridConsequenciasLP: 'Confirmação do esquema de fracasso, vergonha e evitação de novas apresentações.',
      satisfacaoPessoal: 40,
      satisfacaoInterpessoal: 65,
      satisfacaoOcupacional: 35,
      satisfacaoMaterial: 70,
      satisfacaoRecreativa: 20,
      satisfacaoExistencial: 30,
      esquemasCognitivos: 'Fracasso; Defectividade/Vergonha',
      necessidadesIdentificadas: 'Admiração; Instrução; Autonomia',
      crencasCentrais: 'Incapacidade; Desvalor',
      crencasPerifericas: 'Se eu não for perfeito, provarei que sou um fracasso.',
      excessosComp: 'Perfeccionismo Paralisante; Ruminação Cognitiva',
      deficitsHab: 'Assertividade; Autorregulação Emocional',
      historicoFormativo: 'Clima de Crítica Punitiva; Exigência de Sucesso a Qualquer Custo',
      instrumentos: 'YSQ-S3; Inventário de Satisfação (IMF); Análise Funcional RID',
      diagTopo: 'TAG (Transtorno de Ansiedade Generalizada)',
      diagFunc: 'Esquiva Experiencial; Reforço Negativo (Alívio)',
      projetoTerap: 'Treino de Habilidades (THS); Reestruturação Cognitiva',
      relacionamentoTerap: 'Parceria colaborativa com foco em validação e segurança emocional.',
      evolucao: 'Primeira sessão focada no acolhimento e montagem do Plano Clínico Integrado.',
      aiAnalysis: ''
    }));
    toast.success('Dados clínicos simulados!');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files).slice(0, 4);
      setImportFiles(selectedFiles);
    }
  };

  const handleProcessImport = async () => {
    let combinedText = pastedText.trim();

    if (importFiles.length > 0) {
      setIsImporting(true);
      try {
        const filesTextPromises = importFiles.map(file => {
          return new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
              const htmlContent = event.target?.result as string;
              const parser = new DOMParser();
              const doc = parser.parseFromString(htmlContent, 'text/html');
              resolve(doc.body.textContent || '');
            };
            reader.onerror = (err) => reject(err);
            reader.readAsText(file);
          });
        });

        const filesTexts = await Promise.all(filesTextPromises);
        combinedText += "\n" + filesTexts.join("\n");
      } catch (err) {
        console.error("Erro ao ler arquivos:", err);
        toast.error("Erro ao ler um ou mais arquivos.");
        setIsImporting(false);
        return;
      }
    }

    if (!combinedText.trim()) {
      toast.error("Por favor, digite algum texto ou anexe pelo menos um arquivo.");
      setIsImporting(false);
      return;
    }

    setIsImporting(true);
    try {
      const { extractPciFromText } = await import('../../services/geminiService');
      const data = await extractPciFromText(combinedText);
      
      setFormState(prev => ({
        ...prev,
        approach: data.approach || prev.approach,
        phase: data.phase || prev.phase,
        idade: data.idade || prev.idade,
        escolaridade: data.escolaridade || prev.escolaridade,
        estadoCivil: data.estadoCivil || prev.estadoCivil,
        familiaOrigem: data.familiaOrigem || prev.familiaOrigem,
        rotina: data.rotina || prev.rotina,
        eventoQueixas: data.eventoQueixas || prev.eventoQueixas,
        ridSituacao: data.ridSituacao || prev.ridSituacao,
        ridPensamento: data.ridPensamento || prev.ridPensamento,
        ridEmocao: data.ridEmocao || prev.ridEmocao,
        ridEmocaoIntensidade: data.ridEmocaoIntensidade !== undefined ? data.ridEmocaoIntensidade : prev.ridEmocaoIntensidade,
        ridComportamento: data.ridComportamento || prev.ridComportamento,
        ridConsequencias: data.ridConsequencias || prev.ridConsequencias,
        ridConsequenciasLP: data.ridConsequenciasLP || prev.ridConsequenciasLP,
        satisfacaoPessoal: data.satisfacaoPessoal !== undefined ? data.satisfacaoPessoal : prev.satisfacaoPessoal,
        satisfacaoInterpessoal: data.satisfacaoInterpessoal !== undefined ? data.satisfacaoInterpessoal : prev.satisfacaoInterpessoal,
        satisfacaoOcupacional: data.satisfacaoOcupacional !== undefined ? data.satisfacaoOcupacional : prev.satisfacaoOcupacional,
        satisfacaoMaterial: data.satisfacaoMaterial !== undefined ? data.satisfacaoMaterial : prev.satisfacaoMaterial,
        satisfacaoRecreativa: data.satisfacaoRecreativa !== undefined ? data.satisfacaoRecreativa : prev.satisfacaoRecreativa,
        satisfacaoExistencial: data.satisfacaoExistencial !== undefined ? data.satisfacaoExistencial : prev.satisfacaoExistencial,
        necessidadesIdentificadas: data.necessidadesIdentificadas || prev.necessidadesIdentificadas,
        esquemasCognitivos: data.esquemasCognitivos || prev.esquemasCognitivos,
        crencasCentrais: data.crencasCentrais || prev.crencasCentrais,
        crencasPerifericas: data.crencasPerifericas || prev.crencasPerifericas,
        excessosComp: data.excessosComp || prev.excessosComp,
        deficitsHab: data.deficitsHab || prev.deficitsHab,
        historicoFormativo: data.historicoFormativo || prev.historicoFormativo,
        instrumentos: data.instrumentos || prev.instrumentos,
        diagTopo: data.diagTopo || prev.diagTopo,
        diagFunc: data.diagFunc || prev.diagFunc,
        projetoTerap: data.projetoTerap || prev.projetoTerap,
        relacionamentoTerap: data.relacionamentoTerap || prev.relacionamentoTerap,
        evolucao: data.evolucao || prev.evolucao
      }));

      toast.success("Dados extraídos e preenchidos com sucesso!");
      setIsImportModalOpen(false);
      setPastedText('');
      setImportFiles([]);
    } catch (err: any) {
      console.error(err);
      toast.error("Falha ao extrair dados clínicos com IA: " + (err.message || err));
    } finally {
      setIsImporting(false);
    }
  };

  const handleGenerateAiPlan = async () => {
    if (!selectedPatientId) {
      toast.error('Selecione um paciente para acionar a IA!');
      return;
    }

    if (!formState.eventoQueixas.trim()) {
      toast.error('Preencha a queixa principal antes de gerar insights com a IA!');
      return;
    }

    setIsAnalyzing(true);
    try {
      const analysis = await analyzePciAssessment(formState);
      const updatedFormState = { ...formState, aiAnalysis: analysis };
      setFormState(updatedFormState);

      const newRecord: PciRecord = {
        ...updatedFormState,
        id: Date.now().toString(),
        date: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };

      const updated = await dbWrapper.saveEntry(newRecord, selectedPatientId, userId);
      setRecords(updated);
      toast.success('Insights elaborados e salvos no prontuário!');
      setActiveTab('history');
    } catch (err) {
      console.error(err);
      toast.error('Erro na análise da IA. Verifique as configurações.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
    if (!selectedPatientId) {
      toast.error('Selecione um paciente para salvar!');
      return;
    }

    if (!formState.eventoQueixas.trim() && !formState.diagTopo.trim() && !formState.projetoTerap.trim()) {
      toast.error('Preencha ao menos a queixa, diagnóstico ou projeto terapêutico.');
      return;
    }

    setIsSaving(true);
    try {
      const newRecord: PciRecord = {
        ...formState,
        id: Date.now().toString(),
        date: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };

      const updated = await dbWrapper.saveEntry(newRecord, selectedPatientId, userId);
      setRecords(updated);
      toast.success('Plano Clínico Integrado salvo com sucesso!');
      setActiveTab('history');
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar no prontuário.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (!selectedPatientId) return;
    if (window.confirm('Tem certeza que deseja excluir este plano clínico permanentemente?')) {
      try {
        const updated = await dbWrapper.deleteEntry(id, selectedPatientId, userId);
        setRecords(updated);
        toast.success('Plano clínico excluído com sucesso.');
      } catch (err) {
        console.error(err);
        toast.error('Erro ao deletar registro.');
      }
    }
  };

  const handleExport = (record: PciRecord) => {
    exportToHtml(record);
  };

  // Automated TCC conceptualization relationships
  const handleSelectSchema = (s: any) => {
    setFormState(p => {
      const updates: Partial<typeof formState> = {};
      
      const appendValues = (field: keyof typeof formState, values: string[]) => {
        const currentStr = (p[field] as string) || '';
        const current = currentStr.split('; ').map(v => v.trim()).filter(Boolean);
        const next = [...current];
        
        values.forEach(v => {
          if (!next.includes(v)) {
            next.push(v);
          }
        });
        
        (updates as any)[field] = next.join('; ');
      };

      // 1. Central Beliefs mapping
      if (s.for && Array.isArray(s.for)) {
        const beliefNames = TCC_CONCEPTS.CrencasCentrais
          .filter(cb => s.for.includes(cb.id))
          .map(b => b.name);
        if (beliefNames.length > 0) appendValues('crencasCentrais', beliefNames);
      }

      // 2. Peripheral Beliefs
      if (s.peripherals && Array.isArray(s.peripherals)) {
        appendValues('crencasPerifericas', s.peripherals);
      }

      // 3. Behavioral Excesses
      if (s.excesses && Array.isArray(s.excesses)) {
        appendValues('excessosComp', s.excesses);
      }

      // 4. Habilidade Deficits
      if (s.deficits && Array.isArray(s.deficits)) {
        appendValues('deficitsHab', s.deficits);
      }

      // 5. Formative History
      if (s.history && Array.isArray(s.history)) {
        appendValues('historicoFormativo', s.history);
      }

      return { ...p, ...updates };
    });
    toast.success(`Esquema "${s.name}" adicionado. Crenças, comportamentos e história relacionados foram preenchidos!`);
  };

  const handleSelectDisorder = (d: any) => {
    setFormState(p => {
      const updates: Partial<typeof formState> = {};
      
      const appendValues = (field: keyof typeof formState, values: string[]) => {
        const currentStr = (p[field] as string) || '';
        const current = currentStr.split('; ').map(v => v.trim()).filter(Boolean);
        const next = [...current];
        
        values.forEach(v => {
          if (!next.includes(v)) {
            next.push(v);
          }
        });
        
        (updates as any)[field] = next.join('; ');
      };

      if (d.history && Array.isArray(d.history)) appendValues('historicoFormativo', d.history);
      if (d.cognitions && Array.isArray(d.cognitions)) appendValues('ridPensamento', d.cognitions);
      if (d.maintaining && Array.isArray(d.maintaining)) appendValues('diagFunc', d.maintaining);
      if (d.behaviors && Array.isArray(d.behaviors)) appendValues('excessosComp', d.behaviors);
      if (d.deficits && Array.isArray(d.deficits)) appendValues('deficitsHab', d.deficits);
      if (d.newSkills && Array.isArray(d.newSkills)) appendValues('projetoTerap', d.newSkills);
      if (d.schemes && Array.isArray(d.schemes)) appendValues('esquemasCognitivos', d.schemes);
      if (d.coreBeliefs && Array.isArray(d.coreBeliefs)) appendValues('crencasCentrais', d.coreBeliefs);
      if (d.peripheralBeliefs && Array.isArray(d.peripheralBeliefs)) appendValues('crencasPerifericas', d.peripheralBeliefs);

      return { ...p, ...updates };
    });
    toast.success(`Condições de "${d.name}" mapeadas automaticamente na ficha clínica!`);
  };

  const handleSelectCentralBelief = (s: any) => {
    if (s.id) {
      const related = TCC_CONCEPTS.CrencasPerifericas.filter(cp => cp.cat === s.id);
      if (related.length > 0) {
        const relatedNamesList = related.map(r => r.name);
        setFormState(p => {
          const currentBeliefs = (p.crencasPerifericas || '').split('; ').filter(Boolean);
          const newBeliefs = [...currentBeliefs];
          
          relatedNamesList.forEach(name => {
            if (!newBeliefs.includes(name)) {
              newBeliefs.push(name);
            }
          });

          return {
            ...p,
            crencasPerifericas: newBeliefs.join('; ')
          };
        });
        toast.success(`Crença Central "${s.name}" adicionada. Crenças intermediárias associadas sugeridas!`);
      }
    }
  };

  return (
    <div className="h-full min-h-0 w-full flex flex-col bg-bg-deep text-text-main font-sans overflow-hidden select-none relative">
      {/* HEADER */}
      <header className="h-14 bg-bg-card border-b border-border-subtle px-6 flex items-center justify-between shrink-0 relative z-50">
        <div className="flex items-center gap-3">
          <div className="bg-primary h-8 w-8 rounded-lg flex items-center justify-center text-bg-deep font-black transition-transform hover:scale-105">
            <Layers size={16} />
          </div>
          <h1 className="text-sm font-bold tracking-tight text-text-main flex items-center gap-2">
            Plano Clínico
            <span className="text-primary font-black">Integrado</span> 
          </h1>
        </div>
        
        {/* PATIENT SELECTOR */}
        <div className="flex items-center gap-2">
          <Users size={14} className="text-text-dim" />
          <select
            value={selectedPatientId}
            onChange={(e) => {
              setSelectedPatientId(e.target.value);
              setCurrentResult(null);
            }}
            disabled={lockPatient}
            className={cn(
              "bg-bg-sidebar border border-border-subtle text-text-main text-xs font-bold uppercase tracking-wider rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all max-w-[200px] truncate",
              lockPatient && "opacity-75 cursor-not-allowed border-transparent"
            )}
          >
            <option value="" className="bg-bg-card text-text-dim">-- Selecionar Paciente --</option>
            {(patients || []).map(p => (
              <option key={`pci-patient-opt-${p.id}`} value={p.id} className="bg-bg-card text-text-main">
                {p.nome}
              </option>
            ))}
          </select>
        </div>

        {/* TOP BAR ACTIONS */}
        <div className="flex items-center gap-3">
          {activeTab === 'test' && !currentResult && selectedPatientId && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setUnifiedBoardTab(unifiedBoardTab || 'situacao')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 rounded-xl text-[9px] font-black uppercase tracking-widest text-cyan-300 transition-all cursor-pointer"
                title="Abrir janela flutuante redimensionável com abas (Situação, Necessidade, Esquema, Emoções, Comportamento e Consequências)"
              >
                <ListFilter size={11} /> Quadro Unificado (Abas)
              </button>

              <button 
                onClick={handleSimulate}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/5 hover:bg-primary/10 border border-primary/20 hover:border-primary/45 rounded-xl text-[9px] font-black uppercase tracking-widest text-primary transition-all cursor-pointer animate-pulse"
                title="Simula respostas ideais para testes rápidos"
              >
                <Zap size={11} /> Simular
              </button>

              <button 
                onClick={() => setIsImportModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/5 hover:bg-primary/10 border border-primary/20 hover:border-primary/45 rounded-xl text-[9px] font-black uppercase tracking-widest text-primary transition-all cursor-pointer animate-pulse-subtle"
                title="Importar de arquivos HTML/TXT ou texto"
              >
                <Upload size={11} /> Importar
              </button>

              <button 
                onClick={handleClear}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-sidebar hover:bg-bg-sidebar-hover border border-border-subtle hover:border-text-dim/30 rounded-xl text-[9px] font-black uppercase tracking-widest text-text-dim transition-all cursor-pointer"
              >
                <Eraser size={11} /> Limpar
              </button>
              
              <button 
                onClick={handleGenerateAiPlan}
                disabled={isAnalyzing}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/5 hover:bg-primary/10 border border-primary/20 hover:border-primary/45 rounded-xl text-[9px] font-black uppercase tracking-widest text-primary transition-all cursor-pointer"
              >
                {isAnalyzing ? (
                  <div className="w-3 h-3 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                ) : (
                  <Sparkles size={11} />
                )}
                Plano por IA
              </button>
              
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary/90 text-bg-deep rounded-xl text-[9px] font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none cursor-pointer shadow-md"
              >
                {isSaving ? (
                  <div className="w-3 h-3 border-2 border-bg-deep/30 border-t-bg-deep rounded-full animate-spin" />
                ) : (
                  <Save size={11} />
                )}
                {isSaving ? 'Salvando...' : 'Salvar Plano'}
              </button>
            </div>
          )}
          <div className="flex gap-1 bg-bg-sidebar p-1 rounded-xl border border-border-subtle/50">
            {[
              { id: 'test', label: 'Novo Plano' },
              { id: 'history', label: 'Histórico' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setCurrentResult(null);
                }}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer",
                  activeTab === tab.id && !currentResult
                    ? "bg-bg-card text-primary border border-border-subtle shadow-sm" 
                    : "text-text-dim hover:text-text-main"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>
      
      {/* MAIN CONTAINER */}
      <main className="flex-1 flex overflow-auto relative">
        {!selectedPatientId ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40 p-12 bg-bg-deep">
            <Layers size={48} className="text-primary mb-4 animate-pulse" />
            <h3 className="text-xs font-black uppercase tracking-widest text-text-main">Nenhum Paciente Selecionado</h3>
            <p className="text-[10px] font-black uppercase tracking-widest text-text-dim mt-2 max-w-sm leading-relaxed">
              Por favor, selecione um paciente no topo da janela para começar a estruturar o plano clínico integrado.
            </p>
          </div>
        ) : (
          <div className="w-full flex-1 flex flex-col overflow-auto">
            {/* Form Tab Panel */}
            <div className={cn("w-full flex-1 flex flex-col overflow-auto", (activeTab === 'test' && !currentResult) ? "block" : "hidden")}>
              <PciFieldContext.Provider value={{ onFillField: handleContextFill, onAskField: handleContextAsk, onOpenUnifiedTab: (tabId) => setUnifiedBoardTab(tabId), fillingLabel, askingLabel }}>
                <div className="flex flex-1 overflow-auto w-full relative">
                  {/* LEFT SCROLLABLE FORM COLUMN */}
                  <div className="flex-1 overflow-y-auto bg-bg-deep p-6 md:p-8 scroller-hide select-text">
                    <div className="max-w-4xl mx-auto space-y-8 pb-24">
                      {/* AUTOPREENCHIMENTO DETERMINÍSTICO VIA RIDS + IHS + YSQ + IHP */}
                      <div className="p-4 bg-gradient-to-br from-emerald-950/35 via-bg-card/95 to-cyan-950/25 border border-emerald-500/35 rounded-[2rem] space-y-3 shadow-lg">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                              <Sparkles size={13} />
                              Autopreenchimento Clínico • RIDs + Escalas (IHS, YSQ, IHP)
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                              <span className={cn(
                                'px-2 py-0.5 rounded-full border',
                                (prontuarioAutoFill?.sources.ridCount || 0) > 0
                                  ? 'bg-sky-500/15 border-sky-500/35 text-sky-300'
                                  : 'bg-bg-sidebar border-border-subtle text-text-dim'
                              )}>
                                RIDs: {prontuarioAutoFill?.sources.ridCount || 0}
                              </span>
                              <span className={cn(
                                'px-2 py-0.5 rounded-full border',
                                prontuarioAutoFill?.sources.hasIhs
                                  ? 'bg-blue-500/15 border-blue-500/35 text-blue-300'
                                  : 'bg-bg-sidebar border-border-subtle text-text-dim'
                              )}>
                                IHS {prontuarioAutoFill?.sources.hasIhs ? `✓ (${prontuarioAutoFill.sources.ihsDate || 'salvo'})` : '—'}
                              </span>
                              <span className={cn(
                                'px-2 py-0.5 rounded-full border',
                                prontuarioAutoFill?.sources.hasYsq
                                  ? 'bg-purple-500/15 border-purple-500/35 text-purple-300'
                                  : 'bg-bg-sidebar border-border-subtle text-text-dim'
                              )}>
                                YSQ {prontuarioAutoFill?.sources.hasYsq ? `✓ (${prontuarioAutoFill.sources.ysqDate || 'salvo'})` : '—'}
                              </span>
                              <span className={cn(
                                'px-2 py-0.5 rounded-full border',
                                prontuarioAutoFill?.sources.hasIhp
                                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                  : 'bg-bg-sidebar border-border-subtle text-text-dim'
                              )}>
                                IHP {prontuarioAutoFill?.sources.hasIhp ? `✓ (${prontuarioAutoFill.sources.ihpDate || 'salvo'})` : '—'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => loadProntuarioAutoFill(selectedPatientId)}
                              disabled={isLoadingAutoFill}
                              className="p-2 rounded-xl bg-bg-sidebar hover:bg-bg-sidebar-hover border border-border-subtle text-text-dim hover:text-text-main transition-colors"
                              title="Reescanear RIDs e escalas do prontuário"
                            >
                              <RefreshCw size={13} className={isLoadingAutoFill ? 'animate-spin' : ''} />
                            </button>
                            <button
                              type="button"
                              disabled={!prontuarioAutoFill || prontuarioAutoFill.items.length === 0}
                              onClick={() => setShowAutoFillPreview((v) => !v)}
                              className="px-3 py-1.5 rounded-xl bg-bg-sidebar hover:bg-bg-sidebar-hover border border-border-subtle text-[10px] font-black uppercase tracking-wider text-text-main transition-colors disabled:opacity-40"
                            >
                              {showAutoFillPreview ? 'Ocultar Prévia' : `Revisar (${prontuarioAutoFill?.items.length || 0})`}
                            </button>
                            <button
                              type="button"
                              disabled={!prontuarioAutoFill || prontuarioAutoFill.items.length === 0}
                              onClick={() => applyProntuarioAutoFill(false, prontuarioAutoFill?.items.map((i) => String(i.key)))}
                              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider transition-colors disabled:opacity-40 shadow-sm"
                              title="Preenche automaticamente todos os campos vazios do PCI com os dados reais dos RIDs, IHS, YSQ e IHP"
                            >
                              <CheckCircle2 size={13} />
                              Preencher Automático
                            </button>
                          </div>
                        </div>

                        {showAutoFillPreview && prontuarioAutoFill && prontuarioAutoFill.items.length > 0 && (
                          <div className="pt-3 border-t border-emerald-500/20 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <label className="flex items-center gap-2 cursor-pointer text-text-main font-semibold">
                                <input
                                  type="checkbox"
                                  checked={autoFillOverwrite}
                                  onChange={(e) => setAutoFillOverwrite(e.target.checked)}
                                  className="rounded accent-emerald-500"
                                />
                                Substituir campos que já possuem texto digitado
                              </label>
                              <button
                                type="button"
                                onClick={() => applyProntuarioAutoFill(autoFillOverwrite)}
                                className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[10px] uppercase tracking-wider"
                              >
                                Aplicar {selectedAutoFillKeys.length} Selecionado(s)
                              </button>
                            </div>

                            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                              {prontuarioAutoFill.items.map((item) => {
                                const keyStr = String(item.key);
                                const checked = selectedAutoFillKeys.includes(keyStr);
                                return (
                                  <label
                                    key={keyStr}
                                    className={cn(
                                      'flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors',
                                      checked
                                        ? 'bg-emerald-500/10 border-emerald-500/35'
                                        : 'bg-bg-sidebar/60 border-border-subtle opacity-60'
                                    )}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() =>
                                        setSelectedAutoFillKeys((prev) =>
                                          prev.includes(keyStr)
                                            ? prev.filter((k) => k !== keyStr)
                                            : [...prev, keyStr]
                                        )
                                      }
                                      className="mt-0.5 rounded accent-emerald-500"
                                    />
                                    <div className="flex-1 min-w-0 space-y-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-xs font-bold text-text-main">{item.label}</span>
                                        {item.sourceTags.map((tag) => (
                                          <span
                                            key={tag}
                                            className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-bg-card border border-border-subtle text-emerald-300"
                                          >
                                            {tag}
                                          </span>
                                        ))}
                                      </div>
                                      <p className="text-[11px] text-text-dim whitespace-pre-line line-clamp-3">
                                        {String(item.value)}
                                      </p>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* SELETOR DE REGISTRO DE ATENDIMENTO (DROP-DOWN COM CONTROLE DE ATIVAÇÃO) */}
                      <div className="p-4 bg-bg-card/90 border border-primary/25 rounded-[2rem] space-y-3 shadow-lg">
                        <div className="flex items-center justify-between">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={isAutoFillEnabled}
                              onChange={(e) => setIsAutoFillEnabled(e.target.checked)}
                              className="w-4 h-4 rounded border-border-subtle text-primary focus:ring-primary/20 accent-primary cursor-pointer"
                            />
                            <span className="text-[10px] font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                              <Sparkles size={13} className={isAutoFillEnabled ? "animate-pulse text-primary" : "text-text-dim"} /> 
                              Preenchimento Automático via Sessão de Atendimento
                            </span>
                          </label>
                          <span className="text-[9px] font-bold text-text-dim">
                            {sessionRecords.length} {sessionRecords.length === 1 ? 'sessão gravada' : 'sessões gravadas'}
                          </span>
                        </div>

                        {isAutoFillEnabled ? (
                          <div className="flex flex-col sm:flex-row gap-2.5 pt-1 border-t border-border-subtle/40">
                            <select
                              value={selectedSessionId}
                              onChange={(e) => setSelectedSessionId(e.target.value)}
                              disabled={sessionRecords.length === 0 || isExtractingSession}
                              className="flex-1 px-4 py-2.5 bg-bg-sidebar border border-border-subtle rounded-xl text-xs font-semibold text-text-main outline-none focus:border-primary cursor-pointer disabled:opacity-50 truncate"
                            >
                              {sessionRecords.length === 0 ? (
                                <option value="">Nenhum registro de atendimento encontrado para este paciente</option>
                              ) : (
                                sessionRecords.map((s) => {
                                  const f = s.fields || {};
                                  const label = `Sessão ${f.numeroSessao ? `#${f.numeroSessao}` : ''} • ${f.dataAtendimento || 'Sem data'} • Cód: ${f.codigoRegistro || s.id}`;
                                  return (
                                    <option key={s.id} value={s.id} className="bg-bg-card text-text-main">
                                      {label}
                                    </option>
                                  );
                                })
                              )}
                            </select>
                            <button
                              type="button"
                              onClick={handleExtractFromSelectedSession}
                              disabled={sessionRecords.length === 0 || isExtractingSession || !selectedSessionId}
                              className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-bg-deep font-black rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 text-xs uppercase tracking-wider cursor-pointer shrink-0 shadow-md shadow-primary/15"
                            >
                              {isExtractingSession ? (
                                <>
                                  <Loader2 size={13} className="animate-spin" /> Extraindo...
                                </>
                              ) : (
                                <>
                                  <Sparkles size={13} /> Preencher PCI via IA
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <p className="text-[9.5px] text-text-dim/80 italic pl-6">
                            Modo direto ativo. Marque a caixa acima se desejar vincular e extrair dados de uma sessão gravada anteriormente.
                          </p>
                        )}
                      </div>

                      {/* Abordagem & Fase Header selector */}
                      <div className="bg-bg-card p-6 rounded-[2rem] border border-border-subtle shadow-md grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-[9px] font-black uppercase tracking-widest text-text-dim flex items-center gap-1.5"><Compass size={11} className="text-primary" /> Abordagem Clínico-Teórica</label>
                          <input
                            type="text"
                            value={formState.approach}
                            onChange={(e) => setFormState(p => ({ ...p, approach: e.target.value }))}
                            placeholder="Ex: Terapia Cognitivo-Comportamental (TCC)"
                            className="w-full bg-bg-sidebar border border-border-subtle text-text-main text-xs font-bold rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[9px] font-black uppercase tracking-widest text-text-dim flex items-center gap-1.5"><Activity size={11} className="text-primary" /> Fase Atual da Terapia</label>
                          <select
                            value={formState.phase}
                            onChange={(e) => setFormState(p => ({ ...p, phase: e.target.value as PciPhase }))}
                            className="w-full bg-bg-sidebar border border-border-subtle text-text-main text-xs font-bold rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all cursor-pointer"
                          >
                            <option value="triagem">Triagem / Avaliação Inicial</option>
                            <option value="intervencao">Intervenção Ativa</option>
                            <option value="alta">Preparação para Alta / Prevenção de Recaída</option>
                            <option value="recaida">Acompanhamento Pós-Alta / Manutenção</option>
                          </select>
                        </div>
                      </div>

                      {/* Section 01: Identificação */}
                      <SectionNumber title="Identificação do Paciente" number="01">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 bg-bg-card p-6 sm:p-8 rounded-[2rem] border border-border-subtle shadow-md">
                          <div className="space-y-2">
                            <label className="text-[9px] font-bold text-text-dim uppercase tracking-widest">Paciente</label>
                            <input 
                              type="text"
                              value={formState.patient.name}
                              disabled
                              className="w-full bg-bg-sidebar/50 border border-border-subtle/50 text-text-dim text-xs font-semibold rounded-xl px-4 py-2.5 outline-none cursor-not-allowed"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[9px] font-bold text-text-dim uppercase tracking-widest">Idade</label>
                            <input 
                              type="text"
                              value={formState.idade}
                              onChange={(e) => setFormState(p => ({ ...p, idade: e.target.value }))}
                              placeholder="Ex: 30 anos"
                              className="w-full bg-bg-sidebar border border-border-subtle text-text-main text-xs font-semibold rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[9px] font-bold text-text-dim uppercase tracking-widest">Estado Civil</label>
                            <select
                              value={formState.estadoCivil}
                              onChange={(e) => setFormState(p => ({ ...p, estadoCivil: e.target.value }))}
                              className="w-full bg-bg-sidebar border border-border-subtle text-text-main text-xs font-semibold rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all cursor-pointer"
                            >
                              <option value="Solteiro(a)">Solteiro(a)</option>
                              <option value="Casado(a)">Casado(a)</option>
                              <option value="Divorciado(a)">Divorciado(a)</option>
                              <option value="Viúvo(a)">Viúvo(a)</option>
                              <option value="União Estável">União Estável</option>
                            </select>
                          </div>
                          <div className="sm:col-span-3 space-y-2">
                            <label className="text-[9px] font-bold text-text-dim uppercase tracking-widest">Escolaridade / Profissão</label>
                            <input 
                              type="text"
                              value={formState.escolaridade}
                              onChange={(e) => setFormState(p => ({ ...p, escolaridade: e.target.value }))}
                              placeholder="Ex: Superior Completo / Engenheiro"
                              className="w-full bg-bg-sidebar border border-border-subtle text-text-main text-xs font-semibold rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all"
                            />
                          </div>
                        </div>
                      </SectionNumber>

                      {/* Section 02: Queixa & Contexto */}
                      <SectionNumber title="Queixa & Contexto" number="02">
                        <div className="bg-bg-card p-6 sm:p-8 rounded-[2rem] border border-border-subtle shadow-md space-y-6">
                          <SuggestionTextArea 
                            label="Evento Precipitador & Queixas" 
                            value={formState.eventoQueixas} 
                            onChange={v => setFormState(p => ({ ...p, eventoQueixas: v }))} 
                            suggestions={TCC_CONCEPTS.QueixasComuns}
                            placeholder="Descreva a queixa inicial do paciente e eventos que dispararam a busca por ajuda..."
                            rows={3}
                          />
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border-subtle/50">
                            <SuggestionTextArea 
                              label="Família de Origem" 
                              value={formState.familiaOrigem} 
                              onChange={v => setFormState(p => ({ ...p, familiaOrigem: v }))} 
                              suggestions={TCC_CONCEPTS.EstilosParentais}
                              placeholder="Estilos parentais, rede de apoio, conflitos familiares..."
                            />
                            <SuggestionTextArea 
                              label="Rotina Diária" 
                              value={formState.rotina} 
                              onChange={v => setFormState(p => ({ ...p, rotina: v }))} 
                              suggestions={TCC_CONCEPTS.RotinasComuns}
                              placeholder="Padrão de sono, exercícios, trabalho, lazer, vícios..."
                            />
                          </div>
                        </div>
                      </SectionNumber>

                      {/* Section 03: Análise Funcional (RID) */}
                      <SectionNumber title="Análise Funcional (RID)" number="03">
                        <div className="bg-bg-card p-6 sm:p-8 rounded-[2rem] border border-border-subtle shadow-md space-y-6">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <SuggestionTextArea 
                              label="Situação (Contexto)" 
                              value={formState.ridSituacao} 
                              onChange={v => setFormState(p => ({ ...p, ridSituacao: v }))} 
                              suggestions={TCC_CONCEPTS.RID_Contextos}
                              unifiedTabId="situacao"
                              rows={2} 
                              placeholder="Onde? Quando? Com quem?" 
                            />
                            <SuggestionTextArea 
                              label="Estressores (Reais / Distorcidos / Interoceptivos)" 
                              value={formState.ridEstressores || ''} 
                              onChange={v => setFormState(p => ({ ...p, ridEstressores: v }))} 
                              suggestions={STRESSOR_SUGGESTIONS}
                              unifiedTabId="estressores"
                              rows={2} 
                              placeholder="Estressores externos reais, interpretações distorcidas ou gatilhos internos..." 
                            />
                            <SuggestionTextArea 
                              label="Pensamento Automático" 
                              value={formState.ridPensamento} 
                              onChange={v => setFormState(p => ({ ...p, ridPensamento: v }))} 
                              suggestions={TCC_CONCEPTS.RID_Pensamentos}
                              unifiedTabId="pensamento"
                              rows={2} 
                              placeholder="O que passou pela cabeça na hora?" 
                            />
                            <div className="space-y-4">
                              <SuggestionTextArea 
                                label="Emoção (Sentimentos e fisiologia)" 
                                value={formState.ridEmocao} 
                                onChange={v => setFormState(p => ({ ...p, ridEmocao: v }))} 
                                suggestions={TCC_CONCEPTS.RID_Emocoes}
                                unifiedTabId="emocao"
                                rows={2} 
                                placeholder="Medo, ansiedade, aperto no peito..." 
                              />
                              <Slider 
                                 label="Intensidade da Emoção" 
                                 value={formState.ridEmocaoIntensidade} 
                                 onChange={v => setFormState(p => ({ ...p, ridEmocaoIntensidade: v }))} 
                                 compact
                              />
                            </div>
                            <SuggestionTextArea 
                              label="Comportamento (Reação motora)" 
                              value={formState.ridComportamento} 
                              onChange={v => setFormState(p => ({ ...p, ridComportamento: v }))} 
                              suggestions={TCC_CONCEPTS.RID_Comportamentos}
                              unifiedTabId="comportamento"
                              rows={2} 
                              placeholder="O que o paciente fez?" 
                            />
                            <div className="col-span-1 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border-subtle/50">
                              <SuggestionTextArea 
                                label="Consequências Imediatas (Curto Prazo)" 
                                value={formState.ridConsequencias} 
                                onChange={v => setFormState(p => ({ ...p, ridConsequencias: v }))} 
                                suggestions={TCC_CONCEPTS.RID_ConsequenciasCP}
                                unifiedTabId="consequenciasCurtoPrazo"
                                rows={2} 
                                placeholder="Alívio rápido? Fuga? Esquiva?" 
                              />
                              <SuggestionTextArea 
                                label="Consequências a Longo Prazo" 
                                value={formState.ridConsequenciasLP} 
                                onChange={v => setFormState(p => ({ ...p, ridConsequenciasLP: v }))} 
                                suggestions={TCC_CONCEPTS.RID_ConsequenciasLP}
                                unifiedTabId="consequenciasLongoPrazo"
                                rows={2} 
                                placeholder="Prejuízos no trabalho, manutenção do medo, isolamento..." 
                              />
                            </div>
                          </div>
                        </div>
                      </SectionNumber>

                      {/* Section 04: Satisfação (IMF) */}
                      <SectionNumber title="Inventário de Satisfação (IMF)" number="04">
                        <div className="bg-bg-card p-6 sm:p-8 rounded-[2rem] border border-border-subtle shadow-md space-y-6">
                          <div className="flex items-center gap-1.5 text-xs text-text-dim font-bold uppercase tracking-wider mb-2"><Heart size={14} className="text-primary" /> Nível de Satisfação por Áreas de Vida</div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-bg-sidebar/45 p-6 rounded-2xl border border-border-subtle">
                            <Slider label="Pessoal (Autocuidado/Identidade)" value={formState.satisfacaoPessoal} onChange={v => setFormState(p => ({...p, satisfacaoPessoal: v}))} />
                            <Slider label="Interpessoal (Família/Relacionamentos)" value={formState.satisfacaoInterpessoal} onChange={v => setFormState(p => ({...p, satisfacaoInterpessoal: v}))} />
                            <Slider label="Ocupacional (Trabalho/Estudos)" value={formState.satisfacaoOcupacional} onChange={v => setFormState(p => ({...p, satisfacaoOcupacional: v}))} />
                            <Slider label="Material (Finanças/Bens)" value={formState.satisfacaoMaterial} onChange={v => setFormState(p => ({...p, satisfacaoMaterial: v}))} />
                            <Slider label="Recreativo (Hobbies/Lazer)" value={formState.satisfacaoRecreativa} onChange={v => setFormState(p => ({...p, satisfacaoRecreativa: v}))} />
                            <Slider label="Existencial (Sentido de Vida/Valores)" value={formState.satisfacaoExistencial} onChange={v => setFormState(p => ({...p, satisfacaoExistencial: v}))} />
                          </div>
                        </div>
                      </SectionNumber>

                      {/* Section 05: Análise Psicológica Profunda */}
                      <SectionNumber title="Análise Psicológica Profunda (TCC)" number="05">
                        <div className="bg-bg-card p-6 sm:p-8 rounded-[2rem] border border-border-subtle shadow-md space-y-6">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="col-span-1 md:col-span-2">
                            <SuggestionTextArea 
                              label="Necessidades Identificadas (Não Satisfeitas)" 
                              value={formState.necessidadesIdentificadas} 
                              onChange={v => setFormState(p => ({ ...p, necessidadesIdentificadas: v }))} 
                              suggestions={[]}
                              unifiedTabId="necessidade"
                              isGrouped={true}
                              groups={[
                                { category: "Necessidades Infantis", label: "Infantis", color: "text-blue-400 bg-blue-500/10 border-blue-500/20", items: TCC_CONCEPTS.NecessidadesInfantis },
                                { category: "Necessidades Conjugais", label: "Conjugais", color: "text-pink-400 bg-pink-500/10 border-pink-500/20", items: TCC_CONCEPTS.NecessidadesConjugais },
                                { category: "Necessidades Parentais", label: "Parentais", color: "text-purple-400 bg-purple-500/10 border-purple-500/20", items: TCC_CONCEPTS.NecessidadesParentais },
                                { category: "Necessidades Adultas", label: "Adultas", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20", items: TCC_CONCEPTS.NecessidadesAdultas },
                                { category: "Manual THP (28 Necessidades)", label: "Manual THP", color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20", items: MANUAL_EMOTIONAL_NEEDS.map(n => ({ name: n.name, desc: n.definition })) },
                                { category: "Dimensões da Vida", label: "Dimensões da Vida (6D)", color: "text-amber-400 bg-amber-500/10 border-amber-500/20", items: TCC_CONCEPTS.DimensoesVida },
                                { category: "P's da Felicidade", label: "5P's da Felicidade", color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20", items: TCC_CONCEPTS.PsFelicidade }
                              ]}
                              placeholder="Selecione as necessidades infantis, parentais, conjugais ou adultas insatisfeitas..."
                            />
                          </div>
                            <SuggestionTextArea 
                              label="Esquemas Cognitivos Disfuncionais" 
                              value={formState.esquemasCognitivos} 
                              onChange={v => setFormState(p => ({ ...p, esquemasCognitivos: v }))} 
                              suggestions={TCC_CONCEPTS.Esquemas}
                              unifiedTabId="esquema"
                              onSelect={handleSelectSchema}
                              placeholder="Selecione esquemas do jovem terapeuta..."
                            />
                            <SuggestionTextArea 
                              label="Crenças Centrais (Core Beliefs)" 
                              value={formState.crencasCentrais} 
                              onChange={v => setFormState(p => ({ ...p, crencasCentrais: v }))} 
                              suggestions={TCC_CONCEPTS.CrencasCentrais}
                              onSelect={handleSelectCentralBelief}
                              placeholder="Incapacidade, desamor ou desvalor..."
                            />
                            <SuggestionTextArea 
                              label="Crenças Periféricas (Regras/Pressupostos)" 
                              value={formState.crencasPerifericas} 
                              onChange={v => setFormState(p => ({ ...p, crencasPerifericas: v }))} 
                              suggestions={TCC_CONCEPTS.CrencasPerifericas}
                              placeholder="Regras auto-impostas do paciente..."
                            />
                            <SuggestionTextArea 
                              label="Excessos Comportamentais" 
                              value={formState.excessosComp} 
                              onChange={v => setFormState(p => ({ ...p, excessosComp: v }))} 
                              suggestions={TCC_CONCEPTS.Excessos_Comportamentais}
                              placeholder="Comportamentos nocivos frequentes..."
                            />
                            <SuggestionTextArea 
                              label="Déficits em Habilidades" 
                              value={formState.deficitsHab} 
                              onChange={v => setFormState(p => ({ ...p, deficitsHab: v }))} 
                              suggestions={TCC_CONCEPTS.HabilidadesPsicologicas}
                              placeholder="Assertividade, autorregulação..."
                            />
                            <SuggestionTextArea 
                              label="Histórico Formativo" 
                              value={formState.historicoFormativo} 
                              onChange={v => setFormState(p => ({ ...p, historicoFormativo: v }))} 
                              suggestions={TCC_CONCEPTS.Historico_Formativo}
                              placeholder="Traumas, abusos, superproteção..."
                            />
                          </div>
                        </div>
                      </SectionNumber>

                      {/* Section 06: Diagnóstico & Projeto */}
                      <SectionNumber title="Diagnóstico & Projeto Clínico" number="06">
                        <div className="bg-bg-card p-6 sm:p-8 rounded-[2rem] border border-border-subtle shadow-md space-y-6">
                          <div className="space-y-6">
                            <SuggestionTextArea 
                              label="Diagnóstico Topográfico (DSM/CID)" 
                              value={formState.diagTopo} 
                              onChange={v => setFormState(p => ({ ...p, diagTopo: v }))} 
                              suggestions={TCC_CONCEPTS.TranstornosTopograficos}
                              onSelect={handleSelectDisorder}
                              placeholder="Ex: Transtorno Depressivo Maior, Fobia Social..."
                            />
                            <SuggestionTextArea 
                              label="Diagnóstico Funcional (Análise Contextual)" 
                              value={formState.diagFunc} 
                              onChange={v => setFormState(p => ({ ...p, diagFunc: v }))} 
                              suggestions={TCC_CONCEPTS.Diagnostico_Funcional}
                              placeholder="Mecanismos de manutenção do sofrimento..."
                            />
                            <SuggestionTextArea 
                              label="Instrumentos de Avaliação / Psicometria" 
                              value={formState.instrumentos} 
                              onChange={v => setFormState(p => ({ ...p, instrumentos: v }))} 
                              suggestions={TCC_CONCEPTS.InstrumentosComuns}
                              placeholder="Selecione ou digite inventários, questionários aplicados..."
                            />
                            <SuggestionTextArea 
                              label="Estratégia de Relacionamento Terapêutico" 
                              value={formState.relacionamentoTerap} 
                              onChange={v => setFormState(p => ({ ...p, relacionamentoTerap: v }))} 
                              suggestions={TCC_CONCEPTS.RelacionamentoTerapComuns}
                              placeholder="Estratégia de vínculo baseada no caso (ex: reparentalização limitada)..."
                            />
                            <SuggestionTextArea 
                              label="Projeto Terapêutico & Intervenções" 
                              value={formState.projetoTerap} 
                              onChange={v => setFormState(p => ({ ...p, projetoTerap: v }))} 
                              suggestions={[...TCC_CONCEPTS.Projeto_Terapeutico, ...TCC_CONCEPTS.NovasFuncoes]}
                              onSelect={(s) => {
                                 if (s.desc) {
                                    setFormState(p => {
                                       const current = (p.projetoTerap || '').split('; ').filter(Boolean);
                                       if (!current.includes(s.name)) {
                                          return { ...p, projetoTerap: [...current, s.name].join('; ') };
                                       }
                                       return p;
                                    });
                                 }
                              }}
                              rows={4} 
                              placeholder="Técnicas planejadas para as sessões..." 
                            />
                          </div>
                        </div>
                      </SectionNumber>

                      {/* Section 07: Evolução Clínica */}
                      <SectionNumber title="Evolução Clínica" number="07">
                        <div className="bg-bg-card p-6 sm:p-8 rounded-[2rem] border border-border-subtle shadow-md">
                          <SuggestionTextArea 
                            label="Histórico de Evolução & Resumos" 
                            value={formState.evolucao} 
                            onChange={v => setFormState(p => ({ ...p, evolucao: v }))} 
                            suggestions={TCC_CONCEPTS.EvolucoesComuns}
                            rows={4}
                            placeholder="Resuma os avanços das sessões anteriores..."
                          />
                        </div>
                      </SectionNumber>

                      {/* AI Report Card Render */}
                      {formState.aiAnalysis && (
                        <div className="bg-bg-card p-6 rounded-[2rem] border border-emerald-500/20 shadow-md space-y-4">
                          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-emerald-400 flex items-center gap-2">
                              <Sparkles size={12} /> Insights Clínicos Elaborados pela IA
                            </h4>
                            <button
                              onClick={() => setFormState(p => ({ ...p, aiAnalysis: '' }))}
                              className="text-[9px] font-black text-text-dim hover:text-rose-400 uppercase tracking-widest cursor-pointer"
                            >
                              Descartar
                            </button>
                          </div>
                          <div 
                            className="text-xs text-text-main/90 font-serif leading-relaxed text-justify whitespace-pre-wrap select-text p-2 bg-bg-sidebar/20 rounded-xl"
                            dangerouslySetInnerHTML={{ __html: formState.aiAnalysis }}
                          />
                        </div>
                      )}

                    </div>
                  </div>

                  {/* RIGHT PANEL SUMMARY PREVIEW */}
                  <aside className="w-80 border-l border-border-subtle bg-bg-sidebar/30 p-6 flex flex-col gap-6 overflow-y-auto scroller-hide shrink-0 hidden lg:flex">
                    <div>
                      <h3 className="text-[9px] font-black text-text-dim uppercase tracking-[0.2em] mb-4">Informações</h3>
                      <div className="bg-bg-card border border-border-subtle p-4 rounded-2xl space-y-3">
                        <div className="flex flex-col">
                          <span className="text-[9px] font-bold text-text-dim/60 uppercase">Paciente</span>
                          <span className="font-bold text-xs truncate">{formState.patient.name || 'N/D'}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[9px] font-bold text-text-dim/60 uppercase">Idade</span>
                          <span className="font-bold text-xs">{formState.idade ? `${formState.idade} anos` : 'N/D'}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[9px] font-bold text-text-dim/60 uppercase">CRP do Psicólogo</span>
                          <span className="font-bold text-xs">{formState.patient.crp || 'N/D'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-border-subtle pt-6">
                      <h3 className="text-[9px] font-black text-text-dim uppercase tracking-[0.2em] mb-4">Status da Ficha</h3>
                      <div className="bg-bg-card border border-border-subtle p-4 rounded-2xl space-y-3 text-xs">
                        <div className="flex justify-between font-bold">
                          <span className="text-text-dim text-[10px]">Esquemas</span>
                          <span className="text-primary">{formState.esquemasCognitivos ? formState.esquemasCognitivos.split(';').length : 0}</span>
                        </div>
                        <div className="flex justify-between font-bold">
                          <span className="text-text-dim text-[10px]">Crenças</span>
                          <span className="text-primary">{formState.crencasCentrais ? formState.crencasCentrais.split(';').length : 0}</span>
                        </div>
                        <div className="flex justify-between font-bold">
                          <span className="text-text-dim text-[10px]">RID Emoção</span>
                          <span className="text-primary">{formState.ridEmocao ? 'OK' : 'Pendente'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-border-subtle pt-6">
                      <div className="bg-bg-card border border-border-subtle p-4 rounded-2xl text-[10px] leading-relaxed text-text-dim/70">
                        <HelpCircle size={14} className="text-primary mb-1" />
                        Selecione as opções de <strong>Sugestão</strong> para expandir os termos técnicos de Terapia Cognitivo-Comportamental. O preenchimento é cumulativo.
                      </div>
                    </div>
                  </aside>

                </div>
              </PciFieldContext.Provider>
              </div>

              {/* History Tab Panel */}
              <div className={cn("flex-grow overflow-y-auto p-6 bg-bg-deep scroller-hide select-text", (activeTab === 'history' && !currentResult) ? "block" : "hidden")}>
                <HistoryView 
                  key="history"
                  records={records} 
                  onView={setCurrentResult} 
                  onDelete={handleDeleteRecord}
                />
              </div>

              {/* Result View Container */}
              {currentResult && (
                <div className="flex-grow overflow-y-auto p-6 bg-bg-deep w-full scroller-hide select-text">
                  <ResultView 
                    key="result"
                    record={currentResult} 
                    onBack={() => setCurrentResult(null)} 
                    onExport={() => handleExport(currentResult)}
                  />
                </div>
              )}
            </div>
          )}
      </main>

      {/* MODAL DE PERGUNTAS SOCRÁTICAS (TCC 4ª GERAÇÃO) PARA O PCI */}
      <ClinicalQuestionsModal
        isOpen={questionsModal.isOpen}
        onClose={() => setQuestionsModal(prev => ({ ...prev, isOpen: false }))}
        fieldLabel={questionsModal.fieldLabel}
        toolName="Plano Clínico Integrado (PCI)"
        questions={questionsModal.questions}
        onInsertQuestion={(qText) => {
          navigator.clipboard.writeText(qText);
          toast.success("Pergunta copiada para a área de transferência!");
        }}
      />

      {/* IMPORT MODAL */}
      {isImportModalOpen && (
        <div className="absolute inset-0 bg-bg-deep/80 backdrop-blur-md z-[100] flex items-center justify-center p-6 select-text">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-xl bg-bg-card border border-border-subtle rounded-[2rem] shadow-2xl flex flex-col max-h-[85vh] overflow-hidden"
          >
            <div className="p-6 border-b border-border-subtle flex justify-between items-center bg-bg-card/50">
              <h3 className="font-bold text-text-main flex items-center gap-2 text-sm uppercase tracking-wider">
                <Sparkles className="text-primary w-4 h-4 animate-pulse" /> Importador Inteligente PCI
              </h3>
              <button 
                onClick={() => setIsImportModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/5 text-text-dim hover:text-text-main transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6 scroller-hide flex-1">
              <p className="text-[10px] text-text-dim font-bold uppercase tracking-wide leading-relaxed">
                Importe até 4 arquivos HTML de prontuário antigo ou cole o relato do caso. A inteligência artificial irá ler o texto e preencher automaticamente todos os campos do Plano Clínico Integrado.
              </p>

              {/* HTML/TXT File Upload Dropzone */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-text-dim uppercase tracking-wider block">1. Enviar Arquivos Clínicos (Máx 4, formato .html, .txt)</label>
                <label className="flex flex-col items-center justify-center p-6 border border-border-subtle border-dashed rounded-[2rem] bg-bg-deep hover:bg-bg-sidebar/45 hover:border-primary/30 cursor-pointer transition-all group text-center">
                  <Upload className="text-text-dim/40 group-hover:text-primary mb-3 transition-colors" size={24} />
                  <span className="text-[9px] font-black text-text-dim uppercase tracking-widest">Selecionar arquivos HTML/TXT</span>
                  <input 
                    type="file" 
                    multiple 
                    className="hidden" 
                    onChange={handleFileChange} 
                    accept=".html,.htm,.txt" 
                  />
                </label>
                {importFiles.length > 0 && (
                  <div className="bg-bg-deep border border-border-subtle rounded-xl p-3 space-y-1">
                    <span className="text-[9px] font-black text-text-dim uppercase tracking-wider block">Arquivos Selecionados:</span>
                    {importFiles.map((file, idx) => (
                      <div key={idx} className="text-[10px] text-text-main font-semibold truncate">
                        • {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pasted Text Editor area */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-text-dim uppercase tracking-wider block">2. Ou digite/cole o relato da evolução/sessões do paciente</label>
                <textarea
                  rows={6}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Cole aqui a evolução, anotações de sessões anteriores ou histórico clínico..."
                  className="w-full bg-bg-deep border border-border-subtle text-text-main text-xs font-semibold rounded-2xl p-4 focus:border-primary outline-none transition-all shadow-sm resize-none leading-relaxed"
                />
              </div>
            </div>

            <div className="p-4 bg-bg-card border-t border-border-subtle flex gap-3 justify-end">
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="px-5 py-2 border border-border-subtle text-text-dim hover:text-text-main font-black rounded-xl hover:bg-white/5 transition-all text-xs uppercase tracking-widest cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleProcessImport}
                disabled={isImporting}
                className="px-5 py-2 bg-primary hover:bg-primary/90 text-bg-deep font-black rounded-xl transition-all disabled:opacity-50 flex items-center gap-2 text-xs uppercase tracking-widest cursor-pointer"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Processando...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" /> Extrair e Preencher
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* JANELA FLUTUANTE REDIMENSIONÁVEL UNIFICADA EM ABAS (PCI) */}
      <ClinicalBoardWindow
        isOpen={unifiedBoardTab !== null}
        onClose={() => setUnifiedBoardTab(null)}
        title="Quadro Infográfico Unificado — Plano Clínico Integrado (PCI)"
        activeTabId={unifiedBoardTab || 'situacao'}
        onTabChange={(id) => setUnifiedBoardTab(id)}
        tabs={(() => {
          const toggleSemicolonField = (fieldKey: keyof typeof formState, name: string, rawItem?: any, extraOnSelect?: (s: any) => void) => {
            setFormState(prev => {
              const current = String(prev[fieldKey] || '').split(';').map(v => v.trim()).filter(Boolean);
              const exists = current.some(v => v.toLowerCase() === name.toLowerCase());
              const next = exists ? current.filter(v => v.toLowerCase() !== name.toLowerCase()) : [...current, name];
              return { ...prev, [fieldKey]: next.join('; ') };
            });
            if (extraOnSelect && rawItem) extraOnSelect(rawItem);
          };
          const splitSemicolon = (val?: string) => (val || '').split(';').map(v => v.trim()).filter(Boolean);

          return [
            {
              id: 'situacao',
              label: '1. Situação (Contexto)',
              shortLabel: '1. Situação',
              subtitle: 'Contextos e gatilhos comuns para a análise funcional (RID no PCI).',
              accent: 'primary',
              items: TCC_CONCEPTS.RID_Contextos,
              selectedValues: splitSemicolon(formState.ridSituacao),
              onToggle: (name) => toggleSemicolonField('ridSituacao', name)
            },
            {
              id: 'estressores',
              label: 'Estressores (Reais, Distorcidos & Interoceptivos)',
              shortLabel: 'Estressores',
              subtitle: 'Baseado no Manual Diagnóstico Contextual-Funcional (p. 13, 63, 182–188) e F12 do Manual THP.',
              accent: 'rose',
              selectedValues: splitSemicolon(formState.ridEstressores),
              onToggle: (name) => toggleSemicolonField('ridEstressores', name),
              groups: STRESSOR_GROUPS
            },
            {
              id: 'necessidade',
              label: '2. Necessidades Emocionais',
              shortLabel: '2. Necessidade',
              subtitle: 'Necessidades insatisfeitas por fase de vida, Manual THP, 6D e 5P.',
              accent: 'primary',
              selectedValues: splitSemicolon(formState.necessidadesIdentificadas),
              onToggle: (name) => toggleSemicolonField('necessidadesIdentificadas', name),
              groups: [
                { label: "Infantis", colorClass: "text-blue-400 bg-blue-500/10 border-blue-500/20", items: TCC_CONCEPTS.NecessidadesInfantis },
                { label: "Conjugais", colorClass: "text-pink-400 bg-pink-500/10 border-pink-500/20", items: TCC_CONCEPTS.NecessidadesConjugais },
                { label: "Parentais", colorClass: "text-purple-400 bg-purple-500/10 border-purple-500/20", items: TCC_CONCEPTS.NecessidadesParentais },
                { label: "Adultas", colorClass: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20", items: TCC_CONCEPTS.NecessidadesAdultas },
                { label: "Manual THP (28 Necessidades)", colorClass: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20", items: MANUAL_EMOTIONAL_NEEDS.map(n => ({ name: n.name, desc: n.definition })) },
                { label: "Dimensões da Vida (6D)", colorClass: "text-amber-400 bg-amber-500/10 border-amber-500/20", items: TCC_CONCEPTS.DimensoesVida },
                { label: "5P's da Felicidade", colorClass: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20", items: TCC_CONCEPTS.PsFelicidade }
              ]
            },
            {
              id: 'esquema',
              label: '3. Esquemas Cognitivos Disfuncionais',
              shortLabel: '3. Esquema',
              subtitle: 'Selecione os esquemas ativados; crenças associadas podem ser populadas automaticamente.',
              accent: 'amber',
              items: TCC_CONCEPTS.Esquemas,
              selectedValues: splitSemicolon(formState.esquemasCognitivos),
              onToggle: (name, raw) => toggleSemicolonField('esquemasCognitivos', name, raw, handleSelectSchema)
            },
            {
              id: 'pensamento',
              label: '4. Pensamento Automático',
              shortLabel: '4. Pensamento',
              subtitle: 'Pensamentos automáticos típicos e padrões cognitivos.',
              accent: 'rose',
              items: TCC_CONCEPTS.RID_Pensamentos,
              selectedValues: splitSemicolon(formState.ridPensamento),
              onToggle: (name) => toggleSemicolonField('ridPensamento', name)
            },
            {
              id: 'emocao',
              label: '5. Emoções (Sentimentos & Fisiologia)',
              shortLabel: '5. Emoções',
              subtitle: 'Selecione os estados emocionais e reações fisiológicas predominantes.',
              accent: 'cyan',
              items: TCC_CONCEPTS.RID_Emocoes,
              selectedValues: splitSemicolon(formState.ridEmocao),
              onToggle: (name) => toggleSemicolonField('ridEmocao', name)
            },
            {
              id: 'comportamento',
              label: '6. Comportamento (Reação Motora)',
              shortLabel: '6. Comportamento',
              subtitle: 'Respostas comportamentais observáveis emitidas diante da situação.',
              accent: 'emerald',
              items: TCC_CONCEPTS.RID_Comportamentos,
              selectedValues: splitSemicolon(formState.ridComportamento),
              onToggle: (name) => toggleSemicolonField('ridComportamento', name)
            },
            {
              id: 'consequenciasCurtoPrazo',
              label: '7. Consequências Imediatas (Curto Prazo)',
              shortLabel: '7. Curto Prazo',
              subtitle: 'Ganhos imediatos, alívio por esquiva (R-) ou reforço momentâneo.',
              accent: 'amber',
              items: TCC_CONCEPTS.RID_ConsequenciasCP,
              selectedValues: splitSemicolon(formState.ridConsequencias),
              onToggle: (name) => toggleSemicolonField('ridConsequencias', name)
            },
            {
              id: 'consequenciasLongoPrazo',
              label: '8. Consequências a Longo Prazo',
              shortLabel: '8. Longo Prazo',
              subtitle: 'Custos cumulativos, prejuízos funcionais e manutenção do quadro.',
              accent: 'rose',
              items: TCC_CONCEPTS.RID_ConsequenciasLP,
              selectedValues: splitSemicolon(formState.ridConsequenciasLP),
              onToggle: (name) => toggleSemicolonField('ridConsequenciasLP', name)
            }
          ] as ClinicalBoardTab[];
        })()}
      />

      <Toaster 
        position="bottom-right"
        toastOptions={{
          className: 'rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-2xl border border-border-subtle bg-bg-card text-text-main',
        }}
      />
    </div>
  );
}

// --- SUB-COMPONENTS ---

function SectionNumber({ title, number, children }: { title: string, number: string, children: React.ReactNode }) {
  return (
    <section className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-bg-sidebar border border-border-subtle text-primary text-[11px] font-black tracking-tighter">
          {number}
        </span>
        <h3 className="text-xs font-black uppercase tracking-widest text-text-main">
           {title}
        </h3>
      </div>
      {children}
    </section>
  );
}

function SuggestionTextArea({ 
  label, 
  value, 
  onChange, 
  onSelect, 
  suggestions, 
  placeholder, 
  rows = 3, 
  className,
  isGrouped,
  groups,
  unifiedTabId
}: { 
  label: string, 
  value?: string, 
  onChange: (v: string) => void, 
  onSelect?: (s: any) => void, 
  suggestions: any[], 
  placeholder?: string, 
  rows?: number, 
  className?: string,
  isGrouped?: boolean,
  groups?: Array<{ category: string, label: string, color: string, items: any[] }>,
  unifiedTabId?: string
}) {
  const [showBoard, setShowBoard] = useState(false);
  const pciActions = React.useContext(PciFieldContext);

  const isFilling = pciActions?.fillingLabel === label;
  const isAsking = pciActions?.askingLabel === label;

  const fieldSuggestions = isGrouped && groups 
    ? groups.flatMap(g => g.items) 
    : (suggestions || []);

  const currentValues = (value || '')
    .split(';')
    .map(v => v.trim())
    .filter(Boolean);

  const handleToggleItem = (name: string, rawItem?: any) => {
    const existsIdx = currentValues.findIndex(v => v.toLowerCase() === name.toLowerCase());
    if (existsIdx >= 0) {
      const updated = currentValues.filter((_, i) => i !== existsIdx);
      onChange(updated.join('; '));
      return;
    }
    const updated = [...currentValues, name];
    onChange(updated.join('; '));
    if (onSelect && rawItem) onSelect(rawItem);
  };

  const boardGroups = isGrouped && groups
    ? groups.map(g => ({
        label: g.label,
        colorClass: g.color,
        items: g.items
      }))
    : undefined;

  const accentColor = /esquema/i.test(label)
    ? 'amber'
    : /déficit|deficit|habilidade/i.test(label)
      ? 'emerald'
      : /excesso/i.test(label)
        ? 'rose'
        : 'primary';

  return (
    <div className={cn("space-y-2 relative", className)}>
      <div className="flex justify-between items-center px-1 mb-1 flex-wrap gap-1.5">
        <label className="text-[10px] font-black uppercase tracking-widest text-text-dim truncate">{label}</label>
        <div className="inline-flex items-center bg-bg-card/90 border border-border-subtle rounded-xl p-0.5 shadow-sm shrink-0">
          {pciActions && (
            <>
              <button
                type="button"
                onClick={() => pciActions.onAskField(label, fieldSuggestions)}
                disabled={isAsking}
                className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-text-main hover:bg-white/5 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                title="Sugerir perguntas socráticas para investigar este campo em sessão"
              >
                {isAsking ? <Loader2 size={10} className="animate-spin text-primary" /> : <HelpCircle size={11} className="text-primary/70" />}
                <span>Perguntar</span>
              </button>
              <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
              <button
                type="button"
                onClick={() => pciActions.onFillField(label, value, onChange, fieldSuggestions)}
                disabled={isFilling}
                className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-primary hover:text-primary-hover hover:bg-primary/10 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                title="Preencher campo com sugestões do catálogo via IA"
              >
                {isFilling ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={11} />}
                <span>Preencher</span>
              </button>
              <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
            </>
          )}
          <button 
            type="button"
            onClick={() => {
              if (unifiedTabId && pciActions?.onOpenUnifiedTab) {
                pciActions.onOpenUnifiedTab(unifiedTabId);
              } else {
                setShowBoard(true);
              }
            }}
            className={cn(
              "px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer",
              showBoard
                ? "bg-primary text-bg-deep font-black shadow-sm"
                : "text-text-dim hover:text-text-main hover:bg-white/5"
            )}
            title={unifiedTabId ? "Abrir janela flutuante redimensionável com todas as abas (Situação, Necessidade, Esquema, Emoções, Comportamento e Consequências)" : "Abrir quadro infográfico flutuante com todas as opções"}
          >
            <ListFilter size={11} className={showBoard ? "text-bg-deep" : "text-text-dim/60"} />
            <span>{unifiedTabId ? 'Quadro (Abas)' : 'Quadro Infográfico'}</span>
          </button>
        </div>
      </div>
      
      <textarea 
        rows={rows}
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-bg-sidebar border border-border-subtle text-text-main text-xs font-semibold rounded-2xl p-3.5 focus:border-primary outline-none transition-all shadow-sm resize-none leading-relaxed"
      />

      {fieldSuggestions.length > 0 && (
        <UnifiedSelectionBoard
          title={`Quadro Infográfico — ${label}`}
          groups={boardGroups}
          items={!boardGroups ? suggestions : undefined}
          selectedValues={currentValues}
          onToggle={handleToggleItem}
          accent={accentColor}
          isOpen={showBoard}
          onClose={() => setShowBoard(false)}
        />
      )}
    </div>
  );
}

function Slider({ label, value, onChange, compact }: { label: string, value: number, onChange: (v: number) => void, compact?: boolean }) {
  return (
    <div className={cn("space-y-3", compact ? "space-y-1.5" : "space-y-3")}>
      <div className="flex justify-between items-center px-1">
        <label className="text-[9px] font-black text-text-dim uppercase tracking-widest">{label}</label>
        <span className="text-[10px] font-black text-primary bg-primary/15 border border-primary/25 px-2 py-0.5 rounded-lg">{value}%</span>
      </div>
      <input 
        type="range"
        min="0"
        max="100"
        value={value}
        onChange={e => onChange(parseInt(e.target.value))}
        className="w-full h-1 bg-border-subtle rounded-lg appearance-none cursor-pointer accent-primary"
      />
      {compact && value > 0 && (
         <div className="flex justify-between px-1 text-[8px] font-black uppercase text-text-dim/40 tracking-wider">
            <span>Leve</span>
            <span>Moderada</span>
            <span>Intensa</span>
         </div>
      )}
    </div>
  );
}
