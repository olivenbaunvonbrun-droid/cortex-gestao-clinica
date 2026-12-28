import React, { useState, useEffect, useRef } from 'react';
import { Search, FileText, User, ChevronRight, Clock, History, Calendar as CalendarIcon, Save, Download, Plus, Sparkles, Trash2, RotateCcw, Folder, Upload, File, MoreHorizontal, Shield, Eye, Edit, X, Maximize2, Wrench, Brain, ClipboardCheck, ClipboardList, Layers, Activity, TrendingUp, FileSpreadsheet, Zap, AlertTriangle, Compass } from 'lucide-react';
import { db, type Patient, type MedicalRecord, type MedicalRecordEntry, logAction, type Attachment } from '../../lib/db';
import { cn, formatDate } from '../../lib/utils';
import { syncService } from '../../lib/syncService';
import { auth } from '../../lib/firebase';
import { inspectMedicalRecordEntryType } from '../../lib/clinicalRecordSafety';
import RichTextEditor from '../RichTextEditor';
import { clinicalInsight } from '../../services/geminiService';
import ConfirmModal from '../ui/ConfirmModal';
import useConfirm from '../../hooks/useConfirm';
import { exportToHtml as exportLinhaVida } from '../LinhaVida/utils/export';
import { exportToHtml as exportDfc } from '../DfcAssistido/utils/export';
import { exportThpToHtml as exportThp } from '../ThpTraining/utils/export';
import { exportToHtml as exportTdah } from '../TdahAsrs18/utils/export';
import { motion, AnimatePresence } from 'motion/react';
import { renderMarkdown } from '../BibliotecaAvaliacao/utils/markdown';
import { SCHEMA_DETAILS, YSQ_QUESTIONS } from '../YsqSmartAi/types';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { IhsResultViewer, YsqResultViewer, RidResultViewer, ThpResultViewer, TdahResultViewer, TdahEcosystemResultViewer, TdmEcosystemResultViewer } from './ResultViewers';
import { PatientEcosystemDashboard, type ClinicalDiagnosisRecord } from './PatientEcosystemDashboard';
import { LastTaskIndicator } from './LastTaskIndicator';

interface RecordsProps {
  preSelectedPatientId?: string | null;
  onClearPreSelection?: () => void;
  onPatientSelected?: (id: string | null) => void;
  openTool?: (toolId: string, patientId?: string | null) => void;
}

export default function Records({ preSelectedPatientId, onClearPreSelection, onPatientSelected, openTool }: RecordsProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [record, setRecord] = useState<MedicalRecord | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [folders, setFolders] = useState<string[]>(['Geral', 'Documentos', 'Exames']);
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('Geral');
  const [newEntry, setNewEntry] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [settings, setSettings] = useState<any>({});
  const [timelineEvents, setTimelineEvents] = useState<any[]>([]);
  const [timelineViewMode, setTimelineViewMode] = useState<'vertical' | 'horizontal'>('vertical');
  const [isTimelineFullscreen, setIsTimelineFullscreen] = useState(false);
  const [activeTab, setActiveTab ] = useState<'ecosystem' | 'evolutions' | 'timeline' | 'documents' | 'treatment' | 'longitudinal'>('ecosystem');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [longitudinalSummary, setLongitudinalSummary] = useState('');
  const [isGeneratingLongitudinal, setIsGeneratingLongitudinal] = useState(false);
  const [treatmentPlan, setTreatmentPlan] = useState<{ goals: { text: string; completed: boolean }[]; notes: string }>({ goals: [], notes: '' });
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  const [editEventContent, setEditEventContent] = useState('');
  const [modalTab, setModalTab] = useState<'simplified' | 'original'>('original');
  const { confirm, isOpen, options, handleConfirm, close } = useConfirm();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const items = await db.settings.toArray();
    const s: any = {};
    items.forEach(item => s[item.key] = item.value);
    setSettings(s);
  };

  const loadTimeline = async (patientId: string) => {
    const appointments = await db.agendamentos
      .where('pacienteId')
      .equals(patientId)
      .toArray();

    const patientRecord = await db.prontuarios.get(patientId);
    const entries = patientRecord?.entradas || [];
    
    // Load Treatment Plan if exists in record
    if (patientRecord?.anamneseData?.treatmentPlan) {
      setTreatmentPlan(patientRecord.anamneseData.treatmentPlan);
    } else {
      setTreatmentPlan({ goals: [], notes: '' });
    }

    const patientAttachments = await db.anexos
      .where('ownerId')
      .equals(patientId)
      .toArray();

    const events: any[] = [];

    // Map entries with safety inspection - preserves raw data without silent fallback
    entries.forEach(e => {
      const candidateType = e.tipo || e.metadata?.type || 'evolucao';
      const inspection = inspectMedicalRecordEntryType(candidateType);

      let type: string = 'evolution';
      let title: string = 'Evolução Clínica';
      let isIncompatible = false;
      let incompatibleBadge = '';

      if (!inspection.isRecognized) {
        type = 'incompativel';
        title = `Registro Clínico [Tipo Incompatível: "${inspection.rawTipo}"]`;
        isIncompatible = true;
        incompatibleBadge = inspection.rawTipo || 'Incompatível';
      } else {
        switch (inspection.effectiveTipo) {
          case 'rid':
            type = 'rid';
            title = 'Registro de Informações Diárias (RID)';
            break;
          case 'ihs':
            type = 'ihs';
            title = 'Inventário de Habilidades Sociais (IHS)';
            break;
          case 'ysq':
            type = 'ysq';
            title = 'Questionário de Esquemas de Young (YSQ)';
            break;
          case 'thp':
            type = 'thp';
            title = 'Treinamento de Habilidade Psicológica (THP)';
            break;
          case 'tdah':
            type = 'tdah';
            title = 'Escala de TDAH em Adultos (ASRS-18)';
            break;
          case 'tdah-ecosystem':
            type = 'tdah-ecosystem';
            title = 'Ecossistema de Avaliação: TDAH em Adultos';
            break;
          case 'tdm-ecosystem':
            type = 'tdm-ecosystem';
            title = 'Ecossistema de Avaliação: Depressão Maior (TDM)';
            break;
          case 'thp-ecosystem':
            type = 'thp-ecosystem';
            title = 'Ecossistema THP — Trilha Terapêutica Integrada';
            break;
          case 'psicometrik': {
            type = 'psicometrik';
            const toolTitle = e.metadata?.psicometrikData?.toolTitle || 'Avaliação Psicometrik';
            title = `Biblioteca Psicometrik - ${toolTitle}`;
            break;
          }
          case 'dfc':
            type = 'dfc';
            title = 'Diagrama de Conceitualização Cognitiva (DFC)';
            break;
          case 'pci':
            type = 'pci';
            title = 'Plano Clínico Integrado (PCI)';
            break;
          case 'registro_atendimento':
            type = 'registro_atendimento';
            title = 'Registro de Atendimento Clínico';
            break;
          case 'linha_vida':
            type = 'linha_vida';
            title = 'Linha da Vida';
            break;
          case 'ihp_pr':
            type = 'ihp_pr';
            title = 'Inventário de Habilidades Psicológicas (IHP)';
            break;
          case 'psidiagnostic':
            type = 'psidiagnostic';
            title = 'Psicodiagnóstico Clínico';
            break;
          case 'agendamento':
            type = 'agendamento';
            title = 'Registro de Agendamento';
            break;
          case 'arquivo':
            type = 'arquivo';
            title = 'Documento / Arquivo Clínico';
            break;
          case 'sistema':
            type = 'sistema';
            title = 'Registro do Sistema';
            break;
          case 'evolucao':
          default:
            type = 'evolution';
            title = 'Evolução Clínica';
            break;
        }
      }

      events.push({
        type,
        timestamp: e.timestamp,
        data: e.data,
        title,
        content: e.textoHtml,
        icon: type === 'evolution' ? 'evolution' : (isIncompatible ? 'alert' : 'document'),
        rawEntry: e,
        isIncompatible,
        incompatibleBadge,
        warning: inspection.warning
      });
    });

    // Map appointments
    appointments.forEach(a => {
      const apptDate = new Date(`${a.data}T${a.hora}`);
      const now = new Date();
      const isPast = apptDate < now;
      const isCompleted = a.status === 'completed';
      
      const statusLabel = isCompleted ? 'Concluído' : (isPast ? 'NÃO CONCLUÍDO' : 'Futuro');
      const statusClass = isCompleted 
        ? 'bg-green-500/10 text-green-500 border-green-500/20' 
        : (isPast ? 'bg-red-500 text-white border-red-400 font-black animate-pulse' : 'bg-primary/10 text-primary border-primary/20');

      events.push({
        type: 'appointment',
        timestamp: apptDate.getTime(),
        data: a.data,
        hora: a.hora,
        title: `Agendamento ${a.tipo === 'online' ? 'Online' : 'Presencial'}`,
        status: statusLabel,
        statusColor: statusClass,
        content: a.obsAgendamento || '',
        icon: 'appointment',
        isAlert: isPast && !isCompleted
      });
    });

    // Map attachments
    patientAttachments.forEach(att => {
      // Assuming attachments don't have a specific timestamp other than generic creation, 
      // but if they had it would be better. For now we use id or push to bottom.
      events.push({
        type: 'attachment',
        timestamp: att.id || Date.now(), // Fallback if no timestamp
        data: 'Arquivo',
        title: `Upload: ${att.nomeArquivo}`,
        content: `Pasta: ${att.folderName || 'Geral'}`,
        icon: 'attachment',
        file: att
      });
    });

     // Sort by timestamp
    events.sort((a, b) => sortOrder === 'desc' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp);
    setTimelineEvents(events);
  };

  const renderTimeline = () => {
    return (
      <>
        {timelineViewMode === 'vertical' ? (
          <div className="relative space-y-8 before:absolute before:left-[11px] before:top-2 before:bottom-0 before:w-[2px] before:bg-bg-sidebar/50 before:rounded-full">
            {timelineEvents.map((event, idx) => (
              <div key={`timeline-v2-${event.timestamp}-${idx}-${event.type}`} className="relative pl-10 animate-in fade-in slide-in-from-left-4 duration-300" style={{ animationDelay: `${idx * 50}ms` }}>
                <div className={cn(
                  "absolute left-0 top-1 w-6 h-6 rounded-lg flex items-center justify-center border shadow-lg z-10 transition-all group-hover:scale-110",
                  event.type === 'evolution' ? "bg-primary text-bg-deep border-primary" :
                  event.type === 'appointment' ? "bg-amber-500/20 text-amber-500 border-amber-500/30" :
                  event.type === 'rid' ? "bg-indigo-500/20 text-indigo-400 border-indigo-500/30" :
                  event.type === 'ihs' ? "bg-[#4dabf7]/20 text-[#4dabf7] border-[#4dabf7]/30" :
                  event.type === 'ysq' ? "bg-purple-500/20 text-purple-400 border-purple-500/30" :
                  event.type === 'thp' ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" :
                  event.type === 'tdah' ? "bg-amber-500/20 text-amber-400 border-amber-500/30" :
                  event.type === 'tdah-ecosystem' ? "bg-gradient-to-br from-amber-500/30 to-amber-600/20 text-amber-300 border-amber-400/40 shadow-amber-500/10" :
                  event.type === 'thp-ecosystem' ? "bg-gradient-to-br from-emerald-500/30 to-cyan-600/20 text-emerald-300 border-emerald-400/40 shadow-emerald-500/10" :
                  event.type === 'psicometrik' ? "bg-[#00A3FF]/20 text-[#00A3FF] border-[#00A3FF]/30" :
                  event.type === 'incompativel' ? "bg-rose-500/20 text-rose-400 border-rose-500/30" :
                  "bg-blue-500/20 text-blue-500 border-blue-500/30"
                )}>
                  {event.type === 'evolution' ? <Clock size={12} /> :
                   event.type === 'appointment' ? <CalendarIcon size={12} /> :
                   event.type === 'tdah' ? <Zap size={12} className="text-amber-400" /> :
                   event.type === 'tdah-ecosystem' ? <Brain size={12} className="text-amber-300 animate-pulse" /> :
                   event.type === 'tdm-ecosystem' ? <Activity size={12} className="text-indigo-400" /> :
                   event.type === 'thp-ecosystem' ? <Compass size={12} className="text-emerald-400" /> :
                   event.type === 'incompativel' ? <AlertTriangle size={12} className="text-rose-400" /> :
                   <File size={12} />}
                </div>

                <div 
                  onClick={() => {
                    if (['evolution', 'attachment', 'rid', 'ihs', 'ysq', 'thp', 'psicometrik', 'tdah', 'tdah-ecosystem', 'tdm-ecosystem', 'thp-ecosystem', 'dfc', 'pci', 'registro_atendimento', 'linha_vida', 'ihp_pr', 'psidiagnostic', 'incompativel'].includes(event.type)) {
                      setSelectedEvent(event);
                      setEditEventContent(event.content || '');
                      setIsEditingEvent(false);
                    }
                  }}
                  className={cn(
                    "bg-bg-sidebar/30 border border-border-subtle rounded-2xl p-6 hover:bg-bg-sidebar/50 transition-all group/card cursor-pointer",
                    event.isAlert && "border-red-500/50 bg-red-500/5 shadow-lg shadow-red-500/5 ring-1 ring-red-500/20",
                    event.isIncompatible && "border-rose-500/40 bg-rose-500/5 ring-1 ring-rose-500/20"
                  )}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-4">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className={cn(
                          "px-2.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest border",
                          event.type === 'evolution' ? "bg-primary/10 text-primary border-primary/20" :
                          event.type === 'appointment' ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                          event.type === 'rid' ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" :
                          event.type === 'ihs' ? "bg-[#4dabf7]/10 text-[#4dabf7] border-[#4dabf7]/20" :
                          event.type === 'ysq' ? "bg-purple-500/10 text-purple-400 border-purple-500/20" :
                          event.type === 'thp' ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                          event.type === 'tdah' ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                          event.type === 'tdah-ecosystem' ? "bg-amber-500/20 text-amber-300 border-amber-500/40 font-black" :
                          event.type === 'tdm-ecosystem' ? "bg-indigo-500/20 text-indigo-300 border-indigo-500/40 font-black" :
                          event.type === 'thp-ecosystem' ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-black" :
                          event.type === 'psicometrik' ? "bg-[#00A3FF]/10 text-[#00A3FF] border-[#00A3FF]/20" :
                          event.type === 'incompativel' ? "bg-rose-500/10 text-rose-400 border-rose-500/20" :
                          "bg-blue-500/10 text-blue-500 border-blue-500/30",
                          event.isAlert && "bg-red-500 text-white border-red-400"
                        )}>
                          {event.type === 'evolution' ? 'Evolução' :
                           event.type === 'appointment' ? 'Agenda' :
                           event.type === 'rid' ? 'RID' :
                           event.type === 'ihs' ? 'IHS' :
                           event.type === 'ysq' ? 'YSQ' :
                           event.type === 'thp' ? 'THP' :
                           event.type === 'tdah' ? 'TDAH ASRS' :
                           event.type === 'tdah-ecosystem' ? 'Ecossistema TDAH' :
                           event.type === 'tdm-ecosystem' ? 'Ecossistema TDM' :
                           event.type === 'thp-ecosystem' ? 'Ecossistema THP' :
                           event.type === 'psicometrik' ? 'PsicoMetrik' :
                           event.type === 'dfc' ? 'DFC' :
                           event.type === 'pci' ? 'PCI' :
                           event.type === 'registro_atendimento' ? 'Registro Atendimento' :
                           event.type === 'linha_vida' ? 'Linha da Vida' :
                           event.type === 'ihp_pr' ? 'IHP' :
                           event.type === 'psidiagnostic' ? 'Psicodiagnóstico' :
                           event.type === 'incompativel' ? `Tipo Incompatível [${event.incompatibleBadge}]` : 'Arquivo'}
                        </span>
                        <h5 className={cn(
                          "text-[11px] font-bold uppercase tracking-widest",
                          event.isAlert ? "text-red-500" : (event.isIncompatible ? "text-rose-400" : "text-text-main")
                        )}>{event.title}</h5>
                      </div>
                      <p className="text-[10px] text-text-dim font-medium uppercase tracking-wider flex items-center gap-2">
                        {event.data} {event.hora && `• ${event.hora}`}
                        {event.status && (
                          <span className={cn(
                            "ml-2 px-2 py-0.5 rounded-md text-[7px] font-black uppercase border",
                            event.statusColor
                          )}>
                            {event.status}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {['evolution', 'attachment', 'rid', 'ihs', 'ysq', 'thp', 'psicometrik', 'tdah', 'tdah-ecosystem', 'tdm-ecosystem', 'thp-ecosystem', 'dfc', 'pci', 'registro_atendimento', 'linha_vida', 'ihp_pr', 'psidiagnostic', 'incompativel'].includes(event.type) && (
                        <div className="flex items-center gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEvent(event);
                              setEditEventContent(event.content || '');
                              setIsEditingEvent(false);
                            }}
                            className="p-1.5 bg-primary/10 text-primary rounded-lg hover:bg-primary hover:text-bg-deep transition-all"
                            title="Visualizar"
                          >
                            <Eye size={11} />
                          </button>
                          {['evolution', 'attachment'].includes(event.type) && (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                if (event.type === 'evolution') {
                                  setSelectedEvent(event);
                                  setEditEventContent(event.content || '');
                                  setIsEditingEvent(true);
                                } else {
                                  triggerEditAttachmentName(event);
                                }
                              }}
                              className="p-1.5 bg-amber-500/10 text-amber-500 rounded-lg hover:bg-amber-500 hover:text-white transition-all"
                              title={event.type === 'evolution' ? "Editar" : "Renomear"}
                            >
                              <Edit size={11} />
                            </button>
                          )}
                          {['evolution', 'attachment'].includes(event.type) && (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                triggerSingleFileImport(event);
                              }}
                              className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg hover:bg-emerald-500 hover:text-bg-deep transition-all"
                              title="Importar / Substituir"
                            >
                              <Upload size={11} />
                            </button>
                          )}
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleExportSingleEvent(event);
                            }}
                            className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg hover:bg-blue-500 hover:text-white transition-all"
                            title="Exportar"
                          >
                            <Download size={11} />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm("Deseja realmente excluir este item?")) {
                                if (event.type === 'attachment') {
                                  handleDeleteAttachment(event.file.id);
                                } else {
                                  handleDeleteEntry(event.timestamp);
                                }
                              }
                            }}
                            className="p-1.5 bg-rose-500/10 text-rose-500 rounded-lg hover:bg-rose-500 hover:text-white transition-all"
                            title="Excluir"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      )}
                      <span className="text-[10px] text-text-dim/40 font-black tabular-nums whitespace-nowrap">
                        {new Date(event.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  {event.isIncompatible && (
                    <div className="mb-3 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] flex items-center gap-2">
                      <AlertTriangle size={14} className="shrink-0 text-rose-400" />
                      <span>Dado preservado integralmente. Identificador clínico não reconhecido: <strong>{event.incompatibleBadge}</strong>. Nenhuma conversão forçada foi aplicada.</span>
                    </div>
                  )}

                  {['evolution', 'incompativel', 'dfc', 'pci', 'registro_atendimento', 'linha_vida', 'ihp_pr', 'psidiagnostic', 'tdah', 'tdah-ecosystem', 'tdm-ecosystem', 'rid', 'ysq', 'ihs', 'thp', 'psicometrik'].includes(event.type) ? (
                    <div className="text-[12px] text-text-main/80 line-clamp-2 record-entry-summary prose prose-invert prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: event.content }} />
                  ) : (
                    <p className="text-[11px] text-text-dim leading-relaxed truncate">{event.content}</p>
                  )}

                  {event.type === 'attachment' && event.file && (
                    <div className="mt-4 p-3 bg-bg-card/50 rounded-xl border border-border-subtle flex items-center justify-between group/file">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                          {event.file.tipoArquivo.includes('image') ? <Upload size={14} /> : <File size={14} />}
                        </div>
                        <span className="text-[10px] font-bold text-text-main uppercase tracking-widest truncate max-w-[200px]">
                          {event.file.nomeArquivo}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={(e) => { e.stopPropagation(); setSelectedEvent(event); }}
                          className="p-2 text-text-dim hover:text-primary transition-colors"
                        >
                          <Eye size={14} />
                        </button>
                        <a href={event.file.conteudoArquivo} download={event.file.nomeArquivo} className="p-2 text-text-dim hover:text-primary transition-colors" onClick={e => e.stopPropagation()}>
                          <Download size={14} />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {timelineEvents.length === 0 && (
              <div className="py-12 text-center bg-bg-sidebar/20 rounded-[2rem] border border-dashed border-border-subtle">
                <p className="text-[10px] font-black text-text-dim uppercase tracking-widest">Nenhuma atividade registrada</p>
              </div>
            )}
          </div>
        ) : (
          <div className="animate-in fade-in zoom-in-95 duration-500">
            <div className="bg-bg-sidebar/10 border border-border-subtle rounded-[2rem] p-4 sm:p-8 overflow-hidden">
              {/* Horizontal timeline track wrapper */}
              <div className="relative overflow-x-auto pb-8 pt-12 px-2 sm:px-4 [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-border-subtle/50 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-primary/50">
                
                {/* Horizontal connecting line */}
                <div className="absolute top-[162px] left-0 right-0 h-[2px] bg-border-subtle/40 rounded-full" style={{ minWidth: `${Math.max(timelineEvents.length * 280, 800)}px` }} />
                
                {/* Connector dots and event boxes */}
                <div className="relative flex gap-12" style={{ width: `${Math.max(timelineEvents.length * 280, 800)}px` }}>
                  {timelineEvents.map((event, idx) => {
                    const isTop = idx % 2 === 0;
                    return (
                      <div key={`timeline-h-${event.timestamp}-${idx}`} className="flex flex-col items-center w-[250px] shrink-0 relative">
                        {/* Event Card (Positioned Top) */}
                        {isTop && (
                          <div 
                            onClick={() => {
                              if (['evolution', 'attachment', 'rid', 'ihs', 'ysq', 'thp', 'psicometrik', 'tdah'].includes(event.type)) {
                                setSelectedEvent(event);
                                setEditEventContent(event.content || '');
                                setIsEditingEvent(false);
                              }
                            }}
                            className={cn(
                              "bg-bg-card border border-border-subtle rounded-2xl p-4 w-full h-[120px] flex flex-col justify-between hover:border-primary/40 hover:-translate-y-1 transition-all cursor-pointer shadow-lg group relative",
                              event.isAlert && "border-red-500/40 bg-red-500/5 shadow-red-500/5"
                            )}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className={cn(
                                  "px-1.5 py-0.5 rounded text-[7px] font-black uppercase tracking-widest border shrink-0",
                                  event.type === 'evolution' ? "bg-primary/10 text-primary border-primary/25" :
                                  event.type === 'appointment' ? "bg-amber-500/10 text-amber-500 border-amber-500/25" :
                                  event.type === 'rid' ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/25" :
                                  event.type === 'ihs' ? "bg-[#4dabf7]/10 text-[#4dabf7] border-[#4dabf7]/25" :
                                  event.type === 'ysq' ? "bg-purple-500/10 text-purple-400 border-purple-500/25" :
                                  event.type === 'thp' ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25" :
                                  event.type === 'tdah' ? "bg-amber-500/10 text-amber-400 border-amber-500/25" :
                                  event.type === 'psicometrik' ? "bg-[#00A3FF]/10 text-[#00A3FF] border-[#00A3FF]/25" :
                                  "bg-blue-500/10 text-blue-500 border-blue-500/25"
                                )}>
                                  {event.type === 'evolution' ? 'Evolução' : 
                                   event.type === 'appointment' ? 'Agenda' : 
                                   event.type === 'rid' ? 'RID' :
                                   event.type === 'ihs' ? 'IHS' :
                                   event.type === 'ysq' ? 'YSQ' :
                                   event.type === 'thp' ? 'THP' :
                                   event.type === 'tdah' ? 'TDAH' :
                                   event.type === 'psicometrik' ? 'PsicoMetrik' : 'Documento'}
                                </span>
                                <span className="text-[8px] font-mono text-text-dim">{event.data}</span>
                              </div>
                              <h5 className="text-[11px] font-medium text-text-main truncate group-hover:text-primary transition-colors">{event.title}</h5>
                            </div>
                            <div className="text-[10px] text-text-dim truncate line-clamp-1 prose prose-invert prose-xs leading-relaxed" dangerouslySetInnerHTML={{ __html: event.content }} />
                          </div>
                        )}
                        
                        {/* Empty space filler for vertical alternation */}
                        {!isTop && <div className="h-[120px] w-full" />}
                        
                        {/* Central Node Indicator */}
                        <div className="my-[20px] relative z-20 flex flex-col items-center">
                          <div className={cn(
                            "w-7 h-7 rounded-full border-4 border-bg-deep flex items-center justify-center shadow-lg transition-transform hover:scale-110",
                            event.type === 'evolution' ? "bg-primary text-bg-deep" :
                            event.type === 'appointment' ? "bg-amber-500 text-bg-deep" :
                            event.type === 'rid' ? "bg-indigo-500 text-white" :
                            event.type === 'ihs' ? "bg-[#4dabf7] text-bg-deep" :
                            event.type === 'ysq' ? "bg-purple-500 text-white" :
                            event.type === 'thp' ? "bg-emerald-500 text-bg-deep" :
                            event.type === 'tdah' ? "bg-amber-500 text-slate-950" :
                            event.type === 'psicometrik' ? "bg-[#00A3FF] text-bg-deep" :
                            "bg-blue-500 text-white"
                          )}>
                            {event.type === 'evolution' ? <Clock size={10} /> :
                             event.type === 'appointment' ? <CalendarIcon size={10} /> :
                             event.type === 'tdah' ? <Zap size={10} className="text-slate-950" /> :
                             <File size={10} />}
                          </div>
                        </div>
                        
                        {/* Event Card (Positioned Bottom) */}
                        {!isTop && (
                          <div 
                            onClick={() => {
                              if (['evolution', 'attachment', 'rid', 'ihs', 'ysq', 'thp', 'psicometrik', 'tdah'].includes(event.type)) {
                                setSelectedEvent(event);
                                setEditEventContent(event.content || '');
                                setIsEditingEvent(false);
                              }
                            }}
                            className={cn(
                              "bg-bg-card border border-border-subtle rounded-2xl p-4 w-full h-[120px] flex flex-col justify-between hover:border-primary/40 hover:translate-y-1 transition-all cursor-pointer shadow-lg group relative",
                              event.isAlert && "border-red-500/40 bg-red-500/5 shadow-red-500/5"
                            )}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className={cn(
                                  "px-1.5 py-0.5 rounded text-[7px] font-black uppercase tracking-widest border shrink-0",
                                  event.type === 'evolution' ? "bg-primary/10 text-primary border-primary/25" :
                                  event.type === 'appointment' ? "bg-amber-500/10 text-amber-500 border-amber-500/25" :
                                  event.type === 'rid' ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/25" :
                                  event.type === 'ihs' ? "bg-[#4dabf7]/10 text-[#4dabf7] border-[#4dabf7]/25" :
                                  event.type === 'ysq' ? "bg-purple-500/10 text-purple-400 border-purple-500/25" :
                                  event.type === 'thp' ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25" :
                                  event.type === 'tdah' ? "bg-amber-500/10 text-amber-400 border-amber-500/25" :
                                  event.type === 'psicometrik' ? "bg-[#00A3FF]/10 text-[#00A3FF] border-[#00A3FF]/25" :
                                  "bg-blue-500/10 text-blue-500 border-blue-500/25"
                                )}>
                                  {event.type === 'evolution' ? 'Evolução' : 
                                   event.type === 'appointment' ? 'Agenda' : 
                                   event.type === 'rid' ? 'RID' :
                                   event.type === 'ihs' ? 'IHS' :
                                   event.type === 'ysq' ? 'YSQ' :
                                   event.type === 'thp' ? 'THP' :
                                   event.type === 'tdah' ? 'TDAH' :
                                   event.type === 'psicometrik' ? 'PsicoMetrik' : 'Documento'}
                                </span>
                                <span className="text-[8px] font-mono text-text-dim">{event.data}</span>
                              </div>
                              <h5 className="text-[11px] font-medium text-text-main truncate group-hover:text-primary transition-colors">{event.title}</h5>
                            </div>
                            <div className="text-[10px] text-text-dim truncate line-clamp-1 prose prose-invert prose-xs leading-relaxed" dangerouslySetInnerHTML={{ __html: event.content }} />
                          </div>
                        )}
                        
                        {/* Empty space filler for vertical alternation */}
                        {isTop && <div className="h-[120px] w-full" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  const generateLongitudinalProfile = async () => {
    if (!selectedPatient || timelineEvents.length === 0) return;
    setIsGeneratingLongitudinal(true);
    try {
      const historyText = timelineEvents
        .map(e => `${e.data} [${e.type}]: ${e.title} - ${e.content}`)
        .join('\n\n');
      
      const aiService = await import('../../services/geminiService');
      const approach = settings.selectedApproach || 'TCC';
      const text = await aiService.generateLongitudinalProfile(historyText, approach);
      setLongitudinalSummary(text);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingLongitudinal(false);
    }
  };

  const handleSaveLongitudinalSummary = async () => {
    if (!selectedPatient || !longitudinalSummary) return;
    try {
      await db.prontuarios.update(selectedPatient.id, { longitudinalProfile: longitudinalSummary });
      const recordUpdate = await db.prontuarios.get(selectedPatient.id);
      if (recordUpdate) {
        setRecord(recordUpdate);
        const firebaseUid = auth.currentUser?.uid;
        if (firebaseUid) {
          await syncService.saveToCloud(firebaseUid, 'prontuarios', recordUpdate);
        }
      }
      
      const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
      logAction(currentUser, `Salvou Perfil Longitudinal: ${selectedPatient.nome}`);
      alert("Perfil Longitudinal salvo com sucesso no prontuário.");
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteLongitudinalSummary = () => {
    confirm({
      title: 'Excluir Perfil Longitudinal',
      message: 'Deseja remover o panorama longitudinal atual? Esta ação limpará a análise gerada pela IA.',
      confirmLabel: 'Limpar Perfil',
      variant: 'danger',
      onConfirm: async () => {
        if (!selectedPatient) return;
        await db.prontuarios.update(selectedPatient.id, { longitudinalProfile: '' });
        setLongitudinalSummary('');
        const recordUpdate = await db.prontuarios.get(selectedPatient.id);
        if (recordUpdate) {
          setRecord(recordUpdate);
          const firebaseUid = auth.currentUser?.uid;
          if (firebaseUid) {
            await syncService.saveToCloud(firebaseUid, 'prontuarios', recordUpdate);
          }
        }
        
        const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
        logAction(currentUser, `Removeu Perfil Longitudinal: ${selectedPatient.nome}`);
      }
    });
  };

  useEffect(() => {
    if (selectedPatient) {
      loadTimeline(selectedPatient.id);
    }
  }, [sortOrder]);
  
  useEffect(() => {
    loadPatients();
  }, [searchTerm]);

  const lastAppliedPreSelectedId = useRef<string | null>(null);

  useEffect(() => {
    if (preSelectedPatientId && patients.length > 0 && preSelectedPatientId !== lastAppliedPreSelectedId.current) {
      const p = patients.find(pat => pat.id === preSelectedPatientId);
      if (p) {
        lastAppliedPreSelectedId.current = preSelectedPatientId;
        handleSelectPatient(p);
      }
    }
  }, [preSelectedPatientId, patients]);

  const loadPatients = async () => {
    const all = await db.pacientes.toArray();
    const filtered = all.filter(p => (p.status !== 'inativo' || p.id === preSelectedPatientId || p.id === selectedPatient?.id) && p.nome.toLowerCase().includes(searchTerm.toLowerCase()));
    setPatients(filtered);
  };

  const handleSelectPatient = async (patient: Patient) => {
    setSelectedPatient(patient);
    if (onPatientSelected) {
      onPatientSelected(patient.id);
    }
    let r = await db.prontuarios.get(patient.id);
    if (!r) {
      r = { pacienteId: patient.id, entradas: [], anamneseData: {} };
      await db.prontuarios.add(r);
      const firebaseUid = auth.currentUser?.uid;
      if (firebaseUid) {
        await syncService.saveToCloud(firebaseUid, 'prontuarios', r);
      }
    }
    setRecord(r);
    setAiAnalysis('');
    setAiError('');
    setLongitudinalSummary(r.longitudinalProfile || '');
    
    // Load attachments
    const patientAttachments = await db.anexos
      .where('ownerId')
      .equals(patient.id)
      .and(a => a.ownerType === 'prontuario')
      .toArray();
    setAttachments(patientAttachments);

    // Collect custom folders from attachments
    const customFolders = Array.from(new Set(patientAttachments.map(a => a.folderName).filter(Boolean))) as string[];
    setFolders(prev => Array.from(new Set([...prev, ...customFolders])));

    // Refresh Timeline
    loadTimeline(patient.id);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !selectedPatient) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      reader.onloadend = async () => {
        const attachment: Attachment = {
          ownerId: selectedPatient.id,
          ownerType: 'prontuario',
          folderName: selectedFolder,
          nomeArquivo: file.name,
          tipoArquivo: file.type,
          conteudoArquivo: reader.result as string
        };
        const id = await db.anexos.add(attachment);
        
        const firebaseUid = auth.currentUser?.uid;
        if (firebaseUid) {
          await syncService.saveToCloud(firebaseUid, 'anexos', { ...attachment, id });
        }
        
        // Refresh
        const updated = await db.anexos
          .where('ownerId')
          .equals(selectedPatient.id)
          .and(a => a.ownerType === 'prontuario')
          .toArray();
        setAttachments(updated);
        loadTimeline(selectedPatient.id);
      };
      reader.readAsDataURL(file);
    }
    
    const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
    logAction(currentUser, `Upload de ${files.length} arquivo(s) para: ${selectedPatient.nome}`);
  };

  const handleAddFolder = () => {
    if (!newFolderName.trim()) return;
    setFolders(prev => [...new Set([...prev, newFolderName.trim()])]);
    setSelectedFolder(newFolderName.trim());
    setNewFolderName('');
  };

  const handleDeleteAttachment = async (id: number) => {
    await db.anexos.delete(id);
    const firebaseUid = auth.currentUser?.uid;
    if (firebaseUid) {
      await syncService.removeFromCloud(firebaseUid, 'anexos', String(id));
    }
    setAttachments(prev => prev.filter(a => a.id !== id));
    if (selectedPatient) {
      loadTimeline(selectedPatient.id);
    }
  };

  const handleOpenInNewTab = (file: Attachment) => {
    if (!file || !file.conteudoArquivo) return;
    try {
      const base64Data = file.conteudoArquivo;
      const mimeType = file.tipoArquivo || 'application/octet-stream';
      
      const parts = base64Data.split(';base64,');
      const raw = window.atob(parts[1] || parts[0]);
      const rawLength = raw.length;
      const uInt8Array = new Uint8Array(rawLength);
      
      for (let i = 0; i < rawLength; ++i) {
        uInt8Array[i] = raw.charCodeAt(i);
      }
      
      const blob = new Blob([uInt8Array], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
    } catch (e) {
      console.error("Erro ao abrir arquivo em nova aba:", e);
      const newTab = window.open();
      if (newTab) {
        newTab.document.write(`<iframe src="${file.conteudoArquivo}" style="border:none; width:100%; height:100%;"></iframe>`);
      }
    }
  };

  const getFolderFiles = (folder: string) => {
    return attachments.filter(a => (a.folderName || 'Geral') === folder);
  };

  const handleAddEntry = async () => {
    if (!newEntry || !selectedPatient || !record) return;

    const entry: MedicalRecordEntry = {
      timestamp: Date.now(),
      data: new Date().toISOString().split('T')[0],
      textoHtml: newEntry
    };

    const updatedEntradas = [entry, ...record.entradas];
    await db.prontuarios.update(selectedPatient.id, { entradas: updatedEntradas });
    
    const updatedRecord = { ...record, entradas: updatedEntradas };
    setRecord(updatedRecord);
    
    const firebaseUid = auth.currentUser?.uid;
    if (firebaseUid) {
      await syncService.saveToCloud(firebaseUid, 'prontuarios', updatedRecord);
    }
    
    setNewEntry('');
    setAiAnalysis('');
    
    loadTimeline(selectedPatient.id);

    const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
    logAction(currentUser, `Nova evolução de prontuário: ${selectedPatient.nome}`);
  };

  const handleUpdateTreatmentPlan = async (newPlan: typeof treatmentPlan) => {
    if (!selectedPatient || !record) return;
    const updatedRecord = {
      ...record,
      anamneseData: {
        ...record.anamneseData,
        treatmentPlan: newPlan
      }
    };
    await db.prontuarios.update(selectedPatient.id, { anamneseData: updatedRecord.anamneseData });
    setRecord(updatedRecord);
    setTreatmentPlan(newPlan);
    
    const firebaseUid = auth.currentUser?.uid;
    if (firebaseUid) {
      await syncService.saveToCloud(firebaseUid, 'prontuarios', updatedRecord);
    }
    
    const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
    logAction(currentUser, `Atualizou plano de tratamento: ${selectedPatient.nome}`);
  };

  const handleSaveClinicalDiagnosis = async (diag: ClinicalDiagnosisRecord) => {
    if (!selectedPatient || !record) return;
    const updatedRecord = {
      ...record,
      anamneseData: {
        ...record.anamneseData,
        clinicalDiagnosis: diag
      }
    };
    await db.prontuarios.update(selectedPatient.id, { anamneseData: updatedRecord.anamneseData });
    setRecord(updatedRecord);

    const firebaseUid = auth.currentUser?.uid;
    if (firebaseUid) {
      await syncService.saveToCloud(firebaseUid, 'prontuarios', updatedRecord);
    }

    const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
    logAction(currentUser, `Atualizou diagnóstico clínico no ecossistema: ${selectedPatient.nome}`);
  };

  const handleDeleteEntry = (timestamp: number) => {
    confirm({
      title: 'Excluir Evolução',
      message: 'Deseja realmente remover esta entrada do histórico? Esta ação é irreversível conforme auditoria clínica.',
      confirmLabel: 'Excluir Registro',
      variant: 'danger',
      onConfirm: async () => {
        if (!selectedPatient || !record) return;
        const updatedEntradas = record.entradas.filter(e => e.timestamp !== timestamp);
        await db.prontuarios.update(selectedPatient.id, { entradas: updatedEntradas });
        
        const updatedRecord = { ...record, entradas: updatedEntradas };
        setRecord(updatedRecord);
        
        const firebaseUid = auth.currentUser?.uid;
        if (firebaseUid) {
          await syncService.saveToCloud(firebaseUid, 'prontuarios', updatedRecord);
        }
        
        const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
        logAction(currentUser, `Removeu entrada de histórico: ${selectedPatient.nome}`);
        
        loadTimeline(selectedPatient.id);
      }
    });
  };

  const handleAnalyzeWithAI = async () => {
    if (!newEntry || !selectedPatient || !record) return;
    
    setIsAiLoading(true);
    setAiError('');
    try {
      const historyText = record.entradas.slice(0, 5).map(e => e.textoHtml).join('\n---\n');
      const analysis = await clinicalInsight(historyText, newEntry);
      setAiAnalysis(analysis);
      
      const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
      logAction(currentUser, `Gerou insight de IA para: ${selectedPatient.nome}`);
    } catch (err: any) {
      setAiError(err.message || 'Erro ao processar análise.');
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSaveEditedEvent = async () => {
    if (!selectedPatient || !record || !selectedEvent) return;

    if (selectedEvent.type === 'evolution') {
      const updatedEntradas = record.entradas.map(e => 
        e.timestamp === selectedEvent.timestamp 
          ? { ...e, textoHtml: editEventContent } 
          : e
      );
      await db.prontuarios.update(selectedPatient.id, { entradas: updatedEntradas });
      
      const updatedRecord = { ...record, entradas: updatedEntradas };
      setRecord(updatedRecord);
      
      const firebaseUid = auth.currentUser?.uid;
      if (firebaseUid) {
        await syncService.saveToCloud(firebaseUid, 'prontuarios', updatedRecord);
      }
      
      const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
      logAction(currentUser, `Editou evolução clínica (ID: ${selectedEvent.timestamp}): ${selectedPatient.nome}`);
      
      loadTimeline(selectedPatient.id);
      setSelectedEvent(null);
      setIsEditingEvent(false);
    }
  };

  const handleExportSingleEvent = (event: any) => {
    if (event.type === 'evolution') {
      const content = event.content || '';
      const blob = new Blob([content], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `evolucao_${event.timestamp}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else if (event.type === 'attachment' && event.file) {
      const link = document.createElement('a');
      link.href = event.file.conteudoArquivo;
      link.download = event.file.nomeArquivo;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleImportSingleEvent = async (event: any, file: File) => {
    if (!selectedPatient || !record) return;

    if (event.type === 'evolution') {
      const reader = new FileReader();
      reader.onload = async (e: any) => {
        const text = e.target.result;
        let content = text;
        try {
          const parsed = JSON.parse(text);
          if (parsed.content) content = parsed.content;
          else if (parsed.textoHtml) content = parsed.textoHtml;
        } catch (_) {}

        const updatedEntradas = record.entradas.map(ent => 
          ent.timestamp === event.timestamp 
            ? { ...ent, textoHtml: content } 
            : ent
        );
        await db.prontuarios.update(selectedPatient.id, { entradas: updatedEntradas });
        
        const updatedRecord = { ...record, entradas: updatedEntradas };
        setRecord(updatedRecord);
        
        const firebaseUid = auth.currentUser?.uid;
        if (firebaseUid) {
          await syncService.saveToCloud(firebaseUid, 'prontuarios', updatedRecord);
        }
        
        loadTimeline(selectedPatient.id);
        alert('Conteúdo da evolução clínica importado e substituído com sucesso!');
        if (selectedEvent && selectedEvent.timestamp === event.timestamp) {
          setSelectedEvent({ ...selectedEvent, content: content });
          setEditEventContent(content);
        }
      };
      reader.readAsText(file);
    } else if (event.type === 'attachment') {
      const reader = new FileReader();
      reader.onload = async (e: any) => {
        const base64Content = e.target.result;
        
        const updatedAttachment = {
          ...event.file,
          nomeArquivo: file.name,
          tipoArquivo: file.type,
          conteudoArquivo: base64Content
        };
        
        await db.anexos.put(updatedAttachment);
        
        const firebaseUid = auth.currentUser?.uid;
        if (firebaseUid) {
          await syncService.saveToCloud(firebaseUid, 'anexos', updatedAttachment);
        }
        
        loadTimeline(selectedPatient.id);
        alert('Arquivo do documento importado e substituído com sucesso!');
        if (selectedEvent && selectedEvent.file?.id === event.file.id) {
          setSelectedEvent({ ...selectedEvent, file: updatedAttachment });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditAttachmentName = async (attachment: any, newName: string) => {
    if (!selectedPatient || !newName.trim()) return;
    try {
      const updated = { ...attachment, nomeArquivo: newName.trim() };
      await db.anexos.put(updated);
      
      const firebaseUid = auth.currentUser?.uid;
      if (firebaseUid) {
        await syncService.saveToCloud(firebaseUid, 'anexos', updated);
      }
      
      loadTimeline(selectedPatient.id);
      if (selectedEvent && selectedEvent.file?.id === attachment.id) {
        setSelectedEvent({ ...selectedEvent, title: `Upload: ${newName.trim()}`, file: updated });
      }
      alert("Nome do documento atualizado com sucesso!");
    } catch (err) {
      console.error(err);
    }
  };

  const triggerEditAttachmentName = (event: any) => {
    const newName = prompt("Digite o novo nome para o documento:", event.file.nomeArquivo);
    if (newName) {
      handleEditAttachmentName(event.file, newName);
    }
  };

  const triggerSingleFileImport = (event: any) => {
    const input = document.createElement('input');
    input.type = 'file';
    if (event.type === 'evolution') {
      input.accept = '.txt,.html,.json';
    } else {
      input.accept = '*/*';
    }
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      await handleImportSingleEvent(event, file);
    };
    input.click();
  };


  const handleExportRecordJson = () => {
    if (!selectedPatient || !record) return;
    const dataStr = JSON.stringify({
      pacienteId: selectedPatient.id,
      pacienteNome: selectedPatient.nome,
      entradas: record.entradas,
      anamneseData: record.anamneseData,
      treatmentPlan: record.anamneseData?.treatmentPlan || treatmentPlan,
      longitudinalProfile: record.longitudinalProfile || longitudinalSummary
    }, null, 2);
    
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `prontuario_${selectedPatient.nome.toLowerCase().replace(/\s+/g, '_')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
    logAction(currentUser, `Exportou prontuário em JSON: ${selectedPatient.nome}`);
  };

  const handleImportRecordJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedPatient || !record) return;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const importedData = JSON.parse(event.target?.result as string);
        
        if (!importedData.entradas || !Array.isArray(importedData.entradas)) {
          alert('Formato de arquivo inválido. O arquivo JSON deve conter um array "entradas".');
          return;
        }
        
        if (!window.confirm(`Deseja importar ${importedData.entradas.length} evoluções para o prontuário de ${selectedPatient.nome}? Isso irá mesclar com as evoluções existentes.`)) {
          return;
        }
        
        // Merge entries by timestamp
        const existingMap = new Map<number, MedicalRecordEntry>();
        record.entradas.forEach(ent => existingMap.set(ent.timestamp, ent));
        
        importedData.entradas.forEach((ent: any) => {
          if (ent.timestamp && ent.textoHtml && ent.data) {
            existingMap.set(ent.timestamp, {
              timestamp: Number(ent.timestamp),
              data: String(ent.data),
              textoHtml: String(ent.textoHtml),
              tipo: ent.tipo,
              metadata: ent.metadata
            });
          }
        });
        
        const mergedEntradas = Array.from(existingMap.values()).sort((a, b) => b.timestamp - a.timestamp);
        
        let updatedAnamnese = { ...record.anamneseData };
        if (importedData.treatmentPlan) {
          updatedAnamnese.treatmentPlan = importedData.treatmentPlan;
          setTreatmentPlan(importedData.treatmentPlan);
        }
        
        let updatedLongitudinal = record.longitudinalProfile || longitudinalSummary;
        if (importedData.longitudinalProfile) {
          updatedLongitudinal = importedData.longitudinalProfile;
          setLongitudinalSummary(importedData.longitudinalProfile);
        }
        
        await db.prontuarios.update(selectedPatient.id, { 
          entradas: mergedEntradas,
          anamneseData: updatedAnamnese,
          longitudinalProfile: updatedLongitudinal
        });
        
        const updatedRecord = await db.prontuarios.get(selectedPatient.id);
        if (updatedRecord) {
          setRecord(updatedRecord);
          const firebaseUid = auth.currentUser?.uid;
          if (firebaseUid) {
            await syncService.saveToCloud(firebaseUid, 'prontuarios', updatedRecord);
          }
        }
        
        loadTimeline(selectedPatient.id);
        
        const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
        logAction(currentUser, `Importou ${importedData.entradas.length} evoluções de JSON para: ${selectedPatient.nome}`);
        alert('Prontuário importado e sincronizado com sucesso!');
      } catch (error) {
        console.error(error);
        alert('Erro ao ler o arquivo JSON. Certifique-se de que é um JSON válido.');
      }
    };
    reader.readAsText(file);
  };

  const handleClearForm = () => {
    confirm({
      title: 'Limpar Edição',
      message: 'Deseja resetar o formulário atual? Todo o texto da nova evolução e a análise de IA serão perdidos.',
      confirmLabel: 'Resetar Campos',
      onConfirm: () => {
        setNewEntry('');
        setAiAnalysis('');
        setAiError('');
      }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-[700px]">
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-bg-card border border-border-subtle rounded-[2rem] p-8 h-full shadow-xl">
          <h3 className="text-xl font-display font-bold text-text-main mb-6 tracking-tight">Evolução Clínica</h3>
          <div className="relative mb-8 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors" size={16} />
            <input
              type="text"
              placeholder="Buscar prontuário..."
              className="w-full pl-12 pr-4 py-3.5 bg-bg-sidebar border border-border-subtle rounded-2xl outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/50 text-xs font-bold uppercase tracking-widest placeholder:text-text-dim/20 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="space-y-3 max-h-[600px] overflow-y-auto scroller-hide pr-2">
            {patients.map((p, pIdx) => (
              <button
                key={`side-patient-v2-${p.id || pIdx}-${pIdx}`}
                onClick={() => handleSelectPatient(p)}
                className={cn(
                  "w-full flex items-center justify-between p-4 rounded-2xl border transition-all text-left group",
                  selectedPatient?.id === p.id 
                    ? "bg-primary/5 border-primary/30 text-primary shadow-inner" 
                    : "bg-bg-sidebar/40 border-border-subtle text-text-dim hover:border-primary/20 hover:text-text-main"
                )}
              >
                <div className="flex items-center gap-4">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center font-display font-black text-xs transition-colors overflow-hidden shrink-0", selectedPatient?.id === p.id ? "bg-primary text-bg-deep" : "bg-bg-card text-text-dim group-hover:text-primary")}>
                    {p.fotoPerfilDataUrl ? (
                      <img src={p.fotoPerfilDataUrl} alt={p.nome} className="w-full h-full object-cover" />
                    ) : (
                      p.nome[0].toUpperCase()
                    )}
                  </div>
                  <span className="font-bold text-xs uppercase tracking-widest truncate">{p.nome}</span>
                </div>
                <ChevronRight size={14} className={cn("transition-transform", selectedPatient?.id === p.id ? "translate-x-1" : "")} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-8 flex flex-col">
        {selectedPatient && record ? (
          <div className="space-y-8 flex-grow animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="bg-bg-card border border-border-subtle rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden">
               <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-bl-[8rem] -mr-32 -mt-32 pointer-events-none" />

                <div className="flex flex-wrap items-center justify-between mb-8 gap-5 relative z-10">
                <div className="flex items-center gap-5">
                  <div className="w-16 h-16 rounded-3xl bg-bg-sidebar border border-border-subtle shadow-inner flex items-center justify-center overflow-hidden shrink-0">
                    {selectedPatient.fotoPerfilDataUrl ? (
                      <img src={selectedPatient.fotoPerfilDataUrl} alt={selectedPatient.nome} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-display font-black text-2xl text-primary uppercase">{selectedPatient.nome[0]}</span>
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-2xl md:text-3xl font-display font-bold text-text-main tracking-tight">{selectedPatient.nome}</h2>
                      <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        Ecossistema Ativo
                      </span>
                    </div>
                    <p className="text-[10px] font-black text-text-dim uppercase tracking-[0.22em] mt-1 flex flex-wrap items-center gap-2">
                       <span className="w-4 h-[1px] bg-primary/40" /> Prontuário Clínico Integrado
                       {selectedPatient.nascimento && (
                         <span className="text-text-dim/70">• {new Date().getFullYear() - new Date(selectedPatient.nascimento).getFullYear()} anos</span>
                       )}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button 
                    onClick={() => {
                      const printWindow = window.open('', '_blank');
                      if (!printWindow) {
                        alert("Por favor, permita pop-ups para este site para poder visualizar o contrato.");
                        return;
                      }
                      const clinicTitle = settings.appTitle || "Gestão Clínica Psicológica";
                      const psychName = (!settings.appTitle || settings.appTitle === "Sistema de Gestão para Psicólogos") ? "Psicólogo(a)" : settings.appTitle;
                      const psychCrp = settings.psychCrp || "_________________";
                      const dateStr = new Date().toLocaleDateString('pt-BR');

                          printWindow.document.write(`
                            <html>
                              <head>
                                <title>Contrato Terapêutico - ${selectedPatient.nome}</title>
                                <style>
                                  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Inter:wght@400;600;700&display=swap');
                                  
                                  @page {
                                    size: A4;
                                    margin: 15mm 20mm;
                                  }

                                  body { 
                                    font-family: 'Inter', sans-serif; 
                                    line-height: 1.5; 
                                    color: #0f172a; 
                                    margin: 0;
                                    background: #fff;
                                    font-size: 11px;
                                  }

                                  .header { 
                                    text-align: center; 
                                    margin-bottom: 30px; 
                                    border-bottom: 0.5pt solid #e2e8f0; 
                                    padding-bottom: 15px; 
                                  }

                                  .document-title { 
                                    text-transform: uppercase; 
                                    letter-spacing: 0.25em; 
                                    font-size: 16px; 
                                    font-weight: 800; 
                                    color: #000; 
                                  }

                                  h1, h2, h3 { 
                                    color: #000; 
                                    margin-top: 15px; 
                                    margin-bottom: 8px; 
                                    page-break-after: avoid;
                                  }

                                  h2, h3 { 
                                    font-size: 13px; 
                                    border-left: 2pt solid #000; 
                                    padding-left: 10px; 
                                    text-transform: uppercase; 
                                    letter-spacing: 0.02em; 
                                    font-weight: 700;
                                  }

                                  .content { 
                                    text-align: justify; 
                                  }

                                  .content p { margin-bottom: 10px; }

                                  .date-place { 
                                    margin-top: 30px; 
                                    font-weight: 600; 
                                    color: #000; 
                                    font-size: 11px;
                                  }

                                  .signatures-container { 
                                    display: grid; 
                                    grid-template-columns: 1fr 1fr; 
                                    gap: 40px; 
                                    margin-top: 50px; 
                                    page-break-inside: avoid;
                                  }

                                  .signature-block { 
                                    text-align: center; 
                                  }

                                  .signature-line { 
                                    border-top: 0.5pt solid #000; 
                                    margin-bottom: 6px; 
                                  }

                                  .signature-name { 
                                    font-weight: 700; 
                                    font-size: 11px; 
                                  }

                                  .signature-role { 
                                    font-size: 9px; 
                                    text-transform: uppercase; 
                                    letter-spacing: 0.05em; 
                                    color: #475569; 
                                    font-weight: 600; 
                                  }

                                  .footer { 
                                    position: fixed;
                                    bottom: 0;
                                    left: 0;
                                    right: 0;
                                    text-align: center; 
                                    font-size: 8px; 
                                    color: #94a3b8; 
                                    font-weight: 600; 
                                    text-transform: uppercase; 
                                    letter-spacing: 0.1em; 
                                    padding-top: 10px;
                                    border-top: 0.5pt solid #f1f5f9;
                                  }

                                  @media print { 
                                    body { -webkit-print-color-adjust: exact; }
                                    .header { border-bottom-color: #000; }
                                  }
                                </style>
                              </head>
                              <body>
                                <div class="header">
                                  <div class="document-title">Contrato de Prestação de Serviços Psicológicos</div>
                                </div>

                                <div class="content">
                                  ${selectedPatient.contratoTerapeuticoHtml}
                                </div>

                                <div class="date-place">
                                  Local e data: ___________________________, ${dateStr}
                                </div>

                                <div class="signatures-container">
                                  <div class="signature-block">
                                    <div class="signature-line"></div>
                                    <div class="signature-name">${selectedPatient.isMenor ? (selectedPatient.responsavelNome || '[Nome do Responsável]') : (selectedPatient.nome || '[Nome do Paciente]')}</div>
                                    <div class="signature-role">${selectedPatient.isMenor ? 'Responsável Legal' : 'Paciente'}</div>
                                    <div class="signature-role">CPF: ${selectedPatient.isMenor ? (selectedPatient.responsavelCpf || '___________') : (selectedPatient.cpf || '___________')}</div>
                                  </div>

                                  <div class="signature-block">
                                    <div class="signature-line"></div>
                                    <div class="signature-name">${psychName}</div>
                                    <div class="signature-role">Psicólogo(a)</div>
                                    <div class="signature-role">CRP nº ${psychCrp}</div>
                                  </div>
                                </div>

                                <div class="footer">Gerado digitalmente via PSI.CORE</div>
                              </body>
                            </html>
                          `);
                          printWindow.document.close();
                          printWindow.print();
                      }}
                      className="flex items-center gap-3 px-6 py-3 bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-2xl text-[10px] font-black uppercase tracking-widest text-primary transition-all group"
                    >
                      <Shield size={14} className="group-hover:scale-110 transition-transform" /> Ver Contrato
                    </button>
                  <button 
                    onClick={async () => {
                      const { exportDatabase } = await import('../../lib/backupService');
                      await exportDatabase();
                    }}
                    className="flex items-center gap-3 px-6 py-3 bg-bg-sidebar hover:bg-white/5 border border-border-subtle rounded-2xl text-[10px] font-black uppercase tracking-widest text-text-main transition-all group"
                  >
                    <Download size={14} className="group-hover:translate-y-0.5 transition-transform" /> Backup Total
                  </button>
                  <button 
                    onClick={() => {
                      const printWindow = window.open('', '_blank');
                      if (printWindow) {
                        const content = `
                          <html>
                            <head>
                              <title>Prontuário - ${selectedPatient.nome}</title>
                              <style>
                                body { font-family: sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
                                .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px; }
                                .entry { margin-bottom: 30px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; }
                                .entry-header { display: flex; justify-content: space-between; margin-bottom: 10px; color: #64748b; font-size: 12px; font-weight: bold; text-transform: uppercase; }
                                h1 { margin: 0; color: #0f172a; }
                              </style>
                            </head>
                            <body>
                              <div class="header">
                                <h1>Prontuário Clínico</h1>
                                <p>Paciente: ${selectedPatient.nome} | CPF: ${selectedPatient.cpf || 'Não informado'}</p>
                              </div>
                              ${record.entradas.map((e, idx) => `
                                <div class="entry">
                                  <div class="entry-header">
                                    <span>Sessão ${record.entradas.length - idx}</span>
                                    <span>${new Date(e.timestamp).toLocaleString('pt-BR')}</span>
                                  </div>
                                  <div>${e.textoHtml}</div>
                                </div>
                              `).join('')}
                            </body>
                          </html>
                        `;
                        printWindow.document.write(content);
                        printWindow.document.close();
                        printWindow.print();
                      }
                    }}
                    className="flex items-center gap-3 px-6 py-3 bg-bg-sidebar hover:bg-white/5 border border-border-subtle rounded-2xl text-[10px] font-black uppercase tracking-widest text-text-main transition-all group"
                  >
                    <Download size={14} className="group-hover:translate-y-0.5 transition-transform" /> Exportar Prontuário
                  </button>
                </div>
              </div>

              <LastTaskIndicator
                patientId={selectedPatient.id}
                timelineEvents={timelineEvents}
                onOpenTool={openTool}
                onSelectEvent={(ev) => {
                  setSelectedEvent(ev);
                  setIsEditingEvent(false);
                  setModalTab('original');
                }}
              />

              <div className="flex gap-2.5 mb-8 border-b border-border-subtle pb-4 overflow-x-auto scroller-hide pt-1">
                {[
                  { id: 'ecosystem', label: 'Ecossistema & Trilha', icon: Compass },
                  { id: 'evolutions', label: 'Evoluções', icon: FileText },
                  { id: 'timeline', label: 'Linha do Tempo', icon: Clock },
                  { id: 'documents', label: 'Documentos', icon: Folder },
                  { id: 'treatment', label: 'Plano e Metas', icon: Shield },
                  { id: 'longitudinal', label: 'Perfil Longitudinal (IA)', icon: Sparkles },
                ].map((tab: any) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border border-transparent cursor-pointer",
                      activeTab === tab.id 
                        ? tab.id === 'longitudinal'
                          ? "bg-indigo-500 text-white border-indigo-400/30 shadow-lg shadow-indigo-500/20"
                          : "bg-primary text-bg-deep border-primary shadow-lg shadow-primary/20" 
                        : "bg-bg-sidebar/20 text-text-dim border-border-subtle hover:text-text-main hover:border-primary/20"
                    )}
                  >
                    <tab.icon size={14} /> {tab.label}
                  </button>
                ))}
              </div>

              <div className="space-y-10 relative z-10">
                 {activeTab === 'ecosystem' && (
                   <PatientEcosystemDashboard
                     patient={selectedPatient}
                     record={record}
                     timelineEvents={timelineEvents}
                     attachments={attachments}
                     treatmentPlan={treatmentPlan}
                     longitudinalSummary={longitudinalSummary}
                     onSaveDiagnosis={handleSaveClinicalDiagnosis}
                     onSelectEvent={(ev) => {
                       setSelectedEvent(ev);
                       setIsEditingEvent(false);
                       setModalTab('original');
                     }}
                     onSwitchTab={(tab) => setActiveTab(tab)}
                     openTool={openTool}
                   />
                 )}
                 {activeTab === 'evolutions' && (
                   <div className="animate-in fade-in duration-500">
                      <div className="flex items-center justify-between mb-6 gap-4">
                        <h4 className="text-[10px] font-black text-text-dim uppercase tracking-[0.3em] flex items-center gap-3 shrink-0">
                          <Plus size={14} className="text-primary" /> Registro de Sessão Atual
                        </h4>
                        <div className="flex items-center gap-3 overflow-hidden min-w-0">
                          {openTool && (
                            <div className="flex items-center gap-2 overflow-x-auto scroller-hide max-w-full pb-1 scroll-smooth min-w-0 shrink">
                              <button
                                onClick={() => openTool('rid-inteligente', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-primary/10 border border-primary/25 hover:bg-primary hover:text-bg-deep text-[9px] font-black uppercase tracking-widest text-primary rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir RID Inteligente na tela"
                              >
                                <Brain size={11} />
                                Usar RID
                              </button>
                              <button
                                onClick={() => openTool('ihs-digital', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-primary/10 border border-primary/25 hover:bg-primary hover:text-bg-deep text-[9px] font-black uppercase tracking-widest text-primary rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir IHS Digital na tela"
                              >
                                <ClipboardCheck size={11} />
                                Usar IHS
                              </button>
                              <button
                                onClick={() => openTool('ysq-smart-ai', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-primary/10 border border-primary/25 hover:bg-primary hover:text-bg-deep text-[9px] font-black uppercase tracking-widest text-primary rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir YSQ-Smart AI na tela"
                              >
                                <Sparkles size={11} />
                                Usar YSQ
                              </button>
                              <button
                                onClick={() => openTool('registro-atendimento', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-primary/10 border border-primary/25 hover:bg-primary hover:text-bg-deep text-[9px] font-black uppercase tracking-widest text-primary rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir Registro de Atendimento na tela"
                              >
                                <ClipboardList size={11} />
                                Usar Registro
                              </button>
                              <button
                                onClick={() => openTool('plano-clinico-integrado', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-primary/10 border border-primary/25 hover:bg-primary hover:text-bg-deep text-[9px] font-black uppercase tracking-widest text-primary rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir Plano Clínico Integrado na tela"
                              >
                                <Layers size={11} />
                                Usar PCI
                              </button>
                              <button
                                onClick={() => openTool('ihp-pr-digital', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-primary/10 border border-primary/25 hover:bg-primary hover:text-bg-deep text-[9px] font-black uppercase tracking-widest text-primary rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir IHP-PR Digital na tela"
                              >
                                <Activity size={11} />
                                Usar IHP
                              </button>
                              <button
                                onClick={() => openTool('linha-vida', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-primary/10 border border-primary/25 hover:bg-primary hover:text-bg-deep text-[9px] font-black uppercase tracking-widest text-primary rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir Linha da Vida na tela"
                              >
                                <TrendingUp size={11} />
                                Usar Linha da Vida
                              </button>
                              <button
                                onClick={() => openTool('psidiagnostic-pro', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-primary/10 border border-primary/25 hover:bg-primary hover:text-bg-deep text-[9px] font-black uppercase tracking-widest text-primary rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir Psidiagnostic Pro na tela"
                              >
                                <FileSpreadsheet size={11} />
                                Usar Psidiagnostic
                              </button>
                              <button
                                onClick={() => openTool('dfc-assistido', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-primary/10 border border-primary/25 hover:bg-primary hover:text-bg-deep text-[9px] font-black uppercase tracking-widest text-primary rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir DFC Assistido na tela"
                              >
                                <Layers size={11} />
                                Usar DFC
                              </button>
                              <button
                                onClick={() => openTool('thp-training', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-primary/10 border border-primary/25 hover:bg-primary hover:text-bg-deep text-[9px] font-black uppercase tracking-widest text-primary rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir Treinamento THP na tela"
                              >
                                <Activity size={11} />
                                Usar THP
                              </button>
                              <button
                                onClick={() => openTool('thp-ecosystem', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-gradient-to-r from-emerald-500/20 to-cyan-500/10 border border-emerald-500/35 hover:bg-emerald-500 hover:text-slate-950 text-[9px] font-black uppercase tracking-widest text-emerald-300 rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir Ecossistema THP — Trilha Terapêutica Integrada (RID 1–4+, IHS, YSQ, IHP, Linha da Vida, PCI, Diagnóstico, PDP/PME)"
                              >
                                <Compass size={11} className="text-emerald-400" />
                                Ecossistema THP
                              </button>
                              <button
                                onClick={() => openTool('tdah-ecosystem', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-gradient-to-r from-amber-500/20 to-amber-500/10 border border-amber-500/35 hover:bg-amber-500 hover:text-slate-950 text-[9px] font-black uppercase tracking-widest text-amber-300 rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir Ecossistema de Avaliação Especializada de TDAH em Adultos"
                              >
                                <Brain size={11} className="text-amber-400" />
                                Ecossistema TDAH
                              </button>
                              <button
                                onClick={() => openTool('tdm-ecosystem', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-gradient-to-r from-indigo-500/20 to-indigo-500/10 border border-indigo-500/35 hover:bg-indigo-500 hover:text-white text-[9px] font-black uppercase tracking-widest text-indigo-300 rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir Ecossistema de Avaliação e Acompanhamento de Depressão Maior (TDM)"
                              >
                                <Activity size={11} className="text-indigo-400" />
                                Ecossistema TDM
                              </button>
                              <button
                                onClick={() => openTool('tdah-asrs18', selectedPatient?.id)}
                                className="flex items-center gap-2 py-1.5 px-3.5 bg-amber-500/10 border border-amber-500/25 hover:bg-amber-500 hover:text-slate-950 text-[9px] font-black uppercase tracking-widest text-amber-400 rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
                                title="Abrir Escala TDAH (ASRS-18) na tela"
                              >
                                <Zap size={11} />
                                Usar TDAH (ASRS)
                              </button>
                            </div>
                          )}
                          <button
                            onClick={handleClearForm}
                            className="p-2 text-text-dim hover:text-amber-500 transition-all shrink-0"
                            title="Limpar formulário"
                          >
                            <RotateCcw size={16} />
                          </button>
                        </div>
                    </div>

                    <div className="bg-bg-sidebar rounded-3xl border border-border-subtle overflow-hidden shadow-inner focus-within:border-primary/30 transition-colors">
                      <RichTextEditor
                        value={newEntry}
                        onChange={setNewEntry}
                        placeholder="Descreva a dinâmica da sessão, intervenções e observações clínicas..."
                        minHeight="180px"
                      />
                    </div>

                    <div className="flex flex-col md:flex-row items-center justify-end mt-6 gap-4">
                       <button
                         onClick={handleAnalyzeWithAI}
                         disabled={!newEntry || isAiLoading}
                         className="w-full md:w-auto px-8 py-4 bg-bg-sidebar hover:bg-white/5 border border-border-subtle text-text-main font-black uppercase tracking-widest text-[10px] rounded-2xl flex items-center justify-center gap-3 transition-all disabled:opacity-50"
                       >
                         {isAiLoading ? (
                           <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                         ) : (
                           <Sparkles size={16} className="text-primary" />
                         )}
                         Analisar com Insight IA
                       </button>

                       <button
                         onClick={handleAddEntry}
                         disabled={!newEntry}
                         className="w-full md:w-auto px-10 py-4 bg-primary hover:bg-primary-hover text-bg-deep font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50"
                       >
                         <Save size={18} /> Registrar Evolução
                       </button>
                    </div>

                    {aiError && (
                      <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl">
                        <p className="text-[9px] font-black text-red-400 uppercase tracking-widest">{aiError}</p>
                      </div>
                    )}

                        {aiAnalysis && (
                          <div className="mt-8 p-10 bg-primary/5 border border-primary/10 rounded-[2rem] animate-in fade-in slide-in-from-top-4 duration-500">
                            <h5 className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                              <Sparkles size={12} /> Insight Clínico (Gemini 1.5 Flash)
                            </h5>
                            <div className="prose prose-invert prose-sm max-w-none text-text-main/80 leading-relaxed font-medium">
                              {aiAnalysis.split('\n').map((line, i) => (
                                <p key={`ai-insight-line-${i}-${selectedPatient.id}`} className="mb-2">{line}</p>
                              ))}
                            </div>
                          </div>
                        )}

                    <hr className="border-border-subtle/50 my-12" />

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-10 gap-4">
                      <h4 className="text-[10px] font-black text-text-dim uppercase tracking-[0.3em] flex items-center gap-3">
                        <History size={14} className="text-primary" /> Histórico Evolutivo Consolidado
                      </h4>
                      <div className="flex items-center gap-3">
                        {/* Importar JSON */}
                        <label className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-sidebar/80 hover:bg-white/5 border border-border-subtle rounded-xl text-[9px] font-black uppercase tracking-widest text-text-main transition-all cursor-pointer shadow-sm select-none">
                          <Upload size={11} className="text-text-dim" /> Importar JSON
                          <input 
                            type="file" 
                            accept=".json" 
                            className="hidden" 
                            onChange={handleImportRecordJson} 
                          />
                        </label>
                        {/* Exportar JSON */}
                        <button 
                          onClick={handleExportRecordJson}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-sidebar/80 hover:bg-white/5 border border-border-subtle rounded-xl text-[9px] font-black uppercase tracking-widest text-text-main transition-all cursor-pointer shadow-sm select-none"
                        >
                          <Download size={11} className="text-text-dim" /> Exportar JSON
                        </button>
                      </div>
                    </div>
                    <div className="space-y-8">
                       {record && record.entradas && record.entradas.length > 0 ? (
                         [...record.entradas].sort((a, b) => b.timestamp - a.timestamp).map((entry, idx) => (
                           <div key={`hist-entry-v2-${entry.timestamp}-${idx}`} className="relative pl-12 border-l border-border-subtle pb-10 last:pb-0 group/entry">
                             <div className="absolute -left-[4.5px] top-0 w-2 h-2 rounded-full bg-border-subtle group-hover/entry:bg-primary transition-colors" />
                             <div className="bg-bg-sidebar/40 border border-border-subtle rounded-[1.5rem] p-8 group hover:border-primary/20 transition-all hover:bg-bg-card/50 relative">
                               
                               <div className="absolute top-8 right-8 flex items-center gap-2 opacity-0 group-hover/entry:opacity-100 transition-opacity">
                                  {entry.tipo && entry.tipo !== 'evolucao' && openTool && (
                                    <>
                                      <button 
                                        onClick={() => {
                                          const toolIdMap: Record<string, string> = {
                                            'linha_vida': 'linha-vida',
                                            'dfc': 'dfc-assistido',
                                            'thp': 'thp-training',
                                            'rid-inteligente': 'rid-inteligente',
                                            'rid': 'rid-inteligente',
                                            'ihs-digital': 'ihs-digital',
                                            'ihs': 'ihs-digital',
                                            'ysq-smart-ai': 'ysq-smart-ai',
                                            'ysq': 'ysq-smart-ai',
                                            'psidiagnostic': 'psidiagnostic-pro',
                                            'psidiagnostic-pro': 'psidiagnostic-pro',
                                            'plano-clinico-integrado': 'plano-clinico-integrado',
                                            'pci': 'plano-clinico-integrado',
                                            'ihp-pr-digital': 'ihp-pr-digital',
                                            'ihp': 'ihp-pr-digital',
                                            'tdah': 'tdah-asrs18',
                                            'tdah-asrs18': 'tdah-asrs18',
                                            'asrs': 'tdah-asrs18',
                                            'registro-atendimento': 'registro-atendimento'
                                          };
                                          const mappedId = toolIdMap[entry.tipo as string] || entry.tipo;
                                          openTool(mappedId, selectedPatient?.id);
                                        }}
                                        className="p-2 text-text-dim hover:text-primary cursor-pointer transition-colors"
                                        title="Abrir e Editar no Módulo"
                                      >
                                        <Edit size={16} />
                                      </button>
                                      {(entry.tipo === 'linha_vida' || entry.tipo === 'dfc' || entry.tipo === 'thp' || entry.tipo === 'tdah') && (
                                        <button 
                                          onClick={() => {
                                            if (entry.tipo === 'linha_vida' && entry.metadata?.linhaVidaData) {
                                              exportLinhaVida(entry.metadata.linhaVidaData);
                                            } else if (entry.tipo === 'dfc' && entry.metadata?.dfcData) {
                                              exportDfc(entry.metadata.dfcData);
                                            } else if (entry.tipo === 'thp' && entry.metadata?.thpData) {
                                              exportThp(entry.metadata.thpData);
                                            } else if (entry.tipo === 'tdah' && entry.metadata?.tdahData) {
                                              exportTdah(entry.metadata.tdahData);
                                            }
                                          }}
                                          className="p-2 text-text-dim hover:text-emerald-400 cursor-pointer transition-colors"
                                          title="Exportar Relatório PDF/Html"
                                        >
                                          <Download size={16} />
                                        </button>
                                      )}
                                    </>
                                  )}
                                  {(!entry.tipo || entry.tipo === 'evolucao') && (
                                   <button 
                                     onClick={() => {
                                       const eventObj = {
                                         type: 'evolution',
                                         timestamp: entry.timestamp,
                                         data: entry.data,
                                         title: 'Evolução Clínica',
                                         content: entry.textoHtml,
                                         icon: 'evolution'
                                       };
                                       setSelectedEvent(eventObj);
                                       setEditEventContent(entry.textoHtml);
                                       setIsEditingEvent(true);
                                     }}
                                     className="p-2 text-text-dim hover:text-primary cursor-pointer transition-colors"
                                     title="Editar Evolução"
                                   >
                                     <Edit size={16} />
                                   </button>
                                 )}
                                 <button 
                                   onClick={() => {
                                     confirm({
                                       title: 'Excluir Evolução',
                                       message: 'Tem certeza que deseja excluir esta evolução? Esta ação não pode ser desfeita.',
                                       confirmLabel: 'Excluir',
                                       variant: 'danger',
                                       onConfirm: () => handleDeleteEntry(entry.timestamp)
                                     });
                                   }}
                                   className="p-2 text-text-dim hover:text-red-500 cursor-pointer transition-colors"
                                   title="Excluir Evolução"
                                 >
                                   <Trash2 size={16} />
                                 </button>
                               </div>

                               <div className="flex items-center justify-between mb-6">
                                 <div className="flex items-center gap-4">
                                    <span className="px-3 py-1 bg-primary/10 rounded-lg text-[9px] font-black uppercase tracking-widest text-primary">Sessão {record.entradas.length - idx}</span>
                                    <span className="flex items-center gap-2 text-[10px] text-text-dim font-bold uppercase tracking-widest border-l border-border-subtle pl-4 pr-12">
                                      <CalendarIcon size={12} /> {formatDate(entry.data)}
                                    </span>
                                 </div>
                                 <span className="flex items-center gap-2 text-[10px] text-text-dim/40 font-black tabular-nums">
                                   <Clock size={12} /> {new Date(entry.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                 </span>
                               </div>
                               <div className="text-text-main/90 record-entry-content prose prose-invert max-w-none prose-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: entry.textoHtml }} />
                             </div>
                           </div>
                         ))
                       ) : (
                         <div className="text-center py-20 bg-bg-sidebar/30 border border-dashed border-border-subtle rounded-[2rem]">
                            <p className="text-[10px] font-black text-text-dim uppercase tracking-widest">Nenhuma evolução registrada para este paciente</p>
                         </div>
                       )}
                    </div>
                  </div>
                )}

                {activeTab === 'documents' && (
                  <div className="animate-in fade-in duration-500">
                    <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-6">
                      <h4 className="text-[10px] font-black text-text-dim uppercase tracking-[0.3em] flex items-center gap-3">
                        <Folder size={14} className="text-primary" /> Documentos e Arquivos do Paciente
                      </h4>
                      <div className="flex items-center gap-3">
                        <input 
                          type="text" 
                          placeholder="Nova Pasta..." 
                          className="bg-bg-sidebar border border-border-subtle rounded-xl px-4 py-2 text-[10px] font-bold uppercase tracking-widest outline-none focus:border-primary/50"
                          value={newFolderName}
                          onChange={(e) => setNewFolderName(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddFolder()}
                        />
                        <button onClick={handleAddFolder} className="p-2.5 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-bg-deep transition-all">
                          <Plus size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-2 overflow-x-auto scroller-hide pb-4 mb-6">
                      {folders.map((folder, idx) => (
                        <button
                          key={`folder-tab-${folder}-${idx}-${selectedPatient.id}`}
                          onClick={() => setSelectedFolder(folder)}
                          className={cn(
                            "px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border",
                            selectedFolder === folder 
                              ? "bg-primary text-bg-deep border-primary shadow-lg shadow-primary/20" 
                              : "bg-bg-sidebar/40 text-text-dim border-border-subtle hover:border-primary/20"
                          )}
                        >
                          {folder} ({getFolderFiles(folder).length})
                        </button>
                      ))}
                    </div>

                    <div className="bg-bg-sidebar/20 border-2 border-dashed border-border-subtle rounded-[2rem] p-8">
                       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                          {getFolderFiles(selectedFolder).map((file, fIdx) => (
                           <div key={`file-${file.id || fIdx}`} className="bg-bg-card border border-border-subtle p-4 rounded-2xl flex items-center gap-4 group hover:border-primary/30 transition-all">
                               <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-bg-deep transition-colors">
                                  {file.tipoArquivo.includes('image') ? <Upload size={16} /> : <File size={16} />}
                               </div>
                               <div className="flex-grow min-w-0">
                                  <p className="text-[10px] font-bold text-text-main truncate uppercase tracking-widest">{file.nomeArquivo}</p>
                                  <p className="text-[8px] font-black text-text-dim uppercase tracking-tighter mt-0.5">{file.tipoArquivo.split('/')[1]}</p>
                               </div>
                               <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button 
                                    onClick={() => setSelectedEvent({
                                      type: 'attachment',
                                      timestamp: file.id || Date.now(),
                                      data: 'Arquivo',
                                      title: `Arquivo: ${file.nomeArquivo}`,
                                      content: `<iframe src="${file.conteudoArquivo}" class="w-full h-[600px] border-none rounded-2xl" />`,
                                      icon: 'attachment',
                                      file
                                    })} 
                                    className="p-2 text-text-dim hover:text-primary cursor-pointer"
                                    title="Visualizar documento"
                                  >
                                    <Eye size={14} />
                                  </button>
                                  <a href={file.conteudoArquivo} download={file.nomeArquivo} className="p-2 text-text-dim hover:text-primary">
                                    <Download size={14} />
                                  </a>
                                  <button onClick={() => handleDeleteAttachment(file.id!)} className="p-2 text-text-dim hover:text-red-500 cursor-pointer">
                                    <Trash2 size={14} />
                                  </button>
                               </div>
                            </div>
                          ))}
                          {getFolderFiles(selectedFolder).length === 0 && (
                            <div className="col-span-full py-10 text-center">
                               <p className="text-[10px] font-black text-text-dim/20 uppercase tracking-[0.2em]">Pasta Vazia</p>
                            </div>
                          )}
                       </div>

                       <label className="flex flex-col items-center justify-center p-8 border border-border-subtle rounded-2xl bg-bg-sidebar/40 hover:bg-white/5 cursor-pointer transition-all group">
                          <Upload className="text-text-dim/20 group-hover:text-primary mb-4 transition-colors" size={24} />
                          <span className="text-[10px] font-black text-text-dim uppercase tracking-widest">Clique ou arraste para upload ilimitado</span>
                          <span className="text-[8px] font-bold text-text-dim/40 uppercase tracking-tighter mt-1">HTML, PDF, JPEG, PNG (MÁX 5MB/FILE)</span>
                          <input type="file" multiple className="hidden" onChange={handleFileUpload} accept=".html,.pdf,.jpeg,.jpg,.png" />
                       </label>
                    </div>
                 </div>
                 )}

                 {activeTab === 'timeline' && (
                    <div className="animate-in fade-in duration-500">
                       <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-6">
                         <h4 className="text-[10px] font-black text-text-dim uppercase tracking-[0.3em] flex items-center gap-3">
                           <Clock size={14} className="text-primary" /> Linha do Tempo e Histórico Unificado
                         </h4>
                         <div className="flex flex-wrap items-center gap-4">
                           <div className="flex items-center gap-1 bg-bg-sidebar/40 p-1.5 rounded-2xl border border-border-subtle">
                             <button
                               onClick={() => setTimelineViewMode('vertical')}
                               className={cn(
                                 "px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer",
                                 timelineViewMode === 'vertical' ? "bg-primary text-bg-deep shadow-lg shadow-primary/20" : "text-text-dim hover:text-text-main"
                               )}
                             >
                               Vertical
                             </button>
                             <button
                               onClick={() => setTimelineViewMode('horizontal')}
                               className={cn(
                                 "px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer",
                                 timelineViewMode === 'horizontal' ? "bg-primary text-bg-deep shadow-lg shadow-primary/20" : "text-text-dim hover:text-text-main"
                               )}
                             >
                               Horizontal
                             </button>
                           </div>
                           <button
                             onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
                             className="flex items-center gap-2 px-4 py-2 bg-bg-sidebar hover:bg-white/5 border border-border-subtle rounded-xl text-[9px] font-black uppercase tracking-widest text-text-dim transition-all cursor-pointer"
                           >
                             <History size={12} className={cn("transition-transform", sortOrder === 'asc' && "rotate-180")} />
                             {sortOrder === 'desc' ? 'Mais recentes' : 'Mais antigos'}
                           </button>
                           <button
                             onClick={() => setIsTimelineFullscreen(true)}
                             className="flex items-center gap-2 px-4 py-2 bg-bg-sidebar hover:bg-white/5 border border-border-subtle rounded-xl text-[9px] font-black uppercase tracking-widest text-text-dim transition-all cursor-pointer"
                             title="Visualizar em Tela Cheia"
                           >
                             <Maximize2 size={12} />
                             Tela Cheia
                           </button>
                         </div>
                       </div>
                       {renderTimeline()}
                    </div>
                  )}

                {activeTab === 'longitudinal' && (
                  <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-8 p-12 bg-indigo-500/5 border border-indigo-500/10 rounded-[3rem] mb-12 relative overflow-hidden group">
                       <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-bl-[8rem] pointer-events-none transition-transform group-hover:scale-110 duration-700" />
                       <div className="max-w-2xl relative z-10">
                         <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-500">
                               <Sparkles size={20} />
                            </div>
                            <h3 className="text-2xl font-display font-bold text-text-main tracking-tight">Síntese Clínica Longitudinal</h3>
                         </div>
                         <p className="text-text-dim text-sm font-medium leading-relaxed">
                           Nossa inteligência artificial processa a totalidade do histórico clínico para identificar padrões, evolução sintomática e marcos terapêuticos fundamentais sob a ótica da abordagem <span className="text-indigo-400 font-black">{settings.selectedApproach || 'TCC'}</span>.
                         </p>
                       </div>
                       <button 
                         onClick={generateLongitudinalProfile}
                         disabled={isGeneratingLongitudinal}
                         className="shrink-0 px-8 py-5 bg-indigo-500 hover:bg-indigo-600 text-white font-black uppercase tracking-[0.2em] text-[10px] rounded-2xl shadow-2xl shadow-indigo-500/20 transition-all flex items-center gap-3 disabled:opacity-50 relative z-10 w-full md:w-auto justify-center"
                       >
                         {isGeneratingLongitudinal ? (
                           <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                         ) : longitudinalSummary ? (
                           <RotateCcw size={16} />
                         ) : (
                           <Sparkles size={16} />
                         )}
                         {longitudinalSummary ? 'Atualizar Panorama' : 'Gerar Panorama Sintético'}
                       </button>
                    </div>

                    {longitudinalSummary ? (
                      <div className="space-y-6">
                        <div className="bg-bg-card border border-border-subtle rounded-[3rem] p-8 sm:p-12 shadow-2xl animate-in fade-in zoom-in-95 duration-500 relative ring-1 ring-primary/5 uppercase">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-8 border-b border-border-subtle/30 mb-8">
                              <div>
                                 <h1 className="text-3xl sm:text-4xl font-display font-black text-text-main mb-2 tracking-tighter">Panorama Transversal Digital</h1>
                                 <p className="text-[10px] font-black text-text-dim uppercase tracking-[0.3em]">Auditoria de Histórico • Sistematização Técnica • {settings.selectedApproach || 'Geral'}</p>
                              </div>
                              <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
                                 <div className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl backdrop-blur-md">
                                    <Sparkles size={14} className="text-indigo-500" />
                                    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">IA Clínica • Documento de Supervisão</span>
                                 </div>
                                 <button 
                                   onClick={handleDeleteLongitudinalSummary}
                                   className="p-3 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all border border-red-500/20"
                                   title="Excluir Perfil"
                                 >
                                   <Trash2 size={16} />
                                 </button>
                              </div>
                            </div>
                            
                            <div className="relative z-0 prose prose-invert prose-indigo max-w-none prose-headings:font-display prose-headings:tracking-tight prose-p:text-text-main/90 prose-p:leading-relaxed prose-li:text-text-main/80">
                              {longitudinalSummary.split('\n').map((line, i) => {
                               const key = `longit-${selectedPatient.id}-${i}`;
                               if (line.startsWith('# ')) return <h1 key={key} className="text-3xl font-display font-black text-text-main mb-6 mt-12">{line.replace('# ', '')}</h1>;
                               if (line.startsWith('## ')) return <h2 key={key} className="text-xl font-display font-bold text-indigo-400 mb-4 mt-10 border-l-4 border-indigo-500/30 pl-6">{line.replace('## ', '')}</h2>;
                               if (line.startsWith('### ')) return <h3 key={key} className="text-[11px] font-black uppercase tracking-[0.2em] text-indigo-300 mb-4 mt-8 bg-indigo-500/10 py-2 px-4 inline-block rounded-xl border border-indigo-500/20">{line.replace('### ', '')}</h3>;
                               if (line.startsWith('- ') || line.startsWith('* ')) return <li key={key} className="ml-4 mb-3 text-text-main/80 pl-2 marker:text-indigo-500">{line.substring(2)}</li>;
                               if (!line.trim()) return <div key={key} className="h-4" />;
                               return <p key={key} className="mb-6 text-text-main/90 leading-relaxed font-medium text-sm text-justify">{line}</p>;
                             })}
                           </div>
                        </div>

                        <div className="flex justify-center">
                           <button 
                             onClick={handleSaveLongitudinalSummary}
                             className="flex items-center gap-4 px-12 py-5 bg-primary text-bg-deep font-black uppercase tracking-[0.2em] text-[11px] rounded-[2rem] shadow-2xl shadow-primary/30 hover:-translate-y-1 transition-all"
                           >
                             <Save size={18} /> Fixar Perfil no Prontuário
                           </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-32 opacity-20 border-2 border-dashed border-border-subtle rounded-[3rem] bg-bg-sidebar/20">
                         <History size={64} className="mb-6 text-text-dim" />
                         <p className="text-sm font-black uppercase tracking-[0.3em] text-text-dim">Clique no botão acima para sintetizar o perfil técnico</p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'treatment' && (
                  <div className="animate-in fade-in duration-500 space-y-10">
                    <div>
                      <h4 className="text-[10px] font-black text-text-dim uppercase tracking-[0.3em] mb-10 flex items-center gap-3">
                        <Shield size={14} className="text-primary" /> Plano de Tratamento e Metas Terapêuticas
                      </h4>
                      
                      <div className="bg-bg-sidebar/40 border border-border-subtle rounded-[2rem] p-10 space-y-8">
                         <div>
                           <p className="text-[9px] font-black text-text-dim uppercase tracking-widest mb-4">Progresso das Metas</p>
                           <div className="w-full h-2 bg-bg-sidebar border border-border-subtle rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary transition-all duration-1000" 
                                style={{ width: `${treatmentPlan.goals.length > 0 ? (treatmentPlan.goals.filter(g => g.completed).length / treatmentPlan.goals.length) * 100 : 0}%` }} 
                              />
                           </div>
                         </div>

                         <div className="space-y-4">
                           <p className="text-[9px] font-black text-text-dim uppercase tracking-widest mb-2">Checklist de Evolução</p>
                           <div className="space-y-3">
                              {treatmentPlan.goals.map((goal, idx) => (
                                <div key={`tp-goal-${idx}-${goal.text.substring(0, 10)}`} className="flex items-center gap-4 bg-bg-card border border-border-subtle p-4 rounded-xl group">
                                   <input 
                                     type="checkbox" 
                                     checked={goal.completed}
                                     onChange={(e) => {
                                       const newGoals = [...treatmentPlan.goals];
                                       newGoals[idx].completed = e.target.checked;
                                       handleUpdateTreatmentPlan({ ...treatmentPlan, goals: newGoals });
                                     }}
                                     className="w-5 h-5 rounded border-2 border-border-subtle bg-bg-sidebar checked:bg-primary checked:border-primary transition-all cursor-pointer appearance-none relative checked:after:content-['✓'] checked:after:absolute checked:after:inset-0 checked:after:flex checked:after:items-center checked:after:justify-center checked:after:text-bg-deep checked:after:text-[10px] checked:after:font-black"
                                   />
                                   <input 
                                     type="text" 
                                     value={goal.text}
                                     onChange={(e) => {
                                       const newGoals = [...treatmentPlan.goals];
                                       newGoals[idx].text = e.target.value;
                                       handleUpdateTreatmentPlan({ ...treatmentPlan, goals: newGoals });
                                     }}
                                     className={cn(
                                       "flex-grow bg-transparent border-none outline-none text-xs font-medium transition-all",
                                       goal.completed ? "text-text-dim line-through opacity-50" : "text-text-main"
                                     )}
                                     placeholder="Descreva a meta..."
                                   />
                                   <button 
                                     onClick={() => {
                                       const newGoals = treatmentPlan.goals.filter((_, i) => i !== idx);
                                       handleUpdateTreatmentPlan({ ...treatmentPlan, goals: newGoals });
                                     }}
                                     className="opacity-0 group-hover:opacity-100 p-2 text-text-dim hover:text-red-500 transition-colors"
                                   >
                                     <Trash2 size={14} />
                                   </button>
                                </div>
                              ))}
                              <button 
                                onClick={() => {
                                  handleUpdateTreatmentPlan({ 
                                    ...treatmentPlan, 
                                    goals: [...treatmentPlan.goals, { text: '', completed: false }] 
                                  });
                                }}
                                className="w-full py-4 border-2 border-dashed border-border-subtle rounded-xl text-[10px] font-black text-text-dim uppercase tracking-widest hover:border-primary/30 hover:text-primary transition-all flex items-center justify-center gap-2"
                              >
                                <Plus size={14} /> Adicionar Nova Meta
                              </button>
                           </div>
                         </div>

                         <div className="space-y-4">
                           <p className="text-[9px] font-black text-text-dim uppercase tracking-widest mb-2">Estrutura do Plano e Abordagem</p>
                           <div className="bg-bg-sidebar rounded-3xl border border-border-subtle overflow-hidden">
                              <RichTextEditor
                                value={treatmentPlan.notes}
                                onChange={(val) => {
                                  setTreatmentPlan({ ...treatmentPlan, notes: val });
                                }}
                                placeholder="Estrutura do plano terapêutico, objetivos a longo prazo e fundamentação teórica..."
                                minHeight="200px"
                              />
                           </div>
                           <div className="flex justify-end">
                             <button 
                               onClick={() => handleUpdateTreatmentPlan(treatmentPlan)}
                               className="px-8 py-3 bg-primary text-bg-deep rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-primary/20 hover:-translate-y-0.5 transition-all flex items-center gap-2"
                             >
                               <Save size={14} /> Salvar Plano
                             </button>
                           </div>
                         </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-grow flex flex-col items-center justify-center bg-bg-card/30 border-2 border-dashed border-border-subtle rounded-[3rem] p-16 text-center animate-pulse">
            <div className="w-24 h-24 rounded-[2rem] bg-bg-sidebar shadow-inner flex items-center justify-center mb-8 text-text-dim/10">
               <FileText size={48} />
            </div>
            <h3 className="text-xl font-display font-black uppercase tracking-[0.4em] text-text-dim">Consultar Prontuário</h3>
            <p className="text-text-dim/40 mt-4 text-xs font-medium max-w-xs mx-auto leading-relaxed uppercase tracking-widest">Selecione um paciente na lista lateral para carregar o histórico clínico e documentos.</p>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={isOpen}
        title={options?.title || ''}
        message={options?.message || ''}
        confirmLabel={options?.confirmLabel}
        variant={options?.variant}
        onConfirm={handleConfirm}
        onCancel={close}
      />

      {/* Event Details/Edit Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedEvent(null)}
              className="absolute inset-0 bg-bg-deep/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-bg-card border border-border-subtle w-full max-w-4xl max-h-[90vh] rounded-[3rem] shadow-2xl relative z-10 overflow-hidden flex flex-col"
            >
              <div className="px-10 py-8 border-b border-border-subtle flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center border",
                    selectedEvent.type === 'evolution' ? "bg-primary/20 text-primary border-primary/30" : "bg-blue-500/20 text-blue-500 border-blue-500/30"
                  )}>
                    {selectedEvent.type === 'evolution' ? <Clock size={24} /> : <File size={24} />}
                  </div>
                  <div>
                    <h3 className="text-xl font-display font-medium text-text-main tracking-tight">
                      {isEditingEvent ? 'Editar Evolução' : selectedEvent.title}
                    </h3>
                    <p className="text-[10px] font-black text-text-dim uppercase tracking-widest">{selectedEvent.data} • {new Date(selectedEvent.timestamp).toLocaleTimeString()}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedEvent(null)} className="p-3 hover:bg-bg-sidebar rounded-2xl transition-all text-text-dim hover:text-red-400 border border-transparent hover:border-border-subtle">
                  <X size={24} />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-10 scroller-hide">
                {/* Modal Tabs for Clinical Tests */}
                {['rid', 'ihs', 'ysq', 'thp', 'psicometrik', 'tdah'].includes(selectedEvent.type) && (
                  <div className="flex justify-center mb-8 no-print">
                    <div className="flex gap-1 bg-bg-sidebar p-1 rounded-xl border border-border-subtle/50">
                      {[
                        { id: 'original', label: 'Formatação Original' },
                        { id: 'simplified', label: 'Visualização Simplificada' }
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => setModalTab(tab.id as any)}
                          className={cn(
                            "px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer",
                            modalTab === tab.id
                              ? "bg-bg-card text-primary border border-border-subtle shadow-sm" 
                              : "text-text-dim hover:text-text-main"
                          )}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedEvent.type === 'evolution' || modalTab === 'simplified' ? (
                  isEditingEvent ? (
                    <div className="space-y-6">
                      <RichTextEditor value={editEventContent} onChange={setEditEventContent} />
                    </div>
                  ) : (
                    <div className="record-entry-content-exclusive p-8 bg-bg-sidebar/40 rounded-[2.5rem] border border-border-subtle/50 h-[450px] overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-border-subtle [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-primary/40 shadow-inner">
                       <div 
                        className="text-text-main prose prose-invert prose-lg max-w-none leading-relaxed tracking-tight selection:bg-primary/30" 
                        dangerouslySetInnerHTML={{ __html: selectedEvent.content }} 
                       />
                    </div>
                  )
                ) : (
                  <>
                    <div className="w-full">
                    {selectedEvent.type === 'psicometrik' && (
                      <div className="bg-white text-gray-900 p-8 rounded-lg border border-gray-200 print-card prose prose-sm max-w-none text-left max-h-[500px] overflow-y-auto">
                        {/* Printable header info */}
                        <div className="border-b border-gray-300 pb-3 mb-4 flex justify-between items-end">
                          <div>
                            <h4 className="text-md font-bold text-[#00A3FF] uppercase tracking-tight">Laudo Psicológico Clínico (PsicoMetrik)</h4>
                            <span className="text-[10px] text-gray-500 font-mono block">Data de Emissão: {selectedEvent.rawEntry?.metadata?.psicometrikData?.evaluationDate}</span>
                          </div>
                          <div className="text-right text-[10px] text-gray-500 font-mono">
                            REGISTRO: #{selectedEvent.rawEntry?.metadata?.psicometrikData?.id}
                          </div>
                        </div>

                        {/* Diagnostic badges */}
                        <div className="bg-gray-50 border border-gray-200 rounded p-3 mb-4 text-xs flex justify-between items-center flex-wrap gap-2">
                          <div>
                            <strong className="block text-gray-900">Paciente: {selectedEvent.rawEntry?.metadata?.psicometrikData?.patientName} ({selectedEvent.rawEntry?.metadata?.psicometrikData?.patientAge} anos)</strong>
                            <span className="text-gray-500 block text-[10px]">Gênero: {selectedEvent.rawEntry?.metadata?.psicometrikData?.patientGender} • Instrumento: {selectedEvent.rawEntry?.metadata?.psicometrikData?.toolTitle}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[#00A3FF] font-bold block">{selectedEvent.rawEntry?.metadata?.psicometrikData?.calculatedScores?.score} pt</span>
                            <span className="text-gray-500 font-mono text-[10px] block">{selectedEvent.rawEntry?.metadata?.psicometrikData?.calculatedScores?.classification}</span>
                          </div>
                        </div>

                        {/* Display subscales */}
                        <div className="border border-gray-200 bg-gray-50/50 rounded p-2 text-[11px] mb-6 font-mono space-y-1">
                          <div className="font-bold border-b border-gray-200 pb-1 mb-1 text-gray-700 font-sans uppercase text-[9px] tracking-wide">Métricas Secundárias:</div>
                          {Object.entries(selectedEvent.rawEntry?.metadata?.psicometrikData?.calculatedScores?.subscales || {}).map(([key, val]) => (
                            <div key={key} className="flex justify-between items-center">
                              <span>{key}:</span>
                              <span className="font-bold text-gray-800">{String(val)}</span>
                            </div>
                          ))}
                        </div>

                        {/* Markdown body render */}
                        <div className="text-sm text-gray-800 leading-relaxed font-sans mt-4">
                          {selectedEvent.rawEntry?.metadata?.psicometrikData?.aiReportText ? (
                            <div className="prose prose-sm max-w-none animate-in fade-in text-gray-800">
                              {renderMarkdown(selectedEvent.rawEntry?.metadata?.psicometrikData?.aiReportText)}
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">Nenhum laudo IA gerado para este prontuário.</span>
                          )}
                        </div>
                      </div>
                    )}

                    {selectedEvent.type === 'ihs' && (
                      <IhsResultViewer assessment={selectedEvent.rawEntry?.metadata?.ihsData} />
                    )}

                    {selectedEvent.type === 'ysq' && (
                      <YsqResultViewer assessment={selectedEvent.rawEntry?.metadata?.ysqData} />
                    )}

                    {selectedEvent.type === 'rid' && (
                      <RidResultViewer entry={selectedEvent.rawEntry?.metadata?.ridData} />
                    )}

                    {selectedEvent.type === 'thp' && (
                      <ThpResultViewer record={selectedEvent.rawEntry?.metadata?.thpData} />
                    )}

                    {selectedEvent.type === 'tdah' && (
                      <TdahResultViewer assessment={selectedEvent.rawEntry?.metadata?.tdahData} />
                    )}

                    {selectedEvent.type === 'tdah-ecosystem' && (
                      <TdahEcosystemResultViewer assessment={selectedEvent.rawEntry?.metadata?.ecosystemData} />
                    )}
                    {selectedEvent.type === 'tdm-ecosystem' && (
                      <TdmEcosystemResultViewer assessment={selectedEvent.rawEntry?.metadata?.ecosystemData} />
                    )}
                  </div>
                  <div className="w-full">
                     {selectedEvent.file?.conteudoArquivo.includes('data:image') ? (
                       <div className="flex flex-col items-center justify-center min-h-[400px] bg-bg-sidebar/20 rounded-[2rem] border border-dashed border-border-subtle p-8">
                         <img src={selectedEvent.file.conteudoArquivo} alt={selectedEvent.file.nomeArquivo} className="max-w-full max-h-[50vh] rounded-2xl shadow-2xl border border-white/5 mb-6" />
                         <div className="flex items-center gap-4">
                           <a 
                             href={selectedEvent.file?.conteudoArquivo} 
                             download={selectedEvent.file?.nomeArquivo}
                             className="flex items-center gap-3 px-8 py-4 bg-primary text-bg-deep rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-primary-hover transition-all shadow-xl shadow-primary/20"
                           >
                             <Download size={18} /> Baixar Arquivo
                           </a>
                           <button 
                             onClick={() => handleOpenInNewTab(selectedEvent.file)}
                             className="flex items-center gap-3 px-8 py-4 bg-bg-sidebar text-text-main border border-border-subtle rounded-2xl font-black text-[10px] uppercase tracking-widest hover:border-primary/50 transition-all cursor-pointer"
                           >
                             Abrir em Nova Aba
                           </button>
                         </div>
                       </div>
                     ) : selectedEvent.file?.tipoArquivo.includes('pdf') || selectedEvent.file?.nomeArquivo.toLowerCase().endsWith('.pdf') ? (
                       <div className="space-y-6">
                         <div className="w-full h-[55vh] rounded-[2rem] overflow-hidden border border-border-subtle bg-bg-sidebar shadow-2xl">
                           <iframe 
                             src={selectedEvent.file.conteudoArquivo} 
                             title={selectedEvent.file.nomeArquivo} 
                             className="w-full h-full border-none bg-white"
                           />
                         </div>
                         <div className="flex items-center justify-center gap-4">
                           <a 
                             href={selectedEvent.file?.conteudoArquivo} 
                             download={selectedEvent.file?.nomeArquivo}
                             className="flex items-center gap-3 px-8 py-4 bg-primary text-bg-deep rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-primary-hover transition-all shadow-xl shadow-primary/20"
                           >
                             <Download size={18} /> Baixar PDF
                           </a>
                           <button 
                             onClick={() => handleOpenInNewTab(selectedEvent.file)}
                             className="flex items-center gap-3 px-8 py-4 bg-bg-sidebar text-text-main border border-border-subtle rounded-2xl font-black text-[10px] uppercase tracking-widest hover:border-primary/50 transition-all cursor-pointer"
                           >
                             Abrir em Nova Aba
                           </button>
                         </div>
                       </div>
                     ) : selectedEvent.file?.tipoArquivo.includes('html') || selectedEvent.file?.nomeArquivo.toLowerCase().endsWith('.html') ? (
                       <div className="space-y-6">
                         <div className="w-full h-[55vh] rounded-[2rem] overflow-hidden border border-border-subtle bg-white shadow-2xl">
                           <iframe 
                             src={selectedEvent.file.conteudoArquivo} 
                             title={selectedEvent.file.nomeArquivo} 
                             className="w-full h-full border-none"
                           />
                         </div>
                         <div className="flex items-center justify-center gap-4">
                           <a 
                             href={selectedEvent.file?.conteudoArquivo} 
                             download={selectedEvent.file?.nomeArquivo}
                             className="flex items-center gap-3 px-8 py-4 bg-primary text-bg-deep rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-primary-hover transition-all shadow-xl shadow-primary/20"
                           >
                             <Download size={18} /> Baixar HTML
                           </a>
                           <button 
                             onClick={() => handleOpenInNewTab(selectedEvent.file)}
                             className="flex items-center gap-3 px-8 py-4 bg-bg-sidebar text-text-main border border-border-subtle rounded-2xl font-black text-[10px] uppercase tracking-widest hover:border-primary/50 transition-all cursor-pointer"
                           >
                             Abrir em Nova Aba
                           </button>
                         </div>
                       </div>
                     ) : (
                       <div className="flex flex-col items-center justify-center min-h-[400px] bg-bg-sidebar/20 rounded-[2rem] border border-dashed border-border-subtle gap-8 p-8">
                         <div className="flex flex-col items-center gap-4">
                           <div className="w-24 h-24 rounded-3xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                             <File size={48} />
                           </div>
                           <div className="text-center">
                             <p className="text-lg font-bold text-text-main">{selectedEvent.file?.nomeArquivo}</p>
                             <p className="text-sm text-text-dim uppercase tracking-widest">{selectedEvent.file?.tipoArquivo}</p>
                           </div>
                         </div>
                         <div className="flex items-center gap-4">
                           <a 
                             href={selectedEvent.file?.conteudoArquivo} 
                             download={selectedEvent.file?.nomeArquivo}
                             className="flex items-center gap-3 px-8 py-4 bg-primary text-bg-deep rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-primary-hover transition-all shadow-xl shadow-primary/20"
                           >
                             <Download size={18} /> Baixar Arquivo
                           </a>
                           <button 
                             onClick={() => handleOpenInNewTab(selectedEvent.file)}
                             className="flex items-center gap-3 px-8 py-4 bg-bg-sidebar text-text-main border border-border-subtle rounded-2xl font-black text-[10px] uppercase tracking-widest hover:border-primary/50 transition-all cursor-pointer"
                           >
                             Abrir em Nova Aba
                           </button>
                         </div>
                       </div>
                     )}
                  </div>
                </>
              )}
              </div>

              {isEditingEvent ? (
                <div className="p-8 border-t border-border-subtle bg-bg-sidebar/50 flex justify-end gap-4 shrink-0 font-sans">
                  <button onClick={() => setIsEditingEvent(false)} className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-text-dim hover:text-text-main">
                    Ver Original
                  </button>
                  <button 
                    onClick={handleSaveEditedEvent}
                    className="flex items-center gap-3 px-10 py-4 bg-primary text-bg-deep rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-primary-hover transition-all shadow-xl shadow-primary/25"
                  >
                    <Save size={18} /> Salvar Alterações
                  </button>
                </div>
              ) : (
                (selectedEvent.type === 'evolution' || selectedEvent.type === 'attachment') && (
                  <div className="p-8 border-t border-border-subtle bg-bg-sidebar/50 flex justify-between items-center gap-4 shrink-0 font-sans">
                    {/* Left: Delete */}
                    <div>
                      <button 
                        onClick={() => {
                          if (window.confirm("Deseja realmente excluir este item permanentemente?")) {
                            if (selectedEvent.type === 'evolution') {
                              handleDeleteEntry(selectedEvent.timestamp);
                            } else {
                              handleDeleteAttachment(selectedEvent.file.id);
                            }
                            setSelectedEvent(null);
                          }
                        }}
                        className="flex items-center gap-2 px-6 py-3.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer shadow-md"
                      >
                        <Trash2 size={14} /> Excluir
                      </button>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-3">
                      {selectedEvent.type === 'evolution' ? (
                        <>
                          <button 
                            onClick={() => triggerSingleFileImport(selectedEvent)}
                            className="flex items-center gap-2 px-6 py-3.5 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-bg-deep border border-emerald-500/25 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer shadow-md"
                          >
                            <Upload size={14} /> Importar Texto
                          </button>
                          <button 
                            onClick={() => handleExportSingleEvent(selectedEvent)}
                            className="flex items-center gap-2 px-6 py-3.5 bg-blue-500/10 hover:bg-blue-500 text-blue-400 hover:text-white border border-blue-500/25 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer shadow-md"
                          >
                            <Download size={14} /> Exportar HTML
                          </button>
                          <button 
                            onClick={() => setIsEditingEvent(true)}
                            className="flex items-center gap-2 px-6 py-3.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer shadow-md"
                          >
                            <Edit size={14} /> Editar Evolução
                          </button>
                        </>
                      ) : (
                        <>
                          <button 
                            onClick={() => triggerSingleFileImport(selectedEvent)}
                            className="flex items-center gap-2 px-6 py-3.5 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-bg-deep border border-emerald-500/25 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer shadow-md"
                          >
                            <Upload size={14} /> Substituir Arquivo
                          </button>
                          <button 
                            onClick={() => handleExportSingleEvent(selectedEvent)}
                            className="flex items-center gap-2 px-6 py-3.5 bg-blue-500/10 hover:bg-blue-500 text-blue-400 hover:text-white border border-blue-500/25 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer shadow-md"
                          >
                            <Download size={14} /> Baixar
                          </button>
                          <button 
                            onClick={() => triggerEditAttachmentName(selectedEvent)}
                            className="flex items-center gap-2 px-6 py-3.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer shadow-md"
                          >
                            <Edit size={14} /> Renomear
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Fullscreen Timeline Overlay */}
      <AnimatePresence>
        {isTimelineFullscreen && (
          <div className="fixed inset-0 z-[100] bg-bg-deep flex flex-col p-10 overflow-hidden font-sans">
            <div className="flex items-center justify-between border-b border-border-subtle pb-6 mb-8 uppercase shrink-0">
              <div>
                <h2 className="text-2xl font-display font-black text-text-main tracking-tight flex items-center gap-3">
                  <Clock size={28} className="text-primary" /> Linha do Tempo: {selectedPatient?.nome}
                </h2>
                <p className="text-[10px] font-black text-text-dim uppercase tracking-[0.3em] mt-1">Histórico Clínico Unificado Integrado (Tela Cheia)</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1 bg-bg-sidebar/40 p-1.5 rounded-2xl border border-border-subtle">
                  <button
                    onClick={() => setTimelineViewMode('vertical')}
                    className={cn(
                      "px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer",
                      timelineViewMode === 'vertical' ? "bg-primary text-bg-deep shadow-lg shadow-primary/20" : "text-text-dim hover:text-text-main"
                    )}
                  >
                    Vertical
                  </button>
                  <button
                    onClick={() => setTimelineViewMode('horizontal')}
                    className={cn(
                      "px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer",
                      timelineViewMode === 'horizontal' ? "bg-primary text-bg-deep shadow-lg shadow-primary/20" : "text-text-dim hover:text-text-main"
                    )}
                  >
                    Horizontal
                  </button>
                </div>
                <button
                  onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
                  className="flex items-center gap-2 px-4 py-2 bg-bg-sidebar hover:bg-white/5 border border-border-subtle rounded-xl text-[9px] font-black uppercase tracking-widest text-text-dim transition-all cursor-pointer"
                >
                  <History size={12} className={cn("transition-transform", sortOrder === 'asc' && "rotate-180")} />
                  {sortOrder === 'desc' ? 'Mais recentes' : 'Mais antigos'}
                </button>
                <button
                  onClick={() => setIsTimelineFullscreen(false)}
                  className="p-3 bg-bg-sidebar hover:bg-bg-card rounded-2xl transition-all text-text-dim hover:text-red-400 border border-border-subtle cursor-pointer"
                  title="Fechar Tela Cheia"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            
            <div className="flex-grow overflow-y-auto pr-2 scroller-hide">
              {renderTimeline()}
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
