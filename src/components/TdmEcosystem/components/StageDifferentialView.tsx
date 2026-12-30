import React, { useState, useEffect } from 'react';
import { TdmDiferenciaisData, DifferentialStatus } from '../types';
import { TDM_DIFFERENTIAL_CONDITIONS } from '../data/differentialData';
import { GitBranch, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';

interface StageDifferentialViewProps {
  diferenciaisData?: TdmDiferenciaisData;
  onUpdate: (data: TdmDiferenciaisData) => void;
  onNextStage: () => void;
}

const createDefaultDiferenciais = (): TdmDiferenciaisData => ({
  bipolarityGate: {
    investigada: false,
    status: 'nao_investigado',
    episodiosElevacaoHumorEnergia: '',
    reducaoNecessidadeSono: '',
    desinibicaoGrandiosidadeOuConsequencias: '',
    historicoFamiliarBipolaridade: '',
    observacaoClinica: ''
  },
  items: TDM_DIFFERENTIAL_CONDITIONS.reduce((acc, item) => ({ ...acc, [item.id]: { ...item } }), {}),
  investigacaoMedicaOrientada: '',
  conclusaoDiferencial: ''
});

const DIFF_STATUS_OPTS: { value: DifferentialStatus; label: string; cls: string }[] = [
  { value: 'nao_investigado', label: 'Não investigado', cls: 'bg-slate-600 text-white border-slate-400 shadow-sm' },
  { value: 'ausente', label: 'Ausente / Descartado', cls: 'bg-emerald-600 text-white border-emerald-400 shadow-sm' },
  { value: 'incerto', label: 'Incerto', cls: 'bg-amber-500 text-slate-950 border-amber-300 shadow-sm' },
  { value: 'hipotese_ativa', label: 'Hipótese Ativa', cls: 'bg-rose-600 text-white border-rose-400 shadow-sm' },
  { value: 'comorbidade_provavel', label: 'Comorbidade Provável', cls: 'bg-indigo-600 text-white border-indigo-400 shadow-sm' }
];

export default function StageDifferentialView({
  diferenciaisData,
  onUpdate,
  onNextStage
}: StageDifferentialViewProps) {
  const [data, setData] = useState<TdmDiferenciaisData>(() => {
    const def = createDefaultDiferenciais();
    if (!diferenciaisData) return def;
    return {
      ...def,
      ...diferenciaisData,
      bipolarityGate: { ...def.bipolarityGate, ...diferenciaisData.bipolarityGate },
      items: { ...def.items, ...diferenciaisData.items }
    };
  });

  useEffect(() => {
    if (diferenciaisData) {
      const def = createDefaultDiferenciais();
      setData({
        ...def,
        ...diferenciaisData,
        bipolarityGate: { ...def.bipolarityGate, ...diferenciaisData.bipolarityGate },
        items: { ...def.items, ...diferenciaisData.items }
      });
    }
  }, [diferenciaisData]);

  const commit = (updated: TdmDiferenciaisData) => {
    const withTs = { ...updated, completedAt: new Date().toISOString() };
    setData(withTs);
    onUpdate(withTs);
  };

  const gate = data.bipolarityGate;
  const inputCls =
    'w-full rounded-lg bg-white/[0.03] border border-border-subtle px-2.5 py-1.5 text-xs text-text-main focus:outline-none focus:border-indigo-400';

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-text-main flex items-center gap-2">
            <GitBranch size={18} className="text-amber-400" />
            5. Diagnósticos Diferenciais & Portão Longitudinal de Bipolaridade
          </h2>
          <p className="text-xs text-text-dim mt-0.5">
            “Não investigado” permanece estritamente distinto de “ausente”. A ausência de investigação de mania/hipomania compromete a conclusão de TDM (NICE CG185).
          </p>
        </div>
        <button
          onClick={onNextStage}
          className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0"
        >
          <span>Ir para Funcionamento (WHODAS)</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* PORTÃO OBRIGATÓRIO DE BIPOLARIDADE */}
      <div
        className={`rounded-2xl border p-5 space-y-4 ${
          gate.investigada && gate.status !== 'nao_investigado'
            ? gate.status === 'hipotese_ativa'
              ? 'bg-rose-500/10 border-rose-500/40'
              : 'bg-emerald-500/5 border-emerald-500/30'
            : 'bg-amber-500/10 border-amber-500/40'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {gate.investigada && gate.status !== 'nao_investigado' ? (
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
            )}
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-text-main">
                Portão Clínico Obrigatório: Investigação Longitudinal de Mania e Hipomania
              </h3>
              <p className="text-[11px] text-text-dim">
                Um episódio depressivo pode ocorrer no Transtorno Bipolar. Questionários não substituem a investigação clínica longitudinal.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {DIFF_STATUS_OPTS.map(opt => (
              <button
                type="button"
                key={opt.value}
                onClick={() =>
                  commit({
                    ...data,
                    bipolarityGate: {
                      ...gate,
                      status: opt.value,
                      investigada: opt.value !== 'nao_investigado'
                    }
                  })
                }
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition-all ${
                  gate.status === opt.value ? opt.cls : 'bg-white/[0.03] text-text-dim border-border-subtle hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">
              Períodos de elevação clara do humor, irritabilidade sustentada ou aumento de energia/atividade
            </label>
            <input
              type="text"
              className={inputCls}
              value={gate.episodiosElevacaoHumorEnergia}
              onChange={e =>
                commit({
                  ...data,
                  bipolarityGate: { ...gate, episodiosElevacaoHumorEnergia: e.target.value }
                })
              }
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">
              Menor necessidade de sono (sentir-se descansado após poucas horas)
            </label>
            <input
              type="text"
              className={inputCls}
              value={gate.reducaoNecessidadeSono}
              onChange={e =>
                commit({
                  ...data,
                  bipolarityGate: { ...gate, reducaoNecessidadeSono: e.target.value }
                })
              }
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">
              Desinibição, fala acelerada, grandiosidade, gastos impulsivos ou consequências
            </label>
            <input
              type="text"
              className={inputCls}
              value={gate.desinibicaoGrandiosidadeOuConsequencias}
              onChange={e =>
                commit({
                  ...data,
                  bipolarityGate: { ...gate, desinibicaoGrandiosidadeOuConsequencias: e.target.value }
                })
              }
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">
              Histórico familiar de bipolaridade / virada maníaca prévia com antidepressivo
            </label>
            <input
              type="text"
              className={inputCls}
              value={gate.historicoFamiliarBipolaridade}
              onChange={e =>
                commit({
                  ...data,
                  bipolarityGate: { ...gate, historicoFamiliarBipolaridade: e.target.value }
                })
              }
            />
          </div>
        </div>
      </div>

      {/* Demais Diferenciais */}
      <div className="space-y-3">
        {TDM_DIFFERENTIAL_CONDITIONS.map(def => {
          const item = data.items[def.id] || def;
          return (
            <div key={def.id} className="rounded-2xl bg-bg-card border border-border-subtle p-4 space-y-2.5">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="text-xs font-black text-text-main">{item.title}</div>
                  <p className="text-[11px] text-text-dim mt-0.5">{item.description}</p>
                  <p className="text-[11px] text-indigo-300/90 italic mt-0.5">{item.keyQuestions}</p>
                </div>
                <div className="flex flex-wrap gap-1 shrink-0">
                  {DIFF_STATUS_OPTS.map(opt => (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() =>
                        commit({
                          ...data,
                          items: { ...data.items, [def.id]: { ...item, status: opt.value } }
                        })
                      }
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition-all ${
                        item.status === opt.value ? opt.cls : 'bg-white/[0.03] text-text-dim border-border-subtle hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                className={inputCls}
                value={item.notes}
                onChange={e =>
                  commit({
                    ...data,
                    items: { ...data.items, [def.id]: { ...item, notes: e.target.value } }
                  })
                }
                placeholder="Notas clínicas / evidências sobre este diferencial..."
              />
            </div>
          );
        })}
      </div>

      {/* Investigação médica orientada & Conclusão */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-3">
        <div>
          <label className="block text-[11px] font-bold text-text-dim mb-1">
            Investigação médica orientada por história e achados (sem bateria laboratorial universal)
          </label>
          <input
            type="text"
            className={inputCls}
            value={data.investigacaoMedicaOrientada}
            onChange={e => commit({ ...data, investigacaoMedicaOrientada: e.target.value })}
            placeholder="Ex.: encaminhamento clínico para avaliação de tireoide/sono conforme indícios..."
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-text-dim mb-1">Conclusão diferencial e hipóteses concorrentes</label>
          <textarea
            rows={3}
            className={inputCls}
            value={data.conclusaoDiferencial}
            onChange={e => commit({ ...data, conclusaoDiferencial: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
