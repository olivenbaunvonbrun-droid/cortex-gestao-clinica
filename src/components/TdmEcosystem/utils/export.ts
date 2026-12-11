import { TdmEcosystemAssessment, TdmDocumentType } from '../types';

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>');
}

export function exportTdmDocumentToHtml(
  assessment: TdmEcosystemAssessment,
  docType: TdmDocumentType,
  content: string,
  settings?: { professionalLogo?: string; professionalSignature?: string }
): void {
  const p = assessment.patientInfo;
  const titles: Record<TdmDocumentType, string> = {
    laudo: 'LAUDO PSICOLÓGICO CLÍNICO — AVALIAÇÃO DE DEPRESSÃO MAIOR (TDM)',
    devolutiva: 'RELATÓRIO DE DEVOLUTIVA CLÍNICA — AVALIAÇÃO DE DEPRESSÃO MAIOR',
    encaminhamento: 'ENCAMINHAMENTO CLÍNICO MULTIPROFISSIONAL',
    prontuario: 'REGISTRO INTEGRATIVO DE PRONTUÁRIO — ECOSSISTEMA TDM'
  };

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${titles[docType]} — ${p.name || 'Paciente'}</title>
  <style>
    @page { size: A4; margin: 22mm; }
    body { font-family: 'Segoe UI', Inter, Arial, sans-serif; color: #0f172a; line-height: 1.6; font-size: 12.5px; max-width: 820px; margin: 0 auto; padding: 24px; }
    header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #4f46e5; padding-bottom: 14px; margin-bottom: 22px; }
    header h1 { font-size: 16px; margin: 0; color: #1e1b4b; letter-spacing: 0.03em; }
    header .meta { font-size: 11px; color: #475569; margin-top: 4px; }
    .patient-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; font-size: 12px; }
    .content { white-space: pre-wrap; font-size: 12.5px; color: #1e293b; }
    footer { margin-top: 40px; border-top: 1px solid #cbd5e1; padding-top: 16px; text-align: center; font-size: 11.5px; color: #334155; }
    .sig-img { max-height: 64px; margin-bottom: 6px; }
    .logo-img { max-height: 52px; }
    @media print { .no-print { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:16px;text-align:right;">
    <button onclick="window.print()" style="background:#4f46e5;color:#fff;border:none;padding:8px 16px;border-radius:6px;font-weight:700;cursor:pointer;">Imprimir / Salvar PDF</button>
  </div>
  <header>
    <div>
      <h1>${titles[docType]}</h1>
      <div class="meta">Emitido em ${new Date().toLocaleDateString('pt-BR')} • Conforme diretrizes da Resolução CFP nº 06/2019</div>
    </div>
    ${settings?.professionalLogo ? `<img src="${settings.professionalLogo}" class="logo-img" alt="Logo" />` : ''}
  </header>

  <div class="patient-box">
    <div><strong>Paciente:</strong> ${p.name || 'Não informado'}</div>
    <div><strong>Idade:</strong> ${p.age || 'Não informada'}</div>
    <div><strong>Escolaridade:</strong> ${p.education || 'Não informada'}</div>
    <div><strong>Profissão:</strong> ${p.profession || 'Não informada'}</div>
    <div><strong>Psicólogo(a):</strong> ${p.psychologistName || 'Psicólogo(a)'}</div>
    <div><strong>CRP:</strong> ${p.crp || 'Não informado'}</div>
  </div>

  <div class="content">${escapeHtml(content)}</div>

  <footer>
    ${settings?.professionalSignature ? `<img src="${settings.professionalSignature}" class="sig-img" alt="Assinatura" /><br/>` : ''}
    <strong>${p.psychologistName || 'Psicólogo(a) Responsável'}</strong><br/>
    CRP: ${p.crp || '00/00000'}<br/>
    <span style="font-size:10px;color:#64748b;">Documento clínico revisado e assinado sob responsabilidade exclusiva do profissional.</span>
  </footer>
</body>
</html>`;

  const win = window.open('', '_blank');
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}

export function exportSafetyPlanToHtml(assessment: TdmEcosystemAssessment): void {
  const plan = assessment.safetyData?.safetyPlan;
  const p = assessment.patientInfo;
  if (!plan) return;

  const section = (num: string, title: string, value: string) => `
    <div style="margin-bottom:14px;border:1px solid #fecdd3;border-left:4px solid #e11d48;border-radius:6px;padding:10px 14px;background:#fff1f2;">
      <div style="font-weight:800;font-size:12px;color:#9f1239;text-transform:uppercase;margin-bottom:4px;">${num}. ${title}</div>
      <div style="font-size:12.5px;color:#1e293b;white-space:pre-wrap;">${escapeHtml(value || 'Não preenchido.')}</div>
    </div>
  `;

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Plano de Segurança Colaborativo — ${p.name || 'Paciente'}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    body { font-family: 'Segoe UI', Inter, Arial, sans-serif; color: #0f172a; max-width: 780px; margin: 0 auto; padding: 20px; }
    @media print { .no-print { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="no-print" style="text-align:right;margin-bottom:12px;">
    <button onclick="window.print()" style="background:#e11d48;color:#fff;border:none;padding:8px 16px;border-radius:6px;font-weight:700;cursor:pointer;">Imprimir / Salvar PDF</button>
  </div>
  <h1 style="font-size:18px;color:#9f1239;margin:0 0 4px 0;">PLANO DE SEGURANÇA COLABORATIVO</h1>
  <p style="font-size:12px;color:#475569;margin:0 0 18px 0;">
    Paciente: <strong>${p.name || 'Paciente'}</strong> • Profissional: ${p.psychologistName || 'Psicólogo(a)'} (CRP ${p.crp || '-'}) • Data: ${new Date().toLocaleDateString('pt-BR')}
  </p>
  ${section('1', 'Meus sinais de alerta (pensamentos, imagens, humor, comportamentos)', plan.sinaisDeAlerta)}
  ${section('2', 'Estratégias internas de enfrentamento (o que posso fazer sozinho/a)', plan.estrategiasInternas)}
  ${section('3', 'Pessoas e ambientes seguros que ajudam a me distrair', plan.pessoasELugaresDistracao)}
  ${section('4', 'Pessoas de apoio a quem posso pedir ajuda (nome e telefone)', plan.pessoasDeApoioContatos)}
  ${section('5', 'Profissionais e serviços de urgência 24h (CVV 188, SAMU 192, CAPS, UPA)', plan.profissionaisEServicosUrgencia)}
  ${section('6', 'Tornando o ambiente mais seguro (redução de acesso a meios)', plan.reducaoAcessoMeios)}
  ${section('7', 'Minhas razões importantes para viver', plan.razoesParaViver)}
  ${section('8', 'Horários de monitoramento e combinados de atendimento', plan.horariosMonitoramentoECombinados)}
</body>
</html>`;

  const win = window.open('', '_blank');
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}

export function exportTdmEcosystemFullReport(
  assessment: TdmEcosystemAssessment,
  settings?: { professionalLogo?: string; professionalSignature?: string }
): void {
  const activeType = assessment.laudoData?.activeDocType || 'laudo';
  const existingText =
    activeType === 'laudo'
      ? assessment.laudoData?.laudoText
      : activeType === 'devolutiva'
      ? assessment.laudoData?.devolutivaText
      : activeType === 'encaminhamento'
      ? assessment.laudoData?.encaminhamentoText
      : assessment.laudoData?.prontuarioText;

  if (existingText && existingText.trim().length > 40) {
    exportTdmDocumentToHtml(assessment, activeType, existingText, settings);
    return;
  }

  const p = assessment.patientInfo;
  const phqApps = assessment.phq9Data?.applications || [];
  const latestPhq = phqApps.length ? phqApps[phqApps.length - 1] : null;
  const latestBdi = assessment.psychometricsData?.bdi2Applications?.slice(-1)[0];
  const latestEbadep = assessment.psychometricsData?.ebadepApplications?.slice(-1)[0];
  const latestGad = assessment.psychometricsData?.gad7Applications?.slice(-1)[0];
  const whodas = assessment.functioningData?.whodas;
  const criteriaPresent = Object.values(assessment.interviewData?.criteriaA || []).filter(
    c => c.status === 'presente'
  ).length;
  const bipolarStatus = assessment.diferenciaisData?.bipolarityGate?.status || 'nao_investigado';
  const pendingAlerts = (assessment.safetyData?.alerts || []).filter(
    a => a.status !== 'revisado_resolvido'
  ).length;

  const fallbackSummary = [
    `RELATÓRIO CLÍNICO INTEGRATIVO — ECOSSISTEMA DEPRESSÃO MAIOR (TDM)`,
    `Paciente: ${p.name || 'Não informado'} (${p.age || 'Idade não informada'})`,
    `Profissional: ${p.psychologistName || 'Psicólogo(a)'} — CRP: ${p.crp || 'Não informado'}`,
    ``,
    `1. ACOLHIMENTO E ANAMNESE`,
    `Queixa principal: ${assessment.anamneseData?.queixaPrincipal || 'Não preenchida.'}`,
    `Início e mudança vs. baseline: ${assessment.anamneseData?.inicioEMudancaBaseline || 'Não preenchido.'}`,
    `Modalidade: ${assessment.anamneseData?.atendimentoRemoto?.modalidade || 'Não definida'}`,
    ``,
    `2. TRIAGEM E EVOLUÇÃO (PHQ-9)`,
    latestPhq
      ? `Último PHQ-9 (${latestPhq.date}): ${latestPhq.totalScore}/27 — Intensidade de sintomas: ${latestPhq.intensityBand} (PHQ-2: ${latestPhq.phq2Score}/6; Item 9: ${latestPhq.item9Positive ? 'Positivo — revisão humana acionada' : 'Negativo'}). Total de aplicações: ${phqApps.length}.`
      : 'PHQ-9 ainda não aplicado.',
    ``,
    `3. ENTREVISTA DIAGNÓSTICA ESTRUTURADA (DSM-5-TR)`,
    `Critérios A presentes: ${criteriaPresent}/9.`,
    `Síntese da entrevista: ${assessment.interviewData?.sinteseEntrevista || 'Não preenchida.'}`,
    ``,
    `4. SEGURANÇA CLÍNICA (C-SSRS)`,
    `C-SSRS registrada: ${assessment.safetyData?.cssrs?.evaluatedAt ? 'Sim' : 'Pendente'}.`,
    `Alertas pendentes de revisão humana: ${pendingAlerts}.`,
    `Formulação de segurança: ${assessment.safetyData?.formulacaoClinica?.ideacaoAtualEIntencao || 'Não registrada.'}`,
    ``,
    `5. DIFERENCIAIS E PORTÃO DE BIPOLARIDADE`,
    `Status da investigação de bipolaridade: ${bipolarStatus}.`,
    `Conclusão diferencial: ${assessment.diferenciaisData?.conclusaoDiferencial || 'Não preenchida.'}`,
    ``,
    `6. FUNCIONAMENTO E WHODAS 2.0`,
    whodas
      ? `WHODAS 2.0 Funcionalidade Geral: ${whodas.globalScore0to100}/100 (soma simples: ${whodas.totalSimpleScore}).`
      : 'WHODAS 2.0 não preenchido.',
    ``,
    `7. PSICOMETRIA COMPLEMENTAR`,
    `- BDI-II: ${latestBdi ? `${latestBdi.totalScore}/63 (${latestBdi.intensityBand}) em ${latestBdi.date}` : 'Não aplicado'}`,
    `- EBADEP-A: ${latestEbadep ? `Bruto ${latestEbadep.rawScore}/135 (${latestEbadep.referenceBand}) em ${latestEbadep.date}` : 'Não aplicada'}`,
    `- GAD-7: ${latestGad ? `${latestGad.totalScore}/21 (${latestGad.intensityBand}) em ${latestGad.date}` : 'Não aplicado'}`,
    ``,
    `8. CONCLUSÃO CLÍNICA HUMANA`,
    assessment.laudoData?.conclusaoClinicaHumana || 'Em elaboração pelo profissional responsável.'
  ].join('\n');

  exportTdmDocumentToHtml(assessment, 'laudo', fallbackSummary, settings);
}
