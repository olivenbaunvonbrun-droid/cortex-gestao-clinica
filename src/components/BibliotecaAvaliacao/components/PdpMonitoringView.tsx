import React, { useState, useMemo } from "react";
import { PatientInfo } from "../types";
import {
  CheckSquare,
  Square,
  Award,
  BookOpen,
  Compass,
  Lightbulb,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Layers,
  Target,
  Activity,
  BarChart3,
  PlusCircle,
  Info,
  ClipboardCheck
} from "lucide-react";
import {
  THP_HP_ECOSYSTEM_CATALOG,
  PDP_STAGES,
  MANUAL_EMOTIONAL_NEEDS
} from "../../../data/contextualFunctionalManual";
import { HP_TOOLS_CONFIG } from "../../HpTrainingTools/hpToolsConfig";

interface PdpState {
  profissional: string;
  crp: string;
  dataInicio: string;
  hp: string;
  fase1: {
    nocoes_iniciais: { text: string; done: boolean };
    valores_relacionados: { text: string; done: boolean };
    beneficios_hp: { text: string; done: boolean };
    impactos_deficit: { text: string; done: boolean };
    ganhos_atual_padrao: { text: string; done: boolean };
  };
  fase2: {
    investigacao_reestruturacao: { text: string; done: boolean };
  };
  fase3: {
    leitura_selecao_reflexao: { text: string; done: boolean };
  };
  fase4: Array<{ id: number; text: string; done: boolean }>;
  fase5: Array<{ id: number; text: string; done: boolean }>;
}

interface PdpMonitoringViewProps {
  patient: PatientInfo;
  pdpState: PdpState;
  setPdpState: React.Dispatch<React.SetStateAction<PdpState>>;
  totalScore: number;
}

const HP_OPTIONS = Object.values(HP_TOOLS_CONFIG).sort((a, b) => a.number - b.number);

function resolveHpConfig(hpName: string) {
  const lower = (hpName || "").toLowerCase();
  const found = HP_OPTIONS.find(
    h =>
      lower.includes(h.name.toLowerCase()) ||
      lower.includes(h.id.replace("hp-", "")) ||
      (h.id === "hp-raciocinio-otimista" && (lower.includes("rro") || lower.includes("otimis"))) ||
      (h.id === "hp-autorregulacao" && lower.includes("regula")) ||
      (h.id === "hp-imunidade-social" && (lower.includes("imunidade") || lower.includes("assertiv"))) ||
      (h.id === "hp-sensibilidade-social" && lower.includes("sensibilidade")) ||
      (h.id === "hp-hedonismo" && lower.includes("hedon"))
  );
  return found || HP_OPTIONS[0];
}

export default function PdpMonitoringView({
  patient,
  pdpState,
  setPdpState,
  totalScore
}: PdpMonitoringViewProps) {
  const [activeStep, setActiveStep] = useState<number>(1);
  const [refinementChecks, setRefinementChecks] = useState<Record<number, boolean>>({});

  const matchedHpConfig = useMemo(() => resolveHpConfig(pdpState.hp), [pdpState.hp]);
  const manualHp = THP_HP_ECOSYSTEM_CATALOG[matchedHpConfig.id];

  // Update helpers (preservando 100% a estrutura de PdpState)
  const updateFase1Field = (key: keyof PdpState["fase1"], value: string) => {
    setPdpState(prev => ({
      ...prev,
      fase1: { ...prev.fase1, [key]: { ...prev.fase1[key], text: value } }
    }));
  };

  const appendFase1Field = (key: keyof PdpState["fase1"], snippet: string) => {
    setPdpState(prev => {
      const current = prev.fase1[key].text?.trim() || "";
      if (current.includes(snippet)) return prev;
      return {
        ...prev,
        fase1: {
          ...prev.fase1,
          [key]: { ...prev.fase1[key], text: current ? `${current}\n• ${snippet}` : `• ${snippet}` }
        }
      };
    });
  };

  const toggleFase1Done = (key: keyof PdpState["fase1"]) => {
    setPdpState(prev => ({
      ...prev,
      fase1: { ...prev.fase1, [key]: { ...prev.fase1[key], done: !prev.fase1[key].done } }
    }));
  };

  const updateFase2Field = (value: string) => {
    setPdpState(prev => ({
      ...prev,
      fase2: { investigacao_reestruturacao: { ...prev.fase2.investigacao_reestruturacao, text: value } }
    }));
  };

  const appendFase2Field = (snippet: string) => {
    setPdpState(prev => {
      const current = prev.fase2.investigacao_reestruturacao.text?.trim() || "";
      return {
        ...prev,
        fase2: {
          investigacao_reestruturacao: {
            ...prev.fase2.investigacao_reestruturacao,
            text: current ? `${current}\n${snippet}` : snippet
          }
        }
      };
    });
  };

  const toggleFase2Done = () => {
    setPdpState(prev => ({
      ...prev,
      fase2: {
        investigacao_reestruturacao: {
          ...prev.fase2.investigacao_reestruturacao,
          done: !prev.fase2.investigacao_reestruturacao.done
        }
      }
    }));
  };

  const updateFase3Field = (value: string) => {
    setPdpState(prev => ({
      ...prev,
      fase3: { leitura_selecao_reflexao: { ...prev.fase3.leitura_selecao_reflexao, text: value } }
    }));
  };

  const appendFase3Field = (snippet: string) => {
    setPdpState(prev => {
      const current = prev.fase3.leitura_selecao_reflexao.text?.trim() || "";
      if (current.includes(snippet)) return prev;
      return {
        ...prev,
        fase3: {
          leitura_selecao_reflexao: {
            ...prev.fase3.leitura_selecao_reflexao,
            text: current ? `${current}\n• "${snippet}"` : `• "${snippet}"`
          }
        }
      };
    });
  };

  const toggleFase3Done = () => {
    setPdpState(prev => ({
      ...prev,
      fase3: {
        leitura_selecao_reflexao: {
          ...prev.fase3.leitura_selecao_reflexao,
          done: !prev.fase3.leitura_selecao_reflexao.done
        }
      }
    }));
  };

  const updateFase4Item = (id: number, text: string) => {
    setPdpState(prev => ({
      ...prev,
      fase4: prev.fase4.map(item => (item.id === id ? { ...item, text } : item))
    }));
  };

  const toggleFase4Item = (id: number) => {
    setPdpState(prev => ({
      ...prev,
      fase4: prev.fase4.map(item => (item.id === id ? { ...item, done: !item.done } : item))
    }));
  };

  const insertIntoNextEmptyFase4 = (text: string) => {
    setPdpState(prev => {
      const idx = prev.fase4.findIndex(i => !i.text.trim());
      if (idx === -1) return prev;
      const copy = [...prev.fase4];
      copy[idx] = { ...copy[idx], text };
      return { ...prev, fase4: copy };
    });
  };

  const updateFase5Item = (id: number, text: string) => {
    setPdpState(prev => ({
      ...prev,
      fase5: prev.fase5.map(item => (item.id === id ? { ...item, text } : item))
    }));
  };

  const toggleFase5Item = (id: number) => {
    setPdpState(prev => ({
      ...prev,
      fase5: prev.fase5.map(item => (item.id === id ? { ...item, done: !item.done } : item))
    }));
  };

  const insertIntoNextEmptyFase5 = (text: string) => {
    setPdpState(prev => {
      const idx = prev.fase5.findIndex(i => !i.text.trim());
      if (idx === -1) return prev;
      const copy = [...prev.fase5];
      copy[idx] = { ...copy[idx], text };
      return { ...prev, fase5: copy };
    });
  };

  // Metrics
  const totalCriteria = 23;
  const doneFase1 = Object.values(pdpState.fase1).filter(v => v.done).length;
  const doneFase2 = pdpState.fase2.investigacao_reestruturacao.done ? 1 : 0;
  const doneFase3 = pdpState.fase3.leitura_selecao_reflexao.done ? 1 : 0;
  const doneFase4 = pdpState.fase4.filter(v => v.done).length;
  const doneFase5 = pdpState.fase5.filter(v => v.done).length;
  const grandTotalDone = doneFase1 + doneFase2 + doneFase3 + doneFase4 + doneFase5;

  const pctFase1 = Math.round((doneFase1 / 5) * 100);
  const pctFase2 = doneFase2 * 100;
  const pctFase3 = doneFase3 * 100;
  const pctFase4 = Math.round((doneFase4 / Math.max(pdpState.fase4.length, 1)) * 100);
  const pctFase5 = Math.round((doneFase5 / Math.max(pdpState.fase5.length, 1)) * 100);
  const refinementTotal = manualHp?.refinementChecklist.length || 0;
  const refinementDone = Object.values(refinementChecks).filter(Boolean).length;
  const pctRefinamento = refinementTotal > 0 ? Math.round((refinementDone / refinementTotal) * 100) : 0;

  const stepsMeta = [
    { num: 1, title: "Motivação & Valores", badge: `${doneFase1}/5`, pct: pctFase1, color: "text-sky-400" },
    { num: 2, title: "4 Níveis & Distorções", badge: `${doneFase2}/1`, pct: pctFase2, color: "text-indigo-400" },
    { num: 3, title: "Mentalidade & Mentoria", badge: `${doneFase3}/1`, pct: pctFase3, color: "text-purple-400" },
    { num: 4, title: "Imersão & Fichas", badge: `${doneFase4}/6`, pct: pctFase4, color: "text-emerald-400" },
    { num: 5, title: "Reversão & Exercícios", badge: `${doneFase5}/10`, pct: pctFase5, color: "text-amber-400" },
    { num: 6, title: "Refinamento & Painel", badge: `${pctRefinamento}%`, pct: pctRefinamento, color: "text-cyan-400" }
  ];

  return (
    <div className="space-y-6 animate-fadeIn" id="pdp-monitoring-root-view">
      {/* HERO BANNER + EQUAÇÃO DA FELICIDADE INTEGRAL */}
      <div className="bg-gradient-to-r from-[#00A3FF]/15 via-indigo-500/10 to-emerald-500/10 border border-[#00A3FF]/30 p-5 rounded-2xl space-y-3" id="pdp-info-banner">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#00A3FF]/20 text-[#00A3FF] border border-[#00A3FF]/30">
              Ecossistema Guiado • Manual THP (Poubel & Rodrigues)
            </span>
            <h3 className="text-base font-black text-white mt-1.5 tracking-wide">
              ACOMPANHAMENTO DO PROCESSO DE DESENVOLVIMENTO PSICOLÓGICO (PDP — 6 ETAPAS)
            </h3>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-right">
            <div className="text-[9px] font-mono uppercase tracking-wider text-gray-400">Equação da Felicidade Integral</div>
            <div className="text-xs font-black text-cyan-300 font-mono">FI = (10 HPs × 6D's) / 5P's</div>
          </div>
        </div>
        <p className="text-xs text-gray-300 leading-relaxed">
          Navegue passo a passo pelas <strong>6 Etapas do PDP</strong>. Selecione a Habilidade Psicológica (HP) alvo abaixo para carregar automaticamente os <strong>valores comportamentais, tabelas de reestruturação RRO, frases de mentalidade saudável, fichas oficiais (F1–F40) e exercícios práticos</strong> do Manual Cognitivo-Comportamental de Habilidades Psicológicas.
        </p>
      </div>

      {/* CABEÇALHO CLÍNICO + SELETOR GUIADO DE HP */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="pdp-stats-grid">
        <div className="bg-[#111217] border border-gray-800 rounded-xl p-4 flex flex-col justify-between" id="pdp-stat-patient">
          <div>
            <span className="text-gray-500 block uppercase font-mono font-bold text-[9px] mb-1">Paciente & Data de Início</span>
            <div className="text-gray-100 font-sans font-bold text-sm truncate">{patient.name || "Paciente Anônimo"}</div>
          </div>
          <div className="mt-2 text-[11px] font-mono text-gray-400 flex items-center gap-1.5">
            <span>Início:</span>
            <input
              type="text"
              value={pdpState.dataInicio}
              onChange={(e) => setPdpState(prev => ({ ...prev, dataInicio: e.target.value }))}
              className="bg-black/40 border border-gray-800 rounded px-2 py-0.5 text-gray-200 font-mono text-[11px] w-28 focus:outline-none focus:border-[#00A3FF]"
            />
          </div>
        </div>

        <div className="bg-[#111217] border border-gray-800 rounded-xl p-4 flex flex-col justify-between space-y-2" id="pdp-stat-hp">
          <div>
            <span className="text-[#00A3FF] block uppercase font-mono font-bold text-[9px] mb-1">
              HP Alvo (Selecione no Dropdown ou Personalize)
            </span>
            <select
              value={matchedHpConfig.name}
              onChange={(e) => setPdpState(prev => ({ ...prev, hp: e.target.value }))}
              className="w-full bg-[#191a20] border border-gray-800 text-gray-100 text-xs font-semibold rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#00A3FF] cursor-pointer"
            >
              {HP_OPTIONS.map(h => (
                <option key={h.id} value={h.name}>
                  HP #{h.number} — {h.name} ({THP_HP_ECOSYSTEM_CATALOG[h.id]?.classification || "THP"})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={pdpState.hp}
              onChange={(e) => setPdpState(prev => ({ ...prev, hp: e.target.value }))}
              className="mt-1.5 w-full bg-transparent border-b border-gray-800 text-[11px] text-gray-300 py-0.5 focus:outline-none focus:border-[#00A3FF]"
              placeholder="Ou digite um rótulo específico da HP..."
            />
          </div>
          {manualHp && (
            <div className="flex flex-wrap gap-1">
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
                {manualHp.classification}
              </span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-gray-400 border border-white/10 truncate max-w-[200px]">
                {manualHp.linkedDimensions[0]}
              </span>
            </div>
          )}
        </div>

        <div className="bg-[#111217] border border-gray-800 rounded-xl p-4 flex flex-col justify-between" id="pdp-stat-progress">
          <div className="flex justify-between items-center">
            <span className="text-xs font-mono text-gray-400 font-bold uppercase tracking-wider">Progresso do PDP</span>
            <span className="text-lg font-sans font-black text-[#00A3FF]">{totalScore}%</span>
          </div>
          <div className="mt-2 space-y-1.5 w-full">
            <div className="h-2.5 bg-gray-950 rounded-full overflow-hidden border border-gray-800">
              <div
                className="h-full bg-gradient-to-r from-[#00A3FF] via-indigo-500 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${totalScore}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-gray-400">
              <span>{grandTotalDone} / {totalCriteria} critérios oficiais</span>
              <span className="text-emerald-400">Refinamento: {pctRefinamento}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* INFOGRÁFICO INTERATIVO DE ETAPAS (STEPPER) */}
      <div className="bg-[#111217] border border-gray-800 rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1.5">
            <Compass size={12} className="text-[#00A3FF]" /> Trilha Guiada das 6 Etapas do PDP
          </span>
          <div className="flex items-center gap-3 text-[9px] font-mono text-gray-400">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Concluída</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" /> Em andamento</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-600" /> Pendente</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {stepsMeta.map(step => {
            const isActive = activeStep === step.num;
            const statusDot = step.pct === 100 ? "bg-emerald-400" : step.pct > 0 ? "bg-amber-400" : "bg-gray-600";
            return (
              <button
                key={step.num}
                type="button"
                onClick={() => setActiveStep(step.num)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#00A3FF]/15 border-[#00A3FF] shadow-md"
                    : "bg-black/30 border-gray-800/80 hover:border-gray-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-black uppercase ${isActive ? "text-[#00A3FF]" : "text-gray-400"}`}>
                    Etapa {step.num}
                  </span>
                  <span className={`w-2 h-2 rounded-full ${statusDot}`} />
                </div>
                <div className="text-[11px] font-bold text-gray-100 mt-1 truncate">{step.title}</div>
                <div className="mt-1.5 flex items-center justify-between text-[9px] font-mono text-gray-400">
                  <span>{step.badge}</span>
                  <span className={step.color}>{step.pct}%</span>
                </div>
                <div className="h-1 bg-gray-900 rounded-full mt-1 overflow-hidden">
                  <div className="h-full bg-[#00A3FF] transition-all" style={{ width: `${step.pct}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ETAPA 1: MOTIVAÇÃO & VALORES */}
      {activeStep === 1 && (
        <div className="space-y-5">
          {/* Quadro de Referência Rápida da HP (Clicável) */}
          <div className="bg-[#111217] border border-sky-500/30 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 pb-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-sky-400 flex items-center gap-2">
                <Info size={14} /> Quadro de Apoio do Manual — {matchedHpConfig.shortTitle}
              </h4>
              <button
                type="button"
                onClick={() => {
                  updateFase1Field("nocoes_iniciais", `${matchedHpConfig.definition}\nAlvo: ${matchedHpConfig.objective}`);
                  if (manualHp) {
                    updateFase1Field("valores_relacionados", manualHp.behavioralValues.map(v => `${v.name}: ${v.description}`).join("\n"));
                  }
                  updateFase1Field("beneficios_hp", matchedHpConfig.masteryBenefits.map(b => `• ${b}`).join("\n"));
                  updateFase1Field("impactos_deficit", matchedHpConfig.deficitSigns.map(d => `• ${d}`).join("\n"));
                }}
                className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles size={12} /> Preencher Base da Etapa 1 com o Manual
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-black/35 border border-gray-800 space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-sky-400">Definição & Premissa Libertadora</div>
                <p className="text-gray-300 leading-relaxed">{matchedHpConfig.definition}</p>
                <p className="text-amber-300 italic text-[11px]">"{matchedHpConfig.corePremise}"</p>
              </div>
              {manualHp && (
                <div className="p-3 rounded-xl bg-black/35 border border-gray-800 space-y-2">
                  <div className="text-[10px] font-bold uppercase text-cyan-400">Valores Comportamentais (Clique para inserir no item 2)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {manualHp.behavioralValues.map(v => (
                      <button
                        key={v.name}
                        type="button"
                        onClick={() => appendFase1Field("valores_relacionados", `${v.name}: ${v.description}`)}
                        title={v.description}
                        className="px-2 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-200 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                      >
                        <PlusCircle size={10} /> {v.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Os 5 Critérios da Fase 1 */}
          <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-white">
                Fase 1 — Motivação para Mudança de Repertório (5 Critérios)
              </h4>
              <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 border border-sky-500/30 px-2.5 py-0.5 rounded-full">
                {doneFase1} / 5 Concluídos
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {([
                { key: "nocoes_iniciais", label: "1. Noções Iniciais da HP", color: "text-sky-400", placeholder: "Definição clínica e descrição básica do funcionamento desta HP..." },
                { key: "valores_relacionados", label: "2. Valores Existenciais Correlatos", color: "text-cyan-400", placeholder: "Quais valores vitais justificam o esforço de desenvolver essa HP?" },
                { key: "beneficios_hp", label: "3. Benefícios Adaptativos (5P's / 6D's)", color: "text-emerald-400", placeholder: "Quais ganhos em Prazer, Paz, Pertencimento, Propósito e Positividade?" },
                { key: "impactos_deficit", label: "4. Impactos do Déficit nessa HP", color: "text-rose-400", placeholder: "Quais perdas, sintomas e crises o déficit dessa HP perpetua?" },
                { key: "ganhos_atual_padrao", label: "5. Ganhos Secundários / Armadilhas de Reforço", color: "text-amber-400", placeholder: "Que alívio imediato (R-/R+) mantém o padrão atual apesar da punição tardia?" }
              ] as const).map(item => (
                <div
                  key={item.key}
                  className={`p-3.5 rounded-xl border space-y-2 ${
                    item.key === "ganhos_atual_padrao" ? "md:col-span-2" : ""
                  } ${pdpState.fase1[item.key].done ? "bg-emerald-500/[0.04] border-emerald-500/30" : "bg-black/30 border-gray-800"}`}
                >
                  <div className="flex justify-between items-center">
                    <label className={`text-[10px] font-mono font-bold uppercase tracking-wider ${item.color}`}>{item.label}</label>
                    <button
                      type="button"
                      onClick={() => toggleFase1Done(item.key)}
                      className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0"
                      style={{ color: pdpState.fase1[item.key].done ? "#10B981" : "#6b7280" }}
                    >
                      {pdpState.fase1[item.key].done ? <><CheckSquare size={14} /> Concluída</> : <><Square size={14} /> Pendente</>}
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={pdpState.fase1[item.key].text}
                    onChange={(e) => updateFase1Field(item.key, e.target.value)}
                    placeholder={item.placeholder}
                    className="w-full bg-black/40 border border-gray-800 rounded-lg p-2.5 text-xs text-gray-200 focus:outline-none focus:border-[#00A3FF] resize-none"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ETAPA 2: 4 NÍVEIS DE AUTOCONHECIMENTO & REESTRUTURAÇÃO DE DISTORÇÕES */}
      {activeStep === 2 && (
        <div className="space-y-5">
          {/* Infográfico dos 4 Níveis de Autoconhecimento */}
          <div className="bg-[#111217] border border-indigo-500/30 rounded-2xl p-5 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-indigo-400 flex items-center gap-2">
              <Layers size={14} /> Infográfico: Os 4 Níveis de Autoconhecimento (Manual THP)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {[
                { n: "1º Nível", t: "Topografia", d: "Pensamentos, emoções e ações observáveis no episódio.", c: "border-sky-500/30 bg-sky-500/5 text-sky-300" },
                { n: "2º Nível", t: "Contexto & Antecedentes", d: "Situações, operações estabelecedoras e necessidades emocionais frustradas.", c: "border-amber-500/30 bg-amber-500/5 text-amber-300" },
                { n: "3º Nível", t: "Consequências Mantenedoras", d: "R+, R-, P+, P- imediatas e tardias (Armadilhas de Reforço).", c: "border-rose-500/30 bg-rose-500/5 text-rose-300" },
                { n: "4º Nível", t: "Histórico Formativo", d: "Filogênese, Ontogênese e Sociogênese (regras e modelos familiares).", c: "border-purple-500/30 bg-purple-500/5 text-purple-300" }
              ].map(lvl => (
                <div key={lvl.n} className={`p-3 rounded-xl border ${lvl.c}`}>
                  <div className="text-[10px] font-black uppercase">{lvl.n} — {lvl.t}</div>
                  <p className="text-[11px] text-gray-300 mt-1 leading-snug">{lvl.d}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tabela de Reestruturação Cognitiva do Manual */}
          {manualHp && (
            <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-rose-400">
                  Tabela de Reestruturação Cognitiva — {matchedHpConfig.name} (Clique para inserir no registro)
                </h4>
                <span className="text-[10px] text-gray-400 font-mono">Pensamento Limitante → RRO</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-black/40 text-[10px] uppercase text-gray-400 border-b border-gray-800">
                      <th className="p-2.5 text-left">Distorção</th>
                      <th className="p-2.5 text-left">Pensamento Limitante</th>
                      <th className="p-2.5 text-left">Raciocínio Realisticamente Otimista (RRO)</th>
                      <th className="p-2.5 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {manualHp.cognitiveRestructuringTable.map((row, idx) => (
                      <tr key={idx} className="border-b border-gray-800/60 hover:bg-white/[0.02]">
                        <td className="p-2.5 text-rose-300 font-bold whitespace-nowrap">{row.distortionTag || "Distorção"}</td>
                        <td className="p-2.5 text-gray-300 italic">"{row.limitingThought}"</td>
                        <td className="p-2.5 text-emerald-300 font-medium">"{row.healthyReframing}"</td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => appendFase2Field(`• [${row.distortionTag || "RRO"}] "${row.limitingThought}" -> "${row.healthyReframing}"`)}
                            className="px-2 py-1 rounded bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 text-[10px] font-bold cursor-pointer"
                          >
                            + Inserir
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Campo Oficial Fase 2 */}
          <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
            <div className="flex justify-between items-center border-b border-gray-800 pb-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-white">
                Fase 2 — Investigação Funcional & Reestruturação Cognitiva
              </h4>
              <button
                type="button"
                onClick={toggleFase2Done}
                className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0"
                style={{ color: pdpState.fase2.investigacao_reestruturacao.done ? "#10B981" : "#6b7280" }}
              >
                {pdpState.fase2.investigacao_reestruturacao.done ? <><CheckSquare size={14} /> Concluída</> : <><Square size={14} /> Pendente</>}
              </button>
            </div>
            <textarea
              rows={5}
              value={pdpState.fase2.investigacao_reestruturacao.text}
              onChange={(e) => updateFase2Field(e.target.value)}
              placeholder="Documente os 4 níveis de autoconhecimento e a reestruturação das crenças limitantes trabalhadas com o paciente..."
              className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 focus:outline-none focus:border-indigo-400 resize-none"
            />
          </div>
        </div>
      )}

      {/* ETAPA 3: MENTALIDADE SAUDÁVEL & MENTORIAÇÃO */}
      {activeStep === 3 && (
        <div className="space-y-5">
          <div className="bg-[#111217] border border-purple-500/30 rounded-2xl p-5 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-purple-400 flex items-center gap-2">
              <Lightbulb size={14} /> Quadro de Frases de Mentalidade Saudável (Clique para adicionar à Fase 3)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {[...(manualHp?.healthyMindsetQuotes || []), ...matchedHpConfig.powerPhrases].map((phrase, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => appendFase3Field(phrase)}
                  className="text-left p-3 rounded-xl bg-black/35 hover:bg-purple-500/10 border border-gray-800 hover:border-purple-500/40 text-xs text-gray-200 italic transition-all cursor-pointer flex items-start justify-between gap-2"
                >
                  <span>"{phrase}"</span>
                  <PlusCircle size={14} className="text-purple-400 shrink-0 mt-0.5" />
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
            <div className="flex justify-between items-center border-b border-gray-800 pb-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-white">
                Fase 3 — Mentalidades de Suporte, Leitura, Seleção, Reflexão & Mentoriação
              </h4>
              <button
                type="button"
                onClick={toggleFase3Done}
                className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0"
                style={{ color: pdpState.fase3.leitura_selecao_reflexao.done ? "#10B981" : "#6b7280" }}
              >
                {pdpState.fase3.leitura_selecao_reflexao.done ? <><CheckSquare size={14} /> Concluída</> : <><Square size={14} /> Pendente</>}
              </button>
            </div>
            <textarea
              rows={5}
              value={pdpState.fase3.leitura_selecao_reflexao.text}
              onChange={(e) => updateFase3Field(e.target.value)}
              placeholder="Registre as frases âncora selecionadas pelo paciente, reflexões pessoais e os modelos/mentores de referência escolhidos..."
              className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 focus:outline-none focus:border-purple-400 resize-none"
            />
          </div>
        </div>
      )}

      {/* ETAPA 4: IMERSÃO & FICHAS OFICIAIS DO MANUAL */}
      {activeStep === 4 && (
        <div className="space-y-5">
          {manualHp && (
            <div className="bg-[#111217] border border-emerald-500/30 rounded-2xl p-5 space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <BookOpen size={14} /> Catálogo de Fontes & Fichas Oficiais do Manual (Clique para prescrever na lista abaixo)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {manualHp.manualFichas.map(f => (
                  <button
                    key={f.code}
                    type="button"
                    onClick={() => insertIntoNextEmptyFase4(`Ficha ${f.code} — ${f.title}: ${f.objective}`)}
                    className="text-left p-3 rounded-xl bg-black/35 hover:bg-emerald-500/10 border border-gray-800 hover:border-emerald-500/40 transition-all cursor-pointer flex items-start justify-between gap-2"
                  >
                    <div>
                      <span className="text-[10px] font-black text-amber-300 uppercase">{f.code}</span>
                      <div className="text-xs font-bold text-gray-100">{f.title}</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">{f.objective}</div>
                    </div>
                    <PlusCircle size={14} className="text-emerald-400 shrink-0 mt-1" />
                  </button>
                ))}
                {manualHp.immersionSources.map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => insertIntoNextEmptyFase4(`[${src.type}] ${src.title} — ${src.focus}`)}
                    className="text-left p-3 rounded-xl bg-black/35 hover:bg-cyan-500/10 border border-gray-800 hover:border-cyan-500/40 transition-all cursor-pointer flex items-start justify-between gap-2"
                  >
                    <div>
                      <span className="text-[10px] font-black text-cyan-300 uppercase">{src.type}</span>
                      <div className="text-xs font-bold text-gray-100">{src.title}</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">{src.focus}</div>
                    </div>
                    <PlusCircle size={14} className="text-cyan-400 shrink-0 mt-1" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-white">
                Fase 4 — Prescrição de Fontes de Imersão & Fichas (6 Slots)
              </h4>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                {doneFase4} / 6 Concluídas
              </span>
            </div>
            <div className="space-y-2.5">
              {pdpState.fase4.map((item, idx) => (
                <div
                  key={item.id}
                  className={`flex gap-2.5 items-center p-3 rounded-xl border transition-colors ${
                    item.done ? "bg-emerald-500/[0.05] border-emerald-500/30" : "bg-black/35 border-gray-800"
                  }`}
                >
                  <span className="text-[11px] font-mono font-extrabold text-[#00A3FF] w-7 shrink-0 text-center bg-[#00A3FF]/10 py-1 rounded-lg border border-[#00A3FF]/20">
                    {idx + 1}ª
                  </span>
                  <input
                    type="text"
                    value={item.text}
                    onChange={(e) => updateFase4Item(item.id, e.target.value)}
                    className="flex-1 bg-transparent border-0 text-xs text-gray-100 py-0 focus:outline-none min-w-0"
                    placeholder="Nome da fonte, ficha (F1–F40), livro, podcast ou mentor..."
                  />
                  <button
                    type="button"
                    onClick={() => toggleFase4Item(item.id)}
                    className="bg-transparent border-0 cursor-pointer p-1"
                    style={{ color: item.done ? "#10B981" : "#4b5563" }}
                  >
                    {item.done ? <CheckCircle2 size={18} strokeWidth={2.5} /> : <div className="w-4 h-4 rounded-full border-2 border-gray-600" />}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ETAPA 5: REVERSÃO & EXERCÍCIOS PRÁTICOS */}
      {activeStep === 5 && (
        <div className="space-y-5">
          {/* Infográfico do Tripé da Reversão */}
          <div className="bg-[#111217] border border-amber-500/30 rounded-2xl p-5 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-2">
              <Target size={14} /> Tripé da Etapa 5 (Reversão) & Sugestões Clicáveis para Prescrição
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20">
                <strong className="text-amber-300 block text-[10px] uppercase">1. Simulação (Dramatização)</strong>
                <span className="text-gray-300 text-[11px]">Ensaio em sessão da postura não-verbal e estrutura verbal.</span>
              </div>
              <div className="p-3 rounded-xl bg-rose-500/5 border border-rose-500/20">
                <strong className="text-rose-300 block text-[10px] uppercase">2. Exposição (Graduada)</strong>
                <span className="text-gray-300 text-[11px]">Aproximação progressiva de gatilhos com monitoramento SUDS.</span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
                <strong className="text-emerald-300 block text-[10px] uppercase">3. Experienciação (Natural)</strong>
                <span className="text-gray-300 text-[11px]">Aplicação na vida real + transformação contextual e social.</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {matchedHpConfig.exposureHierarchy.map(ex => (
                <button
                  key={ex.level}
                  type="button"
                  onClick={() => insertIntoNextEmptyFase5(`[Exposição N${ex.level} • SUDS ${ex.suds}] ${ex.title}: ${ex.description}`)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-200 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                >
                  <PlusCircle size={10} /> N{ex.level}: {ex.title}
                </button>
              ))}
              {matchedHpConfig.deliberateExercises.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => insertIntoNextEmptyFase5(`[Treino] ${ex.title} (${ex.suggestedDuration}): ${ex.description}`)}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-200 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                >
                  <PlusCircle size={10} /> {ex.title}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                <Award size={14} className="text-amber-400" /> Fase 5 — Prescrição de Exercícios & Exposição (10 Slots)
              </h4>
              <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                {doneFase5} / 10 Praticados
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {pdpState.fase5.map((item, idx) => (
                <div
                  key={item.id}
                  className={`flex gap-2.5 items-center p-2.5 rounded-xl border transition-colors ${
                    item.done ? "bg-amber-500/[0.06] border-amber-500/30" : "bg-black/35 border-gray-800"
                  }`}
                >
                  <span className="text-[11px] font-mono font-extrabold text-amber-400 w-7 shrink-0 text-center bg-amber-500/10 py-1 rounded-lg border border-amber-500/20">
                    {idx + 1}º
                  </span>
                  <input
                    type="text"
                    value={item.text}
                    onChange={(e) => updateFase5Item(item.id, e.target.value)}
                    className="flex-1 bg-transparent border-0 text-xs text-gray-100 py-0 focus:outline-none min-w-0"
                    placeholder="Exercício clínico, role-play ou exposição..."
                  />
                  <button
                    type="button"
                    onClick={() => toggleFase5Item(item.id)}
                    className="bg-transparent border-0 cursor-pointer p-1"
                    style={{ color: item.done ? "#F59E0B" : "#4b5563" }}
                  >
                    {item.done ? <CheckCircle2 size={18} strokeWidth={2.5} /> : <div className="w-4 h-4 rounded-full border-2 border-gray-600" />}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ETAPA 6: REFINAMENTO, CHECKLIST DE MAESTRIA & PAINEL INFOGRÁFICO */}
      {activeStep === 6 && (
        <div className="space-y-5">
          {/* Painel Infográfico de Progresso */}
          <div className="bg-[#111217] border border-cyan-500/30 rounded-2xl p-5 space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              <BarChart3 size={14} /> Infográfico de Evolução por Etapa do PDP
            </h4>
            <div className="space-y-3">
              {stepsMeta.slice(0, 5).map(st => (
                <div key={st.num} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-gray-200">Etapa {st.num} — {st.title}</span>
                    <span className={`font-mono font-bold ${st.color}`}>{st.badge} ({st.pct}%)</span>
                  </div>
                  <div className="h-2.5 bg-gray-950 rounded-full overflow-hidden border border-gray-800">
                    <div className="h-full bg-gradient-to-r from-[#00A3FF] to-emerald-400 transition-all duration-500" style={{ width: `${st.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Checklist de Refinamento & Transição de Reforçamento */}
          {manualHp && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <ClipboardCheck size={14} /> Checklist de Maestria ({matchedHpConfig.name})
                  </h4>
                  <span className="text-xs font-mono font-bold text-emerald-300">{refinementDone}/{refinementTotal}</span>
                </div>
                <div className="space-y-2">
                  {manualHp.refinementChecklist.map((item, idx) => {
                    const checked = !!refinementChecks[idx];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setRefinementChecks(prev => ({ ...prev, [idx]: !checked }))}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs flex items-start gap-2 cursor-pointer transition-all ${
                          checked ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200" : "bg-black/35 border-gray-800 text-gray-300"
                        }`}
                      >
                        <CheckCircle2 size={15} className={checked ? "text-emerald-400 shrink-0 mt-0.5" : "text-gray-600 shrink-0 mt-0.5"} />
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Activity size={14} /> Legenda de Refinamento (Manual THP)
                </h4>
                <div className="space-y-2.5 text-xs text-gray-300">
                  <div className="p-3 rounded-xl bg-black/35 border border-gray-800">
                    <strong className="text-cyan-300 block text-[10px] uppercase">1. Avaliação Contínua</strong>
                    Reaplicar o checklist de maestria e comparar com o baseline inicial da HP.
                  </div>
                  <div className="p-3 rounded-xl bg-black/35 border border-gray-800">
                    <strong className="text-amber-300 block text-[10px] uppercase">2. Feedback Extraconsultório</strong>
                    Coletar validação de pessoas de confiança no ambiente natural para checar generalização.
                  </div>
                  <div className="p-3 rounded-xl bg-black/35 border border-gray-800">
                    <strong className="text-emerald-300 block text-[10px] uppercase">3. Complementação & Reforço Natural</strong>
                    Transicionar do esquema de reforçamento contínuo (sessão) para intermitente até manutenção pelas consequências naturais nas 6D's.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* NAVEGAÇÃO INFERIOR ENTRE ETAPAS */}
      <div className="flex items-center justify-between pt-2 border-t border-gray-800">
        <button
          type="button"
          disabled={activeStep === 1}
          onClick={() => setActiveStep(s => Math.max(1, s - 1))}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black/40 border border-gray-800 text-xs font-bold text-gray-300 hover:text-white disabled:opacity-35 cursor-pointer"
        >
          <ChevronLeft size={14} /> Etapa Anterior
        </button>
        <span className="text-[11px] font-mono text-gray-400">
          Etapa {activeStep} de 6 • {PDP_STAGES[activeStep - 1]?.title}
        </span>
        <button
          type="button"
          disabled={activeStep === 6}
          onClick={() => setActiveStep(s => Math.min(6, s + 1))}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00A3FF] hover:bg-[#00A3FF]/90 text-black text-xs font-black disabled:opacity-35 cursor-pointer"
        >
          Próxima Etapa <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
