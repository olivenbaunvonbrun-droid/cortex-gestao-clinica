import { db, MedicalRecordEntry } from '../../../lib/db';
import { RidEntry } from '../../RidInteligente/types';
import { Assessment as IhsAssessment } from '../../IhsDigital/types';
import { Assessment as YsqAssessment } from '../../YsqSmartAi/types';
import { Assessment as IhpAssessment } from '../../IhpPrDigital/types';
import { Assessment as LinhaVidaAssessment } from '../../LinhaVida/types';
import { PciRecord } from '../../PlanoClinicoIntegrado/types';
import {
  formatIhpForAi,
  formatIhsForAi,
  formatYsqForAi,
} from '../../../lib/psychometricPromptFormatter';

export type DiagnosticSourceCategory =
  | 'rid'
  | 'escalas'
  | 'linha_vida'
  | 'formulacao'
  | 'ecossistemas'
  | 'prontuario';

export interface DiagnosticSourceItem {
  id: string;
  category: DiagnosticSourceCategory;
  badge: string;
  badgeColor: string;
  title: string;
  date: string;
  preview: string;
  fullText: string;
  timestamp: number;
}

function stripHtml(html?: string): string {
  if (!html) return '';
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(text: string, max = 140): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

function buildRidFullText(rid: RidEntry, label: string): string {
  const emotions =
    Array.isArray(rid.emocoes) && rid.emocoes.length > 0
      ? rid.emocoes.map((e) => `${e.name} (${e.intensity}%)`).join(', ')
      : rid.emocao?.name
        ? `${rid.emocao.name} (${rid.emocao.intensity ?? 50}%)`
        : 'Não informado';

  return [
    `=== ${label} (${rid.date || 'Sem data'}) ===`,
    `Situação: ${rid.situacao || 'N/D'}`,
    rid.estressores?.length ? `Estressores: ${rid.estressores.join('; ')}` : '',
    rid.necessidade?.length ? `Necessidades Emocionais: ${rid.necessidade.join('; ')}` : '',
    rid.esquema?.length ? `Esquemas Ativados: ${rid.esquema.join('; ')}` : '',
    `Pensamento Automático: ${rid.pensamento || 'N/D'}`,
    `Emoções: ${emotions}`,
    `Comportamento: ${rid.comportamento || 'N/D'}`,
    `Consequências de Curto Prazo: ${rid.consequenciasCurtoPrazo || 'N/D'}`,
    `Consequências de Longo Prazo: ${rid.consequenciasLongoPrazo || 'N/D'}`,
    rid.analysis ? `\n[Relatório/Análise do RID]:\n${rid.analysis}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function buildPciFullText(pci: PciRecord): string {
  return [
    `=== PLANO CLÍNICO INTEGRADO (PCI — ${pci.date || 'Sem data'}) ===`,
    `Fase: ${pci.phase} | Abordagem: ${pci.approach}`,
    pci.eventoQueixas ? `Evento Precipitador & Queixas: ${pci.eventoQueixas}` : '',
    pci.ridSituacao ? `Situação (RID): ${pci.ridSituacao}` : '',
    pci.ridEstressores ? `Estressores: ${pci.ridEstressores}` : '',
    pci.ridPensamento ? `Pensamentos: ${pci.ridPensamento}` : '',
    pci.ridEmocao ? `Emoções: ${pci.ridEmocao} (${pci.ridEmocaoIntensidade}%)` : '',
    pci.ridComportamento ? `Comportamento: ${pci.ridComportamento}` : '',
    pci.ridConsequencias ? `Consequências CP: ${pci.ridConsequencias}` : '',
    pci.ridConsequenciasLP ? `Consequências LP: ${pci.ridConsequenciasLP}` : '',
    pci.necessidadesIdentificadas ? `Necessidades Identificadas: ${pci.necessidadesIdentificadas}` : '',
    pci.esquemasCognitivos ? `Esquemas Cognitivos: ${pci.esquemasCognitivos}` : '',
    pci.crencasCentrais ? `Crenças Centrais: ${pci.crencasCentrais}` : '',
    pci.crencasPerifericas ? `Crenças Periféricas: ${pci.crencasPerifericas}` : '',
    pci.excessosComp ? `Excessos Comportamentais: ${pci.excessosComp}` : '',
    pci.deficitsHab ? `Déficits de Habilidades: ${pci.deficitsHab}` : '',
    pci.historicoFormativo ? `Histórico Formativo: ${pci.historicoFormativo}` : '',
    pci.instrumentos ? `Instrumentos: ${pci.instrumentos}` : '',
    pci.diagTopo ? `Diagnóstico Topográfico: ${pci.diagTopo}` : '',
    pci.diagFunc ? `Diagnóstico Funcional: ${pci.diagFunc}` : '',
    pci.projetoTerap ? `Projeto Terapêutico: ${pci.projetoTerap}` : '',
    pci.aiAnalysis ? `\n[Síntese IA do PCI]:\n${pci.aiAnalysis}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function buildLinhaVidaFullText(lv: LinhaVidaAssessment): string {
  const eventsText = Array.isArray(lv.events)
    ? lv.events
        .map(
          (ev: any, idx: number) =>
            `${idx + 1}. Idade ${ev.age ?? 'N/D'} — ${ev.title || 'Marco'} (Valência/Impacto: ${ev.impact ?? ev.valence ?? 'N/D'}): ${ev.description || ''}`
        )
        .join('\n')
    : '';
  return [
    `=== LINHA DA VIDA (${lv.createdAt ? new Date(lv.createdAt).toLocaleDateString('pt-BR') : 'Sem data'}) ===`,
    eventsText ? `Marcos Autobiográficos:\n${eventsText}` : '',
    lv.aiAnalysis ? `\n[Relatório Clínico da Linha da Vida]:\n${lv.aiAnalysis}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export async function collectPatientDiagnosticSources(
  patientId: string
): Promise<DiagnosticSourceItem[]> {
  if (!patientId) return [];

  const record = await db.prontuarios.get(patientId);
  if (!record) return [];

  const items: DiagnosticSourceItem[] = [];

  // 1. Anamnese Estruturada
  if (record.anamneseData && Object.keys(record.anamneseData).length > 0) {
    const anamneseStr = Object.entries(record.anamneseData)
      .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
      .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
      .join('\n');
    if (anamneseStr.trim()) {
      items.push({
        id: 'source_anamnese',
        category: 'prontuario',
        badge: 'Anamnese',
        badgeColor: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
        title: 'Anamnese Estruturada do Prontuário',
        date: 'Prontuário',
        preview: truncate(anamneseStr),
        fullText: `=== ANAMNESE ESTRUTURADA ===\n${anamneseStr}`,
        timestamp: 0,
      });
    }
  }

  // 2. Panorama Longitudinal
  if (record.longitudinalProfile?.trim()) {
    items.push({
      id: 'source_longitudinal',
      category: 'prontuario',
      badge: 'Longitudinal',
      badgeColor: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
      title: 'Panorama Longitudinal Salvo',
      date: 'Prontuário',
      preview: truncate(stripHtml(record.longitudinalProfile)),
      fullText: `=== PANORAMA LONGITUDINAL ===\n${stripHtml(record.longitudinalProfile)}`,
      timestamp: 1,
    });
  }

  const entries: MedicalRecordEntry[] = Array.isArray(record.entradas)
    ? [...record.entradas].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0))
    : [];

  let ridCounter = 0;

  entries.forEach((entry, idx) => {
    const tipo = entry.tipo || entry.metadata?.type || 'evolucao';
    // Skip previous psidiagnostic reports to avoid circular self-citation unless needed
    if (tipo === 'psidiagnostic') return;

    const entryId = `entry_${entry.timestamp || idx}_${idx}`;
    const dateStr = entry.data || 'Sem data';
    const ts = entry.timestamp || idx;

    // RID
    if (tipo === 'rid') {
      ridCounter++;
      const rid = entry.metadata?.ridData as RidEntry | undefined;
      const label = `RID ${ridCounter}`;
      const fullText = rid ? buildRidFullText(rid, label) : `=== ${label} (${dateStr}) ===\n${stripHtml(entry.textoHtml)}`;
      items.push({
        id: entryId,
        category: 'rid',
        badge: label,
        badgeColor: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
        title: rid?.situacao ? `${label} — ${truncate(rid.situacao, 60)}` : `${label} — Registro de Informações Diárias`,
        date: rid?.date || dateStr,
        preview: rid?.pensamento
          ? `Pensamento: "${truncate(rid.pensamento, 90)}"`
          : truncate(stripHtml(entry.textoHtml)),
        fullText,
        timestamp: ts,
      });
      return;
    }

    // IHS
    if (tipo === 'ihs') {
      const ihs = entry.metadata?.ihsData as IhsAssessment | undefined;
      const structured = ihs?.answers ? formatIhsForAi(ihs.answers) : '';
      const fullText = [
        `=== INVENTÁRIO DE HABILIDADES SOCIAIS (IHS-Del-Prette — ${dateStr}) ===`,
        structured,
        ihs?.aiAnalysis ? `\n[Relatório Clínico IHS]:\n${ihs.aiAnalysis}` : stripHtml(entry.textoHtml),
      ]
        .filter(Boolean)
        .join('\n');
      items.push({
        id: entryId,
        category: 'escalas',
        badge: 'IHS',
        badgeColor: 'bg-blue-500/15 text-blue-300 border-blue-500/35',
        title: 'IHS-Del-Prette (Habilidades Sociais)',
        date: dateStr,
        preview: truncate(ihs?.aiAnalysis || stripHtml(entry.textoHtml)),
        fullText,
        timestamp: ts,
      });
      return;
    }

    // YSQ-S3
    if (tipo === 'ysq') {
      const ysq = entry.metadata?.ysqData as YsqAssessment | undefined;
      const formatted = ysq?.answers ? formatYsqForAi(ysq.answers) : null;
      const fullText = [
        `=== QUESTIONÁRIO DE ESQUEMAS DE YOUNG (YSQ-S3 — ${dateStr}) ===`,
        formatted ? formatted.activeSchemasText : '',
        ysq?.aiAnalysis ? `\n[Relatório Clínico YSQ-S3]:\n${ysq.aiAnalysis}` : stripHtml(entry.textoHtml),
      ]
        .filter(Boolean)
        .join('\n');
      items.push({
        id: entryId,
        category: 'escalas',
        badge: 'YSQ-S3',
        badgeColor: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
        title: 'YSQ-S3 (Esquemas Iniciais Desadaptativos)',
        date: dateStr,
        preview: truncate(ysq?.aiAnalysis || stripHtml(entry.textoHtml)),
        fullText,
        timestamp: ts,
      });
      return;
    }

    // IHP-PR
    if (tipo === 'ihp_pr') {
      const ihp = entry.metadata?.ihpData as IhpAssessment | undefined;
      const formatted = ihp?.answers ? formatIhpForAi(ihp.answers as Record<number, number>) : '';
      const fullText = [
        `=== INVENTÁRIO DE HABILIDADES PSICOLÓGICAS (IHP-PR — ${dateStr}) ===`,
        formatted,
        ihp?.aiAnalysis ? `\n[Relatório Clínico IHP-PR]:\n${ihp.aiAnalysis}` : stripHtml(entry.textoHtml),
      ]
        .filter(Boolean)
        .join('\n');
      items.push({
        id: entryId,
        category: 'escalas',
        badge: 'IHP-PR',
        badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
        title: 'IHP-PR (10 Habilidades Psicológicas & QIP)',
        date: dateStr,
        preview: truncate(ihp?.aiAnalysis || stripHtml(entry.textoHtml)),
        fullText,
        timestamp: ts,
      });
      return;
    }

    // Linha da Vida
    if (tipo === 'linha_vida') {
      const lv = entry.metadata?.linhaVidaData as LinhaVidaAssessment | undefined;
      const fullText = lv ? buildLinhaVidaFullText(lv) : `=== LINHA DA VIDA (${dateStr}) ===\n${stripHtml(entry.textoHtml)}`;
      items.push({
        id: entryId,
        category: 'linha_vida',
        badge: 'Linha da Vida',
        badgeColor: 'bg-teal-500/15 text-teal-300 border-teal-500/35',
        title: `Linha da Vida${lv?.events?.length ? ` (${lv.events.length} marcos)` : ''}`,
        date: dateStr,
        preview: truncate(lv?.aiAnalysis || stripHtml(entry.textoHtml)),
        fullText,
        timestamp: ts,
      });
      return;
    }

    // PCI
    if (tipo === 'pci') {
      const pci = entry.metadata?.pciData as PciRecord | undefined;
      const fullText = pci ? buildPciFullText(pci) : `=== PCI (${dateStr}) ===\n${stripHtml(entry.textoHtml)}`;
      items.push({
        id: entryId,
        category: 'formulacao',
        badge: 'PCI',
        badgeColor: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
        title: `Plano Clínico Integrado (PCI${pci?.phase ? ` • ${pci.phase}` : ''})`,
        date: dateStr,
        preview: truncate(pci?.diagFunc || pci?.eventoQueixas || stripHtml(entry.textoHtml)),
        fullText,
        timestamp: ts,
      });
      return;
    }

    // DFC
    if (tipo === 'dfc') {
      const clean = stripHtml(entry.textoHtml);
      items.push({
        id: entryId,
        category: 'formulacao',
        badge: 'DFC',
        badgeColor: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
        title: 'DFC Assistido (Diagrama de Funcionamento Cognitivo)',
        date: dateStr,
        preview: truncate(clean),
        fullText: `=== DFC ASSISTIDO (${dateStr}) ===\n${clean}`,
        timestamp: ts,
      });
      return;
    }

    // PsicoMetrik
    if (tipo === 'psicometrik') {
      const rep = entry.metadata?.psicometrikData || entry.metadata?.report;
      const toolTitle = rep?.toolTitle || 'Instrumento PsicoMetrik';
      const subscalesStr = rep?.calculatedScores?.subscales
        ? Object.entries(rep.calculatedScores.subscales)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' | ')
        : '';
      const fullText = [
        `=== PSICOMETRIK: ${toolTitle} (${dateStr}) ===`,
        rep?.calculatedScores
          ? `Score: ${rep.calculatedScores.score} | Classificação: ${rep.calculatedScores.classification}`
          : '',
        subscalesStr ? `Subescalas: ${subscalesStr}` : '',
        rep?.aiReportText ? `\n[Laudo IA]:\n${rep.aiReportText}` : stripHtml(entry.textoHtml),
      ]
        .filter(Boolean)
        .join('\n');
      items.push({
        id: entryId,
        category: 'ecossistemas',
        badge: 'PsicoMetrik',
        badgeColor: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
        title: toolTitle,
        date: dateStr,
        preview: truncate(rep?.calculatedScores?.classification || stripHtml(entry.textoHtml)),
        fullText,
        timestamp: ts,
      });
      return;
    }

    // Ecossistemas (TDAH, TDM, THP, ASRS-18)
    if (
      tipo === 'tdah' ||
      tipo === 'tdah-ecosystem' ||
      tipo === 'tdm-ecosystem' ||
      tipo === 'thp-ecosystem' ||
      tipo === 'thp'
    ) {
      const clean = stripHtml(entry.textoHtml);
      const labelMap: Record<string, string> = {
        tdah: 'ASRS-18 (TDAH)',
        'tdah-ecosystem': 'Ecossistema TDAH',
        'tdm-ecosystem': 'Ecossistema TDM',
        'thp-ecosystem': 'Ecossistema THP',
        thp: 'Treinamento THP',
      };
      items.push({
        id: entryId,
        category: 'ecossistemas',
        badge: labelMap[tipo] || tipo.toUpperCase(),
        badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
        title: labelMap[tipo] || 'Ecossistema Clínico',
        date: dateStr,
        preview: truncate(clean),
        fullText: `=== ${labelMap[tipo] || tipo.toUpperCase()} (${dateStr}) ===\n${clean}`,
        timestamp: ts,
      });
      return;
    }

    // Evoluções / Registros de Atendimento / Outros
    const clean = stripHtml(entry.textoHtml);
    if (!clean) return;
    items.push({
      id: entryId,
      category: 'prontuario',
      badge: tipo === 'registro_atendimento' ? 'Sessão' : 'Evolução',
      badgeColor: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
      title: tipo === 'registro_atendimento' ? `Registro de Atendimento (${dateStr})` : `Evolução Clínica (${dateStr})`,
      date: dateStr,
      preview: truncate(clean),
      fullText: `=== ${tipo === 'registro_atendimento' ? 'REGISTRO DE ATENDIMENTO' : 'EVOLUÇÃO CLÍNICA'} (${dateStr}) ===\n${clean}`,
      timestamp: ts,
    });
  });

  return items;
}
