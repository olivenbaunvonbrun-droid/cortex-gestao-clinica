import React, { useState, useEffect } from 'react';
import { TdmInterviewData, CriterionStatus } from '../types';
import { DSM5_TDM_CRITERIA_A, createInitialCriteriaA } from '../data/dsm5TdmData';
import { Stethoscope, ArrowRight, Info, ShieldAlert } from 'lucide-react';

interface StageInterviewViewProps {
  interviewData?: TdmInterviewData;
  onUpdate: (data: TdmInterviewData) => void;
  onOpenSafetyStage: () => void;
  onNextStage: () => void;
}

const DEFAULT_INTERVIEW: TdmInterviewData = {
  instrumentNote: 'roteiro_clinico_dsm5tr',
  criteriaA: createInitialCriteriaA(),
  mesmoPeriodoDuasSemanas: 'nao_investigado',
  sofrimentoOuPrejuizoClinico: 'nao_investigado',
  sofrimentoEvidencia: '',
  exclusaoSubstanciaOuCondicaoMedica: 'nao_investigado',
  exclusaoPsicotico: 'nao_investigado',
  ausenciaManiaOuHipomania: 'nao_investigado',
  especificadores: {
    comCaracteristicasAnsiosas: false,
    comCaracteristicasMelancolicas: false,
    comCaracteristicasAtipicas: false,
    comCaracteristicasMistas: false,
    comCaracteristicasPsicoticas: false,
    comInicioPeriparto: false,
    comPadraoSazonal: false,
    episodioUnicoOuRecorrente: 'nao_definido',
    gravidadeClinicaJulgada: 'nao_definido'
  },
  exameEstadoMental: {
    aparenciaEComportamento: '',
    humorEAfeto: '',
    falaEPensamento: '',
    psicomotricidade: '',
    cognicaoEInsight: ''
  },
  sinteseEntrevista: ''
};

const STATUS_OPTIONS: { value: CriterionStatus; label: string; cls: string }[] = [
  { value: 'nao_investigado', label: 'Não investigado', cls: 'bg-white/5 text-text-dim border-white/10' },
  { value: 'presente', label: '+ Presente (Limiar)', cls: 'bg-indigo-500 text-white border-indigo-400' },
  { value: 'ausente', label: '- Ausente / Sublimiar', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  { value: 'incerto', label: '? Incerto', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' }
];

export default function StageInterviewView({
  interviewData,
  onUpdate,
  onOpenSafetyStage,
  onNextStage
}: StageInterviewViewProps) {
  const [data, setData] = useState<TdmInterviewData>(() => ({
    ...DEFAULT_INTERVIEW,
    ...interviewData,
    criteriaA: { ...createInitialCriteriaA(), ...interviewData?.criteriaA },
    especificadores: { ...DEFAULT_INTERVIEW.especificadores, ...interviewData?.especificadores },
    exameEstadoMental: { ...DEFAULT_INTERVIEW.exameEstadoMental, ...interviewData?.exameEstadoMental }
  }));

  useEffect(() => {
    if (interviewData) {
      setData(prev => ({
        ...prev,
        ...interviewData,
        criteriaA: { ...createInitialCriteriaA(), ...interviewData.criteriaA }
      }));
    }
  }, [interviewData]);

  const commit = (updated: TdmInterviewData) => {
    const withTs = { ...updated, completedAt: new Date().toISOString() };
    setData(withTs);
    onUpdate(withTs);
  };

  const presentCount = Object.values(data.criteriaA).filter(c => c.status === 'presente').length;
  const coreMet = data.criteriaA.A1?.status === 'presente' || data.criteriaA.A2?.status === 'presente';

  const inputCls =
    'w-full rounded-lg bg-white/[0.03] border border-border-subtle px-2.5 py-1.5 text-xs text-text-main placeholder:text-text-dim/40 focus:outline-none focus:border-indigo-400';

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-text-main flex items-center gap-2">
            <Stethoscope size={18} className="text-indigo-400" />
            3. Entrevista Diagnóstica Estruturada — Critérios DSM-5-TR (Núcleo Obrigatório)
          </h2>
          <p className="text-xs text-text-dim mt-0.5">
            Roteiro clínico estruturado (lógica modular + / - inspirada na SCID-5-CV). Não substitui o manual licenciado da SCID-5-CV ou MINI.
          </p>
        </div>
        <button
          onClick={onNextStage}
          className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0"
        >
          <span>Ir para Segurança & C-SSRS</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Resumo de Critérios + Tipo de Entrevista */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Info size={16} className="text-indigo-400" />
          <div className="text-xs">
            <span className="text-text-dim">Critérios A presentes (+): </span>
            <strong className={presentCount >= 5 && coreMet ? 'text-indigo-300' : 'text-text-main'}>
              {presentCount} / 9
            </strong>
            <span className="text-text-dim ml-2">
              ({coreMet ? 'Humor deprimido ou Anedonia presente' : 'Exige A1 ou A2 presente'})
            </span>
          </div>
        </div>

        <select
          value={data.instrumentNote}
          onChange={e => commit({ ...data, instrumentNote: e.target.value as any })}
          className="rounded-lg bg-bg-card border border-border-subtle px-3 py-1.5 text-xs text-text-main"
        >
          <option value="roteiro_clinico_dsm5tr">Roteiro Clínico Estruturado DSM-5-TR (Cortex)</option>
          <option value="scid_5_cv_externa">Entrevista SCID-5-CV (aplicada com manual oficial)</option>
          <option value="mini_externa">Entrevista MINI (aplicada com licença oficial)</option>
        </select>
      </div>

      {/* 9 Critérios A com os 5 campos obrigatórios */}
      <div className="space-y-4">
        {DSM5_TDM_CRITERIA_A.map(def => {
          const rec = data.criteriaA[def.id];
          return (
            <div
              key={def.id}
              className={`rounded-2xl bg-bg-card border p-4 space-y-3 ${
                def.id === 'A9' && rec?.status === 'presente'
                  ? 'border-rose-500/50 bg-rose-500/[0.04]'
                  : 'border-border-subtle'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 text-[10px] font-black">
                      {def.code}
                    </span>
                    {def.isCore && (
                      <span className="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-300 text-[9px] font-black uppercase">
                        Critério Nuclear
                      </span>
                    )}
                    <h4 className="text-xs font-bold text-text-main">{def.title}</h4>
                  </div>
                  <p className="text-[11px] text-text-dim mt-1">
                    <strong>Frequência:</strong> {def.frequencyRule} • {def.guidingPrompt}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1 shrink-0">
                  {STATUS_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() =>
                        commit({
                          ...data,
                          criteriaA: {
                            ...data.criteriaA,
                            [def.id]: { ...rec, status: opt.value }
                          }
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        rec?.status === opt.value
                          ? opt.cls
                          : 'bg-white/[0.02] text-text-dim/70 border-white/5 hover:bg-white/5'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {def.id === 'A9' && (rec?.status === 'presente' || rec?.status === 'incerto') && (
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-rose-200 font-semibold">
                    Critério A9 sinalizado: realize avaliação direta na C-SSRS e documente formulação de segurança.
                  </span>
                  <button
                    onClick={onOpenSafetyStage}
                    className="px-3 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <ShieldAlert size={12} /> Abrir Segurança
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-text-dim mb-1">Evidência (relato / observação)</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={rec?.evidencia || ''}
                    onChange={e =>
                      commit({
                        ...data,
                        criteriaA: { ...data.criteriaA, [def.id]: { ...rec, evidencia: e.target.value } }
                      })
                    }
                    placeholder="Relato concreto ou observação..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-dim mb-1">Temporalidade (início / duração)</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={rec?.temporalidade || ''}
                    onChange={e =>
                      commit({
                        ...data,
                        criteriaA: { ...data.criteriaA, [def.id]: { ...rec, temporalidade: e.target.value } }
                      })
                    }
                    placeholder="Ex.: há 6 semanas, quase todo dia..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-dim mb-1">Mudança vs. habitual</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={rec?.mudancaBaseline || ''}
                    onChange={e =>
                      commit({
                        ...data,
                        criteriaA: { ...data.criteriaA, [def.id]: { ...rec, mudancaBaseline: e.target.value } }
                      })
                    }
                    placeholder="Diferença em relação ao baseline..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-dim mb-1">Explicações concorrentes</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={rec?.explicacoesConcorrentes || ''}
                    onChange={e =>
                      commit({
                        ...data,
                        criteriaA: {
                          ...data.criteriaA,
                          [def.id]: { ...rec, explicacoesConcorrentes: e.target.value }
                        }
                      })
                    }
                    placeholder="Sono, medicação, substância, doença..."
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Critérios B, C, D, E e Especificadores */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
        <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400">
          Critérios de Duração, Prejuízo, Exclusão e Especificadores DSM-5-TR
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(
            [
              ['mesmoPeriodoDuasSemanas', 'Coocorrência no mesmo período de ≥ 2 semanas'],
              ['sofrimentoOuPrejuizoClinico', 'Critério B: Sofrimento clinicamente significativo ou prejuízo funcional'],
              ['exclusaoSubstanciaOuCondicaoMedica', 'Critério C: Não atribuível a substância ou condição médica'],
              ['exclusaoPsicotico', 'Critério D: Não mais bem explicado por transtorno psicótico'],
              ['ausenciaManiaOuHipomania', 'Critério E: Nunca houve episódio maníaco ou hipomaníaco']
            ] as const
          ).map(([field, label]) => (
            <div key={field} className="p-3 rounded-xl bg-white/[0.02] border border-border-subtle space-y-2">
              <div className="text-xs font-bold text-text-main">{label}</div>
              <div className="flex flex-wrap gap-1">
                {STATUS_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => commit({ ...data, [field]: opt.value })}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                      data[field] === opt.value
                        ? opt.cls
                        : 'bg-white/[0.02] text-text-dim/70 border-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">Curso do episódio</label>
            <select
              value={data.especificadores.episodioUnicoOuRecorrente}
              onChange={e =>
                commit({
                  ...data,
                  especificadores: { ...data.especificadores, episodioUnicoOuRecorrente: e.target.value as any }
                })
              }
              className="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-xs text-text-main"
            >
              <option value="nao_definido">Não definido / Em investigação</option>
              <option value="unico">Episódio Único</option>
              <option value="recorrente">Episódio Recorrente</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">Gravidade clínica julgada (humana)</label>
            <select
              value={data.especificadores.gravidadeClinicaJulgada}
              onChange={e =>
                commit({
                  ...data,
                  especificadores: { ...data.especificadores, gravidadeClinicaJulgada: e.target.value as any }
                })
              }
              className="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-xs text-text-main"
            >
              <option value="nao_definido">Não definida</option>
              <option value="leve">Leve</option>
              <option value="moderado">Moderado</option>
              <option value="grave">Grave</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          {(
            [
              ['comCaracteristicasAnsiosas', 'Com características ansiosas'],
              ['comCaracteristicasMelancolicas', 'Com características melancólicas'],
              ['comCaracteristicasAtipicas', 'Com características atípicas'],
              ['comCaracteristicasMistas', 'Com características mistas'],
              ['comCaracteristicasPsicoticas', 'Com características psicóticas'],
              ['comInicioPeriparto', 'Com início no periparto'],
              ['comPadraoSazonal', 'Com padrão sazonal']
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-1.5 text-xs text-text-main cursor-pointer">
              <input
                type="checkbox"
                checked={data.especificadores[key]}
                onChange={e =>
                  commit({
                    ...data,
                    especificadores: { ...data.especificadores, [key]: e.target.checked }
                  })
                }
                className="accent-indigo-500"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Exame do Estado Mental & Síntese */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400">
          Exame do Estado Mental (EEM) e Síntese da Entrevista
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">Aparência, postura e comportamento</label>
            <input
              type="text"
              className={inputCls}
              value={data.exameEstadoMental.aparenciaEComportamento}
              onChange={e =>
                commit({
                  ...data,
                  exameEstadoMental: { ...data.exameEstadoMental, aparenciaEComportamento: e.target.value }
                })
              }
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">Humor e afeto</label>
            <input
              type="text"
              className={inputCls}
              value={data.exameEstadoMental.humorEAfeto}
              onChange={e =>
                commit({
                  ...data,
                  exameEstadoMental: { ...data.exameEstadoMental, humorEAfeto: e.target.value }
                })
              }
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">Fala, curso e conteúdo do pensamento</label>
            <input
              type="text"
              className={inputCls}
              value={data.exameEstadoMental.falaEPensamento}
              onChange={e =>
                commit({
                  ...data,
                  exameEstadoMental: { ...data.exameEstadoMental, falaEPensamento: e.target.value }
                })
              }
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">Psicomotricidade, cognição e insight</label>
            <input
              type="text"
              className={inputCls}
              value={data.exameEstadoMental.psicomotricidade}
              onChange={e =>
                commit({
                  ...data,
                  exameEstadoMental: { ...data.exameEstadoMental, psicomotricidade: e.target.value }
                })
              }
            />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-text-dim mb-1">Síntese clínica da entrevista (evidências a favor e contra)</label>
          <textarea
            rows={3}
            className={inputCls}
            value={data.sinteseEntrevista}
            onChange={e => commit({ ...data, sinteseEntrevista: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
