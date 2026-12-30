import React, { useState, useEffect } from 'react';
import {
  TdmPsychometricsData,
  Bdi2Application,
  EbadepApplication,
  Gad7Application
} from '../types';
import { BDI2_QUESTIONS } from '../data/bdi2Data';
import { EBADEP_QUESTIONS } from '../data/ebadepData';
import { GAD7_QUESTIONS, GAD7_OPTIONS } from '../data/gad7Data';
import { scoreBdi2, scoreEbadep, scoreGad7 } from '../lib/scoring';
import { Layers, PlusCircle, Trash2, AlertTriangle, ArrowRight } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface StagePsychometricsViewProps {
  patientId?: string;
  psychometricsData?: TdmPsychometricsData;
  onUpdate: (data: TdmPsychometricsData) => void;
  onTriggerSafetyAlert: (source: string, summary: string) => void;
  onNextStage: () => void;
}

export default function StagePsychometricsView({
  patientId = 'default',
  psychometricsData,
  onUpdate,
  onTriggerSafetyAlert,
  onNextStage
}: StagePsychometricsViewProps) {
  const data: TdmPsychometricsData = {
    bdi2Applications: psychometricsData?.bdi2Applications || [],
    ebadepApplications: psychometricsData?.ebadepApplications || [],
    gad7Applications: psychometricsData?.gad7Applications || []
  };

  const draftKey = `cortex_tdm_psy_draft_${patientId || 'default'}`;

  const [tab, setTab] = useState<'bdi2' | 'ebadep' | 'gad7'>('bdi2');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  // BDI-II state (auto-restored from draft)
  const [bdiAnswers, setBdiAnswers] = useState<Record<number, string>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) || '{}');
      return saved.bdiAnswers || {};
    } catch {
      return {};
    }
  });
  // EBADEP-A state (auto-restored from draft)
  const [ebadepAnswers, setEbadepAnswers] = useState<Record<number, number>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) || '{}');
      return saved.ebadepAnswers || {};
    } catch {
      return {};
    }
  });
  const [ebadepPercentil, setEbadepPercentil] = useState('');
  const [ebadepAvaliacaoManual, setEbadepAvaliacaoManual] = useState('');
  // GAD-7 state (auto-restored from draft)
  const [gadAnswers, setGadAnswers] = useState<Record<number, number>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) || '{}');
      return saved.gadAnswers || {};
    } catch {
      return {};
    }
  });

  // Reload drafts when patient changes
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) || '{}');
      setBdiAnswers(saved.bdiAnswers || {});
      setEbadepAnswers(saved.ebadepAnswers || {});
      setGadAnswers(saved.gadAnswers || {});
    } catch {
      setBdiAnswers({});
      setEbadepAnswers({});
      setGadAnswers({});
    }
  }, [draftKey]);

  // Auto-save in-progress answers so switching tabs/stages never loses selections
  useEffect(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify({ bdiAnswers, ebadepAnswers, gadAnswers }));
    } catch {
      // ignore storage errors
    }
  }, [draftKey, bdiAnswers, ebadepAnswers, gadAnswers]);

  const liveBdi = scoreBdi2(bdiAnswers);
  const liveEbadep = scoreEbadep(ebadepAnswers);
  const liveGad = scoreGad7(gadAnswers);

  const saveBdi2 = () => {
    if (liveBdi.answeredCount < 21) {
      toast.error(`Preencha todos os 21 itens do BDI-II (${liveBdi.answeredCount}/21).`);
      return;
    }
    const app: Bdi2Application = {
      id: `bdi2_${Date.now()}`,
      date,
      mode: 'completo',
      modality: 'presencial',
      answers: { ...bdiAnswers },
      totalScore: liveBdi.totalScore,
      intensityBand: liveBdi.intensityBand,
      item9Score: liveBdi.item9Score
    };
    onUpdate({
      ...data,
      bdi2Applications: [...data.bdi2Applications, app],
      completedAt: new Date().toISOString()
    });
    if (app.item9Score > 0) {
      onTriggerSafetyAlert(
        'BDI-II Item 9',
        `Item 9 (Pensamentos ou desejos suicidas) pontuado em ${app.item9Score}/3 em ${date}. Requer revisão clínica humana.`
      );
      toast.error('BDI-II Item 9 positivo! Alerta adicionado ao Módulo de Segurança.');
    } else {
      toast.success(`BDI-II salvo: ${app.totalScore}/63 (${app.intensityBand}).`);
    }
    setBdiAnswers({});
  };

  const saveEbadep = () => {
    if (liveEbadep.answeredCount < 45) {
      toast.error(`Preencha todos os 45 itens da EBADEP-A (${liveEbadep.answeredCount}/45).`);
      return;
    }
    const app: EbadepApplication = {
      id: `ebadep_${Date.now()}`,
      date,
      mode: 'completo',
      modality: 'presencial',
      answers: { ...ebadepAnswers },
      rawScore: liveEbadep.rawScore,
      percentil: ebadepPercentil.trim(),
      avaliacaoManual: ebadepAvaliacaoManual.trim(),
      referenceBand: liveEbadep.referenceBand,
      item29Score: liveEbadep.item29Score
    };
    onUpdate({
      ...data,
      ebadepApplications: [...data.ebadepApplications, app],
      completedAt: new Date().toISOString()
    });
    if (app.item29Score >= 2) {
      onTriggerSafetyAlert(
        'EBADEP-A Item 29',
        `Item 29 (ideação de morte) pontuado em ${app.item29Score}/3 em ${date}. Requer revisão clínica humana.`
      );
      toast.error('EBADEP-A Item 29 elevado! Alerta adicionado ao Módulo de Segurança.');
    } else {
      toast.success(`EBADEP-A salva: escore bruto ${app.rawScore}/135 (${app.referenceBand}).`);
    }
    setEbadepAnswers({});
    setEbadepPercentil('');
    setEbadepAvaliacaoManual('');
  };

  const saveGad7 = () => {
    if (liveGad.answeredCount < 7) {
      toast.error(`Preencha todos os 7 itens do GAD-7 (${liveGad.answeredCount}/7).`);
      return;
    }
    const app: Gad7Application = {
      id: `gad7_${Date.now()}`,
      date,
      modality: 'remoto',
      answers: { ...gadAnswers },
      totalScore: liveGad.totalScore,
      intensityBand: liveGad.intensityBand
    };
    onUpdate({
      ...data,
      gad7Applications: [...data.gad7Applications, app],
      completedAt: new Date().toISOString()
    });
    toast.success(`GAD-7 salvo: ${app.totalScore}/21 (${app.intensityBand}).`);
    setGadAnswers({});
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-text-main flex items-center gap-2">
            <Layers size={18} className="text-violet-400" />
            7. Psicometria Complementar (BDI-II, EBADEP-A e GAD-7)
          </h2>
          <p className="text-xs text-text-dim mt-0.5">
            Instrumentos complementares acionados quando acrescentam informação clínica. Verifique sempre parecer vigente no SATEPSI e modalidade autorizada para BDI-II e EBADEP-A.
          </p>
        </div>
        <button
          onClick={onNextStage}
          className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0"
        >
          <span>Ir para Evolução Longitudinal</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Sub-tabs + Data */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab('bdi2')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              tab === 'bdi2'
                ? 'bg-violet-500 text-white border-violet-400'
                : 'bg-bg-card text-text-dim border-border-subtle'
            }`}
          >
            BDI-II — 21 itens ({data.bdi2Applications.length})
          </button>
          <button
            onClick={() => setTab('ebadep')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              tab === 'ebadep'
                ? 'bg-violet-500 text-white border-violet-400'
                : 'bg-bg-card text-text-dim border-border-subtle'
            }`}
          >
            EBADEP-A — 45 itens ({data.ebadepApplications.length})
          </button>
          <button
            onClick={() => setTab('gad7')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              tab === 'gad7'
                ? 'bg-violet-500 text-white border-violet-400'
                : 'bg-bg-card text-text-dim border-border-subtle'
            }`}
          >
            GAD-7 — Ansiedade ({data.gad7Applications.length})
          </button>
        </div>
        <input
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          className="rounded-lg bg-bg-card border border-border-subtle px-2.5 py-1.5 text-xs text-text-main"
        />
      </div>

      {/* TAB BDI-II */}
      {tab === 'bdi2' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-bg-card border border-border-subtle p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <strong className="text-violet-300">BDI-II (21 grupos — últimas 2 semanas):</strong>{' '}
              <span className="text-text-main font-black">{liveBdi.totalScore} / 63</span>{' '}
              <span className="text-text-dim">({liveBdi.intensityBand}) • {liveBdi.answeredCount}/21 respondidos</span>
            </div>
            <button
              onClick={saveBdi2}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle size={14} /> Salvar BDI-II
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {BDI2_QUESTIONS.map(q => {
              const selected = bdiAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className={`p-3.5 rounded-2xl bg-bg-card border space-y-2 ${
                    q.isSuicideItem && selected && selected !== '0'
                      ? 'border-rose-500/50 bg-rose-500/5'
                      : 'border-border-subtle'
                  }`}
                >
                  <div className="text-xs font-black text-violet-300 flex items-center justify-between">
                    <span>{q.id}. {q.title}</span>
                    {q.isSuicideItem && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">Alerta Segurança</span>
                    )}
                  </div>
                  <div className="space-y-1">
                    {q.options.map(opt => (
                      <button
                        type="button"
                        key={opt.code}
                        onClick={() => setBdiAnswers(prev => ({ ...prev, [q.id]: opt.code }))}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] border cursor-pointer transition-all ${
                          selected === opt.code
                            ? q.isSuicideItem && opt.score > 0
                              ? 'bg-rose-600 text-white border-rose-400 font-bold shadow-sm'
                              : 'bg-violet-600 text-white border-violet-400 font-bold shadow-sm'
                            : 'bg-white/[0.03] text-text-dim border-border-subtle hover:bg-white/10'
                        }`}
                      >
                        <span className="font-mono font-black mr-1.5">{opt.code}</span>
                        {opt.text}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {data.bdi2Applications.length > 0 && (
            <div className="rounded-2xl bg-bg-card border border-border-subtle p-4 space-y-2">
              <h4 className="text-xs font-black uppercase text-violet-400">Histórico BDI-II</h4>
              {data.bdi2Applications.map(app => (
                <div key={app.id} className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.02] border border-border-subtle text-xs">
                  <div>
                    <strong>{app.date}</strong> — Escore: <strong>{app.totalScore}/63</strong> ({app.intensityBand})
                    {app.item9Score > 0 && (
                      <span className="ml-2 text-rose-400 font-bold">• Item 9: {app.item9Score}/3</span>
                    )}
                  </div>
                  <button
                    onClick={() =>
                      onUpdate({ ...data, bdi2Applications: data.bdi2Applications.filter(a => a.id !== app.id) })
                    }
                    className="text-text-dim hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB EBADEP-A */}
      {tab === 'ebadep' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-bg-card border border-border-subtle p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <strong className="text-violet-300">EBADEP-A (45 itens — 0 a 3 por item):</strong>{' '}
              <span className="text-text-main font-black">{liveEbadep.rawScore} / 135</span>{' '}
              <span className="text-text-dim">({liveEbadep.referenceBand}) • {liveEbadep.answeredCount}/45</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={ebadepPercentil}
                onChange={e => setEbadepPercentil(e.target.value)}
                placeholder="Percentil (manual)"
                className="w-32 rounded-lg bg-white/5 border border-border-subtle px-2 py-1.5 text-xs text-text-main"
              />
              <input
                type="text"
                value={ebadepAvaliacaoManual}
                onChange={e => setEbadepAvaliacaoManual(e.target.value)}
                placeholder="Classificação do manual"
                className="w-40 rounded-lg bg-white/5 border border-border-subtle px-2 py-1.5 text-xs text-text-main"
              />
              <button
                onClick={saveEbadep}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle size={14} /> Salvar EBADEP-A
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-bg-card border border-border-subtle p-4 space-y-2">
            {EBADEP_QUESTIONS.map(q => {
              const val = ebadepAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className={`grid grid-cols-1 md:grid-cols-12 items-center gap-2 py-2 border-b border-white/[0.04] last:border-0 ${
                    q.isSuicideItem && typeof val === 'number' && val >= 2 ? 'bg-rose-500/10 px-2 rounded-lg' : ''
                  }`}
                >
                  <div className="md:col-span-4 text-xs text-text-main">
                    <span className="font-mono font-bold text-violet-400 mr-1.5">{q.id}.</span>
                    {q.leftText}
                  </div>
                  <div className="md:col-span-4 flex items-center justify-center gap-2">
                    {[0, 1, 2, 3].map(score => (
                      <button
                        type="button"
                        key={score}
                        onClick={() => setEbadepAnswers(prev => ({ ...prev, [q.id]: score }))}
                        className={`w-9 h-7 rounded-lg text-xs font-black border cursor-pointer transition-all ${
                          val === score
                            ? q.isSuicideItem && score >= 2
                              ? 'bg-rose-600 text-white border-rose-400 shadow-sm'
                              : 'bg-violet-600 text-white border-violet-400 shadow-sm'
                            : 'bg-white/[0.04] text-text-dim border-border-subtle hover:bg-white/10'
                        }`}
                      >
                        ({val === score ? 'X' : score})
                      </button>
                    ))}
                  </div>
                  <div className="md:col-span-4 text-xs text-text-dim md:text-right flex items-center md:justify-end gap-1">
                    {q.isSuicideItem && <AlertTriangle size={12} className="text-rose-400 shrink-0" />}
                    <span>{q.rightText}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {data.ebadepApplications.length > 0 && (
            <div className="rounded-2xl bg-bg-card border border-border-subtle p-4 space-y-2">
              <h4 className="text-xs font-black uppercase text-violet-400">Histórico EBADEP-A</h4>
              {data.ebadepApplications.map(app => (
                <div key={app.id} className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.02] border border-border-subtle text-xs">
                  <div>
                    <strong>{app.date}</strong> — Bruto: <strong>{app.rawScore}/135</strong> ({app.referenceBand})
                    {app.percentil && <span className="ml-2 text-text-dim">• Percentil: {app.percentil}</span>}
                    {app.avaliacaoManual && <span className="ml-2 text-violet-300">• {app.avaliacaoManual}</span>}
                  </div>
                  <button
                    onClick={() =>
                      onUpdate({ ...data, ebadepApplications: data.ebadepApplications.filter(a => a.id !== app.id) })
                    }
                    className="text-text-dim hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB GAD-7 */}
      {tab === 'gad7' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-bg-card border border-border-subtle p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <strong className="text-violet-300">GAD-7 (Sintomas Ansiosos — últimas 2 semanas):</strong>{' '}
              <span className="text-text-main font-black">{liveGad.totalScore} / 21</span>{' '}
              <span className="text-text-dim">({liveGad.intensityBand}) • {liveGad.answeredCount}/7</span>
            </div>
            <button
              onClick={saveGad7}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle size={14} /> Salvar GAD-7
            </button>
          </div>

          <div className="rounded-2xl bg-bg-card border border-border-subtle p-4 space-y-3">
            {GAD7_QUESTIONS.map(q => {
              const val = gadAnswers[q.id];
              return (
                <div key={q.id} className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-2.5 border-b border-white/[0.05] last:border-0">
                  <div className="text-xs font-semibold text-text-main">
                    <span className="font-black text-violet-400 mr-1.5">{q.id}.</span>
                    {q.text}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 shrink-0">
                    {GAD7_OPTIONS.map(opt => (
                      <button
                        type="button"
                        key={opt.value}
                        onClick={() => setGadAnswers(prev => ({ ...prev, [q.id]: opt.value }))}
                        className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border cursor-pointer text-center transition-all ${
                          val === opt.value
                            ? 'bg-violet-600 text-white border-violet-400 shadow-sm'
                            : 'bg-white/[0.04] text-text-dim border-border-subtle hover:bg-white/10'
                        }`}
                      >
                        <div className="text-xs font-black">{opt.value}</div>
                        <div className="text-[9px] hidden sm:block">{opt.label}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {data.gad7Applications.length > 0 && (
            <div className="rounded-2xl bg-bg-card border border-border-subtle p-4 space-y-2">
              <h4 className="text-xs font-black uppercase text-violet-400">Histórico GAD-7</h4>
              {data.gad7Applications.map(app => (
                <div key={app.id} className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.02] border border-border-subtle text-xs">
                  <div>
                    <strong>{app.date}</strong> — GAD-7: <strong>{app.totalScore}/21</strong> ({app.intensityBand})
                  </div>
                  <button
                    onClick={() =>
                      onUpdate({ ...data, gad7Applications: data.gad7Applications.filter(a => a.id !== app.id) })
                    }
                    className="text-text-dim hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
