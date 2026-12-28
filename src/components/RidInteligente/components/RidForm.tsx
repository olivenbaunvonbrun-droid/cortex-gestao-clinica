import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Wand2, Save, AlertCircle, Loader2, BrainCircuit, Activity, BookOpen, Search, X, Printer, Upload, Sparkles, HelpCircle, ListFilter, Plus } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { toast } from 'react-hot-toast';
import { RidEntry, AppSettings } from '../types';
import { analyzeRid } from '../services/geminiService';
import { generateClinicalFieldFilling, generateClinicalFieldQuestions } from '../../../services/geminiService';
import { ClinicalQuestionsModal, QuestionItem } from '../../Common/ClinicalQuestionsModal';
import { ClinicalBoardWindow, ClinicalBoardTab } from '../../Common/ClinicalBoardWindow';
import { MANUAL_EMOTIONAL_NEEDS } from '../../../data/contextualFunctionalManual';
import { cn } from '../lib/utils';
import { storage } from '../lib/storage';
import { encryption } from '../lib/encryption';
import { sanitizeAnalysis } from '../lib/stringUtils';
import { CLINICAL_SUGGESTIONS_DB } from '../../BibliotecaAvaliacao/components/ClinicalSuggestionsHelper';
import { 
  SCHEMAS_DATA, 
  NEEDS_DATA, 
  BASIC_EMOTIONS, 
  COGNITIVE_DISTORTIONS,
  SITUATION_SUGGESTIONS,
  BEHAVIOR_SUGGESTIONS,
  CONSEQUENCE_SUGGESTIONS,
  STRESSOR_GROUPS,
  STRESSOR_SUGGESTIONS
} from '../constants';
import { ClinicalLibrary } from './ClinicalLibrary';
import { generateClinicalReportHTML } from '../lib/exportUtils';
import { ConfirmationModal } from './ConfirmationModal';

interface RidFormProps {
  key?: any;
  onSave: (entry: RidEntry) => void;
  onCancel?: () => void;
  initialData?: RidEntry;
  settings: AppSettings;
  patientId?: string;
  patientName?: string;
  patientAge?: string;
  isSaving?: boolean;
  existingRids?: RidEntry[];
  onOpenBatchModal?: () => void;
}

export function splitAndCleanClinicalTags(input: any): string[] {
  if (!input) return [];

  if (Array.isArray(input)) {
    return input.flatMap(it => splitAndCleanClinicalTags(it)).filter(Boolean);
  }

  let text = String(input).trim();
  if (!text) return [];

  // Check for raw JSON format (e.g., {"TEXT": "...", "itens": [...], "tags": [...]})
  if (text.startsWith('{') || text.includes('"TEXT"') || text.includes('"text"') || text.includes('"itens"') || text.includes('"tags"')) {
    try {
      const parsed = JSON.parse(text);
      if (parsed.itens && Array.isArray(parsed.itens)) {
        return parsed.itens.map((it: any) => {
          const nome = (it.nome || it.name || it.item || '').trim();
          const just = (it.justificativa || it.explanation || it.desc || '').trim();
          return just ? `${nome}: ${just}` : nome;
        }).filter(Boolean);
      }
      if (parsed.tags && Array.isArray(parsed.tags)) {
        return parsed.tags.flatMap((t: any) => splitAndCleanClinicalTags(t)).filter(Boolean);
      }
      if (parsed.text || parsed.TEXT) {
        text = String(parsed.text || parsed.TEXT);
      }
    } catch {
      // Regex stripping of JSON wrapper
      text = text.replace(/^{\s*"(?:TEXT|text|itens|tags)"\s*:\s*"?/i, '')
                 .replace(/"?\s*}\s*$/, '')
                 .replace(/\\n/g, '\n')
                 .replace(/\\"/g, '"');
    }
  }

  // Remove outer braces or quotation marks
  text = text.replace(/^[{\s"']+/, '').replace(/[}"'\s]+$/, '');

  // Split by newlines or bullet markers (*, •, -, or numbered list 1., 2.)
  const rawParts = text.split(/\r?\n|(?<=\n|^)\s*[-*•]\s+/g);
  const results: string[] = [];

  for (let part of rawParts) {
    let line = part.trim();
    if (!line) continue;

    // Strip bullet chars (*, -, •, numbers like "1.")
    line = line.replace(/^[-*•\d.)\s]+/, '').trim();
    // Strip surrounding quotes or braces
    line = line.replace(/^[{"'\s]+/, '').replace(/[}"'\s]+$/, '').trim();

    if (!line || line === '{' || line === '}' || /^"?(?:TEXT|text)"?:?$/i.test(line)) {
      continue;
    }

    const sep = line.indexOf(':');
    if (sep > 0) {
      let title = line.substring(0, sep).replace(/[*_#]/g, '').trim();
      let desc = line.substring(sep + 1).replace(/[*_#]/g, '').trim();

      title = title.replace(/^["'{]+/, '').replace(/["'}]+$/, '').trim();
      desc = desc.replace(/^["'{]+/, '').replace(/["'}]+$/, '').trim();

      if (/^(?:TEXT|ITENS|TAGS)$/i.test(title)) {
        if (desc) {
          results.push(...splitAndCleanClinicalTags(desc));
        }
        continue;
      }

      if (title) {
        results.push(desc ? `${title}: ${desc}` : title);
      }
    } else {
      const cleanLine = line.replace(/[*_#]/g, '').replace(/^["'{]+/, '').replace(/["'}]+$/, '').trim();
      if (cleanLine && !/^(?:TEXT|ITENS|TAGS)$/i.test(cleanLine)) {
        results.push(cleanLine);
      }
    }
  }

  return results.filter(Boolean);
}

function parseClinicalTag(rawTag: string): { title: string; desc?: string } {
  let trimmed = (rawTag || '').trim();
  if (!trimmed) return { title: '' };

  // Strip leading/trailing JSON markers
  trimmed = trimmed.replace(/^[{\s"']+/, '').replace(/[}"'\s]+$/, '').trim();
  if (/^"?TEXT"?:/i.test(trimmed)) {
    trimmed = trimmed.replace(/^"?TEXT"?:\s*"?/i, '').replace(/"?$/, '').trim();
  }

  const sepIdx = trimmed.indexOf(':');
  if (sepIdx > 0) {
    let title = trimmed.substring(0, sepIdx).trim();
    let desc = trimmed.substring(sepIdx + 1).trim();

    title = title.replace(/^["'{*]+/, '').replace(/["'}*]+$/, '').trim();
    desc = desc.replace(/^["'{*]+/, '').replace(/["'}*]+$/, '').trim();

    if (/^TEXT$/i.test(title)) {
      const sub = parseClinicalTag(desc);
      return sub.title ? sub : { title: desc };
    }

    if (desc.length > 0) {
      return { title, desc };
    }
    return { title };
  }

  const cleanTitle = trimmed.replace(/^["'{*]+/, '').replace(/["'}*]+$/, '').trim();
  return { title: cleanTitle };
}

export function RidForm({ onSave, onCancel, initialData, settings, patientId, patientName, patientAge, isSaving = false, existingRids = [], onOpenBatchModal }: RidFormProps) {
  const [formData, setFormData] = useState<Omit<RidEntry, 'id' | 'date' | 'analysis'>>(() => {
    if (initialData) {
      const initialEmotions = Array.isArray(initialData.emocoes) && initialData.emocoes.length > 0
        ? initialData.emocoes
        : (initialData.emocao?.name ? [{ name: initialData.emocao.name, intensity: initialData.emocao.intensity ?? 50 }] : []);
      return {
        patientName: '',
        patientAge: '',
        situacao: '',
        pensamento: '',
        emocao: initialEmotions[0] || { name: '', intensity: 50 },
        comportamento: '',
        consequenciasCurtoPrazo: initialData.consequenciasCurtoPrazo || (initialData as any).consequencias || '',
        consequenciasLongoPrazo: initialData.consequenciasLongoPrazo || '',
        ...initialData,
        // Normalização e separação em tags clínicas independentes e limpas
        estressores: splitAndCleanClinicalTags(initialData.estressores),
        necessidade: splitAndCleanClinicalTags(initialData.necessidade),
        esquema: splitAndCleanClinicalTags(initialData.esquema),
        emocoes: initialEmotions,
      };
    }
    return {
      patientName: '',
      patientAge: '',
      situacao: '',
      estressores: [],
      necessidade: [],
      esquema: [],
      pensamento: '',
      emocao: { name: '', intensity: 50 },
      emocoes: [],
      comportamento: '',
      consequenciasCurtoPrazo: '',
      consequenciasLongoPrazo: '',
    };
  });
  const [customEmotionName, setCustomEmotionName] = useState('');
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<string | undefined>(initialData?.analysis);
  const [error, setError] = useState<string | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);
  const [libraryMinimized, setLibraryMinimized] = useState(false);
  const [libraryMaximized, setLibraryMaximized] = useState(false);
  const [librarySnapState, setLibrarySnapState] = useState<any>(null);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isPrintConfirmOpen, setIsPrintConfirmOpen] = useState(false);
  const [lastGeneratedReport, setLastGeneratedReport] = useState<string | null>(null);

  // Import Modal States
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [importFiles, setImportFiles] = useState<File[]>([]);
   const [isImporting, setIsImporting] = useState(false);

  // Controle de ativação do Dropdown de Sessões de Atendimento
  const [isAutoFillEnabled, setIsAutoFillEnabled] = useState(false);
  const [sessionRecords, setSessionRecords] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [isExtractingSession, setIsExtractingSession] = useState(false);

  // Estados de Preenchimento Clínico Direto e Perguntas Socráticas
  const [fillingField, setFillingField] = useState<string | null>(null);
  const [askingField, setAskingField] = useState<string | null>(null);
  const [questionsModal, setQuestionsModal] = useState<{
    isOpen: boolean;
    fieldLabel: string;
    fieldName: string;
    questions: QuestionItem[];
  }>({
    isOpen: false,
    fieldLabel: '',
    fieldName: '',
    questions: []
  });

  const getSuggestionsForRidField = (fieldName: string): any[] => {
    switch (fieldName) {
      case 'situacao':
        return SITUATION_SUGGESTIONS;
      case 'estressores':
        return STRESSOR_SUGGESTIONS;
      case 'necessidade':
        return NEEDS_DATA.flatMap(c => 
          ((c as any).items || c.needs || []).map((n: any) => typeof n === 'string' ? n : n.name)
        );
      case 'esquema':
        return SCHEMAS_DATA.flatMap(d => d.schemas).map(s => s.name);
      case 'pensamento':
        return COGNITIVE_DISTORTIONS.map(d => d.name);
      case 'emocao':
        return BASIC_EMOTIONS.map(e => e.name);
      case 'comportamento':
        return Array.isArray(BEHAVIOR_SUGGESTIONS) 
          ? BEHAVIOR_SUGGESTIONS 
          : [...(BEHAVIOR_SUGGESTIONS.maladaptive || []), ...(BEHAVIOR_SUGGESTIONS.adaptive || [])];
      case 'consequenciasCurtoPrazo':
        return CONSEQUENCE_SUGGESTIONS.shortTerm;
      case 'consequenciasLongoPrazo':
        return CONSEQUENCE_SUGGESTIONS.longTerm;
      default:
        return [];
    }
  };

  const handleFieldFill = async (fieldName: string, fieldLabel: string) => {
    const situation = formData.situacao?.trim();
    if (!situation && fieldName !== 'situacao') {
      toast.error("Preencha primeiro o campo '1. Situação Ocorrente' para que a IA possa analisar e sugerir o preenchimento.", { duration: 4500 });
      return;
    }

    setFillingField(fieldName);
    try {
      const availableSuggestions = getSuggestionsForRidField(fieldName);
      const res = await generateClinicalFieldFilling({
        tool: 'RID',
        field: fieldName,
        fieldLabel,
        situation: situation || formData.pensamento || 'Análise de situação clínica',
        patientContext: {
          name: patientName,
          age: patientAge
        },
        availableSuggestions
      });

      // Extrai apenas as sugestões do catálogo selecionadas pela IA, sem justificativas e sem limites
      const selected = (res.selectedSuggestions && res.selectedSuggestions.length > 0)
        ? res.selectedSuggestions
        : (res.tags && res.tags.length > 0)
          ? res.tags
          : (res.itens && res.itens.length > 0)
            ? res.itens.map(it => it.nome)
            : [];

      // Higienização para garantir que não haja texto de justificativa anexado (ex: "Nome: justificativa" vira "Nome")
      const cleanItems = selected
        .map(item => item.split(':')[0].replace(/^[•\s*-]+/, '').trim())
        .filter(Boolean);

      if (fieldName === 'necessidade' || fieldName === 'esquema' || fieldName === 'estressores') {
        const itemsToInsert = cleanItems.length > 0 
          ? cleanItems 
          : (res.text ? splitAndCleanClinicalTags(res.text).map(t => t.split(':')[0].trim()) : []);

        if (itemsToInsert.length > 0) {
          setFormData(prev => {
            const currentList = ((prev as any)[fieldName] as string[]) || [];
            const existing = new Set(currentList);
            itemsToInsert.forEach(t => existing.add(t));
            return { ...prev, [fieldName]: Array.from(existing) };
          });
          toast.success(
            fieldName === 'necessidade'
              ? "Necessidades do catálogo inseridas com sucesso!"
              : fieldName === 'esquema'
                ? "Esquemas do catálogo inseridos com sucesso!"
                : "Estressores inseridos com sucesso!"
          );
        } else {
          toast("Nenhum item do catálogo correspondeu diretamente ao relato.");
        }
      } else if (fieldName === 'emocao') {
        const emoNames = cleanItems.length > 0 ? cleanItems : (res.emotion?.name ? [res.emotion.name] : res.text ? [res.text] : []);
        if (emoNames.length > 0) {
          setFormData(prev => {
            const existing = [...(prev.emocoes || [])];
            for (const name of emoNames) {
              const clean = name.trim();
              if (!clean) continue;
              if (!existing.some(e => e.name.toLowerCase() === clean.toLowerCase())) {
                existing.push({ name: clean, intensity: res.emotion?.intensity ?? 60 });
              }
            }
            const primary = existing[0] || { name: '', intensity: 50 };
            return { ...prev, emocoes: existing, emocao: primary };
          });
          toast.success(`Emoção(ões) identificada(s): ${emoNames.join(', ')}`);
        }
      } else if (fieldName === 'pensamento') {
        const itemsToInsert = cleanItems.length > 0 ? cleanItems : (res.text ? [res.text.trim()] : []);
        if (itemsToInsert.length > 0) {
          setFormData(prev => {
            const current = prev.pensamento?.trim() || '';
            const newText = itemsToInsert.map(d => `[Distorção: ${d}]`).join('\n');
            const newVal = current ? `${current}\n${newText}` : newText;
            return { ...prev, pensamento: newVal };
          });
          toast.success("Distorções cognitivas inseridas!");
        }
      } else {
        // situacao, comportamento, consequenciasCurtoPrazo, consequenciasLongoPrazo
        const itemsToInsert = cleanItems.length > 0 ? cleanItems : (res.text ? [res.text.trim()] : []);
        if (itemsToInsert.length > 0) {
          setFormData(prev => {
            const current = ((prev as any)[fieldName] as string) || '';
            const newText = itemsToInsert.join('\n');
            const newVal = current.trim() ? `${current}\n${newText}` : newText;
            return { ...prev, [fieldName]: newVal };
          });
          toast.success(`Campo "${fieldLabel}" preenchido com as sugestões!`);
        }
      }
    } catch (err: any) {
      console.error("Erro ao preencher campo via IA:", err);
      toast.error("Falha ao analisar campo: " + (err.message || err));
    } finally {
      setFillingField(null);
    }
  };

  const handleFieldAsk = async (fieldName: string, fieldLabel: string) => {
    const situation = formData.situacao?.trim();
    if (!situation && fieldName !== 'situacao') {
      toast.error("Preencha primeiro o campo '1. Situação Ocorrente' para que a IA formule perguntas socráticas direcionadas.", { duration: 4500 });
      return;
    }

    setAskingField(fieldName);
    try {
      const availableSuggestions = getSuggestionsForRidField(fieldName);
      const questions = await generateClinicalFieldQuestions({
        tool: 'RID',
        field: fieldName,
        fieldLabel,
        situation: situation || 'Situação clínica não relatada detalhadamente',
        patientContext: {
          name: patientName,
          age: patientAge
        },
        availableSuggestions
      });

      setQuestionsModal({
        isOpen: true,
        fieldLabel,
        fieldName,
        questions
      });
    } catch (err: any) {
      console.error("Erro ao gerar perguntas clínicas:", err);
      toast.error("Falha ao gerar perguntas socráticas: " + (err.message || err));
    } finally {
      setAskingField(null);
    }
  };

  const handleInsertQuestionIntoField = (questionText: string) => {
    const field = questionsModal.fieldName;
    if (!field) return;
    if (field === 'situacao' || field === 'pensamento' || field === 'comportamento' || field === 'consequenciasCurtoPrazo' || field === 'consequenciasLongoPrazo') {
      setFormData(prev => {
        const current = (prev as any)[field] as string;
        const annotation = `[Inquérito Socrático: "${questionText}"]`;
        const newVal = current && current.trim() ? `${current}\n${annotation}` : annotation;
        return { ...prev, [field]: newVal };
      });
    } else {
      navigator.clipboard.writeText(questionText);
      toast.success("Pergunta copiada para a área de transferência!");
    }
  };

  useEffect(() => {
    if (!patientId) {
      setSessionRecords([]);
      setSelectedSessionId('');
      return;
    }
    const loadSessions = async () => {
      try {
        const { dbWrapper } = await import('../../RegistroAtendimento/lib/registroDbWrapper');
        const list = await dbWrapper.getHistory(patientId);
        setSessionRecords(list || []);
        if (list && list.length > 0) {
          setSelectedSessionId(list[0].id || '');
        } else {
          setSelectedSessionId('');
        }
      } catch (e) {
        console.error("Erro ao carregar registros de atendimento:", e);
      }
    };
    loadSessions();
  }, [patientId]);

  // Auto-limpeza e separação de tags antigas ou com artefatos JSON para garantir caixas independentes
  useEffect(() => {
    setFormData(prev => {
      const cleanNec = splitAndCleanClinicalTags(prev.necessidade);
      const cleanEsq = splitAndCleanClinicalTags(prev.esquema);
      const isNecSame = cleanNec.length === prev.necessidade.length && cleanNec.every((v, i) => v === prev.necessidade[i]);
      const isEsqSame = cleanEsq.length === prev.esquema.length && cleanEsq.every((v, i) => v === prev.esquema[i]);
      if (!isNecSame || !isEsqSame) {
        return { ...prev, necessidade: cleanNec, esquema: cleanEsq };
      }
      return prev;
    });
  }, []);

  const handleExtractFromSelectedSession = async () => {
    if (!selectedSessionId) {
      toast.error("Selecione um registro de atendimento no menu suspenso.");
      return;
    }
    const session = sessionRecords.find(s => String(s.id) === String(selectedSessionId));
    if (!session) {
      toast.error("Registro de atendimento não encontrado.");
      return;
    }

    const f = session.fields || {};
    const cleanHtml = (html?: string) => html ? html.replace(/<[^>]*>/g, " ").trim() : "";

    const sessionContent = `
SESSÃO CLÍNICA: Nº ${f.numeroSessao || 'N/A'} - Data: ${f.dataAtendimento || ''} - Cód: ${f.codigoRegistro || ''}
Paciente: ${f.nomeCliente || patientName || ''}
Motivo / Queixa: ${cleanHtml(f.motivoConsulta)}
Relato da Sessão: ${cleanHtml(f.relatoCliente)}
Intervenções Clínicas: ${cleanHtml(f.intervencoes)}
Observações Semiológicas: ${cleanHtml(f.observacoes)}
Insights Emergentes: ${cleanHtml(f.insights)}
Percepção do Paciente: ${cleanHtml(f.percepcaoCliente)}
Tarefas Intersessão: ${cleanHtml(f.tarefas)}
Planejamento: ${cleanHtml(f.planejamento)}
    `.trim();

    if (!sessionContent || sessionContent.length < 30) {
      toast.error("O registro selecionado não possui conteúdo clínico suficiente.");
      return;
    }

    setIsExtractingSession(true);
    try {
      const { extractRidFromText } = await import('../../../services/geminiService');
      const data = await extractRidFromText(sessionContent);

      setFormData(prev => ({
        ...prev,
        situacao: data.situacao || prev.situacao,
        pensamento: data.pensamento || prev.pensamento,
        comportamento: data.comportamento || prev.comportamento,
        consequenciasCurtoPrazo: data.consequenciasCurtoPrazo || prev.consequenciasCurtoPrazo,
        consequenciasLongoPrazo: data.consequenciasLongoPrazo || prev.consequenciasLongoPrazo,
        emocao: data.emocao ? {
          name: data.emocao.name || prev.emocao.name,
          intensity: data.emocao.intensity !== undefined ? data.emocao.intensity : prev.emocao.intensity
        } : prev.emocao,
        necessidade: data.necessidade && data.necessidade.length > 0 ? splitAndCleanClinicalTags(data.necessidade) : prev.necessidade,
        esquema: data.esquema && data.esquema.length > 0 ? splitAndCleanClinicalTags(data.esquema) : prev.esquema,
        sourceSessionId: String(session.id),
        sourceSessionCode: f.codigoRegistro || undefined,
        sourceSessionLabel: `Sessão ${f.numeroSessao ? `#${f.numeroSessao}` : ''} • ${f.dataAtendimento || ''}`.trim()
      }));

      toast.success("Campos do RID preenchidos com IA a partir da sessão!");
      if (isImportModalOpen) setIsImportModalOpen(false);
    } catch (err: any) {
      console.error("Erro ao extrair dados para o RID:", err);
      toast.error("Falha ao extrair dados clínicos com IA: " + (err.message || err));
    } finally {
      setIsExtractingSession(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files).slice(0, 4);
      setImportFiles(selectedFiles);
    }
  };

  const handleProcessImport = async () => {
    let combinedText = pastedText.trim();

    if (importFiles.length > 0) {
      setIsImporting(true);
      try {
        const filesTextPromises = importFiles.map(file => {
          return new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
              const htmlContent = event.target?.result as string;
              const parser = new DOMParser();
              const doc = parser.parseFromString(htmlContent, 'text/html');
              resolve(doc.body.textContent || '');
            };
            reader.onerror = (err) => reject(err);
            reader.readAsText(file);
          });
        });

        const filesTexts = await Promise.all(filesTextPromises);
        combinedText += "\n" + filesTexts.join("\n");
      } catch (err) {
        console.error("Erro ao ler arquivos:", err);
        toast.error("Erro ao ler um ou mais arquivos.");
        setIsImporting(false);
        return;
      }
    }

    if (!combinedText.trim()) {
      toast.error("Por favor, digite algum texto ou anexe pelo menos um arquivo.");
      setIsImporting(false);
      return;
    }

    setIsImporting(true);
    try {
      const { extractRidFromText } = await import('../../../services/geminiService');
      const data = await extractRidFromText(combinedText);
      
      setFormData(prev => ({
        ...prev,
        situacao: data.situacao || prev.situacao,
        pensamento: data.pensamento || prev.pensamento,
        comportamento: data.comportamento || prev.comportamento,
        consequenciasCurtoPrazo: data.consequenciasCurtoPrazo || prev.consequenciasCurtoPrazo,
        consequenciasLongoPrazo: data.consequenciasLongoPrazo || prev.consequenciasLongoPrazo,
        emocao: data.emocao ? {
          name: data.emocao.name || prev.emocao.name,
          intensity: data.emocao.intensity !== undefined ? data.emocao.intensity : prev.emocao.intensity
        } : prev.emocao,
        necessidade: data.necessidade && data.necessidade.length > 0 ? splitAndCleanClinicalTags(data.necessidade) : prev.necessidade,
        esquema: data.esquema && data.esquema.length > 0 ? splitAndCleanClinicalTags(data.esquema) : prev.esquema
      }));

      toast.success("Dados extraídos e preenchidos com sucesso!");
      setIsImportModalOpen(false);
      setPastedText('');
      setImportFiles([]);
    } catch (err: any) {
      console.error(err);
      toast.error("Falha ao extrair dados clínicos com IA: " + (err.message || err));
    } finally {
      setIsImporting(false);
    }
  };

  const [activeSuggestionField, setActiveSuggestionField] = useState<'situacao' | 'estressores' | 'necessidade' | 'esquema' | 'pensamento' | 'emocao' | 'comportamento' | 'consequenciasCurtoPrazo' | 'consequenciasLongoPrazo' | null>(null);

  const syncEmotions = (nextList: { name: string; intensity: number }[]) => {
    const primary = nextList.length > 0
      ? [...nextList].sort((a, b) => b.intensity - a.intensity)[0]
      : { name: '', intensity: 50 };
    setFormData(prev => ({
      ...prev,
      emocoes: nextList,
      emocao: primary
    }));
  };

  const handleToggleEmotion = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const current = formData.emocoes || [];
    const exists = current.some(e => e.name.toLowerCase() === clean.toLowerCase());
    if (exists) {
      syncEmotions(current.filter(e => e.name.toLowerCase() !== clean.toLowerCase()));
    } else {
      syncEmotions([...current, { name: clean, intensity: 60 }]);
    }
  };

  const handleAddManualEmotion = () => {
    const clean = customEmotionName.trim();
    if (!clean) return;
    const current = formData.emocoes || [];
    if (!current.some(e => e.name.toLowerCase() === clean.toLowerCase())) {
      syncEmotions([...current, { name: clean, intensity: 60 }]);
    }
    setCustomEmotionName('');
  };

  const handleEmotionIntensityChange = (index: number, intensity: number) => {
    const current = [...(formData.emocoes || [])];
    if (!current[index]) return;
    current[index] = { ...current[index], intensity };
    syncEmotions(current);
  };

  const handleRemoveEmotion = (index: number) => {
    const current = [...(formData.emocoes || [])];
    current.splice(index, 1);
    syncEmotions(current);
  };

  const flatSchemas = SCHEMAS_DATA.flatMap(d => d.schemas);
  const allNeeds = NEEDS_DATA.flatMap(c => c.needs);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'emocao-name') {
      setFormData(prev => ({ ...prev, emocao: { ...prev.emocao, name: value } }));
    } else if (name === 'emocao-intensity') {
      setFormData(prev => ({ ...prev, emocao: { ...prev.emocao, intensity: parseInt(value) } }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSelectSuggestion = (field: 'necessidade' | 'esquema' | 'pensamento' | 'emocao' | 'situacao' | 'comportamento' | 'consequenciasCurtoPrazo' | 'consequenciasLongoPrazo', value: string) => {
    if (field === 'necessidade' || field === 'esquema') {
      setFormData(prev => {
        const current = prev[field] as string[];
        if (current.includes(value)) return prev;
        return { ...prev, [field]: [...current, value] };
      });
    } else if (field === 'emocao') {
      setFormData(prev => ({ ...prev, emocao: { ...prev.emocao, name: value } }));
    } else if (field === 'pensamento') {
      setFormData(prev => {
        const current = prev.pensamento;
        const newValue = current ? `${current}\n[Distorção: ${value}] ` : `[Distorção: ${value}] `;
        return { ...prev, pensamento: newValue };
      });
    } else {
      setFormData(prev => {
        const current = prev[field] as string;
        const newValue = current ? `${current}\n${value}` : value;
        return { ...prev, [field]: newValue };
      });
    }
    setActiveSuggestionField(null);
  };

  const handleRemoveTag = (field: 'necessidade' | 'esquema' | 'estressores', index: number) => {
    setFormData(prev => {
      const current = [...(((prev as any)[field] as string[]) || [])];
      current.splice(index, 1);
      return { ...prev, [field]: current };
    });
  };

  const handleAddCustomTag = (field: 'necessidade' | 'esquema' | 'estressores', e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const value = e.currentTarget.value.trim();
      if (value) {
        setFormData(prev => {
          const current = (((prev as any)[field] as string[]) || []);
          if (current.includes(value)) return prev;
          return { ...prev, [field]: [...current, value] };
        });
        e.currentTarget.value = '';
      }
    }
  };

  const handleAnalyze = async () => {
    if (!formData.situacao || !formData.pensamento) {
      setError('Campos obrigatórios: Situação e Pensamentos.');
      return;
    }
    
    setError(null);
    setIsAnalyzing(true);
    try {
      const result = await analyzeRid(formData);
      setAnalysis(result);
      // Automatically save after successful analysis!
      const newEntry: RidEntry = {
        ...formData,
        patientName: patientName || formData.patientName || 'Paciente',
        patientAge: patientAge || formData.patientAge || '',
        id: initialData?.id || Date.now().toString(),
        date: initialData?.date || new Date().toISOString(),
        analysis: result,
      };
      onSave(newEntry);
      toast.success('Análise de IA concluída e salva no prontuário!');
    } catch (err: any) {
      setError(err.message);
      toast.error(`Erro na IA: ${err?.message || 'Verifique sua Chave API nas Configurações'}. Salvando registro localmente...`, { duration: 7000 });
      const fallbackAnalysis = 'Não foi possível gerar a análise técnica de IA no momento.';
      setAnalysis(fallbackAnalysis);
      const newEntry: RidEntry = {
        ...formData,
        patientName: patientName || formData.patientName || 'Paciente',
        patientAge: patientAge || formData.patientAge || '',
        id: initialData?.id || Date.now().toString(),
        date: initialData?.date || new Date().toISOString(),
        analysis: fallbackAnalysis,
      };
      onSave(newEntry);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = () => {
    const newEntry: RidEntry = {
      ...formData,
      patientName: patientName || formData.patientName || 'Paciente',
      patientAge: patientAge || formData.patientAge || '',
      id: initialData?.id || Date.now().toString(),
      date: initialData?.date || new Date().toISOString(),
      analysis: analysis,
    };
    onSave(newEntry);
  };

  const handleLoadExample = () => {
    setFormData({
      patientName: '',
      patientAge: '',
      situacao: "Apresentação do projeto trimestral para a diretoria. O CEO entrou na sala inesperadamente durante minha fala.",
      estressores: ["Sobrecarga ocupacional / prazos rígidos", "Medo antecipatório de rejeição ou humilhação"],
      necessidade: ["Competência", "Validação", "Aprovação"],
      esquema: ["Defeituosidade", "Fracasso"],
      pensamento: "Eles vão perceber que não sei o que estou dizendo. Vou ser demitido. Todo mundo está vendo que estou tremendo.",
      emocao: { name: "Ansiedade", intensity: 85 },
      emocoes: [
        { name: "Ansiedade", intensity: 85 },
        { name: "Vergonha", intensity: 70 },
        { name: "Medo", intensity: 65 }
      ],
      comportamento: "Fuga: Encerrei a apresentação bruscamente para sair da sala.",
      consequenciasCurtoPrazo: "Alívio imediato da ansiedade.",
      consequenciasLongoPrazo: "Reforço do medo e perda de autoridade."
    });
    setAnalysis(undefined);
    toast.success('Exemplo clínico carregado!');
  };

  const handleClearFields = () => {
    setFormData({
      patientName: '',
      patientAge: '',
      situacao: '',
      estressores: [],
      necessidade: [],
      esquema: [],
      pensamento: '',
      emocao: { name: '', intensity: 50 },
      emocoes: [],
      comportamento: '',
      consequenciasCurtoPrazo: '',
      consequenciasLongoPrazo: '',
    });
    setCustomEmotionName('');
    setAnalysis(undefined);
    setError(null);
    toast.success('Campos limpos');
  };

  const handleExportHTML = () => {
    if (!analysis) return;
    
    const entry: RidEntry = {
      ...formData,
      patientName: patientName || formData.patientName || 'Paciente',
      patientAge: patientAge || formData.patientAge || '',
      id: initialData?.id || Date.now().toString(),
      date: initialData?.date || new Date().toISOString(),
      analysis: analysis,
    };

    const patientFileName = entry.patientName.replace(/\s+/g, '_');
    const dateFormatted = new Date(entry.date).toISOString().replace(/[:.]/g, '-').split('Z')[0];
    const fileName = `${patientFileName}_Protocolo_RID_${dateFormatted}.html`;

    const htmlContent = generateClinicalReportHTML(entry, settings);
    setLastGeneratedReport(htmlContent);
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    
    // Also offer to open in new tab for immediate printing
    setTimeout(() => {
      setIsPrintConfirmOpen(true);
    }, 500);
  };

  const handlePrintReport = () => {
    if (lastGeneratedReport) {
      const newWin = window.open();
      if (newWin) {
        newWin.document.write(lastGeneratedReport);
        newWin.document.close();
      }
    }
  };

  return (
    <div className="flex-1 flex overflow-auto bg-bg-deep relative select-none">
      {/* LEFT PANEL: INPUT FORM */}
      <section className="w-full lg:w-[640px] border-r border-border-subtle flex flex-col overflow-auto bg-bg-sidebar">
        <div className="p-4 border-b border-border-subtle flex justify-between items-center bg-bg-card/50">
          <h2 className="font-bold text-text-main flex items-center gap-2 text-xs uppercase tracking-wider">
            <span className="text-primary">🔍</span> Registro de Interação
          </h2>
          <div className="flex gap-3 items-center flex-wrap">
            <button
              type="button"
              onClick={() => setActiveSuggestionField(activeSuggestionField || 'situacao')}
              className="px-2.5 py-1 rounded-lg bg-primary/15 hover:bg-primary/25 border border-primary/35 text-[10px] font-black text-primary uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer"
              title="Abrir janela flutuante redimensionável com abas para Situação, Necessidade, Esquema, Emoções, Comportamento e Consequências"
            >
              <ListFilter size={12} /> Quadro Unificado (Abas)
            </button>
            <button 
              onClick={() => setIsImportModalOpen(true)}
              className="text-[10px] font-black text-primary hover:text-primary-hover uppercase tracking-widest flex items-center gap-1 transition-colors cursor-pointer animate-pulse-subtle"
            >
              <Upload size={12} /> Importar Registros
            </button>
            <button 
              onClick={() => { setShowLibrary(true); setLibraryMinimized(false); }}
              className="text-[10px] font-black text-primary hover:text-primary-hover uppercase tracking-widest flex items-center gap-1 transition-colors cursor-pointer"
            >
              <BookOpen size={12} /> Biblioteca
            </button>
            <div className="flex gap-2 border-l border-border-subtle pl-4">
              <button 
                onClick={handleLoadExample}
                className="text-[10px] font-black text-text-dim hover:text-primary uppercase tracking-widest transition-colors cursor-pointer"
              >
                Exemplo
              </button>
              <button 
                onClick={() => setIsResetConfirmOpen(true)}
                className="text-[10px] font-black text-text-dim hover:text-rose-500 uppercase tracking-widest transition-colors cursor-pointer"
              >
                Limpar
              </button>
            </div>
          </div>
        </div>
        
        <div className="flex-1 p-5 overflow-y-auto space-y-4 scroller-hide">
          {/* PATIENT HEADER */}
          <div className="grid grid-cols-3 gap-3 p-4 bg-bg-deep border border-border-subtle rounded-2xl mb-2">
            <div className="col-span-2 space-y-1">
              <span className="text-[10px] font-black text-text-dim uppercase tracking-widest pl-1">Nome do Paciente</span>
              <div className="w-full p-2.5 bg-bg-card border border-border-subtle rounded-xl text-xs font-semibold text-text-main truncate">
                {patientName || 'Nenhum Paciente Selecionado'}
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black text-text-dim uppercase tracking-widest pl-1 text-center block">Idade</span>
              <div className="w-full p-2.5 bg-bg-card border border-border-subtle rounded-xl text-xs font-semibold text-text-main text-center">
                {patientAge ? `${patientAge} anos` : '--'}
              </div>
            </div>
          </div>

          {/* SELETOR DE REGISTRO DE ATENDIMENTO (DROP-DOWN COM CONTROLE DE ATIVAÇÃO) */}
          <div className="p-3.5 bg-bg-card/70 border border-primary/25 rounded-2xl space-y-2.5 shadow-md">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isAutoFillEnabled}
                  onChange={(e) => setIsAutoFillEnabled(e.target.checked)}
                  className="w-4 h-4 rounded border-border-subtle text-primary focus:ring-primary/20 accent-primary cursor-pointer"
                />
                <span className="text-[10px] font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Sparkles size={13} className={isAutoFillEnabled ? "animate-pulse text-primary" : "text-text-dim"} /> 
                  Preenchimento Automático via Sessão de Atendimento
                </span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-bold text-text-dim">
                  {sessionRecords.length} {sessionRecords.length === 1 ? 'sessão gravada' : 'sessões gravadas'}
                </span>
                {onOpenBatchModal && sessionRecords.length > 0 && (
                  <button
                    type="button"
                    onClick={onOpenBatchModal}
                    className="px-2.5 py-1 rounded-lg bg-primary/15 hover:bg-primary/25 border border-primary/30 text-[9px] font-black uppercase tracking-wider text-primary transition-colors cursor-pointer"
                  >
                    Gerar em Lote
                  </button>
                )}
              </div>
            </div>

            {isAutoFillEnabled ? (
              <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-border-subtle/40">
                <select
                  value={selectedSessionId}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  disabled={sessionRecords.length === 0 || isExtractingSession}
                  className="flex-1 px-3 py-2 bg-bg-deep border border-border-subtle rounded-xl text-xs font-semibold text-text-main outline-none focus:border-primary cursor-pointer disabled:opacity-50 truncate"
                >
                  {sessionRecords.length === 0 ? (
                    <option value="">Nenhum registro de atendimento encontrado para este paciente</option>
                  ) : (
                    sessionRecords.map((s) => {
                      const f = s.fields || {};
                      const alreadyConverted = existingRids.some(
                        (r) =>
                          (r.sourceSessionId && String(r.sourceSessionId) === String(s.id)) ||
                          (r.sourceSessionCode && f.codigoRegistro && String(r.sourceSessionCode) === String(f.codigoRegistro))
                      );
                      const label = `${alreadyConverted ? '✓ [Já convertido] ' : ''}Sessão ${f.numeroSessao ? `#${f.numeroSessao}` : ''} • ${f.dataAtendimento || 'Sem data'} • Cód: ${f.codigoRegistro || s.id}`;
                      return (
                        <option key={s.id} value={s.id} className="bg-bg-card text-text-main">
                          {label}
                        </option>
                      );
                    })
                  )}
                </select>
                <button
                  type="button"
                  onClick={handleExtractFromSelectedSession}
                  disabled={sessionRecords.length === 0 || isExtractingSession || !selectedSessionId}
                  className="px-4 py-2 bg-primary hover:bg-primary/90 text-bg-deep font-black rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 text-xs uppercase tracking-wider cursor-pointer shrink-0 shadow-md shadow-primary/10"
                >
                  {isExtractingSession ? (
                    <>
                      <Loader2 size={13} className="animate-spin" /> Extraindo...
                    </>
                  ) : (
                    <>
                      <Sparkles size={13} /> Preencher RID via IA
                    </>
                  )}
                </button>
              </div>
            ) : (
              <p className="text-[9.5px] text-text-dim/80 italic pl-6">
                Modo direto ativo. Marque a caixa acima se desejar vincular e extrair dados de uma sessão gravada anteriormente.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1.5 rounded-xl transition-all relative">
              <div className="flex justify-between items-center mb-1.5 flex-wrap gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-text-dim pl-1">1. Situação Ocorrente</label>
                <div className="inline-flex items-center bg-bg-card/90 border border-border-subtle rounded-xl p-0.5 shadow-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => handleFieldAsk('situacao', '1. Situação Ocorrente')}
                    disabled={askingField === 'situacao'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-text-main hover:bg-white/5 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Sugerir perguntas investigativas para detalhar a situação com o paciente"
                  >
                    {askingField === 'situacao' ? <Loader2 size={10} className="animate-spin text-primary" /> : <HelpCircle size={11} className="text-primary/70" />}
                    <span>Perguntar</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => handleFieldFill('situacao', '1. Situação Ocorrente')}
                    disabled={fillingField === 'situacao'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-primary hover:text-primary-hover hover:bg-primary/10 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Formular clinicamente a situação com IA"
                  >
                    {fillingField === 'situacao' ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={11} />}
                    <span>Preencher</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button 
                    type="button"
                    onClick={() => setActiveSuggestionField(activeSuggestionField === 'situacao' ? null : 'situacao')}
                    className={cn(
                      "px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer",
                      activeSuggestionField === 'situacao'
                        ? "bg-primary text-bg-deep font-black shadow-sm"
                        : "text-text-dim hover:text-text-main hover:bg-white/5"
                    )}
                    title="Ver sugestões de situações comuns"
                  >
                    <ListFilter size={11} className={activeSuggestionField === 'situacao' ? "text-bg-deep" : "text-text-dim/60"} />
                    <span>Sugestões</span>
                  </button>
                </div>
              </div>
              <textarea
                name="situacao"
                value={formData.situacao || ''}
                onChange={handleChange}
                className="w-full h-20 p-3 bg-bg-deep border border-border-subtle rounded-xl text-xs font-semibold text-text-main leading-relaxed resize-none focus:outline-none focus:border-primary transition-all placeholder:text-text-dim/30"
                placeholder="O que aconteceu? Quem estava presente?"
              />
            </div>

            {/* 1B. ESTRESSORES (REAIS, DISTORCIDOS, INTEROCEPTIVOS E OPERAÇÕES ESTABELECEDORAS) */}
            <div className="col-span-2 space-y-1.5 relative">
              <div className="flex justify-between items-center mb-1 flex-wrap gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-rose-400 pl-1">
                  Estressores (Reais / Distorcidos / Interoceptivos)
                </label>
                <div className="inline-flex items-center bg-bg-card/90 border border-border-subtle rounded-xl p-0.5 shadow-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => handleFieldAsk('estressores', 'Estressores Reais ou Distorcidos')}
                    disabled={askingField === 'estressores'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-rose-400 hover:bg-white/5 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Perguntas investigativas para diferenciar estressores reais e distorcidos"
                  >
                    {askingField === 'estressores' ? <Loader2 size={10} className="animate-spin text-rose-400" /> : <HelpCircle size={11} className="text-rose-400/80" />}
                    <span>Perguntar</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => handleFieldFill('estressores', 'Estressores Reais ou Distorcidos')}
                    disabled={fillingField === 'estressores'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Identificar estressores reais e distorcidos via IA"
                  >
                    {fillingField === 'estressores' ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={11} />}
                    <span>Preencher</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => setActiveSuggestionField('estressores')}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-rose-400 hover:bg-rose-500/10 flex items-center gap-1 transition-all cursor-pointer"
                    title="Abrir aba de Estressores no Quadro Unificado"
                  >
                    <ListFilter size={11} />
                    <span>Quadro</span>
                  </button>
                </div>
              </div>
              <div className="w-full min-h-[48px] p-2 bg-bg-deep border border-border-subtle rounded-xl flex flex-wrap gap-1.5 items-center focus-within:border-rose-400/60 transition-all">
                {(formData.estressores || []).map((st, i) => (
                  <span
                    key={`${st}-${i}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-500/10 text-rose-300 border border-rose-500/25 text-[10px] font-black rounded-lg"
                  >
                    <span>{st}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag('estressores', i)}
                      className="hover:text-white cursor-pointer"
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  placeholder={(formData.estressores || []).length === 0 ? "Clique em 'Quadro' ou digite um estressor + Enter..." : "Adicionar outro estressor..."}
                  className="flex-1 min-w-[160px] bg-transparent border-none text-xs text-text-main focus:ring-0 p-1 placeholder:text-text-dim/40 outline-none"
                  onKeyDown={(e) => handleAddCustomTag('estressores', e)}
                />
              </div>
            </div>

            <div className="col-span-1 space-y-1.5 relative">
              <div className="flex justify-between items-center mb-1 flex-wrap gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-text-dim pl-1">2. Necessidade Básica</label>
                <div className="inline-flex items-center bg-bg-card/90 border border-border-subtle rounded-xl p-0.5 shadow-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => handleFieldAsk('necessidade', '2. Necessidade Básica')}
                    disabled={askingField === 'necessidade'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-text-main hover:bg-white/5 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Perguntas socráticas para investigar necessidades frustradas em sessão"
                  >
                    {askingField === 'necessidade' ? <Loader2 size={10} className="animate-spin text-primary" /> : <HelpCircle size={11} className="text-primary/70" />}
                    <span>Perguntar</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => handleFieldFill('necessidade', '2. Necessidade Básica')}
                    disabled={fillingField === 'necessidade'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-primary hover:text-primary-hover hover:bg-primary/10 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Preencher necessidades com IA a partir da Situação"
                  >
                    {fillingField === 'necessidade' ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={11} />}
                    <span>Preencher</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => setActiveSuggestionField('necessidade')}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-primary hover:bg-primary/10 flex items-center gap-1 transition-all cursor-pointer"
                    title="Abrir quadro infográfico flutuante de necessidades"
                  >
                    <ListFilter size={11} />
                    <span>Quadro</span>
                  </button>
                </div>
              </div>
              <div className="w-full min-h-[60px] p-2 bg-bg-deep border border-border-subtle rounded-xl flex flex-wrap gap-1.5 items-center focus-within:border-primary transition-all">
                {formData.necessidade.map((n, i) => {
                  const { title, desc } = parseClinicalTag(n);
                  if (!title) return null;
                  if (desc) {
                    return (
                      <div key={i} className="w-full p-2 bg-primary/10 border border-primary/25 rounded-xl text-left relative">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="text-[11px] font-black text-primary uppercase tracking-wider">{title}</span>
                          <button type="button" onClick={() => handleRemoveTag('necessidade', i)} className="p-0.5 text-text-dim hover:text-rose-400 cursor-pointer"><X size={12} /></button>
                        </div>
                        <p className="text-[11px] text-text-main/90 font-medium leading-relaxed">{desc}</p>
                      </div>
                    );
                  }
                  return (
                    <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 text-[10px] font-black rounded-lg uppercase tracking-wider">
                      <span>{title}</span>
                      <button type="button" onClick={() => handleRemoveTag('necessidade', i)} className="hover:text-primary-hover cursor-pointer"><X size={10} /></button>
                    </span>
                  );
                })}
                <input 
                  type="text"
                  placeholder={formData.necessidade.length === 0 ? "Clique em 'Quadro' ou digite + Enter..." : "Adicionar outra..."}
                  className="flex-1 min-w-[110px] bg-transparent border-none text-xs text-text-main focus:ring-0 p-1 placeholder:text-text-dim/40 outline-none"
                  onKeyDown={(e) => handleAddCustomTag('necessidade', e)}
                />
              </div>
            </div>
            
            <div className="col-span-1 space-y-1.5 relative">
              <div className="flex justify-between items-center mb-1 flex-wrap gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-text-dim pl-1">3. Esquema Ativado</label>
                <div className="inline-flex items-center bg-bg-card/90 border border-border-subtle rounded-xl p-0.5 shadow-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => handleFieldAsk('esquema', '3. Esquema Inicial Desadaptativo')}
                    disabled={askingField === 'esquema'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-amber-400 hover:bg-white/5 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Perguntas socráticas para rastrear esquemas desadaptativos ativos"
                  >
                    {askingField === 'esquema' ? <Loader2 size={10} className="animate-spin text-amber-400" /> : <HelpCircle size={11} className="text-amber-400/80" />}
                    <span>Perguntar</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => handleFieldFill('esquema', '3. Esquema Inicial Desadaptativo')}
                    disabled={fillingField === 'esquema'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Mapear e preencher Esquemas com IA a partir da Situação"
                  >
                    {fillingField === 'esquema' ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={11} />}
                    <span>Preencher</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => setActiveSuggestionField('esquema')}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-amber-400 hover:bg-amber-500/10 flex items-center gap-1 transition-all cursor-pointer"
                    title="Abrir quadro infográfico flutuante dos 18 Esquemas"
                  >
                    <ListFilter size={11} />
                    <span>Quadro</span>
                  </button>
                </div>
              </div>
              <div className="w-full min-h-[60px] p-2 bg-bg-deep border border-border-subtle rounded-xl flex flex-wrap gap-1.5 items-center focus-within:border-primary transition-all">
                {formData.esquema.map((s, i) => {
                  const { title, desc } = parseClinicalTag(s);
                  if (!title) return null;
                  if (desc) {
                    return (
                      <div key={i} className="w-full p-2 bg-amber-500/10 border border-amber-500/25 rounded-xl text-left relative">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="text-[11px] font-black text-amber-400 uppercase tracking-wider">{title}</span>
                          <button type="button" onClick={() => handleRemoveTag('esquema', i)} className="p-0.5 text-text-dim hover:text-rose-400 cursor-pointer"><X size={12} /></button>
                        </div>
                        <p className="text-[11px] text-text-main/90 font-medium leading-relaxed">{desc}</p>
                      </div>
                    );
                  }
                  return (
                    <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-black rounded-lg uppercase tracking-wider">
                      <span>{title}</span>
                      <button type="button" onClick={() => handleRemoveTag('esquema', i)} className="hover:text-amber-300 cursor-pointer"><X size={10} /></button>
                    </span>
                  );
                })}
                <input 
                  type="text"
                  placeholder={formData.esquema.length === 0 ? "Clique em 'Quadro' ou digite + Enter..." : "Adicionar outro..."}
                  className="flex-1 min-w-[110px] bg-transparent border-none text-xs text-text-main focus:ring-0 p-1 placeholder:text-text-dim/40 outline-none"
                  onKeyDown={(e) => handleAddCustomTag('esquema', e)}
                />
              </div>
            </div>

            <div className="col-span-2 space-y-1.5 relative">
              <div className="flex justify-between items-center mb-1.5 flex-wrap gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-text-dim pl-1">4. Pensamentos Automáticos</label>
                <div className="inline-flex items-center bg-bg-card/90 border border-border-subtle rounded-xl p-0.5 shadow-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => handleFieldAsk('pensamento', '4. Pensamento Automático')}
                    disabled={askingField === 'pensamento'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-text-main hover:bg-white/5 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Perguntas socráticas para capturar pensamentos automáticos em sessão"
                  >
                    {askingField === 'pensamento' ? <Loader2 size={10} className="animate-spin text-primary" /> : <HelpCircle size={11} className="text-primary/70" />}
                    <span>Perguntar</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => handleFieldFill('pensamento', '4. Pensamento Automático')}
                    disabled={fillingField === 'pensamento'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-primary hover:text-primary-hover hover:bg-primary/10 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Identificar e formular pensamentos automáticos via IA"
                  >
                    {fillingField === 'pensamento' ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={11} />}
                    <span>Preencher</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button 
                    type="button"
                    onClick={() => setActiveSuggestionField(activeSuggestionField === 'pensamento' ? null : 'pensamento')}
                    className={cn(
                      "px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer",
                      activeSuggestionField === 'pensamento'
                        ? "bg-primary text-bg-deep font-black shadow-sm"
                        : "text-text-dim hover:text-text-main hover:bg-white/5"
                    )}
                    title="Catálogo de distorções cognitivas"
                  >
                    <ListFilter size={11} className={activeSuggestionField === 'pensamento' ? "text-bg-deep" : "text-text-dim/60"} />
                    <span>Distorções</span>
                  </button>
                </div>
              </div>
              <textarea
                name="pensamento"
                value={formData.pensamento || ''}
                onChange={handleChange}
                className="w-full h-20 p-3 bg-bg-deep border border-border-subtle rounded-xl text-xs font-semibold text-text-main italic leading-relaxed resize-none focus:outline-none focus:border-primary transition-all placeholder:text-text-dim/30"
                placeholder="O que passou pela sua cabeça?"
              />
            </div>

            <div className="col-span-1 space-y-1.5 relative">
              <div className="flex justify-between items-center mb-1.5 flex-wrap gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-text-dim pl-1">5. Intensidade Emocional</label>
                <div className="inline-flex items-center bg-bg-card/90 border border-border-subtle rounded-xl p-0.5 shadow-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => handleFieldAsk('emocao', '5. Intensidade Emocional')}
                    disabled={askingField === 'emocao'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-text-main hover:bg-white/5 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Perguntas para explorar a vivência emocional e somática com o paciente"
                  >
                    {askingField === 'emocao' ? <Loader2 size={10} className="animate-spin text-primary" /> : <HelpCircle size={11} className="text-primary/70" />}
                    <span>Perguntar</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => handleFieldFill('emocao', '5. Intensidade Emocional')}
                    disabled={fillingField === 'emocao'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-primary hover:text-primary-hover hover:bg-primary/10 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Inferir emoção predominante e intensidade via IA"
                  >
                    {fillingField === 'emocao' ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={11} />}
                    <span>Preencher</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button 
                    type="button"
                    onClick={() => setActiveSuggestionField(activeSuggestionField === 'emocao' ? null : 'emocao')}
                    className={cn(
                      "px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer",
                      activeSuggestionField === 'emocao'
                        ? "bg-primary text-bg-deep font-black shadow-sm"
                        : "text-text-dim hover:text-text-main hover:bg-white/5"
                    )}
                    title="Ver sintomas físicos típicos"
                  >
                    <ListFilter size={11} className={activeSuggestionField === 'emocao' ? "text-bg-deep" : "text-text-dim/60"} />
                    <span>Sintomas</span>
                  </button>
                </div>
              </div>
              <div className="bg-bg-deep p-2.5 border border-border-subtle rounded-xl space-y-2.5">
                {(formData.emocoes || []).length === 0 ? (
                  <div className="text-[10px] text-text-dim/75 py-1 px-1 flex items-center justify-between gap-2">
                    <span>Nenhuma emoção selecionada. Use o <strong>Quadro</strong> ou digite abaixo:</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(formData.emocoes || []).map((emo, idx) => {
                      const catalogMatch = BASIC_EMOTIONS.find(
                        b => b.name.toLowerCase() === emo.name.toLowerCase()
                      );
                      return (
                        <div
                          key={`${emo.name}-${idx}`}
                          className="p-2 rounded-lg bg-bg-card/80 border border-border-subtle/70 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
                            <span className="text-cyan-300 uppercase tracking-wider truncate">
                              {emo.name}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono text-primary bg-primary/10 border border-primary/25 px-1.5 py-0.5 rounded">
                                {emo.intensity}%
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveEmotion(idx)}
                                className="text-text-dim hover:text-rose-400 cursor-pointer"
                                title="Remover emoção"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={emo.intensity}
                            onChange={(e) => handleEmotionIntensityChange(idx, parseInt(e.target.value, 10))}
                            className="w-full h-1.5 bg-bg-sidebar rounded-full appearance-none cursor-pointer accent-primary outline-none"
                          />
                          {catalogMatch && (
                            <p className="text-[9px] text-text-dim/80 leading-snug">
                              <strong className="text-cyan-400/90">Sintomas:</strong> {catalogMatch.symptoms}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Inserção manual de nova emoção */}
                <div className="flex items-center gap-1.5 pt-1 border-t border-border-subtle/50">
                  <input
                    type="text"
                    value={customEmotionName}
                    onChange={(e) => setCustomEmotionName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddManualEmotion();
                      }
                    }}
                    placeholder="Inserir emoção manualmente + Enter..."
                    className="flex-1 bg-transparent text-xs text-text-main placeholder:text-text-dim/40 outline-none px-1 py-1"
                  />
                  <button
                    type="button"
                    onClick={handleAddManualEmotion}
                    disabled={!customEmotionName.trim()}
                    className="px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-all"
                  >
                    <Plus size={10} /> Add
                  </button>
                </div>
              </div>
            </div>

            <div className="col-span-1 space-y-1.5 relative">
              <div className="flex justify-between items-center mb-1.5 flex-wrap gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-text-dim pl-1">6. Comportamento</label>
                <div className="inline-flex items-center bg-bg-card/90 border border-border-subtle rounded-xl p-0.5 shadow-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => handleFieldAsk('comportamento', '6. Resposta Comportamental')}
                    disabled={askingField === 'comportamento'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-text-main hover:bg-white/5 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Perguntas socráticas para rastrear a reação comportamental do paciente"
                  >
                    {askingField === 'comportamento' ? <Loader2 size={10} className="animate-spin text-primary" /> : <HelpCircle size={11} className="text-primary/70" />}
                    <span>Perguntar</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => handleFieldFill('comportamento', '6. Resposta Comportamental')}
                    disabled={fillingField === 'comportamento'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-primary hover:text-primary-hover hover:bg-primary/10 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Formular resposta comportamental adaptativa ou desadaptativa via IA"
                  >
                    {fillingField === 'comportamento' ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={11} />}
                    <span>Preencher</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button 
                    type="button"
                    onClick={() => setActiveSuggestionField(activeSuggestionField === 'comportamento' ? null : 'comportamento')}
                    className={cn(
                      "px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer",
                      activeSuggestionField === 'comportamento'
                        ? "bg-primary text-bg-deep font-black shadow-sm"
                        : "text-text-dim hover:text-text-main hover:bg-white/5"
                    )}
                    title="Sugestões de comportamentos típicos"
                  >
                    <ListFilter size={11} className={activeSuggestionField === 'comportamento' ? "text-bg-deep" : "text-text-dim/60"} />
                    <span>Sugestões</span>
                  </button>
                </div>
              </div>
              <textarea
                name="comportamento"
                value={formData.comportamento || ''}
                onChange={handleChange}
                className="w-full h-[52px] p-2.5 bg-bg-deep border border-border-subtle rounded-xl text-xs font-semibold text-text-main resize-none focus:outline-none focus:border-primary transition-all placeholder:text-text-dim/30 overflow-y-auto"
                placeholder="Ação tomada..."
              />
            </div>
            
            <div className="col-span-1 space-y-1.5 relative">
              <div className="flex justify-between items-center mb-1.5 flex-wrap gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-text-dim pl-1">7. Conseq. Curto Prazo</label>
                <div className="inline-flex items-center bg-bg-card/90 border border-border-subtle rounded-xl p-0.5 shadow-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => handleFieldAsk('consequenciasCurtoPrazo', '7. Consequências de Curto Prazo')}
                    disabled={askingField === 'consequenciasCurtoPrazo'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-text-main hover:bg-white/5 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Perguntas para investigar o ganho ou alívio imediato"
                  >
                    {askingField === 'consequenciasCurtoPrazo' ? <Loader2 size={10} className="animate-spin text-primary" /> : <HelpCircle size={11} className="text-primary/70" />}
                    <span>Perguntar</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => handleFieldFill('consequenciasCurtoPrazo', '7. Consequências de Curto Prazo')}
                    disabled={fillingField === 'consequenciasCurtoPrazo'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-primary hover:text-primary-hover hover:bg-primary/10 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Formular consequências imediatas e reforço via IA"
                  >
                    {fillingField === 'consequenciasCurtoPrazo' ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={11} />}
                    <span>Preencher</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button 
                    type="button"
                    onClick={() => setActiveSuggestionField(activeSuggestionField === 'consequenciasCurtoPrazo' ? null : 'consequenciasCurtoPrazo')}
                    className={cn(
                      "px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer",
                      activeSuggestionField === 'consequenciasCurtoPrazo'
                        ? "bg-primary text-bg-deep font-black shadow-sm"
                        : "text-text-dim hover:text-text-main hover:bg-white/5"
                    )}
                    title="Sugestões de consequências de curto prazo"
                  >
                    <ListFilter size={11} className={activeSuggestionField === 'consequenciasCurtoPrazo' ? "text-bg-deep" : "text-text-dim/60"} />
                    <span>Sugestões</span>
                  </button>
                </div>
              </div>
              <textarea
                name="consequenciasCurtoPrazo"
                value={formData.consequenciasCurtoPrazo || ''}
                onChange={handleChange}
                className="w-full h-16 p-3 bg-bg-deep border border-border-subtle rounded-xl text-xs font-semibold text-text-main leading-relaxed resize-none focus:outline-none focus:border-primary transition-all placeholder:text-text-dim/30"
                placeholder="Impacto imediato..."
              />
            </div>

            <div className="col-span-1 space-y-1.5 relative">
              <div className="flex justify-between items-center mb-1.5 flex-wrap gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-text-dim pl-1">8. Conseq. Longo Prazo</label>
                <div className="inline-flex items-center bg-bg-card/90 border border-border-subtle rounded-xl p-0.5 shadow-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => handleFieldAsk('consequenciasLongoPrazo', '8. Consequências de Longo Prazo')}
                    disabled={askingField === 'consequenciasLongoPrazo'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-text-dim hover:text-text-main hover:bg-white/5 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Perguntas para expor os custos cumulativos e perpetuação do esquema"
                  >
                    {askingField === 'consequenciasLongoPrazo' ? <Loader2 size={10} className="animate-spin text-primary" /> : <HelpCircle size={11} className="text-primary/70" />}
                    <span>Perguntar</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => handleFieldFill('consequenciasLongoPrazo', '8. Consequências de Longo Prazo')}
                    disabled={fillingField === 'consequenciasLongoPrazo'}
                    className="px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider text-primary hover:text-primary-hover hover:bg-primary/10 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                    title="Formular consequências de longo prazo via IA"
                  >
                    {fillingField === 'consequenciasLongoPrazo' ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={11} />}
                    <span>Preencher</span>
                  </button>
                  <div className="w-px h-3 bg-border-subtle/60 mx-0.5" />
                  <button 
                    type="button"
                    onClick={() => setActiveSuggestionField(activeSuggestionField === 'consequenciasLongoPrazo' ? null : 'consequenciasLongoPrazo')}
                    className={cn(
                      "px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer",
                      activeSuggestionField === 'consequenciasLongoPrazo'
                        ? "bg-primary text-bg-deep font-black shadow-sm"
                        : "text-text-dim hover:text-text-main hover:bg-white/5"
                    )}
                    title="Sugestões de consequências de longo prazo"
                  >
                    <ListFilter size={11} className={activeSuggestionField === 'consequenciasLongoPrazo' ? "text-bg-deep" : "text-text-dim/60"} />
                    <span>Sugestões</span>
                  </button>
                </div>
              </div>
              <textarea
                name="consequenciasLongoPrazo"
                value={formData.consequenciasLongoPrazo || ''}
                onChange={handleChange}
                className="w-full h-16 p-3 bg-bg-deep border border-border-subtle rounded-xl text-xs font-semibold text-text-main leading-relaxed resize-none focus:outline-none focus:border-primary transition-all placeholder:text-text-dim/30"
                placeholder="Impacto futuro..."
              />
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl text-xs font-bold flex items-center gap-2 border border-rose-500/20">
              <AlertCircle size={14} /> {error}
            </div>
          )}
        </div>

        <div className="p-4 bg-bg-card border-t border-border-subtle flex gap-3 h-20 shrink-0">
          {onCancel && (
            <button
              onClick={onCancel}
              className="px-6 py-2 bg-bg-sidebar border border-border-subtle text-text-dim font-black rounded-xl hover:bg-white/5 transition-all text-xs uppercase tracking-widest cursor-pointer"
            >
              VOLTAR
            </button>
          )}
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="flex-1 bg-primary/10 hover:bg-primary/20 disabled:opacity-50 border border-primary/20 text-primary font-black py-2 rounded-xl flex items-center justify-center gap-2 transition-all text-xs uppercase tracking-widest cursor-pointer"
          >
            {isAnalyzing ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
            {isAnalyzing ? 'PROCESSANDO...' : 'PROCESSAR ANÁLISE IA'}
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || isAnalyzing || !formData.situacao || !formData.pensamento}
            className="px-6 py-2 bg-bg-sidebar border border-border-subtle text-text-main font-black rounded-xl hover:bg-white/5 transition-all text-xs uppercase tracking-widest disabled:opacity-40 disabled:hover:bg-bg-sidebar cursor-pointer flex items-center justify-center gap-2"
          >
            {isSaving && <Loader2 size={14} className="animate-spin" />}
            {isSaving ? 'SALVANDO...' : 'SALVAR'}
          </button>
        </div>
      </section>

      {/* RIGHT PANEL: INSIGHTS & ANALYSIS */}
      <section className="hidden lg:flex flex-1 flex-col bg-bg-deep overflow-auto">
        <AnimatePresence mode="wait">
          {!analysis ? (
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center p-12 text-center"
            >
              <div className="bg-bg-card p-8 rounded-[2rem] border border-border-subtle max-w-sm">
                <BrainCircuit className="w-12 h-12 text-text-dim/20 mx-auto mb-4" />
                <h3 className="text-text-main font-black text-xs uppercase tracking-widest">Painel de Insights</h3>
                <p className="text-text-dim text-xs mt-2 leading-relaxed">
                  Preencha o registro e clique em Processar para receber análise clínica em tempo real do Gemini AI.
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="analysis"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
              className="p-4 flex flex-col gap-4 h-full overflow-y-auto"
            >
              {/* AI INSIGHTS CARD */}
              <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-sm shrink-0">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center bg-primary/20 text-primary rounded-lg text-[10px] font-black">AI</span>
                    <h3 className="text-xs font-black text-text-main uppercase tracking-wider">Síntese de Reestruturação</h3>
                  </div>
                  <button 
                    onClick={handleExportHTML}
                    className="p-2 hover:bg-bg-sidebar text-text-dim hover:text-primary rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                    title="Exportar Relatório Clínico"
                  >
                    <Printer size={16} />
                    <span className="text-[10px] font-black uppercase tracking-widest">Exportar</span>
                  </button>
                </div>
                
                <div className="space-y-4">
                  <div className="prose prose-invert prose-sm max-w-none text-text-main/90 leading-relaxed text-justify">
                    <ReactMarkdown>{sanitizeAnalysis(analysis)}</ReactMarkdown>
                  </div>
                </div>
              </div>

              {/* DYNAMIC CYCLE CARD */}
              <div className="bg-bg-card rounded-2xl p-5 border border-border-subtle shadow-sm flex flex-col">
                <h3 className="text-[10px] font-black text-text-dim uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Activity size={12} className="text-primary" /> Dinâmica Operacional
                </h3>
                
                <div className="space-y-3">
                   <div className="p-3 bg-bg-deep border-l-4 border-primary rounded-r-xl">
                      <p className="text-[9px] font-black text-text-dim uppercase tracking-wider">GATILHO DETECTADO</p>
                      <p className="text-xs font-semibold text-text-main mt-0.5">{formData.situacao ? `${formData.situacao.split('.')[0]}...` : '--'}</p>
                   </div>
                   <div className="p-3 bg-bg-deep border-l-4 border-amber-500 rounded-r-xl">
                      <p className="text-[9px] font-black text-text-dim uppercase tracking-wider">CRENÇAS CENTRAIS</p>
                      <p className="text-xs font-semibold text-text-main mt-0.5">{formData.esquema.length > 0 ? formData.esquema.join(', ') : 'Nenhum esquema adicionado'}</p>
                   </div>
                   <div className="p-3 bg-bg-deep border-l-4 border-rose-500 rounded-r-xl">
                      <p className="text-[9px] font-black text-text-dim uppercase tracking-wider">IMPULSO DE RESPOSTA</p>
                      <p className="text-xs font-bold text-rose-400 mt-0.5">{formData.comportamento ? (formData.comportamento.length > 50 ? `${formData.comportamento.substring(0, 50)}...` : formData.comportamento) : '--'}</p>
                   </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* LIBRARY WINDOW */}
      {showLibrary && (
        <ClinicalLibrary 
          isMinimized={libraryMinimized}
          isMaximized={libraryMaximized}
          snapState={librarySnapState}
          onSnapChange={setLibrarySnapState}
          onClose={() => {
            setShowLibrary(false);
            setLibraryMinimized(false);
            setLibraryMaximized(false);
            setLibrarySnapState(null);
          }}
          onMinimize={() => setLibraryMinimized(true)}
          onMaximize={() => setLibraryMaximized(!libraryMaximized)}
        />
      )}

      {showLibrary && libraryMinimized && (
        <div className="fixed bottom-6 right-6 z-[120] bg-bg-card border border-border-subtle shadow-2xl rounded-2xl p-3 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-primary/20 flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-text-main">Biblioteca Clínica (Minimizada)</span>
          </div>
          <button 
            onClick={() => setLibraryMinimized(false)}
            className="text-[9px] font-black uppercase tracking-widest text-primary hover:underline cursor-pointer bg-primary/10 border border-primary/20 px-2.5 py-1.5 rounded-lg transition-all"
          >
            Restaurar
          </button>
        </div>
      )}

      {/* CONFIRMATION MODALS */}
      <ConfirmationModal 
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={handleClearFields}
        title="Limpar Todos os Campos?"
        message="Deseja resetar todo o formulário de interação atual? Isso apagará o progresso não salvo, incluindo análises de IA."
        confirmLabel="Limpar Agora"
        variant="warning"
      />

      <ConfirmationModal 
        isOpen={isPrintConfirmOpen}
        onClose={() => setIsPrintConfirmOpen(false)}
        onConfirm={handlePrintReport}
        title="Relatório Gerado com Sucesso"
        message="O arquivo HTML foi baixado. Deseja abrir agora em uma nova página para visualização rápida ou impressão?"
        confirmLabel="Abrir e Imprimir"
        cancelLabel="Fechar"
        variant="info"
      />

      {/* IMPORT MODAL */}
      {isImportModalOpen && (
        <div className="absolute inset-0 bg-bg-deep/80 backdrop-blur-md z-[100] flex items-center justify-center p-6 select-text">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-xl bg-bg-card border border-border-subtle rounded-[2rem] shadow-2xl flex flex-col max-h-[85vh] overflow-hidden"
          >
            <div className="p-6 border-b border-border-subtle flex justify-between items-center bg-bg-card/50">
              <h3 className="font-bold text-text-main flex items-center gap-2 text-sm uppercase tracking-wider">
                <Sparkles className="text-primary w-4 h-4 animate-pulse" /> Importador Inteligente RID
              </h3>
              <button 
                onClick={() => setIsImportModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/5 text-text-dim hover:text-text-main transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6 scroller-hide flex-1">
              <p className="text-[10px] text-text-dim font-bold uppercase tracking-wide leading-relaxed">
                Importe até 4 arquivos HTML de prontuário antigo ou cole o relato da sessão. A inteligência artificial irá ler o texto e preencher automaticamente todos os campos do RID.
              </p>

              {/* HTML/TXT File Upload Dropzone */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-text-dim uppercase tracking-wider block">1. Enviar Arquivos Clínicos (Máx 4, formato .html, .txt)</label>
                <label className="flex flex-col items-center justify-center p-6 border border-border-subtle border-dashed rounded-[2rem] bg-bg-deep hover:bg-bg-sidebar/45 hover:border-primary/30 cursor-pointer transition-all group text-center">
                  <Upload className="text-text-dim/40 group-hover:text-primary mb-3 transition-colors" size={24} />
                  <span className="text-[9px] font-black text-text-dim uppercase tracking-widest">Selecionar arquivos HTML/TXT</span>
                  <input 
                    type="file" 
                    multiple 
                    className="hidden" 
                    onChange={handleFileChange} 
                    accept=".html,.htm,.txt" 
                  />
                </label>
                {importFiles.length > 0 && (
                  <div className="bg-bg-deep border border-border-subtle rounded-xl p-3 space-y-1">
                    <span className="text-[9px] font-black text-text-dim uppercase tracking-wider block">Arquivos Selecionados:</span>
                    {importFiles.map((file, idx) => (
                      <div key={idx} className="text-[10px] text-text-main font-semibold truncate">
                        • {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pasted Text Editor area */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-text-dim uppercase tracking-wider block">2. Ou digite/cole o relato da sessão/atendimento</label>
                <textarea
                  rows={6}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Cole aqui a conversa, anotações de evolução ou resumo do paciente..."
                  className="w-full bg-bg-deep border border-border-subtle text-text-main text-xs font-semibold rounded-2xl p-4 focus:border-primary outline-none transition-all shadow-sm resize-none leading-relaxed"
                />
              </div>
            </div>

            <div className="p-4 bg-bg-card border-t border-border-subtle flex gap-3 justify-end">
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="px-5 py-2 border border-border-subtle text-text-dim hover:text-text-main font-black rounded-xl hover:bg-white/5 transition-all text-xs uppercase tracking-widest cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleProcessImport}
                disabled={isImporting}
                className="px-5 py-2 bg-primary hover:bg-primary/90 text-bg-deep font-black rounded-xl transition-all disabled:opacity-50 flex items-center gap-2 text-xs uppercase tracking-widest cursor-pointer"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Processando...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" /> Extrair e Preencher
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* JANELA FLUTUANTE REDIMENSIONÁVEL UNIFICADA EM ABAS (RID COMPLETO) */}
      <ClinicalBoardWindow
        isOpen={activeSuggestionField !== null}
        onClose={() => setActiveSuggestionField(null)}
        title="Quadro Infográfico Unificado — RID Inteligente"
        activeTabId={activeSuggestionField || 'situacao'}
        onTabChange={(id) => setActiveSuggestionField(id as any)}
        tabs={([
          {
            id: 'situacao',
            label: '1. Situação Ocorrente',
            shortLabel: '1. Situação',
            subtitle: 'Selecione situações gatilho comuns para compor o contexto do episódio.',
            accent: 'primary',
            items: SITUATION_SUGGESTIONS,
            selectedValues: (formData.situacao || '').split('\n').map(s => s.trim()).filter(Boolean),
            onToggle: (name) => {
              setFormData(prev => {
                const lines = (prev.situacao || '').split('\n').map(s => s.trim()).filter(Boolean);
                const exists = lines.some(l => l.toLowerCase() === name.toLowerCase());
                const next = exists ? lines.filter(l => l.toLowerCase() !== name.toLowerCase()) : [...lines, name];
                return { ...prev, situacao: next.join('\n') };
              });
            }
          },
          {
            id: 'estressores',
            label: 'Estressores (Reais, Distorcidos & Interoceptivos)',
            shortLabel: 'Estressores',
            subtitle: 'Baseado no Manual Diagnóstico Contextual-Funcional (p. 13, 63, 182–188) e F12 do Manual THP.',
            accent: 'rose',
            selectedValues: formData.estressores || [],
            onToggle: (name) => {
              setFormData(prev => {
                const current = prev.estressores || [];
                const exists = current.some(v => v.toLowerCase() === name.toLowerCase());
                return {
                  ...prev,
                  estressores: exists
                    ? current.filter(v => v.toLowerCase() !== name.toLowerCase())
                    : [...current, name]
                };
              });
            },
            groups: STRESSOR_GROUPS
          },
          {
            id: 'necessidade',
            label: '2. Necessidades Emocionais',
            shortLabel: '2. Necessidade',
            subtitle: 'Organizadas por fase de vida e Manual THP (Poubel & Rodrigues).',
            accent: 'primary',
            selectedValues: formData.necessidade,
            onToggle: (name) => {
              setFormData(prev => {
                const current = prev.necessidade || [];
                const exists = current.some(v => v.split(':')[0].trim().toLowerCase() === name.toLowerCase());
                return {
                  ...prev,
                  necessidade: exists
                    ? current.filter(v => v.split(':')[0].trim().toLowerCase() !== name.toLowerCase())
                    : [...current, name]
                };
              });
            },
            groups: [
              ...[
                { key: "Necessidades Infantis", label: "Infantis", color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
                { key: "Necessidades Conjugais", label: "Conjugais", color: "text-pink-400 bg-pink-500/10 border-pink-500/20" },
                { key: "Necessidades Parentais", label: "Parentais", color: "text-purple-400 bg-purple-500/10 border-purple-500/20" },
                { key: "Necessidades Adultas", label: "Adultas", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" }
              ].map(g => {
                const gd = NEEDS_DATA.find(c => c.category === g.key);
                return {
                  label: g.label,
                  colorClass: g.color,
                  items: ((gd as any)?.items || gd?.needs || [])
                };
              }),
              {
                label: "Manual THP (28 Necessidades)",
                colorClass: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
                items: MANUAL_EMOTIONAL_NEEDS.map(n => ({ name: n.name, desc: n.definition }))
              }
            ]
          },
          {
            id: 'esquema',
            label: '3. Esquemas Iniciais Desadaptativos (18)',
            shortLabel: '3. Esquema',
            subtitle: 'Todos os 5 domínios de Jeffrey Young com definições e perguntas clínicas.',
            accent: 'amber',
            selectedValues: formData.esquema,
            onToggle: (name) => {
              setFormData(prev => {
                const current = prev.esquema || [];
                const exists = current.some(v => v.split(':')[0].trim().toLowerCase() === name.toLowerCase());
                return {
                  ...prev,
                  esquema: exists
                    ? current.filter(v => v.split(':')[0].trim().toLowerCase() !== name.toLowerCase())
                    : [...current, name]
                };
              });
            },
            groups: SCHEMAS_DATA.map(d => ({
              label: d.domain,
              subtitle: d.description,
              colorClass: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
              items: d.schemas.map(s => ({ name: s.name, desc: s.definition, question: s.question }))
            }))
          },
          {
            id: 'pensamento',
            label: '4. Pensamentos & Distorções Cognitivas',
            shortLabel: '4. Pensamentos',
            subtitle: 'Marque as distorções cognitivas presentes no pensamento automático.',
            accent: 'rose',
            selectedValues: COGNITIVE_DISTORTIONS.map(d => d.name).filter(name => (formData.pensamento || '').includes(`[Distorção: ${name}]`)),
            items: COGNITIVE_DISTORTIONS.map(d => ({ name: d.name, desc: d.description })),
            onToggle: (name) => {
              setFormData(prev => {
                const tag = `[Distorção: ${name}]`;
                const current = prev.pensamento || '';
                if (current.includes(tag)) {
                  return { ...prev, pensamento: current.replace(tag, '').replace(/\n{2,}/g, '\n').trim() };
                }
                return { ...prev, pensamento: current.trim() ? `${current.trim()}\n${tag}` : tag };
              });
            }
          },
          {
            id: 'emocao',
            label: '5. Emoções & Sintomas Físicos (Múltipla Seleção)',
            shortLabel: '5. Emoções',
            subtitle: 'Selecione uma ou mais emoções para definir a intensidade (%) individual de cada uma no formulário.',
            accent: 'cyan',
            showSearch: false,
            selectedValues: (formData.emocoes || []).map(e => e.name),
            items: BASIC_EMOTIONS.map(e => ({ name: e.name, desc: e.symptoms })),
            onToggle: (name) => handleToggleEmotion(name)
          },
          {
            id: 'comportamento',
            label: '6. Resposta Comportamental',
            shortLabel: '6. Comportamento',
            subtitle: 'Comportamentos desadaptativos (esquiva/excesso) e adaptativos (habilidades).',
            accent: 'emerald',
            selectedValues: (formData.comportamento || '').split('\n').map(s => s.trim()).filter(Boolean),
            onToggle: (name) => {
              setFormData(prev => {
                const lines = (prev.comportamento || '').split('\n').map(s => s.trim()).filter(Boolean);
                const exists = lines.some(l => l.toLowerCase() === name.toLowerCase());
                const next = exists ? lines.filter(l => l.toLowerCase() !== name.toLowerCase()) : [...lines, name];
                return { ...prev, comportamento: next.join('\n') };
              });
            },
            groups: [
              {
                label: 'Comportamentos Desadaptativos / Esquiva',
                colorClass: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
                items: BEHAVIOR_SUGGESTIONS.maladaptive
              },
              {
                label: 'Comportamentos Adaptativos / Habilidades',
                colorClass: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
                items: BEHAVIOR_SUGGESTIONS.adaptive
              }
            ]
          },
          {
            id: 'consequenciasCurtoPrazo',
            label: '7. Consequências de Curto Prazo',
            shortLabel: '7. Curto Prazo',
            subtitle: 'Reforçadores imediatos (R- / R+) e impacto logo após a ação.',
            accent: 'amber',
            items: CONSEQUENCE_SUGGESTIONS.shortTerm,
            selectedValues: (formData.consequenciasCurtoPrazo || '').split('\n').map(s => s.trim()).filter(Boolean),
            onToggle: (name) => {
              setFormData(prev => {
                const lines = (prev.consequenciasCurtoPrazo || '').split('\n').map(s => s.trim()).filter(Boolean);
                const exists = lines.some(l => l.toLowerCase() === name.toLowerCase());
                const next = exists ? lines.filter(l => l.toLowerCase() !== name.toLowerCase()) : [...lines, name];
                return { ...prev, consequenciasCurtoPrazo: next.join('\n') };
              });
            }
          },
          {
            id: 'consequenciasLongoPrazo',
            label: '8. Consequências de Longo Prazo',
            shortLabel: '8. Longo Prazo',
            subtitle: 'Custos cumulativos, armadilhas de reforço e perpetuação do esquema.',
            accent: 'rose',
            items: CONSEQUENCE_SUGGESTIONS.longTerm,
            selectedValues: (formData.consequenciasLongoPrazo || '').split('\n').map(s => s.trim()).filter(Boolean),
            onToggle: (name) => {
              setFormData(prev => {
                const lines = (prev.consequenciasLongoPrazo || '').split('\n').map(s => s.trim()).filter(Boolean);
                const exists = lines.some(l => l.toLowerCase() === name.toLowerCase());
                const next = exists ? lines.filter(l => l.toLowerCase() !== name.toLowerCase()) : [...lines, name];
                return { ...prev, consequenciasLongoPrazo: next.join('\n') };
              });
            }
          }
        ] as ClinicalBoardTab[])}
      />

      {/* MODAL DE PERGUNTAS SOCRÁTICAS (TCC 4ª GERAÇÃO) */}
      <ClinicalQuestionsModal
        isOpen={questionsModal.isOpen}
        onClose={() => setQuestionsModal(prev => ({ ...prev, isOpen: false }))}
        fieldLabel={questionsModal.fieldLabel}
        toolName="RID Inteligente"
        questions={questionsModal.questions}
        onInsertQuestion={handleInsertQuestionIntoField}
      />
    </div>
  );
}
