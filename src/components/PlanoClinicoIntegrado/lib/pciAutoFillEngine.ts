import { db } from '../../../lib/db';
import { PciRecord } from '../types';
import { RidEntry } from '../../RidInteligente/types';
import { Assessment as IhsAssessment, IHS_QUESTIONS } from '../../IhsDigital/types';
import { Assessment as YsqAssessment, SCHEMA_DETAILS, YSQ_QUESTIONS } from '../../YsqSmartAi/types';
import { Assessment as IhpAssessment, HP_DETAILS } from '../../IhpPrDigital/types';
import { calculateAssessment as calculateIhpAssessment } from '../../IhpPrDigital/lib/scoring';
import {
  IHS_FACTOR_MAP,
  scoreIhsItem,
} from '../../../lib/psychometricPromptFormatter';

export interface PciAutoFillSources {
  ridCount: number;
  ridDates: string[];
  hasIhs: boolean;
  ihsDate?: string;
  hasYsq: boolean;
  ysqDate?: string;
  hasIhp: boolean;
  ihpDate?: string;
}

export interface PciAutoFillFieldItem {
  key: keyof PciRecord;
  label: string;
  sourceTags: string[];
  value: string | number;
}

export interface PciAutoFillResult {
  sources: PciAutoFillSources;
  fields: Partial<Omit<PciRecord, 'id' | 'createdAt'>>;
  items: PciAutoFillFieldItem[];
}

function dedupeWithFrequency(values: string[]): string[] {
  const counts = new Map<string, number>();
  const originalCase = new Map<string, string>();
  values.forEach((v) => {
    const clean = v.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    counts.set(key, (counts.get(key) || 0) + 1);
    if (!originalCase.has(key)) originalCase.set(key, clean);
  });
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => {
      const label = originalCase.get(key) || key;
      return count > 1 ? `${label} (${count}x nos RIDs)` : label;
    });
}

function formatDateBr(isoOrStr?: string): string {
  if (!isoOrStr) return '';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(isoOrStr)) return isoOrStr;
  const d = new Date(isoOrStr);
  if (Number.isNaN(d.getTime())) return isoOrStr;
  return d.toLocaleDateString('pt-BR');
}

export async function buildPciAutoFillFromProntuario(
  patientId: string
): Promise<PciAutoFillResult> {
  const emptyResult: PciAutoFillResult = {
    sources: {
      ridCount: 0,
      ridDates: [],
      hasIhs: false,
      hasYsq: false,
      hasIhp: false,
    },
    fields: {},
    items: [],
  };

  if (!patientId) return emptyResult;

  const record = await db.prontuarios.get(patientId);
  if (!record || !Array.isArray(record.entradas)) return emptyResult;

  // Sort oldest -> newest for chronological RID numbering (RID 1, RID 2, ...)
  const sortedEntries = [...record.entradas].sort(
    (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
  );

  const rids: RidEntry[] = [];
  let latestIhs: IhsAssessment | null = null;
  let latestYsq: YsqAssessment | null = null;
  let latestIhp: IhpAssessment | null = null;

  for (const e of sortedEntries) {
    if ((e.tipo === 'rid' || e.metadata?.type === 'rid') && e.metadata?.ridData) {
      rids.push(e.metadata.ridData as RidEntry);
    }
    if ((e.tipo === 'ihs' || e.metadata?.type === 'ihs') && e.metadata?.ihsData) {
      latestIhs = e.metadata.ihsData as IhsAssessment;
    }
    if ((e.tipo === 'ysq' || e.metadata?.type === 'ysq') && e.metadata?.ysqData) {
      latestYsq = e.metadata.ysqData as YsqAssessment;
    }
    if ((e.tipo === 'ihp_pr' || e.metadata?.type === 'ihp_pr') && e.metadata?.ihpData) {
      latestIhp = e.metadata.ihpData as IhpAssessment;
    }
  }

  const sources: PciAutoFillSources = {
    ridCount: rids.length,
    ridDates: rids.map((r) => formatDateBr(r.date)).filter(Boolean),
    hasIhs: Boolean(latestIhs),
    ihsDate: latestIhs ? formatDateBr(latestIhs.createdAt) : undefined,
    hasYsq: Boolean(latestYsq),
    ysqDate: latestYsq ? formatDateBr(latestYsq.createdAt) : undefined,
    hasIhp: Boolean(latestIhp),
    ihpDate: latestIhp ? formatDateBr(latestIhp.createdAt) : undefined,
  };

  const fields: Partial<Omit<PciRecord, 'id' | 'createdAt'>> = {};
  const items: PciAutoFillFieldItem[] = [];

  const pushField = (
    key: keyof PciRecord,
    label: string,
    sourceTags: string[],
    value: string | number
  ) => {
    if (typeof value === 'string' && !value.trim()) return;
    (fields as any)[key] = value;
    items.push({ key, label, sourceTags, value });
  };

  // ============================================================================
  // 1. EXTRAÇÃO DOS RIDs (Análise Funcional + Estressores + Necessidades + Esquemas)
  // ============================================================================
  const allEstressores: string[] = [];
  const allNecessidades: string[] = [];
  const allRidEsquemas: string[] = [];
  const situacoesLines: string[] = [];
  const pensamentosLines: string[] = [];
  const emocoesLines: string[] = [];
  const emocaoIntensidades: number[] = [];
  const comportamentosLines: string[] = [];
  const conseqCpLines: string[] = [];
  const conseqLpLines: string[] = [];

  rids.forEach((rid, idx) => {
    const tag = `RID ${idx + 1}${rid.date ? ` (${formatDateBr(rid.date)})` : ''}`;
    if (rid.situacao?.trim()) situacoesLines.push(`• ${tag}: ${rid.situacao.trim()}`);
    if (Array.isArray(rid.estressores)) allEstressores.push(...rid.estressores);
    if (Array.isArray(rid.necessidade)) allNecessidades.push(...rid.necessidade);
    if (Array.isArray(rid.esquema)) allRidEsquemas.push(...rid.esquema);
    if (rid.pensamento?.trim()) pensamentosLines.push(`• ${tag}: "${rid.pensamento.trim()}"`);

    const emList =
      Array.isArray(rid.emocoes) && rid.emocoes.length > 0
        ? rid.emocoes
        : rid.emocao?.name
          ? [rid.emocao]
          : [];
    if (emList.length > 0) {
      const formatted = emList
        .map((em) => {
          if (typeof em.intensity === 'number') emocaoIntensidades.push(em.intensity);
          return `${em.name} (${em.intensity ?? 50}%)`;
        })
        .join(', ');
      emocoesLines.push(`• ${tag}: ${formatted}`);
    }

    if (rid.comportamento?.trim()) comportamentosLines.push(`• ${tag}: ${rid.comportamento.trim()}`);
    if (rid.consequenciasCurtoPrazo?.trim()) {
      conseqCpLines.push(`• ${tag}: ${rid.consequenciasCurtoPrazo.trim()}`);
    }
    if (rid.consequenciasLongoPrazo?.trim()) {
      conseqLpLines.push(`• ${tag}: ${rid.consequenciasLongoPrazo.trim()}`);
    }
  });

  if (situacoesLines.length > 0) {
    pushField('ridSituacao', 'Situação / Contexto (RIDs)', [`${rids.length} RID(s)`], situacoesLines.join('\n'));
  }

  const uniqueEstressores = dedupeWithFrequency(allEstressores);
  if (uniqueEstressores.length > 0) {
    pushField('ridEstressores', 'Estressores Ativos (RIDs)', [`${rids.length} RID(s)`], uniqueEstressores.join('; '));
  }

  if (pensamentosLines.length > 0) {
    pushField('ridPensamento', 'Pensamentos Automáticos (RIDs)', [`${rids.length} RID(s)`], pensamentosLines.join('\n'));
  }

  if (emocoesLines.length > 0) {
    pushField('ridEmocao', 'Emoções & Afetos (RIDs)', [`${rids.length} RID(s)`], emocoesLines.join('\n'));
  }

  if (emocaoIntensidades.length > 0) {
    const avgIntensity = Math.round(
      emocaoIntensidades.reduce((a, b) => a + b, 0) / emocaoIntensidades.length
    );
    pushField('ridEmocaoIntensidade', 'Intensidade Emocional Média (%)', [`${rids.length} RID(s)`], avgIntensity);
  }

  if (comportamentosLines.length > 0) {
    pushField('ridComportamento', 'Comportamentos / Reações (RIDs)', [`${rids.length} RID(s)`], comportamentosLines.join('\n'));
  }

  if (conseqCpLines.length > 0) {
    pushField('ridConsequencias', 'Consequências de Curto Prazo (RIDs)', [`${rids.length} RID(s)`], conseqCpLines.join('\n'));
  }

  if (conseqLpLines.length > 0) {
    pushField('ridConsequenciasLP', 'Consequências de Longo Prazo (RIDs)', [`${rids.length} RID(s)`], conseqLpLines.join('\n'));
  }

  const uniqueNecessidades = dedupeWithFrequency(allNecessidades);
  if (uniqueNecessidades.length > 0) {
    pushField(
      'necessidadesIdentificadas',
      'Necessidades Emocionais Identificadas',
      [`${rids.length} RID(s)`],
      uniqueNecessidades.join('; ')
    );
  }

  // ============================================================================
  // 2. EXTRAÇÃO DO YSQ-S3 (Polaridade rigorosa: apenas Média >= 4.0 e 3.0–3.99)
  // ============================================================================
  const ysqHigh: Array<{ name: string; domain: string; score: number }> = [];
  const ysqModerate: Array<{ name: string; domain: string; score: number }> = [];

  if (latestYsq?.answers) {
    const sums: Record<string, number> = {};
    const counts: Record<string, number> = {};
    YSQ_QUESTIONS.forEach((q) => {
      const raw = latestYsq!.answers[q.id];
      if (raw === undefined || raw === null) return;
      sums[q.schemaKey] = (sums[q.schemaKey] || 0) + Number(raw);
      counts[q.schemaKey] = (counts[q.schemaKey] || 0) + 1;
    });

    Object.entries(SCHEMA_DETAILS).forEach(([key, info]) => {
      const c = counts[key] || 0;
      if (c === 0) return;
      const avg = sums[key] / c;
      if (avg >= 4.0) ysqHigh.push({ name: info.name, domain: info.domain, score: avg });
      else if (avg >= 3.0) ysqModerate.push({ name: info.name, domain: info.domain, score: avg });
    });

    ysqHigh.sort((a, b) => b.score - a.score);
    ysqModerate.sort((a, b) => b.score - a.score);
  }

  // Combinar Esquemas dos RIDs + YSQ-S3
  const esquemasBlocks: string[] = [];
  const esquemasSources: string[] = [];
  if (ysqHigh.length > 0 || ysqModerate.length > 0) {
    esquemasSources.push('YSQ-S3');
    if (ysqHigh.length > 0) {
      esquemasBlocks.push(
        `[YSQ-S3 • Esquemas Ativos (Média ≥ 4.0)]: ${ysqHigh
          .map((s) => `${s.name} (${s.score.toFixed(1)}/6.0)`)
          .join('; ')}.`
      );
    }
    if (ysqModerate.length > 0) {
      esquemasBlocks.push(
        `[YSQ-S3 • Esquemas Moderados (3.0–3.9)]: ${ysqModerate
          .map((s) => `${s.name} (${s.score.toFixed(1)}/6.0)`)
          .join('; ')}.`
      );
    }
  }
  const uniqueRidEsquemas = dedupeWithFrequency(allRidEsquemas);
  if (uniqueRidEsquemas.length > 0) {
    esquemasSources.push(`${rids.length} RID(s)`);
    esquemasBlocks.push(`[RIDs • Esquemas ativados nas situações]: ${uniqueRidEsquemas.join('; ')}.`);
  }
  if (esquemasBlocks.length > 0) {
    pushField('esquemasCognitivos', 'Esquemas Cognitivos (EIDs)', esquemasSources, esquemasBlocks.join('\n'));
  }

  // ============================================================================
  // 3. EXTRAÇÃO DO IHS-DEL-PRETTE (com inversão verificada dos 19 itens invertidos)
  // ============================================================================
  const ihsFactorSummary: Array<{ name: string; pct: number; status: string }> = [];
  const ihsDeficitFactors: string[] = [];
  const ihsStrengthFactors: string[] = [];
  const ihsExcessBehaviors: string[] = [];

  if (latestIhs?.answers) {
    IHS_FACTOR_MAP.forEach((f) => {
      let sum = 0;
      let answered = 0;
      f.items.forEach((id) => {
        const ans = latestIhs!.answers[id];
        if (ans) {
          sum += scoreIhsItem(id, ans).adjustedScore;
          answered++;
        }
      });
      if (answered === 0) return;
      const pct = Math.round((sum / (answered * 4)) * 100);
      const status = pct >= 70 ? 'Força' : pct >= 50 ? 'Regular' : 'Déficit';
      ihsFactorSummary.push({ name: f.name, pct, status });
      if (pct < 50) ihsDeficitFactors.push(`${f.name} (${pct}%)`);
      else if (pct >= 70) ihsStrengthFactors.push(`${f.name} (${pct}%)`);
    });

    // Itens invertidos confirmados (D ou E => adjustedScore <= 1) representam excessos de esquiva/subjugação/agressividade
    IHS_QUESTIONS.forEach((q) => {
      const ans = latestIhs!.answers[q.id];
      if (!ans) return;
      const { adjustedScore, isInverted } = scoreIhsItem(q.id, ans);
      if (isInverted && adjustedScore <= 1) {
        ihsExcessBehaviors.push(`Item ${q.id}: "${q.text}"`);
      }
    });
  }

  // ============================================================================
  // 4. EXTRAÇÃO DO IHP-PR (10 HPs + QIP)
  // ============================================================================
  let ihpQipLabel = '';
  const ihpDeficits: string[] = [];
  const ihpStrengths: string[] = [];

  if (latestIhp?.answers && Object.keys(latestIhp.answers).length > 0) {
    const calc = calculateIhpAssessment(latestIhp.answers as Record<number, number>);
    ihpQipLabel = `QIP: ${calc.qip.score}/${calc.qip.maxScore} (${calc.qip.classification})`;

    Object.entries(HP_DETAILS).forEach(([subId, info]) => {
      const res = calc.subscales[subId];
      if (!res) return;
      const entryText = `${info.name} (${res.score}/${res.maxScore} — ${res.classification})`;
      if (res.classification === 'Deficitário' || res.classification === 'Insuficiente') {
        ihpDeficits.push(entryText);
      } else if (res.classification === 'Proficiente' || res.classification === 'Satisfatório') {
        ihpStrengths.push(entryText);
      }
    });
  }

  // ============================================================================
  // 5. DÉFICITS DE HABILIDADES (IHP-PR + IHS)
  // ============================================================================
  const deficitsBlocks: string[] = [];
  const deficitsSources: string[] = [];
  if (ihpDeficits.length > 0) {
    deficitsSources.push('IHP-PR');
    deficitsBlocks.push(`[IHP-PR • Habilidades Psicológicas Deficitárias/Insuficientes]:\n• ${ihpDeficits.join('\n• ')}`);
  }
  if (ihsDeficitFactors.length > 0) {
    deficitsSources.push('IHS');
    deficitsBlocks.push(`[IHS • Fatores Sociais com Déficit (<50%)]:\n• ${ihsDeficitFactors.join('\n• ')}`);
  }
  if (deficitsBlocks.length > 0) {
    pushField('deficitsHab', 'Déficits de Habilidades (IHP + IHS)', deficitsSources, deficitsBlocks.join('\n\n'));
  }

  // ============================================================================
  // 6. EXCESSOS COMPORTAMENTAIS (RIDs + Itens invertidos confirmados no IHS)
  // ============================================================================
  const excessBlocks: string[] = [];
  const excessSources: string[] = [];
  if (comportamentosLines.length > 0) {
    excessSources.push(`${rids.length} RID(s)`);
    excessBlocks.push(`[RIDs • Padrões comportamentais recorrentes]:\n${comportamentosLines.join('\n')}`);
  }
  if (ihsExcessBehaviors.length > 0) {
    excessSources.push('IHS');
    excessBlocks.push(
      `[IHS • Excessos de esquiva/passividade/agressividade confirmados (${ihsExcessBehaviors.length} itens)]:\n• ${ihsExcessBehaviors
        .slice(0, 6)
        .join('\n• ')}`
    );
  }
  if (excessBlocks.length > 0) {
    pushField('excessosComp', 'Excessos Comportamentais', excessSources, excessBlocks.join('\n\n'));
  }

  // ============================================================================
  // 7. INSTRUMENTOS APLICADOS & SÍNTESE PSICOMÉTRICA
  // ============================================================================
  const instLines: string[] = [];
  const instSources: string[] = [];
  if (rids.length > 0) {
    instSources.push(`${rids.length} RID(s)`);
    instLines.push(
      `• RID Inteligente: ${rids.length} registro(s) analisado(s) (${sources.ridDates.slice(0, 5).join(', ')}).`
    );
  }
  if (latestIhs) {
    instSources.push('IHS');
    const summaryTxt = ihsFactorSummary.map((f) => `${f.name.split(':')[0]}: ${f.pct}% (${f.status})`).join(' | ');
    instLines.push(`• IHS-Del-Prette (${sources.ihsDate || 'salvo'}): ${summaryTxt || 'Aplicado'}.`);
  }
  if (latestYsq) {
    instSources.push('YSQ-S3');
    instLines.push(
      `• YSQ-S3 (${sources.ysqDate || 'salvo'}): ${ysqHigh.length} esquema(s) ativo(s) (≥4.0) e ${ysqModerate.length} moderado(s) (3.0–3.9).`
    );
  }
  if (latestIhp) {
    instSources.push('IHP-PR');
    instLines.push(
      `• IHP-PR (${sources.ihpDate || 'salvo'}): ${ihpQipLabel}. Forças: ${
        ihpStrengths.length > 0 ? ihpStrengths.map((s) => s.split(' (')[0]).join(', ') : 'a mapear'
      }. Alvos: ${
        ihpDeficits.length > 0 ? ihpDeficits.map((s) => s.split(' (')[0]).join(', ') : 'nenhum déficit crítico'
      }.`
    );
  }
  if (instLines.length > 0) {
    pushField('instrumentos', 'Instrumentos & Resultados Psicométricos', instSources, instLines.join('\n'));
  }

  // ============================================================================
  // 8. DIAGNÓSTICO FUNCIONAL (Síntese integrativa baseada nas evidências reais)
  // ============================================================================
  const diagParts: string[] = [];
  const diagSources: string[] = [];
  if (uniqueEstressores.length > 0) {
    diagSources.push('RIDs');
    diagParts.push(`Estressores contextuais recorrentes: ${uniqueEstressores.slice(0, 6).join(', ')}.`);
  }
  if (uniqueNecessidades.length > 0) {
    if (!diagSources.includes('RIDs')) diagSources.push('RIDs');
    diagParts.push(`Necessidades emocionais frustradas/sinalizadas: ${uniqueNecessidades.slice(0, 5).join(', ')}.`);
  }
  if (ysqHigh.length > 0) {
    diagSources.push('YSQ-S3');
    diagParts.push(`Esquemas nucleares ativados (YSQ-S3): ${ysqHigh.map((s) => s.name).join(', ')}.`);
  }
  if (ihpDeficits.length > 0) {
    diagSources.push('IHP-PR');
    diagParts.push(
      `Déficits de Habilidades Psicológicas (IHP-PR): ${ihpDeficits.map((d) => d.split(' (')[0]).join(', ')}.`
    );
  }
  if (ihsDeficitFactors.length > 0) {
    diagSources.push('IHS');
    diagParts.push(`Déficits interpessoais (IHS): ${ihsDeficitFactors.join(', ')}.`);
  }
  if (diagParts.length > 0) {
    pushField('diagFunc', 'Diagnóstico Funcional Integrado', diagSources, diagParts.join('\n'));
  }

  // ============================================================================
  // 9. PROJETO TERAPÊUTICO (Sugestão estruturada ancorada nos resultados)
  // ============================================================================
  const projLines: string[] = [];
  const projSources: string[] = [];
  if (uniqueEstressores.length >= 2) {
    projSources.push('RIDs');
    projLines.push(
      `1. Manejo de Estressores (PME): Intervir sobre os estressores recorrentes (${uniqueEstressores
        .slice(0, 4)
        .join(', ')}) para estabilização contextual.`
    );
  }
  if (ihpDeficits.length > 0) {
    projSources.push('IHP-PR');
    projLines.push(
      `${projLines.length + 1}. Plano de Desenvolvimento Pessoal (PDP): Treinamento estruturado das HPs deficitárias/insuficientes (${ihpDeficits
        .map((d) => d.split(' (')[0])
        .join(', ')}).`
    );
  }
  if (ihsDeficitFactors.length > 0) {
    projSources.push('IHS');
    projLines.push(
      `${projLines.length + 1}. Treino de Habilidades Sociais (THS): Exposição gradual e role-play direcionados a ${ihsDeficitFactors.join(', ')}.`
    );
  }
  if (ysqHigh.length > 0) {
    projSources.push('YSQ-S3');
    projLines.push(
      `${projLines.length + 1}. Reestruturação Esquemática: Trabalhar flexibilização cognitiva e reparação de necessidades ligadas a ${ysqHigh
        .slice(0, 4)
        .map((s) => s.name)
        .join(', ')}.`
    );
  }
  if (projLines.length > 0) {
    pushField('projetoTerap', 'Projeto Terapêutico (PDP / PME)', projSources, projLines.join('\n'));
  }

  return { sources, fields, items };
}
