import {
  Phq9Application,
  Gad7Application,
  Bdi2Application,
  EbadepApplication,
  WhodasData,
  WhodasDomainResult,
  TdmEcosystemAssessment,
  TdmEvaluationStage,
  StageStatus,
  CssrsData
} from '../types';
import { BDI2_QUESTIONS } from '../data/bdi2Data';
import { WHODAS_DOMAINS, WHODAS_ITEMS } from '../data/whodasData';

// ==========================================
// 1. PHQ-9 / PHQ-2 (100% DETERMINÍSTICO)
// ==========================================
export function scorePhq9(answers: Record<number, number>): {
  totalScore: number;
  phq2Score: number;
  intensityBand: Phq9Application['intensityBand'];
  item9Positive: boolean;
  answeredCount: number;
} {
  let totalScore = 0;
  let answeredCount = 0;
  for (let i = 1; i <= 9; i++) {
    if (typeof answers[i] === 'number') {
      totalScore += answers[i];
      answeredCount++;
    }
  }
  const phq2Score = (answers[1] ?? 0) + (answers[2] ?? 0);
  const item9Positive = (answers[9] ?? 0) > 0;

  let intensityBand: Phq9Application['intensityBand'] = 'Mínima';
  if (totalScore >= 20) intensityBand = 'Grave';
  else if (totalScore >= 15) intensityBand = 'Moderadamente grave';
  else if (totalScore >= 10) intensityBand = 'Moderada';
  else if (totalScore >= 5) intensityBand = 'Leve';

  return { totalScore, phq2Score, intensityBand, item9Positive, answeredCount };
}

// ==========================================
// 2. GAD-7 (100% DETERMINÍSTICO)
// ==========================================
export function scoreGad7(answers: Record<number, number>): {
  totalScore: number;
  intensityBand: Gad7Application['intensityBand'];
  answeredCount: number;
} {
  let totalScore = 0;
  let answeredCount = 0;
  for (let i = 1; i <= 7; i++) {
    if (typeof answers[i] === 'number') {
      totalScore += answers[i];
      answeredCount++;
    }
  }
  let intensityBand: Gad7Application['intensityBand'] = 'Mínima';
  if (totalScore >= 15) intensityBand = 'Grave';
  else if (totalScore >= 10) intensityBand = 'Moderada';
  else if (totalScore >= 5) intensityBand = 'Leve';

  return { totalScore, intensityBand, answeredCount };
}

// ==========================================
// 3. BDI-II (100% DETERMINÍSTICO — 21 ITENS)
// ==========================================
export function scoreBdi2(answers: Record<number, string>): {
  totalScore: number;
  intensityBand: Bdi2Application['intensityBand'];
  item9Score: number;
  answeredCount: number;
} {
  let totalScore = 0;
  let answeredCount = 0;
  let item9Score = 0;

  for (const q of BDI2_QUESTIONS) {
    const code = answers[q.id];
    if (code !== undefined && code !== '') {
      const opt = q.options.find(o => o.code === code);
      const val = opt ? opt.score : Number(code.replace(/[ab]/i, '')) || 0;
      totalScore += val;
      answeredCount++;
      if (q.id === 9) item9Score = val;
    }
  }

  // Faixas convencionais brasileiras (Gorenstein et al., 2011)
  let intensityBand: Bdi2Application['intensityBand'] = 'Mínima';
  if (totalScore >= 29) intensityBand = 'Grave';
  else if (totalScore >= 20) intensityBand = 'Moderada';
  else if (totalScore >= 14) intensityBand = 'Leve';

  return { totalScore, intensityBand, item9Score, answeredCount };
}

// ==========================================
// 4. EBADEP-A (100% DETERMINÍSTICO — 45 ITENS)
// ==========================================
export function scoreEbadep(answers: Record<number, number>): {
  rawScore: number;
  referenceBand: EbadepApplication['referenceBand'];
  item29Score: number;
  answeredCount: number;
} {
  let rawScore = 0;
  let answeredCount = 0;
  for (let i = 1; i <= 45; i++) {
    if (typeof answers[i] === 'number') {
      rawScore += answers[i];
      answeredCount++;
    }
  }
  const item29Score = answers[29] ?? 0;

  let referenceBand: EbadepApplication['referenceBand'] = 'Mínima / Sem sintomatologia';
  if (rawScore >= 111) referenceBand = 'Severa';
  else if (rawScore >= 77) referenceBand = 'Moderada';
  else if (rawScore >= 60) referenceBand = 'Leve';

  return { rawScore, referenceBand, item29Score, answeredCount };
}

// ==========================================
// 5. WHODAS 2.0 (36 ITENS — SIMPLES E 0–100)
// ==========================================
export function scoreWhodas(
  answers: Record<string, number>,
  worksOrStudies: boolean
): {
  domains: Record<string, WhodasDomainResult>;
  totalSimpleScore: number;
  globalScore0to100: number;
  answeredTotal: number;
  expectedTotal: number;
} {
  const activeItems = WHODAS_ITEMS.filter(item => worksOrStudies || !item.workOnly);
  const domains: Record<string, WhodasDomainResult> = {};

  let totalSimpleScore = 0;
  let answeredTotal = 0;

  for (const dom of WHODAS_DOMAINS) {
    const domItems = activeItems.filter(i => i.domainId === dom.id);
    let simpleSum = 0;
    let answeredCount = 0;
    for (const item of domItems) {
      const val = answers[item.id];
      if (typeof val === 'number' && val >= 1 && val <= 5) {
        simpleSum += val;
        answeredCount++;
      }
    }
    // Conversão métrica 0–100 baseada nos itens respondidos (1=0%, 5=100%)
    const score0to100 =
      answeredCount > 0
        ? Math.round(((simpleSum - answeredCount) / (answeredCount * 4)) * 1000) / 10
        : 0;

    domains[dom.id] = {
      domainId: dom.id,
      name: dom.title,
      answeredCount,
      totalItems: domItems.length,
      simpleSum,
      score0to100
    };

    totalSimpleScore += simpleSum;
    answeredTotal += answeredCount;
  }

  const globalScore0to100 =
    answeredTotal > 0
      ? Math.round(((totalSimpleScore - answeredTotal) / (answeredTotal * 4)) * 1000) / 10
      : 0;

  return {
    domains,
    totalSimpleScore,
    globalScore0to100,
    answeredTotal,
    expectedTotal: activeItems.length
  };
}

// ==========================================
// 6. C-SSRS SUMMARY (SEM "SCORING AUTOMÁTICO DE RISCO" — NICE NG225)
// ==========================================
export function summarizeCssrs(cssrs?: CssrsData): {
  anyLifetimeIdeation: boolean;
  anyRecentIdeation: boolean;
  highestRecentIdeationType: number;
  anyLifetimeBehavior: boolean;
  anyRecentBehavior: boolean;
  requiresImmediateClinicalAttention: boolean;
} {
  if (!cssrs) {
    return {
      anyLifetimeIdeation: false,
      anyRecentIdeation: false,
      highestRecentIdeationType: 0,
      anyLifetimeBehavior: false,
      anyRecentBehavior: false,
      requiresImmediateClinicalAttention: false
    };
  }
  const id = cssrs?.ideation;
  const bh = cssrs?.behavior;

  const anyLifetimeIdeation = Boolean(
    id?.q1WishToBeDead?.lifetime ||
      id?.q2NonSpecificActive?.lifetime ||
      id?.q3ActiveWithMethodNoIntent?.lifetime ||
      id?.q4ActiveWithIntentNoPlan?.lifetime ||
      id?.q5ActiveWithPlanAndIntent?.lifetime
  );

  const anyRecentIdeation = Boolean(
    id?.q1WishToBeDead?.recent ||
      id?.q2NonSpecificActive?.recent ||
      id?.q3ActiveWithMethodNoIntent?.recent ||
      id?.q4ActiveWithIntentNoPlan?.recent ||
      id?.q5ActiveWithPlanAndIntent?.recent
  );

  let highestRecentIdeationType = 0;
  if (id?.q5ActiveWithPlanAndIntent?.recent) highestRecentIdeationType = 5;
  else if (id?.q4ActiveWithIntentNoPlan?.recent) highestRecentIdeationType = 4;
  else if (id?.q3ActiveWithMethodNoIntent?.recent) highestRecentIdeationType = 3;
  else if (id?.q2NonSpecificActive?.recent) highestRecentIdeationType = 2;
  else if (id?.q1WishToBeDead?.recent) highestRecentIdeationType = 1;

  const anyLifetimeBehavior = Boolean(
    bh?.actualAttempt?.lifetime ||
      bh?.interruptedAttempt?.lifetime ||
      bh?.abortedAttempt?.lifetime ||
      bh?.preparatoryActs?.lifetime ||
      bh?.suicidalBehaviorPresent?.lifetime
  );

  const anyRecentBehavior = Boolean(
    bh?.actualAttempt?.recent ||
      bh?.interruptedAttempt?.recent ||
      bh?.abortedAttempt?.recent ||
      bh?.preparatoryActs?.recent ||
      bh?.suicidalBehaviorPresent?.recent
  );

  const requiresImmediateClinicalAttention =
    highestRecentIdeationType >= 3 || anyRecentBehavior;

  return {
    anyLifetimeIdeation,
    anyRecentIdeation,
    highestRecentIdeationType,
    anyLifetimeBehavior,
    anyRecentBehavior,
    requiresImmediateClinicalAttention
  };
}

// ==========================================
// 7. AGREGADOR DSM-5-TR & LACUNAS CLÍNICAS
// ==========================================
export function evaluateTdmClinicalSynthesis(assessment: TdmEcosystemAssessment) {
  const criteria = Object.values(assessment.interviewData?.criteriaA || {});
  const presentCount = criteria.filter(c => c.status === 'presente').length;
  const uninvestigatedCriteriaCount = criteria.filter(c => c.status === 'nao_investigado').length;
  const corePresent = Boolean(
    assessment.interviewData?.criteriaA?.A1?.status === 'presente' ||
      assessment.interviewData?.criteriaA?.A2?.status === 'presente'
  );
  const twoWeeksMet = assessment.interviewData?.mesmoPeriodoDuasSemanas === 'presente';
  const impairmentMet = assessment.interviewData?.sofrimentoOuPrejuizoClinico === 'presente';

  const bipolarGate = assessment.diferenciaisData?.bipolarityGate;
  const bipolarInvestigated = Boolean(
    bipolarGate?.investigada && bipolarGate?.status !== 'nao_investigado'
  );
  const bipolarSuspected =
    bipolarGate?.status === 'hipotese_ativa' || bipolarGate?.status === 'comorbidade_provavel';

  const pendingSafetyAlerts = (assessment.safetyData?.alerts || []).filter(
    a => a.status !== 'revisado_resolvido'
  );
  const cssrsSummary = summarizeCssrs(assessment.safetyData?.cssrs);

  const latestPhq9 = assessment.phq9Data?.applications?.length
    ? assessment.phq9Data.applications[assessment.phq9Data.applications.length - 1]
    : undefined;

  const missingGaps: string[] = [];
  if (!latestPhq9) missingGaps.push('PHQ-9 ainda não aplicado');
  if (uninvestigatedCriteriaCount > 0)
    missingGaps.push(`${uninvestigatedCriteriaCount} critério(s) A do DSM-5-TR ainda não investigado(s)`);
  if (!bipolarInvestigated)
    missingGaps.push('Histórico longitudinal de mania/hipomania (bipolaridade) ainda NÃO investigado');
  if (!assessment.safetyData?.completedAt && !assessment.safetyData?.cssrs?.evaluatedAt)
    missingGaps.push('Avaliação direta de segurança clínica (C-SSRS) ainda não registrada');

  return {
    presentCount,
    uninvestigatedCriteriaCount,
    corePresent,
    twoWeeksMet,
    impairmentMet,
    meetsSymptomThresholdA: presentCount >= 5 && corePresent && twoWeeksMet,
    bipolarInvestigated,
    bipolarSuspected,
    pendingSafetyAlerts,
    cssrsSummary,
    latestPhq9,
    missingGaps
  };
}

// ==========================================
// 8. STATUS DAS ETAPAS DO STEPPER
// ==========================================
export function computeTdmStageStatuses(
  assessment: TdmEcosystemAssessment
): Record<TdmEvaluationStage, StageStatus> {
  const s: Record<TdmEvaluationStage, StageStatus> = {
    overview: 'in_progress',
    anamnese: 'pending',
    phq9: 'pending',
    entrevista: 'pending',
    seguranca: 'pending',
    diferenciais: 'pending',
    funcionamento: 'pending',
    psicometria: 'pending',
    acompanhamento: 'pending',
    laudo: 'pending'
  };

  // Anamnese
  const anam = assessment.anamneseData;
  if (anam?.queixaPrincipal?.trim() && anam?.inicioEMudancaBaseline?.trim()) {
    s.anamnese = 'completed';
  } else if (anam?.queixaPrincipal?.trim() || anam?.motivoProcuraAgora?.trim()) {
    s.anamnese = 'in_progress';
  }

  // PHQ-9
  const phqApps = assessment.phq9Data?.applications || [];
  if (phqApps.length > 0) s.phq9 = 'completed';

  // Entrevista DSM-5-TR
  const criteria = Object.values(assessment.interviewData?.criteriaA || {});
  const evaluatedCriteria = criteria.filter(c => c.status !== 'nao_investigado').length;
  if (evaluatedCriteria === 9 && assessment.interviewData?.mesmoPeriodoDuasSemanas !== 'nao_investigado') {
    s.entrevista = 'completed';
  } else if (evaluatedCriteria > 0 || assessment.interviewData?.sinteseEntrevista?.trim()) {
    s.entrevista = 'in_progress';
  }

  // Segurança
  const saf = assessment.safetyData;
  const hasCssrs = Boolean(
    typeof saf?.cssrs?.ideation?.q1WishToBeDead?.lifetime === 'boolean' ||
      typeof saf?.cssrs?.ideation?.q1WishToBeDead?.recent === 'boolean' ||
      saf?.cssrs?.evaluatedAt
  );
  if (hasCssrs && (saf?.formulacaoClinica?.ideacaoAtualEIntencao?.trim() || saf?.completedAt)) {
    s.seguranca = 'completed';
  } else if (hasCssrs || (saf?.alerts && saf.alerts.length > 0)) {
    s.seguranca = 'in_progress';
  }

  // Diferenciais
  const dif = assessment.diferenciaisData;
  if (dif?.bipolarityGate?.investigada && dif?.bipolarityGate?.status !== 'nao_investigado') {
    const anyOther = Object.values(dif.items || {}).some(i => i.status !== 'nao_investigado');
    s.diferenciais = anyOther ? 'completed' : 'in_progress';
  } else if (dif && Object.values(dif.items || {}).some(i => i.status !== 'nao_investigado')) {
    s.diferenciais = 'in_progress';
  }

  // Funcionamento
  const func = assessment.functioningData;
  const hasFuncInterview = Boolean(
    func?.entrevistaFuncional?.trabalhoOuEstudos?.trim() ||
      func?.entrevistaFuncional?.autocuidadoEAlimentacao?.trim() ||
      func?.entrevistaFuncional?.relacionamentosEVidaSocial?.trim()
  );
  const hasWhodas = Boolean(func?.whodas && Object.keys(func.whodas.answers || {}).length >= 12);
  if (hasFuncInterview || hasWhodas) {
    s.funcionamento = hasFuncInterview && (hasWhodas || (func?.goals?.length || 0) > 0) ? 'completed' : 'in_progress';
  }

  // Psicometria Complementar
  const psy = assessment.psychometricsData;
  const totalPsy =
    (psy?.bdi2Applications?.length || 0) +
    (psy?.ebadepApplications?.length || 0) +
    (psy?.gad7Applications?.length || 0);
  if (totalPsy > 0) s.psicometria = 'completed';

  // Acompanhamento Longitudinal
  const long = assessment.longitudinalData;
  if ((long?.reviews?.length || 0) > 0 || (long?.diaryEntries?.length || 0) > 0 || phqApps.length >= 2) {
    s.acompanhamento = (long?.reviews?.length || 0) > 0 ? 'completed' : 'in_progress';
  }

  // Documentação / Laudo
  const laudo = assessment.laudoData;
  if (laudo?.humanReviewed && (laudo.laudoText?.trim() || laudo.devolutivaText?.trim() || laudo.prontuarioText?.trim())) {
    s.laudo = 'completed';
  } else if (laudo?.conclusaoClinicaHumana?.trim() || laudo?.laudoText?.trim()) {
    s.laudo = 'in_progress';
  }

  const doneCount = Object.entries(s).filter(([k, v]) => k !== 'overview' && v === 'completed').length;
  s.overview = doneCount >= 5 ? 'completed' : 'in_progress';

  return s;
}
