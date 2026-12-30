import React, { useState, useEffect } from 'react';
import { TdmFunctioningData, WhodasData, FunctionalGoal } from '../types';
import { WHODAS_DOMAINS, WHODAS_ITEMS, WHODAS_OPTIONS } from '../data/whodasData';
import { scoreWhodas } from '../lib/scoring';
import { Activity, PlusCircle, Trash2, ArrowRight, Info } from 'lucide-react';

interface StageFunctioningViewProps {
  functioningData?: TdmFunctioningData;
  onUpdate: (data: TdmFunctioningData) => void;
  onNextStage: () => void;
}

const DEFAULT_WHODAS: WhodasData = {
  worksOrStudies: true,
  answers: {},
  d5_9ReducedWork: '',
  d5_10EarnedLess: '',
  daysD5_01: '',
  daysD5_02: '',
  daysH1: '',
  daysH2: '',
  daysH3: '',
  domains: {},
  totalSimpleScore: 0,
  globalScore0to100: 0,
  modality: 'entrevistador',
  observations: ''
};

const DEFAULT_FUNC: TdmFunctioningData = {
  entrevistaFuncional: {
    trabalhoOuEstudos: '',
    autocuidadoEAlimentacao: '',
    relacionamentosEVidaSocial: '',
    responsabilidadesDomesticasEFinanceiras: '',
    causasConcorrentesNaoDepressivas: ''
  },
  whodas: DEFAULT_WHODAS,
  goals: []
};

export default function StageFunctioningView({
  functioningData,
  onUpdate,
  onNextStage
}: StageFunctioningViewProps) {
  const [data, setData] = useState<TdmFunctioningData>(() => ({
    ...DEFAULT_FUNC,
    ...functioningData,
    entrevistaFuncional: { ...DEFAULT_FUNC.entrevistaFuncional, ...functioningData?.entrevistaFuncional },
    whodas: { ...DEFAULT_WHODAS, ...functioningData?.whodas }
  }));
  const [activeTab, setActiveTab] = useState<'entrevista' | 'whodas' | 'metas'>('entrevista');
  const [newGoalDomain, setNewGoalDomain] = useState('Trabalho / Estudos');
  const [newGoalDesc, setNewGoalDesc] = useState('');

  useEffect(() => {
    if (functioningData) {
      setData(prev => ({
        ...prev,
        ...functioningData,
        entrevistaFuncional: { ...DEFAULT_FUNC.entrevistaFuncional, ...functioningData.entrevistaFuncional },
        whodas: { ...DEFAULT_WHODAS, ...functioningData.whodas }
      }));
    }
  }, [functioningData]);

  const commit = (updated: TdmFunctioningData) => {
    const wh = updated.whodas || DEFAULT_WHODAS;
    const calc = scoreWhodas(wh.answers, wh.worksOrStudies);
    const synced: TdmFunctioningData = {
      ...updated,
      whodas: {
        ...wh,
        domains: calc.domains,
        totalSimpleScore: calc.totalSimpleScore,
        globalScore0to100: calc.globalScore0to100,
        completedAt: calc.answeredTotal > 0 ? new Date().toISOString() : wh.completedAt
      },
      completedAt: new Date().toISOString()
    };
    setData(synced);
    onUpdate(synced);
  };

  const whodas = data.whodas || DEFAULT_WHODAS;
  const whodasCalc = scoreWhodas(whodas.answers, whodas.worksOrStudies);

  const handleAddGoal = () => {
    if (!newGoalDesc.trim()) return;
    const goal: FunctionalGoal = {
      id: `goal_${Date.now()}`,
      domain: newGoalDomain,
      description: newGoalDesc.trim(),
      status: 'em_andamento',
      updatedAt: new Date().toLocaleDateString('pt-BR')
    };
    commit({ ...data, goals: [...data.goals, goal] });
    setNewGoalDesc('');
  };

  const inputCls =
    'w-full rounded-lg bg-white/[0.03] border border-border-subtle px-3 py-2 text-xs text-text-main focus:outline-none focus:border-sky-400';

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-text-main flex items-center gap-2">
            <Activity size={18} className="text-sky-400" />
            6. Avaliação Funcional & WHODAS 2.0 (36 Itens — OMS / Castro et al.)
          </h2>
          <p className="text-xs text-text-dim mt-0.5">
            O WHODAS 2.0 é uma medida geral de funcionalidade (0 = nenhuma deficiência; 100 = deficiência completa). Seus escores não demonstram sozinhos que a depressão é a causa exclusiva.
          </p>
        </div>
        <button
          onClick={onNextStage}
          className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0"
        >
          <span>Ir para Psicometria Complementar</span>
          <ArrowRight size={14} />
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['entrevista', 'Entrevista Funcional'],
            ['whodas', `WHODAS 2.0 — 36 Itens (${whodasCalc.answeredTotal}/${whodasCalc.expectedTotal})`],
            ['metas', `Metas Funcionais (${data.goals.length})`]
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              activeTab === tab
                ? 'bg-sky-500 text-slate-950 border-sky-400'
                : 'bg-bg-card text-text-dim border-border-subtle hover:text-text-main'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: ENTREVISTA FUNCIONAL */}
      {activeTab === 'entrevista' && (
        <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-sky-400">
            Consequências Concretas na Vida Cotidiana
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                ['trabalhoOuEstudos', 'Trabalho / Estudos (faltas, queda de produtividade, afastamentos)'],
                ['autocuidadoEAlimentacao', 'Autocuidado, higiene e alimentação'],
                ['relacionamentosEVidaSocial', 'Relacionamentos, isolamento e vida social'],
                ['responsabilidadesDomesticasEFinanceiras', 'Responsabilidades domésticas, familiares e financeiras'],
                ['causasConcorrentesNaoDepressivas', 'Fatores concorrentes não depressivos (dor, condição física, estressores)']
              ] as const
            ).map(([field, label]) => (
              <div key={field} className={field === 'causasConcorrentesNaoDepressivas' ? 'md:col-span-2' : ''}>
                <label className="block text-[11px] font-bold text-text-dim mb-1">{label}</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={data.entrevistaFuncional[field]}
                  onChange={e =>
                    commit({
                      ...data,
                      entrevistaFuncional: { ...data.entrevistaFuncional, [field]: e.target.value }
                    })
                  }
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: WHODAS 2.0 */}
      {activeTab === 'whodas' && (
        <div className="space-y-5">
          {/* Resumo de Escores WHODAS */}
          <div className="rounded-2xl bg-bg-card border border-sky-500/30 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-text-dim block">Funcionalidade Geral (0–100)</span>
                  <span className="text-2xl font-black text-sky-400">{whodasCalc.globalScore0to100}</span>
                  <span className="text-xs text-text-dim ml-1">/ 100</span>
                </div>
                <div className="h-8 w-px bg-border-subtle" />
                <div>
                  <span className="text-[10px] uppercase font-bold text-text-dim block">Soma Simples</span>
                  <span className="text-lg font-black text-text-main">{whodasCalc.totalSimpleScore}</span>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-text-main cursor-pointer">
                <input
                  type="checkbox"
                  checked={whodas.worksOrStudies}
                  onChange={e =>
                    commit({ ...data, whodas: { ...whodas, worksOrStudies: e.target.checked } })
                  }
                  className="accent-sky-500"
                />
                <span>Paciente trabalha ou estuda (incluir itens D5.5–D5.10)</span>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-border-subtle">
              {WHODAS_DOMAINS.map(dom => {
                const res = whodasCalc.domains[dom.id];
                return (
                  <div key={dom.id} className="p-2 rounded-lg bg-white/[0.03] border border-white/5 text-center">
                    <div className="text-[9px] font-black uppercase text-text-dim truncate">{dom.id}</div>
                    <div className="text-sm font-black text-sky-300">{res?.score0to100 ?? 0}</div>
                    <div className="text-[9px] text-text-dim">
                      {res?.answeredCount ?? 0}/{res?.totalItems ?? 0} itens
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-sky-500/10 border border-sky-500/25 p-3 text-xs text-sky-200/90 flex items-center gap-2">
            <Info size={15} className="text-sky-400 shrink-0" />
            <span>
              Nos últimos 30 dias, quanta dificuldade o paciente teve em cada atividade devido à sua condição de saúde? (1 = Nenhuma … 5 = Extrema / não consegue fazer)
            </span>
          </div>

          {WHODAS_DOMAINS.map(dom => {
            const items = WHODAS_ITEMS.filter(
              i => i.domainId === dom.id && (whodas.worksOrStudies || !i.workOnly)
            );
            return (
              <div key={dom.id} className="rounded-2xl bg-bg-card border border-border-subtle p-4 space-y-2.5">
                <div className="pb-2 border-b border-border-subtle">
                  <h4 className="text-xs font-black text-sky-400 uppercase">{dom.title}</h4>
                  <p className="text-[11px] text-text-dim">{dom.subtitle}</p>
                </div>
                {items.map(item => {
                  const val = whodas.answers[item.id];
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col md:flex-row md:items-center justify-between gap-2 py-1.5 border-b border-white/[0.04] last:border-0"
                    >
                      <div className="text-xs text-text-main flex-1">
                        <span className="font-mono font-bold text-sky-400 mr-1.5">{item.id}</span>
                        {item.text}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {WHODAS_OPTIONS.map(opt => (
                          <button
                            type="button"
                            key={opt.value}
                            onClick={() =>
                              commit({
                                ...data,
                                whodas: {
                                  ...whodas,
                                  answers: { ...whodas.answers, [item.id]: opt.value }
                                }
                              })
                            }
                            title={opt.label}
                            className={`w-8 h-7 rounded-md text-xs font-black border cursor-pointer transition-all ${
                              val === opt.value
                                ? 'bg-sky-500 text-slate-950 border-sky-300 ring-2 ring-sky-400/40 shadow-sm'
                                : 'bg-white/[0.04] text-text-dim border-border-subtle hover:bg-sky-500/15 hover:text-sky-300'
                            }`}
                          >
                            {opt.value}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}

          {/* Itens de Dias (D5.01, D5.02, H1, H2, H3) */}
          <div className="rounded-2xl bg-bg-card border border-border-subtle p-4 space-y-3">
            <h4 className="text-xs font-black text-sky-400 uppercase">Indicadores de Dias (Últimos 30 dias — H1, H2, H3)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(
                [
                  ['daysD5_01', 'D5.01 Dias reduziu tarefas domésticas'],
                  ['daysD5_02', 'D5.02 Dias faltou trabalho ≥ ½ dia'],
                  ['daysH1', 'H1 Dias com dificuldades presentes'],
                  ['daysH2', 'H2 Dias completamente incapaz'],
                  ['daysH3', 'H3 Dias com atividades reduzidas']
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block text-[10px] font-bold text-text-dim mb-1">{label}</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    className={inputCls}
                    value={whodas[field]}
                    onChange={e => commit({ ...data, whodas: { ...whodas, [field]: e.target.value } })}
                    placeholder="0–30"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: METAS FUNCIONAIS */}
      {activeTab === 'metas' && (
        <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-sky-400">
            Metas Funcionais Compartilhadas
          </h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={newGoalDomain}
              onChange={e => setNewGoalDomain(e.target.value)}
              className="rounded-xl bg-bg-card border border-border-subtle px-3 py-2 text-xs text-text-main"
            >
              <option>Trabalho / Estudos</option>
              <option>Autocuidado / Sono</option>
              <option>Relações Sociais</option>
              <option>Rotina Doméstica</option>
              <option>Lazer / Prazer</option>
            </select>
            <input
              type="text"
              value={newGoalDesc}
              onChange={e => setNewGoalDesc(e.target.value)}
              placeholder="Descreva uma meta funcional concreta e observável..."
              className="flex-1 rounded-xl bg-white/[0.03] border border-border-subtle px-3 py-2 text-xs text-text-main"
            />
            <button
              onClick={handleAddGoal}
              className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle size={14} /> Adicionar
            </button>
          </div>

          <div className="space-y-2">
            {data.goals.map(g => (
              <div
                key={g.id}
                className="p-3 rounded-xl bg-white/[0.02] border border-border-subtle flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <span className="text-[10px] font-black uppercase text-sky-400">{g.domain}</span>
                  <div className="text-xs text-text-main font-semibold">{g.description}</div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={g.status}
                    onChange={e =>
                      commit({
                        ...data,
                        goals: data.goals.map(item =>
                          item.id === g.id ? { ...item, status: e.target.value as any } : item
                        )
                      })
                    }
                    className="rounded-lg bg-bg-card border border-border-subtle px-2 py-1 text-[11px] text-text-main"
                  >
                    <option value="em_andamento">Em andamento</option>
                    <option value="parcial">Parcialmente alcançada</option>
                    <option value="alcancada">Alcançada</option>
                  </select>
                  <button
                    onClick={() => commit({ ...data, goals: data.goals.filter(i => i.id !== g.id) })}
                    className="p-1.5 text-text-dim hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
