import React from 'react';
import { TdmEcosystemAssessment, TdmEvaluationStage } from '../types';
import { evaluateTdmClinicalSynthesis } from '../lib/scoring';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  GitBranch,
  ShieldAlert,
  Stethoscope,
  ArrowRight,
  CheckCircle2,
  Info,
  Zap,
  Save,
  Printer,
  RotateCcw
} from 'lucide-react';

interface StageOverviewViewProps {
  assessment: TdmEcosystemAssessment;
  onSelectStage: (stage: TdmEvaluationStage) => void;
  onSimulate?: () => void;
  onClearSimulation?: () => void;
  onSaveToProntuario?: () => void;
  onPrintReport?: () => void;
  isSaving?: boolean;
}

export default function StageOverviewView({
  assessment,
  onSelectStage,
  onSimulate,
  onClearSimulation,
  onSaveToProntuario,
  onPrintReport,
  isSaving = false
}: StageOverviewViewProps) {
  const synth = evaluateTdmClinicalSynthesis(assessment);
  const latestPhq9 = synth.latestPhq9;
  const latestGad7 = assessment.psychometricsData?.gad7Applications?.slice(-1)[0];
  const latestBdi2 = assessment.psychometricsData?.bdi2Applications?.slice(-1)[0];
  const latestEbadep = assessment.psychometricsData?.ebadepApplications?.slice(-1)[0];
  const whodas = assessment.functioningData?.whodas;
  const goals = assessment.functioningData?.goals || [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Barra de Ações Rápidas da Tela Principal */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-bg-card border border-border-subtle p-4">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-text-main">
            Painel Clínico Integrativo — Depressão Maior (TDM)
          </h2>
          <p className="text-[11px] text-text-dim">
            Todas as alterações são salvas automaticamente no dispositivo e sincronizadas no prontuário.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onSimulate && (
            <button
              onClick={onSimulate}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-black uppercase tracking-wider cursor-pointer transition-all"
              title="Preencher todos os 9 módulos com um caso clínico simulado"
            >
              <Zap size={14} /> Simular
            </button>
          )}
          {onClearSimulation && (
            <button
              onClick={onClearSimulation}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-black uppercase tracking-wider cursor-pointer transition-all"
              title="Limpar simulação / zerar dados preenchidos deste paciente"
            >
              <RotateCcw size={14} /> Limpar Simulação
            </button>
          )}
          {onSaveToProntuario && (
            <button
              onClick={onSaveToProntuario}
              disabled={isSaving}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-black uppercase tracking-wider cursor-pointer transition-all disabled:opacity-50"
            >
              <Save size={14} /> {isSaving ? 'Salvando...' : 'Salvar'}
            </button>
          )}
          {onPrintReport && (
            <button
              onClick={onPrintReport}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-text-main text-xs font-bold uppercase tracking-wider cursor-pointer transition-all"
            >
              <Printer size={14} /> Imprimir
            </button>
          )}
        </div>
      </div>

      {/* Banner Princípio Clínico */}
      <div className="rounded-2xl bg-indigo-500/10 border border-indigo-500/25 p-4 flex items-start gap-3">
        <Info size={18} className="text-indigo-400 shrink-0 mt-0.5" />
        <div className="text-xs text-text-main/90 leading-relaxed">
          <strong className="text-indigo-300">Princípio Clínico (NICE NG222 / DSM-5-TR / CFP):</strong> Escalas quantificam
          intensidade de sintomas e evolução; o diagnóstico de Transtorno Depressivo Maior resulta exclusivamente da
          avaliação clínica integrada (intensidade, duração, trajetória, exclusão de bipolaridade e impacto funcional).
          Campos vazios permanecem como <strong>“não investigado”</strong> e nunca são convertidos em “ausente”.
        </div>
      </div>

      {/* Alerta de Segurança em Destaque */}
      {synth.pendingSafetyAlerts.length > 0 && (
        <div className="rounded-2xl bg-rose-500/15 border border-rose-500/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert size={22} className="text-rose-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-rose-300">
                Atenção Clínica: {synth.pendingSafetyAlerts.length} alerta(s) de segurança aguardando revisão humana
              </h4>
              <p className="text-xs text-rose-200/80 mt-1">
                {synth.pendingSafetyAlerts[0]?.source}: {synth.pendingSafetyAlerts[0]?.summary}
              </p>
            </div>
          </div>
          <button
            onClick={() => onSelectStage('seguranca')}
            className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black uppercase tracking-wider cursor-pointer shrink-0"
          >
            Abrir Módulo de Segurança
          </button>
        </div>
      )}

      {/* PAINEL DE 5 ÁREAS CLÍNICAS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Área 1: Sintomas */}
        <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">1. Sintomas</span>
              <ClipboardCheck size={16} className="text-indigo-400" />
            </div>
            {latestPhq9 ? (
              <div className="space-y-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-text-main">{latestPhq9.totalScore}</span>
                  <span className="text-xs text-text-dim">/ 27 (PHQ-9)</span>
                </div>
                <p className="text-xs text-indigo-300 font-semibold">
                  Intensidade pelo PHQ-9: {latestPhq9.intensityBand}
                </p>
                <p className="text-[11px] text-text-dim">
                  Data: {latestPhq9.date} • Aplicações registradas: {assessment.phq9Data?.applications.length || 0}
                </p>
              </div>
            ) : (
              <p className="text-xs text-text-dim">PHQ-9 ainda não aplicado para este paciente.</p>
            )}
            <div className="mt-3 pt-3 border-t border-border-subtle space-y-1 text-[11px] text-text-dim">
              <div>BDI-II: {latestBdi2 ? `${latestBdi2.totalScore}/63 (${latestBdi2.intensityBand})` : 'Não aplicado'}</div>
              <div>EBADEP-A: {latestEbadep ? `${latestEbadep.rawScore}/135 (${latestEbadep.referenceBand})` : 'Não aplicado'}</div>
              <div>GAD-7: {latestGad7 ? `${latestGad7.totalScore}/21 (${latestGad7.intensityBand})` : 'Não aplicado'}</div>
            </div>
          </div>
          <button
            onClick={() => onSelectStage('phq9')}
            className="w-full py-2 px-3 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-[11px] font-bold flex items-center justify-between cursor-pointer"
          >
            <span>Abrir PHQ-9 / Sintomas</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Área 2: Funcionamento */}
        <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-sky-400">2. Funcionamento</span>
              <Activity size={16} className="text-sky-400" />
            </div>
            {whodas ? (
              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-text-main">{whodas.globalScore0to100}</span>
                  <span className="text-xs text-text-dim">/ 100 (WHODAS 2.0)</span>
                </div>
                <p className="text-[11px] text-text-dim">
                  0 = nenhuma deficiência • 100 = deficiência completa
                </p>
              </div>
            ) : (
              <p className="text-xs text-text-dim">WHODAS 2.0 opcional não preenchido.</p>
            )}
            <div className="mt-3 pt-3 border-t border-border-subtle text-[11px] text-text-dim space-y-1">
              <div>Metas funcionais ativas: <strong className="text-text-main">{goals.length}</strong></div>
              <div>
                Entrevista funcional:{' '}
                <strong className="text-text-main">
                  {assessment.functioningData?.entrevistaFuncional?.trabalhoOuEstudos ? 'Documentada' : 'Pendente'}
                </strong>
              </div>
            </div>
          </div>
          <button
            onClick={() => onSelectStage('funcionamento')}
            className="w-full py-2 px-3 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 text-[11px] font-bold flex items-center justify-between cursor-pointer"
          >
            <span>Avaliação Funcional & WHODAS</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Área 3: Histórico */}
        <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-violet-400">3. Histórico & Contexto</span>
              <BookOpen size={16} className="text-violet-400" />
            </div>
            <p className="text-xs text-text-main line-clamp-3">
              {assessment.anamneseData?.queixaPrincipal || 'Acolhimento e anamnese inicial ainda não registrados.'}
            </p>
            <div className="mt-3 pt-3 border-t border-border-subtle text-[11px] text-text-dim space-y-1">
              <div>
                Modalidade:{' '}
                <strong className="text-text-main uppercase">
                  {assessment.anamneseData?.atendimentoRemoto?.modalidade || 'Não definida'}
                </strong>
              </div>
              <div>
                Revisões longitudinais:{' '}
                <strong className="text-text-main">{assessment.longitudinalData?.reviews?.length || 0}</strong>
              </div>
            </div>
          </div>
          <button
            onClick={() => onSelectStage('anamnese')}
            className="w-full py-2 px-3 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 text-violet-300 text-[11px] font-bold flex items-center justify-between cursor-pointer"
          >
            <span>Abrir Anamnese & Contingência</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Área 4: Segurança */}
        <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-rose-400">4. Segurança Clínica</span>
              <ShieldAlert size={16} className="text-rose-400" />
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-text-dim">C-SSRS avaliada:</span>
                <strong className="text-text-main">
                  {assessment.safetyData?.cssrs?.evaluatedAt ? 'Sim' : 'Pendente'}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-dim">Ideação recente (C-SSRS):</span>
                <strong className={synth.cssrsSummary.anyRecentIdeation ? 'text-rose-400' : 'text-text-main'}>
                  {synth.cssrsSummary.anyRecentIdeation
                    ? `Tipo ${synth.cssrsSummary.highestRecentIdeationType}/5`
                    : assessment.safetyData?.cssrs?.evaluatedAt
                    ? 'Não relatada'
                    : 'Não investigada'}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-dim">Alertas pendentes:</span>
                <strong className={synth.pendingSafetyAlerts.length > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                  {synth.pendingSafetyAlerts.length}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-dim">Plano de Segurança:</span>
                <strong className="text-text-main">
                  {assessment.safetyData?.safetyPlan?.updatedAt ? 'Elaborado' : 'Não elaborado'}
                </strong>
              </div>
            </div>
          </div>
          <button
            onClick={() => onSelectStage('seguranca')}
            className="w-full py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-[11px] font-bold flex items-center justify-between cursor-pointer"
          >
            <span>C-SSRS, Alertas & Plano</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Área 5: Hipóteses & Lacunas */}
        <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 flex flex-col justify-between gap-4 md:col-span-2">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                5. Hipóteses, Evidências & Informações Faltantes
              </span>
              <Stethoscope size={16} className="text-emerald-400" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <div className="text-[10px] text-text-dim uppercase font-bold">DSM-5-TR Critérios A</div>
                <div className="text-lg font-black text-text-main mt-0.5">{synth.presentCount} / 9 presentes</div>
                <div className="text-[10px] text-text-dim">
                  {synth.corePresent ? 'Humor ou Anedonia: Presente' : 'Núcleo (A1/A2) pendente'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <div className="text-[10px] text-text-dim uppercase font-bold">Portão Bipolaridade</div>
                <div className="text-sm font-black mt-1">
                  {synth.bipolarSuspected ? (
                    <span className="text-amber-400">Hipótese Ativa / Investigar</span>
                  ) : synth.bipolarInvestigated ? (
                    <span className="text-emerald-400">Investigada</span>
                  ) : (
                    <span className="text-rose-400">Não investigada</span>
                  )}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <div className="text-[10px] text-text-dim uppercase font-bold">Lacunas Abertas</div>
                <div className="text-lg font-black text-text-main mt-0.5">{synth.missingGaps.length}</div>
                <div className="text-[10px] text-text-dim">Pendências de investigação</div>
              </div>
            </div>

            {synth.missingGaps.length > 0 ? (
              <div className="space-y-1.5">
                {synth.missingGaps.map((gap, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-amber-300/90">
                    <AlertTriangle size={13} className="shrink-0" />
                    <span>{gap}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold">
                <CheckCircle2 size={14} />
                <span>Núcleo obrigatório (PHQ-9, DSM-5-TR, Bipolaridade e Segurança) devidamente investigado.</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onSelectStage('entrevista')}
              className="py-2 px-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-[11px] font-bold flex items-center gap-2 cursor-pointer"
            >
              <Stethoscope size={13} /> Entrevista DSM-5-TR
            </button>
            <button
              onClick={() => onSelectStage('diferenciais')}
              className="py-2 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-[11px] font-bold flex items-center gap-2 cursor-pointer"
            >
              <GitBranch size={13} /> Diferenciais & Bipolaridade
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
