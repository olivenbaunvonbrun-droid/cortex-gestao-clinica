export type TdmEvaluationStage =
  | 'overview'
  | 'anamnese'
  | 'phq9'
  | 'entrevista'
  | 'seguranca'
  | 'diferenciais'
  | 'funcionamento'
  | 'psicometria'
  | 'acompanhamento'
  | 'laudo';

export type StageStatus = 'pending' | 'in_progress' | 'completed';

export interface TdmPatientInfo {
  id: string;
  name: string;
  age: string;
  birthDate?: string;
  gender?: string;
  education?: string;
  profession?: string;
  maritalStatus?: string;
  phone?: string;
  psychologistName: string;
  crp: string;
}

// ==========================================
// 1. ACOLHIMENTO & ANAMNESE TDM
// ==========================================
export interface TdmAnamneseData {
  queixaPrincipal: string;
  motivoProcuraAgora: string;
  inicioEMudancaBaseline: string;
  episodiosAnterioresERecuperacao: string;
  tratamentosAnteriores: {
    fezTratamento: boolean;
    psicoterapiaOuFarmacologia: string;
    beneficios: string;
    efeitosAdversos: string;
    interrupcoes: string;
  };
  medicamentosESubstancias: {
    medicacoesAtuais: string;
    alcoolEOutrasSubstancias: string;
  };
  saudeFisicaESono: {
    sono: string;
    alimentacaoEPeso: string;
    dorECondicoesMedicas: string;
  };
  contextoPsicossocial: {
    familiarESocial: string;
    profissionalEFinanceiro: string;
    eventosRecentesPerdasViolencia: string;
    fontesDeApoio: string;
  };
  objetivosPessoais: string;
  atendimentoRemoto: {
    modalidade: 'presencial' | 'remoto' | 'hibrido';
    consentimentoInformado: boolean;
    localizacaoAtual: string;
    contatoAlternativo: string;
    pessoaDeApoioNome: string;
    pessoaDeApoioTelefone: string;
    procedimentoQuedaConexao: string;
    orientacaoUrgenciaInformada: boolean;
  };
  completedAt?: string;
}

// ==========================================
// 2. TRIAGEM E MEDIDA PRINCIPAL: PHQ-9 / PHQ-2
// ==========================================
export type Phq9FunctionalDifficulty =
  | 'nenhuma'
  | 'alguma'
  | 'muita'
  | 'extrema'
  | '';

export interface Phq9Application {
  id: string;
  date: string;
  modality: 'presencial' | 'remoto' | 'autoaplicado';
  responsible: string;
  answers: Record<number, number>; // 1..9 -> 0..3
  functionalDifficulty: Phq9FunctionalDifficulty;
  phq2Score: number; // item 1 + item 2 (0..6)
  totalScore: number; // 0..27
  intensityBand: 'Mínima' | 'Leve' | 'Moderada' | 'Moderadamente grave' | 'Grave';
  item9Positive: boolean;
  notes?: string;
}

export interface Phq9Data {
  applications: Phq9Application[];
  latestApplicationId?: string;
  completedAt?: string;
}

// ==========================================
// 3. ENTREVISTA DIAGNÓSTICA ESTRUTURADA (DSM-5-TR / REFERÊNCIA SCID-5-CV)
// ==========================================
export type CriterionStatus = 'nao_investigado' | 'presente' | 'ausente' | 'incerto';

export interface Dsm5CriterionRecord {
  id: string;
  code: string;
  title: string;
  status: CriterionStatus;
  evidencia: string;
  temporalidade: string;
  mudancaBaseline: string;
  explicacoesConcorrentes: string;
}

export interface TdmInterviewData {
  instrumentNote: 'roteiro_clinico_dsm5tr' | 'scid_5_cv_externa' | 'mini_externa';
  externalInterviewNotes?: string;
  criteriaA: Record<string, Dsm5CriterionRecord>;
  mesmoPeriodoDuasSemanas: CriterionStatus;
  sofrimentoOuPrejuizoClinico: CriterionStatus;
  sofrimentoEvidencia: string;
  exclusaoSubstanciaOuCondicaoMedica: CriterionStatus;
  exclusaoPsicotico: CriterionStatus;
  ausenciaManiaOuHipomania: CriterionStatus;
  especificadores: {
    comCaracteristicasAnsiosas: boolean;
    comCaracteristicasMelancolicas: boolean;
    comCaracteristicasAtipicas: boolean;
    comCaracteristicasMistas: boolean;
    comCaracteristicasPsicoticas: boolean;
    comInicioPeriparto: boolean;
    comPadraoSazonal: boolean;
    episodioUnicoOuRecorrente: 'nao_definido' | 'unico' | 'recorrente';
    gravidadeClinicaJulgada: 'nao_definido' | 'leve' | 'moderado' | 'grave';
  };
  exameEstadoMental: {
    aparenciaEComportamento: string;
    humorEAfeto: string;
    falaEPensamento: string;
    psicomotricidade: string;
    cognicaoEInsight: string;
  };
  sinteseEntrevista: string;
  completedAt?: string;
}

// ==========================================
// 4. SEGURANÇA CLÍNICA (C-SSRS + ALERTAS + PLANO DE SEGURANÇA)
// ==========================================
export interface CssrsPeriodBool {
  lifetime: boolean | null;
  recent: boolean | null;
  description: string;
}

export interface CssrsIntensityBlock {
  mostSevereType: number | null; // 1..5
  description: string;
  frequency: number | null; // 1..5
  duration: number | null; // 1..5
  controllability: number | null; // 0..5
  deterrents: number | null; // 0..5
  reasonsForIdeation: number | null; // 0..5
}

export interface CssrsBehaviorItem {
  lifetime: boolean | null;
  recent: boolean | null;
  lifetimeCount: string;
  recentCount: string;
  description: string;
}

export interface CssrsLethalityEntry {
  date: string;
  actualLethality: number | null; // 0..5
  potentialLethality: number | null; // 0..2 (only when actualLethality === 0)
}

export interface CssrsData {
  recentMonthsLabel: string; // default "1" or "3"
  recentYearsLabel: string; // default "1"
  ideation: {
    q1WishToBeDead: CssrsPeriodBool;
    q2NonSpecificActive: CssrsPeriodBool;
    q3ActiveWithMethodNoIntent: CssrsPeriodBool;
    q4ActiveWithIntentNoPlan: CssrsPeriodBool;
    q5ActiveWithPlanAndIntent: CssrsPeriodBool;
  };
  intensity: {
    lifetime: CssrsIntensityBlock;
    recent: CssrsIntensityBlock;
  };
  behavior: {
    actualAttempt: CssrsBehaviorItem;
    nonSuicidalSelfInjury: { lifetime: boolean | null; recent: boolean | null };
    interruptedAttempt: CssrsBehaviorItem;
    abortedAttempt: CssrsBehaviorItem;
    preparatoryActs: CssrsPeriodBool;
    suicidalBehaviorPresent: { lifetime: boolean | null; recent: boolean | null };
  };
  lethality: {
    mostRecent: CssrsLethalityEntry;
    mostLethal: CssrsLethalityEntry;
    initialFirst: CssrsLethalityEntry;
  };
  evaluatedAt?: string;
  evaluatorName?: string;
}

export interface SafetyAlertItem {
  id: string;
  createdAt: string;
  source: string; // e.g. 'PHQ-9 Item 9', 'BDI-II Item 9', 'EBADEP-A Item 29', 'C-SSRS', 'Entrevista Clínica'
  summary: string;
  responsible: string;
  reviewDeadline: string;
  status: 'pendente' | 'em_acompanhamento' | 'revisado_resolvido';
  actionTaken: string;
  resolvedAt?: string;
}

export interface CollaborativeSafetyPlan {
  sinaisDeAlerta: string;
  estrategiasInternas: string;
  pessoasELugaresDistracao: string;
  pessoasDeApoioContatos: string;
  profissionaisEServicosUrgencia: string;
  reducaoAcessoMeios: string;
  razoesParaViver: string;
  horariosMonitoramentoECombinados: string;
  updatedAt?: string;
}

export interface TdmSafetyData {
  cssrs: CssrsData;
  formulacaoClinica: {
    ideacaoAtualEIntencao: string;
    planejamentoEAcessoMeios: string;
    comportamentosRecentesEHistorico: string;
    fatoresDeProtecaoEApoio: string;
    medidasImediatasDeProtecao: string;
    interrupcaoFluxoQuestionarios: boolean;
  };
  alerts: SafetyAlertItem[];
  safetyPlan: CollaborativeSafetyPlan;
  completedAt?: string;
}

// ==========================================
// 5. DIAGNÓSTICOS DIFERENCIAIS E BIPOLARIDADE
// ==========================================
export type DifferentialStatus =
  | 'nao_investigado'
  | 'ausente'
  | 'incerto'
  | 'hipotese_ativa'
  | 'comorbidade_provavel';

export interface TdmDifferentialItem {
  id: string;
  title: string;
  category: 'bipolaridade' | 'humor' | 'psiquiatrico' | 'medico_substancia' | 'reprodutivo';
  description: string;
  keyQuestions: string;
  status: DifferentialStatus;
  notes: string;
}

export interface BipolarityGateData {
  investigada: boolean;
  status: DifferentialStatus;
  episodiosElevacaoHumorEnergia: string;
  reducaoNecessidadeSono: string;
  desinibicaoGrandiosidadeOuConsequencias: string;
  historicoFamiliarBipolaridade: string;
  observacaoClinica: string;
}

export interface TdmDiferenciaisData {
  bipolarityGate: BipolarityGateData;
  items: Record<string, TdmDifferentialItem>;
  investigacaoMedicaOrientada: string;
  conclusaoDiferencial: string;
  completedAt?: string;
}

// ==========================================
// 6. FUNCIONAMENTO & WHODAS 2.0 (36 ITENS)
// ==========================================
export interface WhodasDomainResult {
  domainId: string;
  name: string;
  answeredCount: number;
  totalItems: number;
  simpleSum: number;
  score0to100: number;
}

export interface WhodasData {
  worksOrStudies: boolean;
  answers: Record<string, number>; // e.g. 'D1.1': 1..5
  d5_9ReducedWork?: 'nao' | 'sim' | '';
  d5_10EarnedLess?: 'nao' | 'sim' | '';
  daysD5_01: string;
  daysD5_02: string;
  daysH1: string;
  daysH2: string;
  daysH3: string;
  domains: Record<string, WhodasDomainResult>;
  totalSimpleScore: number;
  globalScore0to100: number;
  externalComplexScore?: string;
  modality: 'entrevistador' | 'autoaplicado' | 'registro_externo';
  observations: string;
  completedAt?: string;
}

export interface FunctionalGoal {
  id: string;
  domain: string;
  description: string;
  status: 'em_andamento' | 'parcial' | 'alcancada';
  updatedAt: string;
}

export interface TdmFunctioningData {
  entrevistaFuncional: {
    trabalhoOuEstudos: string;
    autocuidadoEAlimentacao: string;
    relacionamentosEVidaSocial: string;
    responsabilidadesDomesticasEFinanceiras: string;
    causasConcorrentesNaoDepressivas: string;
  };
  whodas?: WhodasData;
  goals: FunctionalGoal[];
  completedAt?: string;
}

// ==========================================
// 7. PSICOMETRIA COMPLEMENTAR (BDI-II, EBADEP-A, GAD-7)
// ==========================================
export interface Bdi2Application {
  id: string;
  date: string;
  mode: 'completo' | 'registro_externo';
  modality: 'presencial' | 'remoto' | 'externo_oficial';
  answers: Record<number, string>; // 1..21 -> '0' | '1' | '2' | '3' | '1a' | '1b' | '2a' | '2b' | '3a' | '3b'
  totalScore: number; // 0..63
  intensityBand: 'Mínima' | 'Leve' | 'Moderada' | 'Grave';
  item9Score: number;
  externalNotes?: string;
}

export interface EbadepApplication {
  id: string;
  date: string;
  mode: 'completo' | 'registro_externo';
  modality: 'presencial' | 'remoto' | 'externo_oficial';
  answers: Record<number, number>; // 1..45 -> 0..3
  rawScore: number; // 0..135
  percentil: string;
  avaliacaoManual: string;
  referenceBand: 'Mínima / Sem sintomatologia' | 'Leve' | 'Moderada' | 'Severa';
  item29Score: number; // suicide ideation item
  externalNotes?: string;
}

export interface Gad7Application {
  id: string;
  date: string;
  modality: 'presencial' | 'remoto' | 'autoaplicado';
  answers: Record<number, number>; // 1..7 -> 0..3
  totalScore: number; // 0..21
  intensityBand: 'Mínima' | 'Leve' | 'Moderada' | 'Grave';
  notes?: string;
}

export interface TdmPsychometricsData {
  bdi2Applications: Bdi2Application[];
  ebadepApplications: EbadepApplication[];
  gad7Applications: Gad7Application[];
  completedAt?: string;
}

// ==========================================
// 8. ACOMPANHAMENTO LONGITUDINAL & DIÁRIO BREVE
// ==========================================
export interface BriefDiaryEntry {
  id: string;
  date: string;
  moodScore: number; // 0..10
  energyScore: number; // 0..10
  sleepHours: string;
  activitiesAndContext: string;
  medicationAdherence: string;
}

export interface FollowUpReviewEntry {
  id: string;
  date: string;
  phase: 'entrada' | 'aprofundamento' | 'devolutiva' | 'acompanhamento_inicial' | 'revisao_periodica' | 'manutencao_encerramento';
  phq9ScoreSnapshot?: number;
  safetyReviewed: boolean;
  adherenceAndSideEffects: string;
  functionalProgress: string;
  clinicalAdjustments: string;
}

export interface TdmLongitudinalData {
  diaryEntries: BriefDiaryEntry[];
  reviews: FollowUpReviewEntry[];
  nextReviewDate?: string;
  completedAt?: string;
}

// ==========================================
// 9. DOCUMENTAÇÃO CFP (PRONTUÁRIO, DEVOLUTIVA, ENCAMINHAMENTO, LAUDO)
// ==========================================
export type TdmDocumentType = 'laudo' | 'devolutiva' | 'encaminhamento' | 'prontuario';

export interface TdmLaudoData {
  activeDocType: TdmDocumentType;
  finalidade: string;
  solicitante: string;
  conclusaoClinicaHumana: string;
  incertezasELacunas: string;
  encaminhamentosEPlano: string;
  laudoText: string;
  devolutivaText: string;
  encaminhamentoText: string;
  prontuarioText: string;
  humanReviewed: boolean;
  completedAt?: string;
}

// ==========================================
// ROOT ASSESSMENT MODEL
// ==========================================
export interface TdmEcosystemAssessment {
  id: string;
  patientId: string;
  patientInfo: TdmPatientInfo;
  createdAt: string;
  updatedAt: string;
  currentStage: TdmEvaluationStage;
  stageStatuses: Record<TdmEvaluationStage, StageStatus>;

  anamneseData?: TdmAnamneseData;
  phq9Data?: Phq9Data;
  interviewData?: TdmInterviewData;
  safetyData?: TdmSafetyData;
  diferenciaisData?: TdmDiferenciaisData;
  functioningData?: TdmFunctioningData;
  psychometricsData?: TdmPsychometricsData;
  longitudinalData?: TdmLongitudinalData;
  laudoData?: TdmLaudoData;
}
