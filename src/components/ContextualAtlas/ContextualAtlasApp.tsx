import React, { useState, useMemo } from 'react';
import {
  Brain,
  Compass,
  Search,
  Copy,
  TrendingUp,
  Layers,
  AlertTriangle,
  Sparkles,
  X,
  CheckCircle2,
  GitBranch
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { toast } from 'react-hot-toast';
import { CONTEXTUAL_FUNCTIONAL_TAXONOMY } from '../../data/contextualFunctionalManual';

interface ContextualAtlasAppProps {
  onClose?: () => void;
  onOpenTool?: (toolId: string) => void;
}

const PERSONALITY_SPECTRUM = [
  { name: 'Esquizóide', pole: 'Evitativo', pos: 8, cfName: 'Evitação da Reciprocidade Social', hps: ['RRO', 'Sociabilidade', 'Autorregulação', 'Sensibilidade Social'], color: 'text-sky-300 border-sky-500/35 bg-sky-500/10' },
  { name: 'Evitativa', pole: 'Evitativo', pos: 16, cfName: 'Evitação da Punição Social', hps: ['Autoestima', 'Autorregulação', 'RRO', 'Imunidade Social', 'Sociabilidade', 'Resolutividade'], color: 'text-sky-300 border-sky-500/35 bg-sky-500/10' },
  { name: 'Esquizotípica', pole: 'Evitativo', pos: 24, cfName: 'Evitação da Normatização Social Coercitiva', hps: ['Sociabilidade', 'Sensibilidade Social', 'Autoestima', 'Imunidade Social', 'Resolutividade'], color: 'text-cyan-300 border-cyan-500/35 bg-cyan-500/10' },
  { name: 'Paranoide', pole: 'Introvertido', pos: 34, cfName: 'Evitação de Exploração Social', hps: ['RRO', 'Sociabilidade', 'Resolutividade', 'Autorregulação', 'Sensibilidade Social'], color: 'text-indigo-300 border-indigo-500/35 bg-indigo-500/10' },
  { name: 'Passivo-Agressiva', pole: 'Introvertido', pos: 42, cfName: 'Evitação de Subjugação', hps: ['RRO', 'Resolutividade', 'Autorregulação', 'Sensibilidade Social'], color: 'text-indigo-300 border-indigo-500/35 bg-indigo-500/10' },
  { name: 'Obsessiva (TPOC)', pole: 'Centro / Regras', pos: 50, cfName: 'Seguimento Indiscriminado de Regras para Evitação de Punição e Obtenção de Reforço Social', hps: ['RRO', 'Autorregulação', 'Hedonismo Responsável', 'Autoestima'], color: 'text-purple-300 border-purple-500/35 bg-purple-500/10' },
  { name: 'Dependente', pole: 'Extrovertido', pos: 60, cfName: 'Mediação de Reforçamento', hps: ['Autocontrole', 'Resolutividade', 'Autorregulação', 'Autoestima', 'Sociabilidade'], color: 'text-amber-300 border-amber-500/35 bg-amber-500/10' },
  { name: 'Histriônica', pole: 'Mobilizador', pos: 72, cfName: 'Obtenção de Atenção e Cuidado', hps: ['Resolutividade', 'Autorregulação', 'Sensibilidade Social'], color: 'text-amber-300 border-amber-500/35 bg-amber-500/10' },
  { name: 'Narcisista', pole: 'Mobilizador', pos: 80, cfName: 'Obtenção de Reconhecimento (Primário Superestimado / Secundário Compensatório)', hps: ['Sociabilidade', 'Autorregulação', 'Sensibilidade Social'], color: 'text-orange-300 border-orange-500/35 bg-orange-500/10' },
  { name: 'Antissocial', pole: 'Mobilizador', pos: 89, cfName: 'Obtenção Exploratória do Reforçamento Social', hps: ['RRO', 'Autocontrole', 'Sociabilidade', 'Autorregulação', 'Sensibilidade Social'], color: 'text-rose-300 border-rose-500/35 bg-rose-500/10' },
  { name: 'Borderline', pole: 'Hipermobilizador', pos: 96, cfName: 'Hipermobilização de Reforçamento Social sob Múltiplas Operações Estabelecedoras', hps: ['RRO', 'Autocontrole', 'Autorregulação', 'Sociabilidade', 'Sensibilidade Social', 'Autoestima'], color: 'text-rose-300 border-rose-500/45 bg-rose-500/15' }
];

const TRAP_PRESETS = [
  {
    name: 'Esquiva Ansiosa / Fobia Social',
    trapBehavior: 'Cancelar compromissos, ficar em silêncio ou evitar exposição social',
    shortTerm: 'Alívio imediato da ansiedade (Reforçamento Negativo R-)',
    longTerm: 'Isolamento crescente, perda de oportunidades e aumento do medo (Punição Tardia)',
    hpAlternative: 'Exposição graduada + Autorregulação + Imunidade Social'
  },
  {
    name: 'Procrastinação / Telas / Compulsão',
    trapBehavior: 'Adiar tarefa difícil e buscar dopamina rápida em redes/comida/compras',
    shortTerm: 'Prazer/distração imediata (R+) e fuga do esforço (R-)',
    longTerm: 'Acúmulo de pendências, culpa, perda financeira/saúde e queda de autoestima',
    hpAlternative: 'Plano 6 Fatores (F31) + Micro-passos de 5 min + Urge Surfing'
  },
  {
    name: 'Subjugação / Agradar a Todos ("Boazinho")',
    trapBehavior: 'Dizer "sim" contra a própria vontade para evitar desagrado alheio',
    shortTerm: 'Evita conflito imediato e obtém aprovação momentânea',
    longTerm: 'Sobrecarga, ressentimento crônico, perda de identidade e vulnerabilidade a abusos',
    hpAlternative: 'Declaração de Direitos (F24) + Fórmula Assertiva + Imunidade Social'
  }
];

const TRAP_CURVE_DATA = [
  { tempo: 'Imediato (0-15m)', armadilha: 85, habilidade: 30 },
  { tempo: 'Horas', armadilha: 55, habilidade: 48 },
  { tempo: 'Dias', armadilha: 35, habilidade: 65 },
  { tempo: 'Semanas', armadilha: 22, habilidade: 78 },
  { tempo: 'Meses', armadilha: 12, habilidade: 92 }
];

const HP_NAME_TO_TOOL_ID: Record<string, string> = {
  Autoconhecimento: 'hp-autoconhecimento',
  'Autorregulação Emocional': 'hp-autorregulacao',
  Autorregulação: 'hp-autorregulacao',
  'Raciocínio Realisticamente Otimista': 'hp-raciocinio-otimista',
  RRO: 'hp-raciocinio-otimista',
  Autoestima: 'hp-autoestima',
  'Resolutividade e Enfrentamento': 'hp-resolutividade',
  Resolutividade: 'hp-resolutividade',
  Autocontrole: 'hp-autocontrole',
  Sociabilidade: 'hp-sociabilidade',
  'Imunidade Social': 'hp-imunidade-social',
  'Sensibilidade Social': 'hp-sensibilidade-social',
  'Hedonismo Responsável': 'hp-hedonismo'
};

export default function ContextualAtlasApp({ onClose, onOpenTool }: ContextualAtlasAppProps) {
  const [activeTab, setActiveTab] = useState<'atlas' | 'spectrum' | 'traps'>('atlas');
  const [query, setQuery] = useState('');
  const [selectedTrapIdx, setSelectedTrapIdx] = useState(0);
  const [customTrap, setCustomTrap] = useState(TRAP_PRESETS[0]);

  const filteredDisorders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CONTEXTUAL_FUNCTIONAL_TAXONOMY;
    return CONTEXTUAL_FUNCTIONAL_TAXONOMY.filter(
      d =>
        d.topographicName.toLowerCase().includes(q) ||
        d.contextualFunctionalName.toLowerCase().includes(q) ||
        d.maintainingFunction.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="flex flex-col h-full bg-[#0d1117] text-text-main rounded-xl overflow-hidden border border-white/10">
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-cyan-600/20 via-indigo-600/15 to-amber-500/10 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
            <GitBranch size={20} />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
              Livro 1 • Manual Diagnóstico Contextual-Funcional (Poubel & Rodrigues)
            </span>
            <h2 className="text-base font-black text-white tracking-wide">
              Atlas Contextual-Funcional, Espectro de Personalidade & Armadilhas de Reforço
            </h2>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1.5 rounded-lg text-text-dim hover:text-white hover:bg-white/10 cursor-pointer">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-black/30 border-b border-white/10 overflow-x-auto shrink-0">
        {[
          { id: 'atlas' as const, label: '1. Atlas Topografia → Função → HPs', icon: Brain },
          { id: 'spectrum' as const, label: '2. Espectro de Personalidade (11 Perfis)', icon: Compass },
          { id: 'traps' as const, label: '3. Visualizador de Armadilhas de Reforço', icon: TrendingUp }
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-all ${
              activeTab === t.id
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50'
                : 'bg-white/[0.02] text-text-dim border border-white/10 hover:text-white'
            }`}
          >
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {activeTab === 'atlas' && (
          <div className="max-w-5xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[240px]">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-dim" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar transtorno, função mantenedora ou nomenclatura contextual-funcional..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <span className="text-[11px] font-mono text-text-dim">{filteredDisorders.length} quadros mapeados</span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {filteredDisorders.map((d, idx) => (
                <div key={idx} className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 hover:border-cyan-500/35 transition-all space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        Topografia DSM/CID: {d.topographicName}
                      </span>
                      <h3 className="text-sm font-black text-cyan-300 mt-1.5">{d.contextualFunctionalName}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `Diagnóstico Topográfico: ${d.topographicName}\nDiagnóstico Contextual-Funcional: ${d.contextualFunctionalName}\nFunção Mantenedora: ${d.maintainingFunction}\nCognições Nucleares: ${d.coreCognitions}\nHPs Alvo: ${d.targetHps.join(', ')}`
                        );
                        toast.success('Formulação copiada para a área de transferência!');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-text-muted hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Copy size={11} /> Copiar Formulação
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-black/35 border border-white/[0.06]">
                      <strong className="text-[10px] uppercase text-rose-400 block mb-1">Função Mantenedora & Contingências</strong>
                      <p className="text-text-muted leading-relaxed">{d.maintainingFunction}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-black/35 border border-white/[0.06]">
                      <strong className="text-[10px] uppercase text-purple-400 block mb-1">Cognições & Regras Verbais Nucleares</strong>
                      <p className="text-text-muted leading-relaxed">{d.coreCognitions}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] font-black uppercase text-emerald-400 mr-1">HPs Alvo (Clique para treinar):</span>
                    {d.targetHps.map(hp => {
                      const toolId = HP_NAME_TO_TOOL_ID[hp];
                      return (
                        <button
                          key={hp}
                          type="button"
                          onClick={() => toolId && onOpenTool?.(toolId)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold cursor-pointer"
                        >
                          {hp}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'spectrum' && (
          <div className="max-w-5xl mx-auto space-y-5">
            {/* Visual Spectrum Ruler */}
            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-cyan-400">
                Espectro Interpessoal dos Transtornos de Personalidade (Poubel & Rodrigues)
              </h3>
              <div className="h-3 rounded-full bg-gradient-to-r from-sky-500 via-purple-500 to-rose-500 relative" />
              <div className="flex justify-between text-[10px] font-black uppercase tracking-wider text-text-dim">
                <span className="text-sky-400">← Evitativo</span>
                <span className="text-indigo-400">Introvertido</span>
                <span className="text-purple-400">0 (Equilíbrio)</span>
                <span className="text-amber-400">Extrovertido</span>
                <span className="text-rose-400">Mobilizador →</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {PERSONALITY_SPECTRUM.map(p => (
                <div key={p.name} className={`p-4 rounded-2xl border space-y-2 ${p.color}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-black text-white">{p.name}</h4>
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-black/40 border border-white/10">
                      Polo: {p.pole}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-white/90">{p.cfName}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {p.hps.map(hp => (
                      <button
                        key={hp}
                        type="button"
                        onClick={() => {
                          const id = HP_NAME_TO_TOOL_ID[hp];
                          if (id) onOpenTool?.(id);
                        }}
                        className="px-2 py-0.5 rounded bg-black/40 hover:bg-black/60 text-[10px] font-bold text-white/90 border border-white/10 cursor-pointer"
                      >
                        HP: {hp}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'traps' && (
          <div className="max-w-5xl mx-auto space-y-5">
            <div className="flex flex-wrap gap-2">
              {TRAP_PRESETS.map((pr, idx) => (
                <button
                  key={pr.name}
                  type="button"
                  onClick={() => {
                    setSelectedTrapIdx(idx);
                    setCustomTrap(pr);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    selectedTrapIdx === idx
                      ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                      : 'bg-white/[0.02] text-text-dim border-white/10 hover:text-white'
                  }`}
                >
                  Exemplo: {pr.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Interactive Chart */}
              <div className="p-5 rounded-2xl bg-black/40 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle size={14} /> Curva Psicoeducativa: Armadilha × Habilidade
                  </h4>
                </div>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={TRAP_CURVE_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="tempo" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} domain={[0, 100]} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', fontSize: '11px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Area type="monotone" dataKey="armadilha" name="Armadilha de Reforço (Alívio curto → Custo alto)" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.22} strokeWidth={2.5} />
                      <Area type="monotone" dataKey="habilidade" name="Habilidade Psicológica (Esforço inicial → Ganho crescente)" stroke="#10b981" fill="#10b981" fillOpacity={0.22} strokeWidth={2.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Editable Session Worksheet */}
              <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                <h4 className="text-xs font-black uppercase text-cyan-400">Personalize com o Paciente em Sessão</h4>
                <div className="space-y-2.5 text-xs">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-text-dim">Comportamento Armadiloso:</label>
                    <input
                      type="text"
                      value={customTrap.trapBehavior}
                      onChange={(e) => setCustomTrap(p => ({ ...p, trapBehavior: e.target.value }))}
                      className="w-full mt-1 p-2 rounded-lg bg-black/40 border border-white/10 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-amber-400">Reforço Imediato (Curto Prazo — R+ / R-):</label>
                    <input
                      type="text"
                      value={customTrap.shortTerm}
                      onChange={(e) => setCustomTrap(p => ({ ...p, shortTerm: e.target.value }))}
                      className="w-full mt-1 p-2 rounded-lg bg-black/40 border border-amber-500/30 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-rose-400">Punição Tardia (Longo Prazo — Custo nas 6D's):</label>
                    <input
                      type="text"
                      value={customTrap.longTerm}
                      onChange={(e) => setCustomTrap(p => ({ ...p, longTerm: e.target.value }))}
                      className="w-full mt-1 p-2 rounded-lg bg-black/40 border border-rose-500/30 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-emerald-400">Habilidade Psicológica Substitutiva (Alvo):</label>
                    <input
                      type="text"
                      value={customTrap.hpAlternative}
                      onChange={(e) => setCustomTrap(p => ({ ...p, hpAlternative: e.target.value }))}
                      className="w-full mt-1 p-2 rounded-lg bg-black/40 border border-emerald-500/30 text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
