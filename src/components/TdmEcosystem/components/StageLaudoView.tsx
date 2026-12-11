import React, { useState } from 'react';
import { TdmEcosystemAssessment, TdmLaudoData, TdmDocumentType } from '../types';
import { evaluateTdmClinicalSynthesis } from '../lib/scoring';
import { exportTdmDocumentToHtml } from '../utils/export';
import { analyzeTdmEcosystemAssessment } from '../../../services/geminiService';
import { FileText, Sparkles, Printer, Save, Copy, Check, ShieldCheck } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface StageLaudoViewProps {
  assessment: TdmEcosystemAssessment;
  settings?: { professionalLogo?: string; professionalSignature?: string };
  onUpdate: (data: TdmLaudoData) => void;
  onSaveToProntuario: () => void;
  isSaving?: boolean;
}

function buildDefaultDraft(assessment: TdmEcosystemAssessment, docType: TdmDocumentType): string {
  const p = assessment.patientInfo;
  const synth = evaluateTdmClinicalSynthesis(assessment);
  const latestPhq9 = synth.latestPhq9;
  const latestGad7 = assessment.psychometricsData?.gad7Applications?.slice(-1)[0];
  const latestBdi2 = assessment.psychometricsData?.bdi2Applications?.slice(-1)[0];
  const latestEbadep = assessment.psychometricsData?.ebadepApplications?.slice(-1)[0];
  const whodas = assessment.functioningData?.whodas;

  if (docType === 'encaminhamento') {
    return `ENCAMINHAMENTO CLÍNICO MULTIPROFISSIONAL\n\nPaciente: ${p.name || '[Nome]'} (${p.age || 'Idade não informada'})\nData: ${new Date().toLocaleDateString('pt-BR')}\n\nEncaminho o(a) paciente para avaliação médica/psiquiátrica complementar no contexto de investigação de quadro depressivo.\n\nSÍNTESE CLÍNICA:\n- Queixa principal: ${assessment.anamneseData?.queixaPrincipal || 'Não informada.'}\n- PHQ-9 mais recente: ${latestPhq9 ? `${latestPhq9.totalScore}/27 (intensidade de sintomas: ${latestPhq9.intensityBand}, em ${latestPhq9.date})` : 'Não aplicado.'}\n- Investigação longitudinal de bipolaridade: ${assessment.diferenciaisData?.bipolarityGate?.status || 'nao_investigado'}.\n- Segurança clínica (C-SSRS): ${synth.cssrsSummary.anyRecentIdeation ? `Ideação recente tipo ${synth.cssrsSummary.highestRecentIdeationType}/5 documentada; plano de segurança em curso.` : 'Sem relato de ideação recente na última avaliação.'}\n\nColoco-me à disposição para discussão compartilhada do caso.\n${p.psychologistName || 'Psicólogo(a)'} — CRP ${p.crp || '00/00000'}`;
  }

  return `${docType === 'laudo' ? 'LAUDO PSICOLÓGICO CLÍNICO (Resolução CFP nº 06/2019)' : docType === 'devolutiva' ? 'RELATÓRIO DE DEVOLUTIVA CLÍNICA' : 'REGISTRO INTEGRATIVO DE PRONTUÁRIO'}\n\nI. IDENTIFICAÇÃO\nNome: ${p.name || '[Nome do Paciente]'}\nIdade: ${p.age || 'Não informada'}\nPsicólogo(a): ${p.psychologistName || 'Psicólogo(a)'} — CRP: ${p.crp || '00/00000'}\n\nII. DESCRIÇÃO DA DEMANDA\n${assessment.anamneseData?.queixaPrincipal || 'Demanda de avaliação clínica de sintomas depressivos e impacto funcional.'}\n\nIII. PROCEDIMENTOS UTILIZADOS\n- Acolhimento clínico e anamnese longitudinal.\n- Entrevista clínica estruturada (critérios DSM-5-TR e exame do estado mental).\n- Avaliação de segurança clínica apoiada pela C-SSRS.\n${latestPhq9 ? '- PHQ-9 (versão brasileira) para mensuração de intensidade sintomatológica.\n' : ''}${latestBdi2 ? '- BDI-II (Inventário de Depressão de Beck – II).\n' : ''}${latestEbadep ? '- EBADEP-A (Escala Baptista de Depressão).\n' : ''}${latestGad7 ? '- GAD-7 (avaliação de sintomas ansiosos).\n' : ''}${whodas ? '- WHODAS 2.0 (36 itens) para avaliação de funcionalidade.\n' : ''}\nIV. ANÁLISE INTEGRADA\n- Intensidade de sintomas pelo PHQ-9: ${latestPhq9 ? `${latestPhq9.totalScore}/27 (${latestPhq9.intensityBand})` : 'Pendente'}.\n- Entrevista DSM-5-TR: ${synth.presentCount}/9 critérios A presentes.\n- Diferenciais e Bipolaridade: ${synth.bipolarInvestigated ? `Bipolaridade investigada (${assessment.diferenciaisData?.bipolarityGate?.status}).` : 'ATENÇÃO: Bipolaridade ainda não investigada (lacuna clínica aberta).'}\n- Funcionalidade (WHODAS 2.0): ${whodas ? `${whodas.globalScore0to100}/100.` : 'Avaliada via entrevista funcional.'}\n\nV. CONCLUSÃO CLÍNICA E ENCAMINHAMENTOS\n${assessment.laudoData?.conclusaoClinicaHumana || '[Inserir conclusão fundamentada pelo profissional após revisão das evidências e lacunas.]'}`;
}

export default function StageLaudoView({
  assessment,
  settings,
  onUpdate,
  onSaveToProntuario,
  isSaving = false
}: StageLaudoViewProps) {
  const [docType, setDocType] = useState<TdmDocumentType>(assessment.laudoData?.activeDocType || 'laudo');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const data: TdmLaudoData = {
    activeDocType: docType,
    finalidade: assessment.laudoData?.finalidade || 'Avaliação Clínica de Transtorno Depressivo Maior (TDM)',
    solicitante: assessment.laudoData?.solicitante || 'O próprio paciente / Equipe assistente',
    conclusaoClinicaHumana: assessment.laudoData?.conclusaoClinicaHumana || '',
    incertezasELacunas: assessment.laudoData?.incertezasELacunas || '',
    encaminhamentosEPlano: assessment.laudoData?.encaminhamentosEPlano || '',
    laudoText: assessment.laudoData?.laudoText || buildDefaultDraft(assessment, 'laudo'),
    devolutivaText: assessment.laudoData?.devolutivaText || buildDefaultDraft(assessment, 'devolutiva'),
    encaminhamentoText: assessment.laudoData?.encaminhamentoText || buildDefaultDraft(assessment, 'encaminhamento'),
    prontuarioText: assessment.laudoData?.prontuarioText || buildDefaultDraft(assessment, 'prontuario'),
    humanReviewed: assessment.laudoData?.humanReviewed || false
  };

  const textKeyMap: Record<TdmDocumentType, keyof TdmLaudoData> = {
    laudo: 'laudoText',
    devolutiva: 'devolutivaText',
    encaminhamento: 'encaminhamentoText',
    prontuario: 'prontuarioText'
  };

  const activeText = String(data[textKeyMap[docType]] || '');

  const commit = (patch: Partial<TdmLaudoData>) => {
    onUpdate({
      ...data,
      ...patch,
      activeDocType: docType,
      completedAt: new Date().toISOString()
    });
  };

  const handleGenerateAi = async () => {
    try {
      setIsGenerating(true);
      toast.loading('Gerando rascunho clínico integrativo com IA...', { id: 'tdm-ai' });
      const synth = evaluateTdmClinicalSynthesis(assessment);
      const generated = await analyzeTdmEcosystemAssessment(
        {
          name: assessment.patientInfo.name,
          age: assessment.patientInfo.age,
          education: assessment.patientInfo.education,
          profession: assessment.patientInfo.profession
        },
        docType,
        {
          anamnese: JSON.stringify(assessment.anamneseData || 'Não preenchida'),
          phq9History: JSON.stringify(assessment.phq9Data?.applications || []),
          interviewDsm5: JSON.stringify(assessment.interviewData || 'Não preenchida'),
          safetyAndCssrs: JSON.stringify({
            cssrs: assessment.safetyData?.cssrs,
            formulacao: assessment.safetyData?.formulacaoClinica,
            alertasPendentes: synth.pendingSafetyAlerts.length
          }),
          diferenciaisEBipolaridade: JSON.stringify(assessment.diferenciaisData || 'Não investigados'),
          funcionamentoEWhodas: JSON.stringify(assessment.functioningData || 'Não preenchido'),
          psicometriaComplementar: JSON.stringify(assessment.psychometricsData || 'Não aplicada'),
          acompanhamentoLongitudinal: JSON.stringify(assessment.longitudinalData || 'Sem revisões'),
          lacunasNaoInvestigadas: synth.missingGaps.join('; ') || 'Nenhuma lacuna crítica aberta.'
        }
      );
      commit({ [textKeyMap[docType]]: generated, humanReviewed: false });
      toast.success('Rascunho gerado! Revise e valide clinicamente antes de emitir.', { id: 'tdm-ai' });
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao gerar síntese com IA.', { id: 'tdm-ai' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(activeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Texto copiado.');
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-text-main flex items-center gap-2">
            <FileText size={18} className="text-indigo-400" />
            9. Documentação Clínica & Laudo Integrativo (CFP nº 06/2019)
          </h2>
          <p className="text-xs text-text-dim mt-0.5">
            Rascunhos revisáveis de Prontuário, Devolutiva, Encaminhamento e Laudo. Diagnóstico, conduta e assinatura permanecem estritamente humanos.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleGenerateAi}
            disabled={isGenerating}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 hover:opacity-90 text-white text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Sparkles size={14} /> {isGenerating ? 'Sintetizando...' : 'Gerar Rascunho com IA'}
          </button>
          <button
            onClick={() => exportTdmDocumentToHtml(assessment, docType, activeText, settings)}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-text-main text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer size={14} /> Imprimir / PDF
          </button>
        </div>
      </div>

      {/* Seletor do Tipo de Documento */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['laudo', 'Laudo Psicológico (CFP)'],
            ['devolutiva', 'Devolutiva ao Paciente'],
            ['encaminhamento', 'Encaminhamento Multiprofissional'],
            ['prontuario', 'Síntese de Prontuário']
          ] as const
        ).map(([type, label]) => (
          <button
            key={type}
            onClick={() => {
              setDocType(type);
              commit({ activeDocType: type });
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              docType === type
                ? 'bg-indigo-500 text-white border-indigo-400'
                : 'bg-bg-card text-text-dim border-border-subtle'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Conclusão Clínica Humana */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-4 space-y-3">
        <label className="block text-[11px] font-black uppercase tracking-wider text-indigo-400">
          Conclusão Clínica Fundamentada (Decisão Profissional Humana)
        </label>
        <textarea
          rows={2}
          value={data.conclusaoClinicaHumana}
          onChange={e => commit({ conclusaoClinicaHumana: e.target.value })}
          placeholder="Registre sua conclusão diagnóstica ou hipótese fundamentada, incertezas e próximos passos..."
          className="w-full rounded-xl bg-white/[0.03] border border-border-subtle px-3 py-2 text-xs text-text-main"
        />
      </div>

      {/* Editor do Documento */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-text-dim">
            Editor de Documento ({docType.toUpperCase()})
          </span>
          <button
            onClick={handleCopy}
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-text-main flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>
        </div>

        <textarea
          rows={18}
          value={activeText}
          onChange={e => commit({ [textKeyMap[docType]]: e.target.value })}
          className="w-full rounded-xl bg-black/20 border border-border-subtle p-4 text-xs text-text-main font-mono leading-relaxed focus:outline-none focus:border-indigo-400"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <label className="flex items-center gap-2 text-xs text-emerald-300 font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={data.humanReviewed}
              onChange={e => commit({ humanReviewed: e.target.checked })}
              className="accent-emerald-500"
            />
            <ShieldCheck size={15} />
            <span>Confirmo revisão clínica humana e responsabilidade profissional sobre este documento</span>
          </label>

          <button
            onClick={onSaveToProntuario}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase flex items-center gap-2 cursor-pointer"
          >
            <Save size={14} /> {isSaving ? 'Salvando...' : 'Salvar no Prontuário'}
          </button>
        </div>
      </div>
    </div>
  );
}
