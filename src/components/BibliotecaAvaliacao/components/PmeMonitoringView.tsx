import React, { useState, useMemo } from "react";
import { PatientInfo, PmeState } from "../types";
import {
  CheckSquare,
  Square,
  Award,
  BookOpen,
  Compass,
  Lightbulb,
  CheckCircle2,
  Heart,
  Activity,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Layers,
  BarChart3,
  PlusCircle,
  Shield,
  Target,
  Info
} from "lucide-react";
import { ClinicalSuggestionsButton } from "./ClinicalSuggestionsHelper";
import { SCHEMAS_DATA } from "../../RidInteligente/constants";
import {
  THP_HP_ECOSYSTEM_CATALOG,
  MANUAL_EMOTIONAL_NEEDS
} from "../../../data/contextualFunctionalManual";
import { HP_TOOLS_CONFIG } from "../../HpTrainingTools/hpToolsConfig";

interface PmeMonitoringViewProps {
  patient: PatientInfo;
  pmeState: PmeState;
  setPmeState: React.Dispatch<React.SetStateAction<PmeState>>;
  totalScore: number;
}

const YOUNG_SCHEMAS = SCHEMAS_DATA.flatMap(d => d.schemas.map(s => s.name));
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

export default function PmeMonitoringView({
  patient,
  pmeState,
  setPmeState,
  totalScore
}: PmeMonitoringViewProps) {
  const [activeModule, setActiveModule] = useState<"pme" | "pdp" | "painel">("pme");
  const [pmeBlock, setPmeBlock] = useState<1 | 2 | 3 | 4>(1);
  const [pdpStep, setPdpStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  const matchedHpConfig = useMemo(() => resolveHpConfig(pmeState.pdpHp), [pmeState.pdpHp]);
  const manualHp = THP_HP_ECOSYSTEM_CATALOG[matchedHpConfig.id];

  // PME field helpers
  const updateFaseField = (key: keyof PmeState, value: string) => {
    setPmeState(prev => {
      const field = prev[key];
      if (typeof field === "object" && field !== null && "text" in field) {
        return { ...prev, [key]: { ...field, text: value } };
      }
      return prev;
    });
  };

  const appendFaseField = (key: keyof PmeState, snippet: string) => {
    setPmeState(prev => {
      const field = prev[key];
      if (typeof field === "object" && field !== null && "text" in field) {
        const current = (field as { text: string; done: boolean }).text?.trim() || "";
        if (current.includes(snippet)) return prev;
        return {
          ...prev,
          [key]: { ...field, text: current ? `${current}\n• ${snippet}` : `• ${snippet}` }
        };
      }
      return prev;
    });
  };

  const toggleFaseDone = (key: keyof PmeState) => {
    setPmeState(prev => {
      const field = prev[key];
      if (typeof field === "object" && field !== null && "done" in field) {
        return { ...prev, [key]: { ...field, done: !field.done } };
      }
      return prev;
    });
  };

  // PDP nested helpers
  const updatePdpFase1Field = (key: keyof PmeState["pdpFase1"], value: string) => {
    setPmeState(prev => ({
      ...prev,
      pdpFase1: { ...prev.pdpFase1, [key]: { ...prev.pdpFase1[key], text: value } }
    }));
  };

  const appendPdpFase1Field = (key: keyof PmeState["pdpFase1"], snippet: string) => {
    setPmeState(prev => {
      const current = prev.pdpFase1[key].text?.trim() || "";
      if (current.includes(snippet)) return prev;
      return {
        ...prev,
        pdpFase1: {
          ...prev.pdpFase1,
          [key]: { ...prev.pdpFase1[key], text: current ? `${current}\n• ${snippet}` : `• ${snippet}` }
        }
      };
    });
  };

  const togglePdpFase1Done = (key: keyof PmeState["pdpFase1"]) => {
    setPmeState(prev => ({
      ...prev,
      pdpFase1: { ...prev.pdpFase1, [key]: { ...prev.pdpFase1[key], done: !prev.pdpFase1[key].done } }
    }));
  };

  const updatePdpFase2Field = (value: string) => {
    setPmeState(prev => ({
      ...prev,
      pdpFase2: { investigacao_reestruturacao: { ...prev.pdpFase2.investigacao_reestruturacao, text: value } }
    }));
  };

  const togglePdpFase2Done = () => {
    setPmeState(prev => ({
      ...prev,
      pdpFase2: {
        investigacao_reestruturacao: {
          ...prev.pdpFase2.investigacao_reestruturacao,
          done: !prev.pdpFase2.investigacao_reestruturacao.done
        }
      }
    }));
  };

  const updatePdpFase3Field = (value: string) => {
    setPmeState(prev => ({
      ...prev,
      pdpFase3: { leitura_selecao_reflexao: { ...prev.pdpFase3.leitura_selecao_reflexao, text: value } }
    }));
  };

  const togglePdpFase3Done = () => {
    setPmeState(prev => ({
      ...prev,
      pdpFase3: {
        leitura_selecao_reflexao: {
          ...prev.pdpFase3.leitura_selecao_reflexao,
          done: !prev.pdpFase3.leitura_selecao_reflexao.done
        }
      }
    }));
  };

  const updatePdpFase4Item = (id: number, text: string) => {
    setPmeState(prev => ({
      ...prev,
      pdpFase4: prev.pdpFase4.map(item => (item.id === id ? { ...item, text } : item))
    }));
  };

  const togglePdpFase4Item = (id: number) => {
    setPmeState(prev => ({
      ...prev,
      pdpFase4: prev.pdpFase4.map(item => (item.id === id ? { ...item, done: !item.done } : item))
    }));
  };

  const insertNextPdpFase4 = (text: string) => {
    setPmeState(prev => {
      const idx = prev.pdpFase4.findIndex(i => !i.text.trim());
      if (idx === -1) return prev;
      const copy = [...prev.pdpFase4];
      copy[idx] = { ...copy[idx], text };
      return { ...prev, pdpFase4: copy };
    });
  };

  const updatePdpFase5Item = (id: number, text: string) => {
    setPmeState(prev => ({
      ...prev,
      pdpFase5: prev.pdpFase5.map(item => (item.id === id ? { ...item, text } : item))
    }));
  };

  const togglePdpFase5Item = (id: number) => {
    setPmeState(prev => ({
      ...prev,
      pdpFase5: prev.pdpFase5.map(item => (item.id === id ? { ...item, done: !item.done } : item))
    }));
  };

  const insertNextPdpFase5 = (text: string) => {
    setPmeState(prev => {
      const idx = prev.pdpFase5.findIndex(i => !i.text.trim());
      if (idx === -1) return prev;
      const copy = [...prev.pdpFase5];
      copy[idx] = { ...copy[idx], text };
      return { ...prev, pdpFase5: copy };
    });
  };

  // Metrics
  const pmeStepsList = [
    { key: "fase1" as const, num: 1, tag: "IDENTIFICAÇÃO", title: "Mapeamento do Esquema (EID)", hp: "Autoconhecimento", done: pmeState.fase1.done },
    { key: "fase2" as const, num: 2, tag: "DESFUSÃO", title: "Desfusão Identitária & Modos", hp: "Autoestima", done: pmeState.fase2.done },
    { key: "fase3" as const, num: 3, tag: "ORIGEM HISTÓRICA", title: "Linha da Vida (Filo/Onto/Socio)", hp: "Autoconhecimento", done: pmeState.fase3.done },
    { key: "fase4" as const, num: 4, tag: "IMPACTOS ATUAIS", title: "Psicoeducação sobre Perdas (6D's)", hp: "Autoconhecimento", done: pmeState.fase4.done },
    { key: "fase5" as const, num: 5, tag: "CONTRATO", title: "Aliança & Pacto de Mudança", hp: "Resolutividade", done: pmeState.fase5.done },
    { key: "fase6" as const, num: 6, tag: "REESTRUTURAÇÃO", title: "Desafio Clínico de Distorções", hp: "RRO", done: pmeState.fase6.done },
    { key: "fase7" as const, num: 7, tag: "RESSIGNIFICAÇÃO", title: "Reparentalização em Imaginação", hp: "Autorregulação", done: pmeState.fase7.done },
    { key: "fase8" as const, num: 8, tag: "PONTE PDP", title: "Ruptura de Padrões & Alocação HP", hp: "Autocontrole", done: pmeState.fase8.done }
  ];

  const pmeDoneCount = pmeStepsList.filter(s => s.done).length;
  const pmePercent = Math.round((pmeDoneCount / 8) * 100);

  const pdpDoneFase1 = Object.values(pmeState.pdpFase1).filter(v => v.done).length;
  const pdpDoneFase2 = pmeState.pdpFase2.investigacao_reestruturacao.done ? 1 : 0;
  const pdpDoneFase3 = pmeState.pdpFase3.leitura_selecao_reflexao.done ? 1 : 0;
  const pdpDoneFase4 = pmeState.pdpFase4.filter(v => v.done).length;
  const pdpDoneFase5 = pmeState.pdpFase5.filter(v => v.done).length;
  const pdpTotalDone = pdpDoneFase1 + pdpDoneFase2 + pdpDoneFase3 + pdpDoneFase4 + pdpDoneFase5;
  const pdpPercent = Math.round((pdpTotalDone / 23) * 100);

  const pmeBlocksMeta = [
    { num: 1 as const, title: "Etapas 1–2: EID & Desfusão", done: (pmeState.fase1.done ? 1 : 0) + (pmeState.fase2.done ? 1 : 0) },
    { num: 2 as const, title: "Etapas 3–4: Origem & Perdas", done: (pmeState.fase3.done ? 1 : 0) + (pmeState.fase4.done ? 1 : 0) },
    { num: 3 as const, title: "Etapas 5–6: Contrato & RRO", done: (pmeState.fase5.done ? 1 : 0) + (pmeState.fase6.done ? 1 : 0) },
    { num: 4 as const, title: "Etapas 7–8: Vivência & Ponte", done: (pmeState.fase7.done ? 1 : 0) + (pmeState.fase8.done ? 1 : 0) }
  ];

  return (
    <div className="space-y-6 animate-fadeIn" id="pme-monitoring-root-view">
      {/* HERO BANNER — ARQUITETURA INTEGRADA PME -> PDP */}
      <div className="bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-[#00A3FF]/15 border border-amber-500/30 p-5 rounded-2xl space-y-3" id="pme-info-banner">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Ecossistema Integrado • Terapia do Esquema + Contextual-Funcional + THP
            </span>
            <h3 className="text-base font-black text-white mt-1.5 tracking-wide">
              ACOMPANHAMENTO INTEGRADO PME + PDP (REABILITAÇÃO ESQUEMÁTICA → CONSOLIDAÇÃO DE HPs)
            </h3>
          </div>
          <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-[10px] font-mono">
            <span className="text-amber-400 font-bold">PME ({pmePercent}%)</span>
            <span className="text-gray-500">→</span>
            <span className="text-[#00A3FF] font-bold">PDP ({pdpPercent}%)</span>
            <span className="text-gray-500">=</span>
            <span className="text-emerald-400 font-black">{totalScore}%</span>
          </div>
        </div>
        <p className="text-xs text-gray-300 leading-relaxed">
          O <strong>PME (8 Etapas)</strong> reabilita a raiz histórica e afetiva dos Esquemas Iniciais Desadaptativos (EIDs), enquanto o <strong>PDP (5 Fases / 23 Critérios)</strong> constrói e consolida a Habilidade Psicológica substitutiva no ambiente natural. Use as abas guiadas abaixo com quadros clicáveis, tabelas e infográficos.
        </p>
      </div>

      {/* CABEÇALHO DE DADOS & SELETORES GUIADOS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="pme-stats-grid">
        <div className="bg-[#111217] border border-gray-800 rounded-xl p-4 flex flex-col justify-between" id="pme-stat-patient">
          <div>
            <span className="text-gray-500 block uppercase font-mono font-bold text-[9px] mb-1">Paciente & Início</span>
            <div className="text-gray-100 font-bold text-sm truncate">{patient.name || "Paciente Anônimo"}</div>
          </div>
          <div className="mt-2 text-[11px] font-mono text-gray-400 flex items-center gap-1.5">
            <span>Iniciado em:</span>
            <input
              type="text"
              value={pmeState.dataInicio}
              onChange={(e) => setPmeState(prev => ({ ...prev, dataInicio: e.target.value }))}
              className="bg-black/40 border border-gray-800 rounded px-2 py-0.5 text-gray-200 font-mono text-[11px] w-28 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="bg-[#111217] border border-gray-800 rounded-xl p-4 space-y-2" id="pme-stat-schema">
          <span className="text-amber-400 block uppercase font-mono font-bold text-[9px]">Esquema Alvo (PME) & HP Alocada (PDP)</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={pmeState.esquemaPrincipal}
              onChange={(e) => setPmeState(prev => ({ ...prev, esquemaPrincipal: e.target.value }))}
              className="bg-[#191a20] border border-amber-500/30 text-amber-200 text-[11px] font-bold rounded-lg p-1.5 focus:outline-none cursor-pointer"
            >
              {YOUNG_SCHEMAS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={matchedHpConfig.name}
              onChange={(e) => setPmeState(prev => ({ ...prev, pdpHp: e.target.value }))}
              className="bg-[#191a20] border border-[#00A3FF]/30 text-cyan-200 text-[11px] font-bold rounded-lg p-1.5 focus:outline-none cursor-pointer"
            >
              {HP_OPTIONS.map(h => (
                <option key={h.id} value={h.name}>HP #{h.number}: {h.name}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={pmeState.pdpHp}
            onChange={(e) => setPmeState(prev => ({ ...prev, pdpHp: e.target.value }))}
            className="w-full bg-transparent border-b border-gray-800 text-[11px] text-gray-300 py-0.5 focus:outline-none focus:border-[#00A3FF]"
            placeholder="Personalizar rótulo da HP alocada..."
          />
        </div>

        <div className="bg-[#111217] border border-gray-800 rounded-xl p-4 flex flex-col justify-between" id="pme-stat-progress">
          <div className="flex justify-between items-center">
            <span className="text-xs font-mono text-gray-400 font-bold uppercase tracking-wider">Progresso Global PME+PDP</span>
            <span className="text-lg font-black text-amber-400">{totalScore}%</span>
          </div>
          <div className="mt-2 space-y-1.5 w-full">
            <div className="h-2.5 bg-gray-950 rounded-full overflow-hidden border border-gray-800">
              <div
                className="h-full bg-gradient-to-r from-amber-500 via-emerald-500 to-[#00A3FF] rounded-full transition-all duration-500"
                style={{ width: `${totalScore}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-gray-400">
              <span className="text-amber-300">PME: {pmeDoneCount}/8 ({pmePercent}%)</span>
              <span className="text-[#00A3FF]">PDP: {pdpTotalDone}/23 ({pdpPercent}%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* CONTROLADOR DE MÓDULOS DO ECOSSISTEMA */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-black/40 p-1.5 rounded-2xl border border-gray-800" id="pme-pdp-tabs-controller">
        <button
          type="button"
          onClick={() => setActiveModule("pme")}
          className={`py-2.5 px-3 rounded-xl font-sans text-xs font-black uppercase flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeModule === "pme"
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
              : "text-gray-400 hover:text-white border border-transparent"
          }`}
        >
          <Heart size={14} /> 1. Ecossistema PME (8 Etapas)
        </button>
        <button
          type="button"
          onClick={() => setActiveModule("pdp")}
          className={`py-2.5 px-3 rounded-xl font-sans text-xs font-black uppercase flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeModule === "pdp"
              ? "bg-[#00A3FF]/20 text-[#00A3FF] border border-[#00A3FF]/40 shadow-sm"
              : "text-gray-400 hover:text-white border border-transparent"
          }`}
        >
          <Sparkles size={14} /> 2. Ecossistema PDP ({pdpPercent}%)
        </button>
        <button
          type="button"
          onClick={() => setActiveModule("painel")}
          className={`py-2.5 px-3 rounded-xl font-sans text-xs font-black uppercase flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeModule === "painel"
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm"
              : "text-gray-400 hover:text-white border border-transparent"
          }`}
        >
          <BarChart3 size={14} /> 3. Painel Infográfico Integrado
        </button>
      </div>

      {/* ==================================================================== */}
      {/* MÓDULO 1: ECOSSISTEMA PME (4 BLOCOS / 8 ETAPAS GUIADAS)              */}
      {/* ==================================================================== */}
      {activeModule === "pme" && (
        <div className="space-y-5">
          {/* Stepper dos 4 Blocos do PME */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {pmeBlocksMeta.map(blk => {
              const isActive = pmeBlock === blk.num;
              const pct = Math.round((blk.done / 2) * 100);
              return (
                <button
                  key={blk.num}
                  type="button"
                  onClick={() => setPmeBlock(blk.num)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    isActive ? "bg-amber-500/15 border-amber-400 shadow-md" : "bg-[#111217] border-gray-800 hover:border-gray-700"
                  }`}
                >
                  <div className="flex justify-between items-center text-[10px] font-mono">
                    <span className={isActive ? "text-amber-300 font-black" : "text-gray-400 font-bold"}>BLOCO {blk.num}</span>
                    <span className={pct === 100 ? "text-emerald-400 font-bold" : "text-gray-400"}>{blk.done}/2</span>
                  </div>
                  <div className="text-xs font-bold text-gray-100 mt-1">{blk.title}</div>
                  <div className="h-1 bg-gray-900 rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* BLOCO 1: ETAPAS 1 E 2 */}
          {pmeBlock === 1 && (
            <div className="space-y-5">
              {/* Quadro Único dos 18 Esquemas agrupados nos 5 Domínios */}
              <div className="bg-[#111217] border border-amber-500/30 rounded-2xl p-4 space-y-3">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Shield size={13} /> Quadro Único — 18 Esquemas nos 5 Domínios de Young (Clique para definir Esquema Principal e inserir na Etapa 1)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {SCHEMAS_DATA.map(dom => (
                    <div key={dom.domain} className="p-2.5 rounded-xl bg-black/35 border border-gray-800 space-y-1.5">
                      <div className="text-[9px] font-black uppercase text-amber-300">{dom.domain}</div>
                      <div className="flex flex-wrap gap-1">
                        {dom.schemas.map(sc => {
                          const isSelected = pmeState.esquemaPrincipal === sc.name;
                          return (
                            <button
                              key={sc.name}
                              type="button"
                              title={`${sc.definition} — Pergunta: "${sc.question}"`}
                              onClick={() => {
                                setPmeState(prev => ({ ...prev, esquemaPrincipal: sc.name }));
                                appendFaseField("fase1", `${sc.name}: ${sc.definition}`);
                              }}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer transition-all ${
                                isSelected
                                  ? "bg-amber-500 text-black border-amber-400"
                                  : "bg-white/5 text-gray-300 border-gray-700 hover:border-amber-400/50"
                              }`}
                            >
                              {sc.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* ETAPA 1 */}
                <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                    <div>
                      <span className="text-[10px] font-mono font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">1. IDENTIFICAÇÃO</span>
                      <h4 className="text-xs font-bold text-white uppercase mt-1">Mapeamento do Esquema (EID)</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFaseDone("fase1")}
                      className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0"
                      style={{ color: pmeState.fase1.done ? "#10B981" : "#6b7280" }}
                    >
                      {pmeState.fase1.done ? <><CheckSquare size={14} /> Concluso</> : <><Square size={14} /> Pendente</>}
                    </button>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <p className="text-[11px] text-gray-400 italic">HP Alvo: <strong className="text-amber-400">Autoconhecimento</strong></p>
                    <ClinicalSuggestionsButton category="esquemas" onSelectSuggestion={(val) => appendFaseField("fase1", val)} />
                  </div>
                  <textarea
                    rows={4}
                    value={pmeState.fase1.text}
                    onChange={(e) => updateFaseField("fase1", e.target.value)}
                    className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 focus:outline-none focus:border-amber-500"
                    placeholder="Gatilhos circunstanciais, intensidade e manifestações do esquema..."
                  />
                </div>

                {/* ETAPA 2 */}
                <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                    <div>
                      <span className="text-[10px] font-mono font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">2. DESFUSÃO</span>
                      <h4 className="text-xs font-bold text-white uppercase mt-1">Desfusão Identitária & Modos (Metáfora do Ônibus)</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFaseDone("fase2")}
                      className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0"
                      style={{ color: pmeState.fase2.done ? "#10B981" : "#6b7280" }}
                    >
                      {pmeState.fase2.done ? <><CheckSquare size={14} /> Concluso</> : <><Square size={14} /> Pendente</>}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                    {["Criança Vulnerável", "Criança Irritada/Impulsiva", "Pai Punitivo/Exigente", "Protetor Desligado", "Hipercompensador", "Adulto Saudável (Motorista)"].map(mode => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => appendFaseField("fase2", `Modo identificado: ${mode}`)}
                        className="px-2 py-1 rounded bg-white/5 hover:bg-amber-500/15 border border-gray-800 text-gray-300 text-left cursor-pointer flex items-center gap-1"
                      >
                        <PlusCircle size={10} className="text-amber-400 shrink-0" /> {mode}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={4}
                    value={pmeState.fase2.text}
                    onChange={(e) => updateFaseField("fase2", e.target.value)}
                    className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 focus:outline-none focus:border-amber-500"
                    placeholder="Diferenciação entre o Eu Adulto Saudável e os modos esquemáticos..."
                  />
                </div>
              </div>
            </div>
          )}

          {/* BLOCO 2: ETAPAS 3 E 4 */}
          {pmeBlock === 2 && (
            <div className="space-y-5">
              {/* Infográfico 3 Níveis de Determinação + Necessidades Frustradas */}
              <div className="bg-[#111217] border border-purple-500/30 rounded-2xl p-4 space-y-3">
                <div className="text-[10px] font-black uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                  <Layers size={13} /> 3 Níveis de Determinação (Manual Contextual-Funcional) & Necessidades Frustradas (Clique para inserir)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-xl bg-black/35 border border-gray-800">
                    <strong className="text-sky-300 block text-[10px] uppercase">Filogênese</strong>
                    <span className="text-[11px] text-gray-400">Susceptibilidades temperamentais e reatividade emocional inata.</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-black/35 border border-gray-800">
                    <strong className="text-amber-300 block text-[10px] uppercase">Ontogênese</strong>
                    <span className="text-[11px] text-gray-400">Pareamento respondente, modelagem operante e experiências na infância.</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-black/35 border border-gray-800">
                    <strong className="text-purple-300 block text-[10px] uppercase">Sociogênese</strong>
                    <span className="text-[11px] text-gray-400">Regras culturais, modelos parentais e agências de controle social.</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {MANUAL_EMOTIONAL_NEEDS.slice(0, 16).map(n => (
                    <button
                      key={n.name}
                      type="button"
                      title={n.definition}
                      onClick={() => appendFaseField("fase3", `Necessidade frustrada — ${n.name}: ${n.definition}`)}
                      className="px-2 py-0.5 rounded bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-purple-200 text-[10px] font-bold cursor-pointer"
                    >
                      + {n.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* ETAPA 3 */}
                <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                    <div>
                      <span className="text-[10px] font-mono font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">3. ORIGEM HISTÓRICA</span>
                      <h4 className="text-xs font-bold text-white uppercase mt-1">Construção da Linha da Vida</h4>
                    </div>
                    <button type="button" onClick={() => toggleFaseDone("fase3")} className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0" style={{ color: pmeState.fase3.done ? "#10B981" : "#6b7280" }}>
                      {pmeState.fase3.done ? <><CheckSquare size={14} /> Concluso</> : <><Square size={14} /> Pendente</>}
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={pmeState.fase3.text}
                    onChange={(e) => updateFaseField("fase3", e.target.value)}
                    className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 focus:outline-none focus:border-amber-500"
                    placeholder="Memórias formativas, figuras parentais e necessidades emocionais não atendidas..."
                  />
                </div>

                {/* ETAPA 4 */}
                <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                    <div>
                      <span className="text-[10px] font-mono font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">4. IMPACTOS ATUAIS</span>
                      <h4 className="text-xs font-bold text-white uppercase mt-1">Psicoeducação sobre Perdas nas 6D's</h4>
                    </div>
                    <button type="button" onClick={() => toggleFaseDone("fase4")} className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0" style={{ color: pmeState.fase4.done ? "#10B981" : "#6b7280" }}>
                      {pmeState.fase4.done ? <><CheckSquare size={14} /> Concluso</> : <><Square size={14} /> Pendente</>}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["Dimensão Pessoal (DP)", "Dimensão Interpessoal (DI)", "Dimensão Ocupacional (DO)", "Dimensão Material (DM)", "Dimensão Recreativa (DR)", "Dimensão Existencial (DE)"].map(dim => (
                      <button
                        key={dim}
                        type="button"
                        onClick={() => appendFaseField("fase4", `Perda em ${dim}: `)}
                        className="px-2 py-0.5 rounded bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-200 text-[10px] font-bold cursor-pointer"
                      >
                        + {dim}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={4}
                    value={pmeState.fase4.text}
                    onChange={(e) => updateFaseField("fase4", e.target.value)}
                    className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 focus:outline-none focus:border-amber-500"
                    placeholder="Balanço de perdas e armadilhas de reforço nas 6 dimensões da vida..."
                  />
                </div>
              </div>
            </div>
          )}

          {/* BLOCO 3: ETAPAS 5 E 6 */}
          {pmeBlock === 3 && (
            <div className="space-y-5">
              {/* Tabela 3 Estratégias Saudáveis vs 4 Prejudiciais */}
              <div className="bg-[#111217] border border-emerald-500/30 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
                  <strong className="text-emerald-300 uppercase text-[10px] block mb-1">3 Estratégias Saudáveis (Alvo do Contrato)</strong>
                  <p className="text-gray-300 text-[11px]">1) Resolução direta • 2) Contemplação / Aceitação • 3) Interpretação inteligente (RRO)</p>
                </div>
                <div className="p-3 rounded-xl bg-rose-500/5 border border-rose-500/20">
                  <strong className="text-rose-300 uppercase text-[10px] block mb-1">4 Estratégias Prejudiciais (Armadilhas a Abandonar)</strong>
                  <p className="text-gray-300 text-[11px]">1) Evitação • 2) Supressão • 3) Dependência • 4) Agressividade</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* ETAPA 5 */}
                <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                    <div>
                      <span className="text-[10px] font-mono font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">5. CONTRATO</span>
                      <h4 className="text-xs font-bold text-white uppercase mt-1">Compromisso e Aliança de Mudança</h4>
                    </div>
                    <button type="button" onClick={() => toggleFaseDone("fase5")} className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0" style={{ color: pmeState.fase5.done ? "#10B981" : "#6b7280" }}>
                      {pmeState.fase5.done ? <><CheckSquare size={14} /> Concluso</> : <><Square size={14} /> Pendente</>}
                    </button>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] text-gray-400 italic">HP Alvo: <strong className="text-amber-400">Resolutividade</strong></span>
                    <ClinicalSuggestionsButton category="enfrentamento" onSelectSuggestion={(val) => appendFaseField("fase5", val)} />
                  </div>
                  <textarea
                    rows={5}
                    value={pmeState.fase5.text}
                    onChange={(e) => updateFaseField("fase5", e.target.value)}
                    className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 focus:outline-none focus:border-amber-500"
                    placeholder="Termos do pacto de exposição sob desconforto controlado e autorresponsabilidade..."
                  />
                </div>

                {/* ETAPA 6 */}
                <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                    <div>
                      <span className="text-[10px] font-mono font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">6. REESTRUTURAÇÃO</span>
                      <h4 className="text-xs font-bold text-white uppercase mt-1">Desafio Clínico de Distorções (RRO)</h4>
                    </div>
                    <button type="button" onClick={() => toggleFaseDone("fase6")} className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0" style={{ color: pmeState.fase6.done ? "#10B981" : "#6b7280" }}>
                      {pmeState.fase6.done ? <><CheckSquare size={14} /> Concluso</> : <><Square size={14} /> Pendente</>}
                    </button>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] text-gray-400 italic">HP Alvo: <strong className="text-amber-400">Raciocínio Realisticamente Otimista</strong></span>
                    <ClinicalSuggestionsButton category="distorcoes" onSelectSuggestion={(val) => appendFaseField("fase6", val)} />
                  </div>
                  {manualHp && (
                    <div className="flex flex-wrap gap-1">
                      {manualHp.cognitiveRestructuringTable.map((r, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => appendFaseField("fase6", `"${r.limitingThought}" -> "${r.healthyReframing}"`)}
                          className="px-2 py-0.5 rounded bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-200 text-[10px] font-bold cursor-pointer"
                        >
                          + RRO: {r.distortionTag || `Par ${i + 1}`}
                        </button>
                      ))}
                    </div>
                  )}
                  <textarea
                    rows={4}
                    value={pmeState.fase6.text}
                    onChange={(e) => updateFaseField("fase6", e.target.value)}
                    className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 focus:outline-none focus:border-amber-500"
                    placeholder="Contra-argumentos probabilísticos, exame de evidências e novas regras..."
                  />
                </div>
              </div>
            </div>
          )}

          {/* BLOCO 4: ETAPAS 7 E 8 */}
          {pmeBlock === 4 && (
            <div className="space-y-5">
              {/* Roteiro Guiado de Reparentalização (4 passos) */}
              <div className="bg-[#111217] border border-amber-500/30 rounded-2xl p-4 space-y-2.5">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Info size={13} /> Roteiro Guiado — Reparentalização em Imaginação (Etapa 7)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-[11px]">
                  {[
                    "1. Evocar cena-raiz com segurança",
                    "2. Entrada do Adulto Saudável na cena",
                    "3. Interromper o abusador / crítico e proteger a criança",
                    "4. Prover necessidade frustrada e validar afeto"
                  ].map((step, i) => (
                    <div key={i} className="p-2.5 rounded-xl bg-black/35 border border-gray-800 text-gray-300 font-medium">{step}</div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* ETAPA 7 */}
                <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                    <div>
                      <span className="text-[10px] font-mono font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">7. RESSIGNIFICAÇÃO</span>
                      <h4 className="text-xs font-bold text-white uppercase mt-1">Reparentalização em Imaginação</h4>
                    </div>
                    <button type="button" onClick={() => toggleFaseDone("fase7")} className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0" style={{ color: pmeState.fase7.done ? "#10B981" : "#6b7280" }}>
                      {pmeState.fase7.done ? <><CheckSquare size={14} /> Concluso</> : <><Square size={14} /> Pendente</>}
                    </button>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] text-gray-400 italic">HP Alvo: <strong className="text-amber-400">Autorregulação Emocional</strong></span>
                    <ClinicalSuggestionsButton category="sentimentos" onSelectSuggestion={(val) => appendFaseField("fase7", val)} />
                  </div>
                  <textarea
                    rows={5}
                    value={pmeState.fase7.text}
                    onChange={(e) => updateFaseField("fase7", e.target.value)}
                    className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 focus:outline-none focus:border-amber-500"
                    placeholder="Relate os desbloqueios afetivos, proteção à criança vulnerável e ressignificação..."
                  />
                </div>

                {/* ETAPA 8 */}
                <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                    <div>
                      <span className="text-[10px] font-mono font-black text-[#00A3FF] bg-[#00A3FF]/10 px-2 py-0.5 rounded">8. PONTE PDP</span>
                      <h4 className="text-xs font-bold text-white uppercase mt-1">Ruptura de Padrões & Alocação de HP</h4>
                    </div>
                    <button type="button" onClick={() => toggleFaseDone("fase8")} className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0" style={{ color: pmeState.fase8.done ? "#10B981" : "#6b7280" }}>
                      {pmeState.fase8.done ? <><CheckSquare size={14} /> Concluso</> : <><Square size={14} /> Pendente</>}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {HP_OPTIONS.map(h => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          setPmeState(prev => ({ ...prev, pdpHp: h.name }));
                          appendFaseField("fase8", `Alocar no PDP: ${h.shortTitle} (${h.objective})`);
                        }}
                        className="px-2 py-0.5 rounded bg-[#00A3FF]/10 hover:bg-[#00A3FF]/20 border border-[#00A3FF]/30 text-cyan-200 text-[10px] font-bold cursor-pointer"
                      >
                        + {h.name}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={4}
                    value={pmeState.fase8.text}
                    onChange={(e) => updateFaseField("fase8", e.target.value)}
                    className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 focus:outline-none focus:border-[#00A3FF]"
                    placeholder="Diretrizes de transição do PME para o treinamento comportamental no PDP..."
                  />
                </div>
              </div>
            </div>
          )}

          {/* Navegação inferior PME */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-800">
            <button
              type="button"
              disabled={pmeBlock === 1}
              onClick={() => setPmeBlock(b => Math.max(1, b - 1) as 1 | 2 | 3 | 4)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black/40 border border-gray-800 text-xs font-bold text-gray-300 disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft size={14} /> Bloco Anterior
            </button>
            {pmeBlock < 4 ? (
              <button
                type="button"
                onClick={() => setPmeBlock(b => Math.min(4, b + 1) as 1 | 2 | 3 | 4)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black cursor-pointer"
              >
                Próximo Bloco PME <ChevronRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveModule("pdp")}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00A3FF] hover:bg-[#00A3FF]/90 text-black text-xs font-black cursor-pointer"
              >
                Avançar para o Ecossistema PDP <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MÓDULO 2: ECOSSISTEMA PDP INTEGRADO (5 FASES GUIADAS)                */}
      {/* ==================================================================== */}
      {activeModule === "pdp" && (
        <div className="space-y-5">
          {/* Stepper PDP */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { n: 1 as const, t: "1. Motivação", b: `${pdpDoneFase1}/5` },
              { n: 2 as const, t: "2. Distorções", b: `${pdpDoneFase2}/1` },
              { n: 3 as const, t: "3. Mentalidade", b: `${pdpDoneFase3}/1` },
              { n: 4 as const, t: "4. Imersão", b: `${pdpDoneFase4}/6` },
              { n: 5 as const, t: "5. Exercícios", b: `${pdpDoneFase5}/10` }
            ].map(st => (
              <button
                key={st.n}
                type="button"
                onClick={() => setPdpStep(st.n)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  pdpStep === st.n ? "bg-[#00A3FF]/15 border-[#00A3FF]" : "bg-[#111217] border-gray-800 hover:border-gray-700"
                }`}
              >
                <div className="text-[11px] font-bold text-white">{st.t}</div>
                <div className="text-[10px] font-mono text-[#00A3FF] mt-0.5">{st.b} concluídos</div>
              </button>
            ))}
          </div>

          {pdpStep === 1 && (
            <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 pb-2.5">
                <h4 className="text-xs font-black uppercase text-white">Fase 1 PDP — Motivação ({pmeState.pdpHp || matchedHpConfig.name})</h4>
                {manualHp && (
                  <div className="flex flex-wrap gap-1">
                    {manualHp.behavioralValues.map(v => (
                      <button
                        key={v.name}
                        type="button"
                        onClick={() => appendPdpFase1Field("valores_relacionados", `${v.name}: ${v.description}`)}
                        className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 text-[10px] font-bold cursor-pointer"
                      >
                        + Valor: {v.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {([
                  { key: "nocoes_iniciais", label: "1. Noções Iniciais da HP" },
                  { key: "valores_relacionados", label: "2. Valores Existenciais" },
                  { key: "beneficios_hp", label: "3. Benefícios Adaptativos" },
                  { key: "impactos_deficit", label: "4. Impactos do Déficit" },
                  { key: "ganhos_atual_padrao", label: "5. Ganhos Secundários / Armadilhas" }
                ] as const).map(it => (
                  <div key={it.key} className={`p-3 rounded-xl bg-black/35 border border-gray-800 space-y-1.5 ${it.key === "ganhos_atual_padrao" ? "md:col-span-2" : ""}`}>
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-mono font-bold uppercase text-gray-300">{it.label}</label>
                      <button type="button" onClick={() => togglePdpFase1Done(it.key)} className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0" style={{ color: pmeState.pdpFase1[it.key].done ? "#10B981" : "#6b7280" }}>
                        {pmeState.pdpFase1[it.key].done ? <><CheckSquare size={13} /> Concluída</> : <><Square size={13} /> Pendente</>}
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={pmeState.pdpFase1[it.key].text}
                      onChange={(e) => updatePdpFase1Field(it.key, e.target.value)}
                      className="w-full bg-black/40 border border-gray-800 rounded-lg p-2 text-xs text-gray-200 resize-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {pdpStep === 2 && (
            <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                <h4 className="text-xs font-black uppercase text-white">Fase 2 PDP — Investigação & Reestruturação Cognitiva (RRO)</h4>
                <button type="button" onClick={togglePdpFase2Done} className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0" style={{ color: pmeState.pdpFase2.investigacao_reestruturacao.done ? "#10B981" : "#6b7280" }}>
                  {pmeState.pdpFase2.investigacao_reestruturacao.done ? <><CheckSquare size={14} /> Concluída</> : <><Square size={14} /> Pendente</>}
                </button>
              </div>
              {manualHp && (
                <div className="flex flex-wrap gap-1.5">
                  {manualHp.cognitiveRestructuringTable.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => updatePdpFase2Field(`${pmeState.pdpFase2.investigacao_reestruturacao.text ? pmeState.pdpFase2.investigacao_reestruturacao.text + "\n" : ""}• "${r.limitingThought}" -> "${r.healthyReframing}"`)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-200 text-[10px] font-bold cursor-pointer"
                    >
                      + Inserir RRO ({r.distortionTag || `Item ${i + 1}`})
                    </button>
                  ))}
                </div>
              )}
              <textarea
                rows={5}
                value={pmeState.pdpFase2.investigacao_reestruturacao.text}
                onChange={(e) => updatePdpFase2Field(e.target.value)}
                className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 resize-none"
                placeholder="Reestruturação das crenças que bloqueiam a consolidação desta HP..."
              />
            </div>
          )}

          {pdpStep === 3 && (
            <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                <h4 className="text-xs font-black uppercase text-white">Fase 3 PDP — Mentalidade Saudável & Frases Âncora</h4>
                <button type="button" onClick={togglePdpFase3Done} className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer bg-transparent border-0" style={{ color: pmeState.pdpFase3.leitura_selecao_reflexao.done ? "#10B981" : "#6b7280" }}>
                  {pmeState.pdpFase3.leitura_selecao_reflexao.done ? <><CheckSquare size={14} /> Concluída</> : <><Square size={14} /> Pendente</>}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {[...(manualHp?.healthyMindsetQuotes || []), ...matchedHpConfig.powerPhrases].map((ph, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => updatePdpFase3Field(`${pmeState.pdpFase3.leitura_selecao_reflexao.text ? pmeState.pdpFase3.leitura_selecao_reflexao.text + "\n" : ""}• "${ph}"`)}
                    className="text-left p-2.5 rounded-xl bg-black/35 hover:bg-purple-500/15 border border-gray-800 text-[11px] text-gray-200 italic cursor-pointer"
                  >
                    + "{ph}"
                  </button>
                ))}
              </div>
              <textarea
                rows={4}
                value={pmeState.pdpFase3.leitura_selecao_reflexao.text}
                onChange={(e) => updatePdpFase3Field(e.target.value)}
                className="w-full bg-black/40 border border-gray-800 rounded-xl p-3 text-xs text-gray-200 resize-none"
                placeholder="Frases âncora e reflexões de suporte escolhidas pelo paciente..."
              />
            </div>
          )}

          {pdpStep === 4 && (
            <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                <h4 className="text-xs font-black uppercase text-white flex items-center gap-1.5">
                  <BookOpen size={14} className="text-emerald-400" /> Fase 4 PDP — Fontes de Imersão & Fichas Oficiais ({pdpDoneFase4}/6)
                </h4>
              </div>
              {manualHp && (
                <div className="flex flex-wrap gap-1.5">
                  {manualHp.manualFichas.map(f => (
                    <button
                      key={f.code}
                      type="button"
                      onClick={() => insertNextPdpFase4(`Ficha ${f.code} — ${f.title}`)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-[10px] font-bold cursor-pointer"
                    >
                      + {f.code}: {f.title}
                    </button>
                  ))}
                </div>
              )}
              <div className="space-y-2">
                {pmeState.pdpFase4.map((item, idx) => (
                  <div key={item.id} className="flex gap-2.5 items-center p-2.5 rounded-xl border border-gray-800 bg-black/35">
                    <span className="text-[11px] font-mono font-bold text-[#00A3FF] w-6 text-center">{idx + 1}ª</span>
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) => updatePdpFase4Item(item.id, e.target.value)}
                      className="flex-1 bg-transparent border-0 text-xs text-gray-100 focus:outline-none"
                      placeholder="Livro, aula, ficha F1–F40, podcast..."
                    />
                    <button type="button" onClick={() => togglePdpFase4Item(item.id)} className="bg-transparent border-0 cursor-pointer" style={{ color: item.done ? "#10B981" : "#4b5563" }}>
                      {item.done ? <CheckCircle2 size={17} /> : <div className="w-4 h-4 rounded-full border-2 border-gray-600" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pdpStep === 5 && (
            <div className="bg-[#111217] border border-gray-800 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                <h4 className="text-xs font-black uppercase text-white flex items-center gap-1.5">
                  <Award size={14} className="text-amber-400" /> Fase 5 PDP — Reversão & Prescrição de Exercícios ({pdpDoneFase5}/10)
                </h4>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {matchedHpConfig.exposureHierarchy.map(ex => (
                  <button
                    key={ex.level}
                    type="button"
                    onClick={() => insertNextPdpFase5(`[Exposição N${ex.level} • SUDS ${ex.suds}] ${ex.title}`)}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-200 text-[10px] font-bold cursor-pointer"
                  >
                    + N{ex.level}: {ex.title}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {pmeState.pdpFase5.map((item, idx) => (
                  <div key={item.id} className="flex gap-2 items-center p-2.5 rounded-xl border border-gray-800 bg-black/35">
                    <span className="text-[11px] font-mono font-bold text-amber-400 w-6 text-center">{idx + 1}º</span>
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) => updatePdpFase5Item(item.id, e.target.value)}
                      className="flex-1 bg-transparent border-0 text-xs text-gray-100 focus:outline-none"
                      placeholder="Exercício prático, role-play ou exposição..."
                    />
                    <button type="button" onClick={() => togglePdpFase5Item(item.id)} className="bg-transparent border-0 cursor-pointer" style={{ color: item.done ? "#F59E0B" : "#4b5563" }}>
                      {item.done ? <CheckCircle2 size={17} /> : <div className="w-4 h-4 rounded-full border-2 border-gray-600" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Navegação inferior PDP */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-800">
            <button
              type="button"
              disabled={pdpStep === 1}
              onClick={() => setPdpStep(s => Math.max(1, s - 1) as 1 | 2 | 3 | 4 | 5)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black/40 border border-gray-800 text-xs font-bold text-gray-300 disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft size={14} /> Fase Anterior
            </button>
            {pdpStep < 5 ? (
              <button
                type="button"
                onClick={() => setPdpStep(s => Math.min(5, s + 1) as 1 | 2 | 3 | 4 | 5)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00A3FF] text-black text-xs font-black cursor-pointer"
              >
                Próxima Fase PDP <ChevronRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveModule("painel")}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black cursor-pointer"
              >
                Ver Painel Infográfico Integrado <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MÓDULO 3: PAINEL INFOGRÁFICO INTEGRADO PME + PDP                     */}
      {/* ==================================================================== */}
      {activeModule === "painel" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Tabela de Status PME (8 etapas) */}
            <div className="bg-[#111217] border border-amber-500/30 rounded-2xl p-5 space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-black uppercase text-amber-400">Matriz PME — 8 Etapas ({pmePercent}%)</h4>
                <span className="text-xs font-mono text-amber-300">{pmeDoneCount}/8</span>
              </div>
              <div className="space-y-1.5">
                {pmeStepsList.map(st => (
                  <div key={st.key} className="flex items-center justify-between p-2 rounded-lg bg-black/35 border border-gray-800 text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${st.done ? "bg-emerald-400" : "bg-gray-600"}`} />
                      <span className="text-gray-200 font-semibold">{st.num}. {st.title}</span>
                    </div>
                    <span className={`text-[10px] font-mono font-bold ${st.done ? "text-emerald-400" : "text-gray-500"}`}>
                      {st.done ? "CONCLUÍDO" : "PENDENTE"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Infográfico PDP (5 fases) */}
            <div className="bg-[#111217] border border-[#00A3FF]/30 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-black uppercase text-[#00A3FF]">Infográfico PDP — {pmeState.pdpHp || matchedHpConfig.name} ({pdpPercent}%)</h4>
                <span className="text-xs font-mono text-cyan-300">{pdpTotalDone}/23</span>
              </div>
              <div className="space-y-3">
                {[
                  { label: "Fase 1 — Motivação & Valores", val: pdpDoneFase1, max: 5 },
                  { label: "Fase 2 — Reestruturação Cognitiva", val: pdpDoneFase2, max: 1 },
                  { label: "Fase 3 — Mentalidade Saudável", val: pdpDoneFase3, max: 1 },
                  { label: "Fase 4 — Imersão & Fichas", val: pdpDoneFase4, max: 6 },
                  { label: "Fase 5 — Reversão & Exercícios", val: pdpDoneFase5, max: 10 }
                ].map(row => {
                  const pct = Math.round((row.val / row.max) * 100);
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-200 font-semibold">{row.label}</span>
                        <span className="font-mono text-[#00A3FF]">{row.val}/{row.max} ({pct}%)</span>
                      </div>
                      <div className="h-2 bg-gray-950 rounded-full overflow-hidden border border-gray-800">
                        <div className="h-full bg-gradient-to-r from-[#00A3FF] to-emerald-400" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
