export type ThpTrailStepKind =
  | 'rid'
  | 'ihs'
  | 'ysq'
  | 'ihp'
  | 'linha_vida'
  | 'pci'
  | 'diagnostico'
  | 'pdp'
  | 'pme';

export type ThpPathwayDecision = 'indefinido' | 'pdp' | 'pme_pdp';

export type ThpStepStatus = 'pending' | 'in_progress' | 'completed';

export type ThpStressorLoad = 'baixo' | 'moderado' | 'alto' | 'critico';

export interface ThpStepRecord {
  id: string;
  kind: ThpTrailStepKind;
  label: string;
  subtitle: string;
  phase: 1 | 2 | 3 | 4;
  toolId: string;
  toolLabel: string;
  status: ThpStepStatus;
  manualStatusOverride?: ThpStepStatus | null;
  syncedCount: number;
  syncedEntryDate?: string;
  syncedSummary?: string;
  sessionDate?: string;
  keyFindings: string;
  clinicalNotes: string;
  isCustomRid?: boolean;
}

export interface ThpDiagnosticGate {
  pathway: ThpPathwayDecision;
  primaryHypothesis: string;
  stressorLoadLevel: ThpStressorLoad;
  stressorJustification: string;
  targetHps: string[];
  decidedAt?: string;
}

export interface ThpEcosystemAssessment {
  id: string;
  patientId: string;
  patientInfo: {
    id: string;
    name: string;
    age: string;
    psychologistName: string;
    crp: string;
  };
  createdAt: string;
  updatedAt: string;
  lastSyncedAt?: string;
  extraRidCount: number;
  steps: Record<string, ThpStepRecord>;
  diagnosticGate: ThpDiagnosticGate;
  synthesisNotes: string;
  isSimulation?: boolean;
}

export const TEN_HPS_LIST = [
  'Hedonismo Responsável',
  'Autoconhecimento',
  'Autoestima',
  'Raciocínio Realista/Otimista',
  'Autorregulação Emocional',
  'Imunidade Social',
  'Resolutividade / Enfrentamento',
  'Autocontrole',
  'Sociabilidade',
  'Sensibilidade Social',
] as const;

export function buildOrderedStepIds(extraRidCount: number): string[] {
  const rids = ['rid_1', 'rid_2', 'rid_3', 'rid_4'];
  for (let i = 1; i <= Math.max(0, extraRidCount); i++) {
    rids.push(`rid_${4 + i}`);
  }
  return [
    ...rids,
    'ihs',
    'ysq',
    'ihp',
    'linha_vida',
    'pci',
    'diagnostico',
    'pdp',
    'pme',
  ];
}

export function createDefaultStepRecord(stepId: string): ThpStepRecord {
  if (stepId.startsWith('rid_')) {
    const num = parseInt(stepId.replace('rid_', ''), 10) || 1;
    return {
      id: stepId,
      kind: 'rid',
      label: `RID ${num}`,
      subtitle: num <= 4
        ? `Registro de Informações Diárias #${num} — Mapeamento de Situação, Estressores, Esquemas, Emoções e Contingências`
        : `RID Complementar #${num} — Aprofundamento de contingências e padrões comportamentais`,
      phase: 1,
      toolId: 'rid-inteligente',
      toolLabel: 'RID Inteligente',
      status: 'pending',
      manualStatusOverride: null,
      syncedCount: 0,
      keyFindings: '',
      clinicalNotes: '',
      isCustomRid: num > 4,
    };
  }

  switch (stepId) {
    case 'ihs':
      return {
        id: 'ihs',
        kind: 'ihs',
        label: 'IHS',
        subtitle: 'Inventário de Habilidades Sociais — Mapeamento de forças e déficits interpessoais',
        phase: 2,
        toolId: 'ihs-digital',
        toolLabel: 'IHS Digital',
        status: 'pending',
        manualStatusOverride: null,
        syncedCount: 0,
        keyFindings: '',
        clinicalNotes: '',
      };
    case 'ysq':
      return {
        id: 'ysq',
        kind: 'ysq',
        label: 'YSQ',
        subtitle: 'Questionário de Esquemas de Young (YSQ-S3) — Esquemas Iniciais Desadaptativos (EIDs)',
        phase: 2,
        toolId: 'ysq-smart-ai',
        toolLabel: 'YSQ Smart AI',
        status: 'pending',
        manualStatusOverride: null,
        syncedCount: 0,
        keyFindings: '',
        clinicalNotes: '',
      };
    case 'ihp':
      return {
        id: 'ihp',
        kind: 'ihp',
        label: 'IHP',
        subtitle: 'Inventário de Habilidades Psicológicas (IHP-PR) — Perfil basal das 10 HPs e Índice FI',
        phase: 2,
        toolId: 'ihp-pr-digital',
        toolLabel: 'IHP-PR Digital',
        status: 'pending',
        manualStatusOverride: null,
        syncedCount: 0,
        keyFindings: '',
        clinicalNotes: '',
      };
    case 'linha_vida':
      return {
        id: 'linha_vida',
        kind: 'linha_vida',
        label: 'Linha da Vida',
        subtitle: 'Mapeamento cronológico de marcos autobiográficos, traumas, reforçadores e trajetória de vida',
        phase: 2,
        toolId: 'linha-vida',
        toolLabel: 'Linha da Vida',
        status: 'pending',
        manualStatusOverride: null,
        syncedCount: 0,
        keyFindings: '',
        clinicalNotes: '',
      };
    case 'pci':
      return {
        id: 'pci',
        kind: 'pci',
        label: 'PCI',
        subtitle: 'Plano Clínico Integrado — Conceitualização contextual-funcional, metas e síntese dos achados',
        phase: 3,
        toolId: 'plano-clinico-integrado',
        toolLabel: 'Plano Clínico Integrado (PCI)',
        status: 'pending',
        manualStatusOverride: null,
        syncedCount: 0,
        keyFindings: '',
        clinicalNotes: '',
      };
    case 'diagnostico':
      return {
        id: 'diagnostico',
        kind: 'diagnostico',
        label: 'Diagnóstico',
        subtitle: 'Formulações Contextual-Funcionais e Decisão de Trilha: PDP exclusivo ou PME + PDP',
        phase: 3,
        toolId: 'psidiagnostic-pro',
        toolLabel: 'Psidiagnostic Pro',
        status: 'pending',
        manualStatusOverride: null,
        syncedCount: 0,
        keyFindings: '',
        clinicalNotes: '',
      };
    case 'pdp':
      return {
        id: 'pdp',
        kind: 'pdp',
        label: 'PDP',
        subtitle: 'Plano de Desenvolvimento Pessoal — Trilha estruturada de treinamento das Habilidades Psicológicas',
        phase: 4,
        toolId: 'biblioteca-avaliacao',
        toolLabel: 'Acompanhamento PDP (PsicoMetrik / THP)',
        status: 'pending',
        manualStatusOverride: null,
        syncedCount: 0,
        keyFindings: '',
        clinicalNotes: '',
      };
    case 'pme':
    default:
      return {
        id: 'pme',
        kind: 'pme',
        label: 'PME',
        subtitle: 'Plano de Manejo de Estressores — Estabilização ambiental e redução de estressores em conjunto com o PDP',
        phase: 4,
        toolId: 'biblioteca-avaliacao',
        toolLabel: 'Acompanhamento PME+PDP (PsicoMetrik)',
        status: 'pending',
        manualStatusOverride: null,
        syncedCount: 0,
        keyFindings: '',
        clinicalNotes: '',
      };
  }
}

export function createEmptyThpAssessment(
  patientId: string,
  settings: { professionalName: string; professionalCRP: string }
): ThpEcosystemAssessment {
  const orderedIds = buildOrderedStepIds(0);
  const steps: Record<string, ThpStepRecord> = {};
  orderedIds.forEach((id) => {
    steps[id] = createDefaultStepRecord(id);
  });

  const now = new Date().toISOString();
  return {
    id: `thp_eco_${Date.now()}`,
    patientId,
    patientInfo: {
      id: patientId,
      name: 'Paciente em Acompanhamento',
      age: '',
      psychologistName: settings.professionalName,
      crp: settings.professionalCRP,
    },
    createdAt: now,
    updatedAt: now,
    extraRidCount: 0,
    steps,
    diagnosticGate: {
      pathway: 'indefinido',
      primaryHypothesis: '',
      stressorLoadLevel: 'moderado',
      stressorJustification: '',
      targetHps: [],
    },
    synthesisNotes: '',
    isSimulation: false,
  };
}

export function computeThpProgress(assessment: ThpEcosystemAssessment) {
  const orderedIds = buildOrderedStepIds(assessment.extraRidCount || 0);
  const pathway = assessment.diagnosticGate?.pathway || 'indefinido';

  // If pathway is strictly 'pdp', PME is marked optional and not required for 100% completion
  const activeStepIds = orderedIds.filter((id) => !(id === 'pme' && pathway === 'pdp'));
  const completedCount = activeStepIds.filter((id) => assessment.steps[id]?.status === 'completed').length;
  const inProgressCount = activeStepIds.filter((id) => assessment.steps[id]?.status === 'in_progress').length;
  const totalCount = activeStepIds.length;
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return {
    orderedIds,
    activeStepIds,
    completedCount,
    inProgressCount,
    totalCount,
    percentage,
  };
}
