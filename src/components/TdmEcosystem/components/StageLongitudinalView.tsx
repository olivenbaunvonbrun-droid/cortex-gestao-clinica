import React, { useState } from 'react';
import {
  TdmEcosystemAssessment,
  TdmLongitudinalData,
  FollowUpReviewEntry,
  BriefDiaryEntry
} from '../types';
import { TrendingUp, PlusCircle, Trash2, ArrowRight, Calendar } from 'lucide-react';

interface StageLongitudinalViewProps {
  assessment: TdmEcosystemAssessment;
  longitudinalData?: TdmLongitudinalData;
  onUpdate: (data: TdmLongitudinalData) => void;
  onNextStage: () => void;
}

export default function StageLongitudinalView({
  assessment,
  longitudinalData,
  onUpdate,
  onNextStage
}: StageLongitudinalViewProps) {
  const data: TdmLongitudinalData = {
    diaryEntries: longitudinalData?.diaryEntries || [],
    reviews: longitudinalData?.reviews || [],
    nextReviewDate: longitudinalData?.nextReviewDate || ''
  };

  const phq9Apps = assessment.phq9Data?.applications || [];
  const latestPhq9Score = phq9Apps.length ? phq9Apps[phq9Apps.length - 1].totalScore : undefined;

  // New review form
  const [revDate, setRevDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [revPhase, setRevPhase] = useState<FollowUpReviewEntry['phase']>('acompanhamento_inicial');
  const [revSafety, setRevSafety] = useState(true);
  const [revAdherence, setRevAdherence] = useState('');
  const [revProgress, setRevProgress] = useState('');
  const [revAdjustments, setRevAdjustments] = useState('');

  // New brief diary entry
  const [diaryDate, setDiaryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [moodScore, setMoodScore] = useState(5);
  const [energyScore, setEnergyScore] = useState(5);
  const [sleepHours, setSleepHours] = useState('');
  const [activities, setActivities] = useState('');

  const handleAddReview = () => {
    const entry: FollowUpReviewEntry = {
      id: `rev_${Date.now()}`,
      date: revDate,
      phase: revPhase,
      phq9ScoreSnapshot: latestPhq9Score,
      safetyReviewed: revSafety,
      adherenceAndSideEffects: revAdherence,
      functionalProgress: revProgress,
      clinicalAdjustments: revAdjustments
    };
    onUpdate({
      ...data,
      reviews: [entry, ...data.reviews],
      completedAt: new Date().toISOString()
    });
    setRevAdherence('');
    setRevProgress('');
    setRevAdjustments('');
  };

  const handleAddDiary = () => {
    const entry: BriefDiaryEntry = {
      id: `diary_${Date.now()}`,
      date: diaryDate,
      moodScore,
      energyScore,
      sleepHours,
      activitiesAndContext: activities,
      medicationAdherence: ''
    };
    onUpdate({
      ...data,
      diaryEntries: [entry, ...data.diaryEntries],
      completedAt: new Date().toISOString()
    });
    setSleepHours('');
    setActivities('');
  };

  const inputCls =
    'w-full rounded-lg bg-white/[0.03] border border-border-subtle px-2.5 py-1.5 text-xs text-text-main focus:outline-none focus:border-indigo-400';

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-text-main flex items-center gap-2">
            <TrendingUp size={18} className="text-emerald-400" />
            8. Acompanhamento Longitudinal, Metas & Diário Breve
          </h2>
          <p className="text-xs text-text-dim mt-0.5">
            Evolução quinzenal do PHQ-9, revisões clínicas de segurança/adesão e registro breve de humor, sono e atividades (sem sobrecarregar o paciente com fadiga).
          </p>
        </div>
        <button
          onClick={onNextStage}
          className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0"
        >
          <span>Ir para Documentação CFP</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Curva Longitudinal PHQ-9 (SVG determinístico) */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400">
            Trajetória Longitudinal — PHQ-9 ({phq9Apps.length} medição(ões))
          </h3>
          <div className="flex items-center gap-2 text-xs text-text-dim">
            <Calendar size={13} />
            <span>Próxima revisão sugerida:</span>
            <input
              type="date"
              value={data.nextReviewDate || ''}
              onChange={e => onUpdate({ ...data, nextReviewDate: e.target.value })}
              className="rounded-md bg-white/5 border border-border-subtle px-2 py-0.5 text-xs text-text-main"
            />
          </div>
        </div>

        {phq9Apps.length === 0 ? (
          <p className="text-xs text-text-dim py-6 text-center">
            Aplique o PHQ-9 para iniciar o gráfico de evolução longitudinal.
          </p>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 640 190" className="w-full max-w-2xl h-44 mx-auto">
              {/* Linhas de referência (5, 10, 15, 20, 27) */}
              {[0, 5, 10, 15, 20, 27].map(val => {
                const y = 160 - (val / 27) * 140;
                return (
                  <g key={val}>
                    <line x1="40" y1={y} x2="620" y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                    <text x="32" y={y + 3} fontSize="10" fill="#94a3b8" textAnchor="end">{val}</text>
                  </g>
                );
              })}

              {/* Linha de tendência */}
              {phq9Apps.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#818cf8"
                  strokeWidth="2.5"
                  points={phq9Apps
                    .map((app, i) => {
                      const x = 60 + (i / (phq9Apps.length - 1)) * 540;
                      const y = 160 - (app.totalScore / 27) * 140;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
              )}

              {/* Pontos */}
              {phq9Apps.map((app, i) => {
                const x = phq9Apps.length === 1 ? 330 : 60 + (i / (phq9Apps.length - 1)) * 540;
                const y = 160 - (app.totalScore / 27) * 140;
                return (
                  <g key={app.id}>
                    <circle
                      cx={x}
                      cy={y}
                      r="5"
                      fill={app.item9Positive ? '#f43f5e' : '#6366f1'}
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                    <text x={x} y={y - 10} fontSize="10" fontWeight="bold" fill="#e2e8f0" textAnchor="middle">
                      {app.totalScore}
                    </text>
                    <text x={x} y="178" fontSize="9" fill="#94a3b8" textAnchor="middle">
                      {app.date.slice(5)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Registro de Revisão Periódica */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
        <h3 className="text-xs font-black uppercase tracking-wider text-emerald-400">
          Nova Revisão Clínica de Acompanhamento
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">Data</label>
            <input type="date" className={inputCls} value={revDate} onChange={e => setRevDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">Fase do Percurso</label>
            <select
              value={revPhase}
              onChange={e => setRevPhase(e.target.value as any)}
              className="w-full rounded-lg bg-bg-card border border-border-subtle px-2.5 py-1.5 text-xs text-text-main"
            >
              <option value="entrada">Entrada</option>
              <option value="aprofundamento">Aprofundamento</option>
              <option value="devolutiva">Devolutiva</option>
              <option value="acompanhamento_inicial">Acompanhamento inicial (quinzenal)</option>
              <option value="revisao_periodica">Revisão periódica</option>
              <option value="manutencao_encerramento">Manutenção / Encerramento</option>
            </select>
          </div>
          <div className="flex items-end pb-1">
            <label className="flex items-center gap-2 text-xs text-text-main cursor-pointer">
              <input
                type="checkbox"
                checked={revSafety}
                onChange={e => setRevSafety(e.target.checked)}
                className="accent-emerald-500"
              />
              <span>Segurança clínica revisada nesta sessão</span>
            </label>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">Adesão e efeitos do tratamento</label>
            <input type="text" className={inputCls} value={revAdherence} onChange={e => setRevAdherence(e.target.value)} />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">Progresso funcional e sintomas residuais</label>
            <input type="text" className={inputCls} value={revProgress} onChange={e => setRevProgress(e.target.value)} />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-text-dim mb-1">Ajustes necessários no plano</label>
            <input type="text" className={inputCls} value={revAdjustments} onChange={e => setRevAdjustments(e.target.value)} />
          </div>
        </div>
        <button
          onClick={handleAddReview}
          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer"
        >
          <PlusCircle size={14} /> Registrar Revisão
        </button>

        {data.reviews.length > 0 && (
          <div className="space-y-2 pt-2">
            {data.reviews.map(r => (
              <div key={r.id} className="p-3 rounded-xl bg-white/[0.02] border border-border-subtle flex items-start justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="font-bold text-text-main">
                    {r.date} • <span className="uppercase text-emerald-400">{r.phase.replace('_', ' ')}</span>
                    {r.phq9ScoreSnapshot !== undefined && (
                      <span className="ml-2 text-indigo-300">PHQ-9: {r.phq9ScoreSnapshot}/27</span>
                    )}
                    {r.safetyReviewed && <span className="ml-2 text-emerald-400">✓ Segurança revisada</span>}
                  </div>
                  {r.functionalProgress && <div className="text-text-dim">Evolução: {r.functionalProgress}</div>}
                  {r.clinicalAdjustments && <div className="text-text-dim">Ajustes: {r.clinicalAdjustments}</div>}
                </div>
                <button
                  onClick={() => onUpdate({ ...data, reviews: data.reviews.filter(i => i.id !== r.id) })}
                  className="text-text-dim hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Diário Breve */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-sky-400">
          Diário Breve (Sono, Humor, Energia e Contexto)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <input type="date" className={inputCls} value={diaryDate} onChange={e => setDiaryDate(e.target.value)} />
          <input
            type="number"
            min={0}
            max={10}
            className={inputCls}
            value={moodScore}
            onChange={e => setMoodScore(Number(e.target.value))}
            placeholder="Humor (0–10)"
          />
          <input
            type="number"
            min={0}
            max={10}
            className={inputCls}
            value={energyScore}
            onChange={e => setEnergyScore(Number(e.target.value))}
            placeholder="Energia (0–10)"
          />
          <input
            type="text"
            className={inputCls}
            value={sleepHours}
            onChange={e => setSleepHours(e.target.value)}
            placeholder="Sono (ex.: 6h30)"
          />
          <button
            onClick={handleAddDiary}
            className="px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-black uppercase cursor-pointer"
          >
            + Registro
          </button>
        </div>
        <input
          type="text"
          className={inputCls}
          value={activities}
          onChange={e => setActivities(e.target.value)}
          placeholder="Atividades realizadas e contexto cotidiano relevante..."
        />
        {data.diaryEntries.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {data.diaryEntries.map(d => (
              <div key={d.id} className="p-2.5 rounded-lg bg-white/[0.02] border border-border-subtle flex items-center justify-between text-xs">
                <div>
                  <strong>{d.date}</strong> • Humor: {d.moodScore}/10 • Energia: {d.energyScore}/10 • Sono: {d.sleepHours || '-'}
                  {d.activitiesAndContext && <span className="text-text-dim ml-2">— {d.activitiesAndContext}</span>}
                </div>
                <button
                  onClick={() => onUpdate({ ...data, diaryEntries: data.diaryEntries.filter(i => i.id !== d.id) })}
                  className="text-text-dim hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
