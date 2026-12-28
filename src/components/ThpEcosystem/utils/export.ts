import { ThpEcosystemAssessment, computeThpProgress } from '../types';

export function exportThpEcosystemFullReport(
  assessment: ThpEcosystemAssessment,
  settings: {
    professionalName: string;
    professionalCRP: string;
    professionalLogo?: string;
    professionalSignature?: string;
  }
) {
  const prog = computeThpProgress(assessment);
  const p = assessment.patientInfo;
  const gate = assessment.diagnosticGate;

  const pathwayTitle =
    gate.pathway === 'pme_pdp'
      ? 'PME + PDP — Plano de Manejo de Estressores + Plano de Desenvolvimento Pessoal'
      : gate.pathway === 'pdp'
        ? 'PDP Exclusivo — Plano de Desenvolvimento Pessoal'
        : 'Caminho terapêutico ainda em definição';

  const statusBadge = (status: string, isOptionalPme: boolean) => {
    if (isOptionalPme) {
      return '<span style="background:#e2e8f0;color:#475569;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;">Opcional (Via PDP)</span>';
    }
    if (status === 'completed') {
      return '<span style="background:#dcfce7;color:#166534;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;">Concluído</span>';
    }
    if (status === 'in_progress') {
      return '<span style="background:#fef3c7;color:#92400e;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;">Em andamento</span>';
    }
    return '<span style="background:#f1f5f9;color:#64748b;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;">Pendente</span>';
  };

  const phaseTitles: Record<number, string> = {
    1: 'Fase 1 — Coleta Diária e Mapeamento de Contingências (RIDs)',
    2: 'Fase 2 — Avaliação Psicométrica e Biográfica (IHS, YSQ, IHP, Linha da Vida)',
    3: 'Fase 3 — Formulação Clínica e Decisão Diagnóstica (PCI e Diagnóstico)',
    4: 'Fase 4 — Intervenção Estruturada (PDP e PME)',
  };

  const phasesHtml = ([1, 2, 3, 4] as const)
    .map((phase) => {
      const phaseSteps = prog.orderedIds
        .map((id) => assessment.steps[id])
        .filter((st) => st && st.phase === phase);

      const rows = phaseSteps
        .map((st) => {
          const isOptionalPme = st.id === 'pme' && gate.pathway === 'pdp';
          return `
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin-bottom:10px;background:${isOptionalPme ? '#f8fafc' : '#ffffff'};">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:6px;">
                <div>
                  <strong style="font-size:14px;color:#0f172a;">${st.label}</strong>
                  <span style="font-size:12px;color:#64748b;margin-left:8px;">${st.toolLabel}</span>
                </div>
                <div>${statusBadge(st.status, isOptionalPme)}</div>
              </div>
              <div style="font-size:12px;color:#475569;margin-bottom:8px;">${st.subtitle}</div>
              ${
                st.syncedCount > 0
                  ? `<div style="font-size:11.5px;background:#f0f9ff;border-left:3px solid #0284c7;padding:8px 10px;border-radius:4px;margin-bottom:8px;color:#0c4a6e;">
                      <strong>Sincronizado do Prontuário (${st.syncedCount} registro${st.syncedCount > 1 ? 's' : ''}${st.syncedEntryDate ? ` • ${st.syncedEntryDate}` : ''}):</strong>
                      ${st.syncedSummary || 'Registro vinculado no prontuário eletrônico.'}
                    </div>`
                  : ''
              }
              ${
                st.keyFindings
                  ? `<div style="font-size:12.5px;margin-bottom:4px;"><strong>Achados-Chave:</strong> ${st.keyFindings.replace(/\n/g, '<br>')}</div>`
                  : ''
              }
              ${
                st.clinicalNotes
                  ? `<div style="font-size:12.5px;color:#334155;"><strong>Anotações Clínicas:</strong> ${st.clinicalNotes.replace(/\n/g, '<br>')}</div>`
                  : ''
              }
            </div>
          `;
        })
        .join('');

      return `
        <section style="margin-top:24px;">
          <h2 style="font-size:15px;color:#0f172a;border-left:4px solid #10b981;padding-left:10px;margin:0 0 12px 0;">${phaseTitles[phase]}</h2>
          ${rows}
        </section>
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Dossiê Trilha Terapêutica THP — ${p.name || 'Paciente'}</title>
  <style>
    body { font-family: 'Segoe UI', Inter, system-ui, sans-serif; color: #1e293b; background: #f8fafc; max-width: 860px; margin: 0 auto; padding: 36px 24px; line-height: 1.6; }
    .header-card { background: linear-gradient(135deg, #0f172a, #1e293b); color: #fff; padding: 26px; border-radius: 14px; margin-bottom: 24px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; margin-top: 14px; padding-top: 14px; border-top: 1px solid #334155; font-size: 13px; }
    .gate-box { background: ${gate.pathway === 'pme_pdp' ? '#fffbeb' : '#ecfdf5'}; border: 1.5px solid ${gate.pathway === 'pme_pdp' ? '#f59e0b' : '#10b981'}; border-radius: 12px; padding: 18px; margin-bottom: 22px; }
    .chip { display: inline-block; background: #e0f2fe; color: #0369a1; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; margin: 2px 4px 2px 0; }
    .signature { margin-top: 48px; text-align: center; }
    .signature-line { width: 280px; height: 1.5px; background: #0f172a; margin: 0 auto 8px auto; }
    @media print { body { background: #fff; padding: 12px; } }
  </style>
</head>
<body>
  ${
    settings.professionalLogo
      ? `<div style="text-align:center;margin-bottom:18px;"><img src="${settings.professionalLogo}" alt="Logo" style="max-height:70px;object-fit:contain;" /></div>`
      : ''
  }
  <div class="header-card">
    <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#34d399;font-weight:800;">Cortex • Ecossistema THP</div>
    <h1 style="margin:4px 0 0 0;font-size:22px;">Dossiê da Trilha Terapêutica THP</h1>
    <div style="font-size:13px;color:#cbd5e1;margin-top:4px;">Progresso Geral: <strong>${prog.completedCount}/${prog.totalCount} etapas (${prog.percentage}%)</strong></div>
    <div class="meta-grid">
      <div><strong>Paciente:</strong> ${p.name || 'Não informado'}</div>
      <div><strong>Idade:</strong> ${p.age || 'Não informada'}</div>
      <div><strong>Data de Emissão:</strong> ${new Date().toLocaleDateString('pt-BR')}</div>
      <div><strong>Profissional:</strong> ${settings.professionalName || 'Psicólogo(a)'} ${settings.professionalCRP ? `(CRP ${settings.professionalCRP})` : ''}</div>
    </div>
  </div>

  <div class="gate-box">
    <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;font-weight:800;color:#475569;">Decisão Diagnóstica de Trilha</div>
    <div style="font-size:16px;font-weight:800;color:#0f172a;margin:4px 0 8px 0;">${pathwayTitle}</div>
    ${gate.primaryHypothesis ? `<div style="font-size:13px;margin-bottom:6px;"><strong>Hipótese Contextual-Funcional:</strong> ${gate.primaryHypothesis}</div>` : ''}
    <div style="font-size:13px;margin-bottom:6px;"><strong>Carga de Estressores:</strong> ${gate.stressorLoadLevel.toUpperCase()}</div>
    ${gate.stressorJustification ? `<div style="font-size:13px;margin-bottom:8px;"><strong>Justificativa Clínica:</strong> ${gate.stressorJustification}</div>` : ''}
    ${
      gate.targetHps.length > 0
        ? `<div style="margin-top:8px;"><strong style="font-size:12px;">HPs Prioritárias:</strong><br/>${gate.targetHps.map((hp) => `<span class="chip">${hp}</span>`).join('')}</div>`
        : ''
    }
  </div>

  ${phasesHtml}

  ${
    assessment.synthesisNotes
      ? `<section style="margin-top:26px;background:#fff;border:1px solid #cbd5e1;border-radius:12px;padding:18px;">
          <h2 style="font-size:15px;margin:0 0 8px 0;color:#0f172a;">Síntese Integrativa &amp; Próximos Passos</h2>
          <div style="font-size:13px;color:#334155;">${assessment.synthesisNotes.replace(/\n/g, '<br>')}</div>
        </section>`
      : ''
  }

  <footer class="signature">
    ${settings.professionalSignature ? `<img src="${settings.professionalSignature}" alt="Assinatura" style="max-height:70px;margin-bottom:-10px;" />` : ''}
    <div class="signature-line"></div>
    <div style="font-weight:700;font-size:13px;">${settings.professionalName || 'Psicólogo(a)'}</div>
    <div style="font-size:11px;color:#64748b;">Psicólogo(a) Clínico(a) ${settings.professionalCRP ? `• CRP ${settings.professionalCRP}` : ''}</div>
  </footer>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (p.name || 'paciente').toLowerCase().replace(/[^a-z0-9]+/gi, '_');
  a.href = url;
  a.download = `trilha_thp_${safeName}_${new Date().toISOString().slice(0, 10)}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
