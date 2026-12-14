import React, { useState, Suspense } from 'react';
import {
  CheckCircle2,
  Play,
  BookOpen,
  Sparkles,
  Copy,
  Layers,
  Award,
  ClipboardList,
  ExternalLink
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { INITIAL_TOOLS } from '../BibliotecaAvaliacao/data';
import { Tool, PatientInfo, Report } from '../BibliotecaAvaliacao/types';
import { psicometrikDbWrapper } from '../BibliotecaAvaliacao/lib/psicometrikDbWrapper';
import { HP_TRACK_RESOURCES } from './hpTrackCatalog';
import { getManualWorksheetsForHp, ManualWorksheetDefinition } from './manualWorksheetsCatalog';
import { ManualWorksheetModal } from './ManualWorksheetModal';

const AssessmentWizard = React.lazy(() => import('../BibliotecaAvaliacao/components/AssessmentWizard'));
const AutoesteemExercise = React.lazy(() => import('../ThpTraining/components/AutoesteemExercise'));
const RealismoOtimistaExercise = React.lazy(() => import('../ThpTraining/components/RealismoOtimistaExercise'));
const AutocontroleExercise = React.lazy(() => import('../ThpTraining/components/AutocontroleExercise'));
const SociabilidadeExercise = React.lazy(() => import('../ThpTraining/components/SociabilidadeExercise'));
const SensibilidadeSocialExercise = React.lazy(() => import('../ThpTraining/components/SensibilidadeSocialExercise'));
const HedonismoResponsavelExercise = React.lazy(() => import('../ThpTraining/components/HedonismoResponsavelExercise'));

interface HpToolsTrackPanelProps {
  hpId: string;
  hpName: string;
  patientId?: string;
  patientName: string;
  patientAge?: number;
  userId?: string;
  completedTrackIds: Record<string, boolean>;
  onMarkCompleted: (toolOrWorksheetId: string) => void;
}

export const HpToolsTrackPanel: React.FC<HpToolsTrackPanelProps> = ({
  hpId,
  hpName,
  patientId,
  patientName,
  patientAge = 30,
  userId,
  completedTrackIds,
  onMarkCompleted
}) => {
  const resources = HP_TRACK_RESOURCES[hpId];
  const manualWorksheets = getManualWorksheetsForHp(hpId);

  const [activeWizardTool, setActiveWizardTool] = useState<Tool | null>(null);
  const [activeWorksheet, setActiveWorksheet] = useState<ManualWorksheetDefinition | null>(null);
  const [showThpExercise, setShowThpExercise] = useState(false);

  const linkedToolCards = (resources?.linkedTools || [])
    .map(ref => {
      const tool = INITIAL_TOOLS.find(t => t.id === ref.toolId);
      return tool ? { ref, tool } : null;
    })
    .filter(Boolean) as { ref: { toolId: string; pdpStage: string; clinicalRole: string }; tool: Tool }[];

  const totalTrackItems = linkedToolCards.length + manualWorksheets.length;
  const completedCount = [
    ...linkedToolCards.map(c => c.tool.id),
    ...manualWorksheets.map(w => w.id)
  ].filter(id => completedTrackIds[id]).length;
  const trackPct = totalTrackItems > 0 ? Math.round((completedCount / totalTrackItems) * 100) : 0;

  const prefilledPatient: PatientInfo = {
    name: patientName || 'Paciente',
    age: patientAge,
    gender: 'Masculino',
    clinicalContext: `Em treinamento no Ecossistema THP — ${hpName}`
  };

  const handleSaveWizardReport = async (report: Report) => {
    if (activeWizardTool) {
      onMarkCompleted(activeWizardTool.id);
    }
    if (!patientId) {
      toast.success('Ferramenta concluída na trilha! Selecione um paciente para salvar no prontuário.');
      return;
    }
    try {
      await psicometrikDbWrapper.saveEntry(report, patientId, userId);
      toast.success('Relatório salvo no prontuário e ferramenta marcada como concluída na trilha!');
    } catch (err) {
      console.error('Erro ao salvar relatório da ferramenta na trilha HP:', err);
      toast.error('Erro ao salvar no prontuário.');
    }
  };

  const renderThpExercise = () => {
    const key = resources?.thpExerciseKey;
    if (!key) return null;
    const onAwardXp = (xp: number): void => {
      toast.success(`Exercício concluído! +${xp} XP de maestria em ${hpName}`);
    };
    const thpPatient: any = {
      id: patientId || 'active-patient',
      name: patientName || 'Paciente',
      age: patientAge,
      activeSchemas: [],
      hpScores: {}
    };
    return (
      <Suspense fallback={<div className="p-6 text-center text-xs text-text-muted">Carregando exercício interativo...</div>}>
        {key === 'autoestima' && <AutoesteemExercise onAwardXp={onAwardXp} patient={thpPatient} />}
        {key === 'rro' && <RealismoOtimistaExercise onAwardXp={onAwardXp} patient={thpPatient} />}
        {key === 'autocontrole' && <AutocontroleExercise onAwardXp={onAwardXp} patient={thpPatient} />}
        {key === 'sociabilidade' && <SociabilidadeExercise onAwardXp={onAwardXp} patient={thpPatient} />}
        {key === 'sensibilidade' && <SensibilidadeSocialExercise onAwardXp={onAwardXp} patient={thpPatient} />}
        {key === 'hedonismo' && <HedonismoResponsavelExercise onAwardXp={onAwardXp} patient={thpPatient} />}
      </Suspense>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Banner de Progresso da Trilha de Ferramentas */}
      <div className="p-5 rounded-xl bg-gradient-to-r from-cyan-500/15 via-indigo-500/10 to-emerald-500/10 border border-cyan-500/30 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              Trilha Terapêutica Completa • {hpName}
            </span>
            <h3 className="text-sm md:text-base font-bold text-white mt-1">
              Todas as Ferramentas, Questionários, Gráficos e Fichas Oficiais desta Habilidade
            </h3>
            <p className="text-xs text-text-muted mt-0.5">
              Aplique qualquer instrumento abaixo diretamente dentro do ecossistema. Cada ferramenta possui legenda oficial, cálculo/gráfico, relatório por IA e salvamento automático no prontuário.
            </p>
          </div>
          <div className="text-right bg-black/40 border border-white/10 rounded-xl px-4 py-2">
            <div className="text-[10px] font-mono uppercase text-text-muted">Progresso na Trilha</div>
            <div className="text-lg font-black text-cyan-400 font-mono">{completedCount}/{totalTrackItems} ({trackPct}%)</div>
          </div>
        </div>
        <div className="h-2 bg-black/40 rounded-full overflow-hidden border border-white/10">
          <div className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500" style={{ width: `${trackPct}%` }} />
        </div>
      </div>

      {/* SEÇÃO 1: FICHAS & INSTRUMENTOS OFICIAIS DO ANEXO DO MANUAL THP (F4–F40 + IMF-PR) */}
      {manualWorksheets.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <ClipboardList size={14} /> Instrumentos & Fichas Oficiais do Anexo do Manual THP ({manualWorksheets.length})
            </h4>
            <span className="text-[10px] text-text-muted">Com legenda, gráfico ao vivo, relatório IA e impressão</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {manualWorksheets.map(ws => {
              const done = !!completedTrackIds[ws.id];
              return (
                <div
                  key={ws.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-all ${
                    done ? 'bg-emerald-500/[0.05] border-emerald-500/35' : 'bg-white/[0.02] border-white/10 hover:border-amber-500/40'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        {ws.code}
                      </span>
                      {done ? (
                        <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 size={12} /> Aplicada
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-text-dim">Disponível</span>
                      )}
                    </div>
                    <h5 className="text-xs font-bold text-white">{ws.title}</h5>
                    <p className="text-[11px] text-text-muted leading-snug">{ws.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveWorksheet(ws)}
                    className="w-full py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Play size={13} /> Abrir Instrumento Interativo
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SEÇÃO 2: TODAS AS FERRAMENTAS INTEGRADO-CLÍNICAS DO CORTEX PARA ESTA HP */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Layers size={14} /> Ferramentas Terapêuticas Integradas da Trilha ({linkedToolCards.length})
          </h4>
          <span className="text-[10px] text-text-muted">Abre a ferramenta completa com relatório IA e salva no prontuário</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {linkedToolCards.map(({ ref, tool }) => {
            const done = !!completedTrackIds[tool.id];
            return (
              <div
                key={tool.id}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-all ${
                  done ? 'bg-emerald-500/[0.05] border-emerald-500/35' : 'bg-white/[0.02] border-white/10 hover:border-cyan-500/40'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                        {tool.code}
                      </span>
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-white/5 text-text-muted border border-white/10">
                        Etapa: {ref.pdpStage}
                      </span>
                    </div>
                    {done ? (
                      <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 size={12} /> Aplicada
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-text-dim">{tool.duration}</span>
                    )}
                  </div>
                  <h5 className="text-xs font-bold text-white">{tool.title}</h5>
                  <p className="text-[11px] text-text-muted leading-snug">{ref.clinicalRole}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveWizardTool(tool)}
                  className="w-full py-2 px-3 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-500/35 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <ExternalLink size={13} /> Abrir Ferramenta Completa
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* SEÇÃO 3: EXERCÍCIO INTERATIVO THP EMBUTIDO */}
      {resources?.thpExerciseKey && (
        <div className="p-5 rounded-xl bg-white/[0.02] border border-purple-500/30 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                <Award size={14} /> Simulador Interativo de Treino Deliberado ({hpName})
              </h4>
              <p className="text-[11px] text-text-muted mt-0.5">
                Prática interativa gamificada para consolidar a habilidade em sessão com o paciente.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowThpExercise(s => !s)}
              className="px-3 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 text-xs font-bold cursor-pointer"
            >
              {showThpExercise ? 'Ocultar Simulador' : 'Iniciar Exercício Interativo'}
            </button>
          </div>
          {showThpExercise && <div className="pt-2">{renderThpExercise()}</div>}
        </div>
      )}

      {/* SEÇÃO 4: PROTOCOLOS, TABELAS E SCRIPTS EXPANDIDOS DO MANUAL THP */}
      {resources && resources.expandedProtocols.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <BookOpen size={14} /> Protocolos, Quadros Clínicos & Scripts Oficiais do Manual ({hpName})
          </h4>
          <div className="grid grid-cols-1 gap-4">
            {resources.expandedProtocols.map((proto, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mr-2">
                      {proto.category}
                    </span>
                    <span className="text-xs font-bold text-white">{proto.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`${proto.title}\n${proto.items.join('\n')}`);
                      toast.success('Protocolo copiado!');
                    }}
                    className="text-[10px] text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Copy size={11} /> Copiar Protocolo
                  </button>
                </div>
                <p className="text-[11px] text-text-muted">{proto.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                  {proto.items.map((line, lIdx) => (
                    <div key={lIdx} className="p-2.5 rounded-lg bg-black/35 border border-white/[0.06] text-[11px] text-text-main leading-relaxed">
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: ASSESSMENT WIZARD REAL (FERRAMENTA COMPLETA DO CORTEX) */}
      {activeWizardTool && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm">
          <Suspense
            fallback={
              <div className="h-full flex items-center justify-center text-white text-sm font-bold gap-2">
                <Sparkles className="animate-spin text-cyan-400" size={18} /> Carregando ferramenta clínica...
              </div>
            }
          >
            <AssessmentWizard
              tool={activeWizardTool}
              prefilledPatient={prefilledPatient}
              isMaximized={true}
              onSaveReport={handleSaveWizardReport}
              onClose={() => setActiveWizardTool(null)}
            />
          </Suspense>
        </div>
      )}

      {/* MODAL: FICHA INTERATIVA OFICIAL DO MANUAL THP (F4–F40 + IMF-PR) */}
      {activeWorksheet && (
        <ManualWorksheetModal
          worksheet={activeWorksheet}
          hpId={hpId}
          hpName={hpName}
          patientId={patientId}
          patientName={patientName}
          onCompleted={(wsId) => onMarkCompleted(wsId)}
          onClose={() => setActiveWorksheet(null)}
        />
      )}
    </div>
  );
};
