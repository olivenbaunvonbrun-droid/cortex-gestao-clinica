import React, { useState, useEffect, useMemo } from 'react';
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
import { computeTdmStageStatuses } from './lib/scoring';
import { tdmEcosystemDbWrapper } from './lib/tdmDbWrapper';
import { db } from '../../lib/db';
import { toast } from 'react-hot-toast';
import { HeartPulse, Save, Users, X, ShieldAlert } from 'lucide-react';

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

  const [settings, setSettings] = useState({
    professionalName: 'Psicólogo(a)',
    professionalCRP: '',
    professionalLogo: '',
    professionalSignature: ''
  });

  const [assessment, setAssessment] = useState<TdmEcosystemAssessment>(() =>
    createEmptyAssessment(selectedPatientId, { professionalName: 'Psicólogo(a)', professionalCRP: '' }, initialStage)
  );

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
      } else {
        const fresh = createEmptyAssessment(selectedPatientId, settings, initialStage);
        if (patient) {
          fresh.patientInfo.name = patient.nome || fresh.patientInfo.name;
          fresh.patientInfo.age = calcAge(patient.nascimento);
          fresh.patientInfo.birthDate = patient.nascimento;
          fresh.patientInfo.phone = patient.telefone;
        }
        setAssessment(fresh);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedPatientId, patients, settings.professionalName, settings.professionalCRP]);

  const updateAndPersist = (updater: (prev: TdmEcosystemAssessment) => TdmEcosystemAssessment) => {
    setAssessment(prev => {
      const next = updater(prev);
      next.updatedAt = new Date().toISOString();
      next.stageStatuses = computeTdmStageStatuses(next);
      tdmEcosystemDbWrapper.saveDraftLocally(next, userId);
      return next;
    });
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
      await tdmEcosystemDbWrapper.saveToMedicalRecord(assessment, userId);
      toast.success('Avaliação TDM salva e sincronizada no Prontuário.');
    } catch (err) {
      toast.error('Falha ao salvar no prontuário.');
    } finally {
      setIsSaving(false);
    }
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
            <h1 className="text-xs sm:text-sm font-black tracking-tight text-text-main">
              Ecossistema Depressão Maior (TDM)
            </h1>
            <p className="text-[10px] text-text-dim">
              PHQ-9 • DSM-5-TR • C-SSRS • Bipolaridade • WHODAS 2.0 • BDI-II / EBADEP-A / GAD-7 • CFP
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-white/[0.03] border border-border-subtle rounded-xl px-2.5 py-1.5">
            <Users size={13} className="text-indigo-400" />
            <select
              disabled={lockPatient}
              value={selectedPatientId}
              onChange={e => setSelectedPatientId(e.target.value)}
              className="bg-transparent text-xs font-bold text-text-main focus:outline-none max-w-[200px]"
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
            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-black uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <Save size={13} /> {isSaving ? 'Salvando...' : 'Salvar Prontuário'}
          </button>

          {onClose && (
            <button
              onClick={onClose}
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
        onSelectStage={setCurrentStage}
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
            onClick={() => setCurrentStage('seguranca')}
            className="underline font-black cursor-pointer"
          >
            Ir para Segurança
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {currentStage === 'overview' && (
          <StageOverviewView assessment={assessment} onSelectStage={setCurrentStage} />
        )}
        {currentStage === 'anamnese' && (
          <StageAnamneseView
            anamneseData={assessment.anamneseData}
            onUpdate={(d: TdmAnamneseData) => updateAndPersist(p => ({ ...p, anamneseData: d }))}
            onNextStage={() => setCurrentStage('phq9')}
          />
        )}
        {currentStage === 'phq9' && (
          <StagePhq9View
            phq9Data={assessment.phq9Data}
            psychologistName={settings.professionalName}
            onUpdate={(d: Phq9Data) => updateAndPersist(p => ({ ...p, phq9Data: d }))}
            onTriggerSafetyAlert={handleTriggerSafetyAlert}
            onOpenSafetyStage={() => setCurrentStage('seguranca')}
            onNextStage={() => setCurrentStage('entrevista')}
          />
        )}
        {currentStage === 'entrevista' && (
          <StageInterviewView
            interviewData={assessment.interviewData}
            onUpdate={(d: TdmInterviewData) => updateAndPersist(p => ({ ...p, interviewData: d }))}
            onOpenSafetyStage={() => setCurrentStage('seguranca')}
            onNextStage={() => setCurrentStage('seguranca')}
          />
        )}
        {currentStage === 'seguranca' && (
          <StageSafetyView
            assessment={assessment}
            safetyData={assessment.safetyData}
            psychologistName={settings.professionalName}
            onUpdate={(d: TdmSafetyData) => updateAndPersist(p => ({ ...p, safetyData: d }))}
            onNextStage={() => setCurrentStage('diferenciais')}
          />
        )}
        {currentStage === 'diferenciais' && (
          <StageDifferentialView
            diferenciaisData={assessment.diferenciaisData}
            onUpdate={(d: TdmDiferenciaisData) => updateAndPersist(p => ({ ...p, diferenciaisData: d }))}
            onNextStage={() => setCurrentStage('funcionamento')}
          />
        )}
        {currentStage === 'funcionamento' && (
          <StageFunctioningView
            functioningData={assessment.functioningData}
            onUpdate={(d: TdmFunctioningData) => updateAndPersist(p => ({ ...p, functioningData: d }))}
            onNextStage={() => setCurrentStage('psicometria')}
          />
        )}
        {currentStage === 'psicometria' && (
          <StagePsychometricsView
            psychometricsData={assessment.psychometricsData}
            onUpdate={(d: TdmPsychometricsData) => updateAndPersist(p => ({ ...p, psychometricsData: d }))}
            onTriggerSafetyAlert={handleTriggerSafetyAlert}
            onNextStage={() => setCurrentStage('acompanhamento')}
          />
        )}
        {currentStage === 'acompanhamento' && (
          <StageLongitudinalView
            assessment={assessment}
            longitudinalData={assessment.longitudinalData}
            onUpdate={(d: TdmLongitudinalData) => updateAndPersist(p => ({ ...p, longitudinalData: d }))}
            onNextStage={() => setCurrentStage('laudo')}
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
