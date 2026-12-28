import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { cn } from '../../../lib/utils';
import { RidEntry } from '../types';
import { storage } from '../lib/storage';
import { dbWrapper as registroDbWrapper } from '../../RegistroAtendimento/lib/registroDbWrapper';
import { AttendanceRecord } from '../../RegistroAtendimento/types';

interface BatchRidGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  patientName: string;
  patientAge: string;
  userId?: string;
  existingRids: RidEntry[];
  onBatchComplete: (updatedHistory: RidEntry[]) => void;
}

type ItemRunStatus = 'idle' | 'extracting' | 'analyzing' | 'saved' | 'error';

function cleanHtml(html?: string): string {
  if (!html) return '';
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDateBr(dateStr?: string): string {
  if (!dateStr) return 'Sem data';
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    const [y, m, d] = dateStr.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
  return dateStr;
}

function splitCleanTags(arr?: any): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .flatMap((v) => String(v || '').split(/[,;]+/))
    .map((s) => s.trim())
    .filter(Boolean);
}

export const BatchRidGeneratorModal: React.FC<BatchRidGeneratorModalProps> = ({
  isOpen,
  onClose,
  patientId,
  patientName,
  patientAge,
  userId,
  existingRids,
  onBatchComplete,
}) => {
  const [sessions, setSessions] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [allowReconvert, setAllowReconvert] = useState(false);
  const [includeAiAnalysis, setIncludeAiAnalysis] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressIndex, setProgressIndex] = useState(0);
  const [progressTotal, setProgressTotal] = useState(0);
  const [itemStatusMap, setItemStatusMap] = useState<Record<string, { status: ItemRunStatus; message?: string }>>({});

  // Map converted session IDs & codes from existing RIDs to prevent duplicates
  const convertedMap = useMemo(() => {
    const byId = new Map<string, RidEntry>();
    const byCode = new Map<string, RidEntry>();
    existingRids.forEach((rid) => {
      if (rid.sourceSessionId) byId.set(String(rid.sourceSessionId), rid);
      if (rid.sourceSessionCode) byCode.set(String(rid.sourceSessionCode), rid);
    });
    return { byId, byCode };
  }, [existingRids]);

  const getLinkedRid = (session: AttendanceRecord): RidEntry | undefined => {
    if (convertedMap.byId.has(String(session.id))) {
      return convertedMap.byId.get(String(session.id));
    }
    const code = session.fields?.codigoRegistro;
    if (code && convertedMap.byCode.has(String(code))) {
      return convertedMap.byCode.get(String(code));
    }
    return undefined;
  };

  const loadSessions = async () => {
    if (!patientId) return;
    setIsLoading(true);
    try {
      const list = await registroDbWrapper.getHistory(patientId);
      setSessions(list || []);
      // Auto-select all pending (not yet converted) sessions
      const pendingIds = (list || [])
        .filter((s) => !getLinkedRid(s))
        .map((s) => String(s.id));
      setSelectedIds(pendingIds);
      setItemStatusMap({});
    } catch (err) {
      console.error('Erro ao carregar registros de atendimento para lote RID:', err);
      toast.error('Erro ao carregar registros de atendimento.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && patientId) {
      loadSessions();
    }
  }, [isOpen, patientId]);

  if (!isOpen) return null;

  const pendingSessions = sessions.filter((s) => !getLinkedRid(s));
  const convertedSessions = sessions.filter((s) => Boolean(getLinkedRid(s)));

  const toggleSelect = (id: string, isConverted: boolean) => {
    if (isConverted && !allowReconvert) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllPending = () => {
    setSelectedIds(pendingSessions.map((s) => String(s.id)));
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleRunBatch = async () => {
    const targets = sessions.filter((s) => selectedIds.includes(String(s.id)));
    if (targets.length === 0) {
      toast.error('Selecione pelo menos um Registro de Atendimento para converter em RID.');
      return;
    }

    setIsProcessing(true);
    setProgressIndex(0);
    setProgressTotal(targets.length);

    let successCount = 0;
    let errorCount = 0;
    let latestHistory: RidEntry[] = existingRids;

    try {
      const { extractRidFromText } = await import('../../../services/geminiService');
      const { analyzeRid } = await import('../services/geminiService');

      for (let i = 0; i < targets.length; i++) {
        const session = targets[i];
        const sid = String(session.id);
        setProgressIndex(i + 1);
        setItemStatusMap((prev) => ({ ...prev, [sid]: { status: 'extracting', message: 'Extraindo campos do RID...' } }));

        try {
          const f = session.fields || ({} as any);
          const sessionContent = [
            `SESSÃO CLÍNICA: Nº ${f.numeroSessao || 'N/A'} - Data: ${formatDateBr(f.dataAtendimento)} - Cód: ${f.codigoRegistro || sid}`,
            `Paciente: ${f.nomeCliente || patientName || ''}`,
            f.motivoConsulta ? `Motivo / Queixa: ${cleanHtml(f.motivoConsulta)}` : '',
            f.relatoCliente ? `Relato da Sessão: ${cleanHtml(f.relatoCliente)}` : '',
            f.sinteseClinica ? `Síntese Clínica: ${cleanHtml(f.sinteseClinica)}` : '',
            f.intervencoes ? `Intervenções Clínicas: ${cleanHtml(f.intervencoes)}` : '',
            f.observacoes ? `Observações Semiológicas: ${cleanHtml(f.observacoes)}` : '',
            f.insights ? `Insights Emergentes: ${cleanHtml(f.insights)}` : '',
            f.percepcaoCliente ? `Percepção do Paciente: ${cleanHtml(f.percepcaoCliente)}` : '',
            f.tarefas ? `Tarefas Intersessão: ${cleanHtml(f.tarefas)}` : '',
            f.planejamento ? `Planejamento: ${cleanHtml(f.planejamento)}` : '',
          ]
            .filter(Boolean)
            .join('\n');

          if (sessionContent.length < 25) {
            throw new Error('Registro sem conteúdo clínico suficiente.');
          }

          const extracted = await extractRidFromText(sessionContent);

          const sessionDateIso = f.dataAtendimento && /^\d{4}-\d{2}-\d{2}/.test(f.dataAtendimento)
            ? f.dataAtendimento.slice(0, 10)
            : new Date().toISOString().split('T')[0];

          const emocaoObj = {
            name: extracted.emocao?.name || 'Ansiedade',
            intensity: typeof extracted.emocao?.intensity === 'number' ? extracted.emocao.intensity : 60,
          };

          const sessionLabel = `Sessão ${f.numeroSessao ? `#${f.numeroSessao}` : ''} • ${formatDateBr(f.dataAtendimento)}`.trim();

          let analysisText = '';
          if (includeAiAnalysis) {
            setItemStatusMap((prev) => ({
              ...prev,
              [sid]: { status: 'analyzing', message: 'Gerando relatório clínico IA do RID...' },
            }));
            try {
              const tempEntry: RidEntry = {
                id: String(Date.now() + i),
                date: sessionDateIso,
                patientName,
                patientAge,
                situacao: extracted.situacao || cleanHtml(f.motivoConsulta) || 'Situação relatada em sessão',
                estressores: splitCleanTags((extracted as any).estressores),
                necessidade: splitCleanTags(extracted.necessidade),
                esquema: splitCleanTags(extracted.esquema),
                pensamento: extracted.pensamento || '',
                emocao: emocaoObj,
                emocoes: [emocaoObj],
                comportamento: extracted.comportamento || '',
                consequenciasCurtoPrazo: extracted.consequenciasCurtoPrazo || '',
                consequenciasLongoPrazo: extracted.consequenciasLongoPrazo || '',
              };
              analysisText = await analyzeRid(tempEntry);
            } catch (aiErr) {
              console.warn('Falha ao gerar análise IA do RID em lote, salvando campos extraídos:', aiErr);
            }
          }

          const newRid: RidEntry = {
            id: String(Date.now() + i * 10),
            date: sessionDateIso,
            patientName,
            patientAge,
            situacao: extracted.situacao || cleanHtml(f.motivoConsulta) || 'Situação relatada em sessão',
            estressores: splitCleanTags((extracted as any).estressores),
            necessidade: splitCleanTags(extracted.necessidade),
            esquema: splitCleanTags(extracted.esquema),
            pensamento: extracted.pensamento || '',
            emocao: emocaoObj,
            emocoes: [emocaoObj],
            comportamento: extracted.comportamento || '',
            consequenciasCurtoPrazo: extracted.consequenciasCurtoPrazo || '',
            consequenciasLongoPrazo: extracted.consequenciasLongoPrazo || '',
            analysis: analysisText || undefined,
            sourceSessionId: sid,
            sourceSessionCode: f.codigoRegistro || undefined,
            sourceSessionLabel: sessionLabel,
          };

          latestHistory = await storage.saveEntry(newRid, patientId, userId);
          successCount++;
          setItemStatusMap((prev) => ({ ...prev, [sid]: { status: 'saved', message: 'RID criado e salvo!' } }));
        } catch (err: any) {
          errorCount++;
          setItemStatusMap((prev) => ({
            ...prev,
            [sid]: { status: 'error', message: err?.message || 'Erro ao processar sessão' },
          }));
        }
      }

      onBatchComplete(latestHistory);
      if (successCount > 0) {
        toast.success(
          `${successCount} RID(s) gerado(s) em lote e salvo(s) no prontuário!${errorCount > 0 ? ` (${errorCount} falha(s))` : ''}`
        );
      } else if (errorCount > 0) {
        toast.error(`Não foi possível converter as sessões selecionadas (${errorCount} erro(s)).`);
      }
      // Uncheck successfully saved ones
      setSelectedIds((prev) => prev.filter((id) => itemStatusMap[id]?.status !== 'saved'));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-text">
      <div className="w-full max-w-3xl max-h-[88vh] bg-bg-card border border-border-subtle rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-bg-sidebar/80 border-b border-border-subtle flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/35 flex items-center justify-center text-primary shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black uppercase tracking-wider text-text-main truncate">
                Gerar RIDs em Lote via Registros de Atendimento
              </h2>
              <p className="text-[11px] text-text-dim truncate">
                Paciente: <strong className="text-text-main">{patientName}</strong> • {pendingSessions.length} pendente(s) • {convertedSessions.length} já convertido(s)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="p-2 rounded-xl text-text-dim hover:text-text-main hover:bg-bg-card transition-colors disabled:opacity-40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls Bar */}
        <div className="px-6 py-3 bg-bg-deep/60 border-b border-border-subtle flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleSelectAllPending}
              disabled={isProcessing || pendingSessions.length === 0}
              className="px-3 py-1.5 rounded-lg bg-primary/15 hover:bg-primary/25 border border-primary/30 text-[10px] font-black uppercase tracking-wider text-primary transition-colors disabled:opacity-40 cursor-pointer"
            >
              Selecionar Pendentes ({pendingSessions.length})
            </button>
            <button
              type="button"
              onClick={handleClearSelection}
              disabled={isProcessing || selectedIds.length === 0}
              className="px-3 py-1.5 rounded-lg bg-bg-card hover:bg-bg-sidebar border border-border-subtle text-[10px] font-bold uppercase tracking-wider text-text-dim transition-colors disabled:opacity-40 cursor-pointer"
            >
              Limpar Seleção
            </button>
            <button
              type="button"
              onClick={loadSessions}
              disabled={isProcessing || isLoading}
              className="p-1.5 rounded-lg bg-bg-card hover:bg-bg-sidebar border border-border-subtle text-text-dim hover:text-text-main transition-colors cursor-pointer"
              title="Atualizar lista de registros"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', isLoading && 'animate-spin')} />
            </button>
          </div>

          <div className="flex items-center gap-4 flex-wrap text-[11px]">
            <label className="flex items-center gap-1.5 cursor-pointer text-text-main font-semibold">
              <input
                type="checkbox"
                checked={includeAiAnalysis}
                onChange={(e) => setIncludeAiAnalysis(e.target.checked)}
                disabled={isProcessing}
                className="rounded accent-primary"
              />
              Incluir análise IA em cada RID
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer text-text-dim hover:text-text-main">
              <input
                type="checkbox"
                checked={allowReconvert}
                onChange={(e) => setAllowReconvert(e.target.checked)}
                disabled={isProcessing}
                className="rounded accent-amber-500"
              />
              Permitir reconverter já convertidos
            </label>
          </div>
        </div>

        {/* Progress Banner when running */}
        {isProcessing && (
          <div className="px-6 py-3 bg-primary/10 border-b border-primary/25 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 text-xs font-bold text-primary">
              <Loader2 className="w-4 h-4 animate-spin" />
              Processando {progressIndex} de {progressTotal} registro(s)...
            </div>
            <div className="w-40 h-2 rounded-full bg-bg-deep overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progressTotal > 0 ? Math.round((progressIndex / progressTotal) * 100) : 0}%` }}
              />
            </div>
          </div>
        )}

        {/* Session List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2.5 bg-bg-deep">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-text-dim flex flex-col items-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              Carregando Registros de Atendimento...
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-14 text-center border border-dashed border-border-subtle rounded-2xl bg-bg-card/40 space-y-2">
              <Clock className="w-7 h-7 text-text-dim mx-auto opacity-50" />
              <p className="text-xs font-bold text-text-main">Nenhum Registro de Atendimento encontrado</p>
              <p className="text-[11px] text-text-dim max-w-sm mx-auto">
                Salve relatórios na ferramenta <strong>Registro de Atendimento</strong> para este paciente para poder convertê-los em RIDs em lote aqui.
              </p>
            </div>
          ) : (
            sessions.map((session) => {
              const sid = String(session.id);
              const f = session.fields || ({} as any);
              const linkedRid = getLinkedRid(session);
              const isConverted = Boolean(linkedRid);
              const isChecked = selectedIds.includes(sid);
              const runState = itemStatusMap[sid];
              const preview = cleanHtml(f.relatoCliente || f.motivoConsulta || f.sinteseClinica || '');

              return (
                <label
                  key={sid}
                  className={cn(
                    'p-4 rounded-2xl border flex items-start gap-3 transition-all',
                    isConverted && !allowReconvert
                      ? 'bg-emerald-950/15 border-emerald-500/25 opacity-75 cursor-not-allowed'
                      : isChecked
                        ? 'bg-primary/10 border-primary/45 cursor-pointer shadow-sm'
                        : 'bg-bg-card/70 border-border-subtle hover:border-primary/30 cursor-pointer'
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    disabled={isProcessing || (isConverted && !allowReconvert)}
                    onChange={() => toggleSelect(sid, isConverted)}
                    className="mt-1 w-4 h-4 rounded accent-primary cursor-pointer disabled:cursor-not-allowed shrink-0"
                  />

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <span className="text-xs font-black text-text-main">
                          Sessão {f.numeroSessao ? `#${f.numeroSessao}` : 'Clínica'}
                        </span>
                        <span className="text-[10px] font-mono text-text-dim">
                          {formatDateBr(f.dataAtendimento)}
                        </span>
                        {f.codigoRegistro && (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-bg-sidebar border border-border-subtle text-text-dim">
                            Cód: {f.codigoRegistro}
                          </span>
                        )}
                      </div>

                      {/* Anti-duplicity / Run status badge */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {runState?.status === 'extracting' || runState?.status === 'analyzing' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            {runState.message}
                          </span>
                        ) : runState?.status === 'saved' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Convertido agora
                          </span>
                        ) : runState?.status === 'error' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/35 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            {runState.message}
                          </span>
                        ) : isConverted ? (
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1"
                            title={`Já convertido em RID (${linkedRid?.date || 'salvo'}) — bloqueado contra duplicidade`}
                          >
                            <ShieldCheck className="w-3 h-3" />
                            Já convertido em RID ({formatDateBr(linkedRid?.date)})
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                            Pendente
                          </span>
                        )}
                      </div>
                    </div>

                    {preview && (
                      <p className="text-[11px] text-text-dim line-clamp-2 leading-relaxed">
                        {preview}
                      </p>
                    )}
                  </div>
                </label>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-bg-sidebar/80 border-t border-border-subtle flex items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-text-dim">
            <strong className="text-text-main">{selectedIds.length}</strong> registro(s) selecionado(s) para conversão em lote
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="px-4 py-2 rounded-xl bg-bg-card hover:bg-bg-sidebar border border-border-subtle text-xs font-bold text-text-dim transition-colors disabled:opacity-40 cursor-pointer"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={handleRunBatch}
              disabled={isProcessing || selectedIds.length === 0}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-bg-deep text-xs font-black uppercase tracking-wider transition-all disabled:opacity-40 cursor-pointer shadow-lg"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Gerando ({progressIndex}/{progressTotal})...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Gerar {selectedIds.length} RID(s) em Lote
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
