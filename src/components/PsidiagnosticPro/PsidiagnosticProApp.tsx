import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  History as HistoryIcon, 
  User, 
  Users, 
  Zap, 
  Plus, 
  Trash2, 
  Brain, 
  X,
  Upload,
  FileText,
  Download,
  ClipboardCheck,
  CheckCircle2,
  File,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DiagnosticRecord, PatientData } from './types';
import { analyzePsidiagnosticAssessment } from '../../services/geminiService';
import { exportToHtml } from './utils/export';
import { cn } from '../../lib/utils';
import { db } from '../../lib/db';
import { dbWrapper } from './lib/psidiagnosticDbWrapper';
import {
  collectPatientDiagnosticSources,
  DiagnosticSourceCategory,
  DiagnosticSourceItem,
} from './lib/prontuarioSourceCollector';
import { Toaster, toast } from 'react-hot-toast';

// Helper components
import { ResultView } from './components/ResultView';
import { HistoryView } from './components/HistoryView';

interface PsidiagnosticProAppProps {
  activePatientId?: string | null;
  lockPatient?: boolean;
  userId?: string;
  onClose?: () => void;
}

interface UploadedFile {
  id: string;
  name: string;
  type: string;
  size: number;
  textContent?: string;
  base64Data?: string;
}

const cleanHtmlText = (htmlStr: string): string => {
  let cleaned = htmlStr.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  cleaned = cleaned.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  cleaned = cleaned.replace(/<[^>]*>/g, ' ');
  cleaned = cleaned.replace(/&nbsp;/g, ' ')
                   .replace(/&lt;/g, '<')
                   .replace(/&gt;/g, '>')
                   .replace(/&quot;/g, '"')
                   .replace(/&amp;/g, '&');
  return cleaned.replace(/\s+/g, ' ').trim();
};

export default function PsidiagnosticProApp({ activePatientId, lockPatient = false, userId, onClose }: PsidiagnosticProAppProps) {
  const [activeTab, setActiveTab] = useState<'test' | 'history'>('test');
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [prontuarioSources, setProntuarioSources] = useState<DiagnosticSourceItem[]>([]);
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>([]);
  const [sourceCategoryFilter, setSourceCategoryFilter] = useState<'all' | DiagnosticSourceCategory>('all');
  const [isLoadingSources, setIsLoadingSources] = useState<boolean>(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [assessments, setAssessments] = useState<DiagnosticRecord[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentResult, setCurrentResult] = useState<DiagnosticRecord | null>(null);

  const [settings, setSettings] = useState({
    professionalName: 'Psicólogo(a)',
    professionalCRP: '',
    professionalLogo: '',
    professionalSignature: ''
  });

  // Load from Dexie settings
  useEffect(() => {
    const loadSystemSettings = async () => {
      try {
        const items = await db.settings.toArray();
        const s: any = {};
        items.forEach(item => {
          s[item.key] = item.value;
        });
        setSettings({
          professionalName: (!s.appTitle || s.appTitle === 'Sistema de Gestão para Psicólogos') ? 'Psicólogo(a)' : s.appTitle,
          professionalCRP: s.psychCrp || '',
          professionalLogo: s.appLogo || '',
          professionalSignature: s.psychSignature || ''
        });
      } catch (err) {
        console.error("Failed to load settings:", err);
      }
    };
    loadSystemSettings();
  }, []);

  // Load patients and pre-select
  useEffect(() => {
    const loadPatients = async () => {
      const all = (await db.pacientes.toArray()).filter(p => p.status !== 'inativo' || String(p.id) === String(activePatientId));
      setPatients(all);
      if (activePatientId) {
        setSelectedPatientId(String(activePatientId));
      }
    };
    loadPatients();
  }, [activePatientId]);

  const loadProntuarioSources = async (pid: string, showToast = false) => {
    if (!pid) {
      setProntuarioSources([]);
      setSelectedSourceIds([]);
      return;
    }
    setIsLoadingSources(true);
    try {
      const items = await collectPatientDiagnosticSources(pid);
      setProntuarioSources(items);
      // Pre-select all discovered clinical sources by default
      setSelectedSourceIds(items.map((it) => it.id));
      if (showToast) {
        toast.success(`${items.length} registro(s) carregado(s) do prontuário!`);
      }
    } catch (err) {
      console.error('Erro ao coletar fontes do prontuário:', err);
    } finally {
      setIsLoadingSources(false);
    }
  };

  // Load history & prontuario sources when selectedPatientId changes
  useEffect(() => {
    const loadHistory = async () => {
      if (selectedPatientId) {
        const loadedHistory = await dbWrapper.getHistory(selectedPatientId);
        setAssessments(loadedHistory);
        await loadProntuarioSources(selectedPatientId, false);
      } else {
        setAssessments([]);
        setProntuarioSources([]);
        setSelectedSourceIds([]);
      }
    };
    loadHistory();
  }, [selectedPatientId]);

  const toggleSourceSelection = (id: string) => {
    setSelectedSourceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredProntuarioSources =
    sourceCategoryFilter === 'all'
      ? prontuarioSources
      : prontuarioSources.filter((s) => s.category === sourceCategoryFilter);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      const isText = file.type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.html') || file.name.endsWith('.json');
      
      reader.onload = (event: any) => {
        let textContent: string | undefined = undefined;
        if (isText) {
          const rawText = event.target.result as string;
          textContent = file.name.endsWith('.html') ? cleanHtmlText(rawText) : rawText;
        }
        const newFile: UploadedFile = {
          id: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9),
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size,
          textContent,
          base64Data: !isText ? event.target.result : undefined
        };
        setUploadedFiles(prev => [...prev, newFile]);
        toast.success(`Arquivo ${file.name} anexado com sucesso!`);
      };

      if (isText) {
        reader.readAsText(file);
      } else {
        reader.readAsDataURL(file);
      }
    });
  };

  const handleRemoveFile = (id: string) => {
    setUploadedFiles(uploadedFiles.filter(f => f.id !== id));
    toast.success('Arquivo removido.');
  };

  const handleSimulate = () => {
    if (!selectedPatientId) {
      toast.error('Por favor, selecione um paciente para simular!');
      return;
    }
    setSelectedSourceIds(prontuarioSources.map((s) => s.id));
    setUploadedFiles([
      {
        id: 'mock-f1',
        name: 'exame_neuropsicologico_escola.txt',
        type: 'text/plain',
        size: 1024,
        textContent: 'Paciente demonstra dificuldades severas de atenção concentrada e alternada em ambiente escolar. Escores na escala WISC-IV apontam déficit em memória de trabalho (percentil 12) e velocidade de processamento (percentil 18). Desempenho acadêmico prejudicado em leitura e matemática.'
      },
      {
        id: 'mock-f2',
        name: 'triagem_clinica_hospital.txt',
        type: 'text/plain',
        size: 512,
        textContent: 'Encaminhamento hospitalar devido a picos agudos de ansiedade e sintomas somáticos (palpitação, sudorese, dispneia). Avaliação médica descartou comprometimento cardiovascular ou respiratório orgânico.'
      }
    ]);
    toast.success('Simulação de documentos carregada com sucesso!');
  };

  const handleSubmit = async () => {
    if (!selectedPatientId) {
      toast.error('Por favor, selecione um paciente antes de analisar!');
      return;
    }

    const selectedSources = prontuarioSources.filter((s) => selectedSourceIds.includes(s.id));
    
    if (selectedSources.length === 0 && uploadedFiles.length === 0) {
      toast.error('Selecione pelo menos um documento do prontuário ou anexe um arquivo externo para processar.');
      return;
    }

    const patientObj = patients.find(p => String(p.id) === String(selectedPatientId));
    if (!patientObj) return;

    setIsAnalyzing(true);
    try {
      const pData: PatientData = {
        name: patientObj.nome,
        age: patientObj.nascimento ? String(new Date().getFullYear() - new Date(patientObj.nascimento).getFullYear()) : 'N/D',
        psychologistName: settings.professionalName,
        crp: settings.professionalCRP
      };

      // 1. Build structured prontuario package strictly from user-selected documents
      const prontuarioText = selectedSources.map((s) => s.fullText).join('\n\n');

      // 2. Parse external files
      let filesText = '';
      uploadedFiles.forEach(f => {
        filesText += `Arquivo: ${f.name} (Tipo: ${f.type})\n`;
        if (f.textContent) {
          filesText += `Conteúdo do documento:\n${f.textContent}\n`;
        } else {
          filesText += `[Documento não-texto ou imagem anexada. Nome: ${f.name}]\n`;
        }
        filesText += `\n`;
      });

      // 3. AI Analysis
      let analysis = '';
      try {
        const binaryFiles = uploadedFiles
          .filter(f => f.base64Data)
          .map(f => {
            const parts = f.base64Data!.split(',');
            const base64 = parts[1] || parts[0];
            return {
              data: base64,
              mimeType: f.type
            };
          });

        analysis = await analyzePsidiagnosticAssessment(
          { name: pData.name, age: pData.age },
          prontuarioText,
          filesText,
          binaryFiles
        );
      } catch (err: any) {
        console.error("Erro ao gerar análise Psicodiagnóstico via IA:", err);
        toast.error('Não foi possível gerar a análise da IA, mas o laudo foi salvo localmente.');
        analysis = 'Não foi possível gerar a análise técnica de IA no momento do salvamento.';
      }

      const newRecord: DiagnosticRecord = {
        id: Date.now().toString(),
        patient: pData,
        hasProntuarioData: selectedSources.length > 0 && prontuarioText.length > 0,
        uploadedFilesCount: uploadedFiles.length + selectedSources.length,
        aiAnalysis: analysis,
        createdAt: new Date().toISOString(),
        savedProntuarioText: prontuarioText || undefined,
        savedFilesText: filesText || undefined
      };

      const updated = await dbWrapper.saveEntry(newRecord, selectedPatientId, userId);
      setAssessments(updated);
      setCurrentResult(newRecord);
      toast.success('Laudo psicodiagnóstico gerado com sucesso!');
    } catch (error) {
      console.error(error);
      toast.error('Erro ao processar e salvar o laudo.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDeleteAssessment = async (id: string) => {
    if (!selectedPatientId) return;
    if (window.confirm('Tem certeza que deseja excluir permanentemente este laudo psicodiagnóstico?')) {
      try {
        const updated = await dbWrapper.deleteEntry(id, selectedPatientId, userId);
        setAssessments(updated);
        toast.success('Laudo excluído com sucesso.');
      } catch (err) {
        console.error(err);
        toast.error('Erro ao deletar laudo.');
      }
    }
  };

  const handleExport = (assessment: DiagnosticRecord) => {
    exportToHtml(assessment);
  };

  return (
    <div className="h-full min-h-0 w-full flex flex-col bg-bg-deep text-text-main font-sans overflow-hidden select-none relative">
      {/* HEADER COMPONENT */}
      <header className="h-14 bg-bg-card border-b border-border-subtle px-6 flex items-center justify-between shrink-0 relative z-50">
        <div className="flex items-center gap-3">
          <div className="bg-[#8b5cf6] h-8 w-8 rounded-lg flex items-center justify-center text-white font-black transition-transform hover:scale-105">
            <FileSpreadsheet size={16} />
          </div>
          <h1 className="text-sm font-bold tracking-tight text-text-main flex items-center gap-2">
            Psidiagnostic
            <span className="text-[#8b5cf6] font-black">Pro</span> 
          </h1>
        </div>
        
        {/* PATIENT SELECTOR DROPDOWN */}
        <div className="flex items-center gap-2">
          <Users size={14} className="text-text-dim" />
          <select
            value={selectedPatientId}
            onChange={(e) => {
              setSelectedPatientId(e.target.value);
              setCurrentResult(null);
              setUploadedFiles([]);
            }}
            disabled={lockPatient}
            className={cn(
              "bg-bg-sidebar border border-border-subtle text-text-main text-xs font-bold uppercase tracking-wider rounded-xl px-4 py-2 outline-none focus:border-[#8b5cf6] transition-all max-w-[200px] truncate",
              lockPatient && "opacity-75 cursor-not-allowed border-transparent"
            )}
          >
            <option value="" className="bg-bg-card text-text-dim">-- Selecionar Paciente --</option>
            {(patients || []).map(p => (
              <option key={`pd-patient-opt-${p.id}`} value={p.id} className="bg-bg-card text-text-main">
                {p.nome}
              </option>
            ))}
          </select>
        </div>

        {/* TOP BUTTONS & SUB-TABS */}
        <div className="flex items-center gap-3">
          {activeTab === 'test' && !currentResult && selectedPatientId && (
            <div className="flex items-center gap-2">
              <button 
                onClick={handleSimulate}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#8b5cf6]/5 hover:bg-[#8b5cf6]/10 border border-[#8b5cf6]/20 hover:border-[#8b5cf6]/45 rounded-xl text-[9px] font-black uppercase tracking-widest text-[#8b5cf6] transition-all cursor-pointer"
              >
                <Zap size={11} /> Simular
              </button>
              
              <button
                onClick={handleSubmit}
                disabled={isAnalyzing}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-all active:scale-95 cursor-pointer"
              >
                {isAnalyzing ? (
                  <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Brain size={11} />
                )}
                Gerar Laudo Psicodiagnóstico
              </button>
            </div>
          )}
          <div className="flex gap-1 bg-bg-sidebar p-1 rounded-xl border border-border-subtle/50">
            {[
              { id: 'test', label: 'Avaliação' },
              { id: 'history', label: 'Laudos Arquivados' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setCurrentResult(null);
                }}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer",
                  activeTab === tab.id && !currentResult
                    ? "bg-bg-card text-[#8b5cf6] border border-border-subtle shadow-sm" 
                    : "text-text-dim hover:text-text-main"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>
      
      {/* MAIN CONTAINER */}
      <main className="flex-1 flex overflow-auto relative">
        {!selectedPatientId ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40 p-12 bg-bg-deep">
            <FileSpreadsheet size={48} className="text-[#8b5cf6] mb-4 animate-pulse" />
            <h3 className="text-xs font-black uppercase tracking-widest text-text-main">Nenhum Paciente Selecionado</h3>
            <p className="text-[10px] font-black uppercase tracking-widest text-text-dim mt-2 max-w-sm leading-relaxed">
              Por favor, selecione um paciente no topo da janela para começar a preencher as fontes psicodiagnósticas ou visualizar o histórico de laudos.
            </p>
          </div>
        ) : (
          <div className="w-full flex-1 flex flex-col overflow-auto">
            {/* Form Tab Panel */}
            <div className={cn("w-full flex-1 flex flex-col overflow-auto", (activeTab === 'test' && !currentResult) ? "block" : "hidden")}>
              <div className="flex flex-1 overflow-auto w-full relative">
                  {/* Left panel info & stats */}
                  <aside className="w-64 border-r border-border-subtle bg-bg-sidebar/30 p-6 flex flex-col gap-6 overflow-y-auto scroller-hide shrink-0 hidden md:flex">
                    <div>
                      <h3 className="text-[9px] font-black text-text-dim uppercase tracking-[0.2em] mb-4">Paciente</h3>
                      <div className="bg-bg-card border border-border-subtle p-4 rounded-2xl space-y-3">
                        <div className="flex flex-col">
                          <span className="text-[9px] font-bold text-text-dim/60 uppercase">Nome</span>
                          <span className="font-bold text-xs truncate">{patients.find(p => String(p.id) === String(selectedPatientId))?.nome || 'N/D'}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[9px] font-bold text-text-dim/60 uppercase">Idade</span>
                          <span className="font-bold text-xs">
                            {(() => {
                              const p = patients.find(p => String(p.id) === String(selectedPatientId));
                              return p?.nascimento ? `${new Date().getFullYear() - new Date(p.nascimento).getFullYear()} anos` : 'N/D';
                            })()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-border-subtle pt-6">
                      <h3 className="text-[9px] font-black text-text-dim uppercase tracking-[0.2em] mb-4">Fontes de Entrada</h3>
                      <div className="space-y-3 text-[10px] text-text-dim font-bold uppercase tracking-wider">
                        <div className="flex justify-between items-center">
                          <span>Do Prontuário:</span>
                          <span className="px-2 py-0.5 rounded text-[9px] font-black text-purple-300 bg-purple-500/15">
                            {selectedSourceIds.length} / {prontuarioSources.length}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Arquivos Externos:</span>
                          <span className="text-[#8b5cf6] font-black">{uploadedFiles.length}</span>
                        </div>
                      </div>
                    </div>
                  </aside>

                  {/* Right main workspace split into Upload Column + Selectable Sources Workspace */}
                  <div className="flex-1 flex flex-col lg:flex-row overflow-auto bg-bg-deep">
                    {/* Left Config Column: Summary + External Upload */}
                    <div className="w-full lg:w-[320px] lg:border-r border-border-subtle p-6 overflow-y-auto scroller-hide shrink-0 bg-bg-sidebar/10">
                      <h2 className="text-sm font-bold tracking-tight text-text-main mb-5 flex items-center gap-2">
                        <FileSpreadsheet size={16} className="text-[#8b5cf6]" /> Fontes Psicodiagnósticas
                      </h2>
                      
                      <div className="space-y-5">
                        {/* Prontuário Sync Card */}
                        <div className="p-4 rounded-2xl border border-purple-500/30 bg-purple-500/5 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-xs text-text-main">Acesso Direto ao Prontuário</h4>
                            <button
                              type="button"
                              onClick={() => loadProntuarioSources(selectedPatientId, true)}
                              disabled={isLoadingSources}
                              className="p-1.5 rounded-lg bg-bg-card border border-border-subtle text-purple-300 hover:bg-purple-500/15 transition-colors cursor-pointer"
                              title="Atualizar lista de registros do prontuário"
                            >
                              <RefreshCw size={12} className={isLoadingSources ? 'animate-spin' : ''} />
                            </button>
                          </div>
                          <p className="text-[10px] text-text-dim leading-relaxed font-medium">
                            Selecione ao lado exatamente quais relatórios de <strong>RIDs, IHS, YSQ, IHP, Linha da Vida, PCI, DFC, PsicoMetrik e Evoluções</strong> devem ser processados neste diagnóstico.
                          </p>
                          <div className="text-[10px] font-bold text-purple-300">
                            {selectedSourceIds.length} de {prontuarioSources.length} documento(s) marcado(s)
                          </div>
                        </div>

                        {/* File Upload Box */}
                        <div className="space-y-2.5">
                          <label className="text-[9px] font-bold text-text-dim uppercase tracking-wider">Anexar Documentos Externos (Opcional)</label>
                          <label className="flex flex-col items-center justify-center p-5 border border-border-subtle border-dashed rounded-[1.5rem] bg-bg-card hover:bg-bg-sidebar/45 hover:border-[#8b5cf6]/30 cursor-pointer transition-all group text-center">
                            <Upload className="text-text-dim/40 group-hover:text-[#8b5cf6] mb-2 transition-colors" size={22} />
                            <span className="text-[9px] font-black text-text-dim uppercase tracking-widest">Selecionar arquivos</span>
                            <span className="text-[8px] font-bold text-text-dim/40 uppercase tracking-tighter mt-1">HTML, PDF, TXT, PNG, JPG (MÁX 5MB)</span>
                            <input 
                              type="file" 
                              multiple 
                              className="hidden" 
                              onChange={handleFileUpload} 
                              accept=".html,.pdf,.txt,.jpeg,.jpg,.png" 
                            />
                          </label>
                        </div>

                        {/* Uploaded external files compact list */}
                        {uploadedFiles.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-[9px] font-black text-text-dim uppercase tracking-widest">
                              Anexos Externos ({uploadedFiles.length})
                            </div>
                            {uploadedFiles.map((file) => (
                              <div 
                                key={file.id}
                                className="p-2.5 bg-bg-card border border-border-subtle rounded-xl flex items-center justify-between gap-2"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <File size={13} className="text-[#8b5cf6] shrink-0" />
                                  <span className="text-[11px] font-semibold text-text-main truncate">{file.name}</span>
                                </div>
                                <button
                                  onClick={() => handleRemoveFile(file.id)}
                                  className="p-1 text-text-dim/60 hover:text-rose-400 rounded cursor-pointer shrink-0"
                                  title="Remover"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Main Column: Selectable Checkboxes of Patient's Prontuário Documents */}
                    <div className="flex-1 p-6 overflow-y-auto scroller-hide select-text space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="text-xs font-black text-text-main uppercase tracking-widest flex items-center gap-2">
                            Documentos &amp; Relatórios do Paciente ({selectedSourceIds.length}/{prontuarioSources.length})
                          </h2>
                          <p className="text-[10px] text-text-dim mt-0.5">
                            Marque os relatórios que deseja cruzar na inteligência psicodiagnóstica.
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedSourceIds(filteredProntuarioSources.map((s) => s.id))}
                            disabled={filteredProntuarioSources.length === 0}
                            className="px-2.5 py-1 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-[10px] font-bold text-purple-300 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            Selecionar Todos
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedSourceIds([])}
                            disabled={selectedSourceIds.length === 0}
                            className="px-2.5 py-1 rounded-lg bg-bg-card hover:bg-bg-sidebar border border-border-subtle text-[10px] font-bold text-text-dim transition-colors cursor-pointer disabled:opacity-40"
                          >
                            Limpar
                          </button>
                        </div>
                      </div>

                      {/* Category Filter Pills */}
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { id: 'all', label: `Todos (${prontuarioSources.length})` },
                          { id: 'rid', label: `RIDs (${prontuarioSources.filter((s) => s.category === 'rid').length})` },
                          { id: 'escalas', label: `Escalas IHS/YSQ/IHP (${prontuarioSources.filter((s) => s.category === 'escalas').length})` },
                          { id: 'linha_vida', label: `Linha da Vida (${prontuarioSources.filter((s) => s.category === 'linha_vida').length})` },
                          { id: 'formulacao', label: `PCI / DFC (${prontuarioSources.filter((s) => s.category === 'formulacao').length})` },
                          { id: 'ecossistemas', label: `PsicoMetrik / Ecossistemas (${prontuarioSources.filter((s) => s.category === 'ecossistemas').length})` },
                          { id: 'prontuario', label: `Evoluções / Anamnese (${prontuarioSources.filter((s) => s.category === 'prontuario').length})` },
                        ].map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSourceCategoryFilter(cat.id as any)}
                            className={cn(
                              'px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer',
                              sourceCategoryFilter === cat.id
                                ? 'bg-[#8b5cf6] border-[#8b5cf6] text-white'
                                : 'bg-bg-card border-border-subtle text-text-dim hover:text-text-main'
                            )}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>

                      {/* Selectable Checklist */}
                      {isLoadingSources ? (
                        <div className="py-12 text-center text-xs text-text-dim">
                          Carregando relatórios e escalas do prontuário...
                        </div>
                      ) : filteredProntuarioSources.length === 0 ? (
                        <div className="text-center py-14 bg-bg-card/40 rounded-[2rem] border border-border-subtle border-dashed">
                          <FileText size={24} className="mx-auto text-text-dim mb-3" />
                          <p className="text-[10px] font-black text-text-dim uppercase tracking-widest">
                            Nenhum registro encontrado nesta categoria
                          </p>
                          <p className="text-[10px] text-text-dim/60 mt-1 max-w-xs mx-auto">
                            Salve RIDs, escalas (IHS, YSQ, IHP), Linha da Vida ou PCI no prontuário deste paciente para selecioná-los aqui.
                          </p>
                        </div>
                      ) : (
                        <div className="grid gap-2.5">
                          {filteredProntuarioSources.map((item) => {
                            const isChecked = selectedSourceIds.includes(item.id);
                            return (
                              <label
                                key={item.id}
                                className={cn(
                                  'p-3.5 rounded-2xl border flex items-start gap-3 cursor-pointer transition-all',
                                  isChecked
                                    ? 'bg-[#8b5cf6]/10 border-[#8b5cf6]/45 shadow-sm'
                                    : 'bg-bg-card/60 border-border-subtle hover:border-[#8b5cf6]/25 opacity-70 hover:opacity-100'
                                )}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleSourceSelection(item.id)}
                                  className="mt-1 w-4 h-4 rounded accent-[#8b5cf6] cursor-pointer shrink-0"
                                />
                                <div className="flex-1 min-w-0 space-y-1">
                                  <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className={cn('px-2 py-0.5 rounded-md text-[9px] font-black uppercase border shrink-0', item.badgeColor)}>
                                        {item.badge}
                                      </span>
                                      <span className="font-bold text-xs text-text-main truncate">
                                        {item.title}
                                      </span>
                                    </div>
                                    <span className="text-[10px] font-mono text-text-dim shrink-0">
                                      {item.date}
                                    </span>
                                  </div>
                                  {item.preview && (
                                    <p className="text-[11px] text-text-dim line-clamp-2 leading-relaxed">
                                      {item.preview}
                                    </p>
                                  )}
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

            {/* History Tab Panel */}
            <div className={cn("flex-grow overflow-y-auto p-6 bg-bg-deep scroller-hide select-text", (activeTab === 'history' && !currentResult) ? "block" : "hidden")}>
              <HistoryView 
                key="history"
                assessments={assessments} 
                onView={setCurrentResult} 
                onDelete={handleDeleteAssessment}
              />
            </div>

            {/* Result View Container */}
            {currentResult && (
              <div className="flex-grow overflow-y-auto p-6 bg-bg-deep w-full scroller-hide select-text">
                <ResultView 
                  key="result"
                  assessment={currentResult} 
                  onBack={() => setCurrentResult(null)} 
                  onExport={() => handleExport(currentResult)}
                  onUpdateAnalysis={async (newAnalysis) => {
                    if (!selectedPatientId) return;
                    const updatedRecord = { ...currentResult, aiAnalysis: newAnalysis };
                    const updated = await dbWrapper.saveEntry(updatedRecord, selectedPatientId, userId);
                    setAssessments(updated);
                    setCurrentResult(updatedRecord);
                  }}
                />
              </div>
            )}
          </div>
        )}
      </main>

      <Toaster 
        position="bottom-right"
        toastOptions={{
          className: 'rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-2xl border border-border-subtle bg-bg-card text-text-main',
        }}
      />
    </div>
  );
}
