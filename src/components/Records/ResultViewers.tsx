import React from 'react';
import { motion } from 'motion/react';
import { User, Zap, AlertTriangle, Calendar, Activity, Clock, FileText, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { cn } from '../../lib/utils';
import { renderMarkdown } from '../BibliotecaAvaliacao/utils/markdown';
import { SCHEMA_DETAILS, YSQ_QUESTIONS } from '../YsqSmartAi/types';

// ==========================================
// 1. IHS RESULT VIEWER
// ==========================================

interface IhsResultViewerProps {
  assessment?: {
    answers?: Record<number, any>;
    patient?: {
      name: string;
      age: string;
      psychologistName: string;
      crp: string;
    };
    aiAnalysis?: string;
    createdAt?: string;
  };
}

export function IhsResultViewer({ assessment }: IhsResultViewerProps) {
  if (!assessment) {
    return (
      <div className="p-8 text-center bg-bg-card border border-border-subtle rounded-3xl">
        <p className="text-xs font-black uppercase text-text-dim tracking-widest">Nenhum dado do IHS disponível.</p>
      </div>
    );
  }

  const calculateFactorScore = (itemIds: number[]) => {
    const answers = assessment.answers || {};
    let rawScore = 0;
    const scoreMap: Record<string, number> = {
      'A': 0, 'B': 1, 'C': 2, 'D': 3, 'E': 4,
    };

    const invertedItems = new Set([2, 8, 9, 13, 17, 18, 19, 22, 23, 24, 25, 26, 33, 34, 36, 37, 39, 41, 42]);

    itemIds.forEach(id => {
      const ans = answers[id];
      if (ans) {
        const value = scoreMap[ans] !== undefined ? scoreMap[ans] : (Number(ans) || 0);
        if (invertedItems.has(id)) {
          rawScore += (4 - value);
        } else {
          rawScore += value;
        }
      }
    });

    return Math.round((rawScore / (itemIds.length * 4)) * 100);
  };

  const factorData = [
    { factor: 'Enfrentamento', score: calculateFactorScore([15, 18, 21, 27, 30, 31, 33, 34, 38, 40]) },
    { factor: 'Positividade', score: calculateFactorScore([3, 6, 10, 20, 28, 32, 35]) },
    { factor: 'Conversação', score: calculateFactorScore([1, 4, 5, 7, 11, 12, 14, 16, 29, 39]) },
    { factor: 'Autoexposição', score: calculateFactorScore([9, 13, 19, 23, 26, 36, 37]) },
    { factor: 'Autocontrole', score: calculateFactorScore([2, 8, 17, 22, 24, 25, 41, 42]) },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-1 text-text-main font-sans max-h-[550px] overflow-y-auto pr-2">
      {/* Left Column */}
      <div className="lg:col-span-5 space-y-6">
        {/* Identificação */}
        <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg space-y-3">
          <h3 className="text-[10px] font-black text-text-dim uppercase tracking-widest flex items-center gap-2 border-b border-border-subtle pb-2">
            <User size={12} className="text-primary" /> Ficha de Identificação
          </h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[9px] font-black text-text-dim/60 uppercase tracking-wider block">Avaliando</span>
              <span className="font-bold text-text-main truncate block">{assessment.patient?.name || 'N/D'}</span>
            </div>
            <div>
              <span className="text-[9px] font-black text-text-dim/60 uppercase tracking-wider block">Idade</span>
              <span className="font-bold text-text-main block">{assessment.patient?.age ? `${assessment.patient.age} anos` : 'N/D'}</span>
            </div>
            <div className="col-span-2 border-t border-border-subtle/50 pt-2 mt-1">
              <span className="text-[9px] font-black text-text-dim/60 uppercase tracking-wider block">Profissional</span>
              <span className="font-bold text-text-main block">{assessment.patient?.psychologistName || 'N/D'} (CRP: {assessment.patient?.crp || 'N/D'})</span>
            </div>
          </div>
        </div>

        {/* Análise Quantitativa / Gráfico */}
        <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg">
          <h3 className="text-[10px] font-black text-text-dim uppercase tracking-widest flex items-center gap-2 border-b border-border-subtle pb-2 mb-4">
            <Zap size={12} className="text-primary" /> Análise Quantitativa
          </h3>
          <div className="h-[180px] w-full mb-4 relative flex items-center justify-center">
            <ResponsiveContainer width="99%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={factorData}>
                <PolarGrid stroke="rgba(255, 255, 255, 0.08)" />
                <PolarAngleAxis dataKey="factor" tick={{ fontSize: 7, fill: '#adb5bd', fontWeight: 900, letterSpacing: '0.05em' }} />
                <Radar
                  name="Percentil"
                  dataKey="score"
                  stroke="#4dabf7"
                  fill="#4dabf7"
                  fillOpacity={0.25}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3">
            {factorData.map(f => (
              <div key={f.factor} className="space-y-1">
                <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-wider">
                  <span className="text-text-dim">{f.factor}</span>
                  <span className={cn(
                    "px-1.5 py-0.5 rounded text-[8px]",
                    f.score > 70 
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                      : f.score > 40 
                        ? "bg-text-dim/5 text-text-dim border border-border-subtle" 
                        : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                  )}>{f.score}%</span>
                </div>
                <div className="h-1.5 bg-bg-sidebar border border-border-subtle rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${f.score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column */}
      <div className="lg:col-span-7">
        <div className="bg-bg-card rounded-2xl p-6 border border-border-subtle shadow-lg space-y-4">
          <div className="border-b border-border-subtle pb-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-primary">Inventário de Habilidades Sociais (IHS-2)</h2>
            <p className="italic text-text-dim text-[9px] uppercase font-bold tracking-wider mt-0.5">Relatório Técnico Clinicamente Estruturado</p>
          </div>
          <div className="text-xs leading-relaxed max-w-none text-justify font-sans space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {assessment.aiAnalysis ? (
              renderMarkdown(assessment.aiAnalysis)
            ) : (
              <span className="text-text-dim/40 italic">Sem análise de inteligência artificial cadastrada.</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 2. YSQ RESULT VIEWER
// ==========================================

interface YsqResultViewerProps {
  assessment?: {
    answers?: Record<number, any>;
    patient?: {
      name: string;
      age: string;
      psychologistName: string;
      crp: string;
    };
    aiAnalysis?: string;
    createdAt?: string;
  };
}

export function YsqResultViewer({ assessment }: YsqResultViewerProps) {
  if (!assessment) {
    return (
      <div className="p-8 text-center bg-bg-card border border-border-subtle rounded-3xl">
        <p className="text-xs font-black uppercase text-text-dim tracking-widest">Nenhum dado do YSQ disponível.</p>
      </div>
    );
  }

  const answers = assessment.answers || {};
  const schemaSums: Record<string, number> = {};
  const schemaCounts: Record<string, number> = {};

  YSQ_QUESTIONS.forEach(q => {
    const val = Number(answers[q.id]) || 1;
    schemaSums[q.schemaKey] = (schemaSums[q.schemaKey] || 0) + val;
    schemaCounts[q.schemaKey] = (schemaCounts[q.schemaKey] || 0) + 1;
  });

  const schemaScores = Object.entries(SCHEMA_DETAILS).map(([key, info]) => {
    const score = (schemaSums[key] || 0) / (schemaCounts[key] || 5);
    return {
      key,
      name: info.name,
      domain: info.domain,
      score,
      description: info.description
    };
  });

  const domainGroups = [
    { name: 'Desconexão', schemas: ['ED', 'AB', 'MA', 'SI', 'DS'] },
    { name: 'Autonomia', schemas: ['FA', 'DI', 'VH', 'EM'] },
    { name: 'Limites', schemas: ['ET', 'IS'] },
    { name: 'Orientação', schemas: ['SB', 'SS', 'AS'] },
    { name: 'Supervigilância', schemas: ['NP', 'EI', 'US', 'PU'] }
  ];

  const domainData = domainGroups.map(d => {
    const schemasInDomain = schemaScores.filter(s => d.schemas.includes(s.key));
    const sum = schemasInDomain.reduce((acc, curr) => acc + curr.score, 0);
    const avg = sum / (schemasInDomain.length || 1);
    const percent = Math.round(((avg - 1) / 5) * 100);
    return {
      domain: d.name,
      score: percent,
      avgScore: avg
    };
  });

  const activeSchemas = schemaScores
    .filter(s => s.score >= 4.0)
    .sort((a, b) => b.score - a.score);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-1 text-text-main font-sans max-h-[550px] overflow-y-auto pr-2">
      {/* Left Column */}
      <div className="lg:col-span-5 space-y-6">
        {/* Identificação */}
        <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg space-y-3">
          <h3 className="text-[10px] font-black text-text-dim uppercase tracking-widest flex items-center gap-2 border-b border-border-subtle pb-2">
            <User size={12} className="text-primary" /> Ficha de Identificação
          </h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[9px] font-black text-text-dim/60 uppercase tracking-wider block">Avaliando</span>
              <span className="font-bold text-text-main truncate block">{assessment.patient?.name || 'N/D'}</span>
            </div>
            <div>
              <span className="text-[9px] font-black text-text-dim/60 uppercase tracking-wider block">Idade</span>
              <span className="font-bold text-text-main block">{assessment.patient?.age ? `${assessment.patient.age} anos` : 'N/D'}</span>
            </div>
          </div>
        </div>

        {/* Gráfico de Radar de Domínios */}
        <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg">
          <h3 className="text-[10px] font-black text-text-dim uppercase tracking-widest flex items-center gap-2 border-b border-border-subtle pb-2 mb-4">
            <Zap size={12} className="text-primary" /> Ativação dos Domínios
          </h3>
          <div className="h-[180px] w-full mb-4 relative flex items-center justify-center">
            <ResponsiveContainer width="99%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={domainData}>
                <PolarGrid stroke="rgba(255, 255, 255, 0.08)" />
                <PolarAngleAxis dataKey="domain" tick={{ fontSize: 7, fill: '#adb5bd', fontWeight: 900, letterSpacing: '0.05em' }} />
                <Radar
                  name="Ativação"
                  dataKey="score"
                  stroke="#a78bfa"
                  fill="#a78bfa"
                  fillOpacity={0.25}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3">
            {domainData.map(d => (
              <div key={d.domain} className="space-y-1">
                <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-wider">
                  <span className="text-text-dim">{d.domain}</span>
                  <span className={cn(
                    "px-1.5 py-0.5 rounded text-[8px]",
                    d.avgScore >= 4.0 
                      ? "bg-red-500/10 text-red-400 border border-red-500/20" 
                      : d.avgScore >= 3.0 
                        ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" 
                        : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  )}>{d.avgScore.toFixed(1)} / 6.0</span>
                </div>
                <div className="h-1.5 bg-bg-sidebar border border-border-subtle rounded-full overflow-hidden">
                  <div className="h-full bg-purple-500 rounded-full" style={{ width: `${d.score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column */}
      <div className="lg:col-span-7 space-y-6">
        {/* Esquemas Ativos */}
        <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg space-y-4">
          <h3 className="text-[10px] font-black text-text-main uppercase tracking-widest flex items-center gap-2 border-b border-border-subtle pb-2">
            <AlertTriangle size={12} className="text-red-400 animate-pulse" /> Esquemas Clínicos Ativos (Média &ge; 4.0)
          </h3>
          {activeSchemas.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[160px] overflow-y-auto pr-1">
              {activeSchemas.map(s => (
                <div key={s.key} className="p-3 bg-bg-sidebar/40 border border-border-subtle rounded-xl space-y-1 hover:border-red-500/20 transition-colors">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-text-main uppercase truncate max-w-[80%]">{s.name}</span>
                    <span className="px-1.5 py-0.2 bg-red-500/10 text-red-400 border border-red-500/20 text-[8px] font-black rounded">{s.score.toFixed(1)}</span>
                  </div>
                  <span className="text-[8px] text-text-dim uppercase tracking-wider block font-bold">{s.domain}</span>
                  <p className="text-[10px] text-text-dim/80 leading-relaxed font-medium line-clamp-2">{s.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-4 text-center bg-bg-sidebar/20 rounded-xl border border-dashed border-border-subtle">
              <span className="text-[9px] font-black text-text-dim uppercase tracking-widest">Nenhum esquema clínico ativo detectado.</span>
            </div>
          )}
        </div>

        {/* Laudo Completo */}
        <div className="bg-bg-card rounded-2xl p-6 border border-border-subtle shadow-lg space-y-4">
          <div className="border-b border-border-subtle pb-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-purple-400">Questionário de Esquemas de Young (YSQ-S3)</h2>
            <p className="italic text-text-dim text-[9px] uppercase font-bold tracking-wider mt-0.5">Laudo Técnico Informatizado e Análise do Perfil Esquemático</p>
          </div>
          <div className="text-xs leading-relaxed max-w-none text-justify font-sans space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {assessment.aiAnalysis ? (
              renderMarkdown(assessment.aiAnalysis)
            ) : (
              <span className="text-text-dim/40 italic">Sem análise de inteligência artificial cadastrada.</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 3. RID RESULT VIEWER
// ==========================================

interface RidResultViewerProps {
  entry?: {
    date?: string;
    patientName?: string;
    patientAge?: string;
    situacao: string;
    necessidade?: string[];
    esquema?: string[];
    pensamento?: string;
    emocao?: {
      name: string;
      intensity: number;
    };
    comportamento?: string;
    consequenciasCurtoPrazo?: string;
    consequenciasLongoPrazo?: string;
    analysis?: string;
  };
}

export function RidResultViewer({ entry }: RidResultViewerProps) {
  if (!entry) {
    return (
      <div className="p-8 text-center bg-bg-card border border-border-subtle rounded-3xl">
        <p className="text-xs font-black uppercase text-text-dim tracking-widest">Nenhum dado do RID disponível.</p>
      </div>
    );
  }

  const dateString = entry.date ? new Date(entry.date).toLocaleDateString('pt-BR') : 'Sem data';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-1 text-text-main font-sans max-h-[550px] overflow-y-auto pr-2">
      {/* Left Column - Struct Data */}
      <div className="lg:col-span-5 space-y-6">
        {/* Identificação Básica */}
        <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg space-y-2">
          <div className="flex justify-between items-center border-b border-border-subtle pb-2">
            <span className="px-2 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded text-[8px] font-black uppercase tracking-wider">
              REGISTRO DE PENSAMENTOS
            </span>
            <span className="text-[9px] font-black text-text-dim uppercase flex items-center gap-1">
              <Calendar size={10} /> {dateString}
            </span>
          </div>
          <div className="text-xs grid grid-cols-2 gap-2 pt-1">
            <div>
              <span className="text-[8px] text-text-dim/60 font-black uppercase block">Paciente</span>
              <span className="font-bold text-text-main block truncate">{entry.patientName || 'N/D'}</span>
            </div>
            <div>
              <span className="text-[8px] text-text-dim/60 font-black uppercase block">Idade</span>
              <span className="font-bold text-text-main block">{entry.patientAge ? `${entry.patientAge} anos` : 'N/D'}</span>
            </div>
          </div>
        </div>

        {/* Registro Clínico */}
        <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg space-y-4">
          <h3 className="text-[10px] font-black text-text-dim uppercase tracking-widest flex items-center gap-2 border-b border-border-subtle pb-2">
            <Activity size={12} className="text-primary" /> Mapeamento Cognitivo
          </h3>
          
          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <span className="text-[8px] text-text-dim font-black uppercase tracking-widest block">Gatilho / Situação</span>
              <p className="text-text-main font-semibold leading-relaxed bg-bg-sidebar/50 p-2.5 rounded-xl border border-border-subtle/50">{entry.situacao}</p>
            </div>

            {entry.emocao && (
              <div className="grid grid-cols-2 gap-4 bg-bg-sidebar/30 p-2.5 rounded-xl border border-border-subtle/40">
                <div>
                  <span className="text-[8px] text-text-dim font-black uppercase tracking-widest block mb-0.5">Emoção Ativada</span>
                  <span className="font-black text-text-main text-xs uppercase">{entry.emocao.name}</span>
                </div>
                <div>
                  <span className="text-[8px] text-text-dim font-black uppercase tracking-widest block mb-0.5">Intensidade</span>
                  <span className="font-black text-primary text-xs">{entry.emocao.intensity}%</span>
                </div>
              </div>
            )}

            {entry.pensamento && (
              <div className="space-y-1">
                <span className="text-[8px] text-text-dim font-black uppercase tracking-widest block">Pensamento Automático</span>
                <p className="text-text-main/90 font-medium leading-relaxed italic bg-bg-sidebar/50 p-2.5 rounded-xl border border-border-subtle/50">
                  &ldquo;{entry.pensamento}&rdquo;
                </p>
              </div>
            )}

            {entry.comportamento && (
              <div className="space-y-1">
                <span className="text-[8px] text-text-dim font-black uppercase tracking-widest block">Comportamento (Resposta)</span>
                <p className="text-text-main/90 font-medium leading-relaxed bg-bg-sidebar/50 p-2.5 rounded-xl border border-border-subtle/50">{entry.comportamento}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Column - Clincal Mapping and AI Report */}
      <div className="lg:col-span-7 space-y-6">
        {/* Clincal Badges */}
        <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg space-y-4">
          <h3 className="text-[10px] font-black text-text-dim uppercase tracking-widest flex items-center gap-2 border-b border-border-subtle pb-2">
            <ShieldAlert size={12} className="text-amber-500 animate-pulse" /> Ativações Terapêuticas
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <span className="text-[8px] text-text-dim font-black uppercase tracking-widest block">Necessidades Negligenciadas</span>
              <div className="flex flex-wrap gap-1">
                {entry.necessidade && entry.necessidade.length > 0 ? (
                  entry.necessidade.map((n, i) => (
                    <span key={i} className="px-2 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded text-[9px] font-bold uppercase">
                      {n}
                    </span>
                  ))
                ) : (
                  <span className="text-text-dim/30 italic text-[10px]">Nenhuma cadastrada</span>
                )}
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[8px] text-text-dim font-black uppercase tracking-widest block">Esquemas Ativos</span>
              <div className="flex flex-wrap gap-1">
                {entry.esquema && entry.esquema.length > 0 ? (
                  entry.esquema.map((s, i) => (
                    <span key={i} className="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded text-[9px] font-bold uppercase">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-text-dim/30 italic text-[10px]">Nenhum cadastrado</span>
                )}
              </div>
            </div>
          </div>
          {/* Consequences */}
          {(entry.consequenciasCurtoPrazo || entry.consequenciasLongoPrazo) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-border-subtle/50 text-[11px] leading-relaxed">
              {entry.consequenciasCurtoPrazo && (
                <div className="bg-bg-sidebar/30 p-2.5 rounded-xl border border-border-subtle/30">
                  <span className="text-[8px] text-text-dim font-black uppercase tracking-widest block mb-1">Impacto a Curto Prazo</span>
                  <p className="text-text-main/95 font-medium">{entry.consequenciasCurtoPrazo}</p>
                </div>
              )}
              {entry.consequenciasLongoPrazo && (
                <div className="bg-bg-sidebar/30 p-2.5 rounded-xl border border-border-subtle/30">
                  <span className="text-[8px] text-text-dim font-black uppercase tracking-widest block mb-1">Impacto a Longo Prazo</span>
                  <p className="text-text-main/95 font-medium">{entry.consequenciasLongoPrazo}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* AI Restructure Analysis */}
        <div className="bg-bg-card rounded-2xl p-6 border border-border-subtle shadow-lg space-y-4">
          <div className="border-b border-border-subtle pb-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-emerald-400">Síntese de Reestruturação (Gemini AI)</h2>
            <p className="italic text-text-dim text-[9px] uppercase font-bold tracking-wider mt-0.5">Análise Clínica e Alternativas Cognitivo-Comportamentais</p>
          </div>
          <div className="text-xs leading-relaxed max-w-none text-justify font-sans space-y-2 max-h-[190px] overflow-y-auto pr-1">
            {entry.analysis ? (
              renderMarkdown(entry.analysis)
            ) : (
              <span className="text-text-dim/40 italic">Sem análise de inteligência artificial gerada para este registro.</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 4. THP RESULT VIEWER
// ==========================================

interface ThpResultViewerProps {
  record?: {
    skillName?: string;
    skillDescription?: string;
    currentLevel?: number;
    targetLevel?: number;
    createdAt?: string;
    exercises?: {
      id: string;
      text: string;
      completed: boolean;
      notes?: string;
    }[];
    sessions?: {
      date: string;
      duration: number;
      difficulty: number;
      description: string;
      achievements?: string;
      obstacles?: string;
      strategy?: string;
    }[];
    aiAnalysis?: string;
    patient?: {
      name: string;
      age: number;
      psychologistName: string;
      crp: string;
    };
  };
}

export function ThpResultViewer({ record }: ThpResultViewerProps) {
  if (!record) {
    return (
      <div className="p-8 text-center bg-bg-card border border-border-subtle rounded-3xl">
        <p className="text-xs font-black uppercase text-text-dim tracking-widest">Nenhum dado do THP disponível.</p>
      </div>
    );
  }

  const totalExercises = record.exercises?.length || 0;
  const completedExercises = record.exercises?.filter(e => e.completed).length || 0;
  const progressPercent = totalExercises > 0 ? Math.round((completedExercises / totalExercises) * 100) : 0;
  const totalDuration = record.sessions?.reduce((acc, s) => acc + s.duration, 0) || 0;
  const dateString = record.createdAt ? new Date(record.createdAt).toLocaleDateString('pt-BR') : 'Sem data';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-1 text-text-main font-sans max-h-[550px] overflow-y-auto pr-2">
      {/* Left Column */}
      <div className="lg:col-span-5 space-y-6">
        {/* Identificação */}
        <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg space-y-3">
          <h3 className="text-[10px] font-black text-text-dim uppercase tracking-widest flex items-center gap-2 border-b border-border-subtle pb-2">
            <User size={12} className="text-[#10b981]" /> Identificação Geral (THP)
          </h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[8px] text-text-dim/60 font-black uppercase block">Paciente</span>
              <span className="font-bold text-text-main block truncate">{record.patient?.name || 'N/D'}</span>
            </div>
            <div>
              <span className="text-[8px] text-text-dim/60 font-black uppercase block">Idade</span>
              <span className="font-bold text-text-main block">{record.patient?.age ? `${record.patient.age} Anos` : 'N/D'}</span>
            </div>
            <div className="col-span-2 border-t border-border-subtle/50 pt-2">
              <span className="text-[8px] text-text-dim/60 font-black uppercase block">Habilidade Alvo</span>
              <span className="font-black text-[#10b981] uppercase block text-[13px]">{record.skillName || 'N/D'}</span>
              <p className="text-[10px] text-text-dim/80 leading-relaxed font-medium mt-0.5">{record.skillDescription || ''}</p>
            </div>
          </div>
        </div>

        {/* Progresso e Estatísticas */}
        <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg space-y-4">
          <h3 className="text-[10px] font-black text-text-dim uppercase tracking-widest flex items-center gap-2 border-b border-border-subtle pb-2">
            <Zap size={12} className="text-[#10b981]" /> Métricas Clínicas
          </h3>
          <div className="grid grid-cols-2 gap-3 text-center text-xs">
            <div className="bg-bg-sidebar/55 p-3 border border-border-subtle/50 rounded-xl">
              <span className="text-lg font-black text-emerald-400 block">{record.currentLevel}%</span>
              <span className="text-[8px] font-bold text-text-dim uppercase tracking-widest">Nível Atual</span>
            </div>
            <div className="bg-bg-sidebar/55 p-3 border border-border-subtle/50 rounded-xl">
              <span className="text-lg font-black text-[#10b981] block">{record.targetLevel}%</span>
              <span className="text-[8px] font-bold text-text-dim uppercase tracking-widest">Nível Alvo</span>
            </div>
            <div className="bg-bg-sidebar/55 p-3 border border-border-subtle/50 rounded-xl">
              <span className="text-lg font-black text-primary block">{record.sessions?.length || 0}</span>
              <span className="text-[8px] font-bold text-text-dim uppercase tracking-widest">Sessões Realizadas</span>
            </div>
            <div className="bg-bg-sidebar/55 p-3 border border-border-subtle/50 rounded-xl">
              <span className="text-lg font-black text-purple-400 block">{totalDuration} min</span>
              <span className="text-[8px] font-bold text-text-dim uppercase tracking-widest">Tempo de Treino</span>
            </div>
          </div>
          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-wider">
              <span className="text-text-dim">Progresso de Exercícios</span>
              <span className="text-emerald-400">{completedExercises} / {totalExercises} ({progressPercent}%)</span>
            </div>
            <div className="h-2 bg-bg-sidebar border border-border-subtle rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Right Column */}
      <div className="lg:col-span-7 space-y-6">
        {/* Exercícios */}
        {record.exercises && record.exercises.length > 0 && (
          <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg space-y-3">
            <h3 className="text-[10px] font-black text-text-main uppercase tracking-widest flex items-center gap-2 border-b border-border-subtle pb-2">
              <CheckCircle2 size={12} className="text-[#10b981]" /> Exercícios Prescritos
            </h3>
            <div className="max-h-[150px] overflow-y-auto space-y-2 pr-1">
              {record.exercises.map((e, idx) => (
                <div key={idx} className="flex items-start justify-between bg-bg-sidebar/35 p-2.5 rounded-xl border border-border-subtle/40 text-xs">
                  <div className="space-y-0.5 max-w-[80%]">
                    <span className="font-bold text-text-main block leading-snug">{e.text}</span>
                    {e.notes && <p className="text-[10px] text-text-dim font-medium leading-relaxed">{e.notes}</p>}
                  </div>
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[8px] font-black uppercase border",
                    e.completed 
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                      : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                  )}>
                    {e.completed ? 'Concluído' : 'Pendente'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Supervision Report */}
        <div className="bg-bg-card rounded-2xl p-6 border border-border-subtle shadow-lg space-y-4">
          <div className="border-b border-border-subtle pb-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-[#10b981]">Análise Interpretativa por IA</h2>
            <p className="italic text-text-dim text-[9px] uppercase font-bold tracking-wider mt-0.5">Supervisão Clínica do Treino de Habilidades Psicológicas</p>
          </div>
          <div className="text-xs leading-relaxed max-w-none text-justify font-sans space-y-2 max-h-[190px] overflow-y-auto pr-1">
            {record.aiAnalysis ? (
              renderMarkdown(record.aiAnalysis)
            ) : (
              <span className="text-text-dim/40 italic">Sem supervisão clínica de inteligência artificial gerada.</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 5. TDAH RESULT VIEWER
// ==========================================

interface TdahResultViewerProps {
  assessment?: {
    answers?: Record<number, any>;
    patient?: {
      name: string;
      age: string;
      psychologistName: string;
      crp: string;
    };
    aiAnalysis?: string;
    createdAt?: string;
  };
}

export function TdahResultViewer({ assessment }: TdahResultViewerProps) {
  if (!assessment) {
    return (
      <div className="p-8 text-center bg-bg-card border border-border-subtle rounded-3xl">
        <p className="text-xs font-black uppercase text-text-dim tracking-widest">Nenhum dado de TDAH disponível.</p>
      </div>
    );
  }

  const answers = assessment.answers || {};
  let partAScore = 0;
  let partASignificant = 0;
  for (let i = 1; i <= 9; i++) {
    const val = Number(answers[i]) || 0;
    partAScore += val;
    if (val >= 2) partASignificant++;
  }

  let partBScore = 0;
  let partBSignificant = 0;
  for (let i = 10; i <= 18; i++) {
    const val = Number(answers[i]) || 0;
    partBScore += val;
    if (val >= 2) partBSignificant++;
  }

  const totalScore = partAScore + partBScore;
  const totalSignificant = partASignificant + partBSignificant;
  const thresholdMetA = partASignificant >= 4;
  const thresholdMetB = partBSignificant >= 4;

  let classification = 'Não Sugestivo de TDAH';
  let riskLevel = 'Baixa Probabilidade';
  if (thresholdMetA && thresholdMetB) {
    classification = 'TDAH - Tipo Combinado';
    riskLevel = 'Alta Probabilidade';
  } else if (thresholdMetA) {
    classification = 'TDAH - Tipo Predomínio Desatento';
    riskLevel = 'Alta Probabilidade';
  } else if (thresholdMetB) {
    classification = 'TDAH - Tipo Predomínio Hiperativo/Impulsivo';
    riskLevel = 'Alta Probabilidade';
  } else if (partASignificant >= 2 || partBSignificant >= 2 || totalScore >= 18) {
    classification = 'Sintomas Subclínicos';
    riskLevel = 'Moderada';
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full font-sans">
      {/* Left Column */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-lg space-y-3">
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
              <Zap size={13} /> Escala TDAH (ASRS-18)
            </span>
            <span className={cn(
              "px-2 py-0.5 rounded text-[8.5px] font-black uppercase tracking-wider border",
              riskLevel === 'Alta Probabilidade' ? "bg-rose-500/10 text-rose-400 border-rose-500/20" : "bg-amber-500/10 text-amber-400 border-amber-500/20"
            )}>
              {riskLevel}
            </span>
          </div>

          <div>
            <h4 className="text-xs font-black text-text-main">{classification}</h4>
            <p className="text-[10px] text-text-dim mt-0.5">Escore Global: {totalScore}/54 pts • {totalSignificant}/18 sintomas frequentes</p>
          </div>

          <div className="space-y-2 pt-2">
            <div className="p-2.5 bg-bg-sidebar/40 rounded-xl border border-border-subtle/50 text-xs flex justify-between items-center">
              <div>
                <span className="text-[9px] font-black uppercase text-text-dim block">Parte A: Desatenção</span>
                <span className="font-bold text-text-main">{partAScore}/27 pts ({partASignificant}/9 sintomas)</span>
              </div>
              <span className={cn(
                "px-2 py-0.5 rounded text-[8.5px] font-black uppercase border",
                thresholdMetA ? "bg-rose-500/10 text-rose-400 border-rose-500/20" : "bg-bg-card text-text-dim border-border-subtle"
              )}>
                {thresholdMetA ? 'Critério Positivo' : 'Abaixo do Limiar'}
              </span>
            </div>

            <div className="p-2.5 bg-bg-sidebar/40 rounded-xl border border-border-subtle/50 text-xs flex justify-between items-center">
              <div>
                <span className="text-[9px] font-black uppercase text-text-dim block">Parte B: Hiperatividade</span>
                <span className="font-bold text-text-main">{partBScore}/27 pts ({partBSignificant}/9 sintomas)</span>
              </div>
              <span className={cn(
                "px-2 py-0.5 rounded text-[8.5px] font-black uppercase border",
                thresholdMetB ? "bg-rose-500/10 text-rose-400 border-rose-500/20" : "bg-bg-card text-text-dim border-border-subtle"
              )}>
                {thresholdMetB ? 'Critério Positivo' : 'Abaixo do Limiar'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column */}
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-bg-card rounded-2xl p-6 border border-border-subtle shadow-lg space-y-4">
          <div className="border-b border-border-subtle pb-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-amber-400">Parecer Clínico Interpretativo (IA)</h2>
            <p className="italic text-text-dim text-[9px] uppercase font-bold tracking-wider mt-0.5">ASRS-18 v1.1 OMS • Diretrizes CFP nº 06/2019</p>
          </div>
          <div className="text-xs leading-relaxed max-w-none text-justify font-sans space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {assessment.aiAnalysis ? (
              renderMarkdown(assessment.aiAnalysis)
            ) : (
              <span className="text-text-dim/40 italic">Sem laudo interpretativo de IA gerado.</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 6. TDAH ECOSYSTEM RESULT VIEWER
// ==========================================
export function TdahEcosystemResultViewer({ assessment }: { assessment?: any }) {
  if (!assessment) {
    return (
      <div className="p-8 text-center bg-bg-card border border-border-subtle rounded-3xl">
        <p className="text-xs font-black uppercase text-text-dim tracking-widest">Nenhum dado do Ecossistema TDAH disponível.</p>
      </div>
    );
  }

  const asrs = assessment.asrsData;
  const etdah = assessment.etdahData;
  const epf = assessment.epfData;
  const bdefs = assessment.bdefsData;
  const anamnese = assessment.anamneseData;
  const heterorrelato = assessment.heterorrelatoData;
  const diferenciais = assessment.diferenciaisData;
  const laudo = assessment.laudoData;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 font-black text-sm">
            TDAH
          </div>
          <div>
            <span className="text-[9px] font-black uppercase tracking-widest text-amber-300">Avaliação Multidimensional</span>
            <h3 className="text-sm font-black uppercase tracking-wider text-text-main">
              Ecossistema de Avaliação de TDAH em Adultos
            </h3>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
          {assessment.updatedAt ? new Date(assessment.updatedAt).toLocaleDateString('pt-BR') : 'Data não informada'}
        </span>
      </div>

      {/* Grid of 4 Instrument Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* ASRS-18 */}
        <div className="p-3.5 rounded-xl bg-bg-card border border-border-subtle space-y-1">
          <span className="text-[9px] font-black uppercase text-text-dim block">1. Triagem (ASRS-18)</span>
          <div className="text-xs font-bold text-text-main">
            {asrs ? `${asrs.partASignificant}/6 Desat. • ${asrs.partBSignificant}/12 Hiper.` : 'Pendente'}
          </div>
          <span className="text-[9px] text-amber-400 font-semibold block">
            {asrs ? (asrs.thresholdMetA ? 'Triagem Positiva (Investigar)' : 'Triagem Negativa') : '-'}
          </span>
        </div>

        {/* ETDAH-AD */}
        <div className="p-3.5 rounded-xl bg-bg-card border border-border-subtle space-y-1">
          <span className="text-[9px] font-black uppercase text-text-dim block">2. Sintomas (ETDAH-AD)</span>
          <div className="text-xs font-bold text-text-main">
            {etdah ? `${etdah.totalScore}/${etdah.maxTotalScore} pts` : 'Pendente'}
          </div>
          <span className="text-[9px] text-amber-400 font-semibold block">
            {etdah?.overallClassification || '-'}
          </span>
        </div>

        {/* EPF-TDAH */}
        <div className="p-3.5 rounded-xl bg-bg-card border border-border-subtle space-y-1">
          <span className="text-[9px] font-black uppercase text-text-dim block">3. Prejuízo (EPF-TDAH)</span>
          <div className="text-xs font-bold text-text-main">
            {epf ? `${epf.affectedDomainsCount} contextos afetados` : 'Pendente'}
          </div>
          <span className="text-[9px] text-amber-400 font-semibold block">
            {epf ? `Nível ${epf.overallLevel} (${epf.meetsDsmMultipleContexts ? '≥2 contextos' : '<2 contextos'})` : '-'}
          </span>
        </div>

        {/* BDEFS */}
        <div className="p-3.5 rounded-xl bg-bg-card border border-border-subtle space-y-1">
          <span className="text-[9px] font-black uppercase text-text-dim block">4. Executivo (BDEFS)</span>
          <div className="text-xs font-bold text-text-main">
            {bdefs ? `Índice FE: ${bdefs.adhdEfIndexScore} pts` : 'Pendente'}
          </div>
          <span className="text-[9px] text-amber-400 font-semibold block">
            {bdefs?.adhdEfIndexRisk || '-'}
          </span>
        </div>
      </div>

      {/* Trajetória da Infância & Heterorrelato */}
      {(anamnese || heterorrelato) && (
        <div className="p-4 rounded-xl bg-bg-card border border-border-subtle space-y-2 text-xs">
          <h4 className="text-[10px] font-black uppercase tracking-wider text-amber-400">
            Resgate Retrospectivo (Anamnese) & Heterorrelato
          </h4>
          {anamnese?.queixaPrincipal && (
            <p className="text-text-main/80">
              <strong>Queixa Principal:</strong> {anamnese.queixaPrincipal}
            </p>
          )}
          {(anamnese?.marcosDesenvolvimento?.idadeAndar || anamnese?.marcosDesenvolvimento?.idadeFalar || anamnese?.marcosDesenvolvimento?.idadeLer) && (
            <p className="text-text-main/80">
              <strong>Marcos do Desenvolvimento:</strong>{' '}
              {[
                anamnese.marcosDesenvolvimento.idadeAndar ? `Andar: ${anamnese.marcosDesenvolvimento.idadeAndar}` : '',
                anamnese.marcosDesenvolvimento.idadeFalar ? `Falar: ${anamnese.marcosDesenvolvimento.idadeFalar}` : '',
                anamnese.marcosDesenvolvimento.idadeLer ? `Ler: ${anamnese.marcosDesenvolvimento.idadeLer}` : ''
              ].filter(Boolean).join(' • ')}
            </p>
          )}
          {anamnese?.marcosDesenvolvimento?.desempenhoAcademicoInfancia && (
            <p className="text-text-main/80">
              <strong>Histórico Escolar Infantil:</strong> {anamnese.marcosDesenvolvimento.desempenhoAcademicoInfancia}
            </p>
          )}
          {anamnese?.marcosDesenvolvimento?.comportamentoEscola && (
            <p className="text-text-main/80">
              <strong>Comportamento na Escola:</strong> {anamnese.marcosDesenvolvimento.comportamentoEscola}
            </p>
          )}
          {anamnese?.marcosDesenvolvimento?.esforcoCompensatorioOuApoioFamiliar && (
            <p className="text-text-main/80">
              <strong>Estratégias Compensatórias:</strong> {anamnese.marcosDesenvolvimento.esforcoCompensatorioOuApoioFamiliar}
            </p>
          )}
          {anamnese?.historiaFamiliar?.temHistoricoFamiliar && (
            <p className="text-text-main/80">
              <strong>Histórico Familiar ({anamnese.historiaFamiliar.parentesAfetados || 'Parentes'}):</strong> {anamnese.historiaFamiliar.detalhes || 'Presente'}
            </p>
          )}
          {(anamnese?.historicoMedicoPsiquiatrico?.diagnosticosAnteriores || anamnese?.historicoMedicoPsiquiatrico?.usoMedicacaoPsicotropica) && (
            <p className="text-text-main/80">
              <strong>Histórico Médico / Psiquiátrico:</strong>{' '}
              {[anamnese.historicoMedicoPsiquiatrico.diagnosticosAnteriores, anamnese.historicoMedicoPsiquiatrico.usoMedicacaoPsicotropica].filter(Boolean).join(' • ')}
            </p>
          )}
          {heterorrelato && (heterorrelato.respondenteNome || heterorrelato.percepcaoDesatencao || heterorrelato.notasClinicasConfronto) && (
            <div className="pt-2 border-t border-border-subtle/50 space-y-1">
              <p className="text-text-main/80">
                <strong>Heterorrelato ({heterorrelato.respondenteNome ? `${heterorrelato.respondenteNome} - ` : ''}{heterorrelato.grauParentesco}):</strong> {heterorrelato.concordanciaGeralComAutorrelato}
              </p>
              {heterorrelato.percepcaoDesatencao && (
                <p className="text-text-main/80"><strong>Desatenção Observada:</strong> {heterorrelato.percepcaoDesatencao}</p>
              )}
              {heterorrelato.percepcaoDisfuncaoExecutiva && (
                <p className="text-text-main/80"><strong>Disfunção Executiva Observada:</strong> {heterorrelato.percepcaoDisfuncaoExecutiva}</p>
              )}
              {heterorrelato.notasClinicasConfronto && (
                <p className="text-text-main/80"><strong>Notas de Triangulação:</strong> {heterorrelato.notasClinicasConfronto}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Diagnósticos Diferenciais (Etapa 7) */}
      {diferenciais && (
        <div className="p-4 rounded-xl bg-bg-card border border-border-subtle space-y-2 text-xs">
          <h4 className="text-[10px] font-black uppercase tracking-wider text-amber-400">
            Mapeamento de Diagnósticos Diferenciais & Comorbidades (DSM-5-TR)
          </h4>
          {diferenciais.items && Object.values(diferenciais.items).length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.values(diferenciais.items).map((item: any) => (
                <div key={item.id} className="p-2.5 rounded-lg bg-bg-sidebar/40 border border-border-subtle">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-text-main text-[11px]">{item.title}</span>
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-white/5 text-amber-300 border border-white/10">
                      {item.status === 'descartado' || item.status === 'ruled_out'
                        ? 'Descartado'
                        : item.status === 'comorbidade_provavel' || item.status === 'comorbidity'
                        ? 'Comorbidade'
                        : item.status === 'investigacao_adicional_necessaria'
                        ? 'Investigar +'
                        : 'Não Avaliado'}
                    </span>
                  </div>
                  {item.notes && <p className="text-[10px] text-text-dim mt-1">{item.notes}</p>}
                </div>
              ))}
            </div>
          )}
          {diferenciais.conclusaoDiferencial && (
            <p className="text-text-main/80 pt-1">
              <strong>Síntese Diferencial:</strong> {diferenciais.conclusaoDiferencial}
            </p>
          )}
        </div>
      )}

      {/* Laudo Síntese */}
      {(laudo?.aiAssistedSynthesis || laudo?.conclusaoFinal || laudo?.conclusaoDiagnostica) && (
        <div className="p-5 rounded-2xl bg-bg-card border border-border-subtle space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 border-b border-border-subtle pb-2">
            Laudo Clínico e Conclusão Diagnóstica (CFP 06/2019)
          </h4>
          {(laudo?.conclusaoFinal || laudo?.conclusaoDiagnostica) && (
            <p className="text-xs text-amber-300 font-bold">
              {laudo.conclusaoFinal || laudo.conclusaoDiagnostica}
            </p>
          )}
          {laudo?.aiAssistedSynthesis && (
            <div className="text-xs text-text-main/85 leading-relaxed font-mono whitespace-pre-wrap max-h-96 overflow-y-auto pr-1">
              {laudo.aiAssistedSynthesis}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ==========================================
// 7. TDM ECOSYSTEM RESULT VIEWER
// ==========================================
export function TdmEcosystemResultViewer({ assessment }: { assessment?: any }) {
  if (!assessment) {
    return (
      <div className="p-8 text-center bg-bg-card border border-border-subtle rounded-3xl">
        <p className="text-xs font-black uppercase text-text-dim tracking-widest">
          Nenhum dado do Ecossistema de Depressão Maior (TDM) disponível.
        </p>
      </div>
    );
  }

  const phq9Apps = assessment.phq9Data?.applications || [];
  const latestPhq9 = phq9Apps.length ? phq9Apps[phq9Apps.length - 1] : null;
  const latestBdi2 = assessment.psychometricsData?.bdi2Applications?.slice(-1)[0];
  const latestEbadep = assessment.psychometricsData?.ebadepApplications?.slice(-1)[0];
  const latestGad7 = assessment.psychometricsData?.gad7Applications?.slice(-1)[0];
  const whodas = assessment.functioningData?.whodas;
  const pendingAlerts = (assessment.safetyData?.alerts || []).filter(
    (a: any) => a.status !== 'revisado_resolvido'
  );

  return (
    <div className="space-y-5">
      <div className="p-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-black text-xs">
            TDM
          </div>
          <div>
            <span className="text-[9px] font-black uppercase tracking-widest text-indigo-300">
              Avaliação Clínica & Acompanhamento
            </span>
            <h3 className="text-sm font-black uppercase tracking-wider text-text-main">
              Ecossistema Depressão Maior (TDM)
            </h3>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
          {assessment.updatedAt ? new Date(assessment.updatedAt).toLocaleDateString('pt-BR') : 'Data não informada'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-bg-card border border-border-subtle">
          <div className="text-[10px] font-black uppercase text-indigo-400">PHQ-9 (Último)</div>
          <div className="text-lg font-black text-text-main mt-1">
            {latestPhq9 ? `${latestPhq9.totalScore}/27` : 'Pendente'}
          </div>
          <div className="text-[11px] text-text-dim">{latestPhq9 ? latestPhq9.intensityBand : '—'}</div>
        </div>

        <div className="p-4 rounded-2xl bg-bg-card border border-border-subtle">
          <div className="text-[10px] font-black uppercase text-sky-400">WHODAS 2.0</div>
          <div className="text-lg font-black text-text-main mt-1">
            {whodas ? `${whodas.globalScore0to100}/100` : 'Opcional'}
          </div>
          <div className="text-[11px] text-text-dim">Funcionalidade geral</div>
        </div>

        <div className="p-4 rounded-2xl bg-bg-card border border-border-subtle">
          <div className="text-[10px] font-black uppercase text-violet-400">Psicometria Compl.</div>
          <div className="text-xs font-bold text-text-main mt-1 space-y-0.5">
            <div>BDI-II: {latestBdi2 ? `${latestBdi2.totalScore}/63` : '—'}</div>
            <div>EBADEP-A: {latestEbadep ? `${latestEbadep.rawScore}/135` : '—'}</div>
            <div>GAD-7: {latestGad7 ? `${latestGad7.totalScore}/21` : '—'}</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-bg-card border border-border-subtle">
          <div className="text-[10px] font-black uppercase text-rose-400">Segurança Clínica</div>
          <div className="text-lg font-black text-text-main mt-1">
            {pendingAlerts.length} alerta(s)
          </div>
          <div className="text-[11px] text-text-dim">
            C-SSRS: {assessment.safetyData?.cssrs?.evaluatedAt ? 'Registrada' : 'Pendente'}
          </div>
        </div>
      </div>

      {assessment.laudoData?.conclusaoClinicaHumana && (
        <div className="p-4 rounded-2xl bg-bg-card border border-border-subtle space-y-1.5">
          <h4 className="text-xs font-black uppercase text-indigo-400">Conclusão Clínica Humana</h4>
          <p className="text-xs text-text-main/90 whitespace-pre-wrap">
            {assessment.laudoData.conclusaoClinicaHumana}
          </p>
        </div>
      )}
    </div>
  );
}

