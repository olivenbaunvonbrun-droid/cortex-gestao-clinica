import React, { useState, useMemo } from 'react';
import {
  X,
  Sparkles,
  Save,
  Printer,
  Zap,
  Plus,
  Trash2,
  Check,
  BarChart3,
  Info,
  Loader2
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { toast } from 'react-hot-toast';
import { ManualWorksheetDefinition } from './manualWorksheetsCatalog';
import { generateHpTrainingFeedback } from '../../services/geminiService';
import { db } from '../../lib/db';

interface ManualWorksheetModalProps {
  worksheet: ManualWorksheetDefinition;
  hpId: string;
  hpName: string;
  patientId?: string;
  patientName: string;
  onCompleted: (worksheetId: string) => void;
  onClose: () => void;
}

const PIE_COLORS = ['#06b6d4', '#f59e0b', '#10b981', '#a855f7', '#f43f5e', '#3b82f6', '#eab308'];

export const ManualWorksheetModal: React.FC<ManualWorksheetModalProps> = ({
  worksheet,
  hpId,
  hpName,
  patientId,
  patientName,
  onCompleted,
  onClose
}) => {
  // Engine 1: scale_inventory
  const [scaleValues, setScaleValues] = useState<Record<string, number>>({});

  // Engine 2: pie_reattribution
  const [factors, setFactors] = useState<{ label: string; weight: number }[]>(
    worksheet.defaultFactors || [
      { label: 'Minha parcela real', weight: 25 },
      { label: 'Fatores externos / contexto', weight: 75 }
    ]
  );
  const [eventTitle, setEventTitle] = useState('');
  const [newFactorLabel, setNewFactorLabel] = useState('');

  // Engine 3: quadrant_matrix
  const [quadrantItems, setQuadrantItems] = useState<Record<string, string[]>>({});
  const [quadrantDrafts, setQuadrantDrafts] = useState<Record<string, string>>({});

  // Engine 4: weekly_tracker
  const [trackerGrid, setTrackerGrid] = useState<Record<string, boolean>>({});

  // Engine 5: structured_script
  const [scriptValues, setScriptValues] = useState<Record<string, string>>({});

  // AI Report
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState('');

  // Quantitative chart data
  const chartData: { name: string; valor: number }[] = useMemo(() => {
    if (worksheet.engine === 'scale_inventory' && worksheet.scaleItems) {
      const grouped: Record<string, { sum: number; count: number }> = {};
      worksheet.scaleItems.forEach(item => {
        const val = scaleValues[item.id];
        if (val !== undefined) {
          const g = item.group || 'Geral';
          grouped[g] = grouped[g] || { sum: 0, count: 0 };
          grouped[g].sum += val;
          grouped[g].count += 1;
        }
      });
      return Object.entries(grouped).map(([name, st]) => ({
        name,
        valor: Number((st.sum / st.count).toFixed(2))
      }));
    }

    if (worksheet.engine === 'quadrant_matrix' && worksheet.quadrants) {
      return worksheet.quadrants.map(q => ({
        name: q.title.replace(/^\d+\.\s*/, '').slice(0, 16),
        valor: (quadrantItems[q.key] || []).length
      }));
    }

    if (worksheet.engine === 'weekly_tracker' && worksheet.trackerRows && worksheet.trackerCols) {
      return worksheet.trackerCols.map(col => {
        let count = 0;
        worksheet.trackerRows!.forEach((_row, rIdx) => {
          if (trackerGrid[`${rIdx}_${col}`]) count++;
        });
        return { name: col, valor: count };
      });
    }

    return [];
  }, [worksheet, scaleValues, quadrantItems, trackerGrid]);

  const totalPieWeight = useMemo(
    () => factors.reduce((acc, f) => acc + Math.max(0, f.weight), 0) || 1,
    [factors]
  );

  const pieData = useMemo(
    () =>
      factors.map(f => ({
        name: f.label,
        value: Math.round((Math.max(0, f.weight) / totalPieWeight) * 100)
      })),
    [factors, totalPieWeight]
  );

  // Build structured clinical text for AI & Prontuário
  const buildSummaryText = () => {
    const lines: string[] = [
      `FERRAMENTA OFICIAL DO MANUAL THP: ${worksheet.code} — ${worksheet.title}`,
      `Habilidade Psicológica: ${hpName} | Paciente: ${patientName}`,
      `Legenda: ${worksheet.legend}`,
      ''
    ];

    if (worksheet.engine === 'scale_inventory' && worksheet.scaleItems) {
      worksheet.scaleItems.forEach(item => {
        const val = scaleValues[item.id];
        const opt = worksheet.scaleOptions?.find(o => o.value === val);
        lines.push(`- [${item.group || 'Item'}] ${item.text} => ${opt ? opt.fullLabel : 'Não respondido'}`);
      });
    } else if (worksheet.engine === 'pie_reattribution') {
      lines.push(`Evento analisado: ${eventTitle || 'Não especificado'}`);
      pieData.forEach(p => lines.push(`- ${p.name}: ${p.value}%`));
    } else if (worksheet.engine === 'quadrant_matrix' && worksheet.quadrants) {
      worksheet.quadrants.forEach(q => {
        const list = quadrantItems[q.key] || [];
        lines.push(`- ${q.title} (${list.length} itens): ${list.length > 0 ? list.join('; ') : 'Nenhum'}`);
      });
    } else if (worksheet.engine === 'weekly_tracker' && worksheet.trackerRows && worksheet.trackerCols) {
      worksheet.trackerRows.forEach((row, rIdx) => {
        const days = worksheet.trackerCols!.filter(col => trackerGrid[`${rIdx}_${col}`]);
        lines.push(`- ${row}: ${days.length}x na semana (${days.join(', ') || 'nenhum dia'})`);
      });
    } else if (worksheet.engine === 'structured_script' && worksheet.scriptFields) {
      worksheet.scriptFields.forEach(f => {
        lines.push(`- ${f.label}: ${scriptValues[f.key] || 'Não preenchido'}`);
      });
    }

    return lines.join('\n');
  };

  // Simulate realistic data
  const handleSimulate = () => {
    if (worksheet.engine === 'scale_inventory' && worksheet.scaleItems && worksheet.scaleOptions) {
      const sim: Record<string, number> = {};
      worksheet.scaleItems.forEach((item, idx) => {
        const opt = worksheet.scaleOptions![idx % worksheet.scaleOptions!.length];
        sim[item.id] = opt.value;
      });
      setScaleValues(sim);
    } else if (worksheet.engine === 'pie_reattribution') {
      setEventTitle('Atraso na entrega de um projeto em equipe');
      setFactors([
        { label: 'Minha parcela real (organização inicial)', weight: 20 },
        { label: 'Mudança de escopo solicitada de última hora', weight: 35 },
        { label: 'Dependência de aprovação externa atrasada', weight: 30 },
        { label: 'Imprevistos operacionais da semana', weight: 15 }
      ]);
    } else if (worksheet.engine === 'quadrant_matrix' && worksheet.quadrants) {
      const sim: Record<string, string[]> = {};
      worksheet.quadrants.forEach((q, idx) => {
        sim[q.key] = [`Exemplo clínico prático #1 em ${q.title}`, ...(idx % 2 === 0 ? [`Exemplo #2 em ${q.title}`] : [])];
      });
      setQuadrantItems(sim);
    } else if (worksheet.engine === 'weekly_tracker' && worksheet.trackerRows && worksheet.trackerCols) {
      const sim: Record<string, boolean> = {};
      worksheet.trackerRows.forEach((_, rIdx) => {
        worksheet.trackerCols!.forEach((col, cIdx) => {
          if ((rIdx + cIdx) % 3 === 0) sim[`${rIdx}_${col}`] = true;
        });
      });
      setTrackerGrid(sim);
    } else if (worksheet.engine === 'structured_script' && worksheet.scriptFields) {
      const sim: Record<string, string> = {};
      worksheet.scriptFields.forEach(f => {
        sim[f.key] = f.placeholder.replace(/^Ex:\s*/i, '');
      });
      setScriptValues(sim);
    }
    toast.success(`Simulação preenchida em ${worksheet.code}!`);
  };

  const handleGenerateAi = async () => {
    setAiLoading(true);
    try {
      const summary = buildSummaryText();
      const res = await generateHpTrainingFeedback({
        hpId,
        hpName,
        patientName,
        exerciseTitle: `${worksheet.code} — ${worksheet.title}`,
        userContext: summary,
        mode: 'feedback'
      });
      setAiReport(res);
      toast.success('Relatório clínico via IA gerado com sucesso!');
    } catch (err: any) {
      toast.error('Erro ao gerar relatório IA: ' + (err.message || err));
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveToProntuario = async () => {
    onCompleted(worksheet.id);
    if (!patientId) {
      toast.success(`${worksheet.code} marcada como concluída na trilha!`);
      return;
    }
    try {
      const activePatient = await db.pacientes.get(patientId);
      if (activePatient) {
        const plainAi = aiReport ? `\n\nPARECER CLÍNICO IA:\n${aiReport.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()}` : '';
        const novaEvolucao = {
          id: `evolucao_ws_${worksheet.id}_${Date.now()}`,
          data: new Date().toISOString(),
          tipo: 'evolucao' as const,
          titulo: `THP ${worksheet.code}: ${worksheet.title}`,
          conteudo: buildSummaryText() + plainAi,
          tags: ['THP', hpName, worksheet.code]
        };
        await db.pacientes.update(patientId, {
          evolucoes: [novaEvolucao, ...(activePatient.evolucoes || [])],
          updatedAt: new Date().toISOString()
        });
        toast.success(`${worksheet.code} salva no Prontuário e marcada como concluída na trilha!`);
      }
    } catch (err: any) {
      toast.error('Erro ao salvar no prontuário: ' + (err.message || err));
    }
  };

  const handlePrint = () => {
    const win = window.open('', '_blank');
    if (!win) {
      toast.error('Permita pop-ups para imprimir.');
      return;
    }
    const text = buildSummaryText().replace(/\n/g, '<br/>');
    win.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/><title>${worksheet.code} — ${worksheet.title}</title>
      <style>body{font-family:system-ui,sans-serif;padding:28px;color:#1e293b;line-height:1.55;} h1{font-size:18px;margin-bottom:4px;} .box{border:1px solid #cbd5e1;border-radius:8px;padding:14px;background:#f8fafc;margin-top:14px;font-size:12px;} .ai{border:1px solid #0284c7;background:#f0f9ff;padding:14px;border-radius:8px;margin-top:14px;font-size:12px;}</style>
      </head><body><h1>${worksheet.code} — ${worksheet.title}</h1><div style="font-size:12px;color:#475569;">Paciente: <b>${patientName}</b> • HP: <b>${hpName}</b></div>
      <div class="box">${text}</div>${aiReport ? `<div class="ai"><strong>Relatório Clínico IA</strong>${aiReport}</div>` : ''}</body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 300);
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 md:p-6">
      <div className="bg-[#0d1117] border border-white/15 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-cyan-600/20 via-indigo-600/15 to-transparent border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              {worksheet.code} • Manual THP (Poubel & Rodrigues)
            </span>
            <h3 className="text-sm md:text-base font-bold text-white mt-1">{worksheet.title}</h3>
            <p className="text-[11px] text-text-muted">{worksheet.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={handleSimulate} className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1 cursor-pointer">
              <Zap size={13} /> Simular
            </button>
            <button onClick={handleGenerateAi} disabled={aiLoading} className="px-2.5 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50">
              {aiLoading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} Relatório IA
            </button>
            <button onClick={handleSaveToProntuario} className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1 cursor-pointer">
              <Save size={13} /> Salvar
            </button>
            <button onClick={handlePrint} className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold flex items-center gap-1 cursor-pointer">
              <Printer size={13} /> Imprimir
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg text-text-muted hover:text-white hover:bg-white/10 cursor-pointer">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Legend Strip */}
        <div className="px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/20 text-[11px] text-amber-200 flex items-center gap-2 shrink-0">
          <Info size={14} className="text-amber-400 shrink-0" />
          <span><strong>Legenda Oficial:</strong> {worksheet.legend}</span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          {/* ENGINE 1: SCALE INVENTORY */}
          {worksheet.engine === 'scale_inventory' && worksheet.scaleItems && worksheet.scaleOptions && (
            <div className="space-y-3">
              {worksheet.scaleItems.map((item, idx) => {
                const current = scaleValues[item.id];
                return (
                  <div key={item.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="text-xs text-text-main">
                      <span className="text-cyan-400 font-mono font-bold mr-1.5">{idx + 1}.</span>
                      {item.group && <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-white/10 text-text-muted mr-1.5">{item.group}</span>}
                      <span>{item.text}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {worksheet.scaleOptions!.map(opt => (
                        <button
                          key={opt.value}
                          type="button"
                          title={opt.fullLabel}
                          onClick={() => setScaleValues(prev => ({ ...prev, [item.id]: opt.value }))}
                          className={`min-w-[34px] px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                            current === opt.value
                              ? 'bg-cyan-500 text-black border-cyan-400 shadow-sm'
                              : 'bg-black/40 text-text-muted border-white/10 hover:text-white'
                          }`}
                        >
                          {opt.shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ENGINE 2: PIE REATTRIBUTION */}
          {worksheet.engine === 'pie_reattribution' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-text-muted">Evento / Situação Analisada:</label>
                  <input
                    type="text"
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder="Ex: Conflito na equipe, atraso de entrega ou erro cometido..."
                    className="w-full mt-1 p-2.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white"
                  />
                </div>
                <div className="space-y-2.5">
                  {factors.map((f, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-black/35 border border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{f.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-cyan-400">{pieData[idx]?.value || 0}%</span>
                          {factors.length > 2 && (
                            <button onClick={() => setFactors(prev => prev.filter((_, i) => i !== idx))} className="text-text-muted hover:text-rose-400 cursor-pointer">
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={f.weight}
                        onChange={(e) => {
                          const w = Number(e.target.value);
                          setFactors(prev => prev.map((it, i) => (i === idx ? { ...it, weight: w } : it)));
                        }}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newFactorLabel}
                    onChange={(e) => setNewFactorLabel(e.target.value)}
                    placeholder="Adicionar outro fator contribuinte..."
                    className="flex-1 p-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white"
                  />
                  <button
                    onClick={() => {
                      if (!newFactorLabel.trim()) return;
                      setFactors(prev => [...prev, { label: newFactorLabel.trim(), weight: 20 }]);
                      setNewFactorLabel('');
                    }}
                    className="px-3 py-2 rounded-lg bg-cyan-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} /> Fator
                  </button>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-black/35 border border-white/10 h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={95} label={({ value }) => `${value}%`}>
                      {pieData.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ENGINE 3: QUADRANT MATRIX */}
          {worksheet.engine === 'quadrant_matrix' && worksheet.quadrants && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {worksheet.quadrants.map(q => {
                const list = quadrantItems[q.key] || [];
                const draft = quadrantDrafts[q.key] || '';
                return (
                  <div key={q.key} className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2.5 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-white">{q.title}</h4>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-cyan-300">{list.length}</span>
                      </div>
                      <p className="text-[10px] text-text-muted">{q.hint}</p>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        {list.map((txt, i) => (
                          <div key={i} className="p-2 rounded-lg bg-black/40 border border-white/10 text-[11px] text-text-main flex items-start justify-between gap-2">
                            <span>• {txt}</span>
                            <button
                              onClick={() => setQuadrantItems(prev => ({ ...prev, [q.key]: list.filter((_, idx) => idx !== i) }))}
                              className="text-text-muted hover:text-rose-400 shrink-0 cursor-pointer"
                            >
                              <X size={11} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-1.5 pt-2 border-t border-white/5">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setQuadrantDrafts(prev => ({ ...prev, [q.key]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && draft.trim()) {
                            setQuadrantItems(prev => ({ ...prev, [q.key]: [...list, draft.trim()] }));
                            setQuadrantDrafts(prev => ({ ...prev, [q.key]: '' }));
                          }
                        }}
                        placeholder="Adicionar item..."
                        className="flex-1 p-1.5 bg-black/50 border border-white/10 rounded-lg text-[11px] text-white"
                      />
                      <button
                        onClick={() => {
                          if (!draft.trim()) return;
                          setQuadrantItems(prev => ({ ...prev, [q.key]: [...list, draft.trim()] }));
                          setQuadrantDrafts(prev => ({ ...prev, [q.key]: '' }));
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-cyan-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ENGINE 4: WEEKLY TRACKER */}
          {worksheet.engine === 'weekly_tracker' && worksheet.trackerRows && worksheet.trackerCols && (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-black/50 text-[10px] uppercase text-text-muted border-b border-white/10">
                    <th className="p-2.5 text-left">Comportamento / Ação Alvo</th>
                    {worksheet.trackerCols.map(col => (
                      <th key={col} className="p-2 text-center w-12">{col}</th>
                    ))}
                    <th className="p-2 text-center w-14 text-cyan-400">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {worksheet.trackerRows.map((row, rIdx) => {
                    const rowCount = worksheet.trackerCols!.filter(col => trackerGrid[`${rIdx}_${col}`]).length;
                    return (
                      <tr key={rIdx} className="border-b border-white/[0.06] hover:bg-white/[0.02]">
                        <td className="p-2.5 text-text-main font-medium">{row}</td>
                        {worksheet.trackerCols!.map(col => {
                          const key = `${rIdx}_${col}`;
                          const active = !!trackerGrid[key];
                          return (
                            <td key={col} className="p-1.5 text-center">
                              <button
                                type="button"
                                onClick={() => setTrackerGrid(prev => ({ ...prev, [key]: !active }))}
                                className={`w-7 h-7 rounded-lg border flex items-center justify-center mx-auto cursor-pointer transition-all ${
                                  active ? 'bg-emerald-500 text-black border-emerald-400' : 'bg-black/40 border-white/10 text-transparent hover:border-white/30'
                                }`}
                              >
                                <Check size={14} strokeWidth={3} />
                              </button>
                            </td>
                          );
                        })}
                        <td className="p-2 text-center font-mono font-bold text-cyan-400">{rowCount}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* ENGINE 5: STRUCTURED SCRIPT */}
          {worksheet.engine === 'structured_script' && worksheet.scriptFields && (
            <div className="space-y-4">
              {worksheet.scriptIntro && (
                <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-xs text-cyan-100 italic leading-relaxed">
                  {worksheet.scriptIntro}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {worksheet.scriptFields.map(f => (
                  <div key={f.key} className="space-y-1.5">
                    <label className="text-xs font-bold text-text-main block">{f.label}</label>
                    <textarea
                      rows={3}
                      value={scriptValues[f.key] || ''}
                      onChange={(e) => setScriptValues(prev => ({ ...prev, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-xs text-white resize-none focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LIVE CHART FOR SCALE / QUADRANT / TRACKER */}
          {chartData.length > 0 && worksheet.engine !== 'pie_reattribution' && (
            <div className="p-4 rounded-xl bg-black/35 border border-white/10 space-y-2">
              <div className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
                <BarChart3 size={14} /> Gráfico Quantitativo em Tempo Real
              </div>
              <div className="h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', fontSize: '11px' }} />
                    <Bar
                      dataKey="valor"
                      name={worksheet.engine === 'scale_inventory' ? 'Média' : worksheet.engine === 'quadrant_matrix' ? 'Itens' : 'Práticas'}
                      fill="#06b6d4"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* AI REPORT DISPLAY */}
          {aiReport && (
            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                <Sparkles size={14} /> Relatório Clínico via IA ({worksheet.code})
              </div>
              <div className="text-xs text-text-main leading-relaxed space-y-2 select-text" dangerouslySetInnerHTML={{ __html: aiReport }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
