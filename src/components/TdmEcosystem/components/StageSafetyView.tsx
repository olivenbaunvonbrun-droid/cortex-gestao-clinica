import React, { useState, useEffect } from 'react';
import { TdmSafetyData, CssrsData, SafetyAlertItem, TdmEcosystemAssessment } from '../types';
import {
  CSSRS_IDEATION_QUESTIONS,
  CSSRS_INTENSITY_OPTIONS,
  CSSRS_ACTUAL_LETHALITY_OPTIONS,
  CSSRS_POTENTIAL_LETHALITY_OPTIONS
} from '../data/cssrsData';
import { exportSafetyPlanToHtml } from '../utils/export';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Printer,
  PlusCircle,
  ArrowRight,
  Info
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface StageSafetyViewProps {
  assessment: TdmEcosystemAssessment;
  safetyData?: TdmSafetyData;
  psychologistName: string;
  onUpdate: (data: TdmSafetyData) => void;
  onNextStage: () => void;
}

const emptyBool = () => ({ lifetime: null as boolean | null, recent: null as boolean | null, description: '' });
const emptyBeh = () => ({
  lifetime: null as boolean | null,
  recent: null as boolean | null,
  lifetimeCount: '',
  recentCount: '',
  description: ''
});
const emptyIntensity = () => ({
  mostSevereType: null as number | null,
  description: '',
  frequency: null as number | null,
  duration: null as number | null,
  controllability: null as number | null,
  deterrents: null as number | null,
  reasonsForIdeation: null as number | null
});
const emptyLethality = () => ({
  date: '',
  actualLethality: null as number | null,
  potentialLethality: null as number | null
});

export const createDefaultSafetyData = (psychologistName = 'Psicólogo(a)'): TdmSafetyData => ({
  cssrs: {
    recentMonthsLabel: '1',
    recentYearsLabel: '1',
    ideation: {
      q1WishToBeDead: emptyBool(),
      q2NonSpecificActive: emptyBool(),
      q3ActiveWithMethodNoIntent: emptyBool(),
      q4ActiveWithIntentNoPlan: emptyBool(),
      q5ActiveWithPlanAndIntent: emptyBool()
    },
    intensity: {
      lifetime: emptyIntensity(),
      recent: emptyIntensity()
    },
    behavior: {
      actualAttempt: emptyBeh(),
      nonSuicidalSelfInjury: { lifetime: null, recent: null },
      interruptedAttempt: emptyBeh(),
      abortedAttempt: emptyBeh(),
      preparatoryActs: emptyBool(),
      suicidalBehaviorPresent: { lifetime: null, recent: null }
    },
    lethality: {
      mostRecent: emptyLethality(),
      mostLethal: emptyLethality(),
      initialFirst: emptyLethality()
    },
    evaluatorName: psychologistName
  },
  formulacaoClinica: {
    ideacaoAtualEIntencao: '',
    planejamentoEAcessoMeios: '',
    comportamentosRecentesEHistorico: '',
    fatoresDeProtecaoEApoio: '',
    medidasImediatasDeProtecao: '',
    interrupcaoFluxoQuestionarios: false
  },
  alerts: [],
  safetyPlan: {
    sinaisDeAlerta: '',
    estrategiasInternas: '',
    pessoasELugaresDistracao: '',
    pessoasDeApoioContatos: '',
    profissionaisEServicosUrgencia: 'CVV (Centro de Valorização da Vida): ligue 188 (24h, gratuito)\nSAMU: 192 • Corpo de Bombeiros: 193\nCAPS / UPA / Pronto-Socorro mais próximo',
    reducaoAcessoMeios: '',
    razoesParaViver: '',
    horariosMonitoramentoECombinados: ''
  }
});

function mergeSafetyData(
  incoming: TdmSafetyData | undefined,
  psychologistName: string
): TdmSafetyData {
  const def = createDefaultSafetyData(psychologistName);
  if (!incoming) return def;
  return {
    ...def,
    ...incoming,
    cssrs: {
      ...def.cssrs,
      ...incoming.cssrs,
      ideation: {
        ...def.cssrs.ideation,
        ...incoming.cssrs?.ideation,
      },
      intensity: {
        lifetime: { ...def.cssrs.intensity.lifetime, ...incoming.cssrs?.intensity?.lifetime },
        recent: { ...def.cssrs.intensity.recent, ...incoming.cssrs?.intensity?.recent },
      },
      behavior: {
        ...def.cssrs.behavior,
        ...incoming.cssrs?.behavior,
      },
      lethality: {
        mostRecent: { ...def.cssrs.lethality.mostRecent, ...incoming.cssrs?.lethality?.mostRecent },
        mostLethal: { ...def.cssrs.lethality.mostLethal, ...incoming.cssrs?.lethality?.mostLethal },
        initialFirst: { ...def.cssrs.lethality.initialFirst, ...incoming.cssrs?.lethality?.initialFirst },
      },
    },
    formulacaoClinica: {
      ...def.formulacaoClinica,
      ...incoming.formulacaoClinica,
    },
    alerts: Array.isArray(incoming.alerts) ? incoming.alerts : def.alerts,
    safetyPlan: {
      ...def.safetyPlan,
      ...incoming.safetyPlan,
    },
  };
}

function YesNoButtons({
  value,
  onChange
}: {
  value: boolean | null;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onChange(true);
        }}
        className={`px-3 py-1 rounded-md text-[10px] font-black border cursor-pointer transition-all ${
          value === true
            ? 'bg-rose-600 text-white border-rose-400 shadow-sm ring-2 ring-rose-500/30'
            : 'bg-white/[0.04] text-text-dim border-border-subtle hover:bg-rose-500/15 hover:text-rose-300'
        }`}
      >
        Sim
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onChange(false);
        }}
        className={`px-3 py-1 rounded-md text-[10px] font-black border cursor-pointer transition-all ${
          value === false
            ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm ring-2 ring-emerald-500/30'
            : 'bg-white/[0.04] text-text-dim border-border-subtle hover:bg-emerald-500/15 hover:text-emerald-300'
        }`}
      >
        Não
      </button>
    </div>
  );
}

export default function StageSafetyView({
  assessment,
  safetyData,
  psychologistName,
  onUpdate,
  onNextStage
}: StageSafetyViewProps) {
  const [data, setData] = useState<TdmSafetyData>(() => mergeSafetyData(safetyData, psychologistName));
  const [activeTab, setActiveTab] = useState<'cssrs' | 'formulacao' | 'alertas' | 'plano'>('cssrs');
  const [newAlertSummary, setNewAlertSummary] = useState('');
  const [newAlertDeadline, setNewAlertDeadline] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (safetyData) setData(mergeSafetyData(safetyData, psychologistName));
  }, [safetyData, psychologistName]);

  const commit = (updated: TdmSafetyData) => {
    const withTs: TdmSafetyData = {
      ...updated,
      cssrs: { ...updated.cssrs, evaluatedAt: new Date().toISOString(), evaluatorName: psychologistName },
      completedAt: new Date().toISOString()
    };
    setData(withTs);
    onUpdate(withTs);
  };

  const id = data.cssrs.ideation;
  // Regras oficiais de pulo da C-SSRS:
  // Se pergunta 2 for "Sim" (vida ou recente) -> exibir perguntas 3, 4 e 5
  const showQ3to5 = id.q2NonSpecificActive.lifetime === true || id.q2NonSpecificActive.recent === true;
  // Se pergunta 1 e/ou 2 for "Sim" -> exibir seção Intensidade da Ideação
  const showIntensity =
    id.q1WishToBeDead.lifetime === true ||
    id.q1WishToBeDead.recent === true ||
    showQ3to5;
  // Se tentativa efetiva = Sim -> exibir seção de Letalidade
  const showLethality =
    data.cssrs.behavior.actualAttempt.lifetime === true ||
    data.cssrs.behavior.actualAttempt.recent === true;

  const updateIdeationField = (
    key: keyof CssrsData['ideation'],
    field: 'lifetime' | 'recent' | 'description',
    val: any
  ) => {
    commit({
      ...data,
      cssrs: {
        ...data.cssrs,
        ideation: {
          ...data.cssrs.ideation,
          [key]: { ...data.cssrs.ideation[key], [field]: val }
        }
      }
    });
  };

  const handleAddManualAlert = () => {
    if (!newAlertSummary.trim()) return;
    const item: SafetyAlertItem = {
      id: `alert_${Date.now()}`,
      createdAt: new Date().toISOString(),
      source: 'Avaliação Clínica / C-SSRS',
      summary: newAlertSummary.trim(),
      responsible: psychologistName || 'Psicólogo(a)',
      reviewDeadline: newAlertDeadline,
      status: 'pendente',
      actionTaken: ''
    };
    commit({ ...data, alerts: [item, ...data.alerts] });
    setNewAlertSummary('');
    toast.success('Alerta clínico registrado na fila de revisão humana.');
  };

  const updateAlert = (alertId: string, patch: Partial<SafetyAlertItem>) => {
    commit({
      ...data,
      alerts: data.alerts.map(a =>
        a.id === alertId
          ? {
              ...a,
              ...patch,
              resolvedAt: patch.status === 'revisado_resolvido' ? new Date().toISOString() : a.resolvedAt
            }
          : a
      )
    });
  };

  const inputCls =
    'w-full rounded-lg bg-white/[0.03] border border-border-subtle px-2.5 py-1.5 text-xs text-text-main focus:outline-none focus:border-rose-400';

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-rose-300 flex items-center gap-2">
            <ShieldAlert size={18} className="text-rose-400" />
            4. Segurança Clínica Integrada — C-SSRS (Columbia) & Plano de Segurança
          </h2>
          <p className="text-xs text-text-dim mt-0.5">
            C-SSRS Versão de Triagem PT-BR (Posner et al., 2009 / Mapi 2014). Formulação clínica individualizada — sem categorias automáticas de baixo/médio/alto risco (NICE NG225).
          </p>
        </div>
        <button
          onClick={onNextStage}
          className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0"
        >
          <span>Ir para Diferenciais</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['cssrs', 'C-SSRS (Columbia PT-BR)'],
            ['formulacao', 'Formulação Clínica de Segurança'],
            ['alertas', `Gestão de Alertas (${data.alerts.filter(a => a.status !== 'revisado_resolvido').length})`],
            ['plano', 'Plano de Segurança Colaborativo']
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              activeTab === tab
                ? 'bg-rose-500 text-white border-rose-400'
                : 'bg-bg-card text-text-dim border-border-subtle hover:text-text-main'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: C-SSRS */}
      {activeTab === 'cssrs' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-200/90 flex items-start gap-2.5">
            <Info size={16} className="text-rose-400 shrink-0 mt-0.5" />
            <div>
              <strong>Regra de aplicação (C-SSRS):</strong> Faça as perguntas 1 e 2. Se ambas forem negativas, passe
              para a seção <em>Comportamento Suicida</em>. Se a pergunta 2 for “Sim”, faça as perguntas 3, 4 e 5. Se 1
              e/ou 2 for “Sim”, preencha <em>Intensidade da Ideação</em>.
            </div>
          </div>

          {/* Seção 1: Ideação Suicida */}
          <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border-subtle">
              <h3 className="text-xs font-black uppercase tracking-wider text-rose-400">
                Seção 1 — Ideação Suicida
              </h3>
              <div className="flex items-center gap-2 text-xs text-text-dim">
                <span>Janela recente: Últimos</span>
                <input
                  type="text"
                  value={data.cssrs.recentMonthsLabel}
                  onChange={e =>
                    commit({ ...data, cssrs: { ...data.cssrs, recentMonthsLabel: e.target.value } })
                  }
                  className="w-12 text-center rounded bg-white/5 border border-border-subtle px-1 py-0.5 text-xs text-text-main"
                />
                <span>meses</span>
              </div>
            </div>

            {CSSRS_IDEATION_QUESTIONS.filter(q => q.number <= 2 || showQ3to5).map(q => {
              const item = data.cssrs.ideation[q.key];
              return (
                <div key={q.key} className="p-3.5 rounded-xl bg-white/[0.02] border border-border-subtle space-y-2.5">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="text-xs font-black text-text-main">{q.title}</div>
                      <p className="text-[11px] text-text-dim mt-0.5">{q.definition}</p>
                      <p className="text-xs italic text-indigo-300 mt-1">“{q.prompt}”</p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div>
                        <span className="block text-[9px] font-bold uppercase text-text-dim mb-1">Durante a vida</span>
                        <YesNoButtons
                          value={item.lifetime}
                          onChange={v => updateIdeationField(q.key, 'lifetime', v)}
                        />
                      </div>
                      <div>
                        <span className="block text-[9px] font-bold uppercase text-text-dim mb-1">
                          Últimos {data.cssrs.recentMonthsLabel || '1'} mes(es)
                        </span>
                        <YesNoButtons
                          value={item.recent}
                          onChange={v => updateIdeationField(q.key, 'recent', v)}
                        />
                      </div>
                    </div>
                  </div>
                  {(item.lifetime === true || item.recent === true) && (
                    <input
                      type="text"
                      className={inputCls}
                      value={item.description}
                      onChange={e => updateIdeationField(q.key, 'description', e.target.value)}
                      placeholder="Caso sim, descreva..."
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Seção 2: Intensidade da Ideação (condicional) */}
          {showIntensity && (
            <div className="rounded-2xl bg-bg-card border border-rose-500/30 p-5 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-rose-400">
                Seção 2 — Intensidade da Ideação (Tipo mais intenso: 1 a 5)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(['lifetime', 'recent'] as const).map(period => {
                  const block = data.cssrs.intensity[period];
                  const updateBlock = (patch: Partial<typeof block>) =>
                    commit({
                      ...data,
                      cssrs: {
                        ...data.cssrs,
                        intensity: { ...data.cssrs.intensity, [period]: { ...block, ...patch } }
                      }
                    });
                  return (
                    <div key={period} className="p-4 rounded-xl bg-white/[0.02] border border-border-subtle space-y-3">
                      <div className="text-xs font-black text-text-main uppercase">
                        {period === 'lifetime'
                          ? 'Durante a vida (Mais intensa)'
                          : `Últimos ${data.cssrs.recentMonthsLabel || '1'} mes(es) (Mais intensa)`}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] text-text-dim mb-1">Tipo nº (1–5)</label>
                          <select
                            value={block.mostSevereType ?? ''}
                            onChange={e =>
                              updateBlock({ mostSevereType: e.target.value ? Number(e.target.value) : null })
                            }
                            className="w-full rounded-lg bg-bg-card border border-border-subtle px-2 py-1.5 text-xs text-text-main"
                          >
                            <option value="">—</option>
                            {[1, 2, 3, 4, 5].map(n => (
                              <option key={n} value={n}>Tipo {n}</option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-2">
                          <label className="block text-[10px] text-text-dim mb-1">Descrição da ideação</label>
                          <input
                            type="text"
                            className={inputCls}
                            value={block.description}
                            onChange={e => updateBlock({ description: e.target.value })}
                          />
                        </div>
                      </div>
                      {(
                        [
                          ['frequency', 'Frequência', CSSRS_INTENSITY_OPTIONS.frequency],
                          ['duration', 'Duração', CSSRS_INTENSITY_OPTIONS.duration],
                          ['controllability', 'Controlabilidade', CSSRS_INTENSITY_OPTIONS.controllability],
                          ['deterrents', 'Razões para não cometer suicídio', CSSRS_INTENSITY_OPTIONS.deterrents],
                          ['reasonsForIdeation', 'Razões para ideação', CSSRS_INTENSITY_OPTIONS.reasonsForIdeation]
                        ] as const
                      ).map(([field, label, opts]) => (
                        <div key={field}>
                          <label className="block text-[10px] font-bold text-text-dim mb-1">{label}</label>
                          <select
                            value={(block as any)[field] ?? ''}
                            onChange={e =>
                              updateBlock({ [field]: e.target.value !== '' ? Number(e.target.value) : null })
                            }
                            className="w-full rounded-lg bg-bg-card border border-border-subtle px-2 py-1.5 text-xs text-text-main"
                          >
                            <option value="">Selecione...</option>
                            {opts.map(o => (
                              <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Seção 3: Comportamento Suicida */}
          <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border-subtle">
              <h3 className="text-xs font-black uppercase tracking-wider text-rose-400">
                Seção 3 — Comportamento Suicida (Perguntar sobre todos os tipos)
              </h3>
              <div className="flex items-center gap-2 text-xs text-text-dim">
                <span>Janela recente: Últimos</span>
                <input
                  type="text"
                  value={data.cssrs.recentYearsLabel}
                  onChange={e =>
                    commit({ ...data, cssrs: { ...data.cssrs, recentYearsLabel: e.target.value } })
                  }
                  className="w-12 text-center rounded bg-white/5 border border-border-subtle px-1 py-0.5 text-xs text-text-main"
                />
                <span>ano(s)</span>
              </div>
            </div>

            {(
              [
                [
                  'actualAttempt',
                  'Tentativa efetiva',
                  'Você cometeu uma tentativa de suicídio? Fez alguma coisa para se ferir ou perigosa que poderia ter matado você com ao menos algum desejo de morrer?'
                ],
                [
                  'interruptedAttempt',
                  'Tentativa interrompida',
                  'Houve alguma vez em que começou a fazer alguma coisa para pôr fim à sua vida, mas alguém ou alguma coisa o/a impediu antes que realmente fizesse algo?'
                ],
                [
                  'abortedAttempt',
                  'Tentativa abortada',
                  'Houve alguma vez em que você começou a fazer alguma coisa para tentar pôr fim à sua vida, mas você mesmo/a parou antes de efetuar a ação?'
                ]
              ] as const
            ).map(([key, title, prompt]) => {
              const beh = data.cssrs.behavior[key];
              const updateBeh = (patch: Partial<typeof beh>) =>
                commit({
                  ...data,
                  cssrs: {
                    ...data.cssrs,
                    behavior: { ...data.cssrs.behavior, [key]: { ...beh, ...patch } }
                  }
                });
              return (
                <div key={key} className="p-3.5 rounded-xl bg-white/[0.02] border border-border-subtle space-y-2.5">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="text-xs font-black text-text-main">{title}</div>
                      <p className="text-xs italic text-indigo-300 mt-0.5">“{prompt}”</p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div>
                        <span className="block text-[9px] font-bold uppercase text-text-dim mb-1">Durante a vida</span>
                        <YesNoButtons value={beh.lifetime} onChange={v => updateBeh({ lifetime: v })} />
                      </div>
                      <div>
                        <span className="block text-[9px] font-bold uppercase text-text-dim mb-1">
                          Últimos {data.cssrs.recentYearsLabel || '1'} ano(s)
                        </span>
                        <YesNoButtons value={beh.recent} onChange={v => updateBeh({ recent: v })} />
                      </div>
                    </div>
                  </div>
                  {(beh.lifetime === true || beh.recent === true) && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        className={inputCls}
                        value={beh.lifetimeCount}
                        onChange={e => updateBeh({ lifetimeCount: e.target.value })}
                        placeholder="Nº total (vida)"
                      />
                      <input
                        type="text"
                        className={inputCls}
                        value={beh.recentCount}
                        onChange={e => updateBeh({ recentCount: e.target.value })}
                        placeholder="Nº total (recente)"
                      />
                      <input
                        type="text"
                        className={inputCls}
                        value={beh.description}
                        onChange={e => updateBeh({ description: e.target.value })}
                        placeholder="Caso sim, descreva..."
                      />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Comportamento autolesivo não suicida + Atos preparatórios */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-white/[0.02] border border-border-subtle flex items-center justify-between gap-3">
                <div className="text-xs font-bold text-text-main">
                  Comportamento autolesivo não suicida?
                </div>
                <div className="flex gap-3">
                  <div>
                    <span className="block text-[9px] text-text-dim mb-1">Vida</span>
                    <YesNoButtons
                      value={data.cssrs.behavior.nonSuicidalSelfInjury.lifetime}
                      onChange={v =>
                        commit({
                          ...data,
                          cssrs: {
                            ...data.cssrs,
                            behavior: {
                              ...data.cssrs.behavior,
                              nonSuicidalSelfInjury: { ...data.cssrs.behavior.nonSuicidalSelfInjury, lifetime: v }
                            }
                          }
                        })
                      }
                    />
                  </div>
                  <div>
                    <span className="block text-[9px] text-text-dim mb-1">Recente</span>
                    <YesNoButtons
                      value={data.cssrs.behavior.nonSuicidalSelfInjury.recent}
                      onChange={v =>
                        commit({
                          ...data,
                          cssrs: {
                            ...data.cssrs,
                            behavior: {
                              ...data.cssrs.behavior,
                              nonSuicidalSelfInjury: { ...data.cssrs.behavior.nonSuicidalSelfInjury, recent: v }
                            }
                          }
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.02] border border-border-subtle flex items-center justify-between gap-3">
                <div className="text-xs font-bold text-text-main">
                  Atos ou comportamentos preparatórios?
                </div>
                <div className="flex gap-3">
                  <div>
                    <span className="block text-[9px] text-text-dim mb-1">Vida</span>
                    <YesNoButtons
                      value={data.cssrs.behavior.preparatoryActs.lifetime}
                      onChange={v =>
                        commit({
                          ...data,
                          cssrs: {
                            ...data.cssrs,
                            behavior: {
                              ...data.cssrs.behavior,
                              preparatoryActs: { ...data.cssrs.behavior.preparatoryActs, lifetime: v }
                            }
                          }
                        })
                      }
                    />
                  </div>
                  <div>
                    <span className="block text-[9px] text-text-dim mb-1">Recente</span>
                    <YesNoButtons
                      value={data.cssrs.behavior.preparatoryActs.recent}
                      onChange={v =>
                        commit({
                          ...data,
                          cssrs: {
                            ...data.cssrs,
                            behavior: {
                              ...data.cssrs.behavior,
                              preparatoryActs: { ...data.cssrs.behavior.preparatoryActs, recent: v }
                            }
                          }
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Seção 4: Letalidade (somente se houve tentativa efetiva) */}
          {showLethality && (
            <div className="rounded-2xl bg-bg-card border border-rose-500/30 p-5 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-rose-400">
                Seção 4 — Letalidade Efetiva e Potencial (Somente para Tentativas Efetivas)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(
                  [
                    ['mostRecent', 'Tentativa mais recente'],
                    ['mostLethal', 'Tentativa mais letal'],
                    ['initialFirst', 'Tentativa inicial / primeira']
                  ] as const
                ).map(([key, label]) => {
                  const entry = data.cssrs.lethality[key];
                  const updateEntry = (patch: Partial<typeof entry>) =>
                    commit({
                      ...data,
                      cssrs: {
                        ...data.cssrs,
                        lethality: { ...data.cssrs.lethality, [key]: { ...entry, ...patch } }
                      }
                    });
                  return (
                    <div key={key} className="p-3 rounded-xl bg-white/[0.02] border border-border-subtle space-y-2">
                      <div className="text-xs font-bold text-text-main">{label}</div>
                      <input
                        type="date"
                        className={inputCls}
                        value={entry.date}
                        onChange={e => updateEntry({ date: e.target.value })}
                      />
                      <select
                        value={entry.actualLethality ?? ''}
                        onChange={e =>
                          updateEntry({ actualLethality: e.target.value !== '' ? Number(e.target.value) : null })
                        }
                        className="w-full rounded-lg bg-bg-card border border-border-subtle px-2 py-1.5 text-[11px] text-text-main"
                      >
                        <option value="">Letalidade efetiva (0–5)...</option>
                        {CSSRS_ACTUAL_LETHALITY_OPTIONS.map(o => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                      {entry.actualLethality === 0 && (
                        <select
                          value={entry.potentialLethality ?? ''}
                          onChange={e =>
                            updateEntry({ potentialLethality: e.target.value !== '' ? Number(e.target.value) : null })
                          }
                          className="w-full rounded-lg bg-bg-card border border-border-subtle px-2 py-1.5 text-[11px] text-text-main"
                        >
                          <option value="">Letalidade potencial (se efetiva = 0)...</option>
                          {CSSRS_POTENTIAL_LETHALITY_OPTIONS.map(o => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FORMULAÇÃO CLÍNICA */}
      {activeTab === 'formulacao' && (
        <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-rose-400">
              Formulação Clínica Individualizada de Segurança
            </h3>
            <label className="flex items-center gap-2 text-xs text-rose-300 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={data.formulacaoClinica.interrupcaoFluxoQuestionarios}
                onChange={e =>
                  commit({
                    ...data,
                    formulacaoClinica: {
                      ...data.formulacaoClinica,
                      interrupcaoFluxoQuestionarios: e.target.checked
                    }
                  })
                }
                className="accent-rose-500"
              />
              <span>Situação aguda — interromper questionários habituais e priorizar cuidado imediato</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                ['ideacaoAtualEIntencao', 'Ideação atual e intenção'],
                ['planejamentoEAcessoMeios', 'Planejamento e acesso a meios'],
                ['comportamentosRecentesEHistorico', 'Comportamentos recentes e histórico prévio'],
                ['fatoresDeProtecaoEApoio', 'Fatores de proteção e rede de apoio disponível']
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-[11px] font-bold text-text-dim mb-1">{label}</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={data.formulacaoClinica[field]}
                  onChange={e =>
                    commit({
                      ...data,
                      formulacaoClinica: { ...data.formulacaoClinica, [field]: e.target.value }
                    })
                  }
                />
              </div>
            ))}
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-text-dim mb-1">
                Medidas necessárias para proteção e conduta clínica imediata
              </label>
              <textarea
                rows={3}
                className={inputCls}
                value={data.formulacaoClinica.medidasImediatasDeProtecao}
                onChange={e =>
                  commit({
                    ...data,
                    formulacaoClinica: {
                      ...data.formulacaoClinica,
                      medidasImediatasDeProtecao: e.target.value
                    }
                  })
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GESTÃO DE ALERTAS */}
      {activeTab === 'alertas' && (
        <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-rose-400">
            Fila de Revisão Humana de Alertas de Segurança
          </h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              className="flex-1 rounded-xl bg-white/[0.03] border border-border-subtle px-3 py-2 text-xs text-text-main"
              value={newAlertSummary}
              onChange={e => setNewAlertSummary(e.target.value)}
              placeholder="Registrar novo alerta / pendência de revisão clínica..."
            />
            <input
              type="date"
              className="rounded-xl bg-white/[0.03] border border-border-subtle px-3 py-2 text-xs text-text-main"
              value={newAlertDeadline}
              onChange={e => setNewAlertDeadline(e.target.value)}
            />
            <button
              onClick={handleAddManualAlert}
              className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle size={14} /> Adicionar Alerta
            </button>
          </div>

          {data.alerts.length === 0 ? (
            <p className="text-xs text-text-dim">Nenhum alerta de segurança registrado até o momento.</p>
          ) : (
            <div className="space-y-3">
              {data.alerts.map(alert => (
                <div
                  key={alert.id}
                  className={`p-4 rounded-xl border space-y-2.5 ${
                    alert.status === 'revisado_resolvido'
                      ? 'bg-emerald-500/5 border-emerald-500/25'
                      : 'bg-rose-500/10 border-rose-500/35'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-text-main">
                      {alert.status === 'revisado_resolvido' ? (
                        <CheckCircle2 size={14} className="text-emerald-400" />
                      ) : (
                        <AlertTriangle size={14} className="text-rose-400" />
                      )}
                      <span>{alert.source}</span>
                      <span className="text-[10px] text-text-dim">
                        • Responsável: {alert.responsible} • Prazo: {alert.reviewDeadline}
                      </span>
                    </div>
                    <select
                      value={alert.status}
                      onChange={e => updateAlert(alert.id, { status: e.target.value as any })}
                      className="rounded-lg bg-bg-card border border-border-subtle px-2.5 py-1 text-[11px] font-bold text-text-main"
                    >
                      <option value="pendente">Pendente de revisão</option>
                      <option value="em_acompanhamento">Em acompanhamento</option>
                      <option value="revisado_resolvido">Revisado e atendido</option>
                    </select>
                  </div>
                  <p className="text-xs text-text-main/90">{alert.summary}</p>
                  <input
                    type="text"
                    className={inputCls}
                    value={alert.actionTaken}
                    onChange={e => updateAlert(alert.id, { actionTaken: e.target.value })}
                    placeholder="Providência adotada / confirmação de atendimento humano..."
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PLANO DE SEGURANÇA COLABORATIVO */}
      {activeTab === 'plano' && (
        <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-rose-400">
                Plano de Segurança Colaborativo (Stanley & Brown)
              </h3>
              <p className="text-[11px] text-text-dim">
                Construído em conjunto com o paciente; pode ser impresso/salvo em PDF para entrega imediata.
              </p>
            </div>
            <button
              onClick={() => exportSafetyPlanToHtml({ ...assessment, safetyData: data })}
              className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black uppercase flex items-center gap-2 cursor-pointer"
            >
              <Printer size={14} /> Imprimir / PDF para o Paciente
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                ['sinaisDeAlerta', '1. Sinais de alerta (pensamentos, humor, situações)'],
                ['estrategiasInternas', '2. Estratégias internas de enfrentamento'],
                ['pessoasELugaresDistracao', '3. Pessoas e ambientes seguros que ajudam a distrair'],
                ['pessoasDeApoioContatos', '4. Pessoas de apoio a quem pedir ajuda (nomes e telefones)'],
                ['profissionaisEServicosUrgencia', '5. Profissionais e serviços de urgência 24h'],
                ['reducaoAcessoMeios', '6. Tornando o ambiente mais seguro (redução de acesso a meios)'],
                ['razoesParaViver', '7. Razões importantes para viver'],
                ['horariosMonitoramentoECombinados', '8. Horários de monitoramento e combinados de urgência']
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-[11px] font-bold text-text-dim mb-1">{label}</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={data.safetyPlan[field]}
                  onChange={e =>
                    commit({
                      ...data,
                      safetyPlan: {
                        ...data.safetyPlan,
                        [field]: e.target.value,
                        updatedAt: new Date().toISOString()
                      }
                    })
                  }
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
