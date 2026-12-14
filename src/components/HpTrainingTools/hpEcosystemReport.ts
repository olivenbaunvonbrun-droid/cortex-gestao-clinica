import { HpConfigItem } from './hpToolsConfig';
import { HpEcosystemManualData } from '../../data/contextualFunctionalManual';

export interface HpEcosystemReportPayload {
  config: HpConfigItem;
  manual: HpEcosystemManualData | undefined;
  patientName: string;
  baselinePercentage: number;
  baselineScore: number;
  baselineMax: number;
  baselineLabel: string;
  selectedValues: string[];
  motivationContract: string;
  fourLevels: {
    level1Topography: string;
    level2Antecedents: string;
    level3Consequences: string;
    level4History: string;
  };
  customRestructuring: { limiting: string; healthy: string }[];
  mentorshipModels: string;
  fichaResponses: Record<string, { answer: string; completed: boolean }>;
  immersionDone: Record<string, boolean>;
  rolePlayTier: 1 | 2;
  rolePlayNotes: string;
  rolePlayDifficulty: number;
  exposureStatus: Record<number, 'nao_iniciado' | 'em_treino' | 'conquistado'>;
  refinementChecked: Record<number, boolean>;
  externalFeedback: string;
  aiResponse: string;
  logs: { date: string; exerciseTitle: string; difficulty: number; notes: string }[];
}

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildHpEcosystemPrintHtml(data: HpEcosystemReportPayload): string {
  const { config, manual } = data;
  const now = new Date().toLocaleString('pt-BR');
  const refinementTotal = manual?.refinementChecklist.length || 0;
  const refinementCount = Object.values(data.refinementChecked).filter(Boolean).length;
  const refinementPct = refinementTotal > 0 ? Math.round((refinementCount / refinementTotal) * 100) : 0;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Ecossistema THP — ${escapeHtml(config.shortTitle)} (${escapeHtml(data.patientName)})</title>
  <style>
    body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #1e293b; background: #fff; margin: 0; padding: 32px; line-height: 1.55; }
    .header { border-bottom: 3px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
    .header h1 { margin: 0; font-size: 20px; color: #0f172a; }
    .header .sub { font-size: 12px; color: #475569; margin-top: 4px; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #e2e8f0; color: #0f172a; margin-right: 6px; }
    .section { margin-bottom: 22px; page-break-inside: avoid; }
    .section h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: #0f172a; border-left: 4px solid #0284c7; padding-left: 10px; margin: 0 0 10px 0; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; background: #f8fafc; font-size: 12px; }
    .card strong { display: block; color: #0f172a; margin-bottom: 4px; font-size: 11px; text-transform: uppercase; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 6px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-weight: 700; font-size: 11px; text-transform: uppercase; }
    .ai-box { border: 1px solid #0ea5e9; background: #f0f9ff; border-radius: 8px; padding: 14px; font-size: 12px; }
    .footer { margin-top: 28px; border-top: 1px solid #cbd5e1; padding-top: 10px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <span class="badge">ECOSSISTEMA THP • PROTOCOLO PDP (6 ETAPAS)</span>
      ${manual ? `<span class="badge">Habilidade ${escapeHtml(manual.classification)}</span>` : ''}
      <h1>${escapeHtml(config.shortTitle)}</h1>
      <div class="sub"><strong>Paciente:</strong> ${escapeHtml(data.patientName)} • <strong>Emitido em:</strong> ${escapeHtml(now)}</div>
    </div>
    <div style="text-align:right;">
      <div style="font-size:11px;color:#475569;text-transform:uppercase;">Linha de Base / Maestria</div>
      <div style="font-size:18px;font-weight:800;color:#0284c7;">${data.baselinePercentage}% • Refinamento ${refinementPct}%</div>
    </div>
  </div>

  <div class="section">
    <h2>1. Motivação, Psicoeducação & Valores Comportamentais</h2>
    <div class="card">
      <strong>Definição & Premissa Libertadora</strong>
      <div>${escapeHtml(config.definition)}</div>
      <div style="margin-top:6px;font-style:italic;">"${escapeHtml(config.corePremise)}"</div>
      ${data.selectedValues.length > 0 ? `<div style="margin-top:8px;"><b>Valores Prioritários:</b> ${escapeHtml(data.selectedValues.join(', '))}</div>` : ''}
      ${data.motivationContract ? `<div style="margin-top:8px;"><b>Compromisso de Autorresponsabilidade:</b> ${escapeHtml(data.motivationContract)}</div>` : ''}
    </div>
  </div>

  <div class="section">
    <h2>2. Autoconhecimento — Baseline & 4 Níveis (Poubel & Rodrigues)</h2>
    <div class="card" style="margin-bottom:10px;">
      <strong>Linha de Base (Baseline)</strong>
      ${data.baselineScore} / ${data.baselineMax} pontos (${data.baselinePercentage}%) — ${escapeHtml(data.baselineLabel)}
    </div>
    <div class="grid">
      <div class="card"><strong>1º Nível — Topografia (Pensamentos, Emoções e Ações)</strong>${escapeHtml(data.fourLevels.level1Topography || 'Não registrado.')}</div>
      <div class="card"><strong>2º Nível — Contexto, Antecedentes & Necessidades</strong>${escapeHtml(data.fourLevels.level2Antecedents || 'Não registrado.')}</div>
      <div class="card"><strong>3º Nível — Consequências Mantenedoras & Armadilhas</strong>${escapeHtml(data.fourLevels.level3Consequences || 'Não registrado.')}</div>
      <div class="card"><strong>4º Nível — Histórico Formativo (Filo/Onto/Sociogênese)</strong>${escapeHtml(data.fourLevels.level4History || 'Não registrado.')}</div>
    </div>
  </div>

  <div class="section">
    <h2>3. Reestruturação Cognitiva (RRO) & Mentoriação</h2>
    <table>
      <thead><tr><th>Pensamento Limitante / Regra Rígida</th><th>Raciocínio Realisticamente Otimista (RRO)</th></tr></thead>
      <tbody>
        ${(manual?.cognitiveRestructuringTable || []).map(row => `<tr><td>"${escapeHtml(row.limitingThought)}"</td><td>"${escapeHtml(row.healthyReframing)}"</td></tr>`).join('')}
        ${data.customRestructuring.map(row => `<tr><td>"${escapeHtml(row.limiting)}"</td><td>"${escapeHtml(row.healthy)}"</td></tr>`).join('')}
      </tbody>
    </table>
    ${data.mentorshipModels ? `<div class="card" style="margin-top:10px;"><strong>Plano de Mentoriação & Modelos de Referência</strong>${escapeHtml(data.mentorshipModels)}</div>` : ''}
  </div>

  <div class="section">
    <h2>4. Imersão & Fichas Oficiais do Manual THP</h2>
    <table>
      <thead><tr><th>Ficha</th><th>Status</th><th>Resposta / Registro Clínico</th></tr></thead>
      <tbody>
        ${(manual?.manualFichas || []).map(f => {
          const r = data.fichaResponses[f.code];
          return `<tr><td><strong>${escapeHtml(f.code)} — ${escapeHtml(f.title)}</strong></td><td>${r?.completed ? 'Concluída' : 'Em andamento'}</td><td>${escapeHtml(r?.answer || 'Sem anotações registradas.')}</td></tr>`;
        }).join('')}
      </tbody>
    </table>
  </div>

  <div class="section">
    <h2>5. Reversão — Role-Play & Hierarquia de Exposição Graduada</h2>
    <div class="card" style="margin-bottom:10px;">
      <strong>Ensaio Comportamental (Tier ${data.rolePlayTier} • Dificuldade ${data.rolePlayDifficulty}/5)</strong>
      ${escapeHtml(data.rolePlayNotes || 'Sem registro de ensaio comportamental.')}
    </div>
    <table>
      <thead><tr><th>Nível</th><th>Tarefa de Exposição</th><th>SUDS</th><th>Status</th></tr></thead>
      <tbody>
        ${config.exposureHierarchy.map(e => `<tr><td>Nível ${e.level}</td><td><strong>${escapeHtml(e.title)}</strong><br/>${escapeHtml(e.description)}</td><td>${e.suds}/10</td><td>${escapeHtml(data.exposureStatus[e.level] || 'nao_iniciado')}</td></tr>`).join('')}
      </tbody>
    </table>
  </div>

  <div class="section">
    <h2>6. Refinamento, Feedback & Síntese Clínica</h2>
    <div class="card" style="margin-bottom:10px;">
      <strong>Checklist de Maestria (${refinementCount}/${refinementTotal} — ${refinementPct}%)</strong>
      <ul style="margin:6px 0 0 18px;padding:0;">
        ${(manual?.refinementChecklist || []).map((item, idx) => `<li>${data.refinementChecked[idx] ? '[✓]' : '[ ]'} ${escapeHtml(item)}</li>`).join('')}
      </ul>
      ${data.externalFeedback ? `<div style="margin-top:8px;"><b>Feedback Extraconsultório:</b> ${escapeHtml(data.externalFeedback)}</div>` : ''}
    </div>
    ${data.aiResponse ? `<div class="ai-box"><strong>Síntese / Supervisão IA</strong>${data.aiResponse}</div>` : ''}
  </div>

  <div class="footer">
    <span>Cortex — Gestão Clínica Inteligente • Sistema THP (Poubel & Rodrigues)</span>
    <span>Documento de apoio clínico — revisar e validar profissionalmente</span>
  </div>
</body>
</html>`;
}
