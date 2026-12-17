import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  GitCompare,
  History,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Minus,
} from 'lucide-react';
import { Report } from '../types';
import { renderMarkdown } from '../utils/markdown';

interface ToolHistoryTabProps {
  toolTitle: string;
  reports: Report[];
  editingReportId: string | null;
  onNewApplication: () => void;
  onEditReport: (report: Report) => void;
  onDeleteReport?: (id: string) => void;
  onBackToForm: () => void;
}

export const ToolHistoryTab: React.FC<ToolHistoryTabProps> = ({
  toolTitle,
  reports,
  editingReportId,
  onNewApplication,
  onEditReport,
  onDeleteReport,
  onBackToForm,
}) => {
  const [viewingReport, setViewingReport] = useState<Report | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareView, setShowCompareView] = useState(false);

  const sortedReports = useMemo(
    () =>
      [...reports].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [reports]
  );

  const toggleCompareId = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedPair = useMemo(() => {
    if (compareIds.length !== 2) return null;
    const a = sortedReports.find((r) => r.id === compareIds[0]);
    const b = sortedReports.find((r) => r.id === compareIds[1]);
    if (!a || !b) return null;
    // Order chronologically: older = Antes, newer = Depois
    return new Date(a.createdAt).getTime() <= new Date(b.createdAt).getTime()
      ? { before: a, after: b }
      : { before: b, after: a };
  }, [compareIds, sortedReports]);

  // 1. COMPARISON VIEW (ANTES x DEPOIS)
  if (showCompareView && comparedPair) {
    const { before, after } = comparedPair;
    const scoreBefore = Number(before.calculatedScores?.score ?? 0);
    const scoreAfter = Number(after.calculatedScores?.score ?? 0);
    const scoreDelta = Number((scoreAfter - scoreBefore).toFixed(1));

    const allSubscaleKeys = Array.from(
      new Set([
        ...Object.keys(before.calculatedScores?.subscales || {}),
        ...Object.keys(after.calculatedScores?.subscales || {}),
      ])
    );

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-800">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold">
              Comparativo Longitudinal • {toolTitle}
            </span>
            <h3 className="text-base font-bold text-white mt-0.5">
              Evolução Antes ({before.evaluationDate}) × Depois ({after.evaluationDate})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowCompareView(false)}
            className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-bold text-gray-200 flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao Histórico
          </button>
        </div>

        {/* Global Score Delta Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-gray-950 border border-gray-800 space-y-1">
            <span className="text-[10px] uppercase font-mono text-gray-400">
              Antes ({before.evaluationDate})
            </span>
            <div className="text-2xl font-black text-gray-200">{scoreBefore} pts</div>
            <div className="text-xs text-gray-400">{before.calculatedScores?.classification}</div>
          </div>

          <div className="p-4 rounded-xl bg-gray-950 border border-cyan-500/40 space-y-1">
            <span className="text-[10px] uppercase font-mono text-cyan-400">
              Depois ({after.evaluationDate})
            </span>
            <div className="text-2xl font-black text-cyan-300">{scoreAfter} pts</div>
            <div className="text-xs text-cyan-200/80">{after.calculatedScores?.classification}</div>
          </div>

          <div className="p-4 rounded-xl bg-gray-950 border border-gray-800 space-y-1">
            <span className="text-[10px] uppercase font-mono text-gray-400">Variação (Δ)</span>
            <div
              className={`text-2xl font-black flex items-center gap-1.5 ${
                scoreDelta > 0
                  ? 'text-emerald-400'
                  : scoreDelta < 0
                    ? 'text-amber-400'
                    : 'text-gray-400'
              }`}
            >
              {scoreDelta > 0 ? (
                <TrendingUp className="w-5 h-5" />
              ) : scoreDelta < 0 ? (
                <TrendingDown className="w-5 h-5" />
              ) : (
                <Minus className="w-5 h-5" />
              )}
              {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta} pts
            </div>
            <div className="text-[11px] text-gray-400">
              Diferença direta entre as duas aplicações
            </div>
          </div>
        </div>

        {/* Subscales Comparison Table */}
        {allSubscaleKeys.length > 0 && (
          <div className="rounded-xl bg-gray-950 border border-gray-800 overflow-hidden">
            <div className="px-4 py-2.5 bg-gray-900/70 border-b border-gray-800 text-xs font-bold uppercase tracking-wider text-gray-300">
              Comparação Detalhada por Subescala / Indicador
            </div>
            <div className="divide-y divide-gray-800/70">
              {allSubscaleKeys.map((key) => {
                const v1 = before.calculatedScores?.subscales?.[key];
                const v2 = after.calculatedScores?.subscales?.[key];
                const n1 = typeof v1 === 'number' ? v1 : Number(v1);
                const n2 = typeof v2 === 'number' ? v2 : Number(v2);
                const hasNumeric = !Number.isNaN(n1) && !Number.isNaN(n2);
                const delta = hasNumeric ? Number((n2 - n1).toFixed(1)) : null;

                return (
                  <div
                    key={key}
                    className="px-4 py-2.5 grid grid-cols-12 items-center gap-2 text-xs"
                  >
                    <span className="col-span-5 text-gray-200 font-semibold truncate" title={key}>
                      {key}
                    </span>
                    <span className="col-span-2 text-right font-mono text-gray-400">
                      {v1 !== undefined ? String(v1) : '—'}
                    </span>
                    <span className="col-span-2 text-right font-mono text-cyan-300 font-bold">
                      {v2 !== undefined ? String(v2) : '—'}
                    </span>
                    <span
                      className={`col-span-3 text-right font-mono font-bold ${
                        delta === null
                          ? 'text-gray-500'
                          : delta > 0
                            ? 'text-emerald-400'
                            : delta < 0
                              ? 'text-amber-400'
                              : 'text-gray-400'
                      }`}
                    >
                      {delta === null ? '—' : delta > 0 ? `+${delta}` : String(delta)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. SINGLE REPORT CONSULTATION VIEW
  if (viewingReport) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-800">
          <div>
            <span className="text-[10px] font-mono uppercase text-cyan-400 font-bold">
              Consulta de Aplicação Salva • {viewingReport.evaluationDate}
            </span>
            <h3 className="text-sm font-bold text-white mt-0.5">
              {viewingReport.calculatedScores?.classification} ({viewingReport.calculatedScores?.score} pts)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEditReport(viewingReport)}
              className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" /> Editar / Reabrir no Formulário
            </button>
            <button
              type="button"
              onClick={() => setViewingReport(null)}
              className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-bold text-gray-300 cursor-pointer"
            >
              Voltar
            </button>
          </div>
        </div>

        {/* Subscales */}
        {viewingReport.calculatedScores?.subscales &&
          Object.keys(viewingReport.calculatedScores.subscales).length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.entries(viewingReport.calculatedScores.subscales).map(([k, v]) => (
                <div
                  key={k}
                  className="px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-between text-xs"
                >
                  <span className="text-gray-400 truncate">{k}</span>
                  <strong className="text-cyan-300 font-mono">{String(v)}</strong>
                </div>
              ))}
            </div>
          )}

        {/* Saved AI Report */}
        <div className="p-5 rounded-xl bg-white text-gray-900 prose prose-sm max-w-none">
          {viewingReport.aiReportText ? (
            renderMarkdown(viewingReport.aiReportText)
          ) : (
            <p className="text-xs text-gray-500 italic">
              Esta aplicação foi salva sem laudo de IA. Clique em &ldquo;Editar / Reabrir no Formulário&rdquo; para gerar o laudo.
            </p>
          )}
        </div>
      </div>
    );
  }

  // 3. HISTORY LIST VIEW
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-800">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-[#00A3FF]" />
            Histórico desta Ferramenta ({sortedReports.length})
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Consulte aplicações anteriores, reabra para editar ou marque 2 registros para comparar evolução Antes × Depois.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {compareIds.length === 2 && (
            <button
              type="button"
              onClick={() => setShowCompareView(true)}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <GitCompare className="w-3.5 h-3.5" /> Comparar Selecionados (2)
            </button>
          )}
          <button
            type="button"
            onClick={onNewApplication}
            className="px-3 py-1.5 rounded-lg bg-[#00A3FF] hover:bg-[#38bcfd] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Nova Aplicação
          </button>
          <button
            type="button"
            onClick={onBackToForm}
            className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-bold text-gray-300 cursor-pointer"
          >
            Voltar à Coleta
          </button>
        </div>
      </div>

      {sortedReports.length === 0 ? (
        <div className="py-14 text-center rounded-2xl bg-gray-950/60 border border-dashed border-gray-800 space-y-2">
          <History className="w-8 h-8 text-gray-600 mx-auto" />
          <p className="text-sm font-bold text-gray-300">Nenhuma aplicação salva ainda para este paciente</p>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            Seu preenchimento atual já é salvo automaticamente como rascunho. Ao finalizar ou salvar no histórico, a aplicação aparecerá aqui para consulta, edição e comparação futura.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sortedReports.map((rep) => {
            const isSelectedForCompare = compareIds.includes(rep.id);
            const isCurrentlyEditing = editingReportId === rep.id;
            return (
              <div
                key={rep.id}
                className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isSelectedForCompare
                    ? 'bg-emerald-500/[0.08] border-emerald-500/45'
                    : isCurrentlyEditing
                      ? 'bg-cyan-500/[0.08] border-cyan-500/45'
                      : 'bg-gray-950/70 border-gray-800 hover:border-gray-700'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  {sortedReports.length >= 2 && (
                    <input
                      type="checkbox"
                      checked={isSelectedForCompare}
                      onChange={() => toggleCompareId(rep.id)}
                      title="Marcar para comparar Antes × Depois"
                      className="mt-1 w-4 h-4 accent-emerald-500 cursor-pointer shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#00A3FF]" />
                        {rep.evaluationDate}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#00A3FF]/15 border border-[#00A3FF]/30 text-[#00A3FF] text-[10px] font-mono font-bold">
                        {rep.calculatedScores?.score ?? 0} pts
                      </span>
                      <span className="text-[11px] font-semibold text-gray-300 truncate">
                        {rep.calculatedScores?.classification}
                      </span>
                      {isCurrentlyEditing && (
                        <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[9px] font-black uppercase">
                          Em edição
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-gray-400">
                      {rep.aiReportText ? (
                        <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Laudo IA salvo
                        </span>
                      ) : (
                        <span>Sem laudo IA</span>
                      )}
                      <span>•</span>
                      <span>
                        {Object.keys(rep.calculatedScores?.subscales || {}).length} indicador(es)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewingReport(rep)}
                    className="px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-bold text-gray-200 flex items-center gap-1 cursor-pointer"
                    title="Consultar resultados e laudo"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#00A3FF]" /> Consultar
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditReport(rep)}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-xs font-bold text-cyan-200 flex items-center gap-1 cursor-pointer"
                    title="Carregar respostas no formulário para editar ou atualizar"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Editar
                  </button>
                  {onDeleteReport && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Excluir permanentemente esta aplicação do histórico?')) {
                          onDeleteReport(rep.id);
                        }
                      }}
                      className="p-1.5 rounded-lg bg-gray-900 hover:bg-rose-500/20 border border-gray-800 hover:border-rose-500/40 text-gray-400 hover:text-rose-300 cursor-pointer"
                      title="Excluir aplicação"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
