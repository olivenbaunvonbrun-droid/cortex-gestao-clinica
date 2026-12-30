import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  TdmEcosystemAssessment,
  TdmEvaluationStage,
  TdmAnamneseData,
  Phq9Data,
  TdmInterviewData,
  TdmSafetyData,
  TdmDiferenciaisData,
  TdmFunctioningData,
  TdmPsychometricsData,
  TdmLongitudinalData,
  TdmLaudoData,
  SafetyAlertItem
} from './types';
import {
  computeTdmStageStatuses,
  scorePhq9,
  scoreBdi2,
  scoreEbadep,
  scoreGad7,
  scoreWhodas
} from './lib/scoring';
import { tdmEcosystemDbWrapper } from './lib/tdmDbWrapper';
import { exportTdmEcosystemFullReport } from './utils/export';
import { createInitialCriteriaA } from './data/dsm5TdmData';
import { TDM_DIFFERENTIAL_CONDITIONS } from './data/differentialData';
import { WHODAS_ITEMS } from './data/whodasData';
import { db } from '../../lib/db';
import { toast } from 'react-hot-toast';
import { HeartPulse, Save, Users, X, ShieldAlert, Zap, Printer, CheckCircle2, RotateCcw } from 'lucide-react';

import TdmStageStepper from './components/TdmStageStepper';
import StageOverviewView from './components/StageOverviewView';
import StageAnamneseView from './components/StageAnamneseView';
import StagePhq9View from './components/StagePhq9View';
import StageInterviewView from './components/StageInterviewView';
import StageSafetyView, { createDefaultSafetyData } from './components/StageSafetyView';
import StageDifferentialView from './components/StageDifferentialView';
import StageFunctioningView from './components/StageFunctioningView';
import StagePsychometricsView from './components/StagePsychometricsView';
import StageLongitudinalView from './components/StageLongitudinalView';
import StageLaudoView from './components/StageLaudoView';

interface TdmEcosystemAppProps {
  activePatientId?: string | null;
  lockPatient?: boolean;
  userId?: string;
  initialStage?: TdmEvaluationStage;
  onClose?: () => void;
}

function calcAge(birthDate?: string): string {
  if (!birthDate) return '';
  const dob = new Date(birthDate);
  if (Number.isNaN(dob.getTime())) return '';
  const diff = Date.now() - dob.getTime();
  const age = Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
  return age >= 0 && age < 130 ? `${age} anos` : '';
}

function createEmptyAssessment(
  patientId: string,
  settings: { professionalName: string; professionalCRP: string },
  initialStage: TdmEvaluationStage
): TdmEcosystemAssessment {
  return {
    id: String(Date.now()),
    patientId,
    patientInfo: {
      id: patientId,
      name: 'Paciente em Avaliação',
      age: '',
      psychologistName: settings.professionalName,
      crp: settings.professionalCRP
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    currentStage: initialStage,
    stageStatuses: {
      overview: 'in_progress',
      anamnese: 'pending',
      phq9: 'pending',
      entrevista: 'pending',
      seguranca: 'pending',
      diferenciais: 'pending',
      funcionamento: 'pending',
      psicometria: 'pending',
      acompanhamento: 'pending',
      laudo: 'pending'
    }
  };
}

export default function TdmEcosystemApp({
  activePatientId,
  lockPatient = false,
  userId,
  initialStage = 'overview',
  onClose
}: TdmEcosystemAppProps) {
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    activePatientId ? String(activePatientId) : ''
  );
  const [currentStage, setCurrentStage] = useState<TdmEvaluationStage>(initialStage);
  const [isSaving, setIsSaving] = useState(false);
  const [autoSaveState, setAutoSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [lastSavedTime, setLastSavedTime] = useState<string>('');

  const [settings, setSettings] = useState({
    professionalName: 'Psicólogo(a)',
    professionalCRP: '',
    professionalLogo: '',
    professionalSignature: ''
  });

  const [assessment, setAssessment] = useState<TdmEcosystemAssessment>(() =>
    createEmptyAssessment(selectedPatientId, { professionalName: 'Psicólogo(a)', professionalCRP: '' }, initialStage)
  );

  // Refs para debounce seguro + flush ao desmontar / trocar paciente
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingFlushRef = useRef<TdmEcosystemAssessment | null>(null);

  const flushPendingSave = async (overrideAssessment?: TdmEcosystemAssessment) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const target = overrideAssessment || pendingFlushRef.current;
    if (!target || !target.patientId) return;
    pendingFlushRef.current = null;
    setAutoSaveState('saving');
    try {
      await tdmEcosystemDbWrapper.saveDraftLocally(target, userId);
      setAutoSaveState('saved');
      setLastSavedTime(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch {
      setAutoSaveState('idle');
    }
  };

  // Flush automático ao desmontar a janela
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (pendingFlushRef.current && pendingFlushRef.current.patientId) {
        tdmEcosystemDbWrapper.saveDraftLocally(pendingFlushRef.current, userId).catch(() => {});
      }
    };
  }, [userId]);

  // Load settings
  useEffect(() => {
    db.settings
      .toArray()
      .then(items => {
        const s: Record<string, any> = {};
        items.forEach(item => {
          s[item.key] = item.value;
        });
        const profName =
          !s.appTitle || s.appTitle === 'Sistema de Gestão para Psicólogos'
            ? 'Psicólogo(a)'
            : s.appTitle;
        setSettings({
          professionalName: profName,
          professionalCRP: s.psychCrp || '',
          professionalLogo: s.appLogo || '',
          professionalSignature: s.psychSignature || ''
        });
      })
      .catch(() => {});
  }, []);

  // Load patients
  useEffect(() => {
    db.pacientes
      .toArray()
      .then(list => {
        const sorted = [...list].sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
        setPatients(sorted);
        if (!selectedPatientId && sorted.length > 0) {
          setSelectedPatientId(String(sorted[0].id));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activePatientId && String(activePatientId) !== selectedPatientId) {
      flushPendingSave();
      setSelectedPatientId(String(activePatientId));
    }
  }, [activePatientId]);

  // Load patient assessment
  useEffect(() => {
    if (!selectedPatientId) return undefined;
    let cancelled = false;
    (async () => {
      const patient = patients.find(p => String(p.id) === String(selectedPatientId));
      const existing = await tdmEcosystemDbWrapper.getAssessment(selectedPatientId);
      if (cancelled) return;
      if (existing) {
        const hydrated: TdmEcosystemAssessment = {
          ...existing,
          patientInfo: {
            ...existing.patientInfo,
            id: selectedPatientId,
            name: patient?.nome || existing.patientInfo.name,
            age: calcAge(patient?.nascimento) || existing.patientInfo.age,
            birthDate: patient?.nascimento || existing.patientInfo.birthDate,
            phone: patient?.telefone || existing.patientInfo.phone,
            psychologistName: settings.professionalName || existing.patientInfo.psychologistName,
            crp: settings.professionalCRP || existing.patientInfo.crp
          }
        };
        hydrated.stageStatuses = computeTdmStageStatuses(hydrated);
        setAssessment(hydrated);
        setAutoSaveState('saved');
        setLastSavedTime(
          new Date(hydrated.updatedAt || Date.now()).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
          })
        );
      } else {
        const fresh = createEmptyAssessment(selectedPatientId, settings, initialStage);
        if (patient) {
          fresh.patientInfo.name = patient.nome || fresh.patientInfo.name;
          fresh.patientInfo.age = calcAge(patient.nascimento);
          fresh.patientInfo.birthDate = patient.nascimento;
          fresh.patientInfo.phone = patient.telefone;
        }
        setAssessment(fresh);
        setAutoSaveState('idle');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedPatientId, patients, settings.professionalName, settings.professionalCRP]);

  // Salvamento automático em 2 camadas (sem side-effects dentro do updater do React):
  // 1) Cache localStorage síncrono imediato (zero perda em queda/refresh)
  // 2) Debounce de 600ms para Dexie (prontuários) + Firebase Cloud Sync
  const assessmentRef = useRef<TdmEcosystemAssessment>(assessment);
  assessmentRef.current = assessment;

  const updateAndPersist = (updater: (prev: TdmEcosystemAssessment) => TdmEcosystemAssessment) => {
    const next = updater(assessmentRef.current);
    next.updatedAt = new Date().toISOString();
    next.stageStatuses = computeTdmStageStatuses(next);
    assessmentRef.current = next;
    setAssessment(next);

    if (next.patientId) {
      tdmEcosystemDbWrapper.saveLocalCacheSync(next);
      pendingFlushRef.current = next;
      setAutoSaveState('saving');
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        flushPendingSave(next);
      }, 600);
    }
  };

  const handleSelectStage = (stage: TdmEvaluationStage) => {
    setCurrentStage(stage);
    updateAndPersist(prev => ({ ...prev, currentStage: stage }));
  };

  const handleTriggerSafetyAlert = (source: string, summary: string) => {
    updateAndPersist(prev => {
      const existingSafety = prev.safetyData || createDefaultSafetyData(settings.professionalName);
      const alert: SafetyAlertItem = {
        id: `alert_${Date.now()}`,
        createdAt: new Date().toISOString(),
        source,
        summary,
        responsible: settings.professionalName || 'Psicólogo(a)',
        reviewDeadline: new Date().toISOString().slice(0, 10),
        status: 'pendente',
        actionTaken: ''
      };
      return {
        ...prev,
        safetyData: {
          ...existingSafety,
          alerts: [alert, ...existingSafety.alerts]
        }
      };
    });
  };

  const handleSaveToProntuario = async () => {
    if (!selectedPatientId) {
      toast.error('Selecione um paciente antes de salvar no prontuário.');
      return;
    }
    try {
      setIsSaving(true);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      pendingFlushRef.current = null;
      await tdmEcosystemDbWrapper.saveToMedicalRecord(assessment, userId);
      setAutoSaveState('saved');
      setLastSavedTime(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      toast.success('Avaliação TDM salva e sincronizada no Prontuário.');
    } catch {
      toast.error('Falha ao salvar no prontuário.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrintReport = () => {
    exportTdmEcosystemFullReport(assessment, settings);
  };

  // Simulador completo de caso clínico realista em todos os 9 módulos
  const handleSimulateAll = () => {
    const today = new Date();
    const fmtDate = (daysAgo: number) => {
      const d = new Date(today.getTime() - daysAgo * 86400000);
      return d.toISOString().slice(0, 10);
    };

    const anamneseData: TdmAnamneseData = {
      queixaPrincipal: 'Humor persistentemente deprimido, perda acentuada de prazer em atividades habituais, fadiga matinal intensa e dificuldade de concentração há aproximadamente 10 semanas.',
      motivoProcuraAgora: 'Queda perceptível de desempenho profissional e isolamento social crescente no último mês, motivando busca por avaliação psicológica estruturada.',
      inicioEMudancaBaseline: 'Antes deste período, mantinha rotina produtiva, prática regular de exercícios e boa convivência familiar. A mudança instalou-se de forma progressiva após sobrecarga laboral e luto familiar.',
      episodiosAnterioresERecuperacao: 'Relata um episódio depressivo leve há cerca de 4 anos, com remissão completa após 8 meses de psicoterapia.',
      tratamentosAnteriores: {
        fezTratamento: true,
        psicoterapiaOuFarmacologia: 'Psicoterapia cognitivo-comportamental prévia (2022) com boa resposta; nunca utilizou antidepressivos.',
        beneficios: 'Boa adesão e recuperação funcional prévia.',
        efeitosAdversos: 'N/A',
        interrupcoes: 'Alta combinada.'
      },
      medicamentosESubstancias: {
        medicacoesAtuais: 'Sem psicofármacos em uso atual. Consumo ocasional de álcool (1 taça em fins de semana); nega tabaco ou outras substâncias.',
        alcoolEOutrasSubstancias: 'Uso social baixo, sem critérios para transtorno por uso de substâncias.'
      },
      saudeFisicaESono: {
        sono: 'Insônia de manutenção e despertar precoce (acorda 1h30 antes do despertador sem conseguir voltar a dormir).',
        alimentacaoEPeso: 'Redução de apetite com perda involuntária de cerca de 3 kg em 2 meses.',
        dorECondicoesMedicas: 'Exames recentes (TSH, hemograma, B12, vitamina D) sem alterações clinicamente significativas.'
      },
      contextoPsicossocial: {
        familiarESocial: 'Reside com o cônjuge; boa rede de apoio primária, porém vem evitando encontros sociais.',
        profissionalEFinanceiro: 'Estável financeiramente, mas relata dificuldade de cumprir prazos no trabalho.',
        eventosRecentesPerdasViolencia: 'Falecimento de familiar próximo há 5 meses; nega situações de violência.',
        fontesDeApoio: 'Cônjuge e irmã presentes e colaborativos.'
      },
      objetivosPessoais: 'Compreender o quadro atual, recuperar energia/sono e retomar rotina de trabalho e lazer.',
      atendimentoRemoto: {
        modalidade: 'remoto',
        consentimentoInformado: true,
        localizacaoAtual: 'Residência do paciente (endereço confirmado em cadastro)',
        contatoAlternativo: 'Telefone secundário confirmado',
        pessoaDeApoioNome: 'Cônjuge (contato de referência)',
        pessoaDeApoioTelefone: '(21) 99999-0000',
        procedimentoQuedaConexao: 'Reconectar via ligação telefônica em até 5 minutos. Em urgência, acionar contato de apoio ou SAMU 192 / CVV 188.',
        orientacaoUrgenciaInformada: true
      },
      completedAt: new Date().toISOString()
    };

    // 3 aplicações longitudinais de PHQ-9 (19 -> 14 -> 9)
    const phq1Ans = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 2, 6: 2, 7: 2, 8: 0, 9: 1 };
    const phq2Ans = { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 0, 9: 0 };
    const phq3Ans = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 1, 6: 1, 7: 1, 8: 0, 9: 0 };
    const s1 = scorePhq9(phq1Ans);
    const s2 = scorePhq9(phq2Ans);
    const s3 = scorePhq9(phq3Ans);
    const phq9Data: Phq9Data = {
      applications: [
        {
          id: 'sim_phq_1',
          date: fmtDate(28),
          modality: 'remoto',
          responsible: settings.professionalName,
          answers: phq1Ans,
          functionalDifficulty: 'muita',
          ...s1,
          notes: 'Aplicação inicial de entrada (item 9=1 acionou revisão clínica direta e C-SSRS).'
        },
        {
          id: 'sim_phq_2',
          date: fmtDate(14),
          modality: 'remoto',
          responsible: settings.professionalName,
          answers: phq2Ans,
          functionalDifficulty: 'alguma',
          ...s2,
          notes: 'Reaplicação quinzenal: melhora inicial de sono e desaparecimento de pensamentos passivos de morte.'
        },
        {
          id: 'sim_phq_3',
          date: fmtDate(0),
          modality: 'remoto',
          responsible: settings.professionalName,
          answers: phq3Ans,
          functionalDifficulty: 'alguma',
          ...s3,
          notes: 'Resposta parcial consistente com retomada gradual de atividades.'
        }
      ],
      latestApplicationId: 'sim_phq_3',
      completedAt: new Date().toISOString()
    };

    // Entrevista DSM-5-TR
    const criteriaA = createInitialCriteriaA();
    const presentIds = ['A1', 'A2', 'A3', 'A4', 'A6', 'A7', 'A8'];
    Object.keys(criteriaA).forEach(k => {
      if (presentIds.includes(k)) {
        criteriaA[k].status = 'presente';
        criteriaA[k].evidencia = 'Relato concreto corroborado em entrevista clínica estruturada.';
        criteriaA[k].temporalidade = 'Presente na maior parte dos dias há > 8 semanas.';
        criteriaA[k].mudancaBaseline = 'Mudança nítida em relação ao funcionamento habitual prévio.';
        criteriaA[k].explicacoesConcorrentes = 'Excluídas causas médicas ou substâncias.';
      } else if (k === 'A9') {
        criteriaA[k].status = 'ausente';
        criteriaA[k].evidencia = 'Desejo passivo breve no início (avaliado na C-SSRS); sem ideação ativa, plano ou intenção.';
      } else {
        criteriaA[k].status = 'ausente';
      }
    });

    const interviewData: TdmInterviewData = {
      instrumentNote: 'roteiro_clinico_dsm5tr',
      criteriaA,
      mesmoPeriodoDuasSemanas: 'presente',
      sofrimentoOuPrejuizoClinico: 'presente',
      sofrimentoEvidencia: 'Prejuízo laboral e social documentado.',
      exclusaoSubstanciaOuCondicaoMedica: 'presente',
      exclusaoPsicotico: 'presente',
      ausenciaManiaOuHipomania: 'presente',
      especificadores: {
        comCaracteristicasAnsiosas: true,
        comCaracteristicasMelancolicas: false,
        comCaracteristicasAtipicas: false,
        comCaracteristicasMistas: false,
        comCaracteristicasPsicoticas: false,
        comInicioPeriparto: false,
        comPadraoSazonal: false,
        episodioUnicoOuRecorrente: 'recorrente',
        gravidadeClinicaJulgada: 'moderado'
      },
      exameEstadoMental: {
        aparenciaEComportamento: 'Cuidado pessoal preservado, postura discretamente abatida, contato visual adequado.',
        humorEAfeto: 'Humor referido como entristecido/desanimado; afeto congruente e modulado.',
        falaEPensamento: 'Discurso coerente, lógico, sem delírios ou alterações sensoperceptivas; ruminações autocríticas.',
        psicomotricidade: 'Sem agitação ou lentificação psicomotora franca.',
        cognicaoEInsight: 'Orientado globalmente; insight preservado e boa adesão ao plano.'
      },
      sinteseEntrevista: 'Sete critérios A presentes no mesmo período (> 2 semanas), incluindo humor deprimido e anedonia, com prejuízo funcional e ausência de histórico bipolar.',
      completedAt: new Date().toISOString()
    };

    // Segurança Clínica C-SSRS
    const safetyData = createDefaultSafetyData(settings.professionalName);
    safetyData.cssrs.ideation.q1WishToBeDead = {
      lifetime: true,
      recent: false,
      description: 'Pensamento passivo breve há 4 semanas ("queria dormir e não acordar"), sem desejo ativo de se matar.'
    };
    safetyData.cssrs.ideation.q2NonSpecificActive = { lifetime: false, recent: false, description: '' };
    safetyData.cssrs.behavior.actualAttempt = { lifetime: false, recent: false, lifetimeCount: '0', recentCount: '0', description: '' };
    safetyData.cssrs.behavior.interruptedAttempt = { lifetime: false, recent: false, lifetimeCount: '0', recentCount: '0', description: '' };
    safetyData.cssrs.behavior.abortedAttempt = { lifetime: false, recent: false, lifetimeCount: '0', recentCount: '0', description: '' };
    safetyData.cssrs.behavior.nonSuicidalSelfInjury = { lifetime: false, recent: false };
    safetyData.cssrs.behavior.preparatoryActs = { lifetime: false, recent: false, description: '' };
    safetyData.cssrs.behavior.suicidalBehaviorPresent = { lifetime: false, recent: false };
    safetyData.cssrs.evaluatedAt = new Date().toISOString();
    safetyData.formulacaoClinica = {
      ideacaoAtualEIntencao: 'Ausência de ideação suicida ativa, intenção ou plano na avaliação atual.',
      planejamentoEAcessoMeios: 'Sem planejamento estruturado ou busca de meios.',
      comportamentosRecentesEHistorico: 'Sem histórico de tentativas ou comportamentos preparatórios.',
      fatoresDeProtecaoEApoio: 'Vínculo conjugal sólido, engajamento terapêutico ativo e projeto de vida preservado.',
      medidasImediatasDeProtecao: 'Plano de segurança colaborativo entregue e revisado quinzenalmente.',
      interrupcaoFluxoQuestionarios: false
    };
    safetyData.alerts = [
      {
        id: 'sim_alert_1',
        createdAt: fmtDate(28),
        source: 'PHQ-9 Item 9',
        summary: 'Item 9 pontuado em 1/3 na triagem inicial; avaliação humana realizada com C-SSRS no mesmo dia.',
        responsible: settings.professionalName,
        reviewDeadline: fmtDate(28),
        status: 'revisado_resolvido',
        actionTaken: 'Entrevista direta + C-SSRS confirmando apenas desejo passivo transitório sem intenção/plano; elaborado Plano de Segurança.',
        resolvedAt: fmtDate(28)
      }
    ];
    safetyData.safetyPlan.sinaisDeAlerta = 'Isolamento por mais de 2 dias seguidos, insônia persistente e ruminação autocrítica intensa.';
    safetyData.safetyPlan.estrategiasInternas = 'Caminhada breve ao ar livre, respiração diafragmática e pausar tarefas estressoras.';
    safetyData.safetyPlan.pessoasELugaresDistracao = 'Conversar com cônjuge ou caminhar no parque próximo.';
    safetyData.safetyPlan.pessoasDeApoioContatos = 'Cônjuge e irmã (telefones validados).';
    safetyData.safetyPlan.reducaoAcessoMeios = 'Manter medicações sob organização rotineira compartilhada.';
    safetyData.safetyPlan.razoesParaViver = 'Família, projetos profissionais e recuperação do bem-estar.';
    safetyData.safetyPlan.horariosMonitoramentoECombinados = 'Sessões semanais; contato de urgência via CVV 188 / SAMU 192 fora do horário comercial.';
    safetyData.safetyPlan.updatedAt = new Date().toISOString();
    safetyData.completedAt = new Date().toISOString();

    // Diferenciais + Portão de Bipolaridade
    const diffItems = TDM_DIFFERENTIAL_CONDITIONS.reduce((acc, item) => {
      acc[item.id] = {
        ...item,
        status: item.id === 'ansiedade_tept' ? 'comorbidade_provavel' : 'ausente',
        notes:
          item.id === 'ansiedade_tept'
            ? 'Sintomas ansiosos clinicamente relevantes (GAD-7 = 11) concomitantes ao episódio depressivo.'
            : 'Investigado em entrevista clínica; sem evidências atuais.'
      };
      return acc;
    }, {} as TdmDiferenciaisData['items']);

    const diferenciaisData: TdmDiferenciaisData = {
      bipolarityGate: {
        investigada: true,
        status: 'ausente',
        episodiosElevacaoHumorEnergia: 'Nega períodos distintos de euforia, expansividade ou energia excessiva.',
        reducaoNecessidadeSono: 'Nega dormir poucas horas sentindo-se energizado.',
        desinibicaoGrandiosidadeOuConsequencias: 'Sem episódios de gastos impulsivos, grandiosidade ou aceleração de fala.',
        historicoFamiliarBipolaridade: 'Sem relatos conhecidos de transtorno bipolar em familiares de 1º grau.',
        observacaoClinica: 'Investigação longitudinal negativa para espectro bipolar.'
      },
      items: diffItems,
      investigacaoMedicaOrientada: 'Exames laboratoriais recentes (TSH, B12, hemograma) dentro da normalidade.',
      conclusaoDiferencial: 'Quadro compatível com Episódio Depressivo Maior recorrente (moderado), com características ansiosas; bipolaridade e causas médicas gerais investigadas e sem indícios.',
      completedAt: new Date().toISOString()
    };

    // Funcionamento + WHODAS 2.0 (36 itens)
    const whodasAnswers: Record<string, number> = {};
    WHODAS_ITEMS.forEach(item => {
      if (item.domainId === 'D1' || item.domainId === 'D5' || item.domainId === 'D6') {
        whodasAnswers[item.id] = 3;
      } else if (item.domainId === 'D4') {
        whodasAnswers[item.id] = 2;
      } else {
        whodasAnswers[item.id] = 1;
      }
    });
    const wCalc = scoreWhodas(whodasAnswers, true);
    const functioningData: TdmFunctioningData = {
      entrevistaFuncional: {
        trabalhoOuEstudos: 'Queda de produtividade e dificuldade para iniciar tarefas complexas; 2 dias de afastamento no mês.',
        autocuidadoEAlimentacao: 'Higiene preservada; pulando refeições à noite por inapetência.',
        relacionamentosEVidaSocial: 'Evitação de encontros com amigos nos últimos 2 meses.',
        responsabilidadesDomesticasEFinanceiras: 'Adia tarefas domésticas rotineiras; finanças organizadas.',
        causasConcorrentesNaoDepressivas: 'Sobrecarga transitória no trabalho contribuiu como estressor precipitante.'
      },
      whodas: {
        worksOrStudies: true,
        answers: whodasAnswers,
        d5_9ReducedWork: 'sim',
        d5_10EarnedLess: 'nao',
        daysD5_01: '8',
        daysD5_02: '2',
        daysH1: '18',
        daysH2: '2',
        daysH3: '10',
        domains: wCalc.domains,
        totalSimpleScore: wCalc.totalSimpleScore,
        globalScore0to100: wCalc.globalScore0to100,
        modality: 'entrevistador',
        observations: 'Maior impacto em Cognição (D1), Atividades de Vida (D5) e Participação (D6).',
        completedAt: new Date().toISOString()
      },
      goals: [
        { id: 'sim_g1', domain: 'Autocuidado / Sono', description: 'Estabelecer rotina fixa de higiene do sono 5x/semana', status: 'parcial', updatedAt: fmtDate(0) },
        { id: 'sim_g2', domain: 'Relações Sociais', description: 'Retomar 1 encontro social breve por semana com rede de apoio', status: 'em_andamento', updatedAt: fmtDate(0) }
      ],
      completedAt: new Date().toISOString()
    };

    // Psicometria Complementar (BDI-II, EBADEP-A, GAD-7)
    const bdiAnswers: Record<number, string> = {
      1: '2', 2: '1', 3: '1', 4: '2', 5: '1', 6: '0', 7: '1', 8: '2', 9: '0', 10: '1',
      11: '1', 12: '2', 13: '2', 14: '1', 15: '2', 16: '2b', 17: '1', 18: '1a', 19: '2', 20: '2', 21: '1'
    };
    const bdiCalc = scoreBdi2(bdiAnswers);
    const ebadepAnswers: Record<number, number> = {};
    for (let i = 1; i <= 45; i++) {
      ebadepAnswers[i] = i === 29 ? 0 : (i % 3 === 0 ? 2 : 1);
    }
    const ebCalc = scoreEbadep(ebadepAnswers);
    const gadAnswers = { 1: 2, 2: 2, 3: 2, 4: 2, 5: 1, 6: 1, 7: 1 };
    const gadCalc = scoreGad7(gadAnswers);

    const psychometricsData: TdmPsychometricsData = {
      bdi2Applications: [
        {
          id: 'sim_bdi_1',
          date: fmtDate(14),
          mode: 'completo',
          modality: 'presencial',
          answers: bdiAnswers,
          totalScore: bdiCalc.totalScore,
          intensityBand: bdiCalc.intensityBand,
          item9Score: bdiCalc.item9Score
        }
      ],
      ebadepApplications: [
        {
          id: 'sim_eb_1',
          date: fmtDate(14),
          mode: 'completo',
          modality: 'presencial',
          answers: ebadepAnswers,
          rawScore: ebCalc.rawScore,
          percentil: '75 (simulado)',
          avaliacaoManual: 'Sintomatologia leve a moderada (conferir tabela normativa)',
          referenceBand: ebCalc.referenceBand,
          item29Score: ebCalc.item29Score
        }
      ],
      gad7Applications: [
        {
          id: 'sim_gad_1',
          date: fmtDate(14),
          modality: 'remoto',
          answers: gadAnswers,
          totalScore: gadCalc.totalScore,
          intensityBand: gadCalc.intensityBand
        }
      ],
      completedAt: new Date().toISOString()
    };

    const longitudinalData: TdmLongitudinalData = {
      nextReviewDate: fmtDate(-14),
      reviews: [
        {
          id: 'sim_rev_1',
          date: fmtDate(0),
          phase: 'acompanhamento_inicial',
          phq9ScoreSnapshot: s3.totalScore,
          safetyReviewed: true,
          adherenceAndSideEffects: 'Boa adesão à ativação comportamental e avaliação psiquiátrica agendada.',
          functionalProgress: 'Redução consistente no PHQ-9 (19 → 14 → 9) e retomada parcial do sono.',
          clinicalAdjustments: 'Manter acompanhamento quinzenal do PHQ-9 e consolidar metas funcionais.'
        }
      ],
      diaryEntries: [
        {
          id: 'sim_d1',
          date: fmtDate(2),
          moodScore: 6,
          energyScore: 5,
          sleepHours: '6h30',
          activitiesAndContext: 'Caminhada de 25 min e conclusão de relatório no trabalho.',
          medicationAdherence: 'N/A'
        }
      ],
      completedAt: new Date().toISOString()
    };

    const laudoData: TdmLaudoData = {
      activeDocType: 'laudo',
      finalidade: 'Avaliação Clínica e Acompanhamento Longitudinal de Transtorno Depressivo Maior (TDM)',
      solicitante: 'O próprio paciente',
      conclusaoClinicaHumana:
        'Achados clínicos integrados compatíveis com Episódio Depressivo Maior recorrente, de intensidade moderada em remissão parcial (PHQ-9 evoluiu de 19 para 9 em 4 semanas), com características ansiosas (GAD-7 = 11) e investigação longitudinal negativa para bipolaridade.',
      incertezasELacunas: 'Acompanhar evolução do sono e resposta a eventual conduta médica compartilhada.',
      encaminhamentosEPlano: 'Continuidade de psicoterapia TCC/ativação comportamental + avaliação psiquiátrica complementar.',
      laudoText: '',
      devolutivaText: '',
      encaminhamentoText: '',
      prontuarioText: '',
      humanReviewed: true,
      completedAt: new Date().toISOString()
    };

    updateAndPersist(prev => ({
      ...prev,
      anamneseData,
      phq9Data,
      interviewData,
      safetyData,
      diferenciaisData,
      functioningData,
      psychometricsData,
      longitudinalData,
      laudoData
    }));

    toast.success('Ecossistema TDM simulado em todos os 9 módulos e salvo automaticamente!');
  };

  const handleClearSimulation = () => {
    const confirmed = window.confirm(
      'Deseja limpar todos os dados preenchidos/simulados do Ecossistema de Depressão Maior (TDM) para este paciente?'
    );
    if (!confirmed) return;

    const cleared: TdmEcosystemAssessment = {
      ...createEmptyAssessment(
        assessment.patientId,
        {
          professionalName: assessment.patientInfo.psychologistName || settings.professionalName,
          professionalCRP: assessment.patientInfo.crp || settings.professionalCRP
        },
        'overview'
      ),
      id: assessment.id || String(Date.now()),
      patientInfo: assessment.patientInfo,
      createdAt: assessment.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setAssessment(cleared);
    setCurrentStage('overview');
    if (cleared.patientId) {
      tdmEcosystemDbWrapper.saveLocalCacheSync(cleared);
      flushPendingSave(cleared);
    }
    toast.success('Dados do Ecossistema TDM limpos com sucesso.');
  };

  const stageStatuses = useMemo(() => computeTdmStageStatuses(assessment), [assessment]);

  const completionPercentage = useMemo(() => {
    const keys = Object.keys(stageStatuses).filter(k => k !== 'overview') as TdmEvaluationStage[];
    const done = keys.filter(k => stageStatuses[k] === 'completed').length;
    return Math.round((done / keys.length) * 100);
  }, [stageStatuses]);

  const pendingSafetyAlertsCount = useMemo(
    () => (assessment.safetyData?.alerts || []).filter(a => a.status !== 'revisado_resolvido').length,
    [assessment.safetyData]
  );

  return (
    <div className="flex flex-col h-full w-full bg-bg-main text-text-main overflow-hidden">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-bg-card border-b border-border-subtle shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <HeartPulse size={17} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xs sm:text-sm font-black tracking-tight text-text-main">
                Ecossistema Depressão Maior (TDM)
              </h1>
              {autoSaveState === 'saving' && (
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                  Salvando auto...
                </span>
              )}
              {autoSaveState === 'saved' && lastSavedTime && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 font-bold">
                  <CheckCircle2 size={10} /> Salvo auto • {lastSavedTime}
                </span>
              )}
            </div>
            <p className="text-[10px] text-text-dim">
              PHQ-9 • DSM-5-TR • C-SSRS • Bipolaridade • WHODAS 2.0 • BDI-II / EBADEP-A / GAD-7 • CFP
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleSimulateAll}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-sm"
            title="Preencher todos os módulos do ecossistema com um caso clínico simulado"
          >
            <Zap size={12} />
            <span className="hidden md:inline">Simular</span>
          </button>

          <button
            onClick={handleClearSimulation}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-sm"
            title="Limpar simulação / zerar dados preenchidos deste paciente"
          >
            <RotateCcw size={12} />
            <span className="hidden lg:inline">Limpar Simulação</span>
          </button>

          <div className="flex items-center gap-1.5 bg-white/[0.03] border border-border-subtle rounded-xl px-2.5 py-1.5">
            <Users size={13} className="text-indigo-400" />
            <select
              disabled={lockPatient}
              value={selectedPatientId}
              onChange={e => {
                flushPendingSave();
                setSelectedPatientId(e.target.value);
              }}
              className="bg-transparent text-xs font-bold text-text-main focus:outline-none max-w-[180px]"
            >
              <option value="" className="bg-bg-card">Selecionar paciente...</option>
              {patients.map(p => (
                <option key={p.id} value={String(p.id)} className="bg-bg-card">
                  {p.nome}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleSaveToProntuario}
            disabled={isSaving}
            className="px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-[11px] font-black uppercase flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
            title="Salvar e sincronizar no Prontuário"
          >
            <Save size={13} /> <span>{isSaving ? 'Salvando...' : 'Salvar'}</span>
          </button>

          <button
            onClick={handlePrintReport}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-text-main border border-white/10 rounded-xl text-[11px] font-bold transition-all cursor-pointer"
            title="Imprimir / Exportar Relatório ou Laudo CFP"
          >
            <Printer size={14} />
            <span className="hidden lg:inline">Imprimir</span>
          </button>

          {onClose && (
            <button
              onClick={() => {
                flushPendingSave();
                onClose();
              }}
              className="p-1.5 rounded-lg text-text-dim hover:text-text-main hover:bg-white/10 cursor-pointer"
              title="Fechar"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Stepper */}
      <TdmStageStepper
        currentStage={currentStage}
        onSelectStage={handleSelectStage}
        stageStatuses={stageStatuses}
        completionPercentage={completionPercentage}
        pendingSafetyAlertsCount={pendingSafetyAlertsCount}
      />

      {/* Faixa de Interrupção Aguda se marcada */}
      {assessment.safetyData?.formulacaoClinica?.interrupcaoFluxoQuestionarios && (
        <div className="bg-rose-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldAlert size={15} />
            <span>MODO PRIORIDADE DE SEGURANÇA ATIVO — Questionários habituais suspensos para cuidado imediato.</span>
          </div>
          <button
            onClick={() => handleSelectStage('seguranca')}
            className="underline font-black cursor-pointer"
          >
            Ir para Segurança
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {currentStage === 'overview' && (
          <StageOverviewView
            assessment={assessment}
            onSelectStage={handleSelectStage}
            onSimulate={handleSimulateAll}
            onClearSimulation={handleClearSimulation}
            onSaveToProntuario={handleSaveToProntuario}
            onPrintReport={handlePrintReport}
            isSaving={isSaving}
          />
        )}
        {currentStage === 'anamnese' && (
          <StageAnamneseView
            anamneseData={assessment.anamneseData}
            onUpdate={(d: TdmAnamneseData) => updateAndPersist(p => ({ ...p, anamneseData: d }))}
            onNextStage={() => handleSelectStage('phq9')}
          />
        )}
        {currentStage === 'phq9' && (
          <StagePhq9View
            phq9Data={assessment.phq9Data}
            psychologistName={settings.professionalName}
            onUpdate={(d: Phq9Data) => updateAndPersist(p => ({ ...p, phq9Data: d }))}
            onTriggerSafetyAlert={handleTriggerSafetyAlert}
            onOpenSafetyStage={() => handleSelectStage('seguranca')}
            onNextStage={() => handleSelectStage('entrevista')}
          />
        )}
        {currentStage === 'entrevista' && (
          <StageInterviewView
            interviewData={assessment.interviewData}
            onUpdate={(d: TdmInterviewData) => updateAndPersist(p => ({ ...p, interviewData: d }))}
            onOpenSafetyStage={() => handleSelectStage('seguranca')}
            onNextStage={() => handleSelectStage('seguranca')}
          />
        )}
        {currentStage === 'seguranca' && (
          <StageSafetyView
            assessment={assessment}
            safetyData={assessment.safetyData}
            psychologistName={settings.professionalName}
            onUpdate={(d: TdmSafetyData) => updateAndPersist(p => ({ ...p, safetyData: d }))}
            onNextStage={() => handleSelectStage('diferenciais')}
          />
        )}
        {currentStage === 'diferenciais' && (
          <StageDifferentialView
            diferenciaisData={assessment.diferenciaisData}
            onUpdate={(d: TdmDiferenciaisData) => updateAndPersist(p => ({ ...p, diferenciaisData: d }))}
            onNextStage={() => handleSelectStage('funcionamento')}
          />
        )}
        {currentStage === 'funcionamento' && (
          <StageFunctioningView
            functioningData={assessment.functioningData}
            onUpdate={(d: TdmFunctioningData) => updateAndPersist(p => ({ ...p, functioningData: d }))}
            onNextStage={() => handleSelectStage('psicometria')}
          />
        )}
        {currentStage === 'psicometria' && (
          <StagePsychometricsView
            patientId={selectedPatientId}
            psychometricsData={assessment.psychometricsData}
            onUpdate={(d: TdmPsychometricsData) => updateAndPersist(p => ({ ...p, psychometricsData: d }))}
            onTriggerSafetyAlert={handleTriggerSafetyAlert}
            onNextStage={() => handleSelectStage('acompanhamento')}
          />
        )}
        {currentStage === 'acompanhamento' && (
          <StageLongitudinalView
            assessment={assessment}
            longitudinalData={assessment.longitudinalData}
            onUpdate={(d: TdmLongitudinalData) => updateAndPersist(p => ({ ...p, longitudinalData: d }))}
            onNextStage={() => handleSelectStage('laudo')}
          />
        )}
        {currentStage === 'laudo' && (
          <StageLaudoView
            assessment={assessment}
            settings={settings}
            onUpdate={(d: TdmLaudoData) => updateAndPersist(p => ({ ...p, laudoData: d }))}
            onSaveToProntuario={handleSaveToProntuario}
            isSaving={isSaving}
          />
        )}
      </div>
    </div>
  );
}
