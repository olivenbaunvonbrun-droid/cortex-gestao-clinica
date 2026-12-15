import React, { useState, useEffect, useRef } from 'react';
import { X, Save, Trash2, Plus, ExternalLink, Camera, FileText, Download, UserPlus, Users, Loader2, MessageCircle, Link as LinkIcon, ClipboardPaste, Check } from 'lucide-react';
import { db, type Patient, logAction } from '../../lib/db';
import { cn, safeUUID } from '../../lib/utils';
import RichTextEditor from '../RichTextEditor';
import { CONTRACT_TEMPLATES, type ContractType } from '../../constants/contracts';
import { syncService } from '../../lib/syncService';
import { compressProfileImage } from '../../lib/imageCompression';
import { auth } from '../../lib/firebase';
import { toast } from 'react-hot-toast';
import { encodeRegistrationToken } from './PatientSelfRegistration';

const BRAZILIAN_STATES = [
  { value: 'AC', label: 'Acre (AC)' },
  { value: 'AL', label: 'Alagoas (AL)' },
  { value: 'AP', label: 'Amapá (AP)' },
  { value: 'AM', label: 'Amazonas (AM)' },
  { value: 'BA', label: 'Bahia (BA)' },
  { value: 'CE', label: 'Ceará (CE)' },
  { value: 'DF', label: 'Distrito Federal (DF)' },
  { value: 'ES', label: 'Espírito Santo (ES)' },
  { value: 'GO', label: 'Goiás (GO)' },
  { value: 'MA', label: 'Maranhão (MA)' },
  { value: 'MT', label: 'Mato Grosso (MT)' },
  { value: 'MS', label: 'Mato Grosso do Sul (MS)' },
  { value: 'MG', label: 'Minas Gerais (MG)' },
  { value: 'PA', label: 'Pará (PA)' },
  { value: 'PB', label: 'Paraíba (PB)' },
  { value: 'PR', label: 'Paraná (PR)' },
  { value: 'PE', label: 'Pernambuco (PE)' },
  { value: 'PI', label: 'Piauí (PI)' },
  { value: 'RJ', label: 'Rio de Janeiro (RJ)' },
  { value: 'RN', label: 'Rio Grande do Norte (RN)' },
  { value: 'RS', label: 'Rio Grande do Sul (RS)' },
  { value: 'RO', label: 'Rondônia (RO)' },
  { value: 'RR', label: 'Roraima (RR)' },
  { value: 'SC', label: 'Santa Catarina (SC)' },
  { value: 'SP', label: 'São Paulo (SP)' },
  { value: 'SE', label: 'Sergipe (SE)' },
  { value: 'TO', label: 'Tocantins (TO)' },
];

interface PatientModalProps {
  patient: Patient | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function PatientModal({ patient, isOpen, onClose }: PatientModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        modalRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  const [formData, setFormData] = useState<Partial<Patient>>({
    nome: '',
    cpf: '',
    email: '',
    telefone: '',
    nascimento: '',
    endereco: '',
    estado: '',
    fotoPerfilDataUrl: '',
    historicoHtml: '',
    psicodiagnosticoHtml: '',
    linksUteis: [],
    dataCadastro: new Date().toISOString(),
    isMenor: false,
    responsavelNome: '',
    responsavelCpf: '',
    responsavelTelefone: '',
    responsavelEmail: '',
    contratoTerapeuticoHtml: '',
    valorConsulta: 0,
    frequenciaSemanal: 1,
    valorMensal: 0,
    valorFinalCombinado: 0,
    dataReajuste: '',
    status: 'ativo',
  });

  const [activeTab, setActiveTab] = useState<'dados' | 'historico' | 'contrato'>('dados');
  const [selectedTemplate, setSelectedTemplate] = useState<ContractType | ''>('');
  const [settings, setSettings] = useState<any>({});
  const [isSaving, setIsSaving] = useState(false);

  // Estados e controle do Link de Auto-Cadastro via WhatsApp
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [isCopiedLink, setIsCopiedLink] = useState(false);

  // Controle do Link de Auto-Cadastro do Paciente
  const firstName = (formData.nome || '').trim().split(/\s+/)[0] || '';
  const cleanPhone = (formData.telefone || '').replace(/\D/g, '');
  const hasValidPhone = cleanPhone.length >= 10;

  const generateRegistrationLink = async () => {
    let patientId = (formData as any).id || patient?.id;
    if (!patientId) {
      patientId = safeUUID();
      const draftPatient: Patient = {
        ...formData,
        id: patientId,
        dataCadastro: new Date().toISOString(),
        status: formData.status || 'ativo'
      } as Patient;
      await db.pacientes.put(draftPatient);
      setFormData(prev => ({ ...prev, id: patientId }));
      const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
      logAction(currentUser, `Iniciou pré-cadastro para: ${formData.nome || 'Novo Paciente'}`);
      const firebaseUid = auth.currentUser?.uid;
      if (firebaseUid) {
        try {
          await syncService.saveToCloud(firebaseUid, 'pacientes', draftPatient);
        } catch (e) {
          console.warn("Sync failed for draft patient:", e);
        }
      }
    }

    const clinicTitle = (!settings.appTitle || settings.appTitle === "Sistema de Gestão para Psicólogos")
      ? 'Consultório de Psicologia'
      : settings.appTitle;

    const token = encodeRegistrationToken({
      id: patientId,
      primeiroNome: firstName,
      telefone: cleanPhone,
      psicologoNome: clinicTitle,
      psicologoTelefone: settings.psychPhone || '',
      ts: Date.now()
    });

    const baseUrl = window.location.origin + window.location.pathname;
    return `${baseUrl}?c=${encodeURIComponent(token)}`;
  };

  const handleSendWhatsAppLink = async () => {
    try {
      const link = await generateRegistrationLink();
      const clinicTitle = (!settings.appTitle || settings.appTitle === "Sistema de Gestão para Psicólogos")
        ? 'nosso consultório'
        : settings.appTitle;
      const greeting = firstName ? `Olá, ${firstName}!` : 'Olá!';
      const message = `${greeting} Para agilizar seu atendimento e formalizar seu prontuário em ${clinicTitle}, por favor preencha seus dados cadastrais através deste link seguro: ${link}`;

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(link).catch(() => {});
      }

      if (hasValidPhone) {
        const waUrl = `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(message)}`;
        window.open(waUrl, '_blank');
        toast.success("Link copiado e WhatsApp aberto para o paciente!");
      } else {
        const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
        window.open(waUrl, '_blank');
        toast.success("Link copiado e WhatsApp aberto! Selecione o contato para enviar.");
      }
    } catch (err) {
      console.error("Erro ao gerar link de auto-cadastro:", err);
      toast.error("Erro ao gerar link de cadastro.");
    }
  };

  const handleCopyRegistrationLink = async () => {
    try {
      const link = await generateRegistrationLink();
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(link);
        setIsCopiedLink(true);
        setTimeout(() => setIsCopiedLink(false), 3000);
        toast.success("Link de cadastro copiado com sucesso!");
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = link;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
        setIsCopiedLink(true);
        setTimeout(() => setIsCopiedLink(false), 3000);
        toast.success("Link de cadastro copiado com sucesso!");
      }
    } catch (err) {
      console.error("Erro ao copiar link:", err);
      toast.error("Erro ao gerar link.");
    }
  };

  const applyImportedData = (textToParse: string) => {
    if (!textToParse.trim()) {
      toast.error("Cole o texto recebido do paciente.");
      return;
    }

    // 1. Tenta extrair token base64 [CORTEX_CADASTRO:...]
    const matchToken = textToParse.match(/\[CORTEX_CADASTRO:([a-zA-Z0-9+/=]+)\]/);
    if (matchToken && matchToken[1]) {
      try {
        const payloadStr = decodeURIComponent(escape(atob(matchToken[1])));
        const data = JSON.parse(payloadStr);
        setFormData(prev => ({
          ...prev,
          nome: data.nome || prev.nome,
          cpf: data.cpf || prev.cpf,
          email: data.email || prev.email,
          nascimento: data.nascimento || prev.nascimento,
          endereco: data.endereco || prev.endereco,
          estado: data.estado || prev.estado,
        }));
        toast.success("Dados do paciente importados com sucesso!");
        setShowImportModal(false);
        setImportText('');
        return;
      } catch (e) {
        console.warn("Falha ao decodificar token, tentando parser por texto:", e);
      }
    }

    // 2. Parser inteligente de texto regular
    let foundAny = false;
    const updates: Partial<Patient> = {};

    const nomeMatch = textToParse.match(/(?:Nome|Nome Completo)\s*:\s*([^\n\r]+)/i);
    if (nomeMatch && nomeMatch[1].trim()) {
      updates.nome = nomeMatch[1].replace(/[*_]/g, '').trim();
      foundAny = true;
    }

    const cpfMatch = textToParse.match(/CPF\s*:\s*([0-9.\-]+)/i);
    if (cpfMatch && cpfMatch[1].trim()) {
      updates.cpf = cpfMatch[1].replace(/[*_]/g, '').trim();
      foundAny = true;
    }

    const emailMatch = textToParse.match(/(?:E-mail|Email)\s*:\s*([^\s\n\r*]+@[^\s\n\r*]+)/i);
    if (emailMatch && emailMatch[1].trim()) {
      updates.email = emailMatch[1].replace(/[*_]/g, '').trim();
      foundAny = true;
    }

    const nascMatch = textToParse.match(/(?:Nascimento|Data de Nascimento)\s*:\s*([0-9]{2}[\/\-][0-9]{2}[\/\-][0-9]{4}|[0-9]{4}[\/\-][0-9]{2}[\/\-][0-9]{2})/i);
    if (nascMatch && nascMatch[1].trim()) {
      const rawDate = nascMatch[1].replace(/[*_]/g, '').trim();
      if (rawDate.includes('/')) {
        const parts = rawDate.split('/');
        if (parts.length === 3) {
          updates.nascimento = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
      } else {
        updates.nascimento = rawDate;
      }
      foundAny = true;
    }

    const enderecoMatch = textToParse.match(/(?:Endereço|Endereco)\s*:\s*([^\n\r]+)/i);
    if (enderecoMatch && enderecoMatch[1].trim()) {
      updates.endereco = enderecoMatch[1].replace(/[*_]/g, '').trim();
      foundAny = true;
    }

    const ufMatch = textToParse.match(/(?:Estado|UF|Estado \(UF\))\s*:\s*([A-Za-z]{2})/i);
    if (ufMatch && ufMatch[1].trim()) {
      updates.estado = ufMatch[1].replace(/[*_]/g, '').toUpperCase().trim();
      foundAny = true;
    }

    if (foundAny) {
      setFormData(prev => ({ ...prev, ...updates }));
      toast.success("Dados identificados e importados para o formulário!");
      setShowImportModal(false);
      setImportText('');
    } else {
      toast.error("Não foi possível identificar campos cadastrais válidos no texto colado.");
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const items = await db.settings.toArray();
    const s: any = {};
    items.forEach(item => s[item.key] = item.value);
    setSettings(s);
  };

  const applyTemplate = (templateId: ContractType) => {
    const template = CONTRACT_TEMPLATES.find(t => t.id === templateId);
    if (!template) return;

    let content = template.content;
    
    const psychDisplayName = (!settings.appTitle || settings.appTitle === "Sistema de Gestão para Psicólogos") ? '[Seu Nome]' : settings.appTitle;

    // Auto-fill logic
    content = content
      .replace(/{psicologo_nome}/g, psychDisplayName)
      .replace(/{psicologo_crp}/g, settings.psychCrp || '_________________')
      .replace(/{paciente_nome}/g, formData.nome || '[Nome do Paciente]')
      .replace(/{paciente_cpf}/g, formData.cpf || '_________________')
      .replace(/{paciente_endereco}/g, formData.endereco || '_________________')
      .replace(/{responsavel_nome}/g, formData.responsavelNome || '[Nome do Responsável]')
      .replace(/{responsavel_cpf}/g, formData.responsavelCpf || '_________________');

    setFormData({ ...formData, contratoTerapeuticoHtml: content });
    setSelectedTemplate(templateId);
  };

  useEffect(() => {
    if (patient) {
      setFormData(patient);
    }
  }, [patient]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const name = e.target.name;
    const value = e.target.value;
    const numericFields = ['valorConsulta', 'frequenciaSemanal', 'valorMensal', 'valorFinalCombinado'];
    
    setFormData({ 
      ...formData, 
      [name]: numericFields.includes(name) ? (value === '' ? 0 : Number(value)) : value 
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressed = await compressProfileImage(file, 320, 0.82);
        setFormData(prev => ({ ...prev, fotoPerfilDataUrl: compressed }));
      } catch {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFormData(prev => ({ ...prev, fotoPerfilDataUrl: reader.result as string }));
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const validateCPF = (cpfValue: string) => {
    const clean = (cpfValue || '').replace(/\D/g, '');
    if (!clean) return true;
    if (clean.length !== 11) return false;
    if (/^(\d)\1{10}$/.test(clean)) return false;
    let sum = 0;
    let remainder;
    for (let i = 1; i <= 9; i++) {
      sum += parseInt(clean.substring(i - 1, i)) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(clean.substring(9, 10))) return false;
    sum = 0;
    for (let i = 1; i <= 10; i++) {
      sum += parseInt(clean.substring(i - 1, i)) * (12 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(clean.substring(10, 11))) return false;
    return true;
  };

  const validateEmail = (emailValue: string) => {
    if (!emailValue) return true;
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(emailValue);
  };

  const validatePhone = (phoneValue: string) => {
    const clean = (phoneValue || '').replace(/\D/g, '');
    if (!clean) return true;
    return clean.length >= 10 && clean.length <= 13;
  };

  const validateName = (nameValue: string) => {
    const trimmed = (nameValue || '').trim();
    if (!trimmed) return false;
    return trimmed.length >= 2;
  };

  const handleStatusChange = async (newStatus: 'ativo' | 'inativo') => {
    const nowIso = new Date().toISOString();
    setFormData(prev => ({ ...prev, status: newStatus, updatedAt: nowIso }));
    if (patient && patient.id) {
      try {
        await db.pacientes.update(patient.id, { status: newStatus, updatedAt: nowIso });
        const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
        logAction(currentUser, `Alterou status do paciente ${formData.nome || patient.nome} para: ${newStatus}`);
        const firebaseUid = auth.currentUser?.uid;
        if (firebaseUid) {
          const updatedPatient = await db.pacientes.get(patient.id);
          if (updatedPatient) {
            await syncService.saveToCloud(firebaseUid, 'pacientes', updatedPatient);
          }
        }
        toast.success(`Paciente marcado como ${newStatus}!`);
      } catch (err) {
        console.error("Erro ao atualizar status imediatamente:", err);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    if (!formData.nome) {
      toast.error("O nome é obrigatório!");
      return;
    }
    if (!validateName(formData.nome)) {
      toast.error("O nome do paciente deve conter pelo menos 3 caracteres e conter apenas letras.");
      return;
    }

    if (formData.cpf && !validateCPF(formData.cpf)) {
      toast.error("O CPF do paciente é inválido.");
      return;
    }

    if (formData.email && !validateEmail(formData.email)) {
      toast.error("O e-mail do paciente é inválido.");
      return;
    }

    if (formData.telefone && !validatePhone(formData.telefone)) {
      toast.error("O telefone do paciente é inválido (deve conter DDD e 10 a 11 dígitos).");
      return;
    }

    if (formData.isMenor) {
      if (!formData.responsavelNome) {
        toast.error("O nome do responsável é obrigatório para menor de idade.");
        return;
      }
      if (!validateName(formData.responsavelNome)) {
        toast.error("O nome do responsável deve ter no mínimo 3 caracteres e conter apenas letras.");
        return;
      }
      if (!formData.responsavelCpf) {
        toast.error("O CPF do responsável é obrigatório para menor de idade.");
        return;
      }
      if (!validateCPF(formData.responsavelCpf)) {
        toast.error("O CPF do responsável é inválido.");
        return;
      }
      if (formData.responsavelEmail && !validateEmail(formData.responsavelEmail)) {
        toast.error("O e-mail do responsável é inválido.");
        return;
      }
      if (formData.responsavelTelefone && !validatePhone(formData.responsavelTelefone)) {
        toast.error("O telefone do responsável é inválido.");
        return;
      }
    }

    setIsSaving(true);
    try {
      const saveData = {
        ...formData,
        status: formData.status || 'ativo',
        updatedAt: new Date().toISOString(),
        valorConsulta: formData.valorConsulta != null && String(formData.valorConsulta) !== '' ? Number(formData.valorConsulta) : 0,
        frequenciaSemanal: formData.frequenciaSemanal != null && String(formData.frequenciaSemanal) !== '' ? Number(formData.frequenciaSemanal) : 1,
        valorMensal: formData.valorMensal != null && String(formData.valorMensal) !== '' ? Number(formData.valorMensal) : 0,
        valorFinalCombinado: formData.valorFinalCombinado != null && String(formData.valorFinalCombinado) !== '' ? Number(formData.valorFinalCombinado) : 0,
      };

      const currentUser = localStorage.getItem('psiCurrentUsername_v9') || 'unknown';
      const firebaseUid = auth.currentUser?.uid;

      if (patient) {
        // Compare changes for timeline
        const changes: string[] = [];
        if (formData.nome !== patient.nome) changes.push(`Nome alterado de "${patient.nome}" para "${formData.nome}"`);
        if (formData.telefone !== patient.telefone) changes.push(`Telefone alterado`);
        if (formData.email !== patient.email) changes.push(`E-mail alterado`);
        if (formData.endereco !== patient.endereco) changes.push(`Endereço alterado`);
        if (formData.isMenor !== patient.isMenor) changes.push(`Status de menor de idade alterado`);
        
        await db.pacientes.update(patient.id, saveData);
        logAction(currentUser, `Editou paciente: ${formData.nome}`);

        // Sync updated patient to cloud immediately
        if (firebaseUid) {
          const updatedPatient = await db.pacientes.get(patient.id);
          if (updatedPatient) {
            try {
              await syncService.saveToCloud(firebaseUid, 'pacientes', updatedPatient);
            } catch (err) {
              console.warn("Cloud sync failed (patients update):", err);
            }
          }
        }

        if (changes.length > 0) {
          const record = await db.prontuarios.get(patient.id);
          if (record) {
            const newEntry = {
              timestamp: Date.now(),
              data: new Date().toISOString().split('T')[0],
              textoHtml: `<p><strong>Atualização Cadastral:</strong></p><ul>${changes.map((c, cIdx) => `<li key="change-${cIdx}">${c}</li>`).join('')}</ul>`,
              tipo: 'sistema' as const
            };
            const updatedEntries = [newEntry, ...record.entradas];
            await db.prontuarios.update(patient.id, { entradas: updatedEntries });

            // Sync updated prontuario to cloud immediately
            if (firebaseUid) {
              const updatedRecord = await db.prontuarios.get(patient.id);
              if (updatedRecord) {
                try {
                  await syncService.saveToCloud(firebaseUid, 'prontuarios', updatedRecord);
                } catch (err) {
                  console.warn("Cloud sync failed (prontuarios update):", err);
                }
              }
            }
          }
        }
      } else {
        const newPatient = {
          ...saveData,
          id: safeUUID(),
          dataCadastro: new Date().toISOString()
        } as Patient;
        await db.pacientes.add(newPatient);
        logAction(currentUser, `Cadastrou paciente: ${formData.nome}`);

        // Initial record entry for creation
        const initialProntuario = {
          pacienteId: newPatient.id,
          entradas: [{
            timestamp: Date.now(),
            data: new Date().toISOString().split('T')[0],
            textoHtml: '<p><strong>Cadastro Inicial:</strong> Paciente registrado no sistema.</p>',
            tipo: 'sistema' as const
          }],
          anamneseData: {}
        };
        await db.prontuarios.add(initialProntuario);

        // Sync new patient and prontuario to cloud immediately
        if (firebaseUid) {
          try {
            await syncService.saveToCloud(firebaseUid, 'pacientes', newPatient);
            await syncService.saveToCloud(firebaseUid, 'prontuarios', initialProntuario);
          } catch (err) {
            console.warn("Cloud sync failed (new patient/prontuario):", err);
          }
        }
      }
      toast.success(patient ? "Dados do paciente atualizados!" : "Novo paciente cadastrado com sucesso!");
      onClose();
    } catch (error) {
      console.error("Erro ao salvar paciente:", error);
      toast.error("Erro ao salvar paciente. Verifique se o espaço local está cheio ou se há conflito nos dados.");
    } finally {
      setIsSaving(false);
    }
  };

  const addLink = () => {
    const links = [...(formData.linksUteis || []), { titulo: '', url: '' }];
    setFormData({ ...formData, linksUteis: links });
  };

  const updateLink = (index: number, field: 'titulo' | 'url', value: string) => {
    const links = [...(formData.linksUteis || [])];
    links[index][field] = value;
    setFormData({ ...formData, linksUteis: links });
  };

  const removeLink = (index: number) => {
    const links = formData.linksUteis?.filter((_, i) => i !== index);
    setFormData({ ...formData, linksUteis: links });
  };

  const exportContract = () => {
    if (!formData.contratoTerapeuticoHtml) return alert("Preencha o contrato antes de exportar.");

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert("Por favor, permita pop-ups para este site para poder exportar o contrato.");
      return;
    }

    const clinicTitle = settings.appTitle || "Gestão Clínica Psicológica";
    const psychName = (!settings.appTitle || settings.appTitle === "Sistema de Gestão para Psicólogos") ? "Psicólogo(a)" : settings.appTitle;
    const psychCrp = settings.psychCrp || "_________________";
    const logoUrl = settings.appLogo || '';
    const signatureUrl = settings.psychSignature || '';
    const dateStr = new Date().toLocaleDateString('pt-BR');

    printWindow.document.write(`
      <html>
        <head>
          <title>Contrato Terapêutico - ${formData.nome}</title>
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

            .prof-logo {
              max-height: 50px;
              max-width: 150px;
              margin-bottom: 10px;
              object-fit: contain;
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

            .signature-image {
              max-height: 60px;
              max-width: 150px;
              margin-bottom: -15px;
              mix-blend-mode: multiply;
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
            ${logoUrl ? `<img src="${logoUrl}" class="prof-logo" alt="Logo"><br>` : ''}
            <div class="document-title">Contrato de Prestação de Serviços Psicológicos</div>
          </div>

          <div class="content">
            ${formData.contratoTerapeuticoHtml}
          </div>

          <div class="date-place">
            Local e data: ___________________________, ${dateStr}
          </div>

          <div class="signatures-container">
            <div class="signature-block">
              <div style="height: 60px;"></div>
              <div class="signature-line"></div>
              <div class="signature-name">${formData.isMenor ? (formData.responsavelNome || '[Nome do Responsável]') : (formData.nome || '[Nome do Paciente]')}</div>
              <div class="signature-role">${formData.isMenor ? 'Contratante / Responsável Legal' : 'Contratante / Paciente'}</div>
              <div class="signature-role">CPF: ${formData.isMenor ? (formData.responsavelCpf || '___________') : (formData.cpf || '___________')}</div>
            </div>

            <div class="signature-block">
              ${signatureUrl ? `<img src="${signatureUrl}" class="signature-image" alt="Assinatura">` : '<div style="height: 60px;"></div>'}
              <div class="signature-line"></div>
              <div class="signature-name">${psychName}</div>
              <div class="signature-role">Contratada / Psicólogo(a)</div>
              <div class="signature-role">CRP nº ${psychCrp}</div>
            </div>
          </div>

          <div class="footer">Gerado digitalmente via PSI.CORE</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop">
      <div 
        ref={modalRef}
        className="modal-content max-w-5xl outline-none"
        tabIndex={0}
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (!target.closest('input, textarea, button, select, [contenteditable="true"], .ql-editor')) {
            e.currentTarget.focus();
          }
        }}
      >
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-border-subtle">
          <div>
            <h2 className="text-3xl font-display font-bold text-text-main tracking-tight">
              {patient ? 'Prontuário de Paciente' : 'Novo Registro Clínico'}
            </h2>
            <p className="text-xs font-bold text-text-dim uppercase tracking-[0.2em] mt-2 opacity-60">Cadastro profissional e documentos</p>
          </div>
          <div className="flex items-center gap-3">
             <div className="flex bg-bg-sidebar p-1 rounded-2xl border border-border-subtle mr-4">
                <button 
                  type="button"
                  onClick={() => setActiveTab('dados')}
                  className={cn(
                    "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    activeTab === 'dados' ? "bg-primary text-bg-deep shadow-lg shadow-primary/20" : "text-text-dim hover:text-text-main"
                  )}
                >
                  Dados
                </button>
                <button 
                  type="button"
                  onClick={() => setActiveTab('historico')}
                  className={cn(
                    "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    activeTab === 'historico' ? "bg-primary text-bg-deep shadow-lg shadow-primary/20" : "text-text-dim hover:text-text-main"
                  )}
                >
                  Clínico
                </button>
                <button 
                  type="button"
                  onClick={() => setActiveTab('contrato')}
                  className={cn(
                    "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    activeTab === 'contrato' ? "bg-primary text-bg-deep shadow-lg shadow-primary/20" : "text-text-dim hover:text-text-main"
                  )}
                >
                  Contrato
                </button>
             </div>
             <button onClick={onClose} className="p-3 bg-bg-sidebar border border-border-subtle hover:border-text-dim/30 rounded-2xl transition-all text-text-dim hover:text-text-main shadow-inner">
               <X size={20} />
             </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {activeTab === 'dados' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
              
              {/* Barra Compacta de Auto-Cadastro pelo Paciente */}
              <div className="mb-5 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-bg-sidebar/60 border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                    <MessageCircle size={14} />
                  </div>
                  <div className="min-w-0 flex-1 flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400 shrink-0">
                      Auto-Cadastro do Paciente
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                      Link Liberado
                    </span>
                    <span className="text-[10px] text-text-dim hidden md:inline truncate">
                      {firstName ? (
                        <span>• Link para <strong className="text-text-main font-semibold">{firstName}</strong> preencher no celular ou computador</span>
                      ) : (
                        <span>• Envie ou copie o link seguro para o paciente preencher os dados</span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={handleCopyRegistrationLink}
                    title="Copiar link de auto-cadastro para a área de transferência"
                    className="px-3 py-1.5 bg-bg-sidebar/90 hover:bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-400 text-[9px] font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                  >
                    {isCopiedLink ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span>Copiado!</span>
                      </>
                    ) : (
                      <>
                        <LinkIcon size={12} />
                        <span>Copiar Link</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleSendWhatsAppLink}
                    title={hasValidPhone ? "Enviar link de cadastro via WhatsApp" : "Abrir WhatsApp para enviar link"}
                    className="px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white shadow-emerald-500/20 cursor-pointer"
                  >
                    <MessageCircle size={12} />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowImportModal(true)}
                    title="Importar dados preenchidos pelo paciente a partir do WhatsApp"
                    className="px-2.5 py-1.5 bg-bg-sidebar/90 hover:bg-white/5 border border-border-subtle hover:border-text-dim/40 rounded-xl text-[9px] font-black uppercase tracking-wider text-text-dim hover:text-text-main transition-all flex items-center gap-1 active:scale-95 cursor-pointer"
                  >
                    <Download size={12} />
                    <span>Importar</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col lg:flex-row gap-8 mb-6">
                <div className="flex flex-col items-center gap-6">
                  <div className="relative w-40 h-40 rounded-[2.5rem] bg-bg-sidebar border-2 border-dashed border-border-subtle flex items-center justify-center overflow-hidden group shadow-inner">
                    {formData.fotoPerfilDataUrl ? (
                      <img src={formData.fotoPerfilDataUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera size={48} className="text-text-dim/20" />
                    )}
                    <label className="absolute inset-0 bg-bg-deep/80 backdrop-blur-sm flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer">
                      <Plus size={24} className="text-primary mb-1" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-text-main">Carregar</span>
                      <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                    </label>
                  </div>
                  {formData.fotoPerfilDataUrl && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, fotoPerfilDataUrl: '' })}
                      className="text-[10px] font-black uppercase tracking-widest text-red-400 hover:text-red-300 transition-colors"
                    >
                      Remover Foto
                    </button>
                  )}
                </div>

                <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                  <div className="space-y-1.5 md:col-span-2">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-2">
                      <div className="flex items-center justify-between flex-grow">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest ml-1">Modalidade de Registro</label>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, isMenor: !formData.isMenor })}
                          className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border",
                            formData.isMenor 
                              ? "bg-primary/20 border-primary/50 text-white" 
                              : "bg-bg-sidebar border-border-subtle text-text-dim hover:text-text-main"
                          )}
                        >
                          {formData.isMenor ? <Users size={14} /> : <UserPlus size={14} />}
                          {formData.isMenor ? 'Paciente Menor de Idade' : 'Paciente Individual/Adulto'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between flex-grow md:pl-6 md:border-l border-border-subtle/30">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest ml-1">Status de Atividade</label>
                        <div className="flex bg-bg-sidebar p-1 rounded-xl border border-border-subtle shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStatusChange('ativo')}
                            className={cn(
                              "px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border border-transparent",
                              formData.status === 'ativo' || !formData.status
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-black shadow-md shadow-emerald-500/5"
                                : "text-text-dim hover:text-text-main"
                            )}
                          >
                            Ativo
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange('inativo')}
                            className={cn(
                              "px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border border-transparent",
                              formData.status === 'inativo'
                                ? "bg-red-500/10 text-red-400 border-red-500/20 font-black shadow-md shadow-red-500/5"
                                : "text-text-dim hover:text-text-main"
                            )}
                          >
                            Inativo
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest ml-1">Nome Completo</label>
                    <input
                      type="text"
                      name="nome"
                      value={formData.nome}
                      onChange={handleInputChange}
                      required
                      className="w-full px-5 py-3.5 bg-bg-sidebar border border-border-subtle rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium placeholder:text-text-dim/20"
                      placeholder="Nome civil do paciente"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest ml-1">CPF / Documento</label>
                    <input
                      type="text"
                      name="cpf"
                      value={formData.cpf}
                      onChange={handleInputChange}
                      className="w-full px-5 py-3.5 bg-bg-sidebar border border-border-subtle rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest ml-1">E-mail de Contato</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-5 py-3.5 bg-bg-sidebar border border-border-subtle rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center ml-1">
                      <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest">Telefone / WhatsApp</label>
                      <button
                        type="button"
                        onClick={handleSendWhatsAppLink}
                        className="text-[9px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors cursor-pointer"
                        title="Enviar link de auto-cadastro via WhatsApp"
                      >
                        <MessageCircle size={10} />
                        <span>Enviar link</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      name="telefone"
                      value={formData.telefone}
                      onChange={handleInputChange}
                      className="w-full px-5 py-3.5 bg-bg-sidebar border border-border-subtle rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest ml-1">Data de Nascimento</label>
                    <input
                      type="date"
                      name="nascimento"
                      value={formData.nascimento}
                      onChange={handleInputChange}
                      className="w-full px-5 py-3.5 bg-bg-sidebar border border-border-subtle rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest ml-1">Endereço Residencial</label>
                    <input
                      type="text"
                      name="endereco"
                      value={formData.endereco}
                      onChange={handleInputChange}
                      className="w-full px-5 py-3.5 bg-bg-sidebar border border-border-subtle rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest ml-1">Estado (UF)</label>
                    <select
                      name="estado"
                      value={formData.estado || ''}
                      onChange={handleInputChange}
                      className="w-full px-5 py-3.5 bg-bg-sidebar border border-border-subtle rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium cursor-pointer text-text-main"
                    >
                      <option value="">Selecione...</option>
                      {BRAZILIAN_STATES.map(st => (
                        <option key={`st-opt-${st.value}`} value={st.value}>{st.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest ml-1">Valor p/ Consulta (R$)</label>
                        <input
                          type="number"
                          name="valorConsulta"
                          value={formData.valorConsulta || ''}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            const freq = formData.frequenciaSemanal || 1;
                            setFormData(prev => ({ 
                              ...prev, 
                              valorConsulta: val,
                              valorMensal: val * freq * 4
                            }));
                          }}
                          className="w-full px-5 py-3.5 bg-bg-sidebar border border-border-subtle rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium"
                          placeholder="0.00"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest ml-1">Freq. Semanal (Sessões)</label>
                        <input
                          type="number"
                          name="frequenciaSemanal"
                          value={formData.frequenciaSemanal || ''}
                          onChange={(e) => {
                            const freq = Number(e.target.value);
                            const val = formData.valorConsulta || 0;
                            setFormData(prev => ({ 
                              ...prev, 
                              frequenciaSemanal: freq,
                              valorMensal: val * freq * 4
                            }));
                          }}
                          className="w-full px-5 py-3.5 bg-bg-sidebar border border-border-subtle rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium"
                          placeholder="Ex: 1"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest ml-1">Valor Mensal Estimado (R$)</label>
                        <input
                          type="number"
                          name="valorMensal"
                          value={formData.valorMensal || ''}
                          readOnly
                          className="w-full px-5 py-3.5 bg-bg-sidebar/50 border border-border-subtle rounded-2xl outline-none text-sm font-black text-primary"
                          placeholder="Calculado automaticamente"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 p-6 bg-primary/5 rounded-[2rem] border border-primary/10">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-primary uppercase tracking-widest ml-1">Valor Final Combinado (R$)</label>
                        <input
                          type="number"
                          name="valorFinalCombinado"
                          value={formData.valorFinalCombinado || ''}
                          onChange={handleInputChange}
                          className="w-full px-5 py-3.5 bg-bg-card border border-primary/20 rounded-2xl focus:border-primary outline-none text-sm font-bold"
                          placeholder="Valor acordado"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-primary uppercase tracking-widest ml-1">Próxima Data de Reajuste</label>
                        <input
                          type="date"
                          name="dataReajuste"
                          value={formData.dataReajuste || ''}
                          onChange={handleInputChange}
                          className="w-full px-5 py-3.5 bg-bg-card border border-primary/20 rounded-2xl focus:border-primary outline-none text-sm font-bold"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {formData.isMenor && (
                <div className="p-8 bg-primary/5 border border-primary/10 rounded-[2.5rem] mb-10 animate-in slide-in-from-top-4 duration-500">
                   <h3 className="text-xs font-black uppercase tracking-[0.3em] text-primary flex items-center gap-3 mb-8">
                     <Users size={18} /> Dados do Responsável Legal
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-primary/60 uppercase tracking-widest ml-1">Nome do Responsável</label>
                      <input
                        type="text"
                        name="responsavelNome"
                        value={formData.responsavelNome}
                        onChange={handleInputChange}
                        className="w-full px-5 py-3.5 bg-bg-sidebar/50 border border-primary/20 rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-primary/60 uppercase tracking-widest ml-1">CPF do Responsável</label>
                      <input
                        type="text"
                        name="responsavelCpf"
                        value={formData.responsavelCpf}
                        onChange={handleInputChange}
                        className="w-full px-5 py-3.5 bg-bg-sidebar/50 border border-primary/20 rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-primary/60 uppercase tracking-widest ml-1">Telefone do Responsável</label>
                      <input
                        type="text"
                        name="responsavelTelefone"
                        value={formData.responsavelTelefone}
                        onChange={handleInputChange}
                        className="w-full px-5 py-3.5 bg-bg-sidebar/50 border border-primary/20 rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-primary/60 uppercase tracking-widest ml-1">E-mail do Responsável</label>
                      <input
                        type="email"
                        name="responsavelEmail"
                        value={formData.responsavelEmail}
                        onChange={handleInputChange}
                        className="w-full px-5 py-3.5 bg-bg-sidebar/50 border border-primary/20 rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary/50 outline-none transition-all text-sm font-medium"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black uppercase tracking-[0.3em] text-text-dim flex items-center gap-3">
                     <span className="w-8 h-[1px] bg-primary/30" />
                     Links e Documentos Externos
                  </h3>
                  <button
                    type="button"
                    onClick={addLink}
                    className="px-4 py-2 bg-primary/10 hover:bg-primary/20 text-text-main rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2"
                  >
                    <Plus size={14} className="text-primary" /> Adicionar
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {formData.linksUteis?.map((link, lIdx) => (
                    <div key={`patient-link-v2-${lIdx}-${link.titulo || 'unnamed'}-${formData.linksUteis?.length}`} className="flex gap-3 items-center bg-bg-sidebar border border-border-subtle p-3 rounded-2xl group/link">
                      <div className="flex-grow space-y-2">
                        <input
                          type="text"
                          value={link.titulo}
                          onChange={(e) => updateLink(lIdx, 'titulo', e.target.value)}
                          placeholder="Título"
                          className="w-full bg-transparent border-none p-0 focus:ring-0 text-xs font-bold text-text-main placeholder:text-text-dim/20"
                        />
                        <input
                          type="text"
                          value={link.url}
                          onChange={(e) => updateLink(lIdx, 'url', e.target.value)}
                          placeholder="Link (URL)"
                          className="w-full bg-transparent border-none p-0 focus:ring-0 text-[10px] text-text-dim font-medium"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLink(lIdx)}
                        className="p-2 text-text-dim hover:text-red-500 transition-colors opacity-0 group-hover/link:opacity-100"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'historico' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-500 space-y-10">
              <div className="space-y-6">
                <h3 className="text-sm font-black uppercase tracking-[0.3em] text-text-dim flex items-center gap-3">
                  <span className="w-8 h-[1px] bg-primary/30" />
                  Histórico e Queixa Principal
                </h3>
                <div className="bg-bg-sidebar rounded-3xl border border-border-subtle overflow-hidden shadow-inner">
                  <RichTextEditor
                    value={formData.historicoHtml || ''}
                    onChange={(val) => setFormData({ ...formData, historicoHtml: val })}
                    placeholder="Descreva o histórico clínico e as queixas apresentadas..."
                  />
                </div>
              </div>

              <div className="space-y-6">
                <h3 className="text-sm font-black uppercase tracking-[0.3em] text-text-dim flex items-center gap-3">
                  <span className="w-8 h-[1px] bg-primary/30" />
                  Psicodiagnóstico Inicial
                </h3>
                <div className="bg-bg-sidebar rounded-3xl border border-border-subtle overflow-hidden shadow-inner">
                  <RichTextEditor
                    value={formData.psicodiagnosticoHtml || ''}
                    onChange={(val) => setFormData({ ...formData, psicodiagnosticoHtml: val })}
                    placeholder="Anotações sobre a primeira escuta e avaliação..."
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'contrato' && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-500 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <h3 className="text-sm font-black uppercase tracking-[0.3em] text-text-dim flex items-center gap-3">
                    <span className="w-8 h-[1px] bg-primary/30" />
                    Modelos de Contrato (CFP)
                  </h3>
                  
                  <div className="grid grid-cols-1 gap-3">
                    {CONTRACT_TEMPLATES.map((t) => (
                      <button
                        key={`contract-tmpl-${t.id}`}
                        type="button"
                        onClick={() => applyTemplate(t.id)}
                        className={cn(
                          "w-full text-left p-5 rounded-2xl border transition-all relative group",
                          selectedTemplate === t.id 
                            ? "bg-primary/10 border-primary/40 ring-4 ring-primary/5" 
                            : "bg-bg-sidebar border-border-subtle hover:border-primary/20"
                        )}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className={cn(
                            "text-xs font-black uppercase tracking-widest",
                            selectedTemplate === t.id ? "text-primary" : "text-text-main"
                          )}>{t.title}</span>
                          {selectedTemplate === t.id && <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />}
                        </div>
                        <p className="text-[10px] text-text-dim font-medium leading-relaxed italic pr-4">
                          {t.legend}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="p-6 bg-blue-500/5 border border-blue-500/10 rounded-3xl">
                    <div className="flex items-start gap-4">
                      <FileText size={20} className="text-blue-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest leading-relaxed">Diretrizes do CFP</p>
                        <p className="text-[9px] text-text-dim leading-relaxed mt-2 font-bold uppercase tracking-widest">
                          O contrato é um documento ético. Garanta que honorários, sigilo, faltas e interrupções estejam claros. O preenchimento automático usa os dados básicos do cadastro.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-text-dim">Editor do Contrato</h4>
                    <button
                      type="button"
                      onClick={exportContract}
                      className="px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-2 border border-blue-500/20"
                    >
                      <Download size={14} /> Exportar (PDF/HTML)
                    </button>
                  </div>
                  <div className="bg-bg-sidebar rounded-3xl border border-border-subtle overflow-hidden shadow-inner h-[500px]">
                    <RichTextEditor
                      value={formData.contratoTerapeuticoHtml || ''}
                      onChange={(val) => setFormData({ ...formData, contratoTerapeuticoHtml: val })}
                      placeholder="Selecione um modelo à esquerda ou escreva aqui o contrato..."
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-4 pt-10 border-t border-border-subtle mt-12">
            <button
              type="button"
              onClick={onClose}
              className="px-8 py-3.5 bg-bg-sidebar hover:bg-white/5 border border-border-subtle rounded-2xl text-[10px] font-black uppercase tracking-widest text-text-dim transition-all"
            >
              Descartar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-10 py-3.5 bg-primary hover:bg-primary-hover text-bg-deep font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl shadow-primary/20 transition-all flex items-center gap-3 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
            >
              {isSaving ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Salvando...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Salvar Prontuário
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Modal de Importação de Dados do WhatsApp */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[250] flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-bg-card border border-border-subtle rounded-3xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-border-subtle mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Download size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-text-main">
                    Importar Cadastro do Paciente
                  </h3>
                  <p className="text-[10px] text-text-dim font-bold uppercase tracking-wider">
                    Via mensagem recebida pelo WhatsApp
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setShowImportModal(false); setImportText(''); }}
                className="p-2 rounded-xl text-text-dim hover:text-text-main hover:bg-white/5 transition-all cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-text-dim leading-relaxed mb-4">
              Cole abaixo a mensagem que o paciente enviou pelo WhatsApp após concluir o auto-cadastro. Os dados (nome, CPF, e-mail, data de nascimento, endereço e UF) serão preenchidos automaticamente no formulário.
            </p>

            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Cole aqui a mensagem do paciente (ex: 'Olá! Preenchi meus dados cadastrais...')"
              rows={6}
              className="w-full p-4 bg-bg-sidebar border border-border-subtle rounded-2xl text-xs text-text-main placeholder:text-text-dim/30 outline-none focus:border-primary transition-all font-mono mb-4 resize-none"
            />

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    const clipText = await navigator.clipboard.readText();
                    if (clipText) {
                      setImportText(clipText);
                      applyImportedData(clipText);
                    }
                  } catch {
                    toast.error("Permissão da área de transferência não concedida. Cole o texto manualmente no campo acima.");
                  }
                }}
                className="px-4 py-2.5 bg-bg-sidebar hover:bg-white/5 border border-border-subtle rounded-xl text-[10px] font-black uppercase tracking-widest text-text-dim hover:text-text-main transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <ClipboardPaste size={14} />
                Colar da Transferência
              </button>

              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => { setShowImportModal(false); setImportText(''); }}
                  className="px-4 py-2.5 bg-bg-sidebar hover:bg-white/5 border border-border-subtle rounded-xl text-[10px] font-black uppercase tracking-widest text-text-dim transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => applyImportedData(importText)}
                  disabled={!importText.trim()}
                  className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer active:scale-95"
                >
                  <Check size={14} />
                  Aplicar Dados
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
