import React, { useState, useEffect, useMemo } from 'react';
import {
  Brain,
  Users,
  ClipboardList,
  Sparkles,
  BookOpen,
  ExternalLink,
  Layers,
  TrendingUp,
  FileSpreadsheet,
  Search,
  ChevronRight,
  GripVertical,
  Activity,
  Pin,
  Zap,
  Heart,
  Award,
  Compass,
  ShieldAlert,
  ShieldCheck,
  Eye,
  Smile,
  CheckCircle2,
  GitBranch,
  Scale,
  Star,
  LayoutGrid,
  Stethoscope,
  X
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { db } from '../../lib/db';
import { tdahEcosystemDbWrapper } from '../TdahEcosystem/lib/ecosystemDbWrapper';
import { TdahEcosystemAssessment, EvaluationStage } from '../TdahEcosystem/types';
import { tdmEcosystemDbWrapper } from '../TdmEcosystem/lib/tdmDbWrapper';
import { TdmEcosystemAssessment, TdmEvaluationStage } from '../TdmEcosystem/types';

type TrackId = 'all' | 'ecossistemas' | 'avaliacao' | 'formulacao' | 'thp' | 'arsenal';

interface ToolItem {
  id: string;
  title: string;
  shortTag?: string;
  description: string;
  icon: React.ComponentType<any>;
  status: 'active' | 'soon';
  track: Exclude<TrackId, 'all'>;
  accent: string;
  isNew?: boolean;
}

interface ToolsLibraryProps {
  onOpenTool: (toolId: string, patientId?: string | null) => void;
  openWindows: string[];
  pinnedTools?: string[];
  onTogglePin?: (toolId: string) => void;
  activePatientId?: string | null;
}

const TRACK_META: Record<
  Exclude<TrackId, 'all'>,
  {
    label: string;
    shortLabel: string;
    subtitle: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  ecossistemas: {
    label: 'Ecossistemas Diagnósticos Especializados',
    shortLabel: 'Ecossistemas',
    subtitle: 'Protocolos completos em etapas com triagem, escalas normatizadas, diferenciais e laudo CFP.',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400',
  },
  formulacao: {
    label: 'Formulação Clínica, TCC & Atlas Contextual-Funcional',
    shortLabel: 'Formulação & Atlas',
    subtitle: 'Conceitualização de caso, mapeamento de contingências, armadilhas de reforço e plano terapêutico.',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    dotClass: 'bg-cyan-400',
  },
  avaliacao: {
    label: 'Avaliação Psicológica, Escalas & Psicometria',
    shortLabel: 'Avaliação & Escalas',
    subtitle: 'Inventários com correção determinística verificada, gráficos e relatórios clínicos assistidos por IA.',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    dotClass: 'bg-indigo-400',
  },
  thp: {
    label: '10 Ecossistemas de Habilidades Psicológicas (THP)',
    shortLabel: '10 HPs (THP)',
    subtitle: 'Trilha completa por habilidade com 6 Etapas do PDP, fichas F4–F40, simuladores e cartão WhatsApp.',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dotClass: 'bg-emerald-400',
  },
  arsenal: {
    label: 'Arsenal Clínico, Gestão & Utilitários',
    shortLabel: 'Arsenal & Gestão',
    subtitle: 'Referências de sessão em 1 clique (Socrático, Falácias, Direitos, Meditação) e documentação.',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dotClass: 'bg-rose-400',
  },
};

const DEFAULT_TOOLS: ToolItem[] = [
  // 1. Ecossistemas
  {
    id: 'thp-ecosystem',
    title: 'Ecossistema THP (Trilha Terapêutica)',
    shortTag: 'RID 1–4+ • PDP/PME',
    description: 'Trilha terapêutica sequencial sincronizada com o prontuário: RID 1–4 (+ extras), IHS, YSQ, IHP, Linha da Vida, PCI, Diagnóstico (via PDP ou PME+PDP), PDP e PME.',
    icon: Compass,
    status: 'active',
    track: 'ecossistemas',
    accent: 'from-emerald-500/20 to-cyan-500/10 border-emerald-500/40 text-emerald-300',
    isNew: true,
  },
  {
    id: 'tdm-ecosystem',
    title: 'Ecossistema Depressão Maior (TDM)',
    shortTag: '9 Módulos • C-SSRS',
    description: 'Acolhimento remoto, PHQ-9/PHQ-2, Entrevista DSM-5-TR, C-SSRS + Plano de Segurança, Bipolaridade, WHODAS 2.0, BDI-II, EBADEP-A, GAD-7 e Laudo CFP.',
    icon: Heart,
    status: 'active',
    track: 'ecossistemas',
    accent: 'from-indigo-500/20 to-rose-500/10 border-indigo-500/35 text-indigo-300',
  },
  {
    id: 'tdah-ecosystem',
    title: 'Ecossistema TDAH Adulto',
    shortTag: '8 Etapas • CFP',
    description: 'Triagem ASRS-18, Anamnese Retrospectiva (<12 anos), ETDAH-AD, Prejuízos Funcionais (EPF-TDAH), BDEFS (Barkley), Heterorrelato e Laudo Integrativo.',
    icon: Brain,
    status: 'active',
    track: 'ecossistemas',
    accent: 'from-amber-500/20 to-orange-500/10 border-amber-500/35 text-amber-300',
  },

  // 2. Formulação & Atlas
  {
    id: 'atlas-contextual',
    title: 'Atlas Contextual-Funcional',
    shortTag: 'Livro 1 • Novo',
    description: 'Mapa Topografia → Função → HPs Alvo, Espectro de Personalidade (11 perfis) e Visualizador de Armadilhas de Reforço (curva Curto × Longo Prazo).',
    icon: GitBranch,
    status: 'active',
    track: 'formulacao',
    accent: 'from-cyan-500/20 to-indigo-500/10 border-cyan-500/35 text-cyan-300',
    isNew: true,
  },
  {
    id: 'plano-clinico-integrado',
    title: 'Plano Clínico Integrado (PCI)',
    shortTag: 'Formulação & Metas',
    description: 'Plano terapêutico integrado com quadro flutuante infográfico, metas (curto/médio/longo prazo), acompanhamento PDP e PME+PDP.',
    icon: Layers,
    status: 'active',
    track: 'formulacao',
    accent: 'from-cyan-500/15 to-teal-500/10 border-cyan-500/25 text-cyan-300',
  },
  {
    id: 'rid-inteligente',
    title: 'RID Inteligente',
    shortTag: 'TCC & Esquemas',
    description: 'Registro de Informações Diárias com quadro infográfico de distorções/esquemas, análise contextual-funcional e reestruturação via IA.',
    icon: Brain,
    status: 'active',
    track: 'formulacao',
    accent: 'from-cyan-500/15 to-sky-500/10 border-cyan-500/25 text-sky-300',
  },
  {
    id: 'dfc-assistido',
    title: 'DFC Assistido',
    shortTag: 'Conceitualização',
    description: 'Diagrama de Funcionamento Cognitivo (DFC/DCC) interativo com mapeamento estrutural e formulação clínica assistida por IA.',
    icon: Layers,
    status: 'active',
    track: 'formulacao',
    accent: 'from-sky-500/15 to-indigo-500/10 border-sky-500/25 text-sky-300',
  },
  {
    id: 'linha-vida',
    title: 'Linha da Vida',
    shortTag: 'Biografia Emocional',
    description: 'Mapeamento cronológico de marcos autobiográficos, picos e vales emocionais com laudo integrativo via IA.',
    icon: TrendingUp,
    status: 'active',
    track: 'formulacao',
    accent: 'from-teal-500/15 to-cyan-500/10 border-teal-500/25 text-teal-300',
  },

  // 3. Avaliação & Escalas
  {
    id: 'ihp-pr-digital',
    title: 'IHP-PR Digital',
    shortTag: '10 HPs • Radar',
    description: 'Inventário de Habilidades Psicológicas (Poubel & Rodrigues) com cálculo determinístico verificado, gráfico de radar e laudo por IA.',
    icon: Brain,
    status: 'active',
    track: 'avaliacao',
    accent: 'from-indigo-500/15 to-violet-500/10 border-indigo-500/25 text-indigo-300',
  },
  {
    id: 'ysq-smart-ai',
    title: 'YSQ-Smart AI',
    shortTag: 'Esquemas • YSQ-S3',
    description: 'Questionário de Esquemas de Young (YSQ-S3) com polaridade psicométrica verificada, domínios desadaptativos e relatórios clínicos.',
    icon: Sparkles,
    status: 'active',
    track: 'avaliacao',
    accent: 'from-violet-500/15 to-purple-500/10 border-violet-500/25 text-violet-300',
  },
  {
    id: 'ihs-digital',
    title: 'IHS Digital',
    shortTag: 'Habilidades Sociais',
    description: 'Inventário de Habilidades Sociais (IHS-Del-Prette) com inversão automática de 19 itens, percentis e análise de assertividade.',
    icon: Users,
    status: 'active',
    track: 'avaliacao',
    accent: 'from-blue-500/15 to-indigo-500/10 border-blue-500/25 text-blue-300',
  },
  {
    id: 'biblioteca-avaliacao',
    title: 'Biblioteca de Avaliação (PsicoMetrik)',
    shortTag: '38+ Instrumentos',
    description: 'Hub completo com escalas, inventários clínicos, gráficos interativos, legendas e relatórios gerados por IA.',
    icon: BookOpen,
    status: 'active',
    track: 'avaliacao',
    accent: 'from-indigo-500/15 to-cyan-500/10 border-indigo-500/25 text-indigo-300',
  },
  {
    id: 'psidiagnostic-pro',
    title: 'Psidiagnostic Pro',
    shortTag: 'Laudos & Pareceres',
    description: 'Elaboração de laudos e pareceres psicodiagnósticos cruzando prontuário, evoluções, anamnese e exames externos.',
    icon: FileSpreadsheet,
    status: 'active',
    track: 'avaliacao',
    accent: 'from-purple-500/15 to-indigo-500/10 border-purple-500/25 text-purple-300',
  },
  {
    id: 'tdah-asrs18',
    title: 'TDAH ASRS-18 (OMS)',
    shortTag: 'Triagem TDAH',
    description: 'Escala de Autoavaliação de TDAH em Adultos (Partes A e B) com cálculo de desatenção, hiperatividade e laudo IA.',
    icon: Zap,
    status: 'active',
    track: 'avaliacao',
    accent: 'from-amber-500/15 to-yellow-500/10 border-amber-500/25 text-amber-300',
  },
  {
    id: 'etdah-ad',
    title: 'ETDAH-AD (Benczik)',
    shortTag: '69 Itens • 5 Fatores',
    description: 'Escala de TDAH em Adultos avaliando Desatenção, Impulsividade, Aspectos Emocionais, Autorregulação e Hiperatividade.',
    icon: Activity,
    status: 'active',
    track: 'avaliacao',
    accent: 'from-amber-500/15 to-orange-500/10 border-amber-500/25 text-amber-300',
  },
  {
    id: 'epf-tdah',
    title: 'EPF-TDAH (Prejuízos)',
    shortTag: '9 Domínios',
    description: 'Escala de Prejuízos Funcionais do TDAH em 9 contextos de vida para verificação do critério DSM-5.',
    icon: Layers,
    status: 'active',
    track: 'avaliacao',
    accent: 'from-amber-500/15 to-orange-500/10 border-amber-500/25 text-amber-300',
  },
  {
    id: 'bdefs-barkley',
    title: 'BDEFS (Barkley)',
    shortTag: '89 Itens • FE-TDAH',
    description: 'Escala de Disfunção Executiva de Barkley com cálculo automatizado do Índice FE-TDAH e escores por seção.',
    icon: Sparkles,
    status: 'active',
    track: 'avaliacao',
    accent: 'from-amber-500/15 to-orange-500/10 border-amber-500/25 text-amber-300',
  },

  // 4. 10 Ecossistemas HP (THP)
  {
    id: 'thp-training',
    title: 'Central de Treinamento THP',
    shortTag: 'Hub Geral THP',
    description: 'Programa estruturado de Treinamento de Habilidades Psicológicas com simuladores práticos, diário e supervisão clínica via IA.',
    icon: Activity,
    status: 'active',
    track: 'thp',
    accent: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/35 text-emerald-300',
  },
  {
    id: 'hp-autoconhecimento',
    title: 'HP 1: Autoconhecimento',
    shortTag: 'HP 01 • PDP + Fichas',
    description: 'Metacognição, 4 níveis de autoconhecimento, valores vitais, gatilhos somáticos e trilha completa de ferramentas.',
    icon: Brain,
    status: 'active',
    track: 'thp',
    accent: 'from-emerald-500/15 to-cyan-500/10 border-emerald-500/25 text-emerald-300',
  },
  {
    id: 'hp-autorregulacao',
    title: 'HP 2: Autorregulação Emocional',
    shortTag: 'HP 02 • PDP + Fichas',
    description: 'Respiração 4-7-8, termômetro SUDS, tolerância ao mal-estar, A.C.A.L.M.E.-S.E. e fichas oficiais de regulação.',
    icon: Heart,
    status: 'active',
    track: 'thp',
    accent: 'from-emerald-500/15 to-cyan-500/10 border-emerald-500/25 text-emerald-300',
  },
  {
    id: 'hp-raciocinio-otimista',
    title: 'HP 3: Raciocínio Otimista (RRO)',
    shortTag: 'HP 03 • PDP + Fichas',
    description: 'Matriz factual de evidências, alternativas realistas, torta de responsabilidade, descatastrofização e F32 (22 perguntas).',
    icon: TrendingUp,
    status: 'active',
    track: 'thp',
    accent: 'from-emerald-500/15 to-cyan-500/10 border-emerald-500/25 text-emerald-300',
  },
  {
    id: 'hp-autoestima',
    title: 'HP 4: Autoestima',
    shortTag: 'HP 04 • PDP + Fichas',
    description: 'Diário de méritos, autocompaixão, forças de caráter, desarmamento do crítico interno e fórmula F26.',
    icon: Award,
    status: 'active',
    track: 'thp',
    accent: 'from-emerald-500/15 to-cyan-500/10 border-emerald-500/25 text-emerald-300',
  },
  {
    id: 'hp-resolutividade',
    title: 'HP 5: Resolutividade',
    shortTag: 'HP 05 • PDP + Fichas',
    description: 'Matriz de decisão ponderada, micro-passos factíveis, hierarquia de exposição gradual e resolução de problemas.',
    icon: Compass,
    status: 'active',
    track: 'thp',
    accent: 'from-emerald-500/15 to-cyan-500/10 border-emerald-500/25 text-emerald-300',
  },
  {
    id: 'hp-autocontrole',
    title: 'HP 6: Autocontrole',
    shortTag: 'HP 06 • PDP + Fichas',
    description: 'Urge Surfing (cronômetro do impulso), gestão ambiental, adiamento da gratificação e Grade Semanal F36 (7h–21h).',
    icon: ShieldAlert,
    status: 'active',
    track: 'thp',
    accent: 'from-emerald-500/15 to-cyan-500/10 border-emerald-500/25 text-emerald-300',
  },
  {
    id: 'hp-sociabilidade',
    title: 'HP 7: Sociabilidade',
    shortTag: 'HP 07 • PDP + Fichas',
    description: 'Comunicação Não-Violenta (CNV), assertividade, Disco Riscado, habilidades conversacionais e quebra-gelo.',
    icon: Users,
    status: 'active',
    track: 'thp',
    accent: 'from-emerald-500/15 to-cyan-500/10 border-emerald-500/25 text-emerald-300',
  },
  {
    id: 'hp-imunidade-social',
    title: 'HP 8: Imunidade Social',
    shortTag: 'HP 08 • PDP + Fichas',
    description: 'Laboratório do NÃO assertivo, Nevoeiro (Fogging) para críticas, 10 Direitos da Imunidade e blindagem de limites.',
    icon: ShieldCheck,
    status: 'active',
    track: 'thp',
    accent: 'from-emerald-500/15 to-cyan-500/10 border-emerald-500/25 text-emerald-300',
  },
  {
    id: 'hp-sensibilidade-social',
    title: 'HP 9: Sensibilidade Social',
    shortTag: 'HP 09 • PDP + Fichas',
    description: 'Escuta ativa, paráfrase empática, leitura de pistas não-verbais e validação emocional assertiva.',
    icon: Eye,
    status: 'active',
    track: 'thp',
    accent: 'from-emerald-500/15 to-cyan-500/10 border-emerald-500/25 text-emerald-300',
  },
  {
    id: 'hp-hedonismo',
    title: 'HP 10: Hedonismo Responsável',
    shortTag: 'HP 10 • 75 Atividades',
    description: 'Reforçadores naturais, Savoring consciente, balanço dever × prazer e lista completa F39 (75 atividades recreativas).',
    icon: Smile,
    status: 'active',
    track: 'thp',
    accent: 'from-emerald-500/15 to-cyan-500/10 border-emerald-500/25 text-emerald-300',
  },

  // 5. Arsenal & Gestão
  {
    id: 'biblioteca-manuais',
    title: 'Biblioteca Digital: 2 Manuais Completos',
    shortTag: '589 Páginas • Estudo & Consulta',
    description: 'Conteúdo integral dos 2 livros (Contextual-Funcional + THP) organizado por temas, com sumário digital, busca instantânea, favoritos e notas.',
    icon: BookOpen,
    status: 'active',
    track: 'arsenal',
    accent: 'from-cyan-500/20 to-emerald-500/10 border-cyan-500/35 text-cyan-300',
    isNew: true,
  },
  {
    id: 'arsenal-thp',
    title: 'Arsenal Clínico THP',
    shortTag: 'Livro 2 • Novo',
    description: '20 Questionamentos Socráticos, Falácias Lógicas, 7 Princípios da Autorresponsabilidade, 10 Direitos, Conflitos e Timer de Meditação.',
    icon: Scale,
    status: 'active',
    track: 'arsenal',
    accent: 'from-amber-500/20 to-rose-500/10 border-amber-500/35 text-amber-300',
    isNew: true,
  },
  {
    id: 'registro-atendimento',
    title: 'Registro de Atendimento',
    shortTag: 'Prontuário Rápido',
    description: 'Estruturação ágil de anamneses e relatórios evolutivos com exportação rápida em lote.',
    icon: ClipboardList,
    status: 'active',
    track: 'arsenal',
    accent: 'from-slate-500/15 to-zinc-500/10 border-slate-500/25 text-slate-300',
  },
  {
    id: 'neurolitera',
    title: 'NeuroLitera',
    shortTag: 'Em breve',
    description: 'Plataforma integrada de alfabetização clínica e neurofala para acompanhamento de transtornos de aprendizagem.',
    icon: BookOpen,
    status: 'soon',
    track: 'arsenal',
    accent: 'from-slate-500/10 to-zinc-500/5 border-slate-700/40 text-slate-400',
  },
];

const TRACK_ORDER: Exclude<TrackId, 'all'>[] = ['ecossistemas', 'formulacao', 'avaliacao', 'thp', 'arsenal'];

export default function ToolsLibrary({
  onOpenTool,
  openWindows,
  pinnedTools = [],
  onTogglePin,
  activePatientId,
}: ToolsLibraryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTrack, setActiveTrack] = useState<TrackId>('all');
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [orderedTools, setOrderedTools] = useState<ToolItem[]>(DEFAULT_TOOLS);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(activePatientId ? String(activePatientId) : '');
  const [tdahAssessment, setTdahAssessment] = useState<TdahEcosystemAssessment | null>(null);
  const [tdmAssessment, setTdmAssessment] = useState<TdmEcosystemAssessment | null>(null);

  useEffect(() => {
    db.pacientes
      .toArray()
      .then((all) => {
        const active = all.filter((p) => p.status !== 'inativo' || String(p.id) === String(activePatientId));
        setPatients(active);
        if (activePatientId) {
          setSelectedPatientId(String(activePatientId));
        } else if (active.length > 0 && !selectedPatientId) {
          const caua = active.find((p) => p.nome && p.nome.toLowerCase().includes('cauã'));
          setSelectedPatientId(String(caua ? caua.id : active[0].id));
        }
      })
      .catch(() => {});
  }, [activePatientId]);

  useEffect(() => {
    if (!selectedPatientId) {
      setTdahAssessment(null);
      setTdmAssessment(null);
      return undefined;
    }
    tdahEcosystemDbWrapper.getAssessment(selectedPatientId).then(setTdahAssessment).catch(() => {});
    tdmEcosystemDbWrapper.getAssessment(selectedPatientId).then(setTdmAssessment).catch(() => {});
    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{ patientId: string; assessment: TdahEcosystemAssessment }>;
      if (customEvent.detail && String(customEvent.detail.patientId) === String(selectedPatientId)) {
        setTdahAssessment(customEvent.detail.assessment);
      }
    };
    const handleTdmUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{ patientId: string; assessment: TdmEcosystemAssessment }>;
      if (customEvent.detail && String(customEvent.detail.patientId) === String(selectedPatientId)) {
        setTdmAssessment(customEvent.detail.assessment);
      }
    };
    window.addEventListener('cortex-tdah-ecosystem-updated', handleUpdate);
    window.addEventListener('cortex-tdm-ecosystem-updated', handleTdmUpdate);
    return () => {
      window.removeEventListener('cortex-tdah-ecosystem-updated', handleUpdate);
      window.removeEventListener('cortex-tdm-ecosystem-updated', handleTdmUpdate);
    };
  }, [selectedPatientId]);

  // Load saved custom ordering while injecting new tools cleanly
  useEffect(() => {
    const saved = localStorage.getItem('cortex_tools_order_v1');
    if (saved) {
      try {
        const parsedIds = JSON.parse(saved) as string[];
        const mapped = parsedIds
          .map((id) => DEFAULT_TOOLS.find((t) => t.id === id))
          .filter((t): t is ToolItem => !!t);
        const priorityTools = ['tdm-ecosystem', 'tdah-ecosystem', 'biblioteca-manuais', 'atlas-contextual', 'arsenal-thp'];
        const missing = DEFAULT_TOOLS.filter((t) => !parsedIds.includes(t.id));
        const priorityMissing = missing.filter((t) => priorityTools.includes(t.id));
        const otherMissing = missing.filter((t) => !priorityTools.includes(t.id));
        setOrderedTools([...priorityMissing, ...mapped, ...otherMissing]);
      } catch {
        setOrderedTools(DEFAULT_TOOLS);
      }
    } else {
      setOrderedTools(DEFAULT_TOOLS);
    }
  }, []);

  const filteredTools = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orderedTools.filter((tool) => {
      if (onlyPinned && !pinnedTools.includes(tool.id)) return false;
      if (activeTrack !== 'all' && tool.track !== activeTrack) return false;
      if (!q) return true;
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        (tool.shortTag || '').toLowerCase().includes(q) ||
        TRACK_META[tool.track].label.toLowerCase().includes(q)
      );
    });
  }, [orderedTools, searchTerm, activeTrack, onlyPinned, pinnedTools]);

  const trackCounts = useMemo(() => {
    const counts: Record<TrackId, number> = {
      all: orderedTools.length,
      ecossistemas: 0,
      formulacao: 0,
      avaliacao: 0,
      thp: 0,
      arsenal: 0,
    };
    for (const t of orderedTools) {
      counts[t.track] += 1;
    }
    return counts;
  }, [orderedTools]);

  const tdahCompletedCount = useMemo(() => {
    if (!tdahAssessment?.stageStatuses) return 0;
    return Object.values(tdahAssessment.stageStatuses).filter((s) => s === 'completed').length;
  }, [tdahAssessment]);

  const tdmCompletedCount = useMemo(() => {
    if (!tdmAssessment?.stageStatuses) return 0;
    return Object.values(tdmAssessment.stageStatuses).filter((s) => s === 'completed').length;
  }, [tdmAssessment]);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent) => e.preventDefault();

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;
    const draggedIndex = orderedTools.findIndex((t) => t.id === draggedId);
    const targetIndex = orderedTools.findIndex((t) => t.id === targetId);
    if (draggedIndex === -1 || targetIndex === -1) return;

    const newTools = [...orderedTools];
    const [removed] = newTools.splice(draggedIndex, 1);
    newTools.splice(targetIndex, 0, removed);
    setOrderedTools(newTools);
    localStorage.setItem('cortex_tools_order_v1', JSON.stringify(newTools.map((t) => t.id)));
    setDraggedId(null);
  };

  const handleDragEnd = () => setDraggedId(null);

  const visibleTracks = useMemo(() => {
    if (activeTrack !== 'all') return [activeTrack];
    return TRACK_ORDER.filter((tr) => filteredTools.some((t) => t.track === tr));
  }, [activeTrack, filteredTools]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-14">
      {/* 1. TOP COMMAND HEADER */}
      <div className="rounded-3xl bg-gradient-to-br from-bg-card via-bg-sidebar/80 to-primary/[0.06] border border-border-subtle p-5 sm:p-6 space-y-5 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-primary/15 text-primary border border-primary/30">
                Central Clínica Cortex
              </span>
              <span className="text-[10px] font-semibold text-text-dim">
                {orderedTools.length} ferramentas • {openWindows.length} janela(s) ativa(s)
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-black text-text-main tracking-tight">
              Hub de Ferramentas, Ecossistemas & THP
            </h2>
            <p className="text-xs text-text-dim">
              Navegue por trilha clínica, filtre instantaneamente ou arraste cartões para personalizar sua ordem.
            </p>
          </div>

          {/* Patient Context + Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {patients.length > 0 && (
              <div className="flex items-center gap-2 bg-bg-deep/80 border border-border-subtle rounded-2xl px-3.5 h-11 shrink-0">
                <Users size={14} className="text-primary shrink-0" />
                <select
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="bg-transparent text-xs text-text-main font-bold outline-none cursor-pointer max-w-[180px] truncate"
                  title="Paciente ativo para abrir ferramentas"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id} className="bg-bg-deep text-text-main">
                      {p.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="relative w-full sm:w-72 group">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar escala, HP, atlas, ficha..."
                className="w-full h-11 bg-bg-deep/80 border border-border-subtle focus:border-primary/50 text-text-main text-xs font-semibold rounded-2xl pl-10 pr-8 outline-none transition-all placeholder:text-text-dim/60"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-dim hover:text-text-main p-1 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* TRACK FILTER PILLS */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setActiveTrack('all');
              setOnlyPinned(false);
            }}
            className={cn(
              'flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border',
              activeTrack === 'all' && !onlyPinned
                ? 'bg-primary text-bg-deep border-primary shadow-sm'
                : 'bg-bg-deep/60 text-text-dim border-border-subtle hover:text-text-main hover:border-primary/30'
            )}
          >
            <LayoutGrid size={13} />
            Todas
            <span className="text-[10px] opacity-75 font-mono">({trackCounts.all})</span>
          </button>

          {TRACK_ORDER.map((tr) => {
            const meta = TRACK_META[tr];
            const isSelected = activeTrack === tr && !onlyPinned;
            return (
              <button
                key={tr}
                type="button"
                onClick={() => {
                  setActiveTrack(tr);
                  setOnlyPinned(false);
                }}
                className={cn(
                  'flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border',
                  isSelected
                    ? 'bg-primary text-bg-deep border-primary shadow-sm'
                    : 'bg-bg-deep/60 text-text-dim border-border-subtle hover:text-text-main hover:border-primary/30'
                )}
              >
                <span className={cn('w-2 h-2 rounded-full', isSelected ? 'bg-bg-deep' : meta.dotClass)} />
                {meta.shortLabel}
                <span className="text-[10px] opacity-75 font-mono">({trackCounts[tr]})</span>
              </button>
            );
          })}

          {pinnedTools.length > 0 && (
            <button
              type="button"
              onClick={() => setOnlyPinned((prev) => !prev)}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border ml-auto',
                onlyPinned
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
              )}
            >
              <Star size={12} className={onlyPinned ? 'fill-slate-950' : 'fill-amber-400'} />
              Fixadas ({pinnedTools.length})
            </button>
          )}
        </div>
      </div>

      {/* 2. DESTAQUES RÁPIDOS (only when viewing "all" without search) */}
      {activeTrack === 'all' && !searchTerm && !onlyPinned && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {/* TDM Spotlight */}
          <button
            type="button"
            onClick={() => onOpenTool('tdm-ecosystem', selectedPatientId || undefined)}
            className="text-left p-4 rounded-2xl bg-gradient-to-br from-indigo-500/20 via-bg-card to-rose-500/10 border border-indigo-500/35 hover:border-indigo-400 transition-all group cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-indigo-500/25 text-indigo-200 border border-indigo-400/30">
                Ecossistema TDM
              </span>
              <span className="text-[10px] font-mono text-indigo-300">{tdmCompletedCount}/8 módulos</span>
            </div>
            <div>
              <h3 className="text-sm font-black text-text-main group-hover:text-indigo-300 transition-colors">
                Depressão Maior (Adultos)
              </h3>
              <p className="text-[11px] text-text-dim mt-0.5 line-clamp-2">
                PHQ-9, Entrevista DSM-5-TR, C-SSRS, Bipolaridade, WHODAS 2.0 e Laudo CFP.
              </p>
            </div>
            <div className="text-[10px] font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Abrir Protocolo <ChevronRight size={12} />
            </div>
          </button>

          {/* TDAH Spotlight */}
          <button
            type="button"
            onClick={() => onOpenTool('tdah-ecosystem', selectedPatientId || undefined)}
            className="text-left p-4 rounded-2xl bg-gradient-to-br from-amber-500/20 via-bg-card to-orange-500/10 border border-amber-500/35 hover:border-amber-400 transition-all group cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-amber-500/25 text-amber-200 border border-amber-400/30">
                Ecossistema TDAH
              </span>
              <span className="text-[10px] font-mono text-amber-300">{tdahCompletedCount}/8 etapas</span>
            </div>
            <div>
              <h3 className="text-sm font-black text-text-main group-hover:text-amber-300 transition-colors">
                TDAH em Adultos
              </h3>
              <p className="text-[11px] text-text-dim mt-0.5 line-clamp-2">
                ASRS-18, Anamnese &lt;12a, ETDAH-AD, EPF-TDAH, BDEFS e Laudo Integrativo.
              </p>
            </div>
            <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Abrir Protocolo <ChevronRight size={12} />
            </div>
          </button>

          {/* Atlas Contextual Spotlight */}
          <button
            type="button"
            onClick={() => onOpenTool('atlas-contextual', selectedPatientId || undefined)}
            className="text-left p-4 rounded-2xl bg-gradient-to-br from-cyan-500/20 via-bg-card to-indigo-500/10 border border-cyan-500/35 hover:border-cyan-400 transition-all group cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-cyan-500/25 text-cyan-200 border border-cyan-400/30">
                Novo • Livro 1
              </span>
              <GitBranch size={14} className="text-cyan-300" />
            </div>
            <div>
              <h3 className="text-sm font-black text-text-main group-hover:text-cyan-300 transition-colors">
                Atlas Contextual-Funcional
              </h3>
              <p className="text-[11px] text-text-dim mt-0.5 line-clamp-2">
                Topografia → Função → HPs, Espectro de Personalidade e Armadilhas de Reforço.
              </p>
            </div>
            <div className="text-[10px] font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Explorar Atlas <ChevronRight size={12} />
            </div>
          </button>

          {/* Arsenal THP Spotlight */}
          <button
            type="button"
            onClick={() => onOpenTool('biblioteca-manuais', selectedPatientId || undefined)}
            className="text-left p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-bg-card to-cyan-500/10 border border-emerald-500/35 hover:border-emerald-400 transition-all group cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-emerald-500/25 text-emerald-200 border border-emerald-400/30">
                Novo • 589 Páginas
              </span>
              <BookOpen size={14} className="text-emerald-300" />
            </div>
            <div>
              <h3 className="text-sm font-black text-text-main group-hover:text-emerald-300 transition-colors">
                Biblioteca Digital (2 Livros)
              </h3>
              <p className="text-[11px] text-text-dim mt-0.5 line-clamp-2">
                Acesso integral aos 2 manuais por temas, sumário digital, busca instantânea, favoritos e notas.
              </p>
            </div>
            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Abrir Biblioteca <ChevronRight size={12} />
            </div>
          </button>
        </div>
      )}

      {/* 3. ECOSSISTEMAS DETAILED PROGRESS DIRECTORY (when Ecossistemas pill is selected) */}
      {activeTrack === 'ecossistemas' && !onlyPinned && (
        <div className="space-y-8 animate-in fade-in duration-300">
          {/* TDAH Directory */}
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-text-main flex items-center gap-2">
                  <Stethoscope size={15} className="text-amber-400" />
                  Ecossistema TDAH em Adultos — 8 Etapas Clínicas
                </h3>
                <p className="text-xs text-text-dim">
                  Progresso em tempo real do paciente selecionado ({tdahCompletedCount}/8 etapas concluídas).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenTool('tdah-ecosystem', selectedPatientId || undefined)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer flex items-center gap-1.5"
              >
                <ExternalLink size={13} /> Abrir Ecossistema TDAH
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                {
                  id: 'tdah-ecosystem',
                  stageKey: 'asrs18' as EvaluationStage,
                  step: 'Etapa 1',
                  title: 'ASRS-18 (OMS)',
                  type: 'Triagem / Screening',
                  desc: 'Rastreio inicial sintomatológico dos últimos 6 meses (Partes A e B).',
                  summary: tdahAssessment?.asrsData
                    ? `${Object.keys(tdahAssessment.asrsData.answers || {}).length}/18 itens • Parte A: ${tdahAssessment.asrsData.partAScore} pts`
                    : null,
                },
                {
                  id: 'tdah-ecosystem',
                  stageKey: 'anamnese' as EvaluationStage,
                  step: 'Etapa 2',
                  title: 'Anamnese Retrospectiva',
                  type: 'DSM-5 Critério B (<12 anos)',
                  desc: 'Marcos do desenvolvimento, histórico escolar e familiar.',
                  summary: tdahAssessment?.anamneseData?.queixaPrincipal ? 'Preenchida' : null,
                },
                {
                  id: 'etdah-ad',
                  stageKey: 'etdah' as EvaluationStage,
                  step: 'Etapa 3',
                  title: 'ETDAH-AD (Benczik)',
                  type: '69 itens • 5 Fatores',
                  desc: 'Desatenção, Impulsividade, Emocional, Autorregulação e Hiperatividade.',
                  summary: tdahAssessment?.etdahData
                    ? `${Object.keys(tdahAssessment.etdahData.answers || {}).length}/69 itens • Total: ${tdahAssessment.etdahData.totalScore}`
                    : null,
                },
                {
                  id: 'epf-tdah',
                  stageKey: 'epf' as EvaluationStage,
                  step: 'Etapa 4',
                  title: 'EPF-TDAH',
                  type: '9 Domínios Funcionais',
                  desc: 'Verificação do critério C de prejuízos em múltiplos contextos.',
                  summary: tdahAssessment?.epfData
                    ? `${tdahAssessment.epfData.affectedDomainsCount} contextos afetados`
                    : null,
                },
                {
                  id: 'bdefs-barkley',
                  stageKey: 'bdefs' as EvaluationStage,
                  step: 'Etapa 5',
                  title: 'BDEFS (Barkley)',
                  type: '89 itens • Índice FE',
                  desc: 'Disfunção executiva no cotidiano e Índice FE-TDAH (11 itens-chave).',
                  summary: tdahAssessment?.bdefsData
                    ? `Índice FE: ${tdahAssessment.bdefsData.adhdEfIndexScore} pts`
                    : null,
                },
                {
                  id: 'tdah-ecosystem',
                  stageKey: 'heterorrelato' as EvaluationStage,
                  step: 'Etapa 6',
                  title: 'Heterorrelato',
                  type: 'Validação Externa',
                  desc: 'Entrevista estruturada com familiares/cônjuge para triangulação.',
                  summary: tdahAssessment?.heterorrelatoData?.respondenteNome || null,
                },
                {
                  id: 'tdah-ecosystem',
                  stageKey: 'diferenciais' as EvaluationStage,
                  step: 'Etapa 7',
                  title: 'Matriz Diferencial',
                  type: 'DSM-5 Critério E',
                  desc: 'TAG, Depressão, Burnout, Sono e análise temporal.',
                  summary: tdahAssessment?.diferenciaisData ? 'Mapeada' : null,
                },
                {
                  id: 'tdah-ecosystem',
                  stageKey: 'laudo' as EvaluationStage,
                  step: 'Etapa 8',
                  title: 'Laudo Integrativo CFP',
                  type: 'CFP nº 06/2019',
                  desc: 'Redação assistida por IA e encaminhamentos clínicos.',
                  summary: tdahAssessment?.laudoData ? 'Elaborado' : null,
                },
              ].map((item) => {
                const isCompleted = Boolean(tdahAssessment?.stageStatuses?.[item.stageKey] === 'completed' || item.summary);
                return (
                  <button
                    key={`${item.id}-${item.step}`}
                    type="button"
                    onClick={() => onOpenTool(item.id, selectedPatientId || undefined)}
                    className={cn(
                      'text-left border rounded-2xl p-4 flex flex-col justify-between gap-2.5 transition-all hover:scale-[1.01] cursor-pointer group',
                      isCompleted
                        ? 'bg-emerald-500/[0.06] border-emerald-500/40'
                        : 'bg-bg-card border-border-subtle hover:border-amber-400/50'
                    )}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25">
                          {item.step}
                        </span>
                        {isCompleted && <CheckCircle2 size={14} className="text-emerald-400" />}
                      </div>
                      <div className="text-xs font-black text-text-main group-hover:text-amber-300 transition-colors">
                        {item.title}
                      </div>
                      <div className="text-[10px] font-semibold text-text-dim">{item.type}</div>
                      <p className="text-[11px] text-text-dim leading-snug">{item.desc}</p>
                      {item.summary && (
                        <div className="text-[10px] font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-2 py-1">
                          ✓ {item.summary}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TDM Directory */}
          <div className="space-y-3.5 pt-4 border-t border-border-subtle">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-text-main flex items-center gap-2">
                  <Heart size={15} className="text-indigo-400" />
                  Ecossistema Depressão Maior (TDM) — 8 Módulos Integrados
                </h3>
                <p className="text-xs text-text-dim">
                  Progresso em tempo real do paciente selecionado ({tdmCompletedCount}/8 módulos concluídos).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenTool('tdm-ecosystem', selectedPatientId || undefined)}
                className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-black uppercase tracking-wider cursor-pointer flex items-center gap-1.5"
              >
                <ExternalLink size={13} /> Abrir Ecossistema TDM
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                { stageKey: 'anamnese' as TdmEvaluationStage, step: 'Módulo 1', title: 'Acolhimento & Remoto', desc: 'Baseline, episódios prévios e protocolo de contingência remota.' },
                { stageKey: 'phq9' as TdmEvaluationStage, step: 'Módulo 2', title: 'PHQ-9 / PHQ-2', desc: 'Versão oficial Brasil com alerta no item 9 e curva longitudinal.' },
                { stageKey: 'entrevista' as TdmEvaluationStage, step: 'Módulo 3', title: 'Entrevista DSM-5-TR', desc: '9 critérios A × 5 campos clínicos, especificadores e EEM.' },
                { stageKey: 'seguranca' as TdmEvaluationStage, step: 'Módulo 4', title: 'Segurança & C-SSRS', desc: 'Columbia C-SSRS PT-BR completa e Plano de Segurança imprimível.' },
                { stageKey: 'diferenciais' as TdmEvaluationStage, step: 'Módulo 5', title: 'Diferenciais & Bipolaridade', desc: 'Portão obrigatório de mania/hipomania, luto, substâncias e clínicas.' },
                { stageKey: 'funcionamento' as TdmEvaluationStage, step: 'Módulo 6', title: 'WHODAS 2.0 (36 itens)', desc: '6 domínios OMS (0–100), indicadores H1–H3 e metas funcionais.' },
                { stageKey: 'psicometria' as TdmEvaluationStage, step: 'Módulo 7', title: 'BDI-II / EBADEP-A / GAD-7', desc: 'Psicometria complementar com gatilhos cruzados de segurança.' },
                { stageKey: 'laudo' as TdmEvaluationStage, step: 'Módulo 8–9', title: 'Evolução & Laudo CFP', desc: 'Curva PHQ-9, revisões periódicas e documentos CFP 06/2019.' },
              ].map((item) => {
                const isCompleted = Boolean(tdmAssessment?.stageStatuses?.[item.stageKey] === 'completed');
                return (
                  <button
                    key={item.stageKey}
                    type="button"
                    onClick={() => onOpenTool('tdm-ecosystem', selectedPatientId || undefined)}
                    className={cn(
                      'text-left border rounded-2xl p-4 flex flex-col justify-between gap-2 transition-all hover:scale-[1.01] cursor-pointer group',
                      isCompleted
                        ? 'bg-emerald-500/[0.06] border-emerald-500/40'
                        : 'bg-bg-card border-border-subtle hover:border-indigo-400/50'
                    )}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                          {item.step}
                        </span>
                        {isCompleted && <CheckCircle2 size={14} className="text-emerald-400" />}
                      </div>
                      <div className="text-xs font-black text-text-main group-hover:text-indigo-300 transition-colors">
                        {item.title}
                      </div>
                      <p className="text-[11px] text-text-dim leading-snug">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4. RESPONSIVE GRID BY CLINICAL TRACK (NO HIDDEN HORIZONTAL CAROUSELS!) */}
      {(activeTrack !== 'ecossistemas' || onlyPinned || searchTerm.trim().length > 0) && (
        <>
          {filteredTools.length === 0 ? (
            <div className="text-center py-16 bg-bg-card/40 rounded-3xl border border-border-subtle border-dashed space-y-2">
              <Search size={28} className="mx-auto text-text-dim opacity-50" />
              <h4 className="text-sm font-bold text-text-main">Nenhuma ferramenta encontrada</h4>
              <p className="text-xs text-text-dim">
                Tente limpar o filtro de busca ou alternar para &ldquo;Todas&rdquo;.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {visibleTracks.map((trackKey) => {
                const meta = TRACK_META[trackKey];
                const trackTools = filteredTools.filter((t) => t.track === trackKey);
                if (trackTools.length === 0) return null;

                return (
                  <section key={trackKey} className="space-y-3.5">
                    <div className="flex flex-wrap items-end justify-between gap-2 px-1">
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-wider text-text-main flex items-center gap-2">
                          <span className={cn('w-2 h-2 rounded-full', meta.dotClass)} />
                          {meta.label}
                          <span className="text-[10px] font-mono font-semibold text-text-dim">
                            ({trackTools.length})
                          </span>
                        </h3>
                        <p className="text-[11px] text-text-dim mt-0.5">{meta.subtitle}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {trackTools.map((tool) => {
                        const Icon = tool.icon;
                        const isActive = tool.status === 'active';
                        const isOpened = openWindows.includes(tool.id);
                        const isPinned = pinnedTools.includes(tool.id);
                        const isDragging = draggedId === tool.id;

                        return (
                          <div
                            key={tool.id}
                            draggable={isActive}
                            onDragStart={(e) => handleDragStart(e, tool.id)}
                            onDragOver={handleDragOver}
                            onDrop={(e) => handleDrop(e, tool.id)}
                            onDragEnd={handleDragEnd}
                            onClick={() => isActive && onOpenTool(tool.id, selectedPatientId || undefined)}
                            className={cn(
                              'group relative rounded-2xl border p-4 flex flex-col justify-between gap-3.5 transition-all duration-200 select-none bg-bg-card/90',
                              isActive
                                ? 'border-border-subtle hover:border-primary/45 hover:bg-bg-card hover:-translate-y-0.5 shadow-sm hover:shadow-lg cursor-pointer'
                                : 'border-border-subtle/40 opacity-55 cursor-not-allowed',
                              isOpened && 'ring-1 ring-emerald-500/40 border-emerald-500/40',
                              isDragging && 'opacity-30 border-dashed border-primary'
                            )}
                          >
                            {/* Top Row */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={cn(
                                    'w-10 h-10 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0',
                                    tool.accent
                                  )}
                                >
                                  <Icon size={18} />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h4 className="text-sm font-bold text-text-main group-hover:text-primary transition-colors truncate">
                                      {tool.title}
                                    </h4>
                                    {tool.isNew && (
                                      <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                        Novo
                                      </span>
                                    )}
                                  </div>
                                  {tool.shortTag && (
                                    <span className="text-[10px] font-semibold text-text-dim block mt-0.5">
                                      {tool.shortTag}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {isActive && (
                                <div
                                  className="text-text-dim/30 group-hover:text-text-dim transition-colors p-1 cursor-grab active:cursor-grabbing shrink-0"
                                  title="Arrastar para reordenar"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <GripVertical size={14} />
                                </div>
                              )}
                            </div>

                            {/* Description */}
                            <p className="text-xs text-text-dim/90 leading-relaxed line-clamp-2">
                              {tool.description}
                            </p>

                            {/* Footer */}
                            <div
                              className="pt-3 border-t border-border-subtle/50 flex items-center justify-between gap-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {isActive ? (
                                <>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => onOpenTool(tool.id, selectedPatientId || undefined)}
                                      className={cn(
                                        'px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer',
                                        isOpened
                                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25'
                                          : 'bg-primary text-bg-deep hover:opacity-90'
                                      )}
                                    >
                                      <ExternalLink size={11} />
                                      {isOpened ? 'Focar' : 'Abrir'}
                                    </button>
                                    {onTogglePin && (
                                      <button
                                        type="button"
                                        onClick={() => onTogglePin(tool.id)}
                                        className={cn(
                                          'p-1.5 rounded-xl border transition-all cursor-pointer',
                                          isPinned
                                            ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                                            : 'bg-bg-deep/60 border-border-subtle text-text-dim hover:text-text-main'
                                        )}
                                        title={isPinned ? 'Desafixar da Barra de Tarefas' : 'Fixar na Barra de Tarefas'}
                                      >
                                        <Pin size={12} className={cn(isPinned && 'fill-amber-300')} />
                                      </button>
                                    )}
                                  </div>

                                  {isOpened && (
                                    <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400">
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                      Ativa
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400/80">
                                  Em breve
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
