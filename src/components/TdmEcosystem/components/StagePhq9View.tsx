import React, { useState } from 'react';
import { Phq9Data, Phq9Application, Phq9FunctionalDifficulty } from '../types';
import { PHQ9_QUESTIONS, PHQ9_OPTIONS, PHQ9_FUNCTIONAL_OPTIONS } from '../data/phq9Data';
import { scorePhq9 } from '../lib/scoring';
import {
  ClipboardCheck,
  AlertTriangle,
  PlusCircle,
  Trash2,
  ShieldAlert,
  ArrowRight,
  Calendar
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface StagePhq9ViewProps {
  phq9Data?: Phq9Data;
  psychologistName: string;
  onUpdate: (data: Phq9Data) => void;
  onTriggerSafetyAlert: (source: string, summary: string) => void;
  onOpenSafetyStage: () => void;
  onNextStage: () => void;
}

export default function StagePhq9View({
  phq9Data,
  psychologistName,
  onUpdate,
  onTriggerSafetyAlert,
  onOpenSafetyStage,
  onNextStage
}: StagePhq9ViewProps) {
  const applications = phq9Data?.applications || [];
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [modality, setModality] = useState<'presencial' | 'remoto' | 'autoaplicado'>('remoto');
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [functionalDifficulty, setFunctionalDifficulty] = useState<Phq9FunctionalDifficulty>('');
  const [notes, setNotes] = useState('');

  const live = scorePhq9(answers);

  const handleSaveApplication = () => {
    if (live.answeredCount < 9) {
      toast.error(`Responda todos os 9 itens do PHQ-9 (${live.answeredCount}/9 preenchidos).`);
      return;
    }

    const app: Phq9Application = {
      id: `phq9_${Date.now()}`,
      date,
      modality,
      responsible: psychologistName || 'Psicólogo(a)',
      answers: { ...answers },
      functionalDifficulty,
      phq2Score: live.phq2Score,
      totalScore: live.totalScore,
      intensityBand: live.intensityBand,
      item9Positive: live.item9Positive,
      notes: notes.trim() || undefined
    };

    const nextApps = [...applications, app];
    onUpdate({
      applications: nextApps,
      latestApplicationId: app.id,
      completedAt: new Date().toISOString()
    });

    if (app.item9Positive) {
      onTriggerSafetyAlert(
        'PHQ-9 Item 9',
        `Resposta positiva (${answers[9]}/3) ao item 9 em ${date}. Requer avaliação clínica humana direta e C-SSRS.`
      );
      toast.error('Item 9 positivo! Alerta de revisão humana registrado no Módulo de Segurança.', { duration: 5000 });
    } else {
      toast.success(`PHQ-9 salvo: ${app.totalScore}/27 (${app.intensityBand}).`);
    }

    setAnswers({});
    setFunctionalDifficulty('');
    setNotes('');
  };

  const handleDeleteApp = (id: string) => {
    const nextApps = applications.filter(a => a.id !== id);
    onUpdate({
      applications: nextApps,
      latestApplicationId: nextApps[nextApps.length - 1]?.id,
      completedAt: nextApps.length > 0 ? new Date().toISOString() : undefined
    });
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-text-main flex items-center gap-2">
            <ClipboardCheck size={18} className="text-indigo-400" />
            2. PHQ-9 (Questionário sobre a Saúde do/a Paciente — Versão Brasil)
          </h2>
          <p className="text-xs text-text-dim mt-0.5">
            Medida principal de intensidade de sintomas depressivos e acompanhamento quinzenal (Pfizer Inc., 2005). Não equivale automaticamente a diagnóstico.
          </p>
        </div>
        <button
          onClick={onNextStage}
          className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0"
        >
          <span>Ir para Entrevista DSM-5-TR</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Formulário Nova Aplicação */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-dim mb-1">Data</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="rounded-lg bg-white/5 border border-border-subtle px-2.5 py-1.5 text-xs text-text-main"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-dim mb-1">Modalidade</label>
              <select
                value={modality}
                onChange={e => setModality(e.target.value as any)}
                className="rounded-lg bg-bg-card border border-border-subtle px-2.5 py-1.5 text-xs text-text-main"
              >
                <option value="remoto">Atendimento Remoto</option>
                <option value="presencial">Presencial</option>
                <option value="autoaplicado">Autoaplicado</option>
              </select>
            </div>
          </div>

          {/* Placar determinístico ao vivo */}
          <div className="flex items-center gap-4 bg-white/[0.03] border border-white/10 rounded-xl px-4 py-2">
            <div>
              <span className="text-[10px] uppercase font-bold text-text-dim block">PHQ-2 (Itens 1–2)</span>
              <span className="text-sm font-black text-sky-400">{live.phq2Score} / 6</span>
            </div>
            <div className="h-7 w-px bg-border-subtle" />
            <div>
              <span className="text-[10px] uppercase font-bold text-text-dim block">Intensidade PHQ-9</span>
              <span className="text-sm font-black text-indigo-400">
                {live.totalScore} / 27 — {live.intensityBand}
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs font-bold text-text-main bg-white/[0.03] p-3 rounded-xl border border-white/[0.06]">
          Durante as últimas 2 semanas, com que frequência você foi incomodado/a por qualquer um dos problemas abaixo?
        </p>

        <div className="space-y-3">
          {PHQ9_QUESTIONS.map(q => {
            const val = answers[q.id];
            const isItem9Pos = q.isSuicideItem && typeof val === 'number' && val > 0;
            return (
              <div
                key={q.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  isItem9Pos
                    ? 'bg-rose-500/10 border-rose-500/40'
                    : 'bg-white/[0.02] border-border-subtle'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex-1">
                    <div className="text-xs font-semibold text-text-main">
                      <span className="font-black text-indigo-400 mr-1.5">{q.id}.</span>
                      {q.text}
                    </div>
                    <span className="text-[10px] text-text-dim">{q.dsmCriterionRef}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 shrink-0">
                    {PHQ9_OPTIONS.map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setAnswers(prev => ({ ...prev, [q.id]: opt.value }))}
                        className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer text-center ${
                          val === opt.value
                            ? q.isSuicideItem && opt.value > 0
                              ? 'bg-rose-500 text-white border-rose-400'
                              : 'bg-indigo-500 text-white border-indigo-400'
                            : 'bg-white/[0.03] text-text-dim border-white/10 hover:bg-white/10'
                        }`}
                      >
                        <div className="text-xs font-black">{opt.value}</div>
                        <div className="text-[9px] leading-tight hidden sm:block">{opt.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {isItem9Pos && (
                  <div className="mt-3 p-2.5 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] text-rose-200 font-semibold">
                      <AlertTriangle size={14} className="text-rose-400 shrink-0" />
                      <span>
                        Item 9 positivo gera necessidade de avaliação humana direta (não confirma intenção suicida sozinho).
                      </span>
                    </div>
                    <button
                      onClick={onOpenSafetyStage}
                      className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-black uppercase cursor-pointer shrink-0 flex items-center gap-1"
                    >
                      <ShieldAlert size={12} /> C-SSRS
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Item funcional complementar oficial do PHQ-9 */}
        <div className="p-4 rounded-xl bg-white/[0.03] border border-border-subtle space-y-2.5">
          <div className="text-xs font-bold text-text-main">
            Se você assinalou qualquer um dos problemas, indique o grau de dificuldade que os mesmos lhe causaram para
            realizar seu trabalho, tomar conta das coisas em casa ou para se relacionar com as pessoas:
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PHQ9_FUNCTIONAL_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => setFunctionalDifficulty(opt.value)}
                className={`py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                  functionalDifficulty === opt.value
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-white/[0.02] text-text-dim border-white/10 hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Observações clínicas desta aplicação (opcional)..."
            className="flex-1 rounded-xl bg-white/[0.03] border border-border-subtle px-3 py-2 text-xs text-text-main"
          />
          <button
            onClick={handleSaveApplication}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle size={15} /> Registrar Aplicação PHQ-9 ({live.answeredCount}/9)
          </button>
        </div>
      </div>

      {/* Histórico de Aplicações PHQ-9 */}
      {applications.length > 0 && (
        <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400 flex items-center gap-2">
            <Calendar size={14} /> Histórico de Aplicações PHQ-9 ({applications.length})
          </h3>
          <div className="space-y-2">
            {[...applications].reverse().map(app => (
              <div
                key={app.id}
                className="p-3 rounded-xl bg-white/[0.02] border border-border-subtle flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-text-main">
                    <span>{app.date}</span>
                    <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300">
                      PHQ-9: {app.totalScore}/27 ({app.intensityBand})
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-white/5 text-text-dim text-[10px]">
                      PHQ-2: {app.phq2Score}/6
                    </span>
                    {app.item9Positive && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 text-[10px] font-black">
                        Item 9: {app.answers[9]}/3
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-text-dim">
                    Modalidade: {app.modality} • Dificuldade funcional: {app.functionalDifficulty || 'Não informada'}
                    {app.notes ? ` • Obs.: ${app.notes}` : ''}
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteApp(app.id)}
                  className="p-1.5 rounded-lg text-text-dim hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  title="Remover registro"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
