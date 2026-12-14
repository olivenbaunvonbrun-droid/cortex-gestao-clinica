/**
 * Formatadores Psicométricos Determinísticos para IA (YSQ-S3, IHS-Del-Prette, IHP-PR).
 *
 * Objetivo clínico crítico:
 * Garantir 100% de fidelidade à polaridade das respostas do paciente (incluindo os 19 itens
 * invertidos do IHS), separando explicitamente o que o paciente CONFIRMOU do que o paciente
 * NEGOU/REJEITOU, impedindo que a IA inverta respostas negativas em afirmações nos relatórios.
 */

import {
  YSQ_QUESTIONS,
  SCHEMA_DETAILS,
  FREQUENCY_LABELS as YSQ_LABELS,
  Frequency as YsqFrequency
} from '../components/YsqSmartAi/types';

import {
  IHS_QUESTIONS,
  FREQUENCY_LABELS as IHS_LABELS,
  Frequency as IhsFrequency
} from '../components/IhsDigital/types';

import {
  IHP_QUESTIONS,
  HP_DETAILS,
  FREQUENCY_LABELS as IHP_LABELS,
  Frequency as IhpFrequency
} from '../components/IhpPrDigital/types';

import { calculateAssessment as calculateIhpAssessment } from '../components/IhpPrDigital/lib/scoring';

// ============================================================================
// 1. YSQ-S3 (Young Schema Questionnaire — 90 itens, escala 1 a 6)
// ============================================================================
export function formatYsqForAi(answers: Record<number, number | YsqFrequency>): {
  activeSchemasText: string;
  answersText: string;
} {
  const schemaSums: Record<string, number> = {};
  const schemaCounts: Record<string, number> = {};

  YSQ_QUESTIONS.forEach(q => {
    const raw = answers[q.id];
    if (raw === undefined || raw === null) return;
    const val = Number(raw);
    schemaSums[q.schemaKey] = (schemaSums[q.schemaKey] || 0) + val;
    schemaCounts[q.schemaKey] = (schemaCounts[q.schemaKey] || 0) + 1;
  });

  const allSchemas = Object.entries(SCHEMA_DETAILS).map(([key, info]) => {
    const count = schemaCounts[key] || 0;
    const score = count > 0 ? schemaSums[key] / count : 0;
    return { key, name: info.name, domain: info.domain, score, answered: count };
  });

  const highSchemas = allSchemas.filter(s => s.answered > 0 && s.score >= 4.0).sort((a, b) => b.score - a.score);
  const moderateSchemas = allSchemas.filter(s => s.answered > 0 && s.score >= 3.0 && s.score < 4.0).sort((a, b) => b.score - a.score);
  const lowSchemas = allSchemas.filter(s => s.answered > 0 && s.score < 3.0).sort((a, b) => a.score - b.score);

  const activeSchemasText = [
    '=== TABELA COMPLETA DOS 18 ESQUEMAS (ESCALA 1.0 a 6.0) ===',
    '1) ESQUEMAS CLINICAMENTE ATIVADOS (Média >= 4.0 — CONFIRMADOS):',
    highSchemas.length > 0
      ? highSchemas.map(s => `   - [ATIVO] ${s.name} (${s.domain}): ${s.score.toFixed(2)} / 6.0`).join('\n')
      : '   - Nenhum esquema atingiu ativação alta (Média >= 4.0).',
    '',
    '2) ESQUEMAS MODERADOS / LIMÍTROFES (Média 3.0 a 3.99):',
    moderateSchemas.length > 0
      ? moderateSchemas.map(s => `   - [MODERADO] ${s.name} (${s.domain}): ${s.score.toFixed(2)} / 6.0`).join('\n')
      : '   - Nenhum esquema na faixa moderada.',
    '',
    '3) ESQUEMAS NÃO ATIVADOS / REJEITADOS (Média < 3.0 — PROIBIDO RELATAR COMO ATIVOS):',
    lowSchemas.length > 0
      ? lowSchemas.map(s => `   - [AUSENTE/BAIXO] ${s.name} (${s.domain}): ${s.score.toFixed(2)} / 6.0`).join('\n')
      : '   - Nenhum esquema nesta faixa.'
  ].join('\n');

  const endorsed: string[] = [];
  const mild: string[] = [];
  const denied: string[] = [];

  YSQ_QUESTIONS.forEach(q => {
    const raw = answers[q.id];
    if (raw === undefined || raw === null) return;
    const val = Number(raw) as YsqFrequency;
    const label = YSQ_LABELS[val] || String(val);
    const schemaName = SCHEMA_DETAILS[q.schemaKey]?.name || q.schemaKey;
    const line = `- Item ${q.id} [${schemaName}] | Nota ${val}/6 ("${label}"): "${q.text}"`;

    if (val >= 4) endorsed.push(line);
    else if (val === 3) mild.push(line);
    else denied.push(line);
  });

  const answersText = [
    'LEGENDA OFICIAL DA ESCALA YSQ-S3 (1 a 6):',
    '1 = Completamente falso sobre mim (NEGADO) | 2 = Na maior parte falso sobre mim (NEGADO) | 3 = Ligeiramente verdadeiro | 4 = Moderadamente verdadeiro (CONFIRMADO) | 5 = Na maior parte verdadeiro (CONFIRMADO) | 6 = Descreve-me perfeitamente (FORTEMENTE CONFIRMADO)',
    '',
    `>>> ITENS CONFIRMADOS / ENDOSADOS PELO PACIENTE (Notas 4, 5 ou 6 — Total: ${endorsed.length}):`,
    endorsed.length > 0 ? endorsed.join('\n') : '(Nenhum item confirmado com nota 4, 5 ou 6.)',
    '',
    `>>> ITENS PARCIALMENTE ENDOSADOS (Nota 3 — Total: ${mild.length}):`,
    mild.length > 0 ? mild.join('\n') : '(Nenhum item com nota 3.)',
    '',
    `>>> ITENS NEGADOS / REJEITADOS PELO PACIENTE (Notas 1 ou 2 — Total: ${denied.length}) [ATENÇÃO: O PACIENTE DISSE QUE ESTAS AFIRMAÇÕES SÃO FALSAS SOBRE ELE — NUNCA CITAR COMO SINTOMAS PRESENTES]:`,
    denied.length > 0 ? denied.join('\n') : '(Nenhum item negado.)'
  ].join('\n');

  return { activeSchemasText, answersText };
}

// ============================================================================
// 2. IHS-Del-Prette (42 itens, escala A a E, com 19 itens INVERTIDOS)
// ============================================================================
export const IHS_INVERTED_ITEMS = new Set<number>([
  2, 8, 9, 13, 17, 18, 19, 22, 23, 24, 25, 26, 33, 34, 36, 37, 39, 41, 42
]);

export const IHS_FACTOR_MAP: Array<{ name: string; items: number[] }> = [
  { name: 'Fator 1: Enfrentamento e autoafirmação com risco', items: [15, 18, 21, 27, 30, 31, 33, 34, 38, 40] },
  { name: 'Fator 2: Autoafirmação na expressão de sentimento positivo', items: [3, 6, 10, 20, 28, 32, 35] },
  { name: 'Fator 3: Conversação e desenvoltura social', items: [1, 4, 5, 7, 11, 12, 14, 16, 29, 39] },
  { name: 'Fator 4: Autoexposição a desconhecidos e falar em público', items: [9, 13, 19, 23, 26, 36, 37] },
  { name: 'Fator 5: Autocontrole da agressividade / passividade', items: [2, 8, 17, 22, 24, 25, 41, 42] }
];

const IHS_SCORE_MAP: Record<string, number> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  E: 4
};

export function scoreIhsItem(id: number, freq: IhsFrequency | string): { rawScore: number; adjustedScore: number; isInverted: boolean } {
  const rawScore = IHS_SCORE_MAP[String(freq).toUpperCase()] ?? 0;
  const isInverted = IHS_INVERTED_ITEMS.has(id);
  const adjustedScore = isInverted ? 4 - rawScore : rawScore;
  return { rawScore, adjustedScore, isInverted };
}

export function formatIhsForAi(answers: Record<number, IhsFrequency | string>): string {
  const factorLines = IHS_FACTOR_MAP.map(f => {
    let sum = 0;
    let answered = 0;
    f.items.forEach(id => {
      const ans = answers[id];
      if (ans) {
        sum += scoreIhsItem(id, ans).adjustedScore;
        answered++;
      }
    });
    const pct = answered > 0 ? Math.round((sum / (answered * 4)) * 100) : 0;
    const status = pct >= 70 ? 'BOM REPERTÓRIO / FORÇA' : pct >= 50 ? 'REPERTÓRIO MÉDIO' : 'DÉFICIT / ALVO DE TREINO';
    return `- ${f.name}: ${pct}% (${sum}/${answered * 4} pts ajustados) => [${status}]`;
  });

  const strengths: string[] = [];
  const regular: string[] = [];
  const deficits: string[] = [];

  IHS_QUESTIONS.forEach(q => {
    const ans = answers[q.id];
    if (!ans) return;
    const freq = String(ans).toUpperCase() as IhsFrequency;
    const label = IHS_LABELS[freq] || freq;
    const { adjustedScore, isInverted } = scoreIhsItem(q.id, freq);

    const interpretation = isInverted
      ? adjustedScore >= 3
        ? 'ITEM INVERTIDO: Paciente NEGOU esta dificuldade/evitação => REPERTÓRIO SAUDÁVEL (FORÇA)'
        : adjustedScore <= 1
          ? 'ITEM INVERTIDO: Paciente CONFIRMOU esta dificuldade/evitação => DÉFICIT'
          : 'ITEM INVERTIDO: Dificuldade ocorre com regular frequência (INTERMEDIÁRIO)'
      : adjustedScore >= 3
        ? 'ITEM DIRETO: Paciente CONFIRMOU realizar esta habilidade frequentemente => REPERTÓRIO SAUDÁVEL (FORÇA)'
        : adjustedScore <= 1
          ? 'ITEM DIRETO: Paciente NEGOU realizar esta habilidade (raramente/nunca) => DÉFICIT'
          : 'ITEM DIRETO: Habilidade ocorre com regular frequência (INTERMEDIÁRIO)';

    const line = `- Item ${q.id} | Resposta ${freq} ("${label}") | Escore de Habilidade: ${adjustedScore}/4 | ${interpretation} | Enunciado: "${q.text}"`;

    if (adjustedScore >= 3) strengths.push(line);
    else if (adjustedScore <= 1) deficits.push(line);
    else regular.push(line);
  });

  return [
    'LEGENDA OFICIAL DA ESCALA IHS-Del-Prette (A a E):',
    'A = Nunca ou Raramente (0-2 em 10) | B = Com Pouca Frequência (3-4 em 10) | C = Com Regular Frequência (4-6 em 10) | D = Muito Frequentemente (6-8 em 10) | E = Sempre ou Quase Sempre (8-10 em 10).',
    'ATENÇÃO CRÍTICA À INVERSÃO: 19 itens do IHS são INVERTIDOS (descrevem dificuldade, esquiva ou passividade). Nesses itens, responder A ou B significa que o paciente NEGOU a dificuldade (FORÇA — escore 4 ou 3/4), enquanto responder D ou E significa que CONFIRMOU a dificuldade (DÉFICIT — escore 1 ou 0/4).',
    '',
    '=== ESCORES QUANTITATIVOS POR FATOR (JÁ CORRIGIDOS COM INVERSÃO) ===',
    ...factorLines,
    '',
    `>>> DÉFICITS / DIFICULDADES REAIS DO PACIENTE (Escore de Habilidade 0/4 ou 1/4 — Total: ${deficits.length}):`,
    deficits.length > 0 ? deficits.join('\n') : '(Nenhum déficit acentuado identificado nos itens individuais.)',
    '',
    `>>> ITENS INTERMEDIÁRIOS (Escore de Habilidade 2/4 — Total: ${regular.length}):`,
    regular.length > 0 ? regular.join('\n') : '(Nenhum item intermediário.)',
    '',
    `>>> FORÇAS / HABILIDADES PRESERVADAS (Escore de Habilidade 3/4 ou 4/4 — Total: ${strengths.length}) [PROIBIDO RELATAR ESTES ITENS COMO DÉFICITS OU DIFICULDADES]:`,
    strengths.length > 0 ? strengths.join('\n') : '(Nenhum item na faixa de força.)'
  ].join('\n');
}

// ============================================================================
// 3. IHP-PR (172 itens, escala 1 a 5 — todos itens diretos de habilidade)
// ============================================================================
export function formatIhpForAi(answers: Record<number, number | IhpFrequency>): {
  quantitativeSummary: string;
  rawAnswersSummary: string;
} {
  const numericAnswers: Record<number, number> = {};
  Object.entries(answers).forEach(([k, v]) => {
    numericAnswers[Number(k)] = Number(v);
  });

  const { subscales, qip } = calculateIhpAssessment(numericAnswers);

  const quantitativeSummary = [
    '=== RESUMO QUANTITATIVO OFICIAL IHP-PR ===',
    ...Object.entries(subscales).map(([, res]) => {
      const pct = Math.round((res.score / res.maxScore) * 100);
      return `- ${res.name}: ${res.score} / ${res.maxScore} (${pct}%) — Classificação: ${res.classification}`;
    }),
    `- ${qip.name}: ${qip.score} / ${qip.maxScore} (${Math.round((qip.score / qip.maxScore) * 100)}%) — Classificação Geral: ${qip.classification}`
  ].join('\n');

  const strengths: string[] = [];
  const regular: string[] = [];
  const deficits: string[] = [];

  IHP_QUESTIONS.forEach(q => {
    const raw = numericAnswers[q.id];
    if (!raw) return;
    const val = raw as IhpFrequency;
    const label = IHP_LABELS[val] || String(val);
    const dim = HP_DETAILS[q.categoryKey]?.name || q.categoryKey;
    const line = `- Item ${q.id} [${dim}] | Nota ${val}/5 ("${label}"): "${q.text}"`;

    if (val >= 4) strengths.push(line);
    else if (val <= 2) deficits.push(line);
    else regular.push(line);
  });

  const rawAnswersSummary = [
    'LEGENDA OFICIAL DA ESCALA IHP-PR (1 a 5 — TODOS OS 172 ITENS SÃO AFIRMAÇÕES DE HABILIDADE SAUDÁVEL):',
    '1 = Nunca ou quase nunca descreve meu comportamento (NEGADO => DÉFICIT) | 2 = Pouco descreve (NEGADO => DÉFICIT) | 3 = Regularmente descreve | 4 = Muito descreve (CONFIRMADO => FORÇA) | 5 = Sempre ou quase sempre descreve (CONFIRMADO => FORÇA).',
    '',
    `>>> ITENS NEGADOS PELO PACIENTE / DÉFICITS (Notas 1 ou 2 — Total: ${deficits.length}) [O PACIENTE DECLAROU QUE NÃO APRESENTA ESTES COMPORTAMENTOS — PROIBIDO RELATAR COMO QUALIDADES PRESENTES]:`,
    deficits.length > 0 ? deficits.join('\n') : '(Nenhum item negado com nota 1 ou 2.)',
    '',
    `>>> ITENS REGULARES (Nota 3 — Total: ${regular.length}):`,
    regular.length > 0 ? regular.join('\n') : '(Nenhum item regular.)',
    '',
    `>>> ITENS CONFIRMADOS PELO PACIENTE / FORÇAS (Notas 4 ou 5 — Total: ${strengths.length}) [O PACIENTE DECLAROU QUE APRESENTA ESTES COMPORTAMENTOS — PROIBIDO RELATAR COMO DÉFICITS]:`,
    strengths.length > 0 ? strengths.join('\n') : '(Nenhum item confirmado com nota 4 ou 5.)'
  ].join('\n');

  return { quantitativeSummary, rawAnswersSummary };
}
