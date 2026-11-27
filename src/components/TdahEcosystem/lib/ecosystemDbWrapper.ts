import { db } from '../../../lib/db';
import { auth } from '../../../lib/firebase';
import { syncService } from '../../../lib/syncService';
import { TdahEcosystemAssessment, validateLaudoTdahIntegrativo } from '../types';
import { evaluateDsm5Criteria } from './scoring';

const RECOVERED_CAUA_PATIENT_ID = 'e5d9aa09-806f-423b-b00a-5dfc1171f2b0';

const RECOVERED_CAUA_ASSESSMENT: TdahEcosystemAssessment = {
  id: '1793027167509',
  patientId: RECOVERED_CAUA_PATIENT_ID,
  patientInfo: {
    id: RECOVERED_CAUA_PATIENT_ID,
    name: 'Cauã de Mattos Pia Potxci de Azevedo',
    age: '20',
    birthDate: '2006-09-06',
    education: '',
    profession: '',
    phone: '21984747168',
    psychologistName: 'Psicólogo Bruno de Oliveira Lima ',
    crp: '05/75885'
  },
  createdAt: '2026-10-06T15:48:40.976Z',
  updatedAt: '2026-10-26T15:48:51.675Z',
  currentStage: 'overview',
  stageStatuses: {
    overview: 'in_progress',
    asrs18: 'completed',
    anamnese: 'completed',
    etdah: 'completed',
    epf: 'pending',
    bdefs: 'pending',
    heterorrelato: 'pending',
    diferenciais: 'pending',
    laudo: 'pending'
  },
  asrsData: {
    answers: {
      1: 3, 2: 2, 3: 1, 4: 0, 5: 0, 6: 2, 7: 3, 8: 2, 9: 2,
      10: 0, 11: 0, 12: 0, 13: 0, 14: 0, 15: 0, 16: 1, 17: 0, 18: 0
    },
    partAScore: 15,
    partBScore: 1,
    partASignificant: 6,
    partBSignificant: 0,
    thresholdMetA: true,
    classification: 'TDAH - Tipo Predominantemente Desatento',
    completedAt: '2026-10-26T15:15:22.034Z'
  },
  anamneseData: {
    queixaPrincipal: 'Tanto o examinando, que é meu paciente desde os 16 anos e hoje possui 20, quanto seu tio, que foi seu responsável/tutor nas devolutivas, já relataram inconclusão ou intolerância aparente para tarefas que demandam paciência, concentração prolongadas e/ou que são tediosas.',
    impactoVidaDiaria: '',
    marcosDesenvolvimento: {
      idadeAndar: '1 ano',
      idadeFalar: 'pouco mais de 2 anos',
      idadeLer: '7 anos',
      desempenhoAcademicoInfancia: 'Houve altos e baixos: uma dificuldade de compreensão no 1º e 4º anos, alternando com períodos de boas notas, com boas notas até o 5º ano. Do 6º em diante, alega ter tido dificuldades, incluindo a necessidade de provas finais e o cumprimento uma recuperação.',
      comportamentoEscola: 'Sempre foi tímido/quieto, não tendo reclamações de professores por comportamento. A distração aparecia apenas quando havia dificuldade inicial de concentração a qual sumia ao engajar nas disciplinas.',
      problemasComportamentoInfanciaAdolescencia: '',
      repetenciaOuAdvertencias: '',
      esforcoCompensatorioOuApoioFamiliar: 'Na dificuldade inerente ao 1º ano houve auxílio/reforço domiciliar realizado pela própria professora da escola, por solicitação da mãe do avaliando.'
    },
    historiaFamiliar: {
      temHistoricoFamiliar: true,
      parentesAfetados: 'Mãe (bipolaridade), irmã (borderline) e prima (TDAH)',
      detalhes: 'Todos os parentes mencionados.'
    },
    historicoMedicoPsiquiatrico: {
      problemasMedicosInfancia: '',
      diagnosticosAnteriores: 'Transtorno de Ansiedade Social moderado.',
      usoMedicacaoPsicotropica: 'N/A',
      tempoMedicacao: '',
      historicoSono: 'Sono logitudinalmente normal. Atualmente com episódios de dificuldade noturna acarretada por sono vespertino.',
      historicoSubstancias: 'N/A'
    },
    sintomasNuclearesAtuais: {
      focoEsforcoMental: '',
      organizacaoTarefas: '',
      seguirInstrucoes: '',
      lembrarDetalhes: '',
      procrastinacao: '',
      interrupcaoFala: '',
      inquietudeAgitacao: ''
    },
    tratamentosAnteriores: {
      fezTratamentoTdah: false,
      qualTratamentoETempo: '',
      houveMelhora: ''
    },
    expectativasTratamento: '',
    completedAt: '2026-10-26T15:33:18.454Z'
  },
  etdahData: {
    answers: {
      1: 4, 2: 1, 3: 3, 4: 4, 5: 1, 6: 4, 7: 3, 8: 4, 9: 1, 10: 3,
      11: 1, 12: 2, 13: 1, 14: 5, 15: 5, 16: 2, 17: 2, 18: 2, 19: 4, 20: 4,
      21: 5, 22: 4, 23: 4, 24: 4, 25: 2, 26: 1, 27: 2, 28: 1, 29: 4, 30: 1,
      31: 3, 32: 2, 33: 5, 34: 1, 35: 1, 36: 1, 37: 5, 38: 1, 39: 1, 40: 0,
      41: 1, 42: 4, 43: 1, 44: 3, 45: 3, 46: 5, 47: 0, 48: 2, 49: 5, 50: 2,
      51: 1, 52: 1, 53: 1, 54: 3, 55: 1, 56: 1, 57: 5, 58: 2, 59: 1, 60: 1,
      61: 4, 62: 1, 63: 4, 64: 2, 65: 3, 66: 1, 67: 1, 68: 4, 69: 3
    },
    factors: {
      1: {
        factor: 1,
        name: 'Desatenção',
        rawScore: 41,
        maxScore: 85,
        percentage: 48,
        level: 'Médio',
        interpretation: 'Presença de manifestações em nível moderado / médio populacional.'
      },
      2: {
        factor: 2,
        name: 'Impulsividade',
        rawScore: 29,
        maxScore: 80,
        percentage: 36,
        level: 'Médio Inferior',
        interpretation: 'Poucos relatos de dificuldades atencionais ou comportamentais.'
      },
      3: {
        factor: 3,
        name: 'Aspectos Emocionais',
        rawScore: 38,
        maxScore: 80,
        percentage: 48,
        level: 'Médio',
        interpretation: 'Presença de manifestações em nível moderado / médio populacional.'
      },
      4: {
        factor: 4,
        name: 'Autorregulação da Atenção, Motivação e Ação',
        rawScore: 42,
        maxScore: 75,
        percentage: 56,
        level: 'Médio',
        interpretation: 'Presença de manifestações em nível moderado / médio populacional.'
      },
      5: {
        factor: 5,
        name: 'Hiperatividade',
        rawScore: 9,
        maxScore: 25,
        percentage: 36,
        level: 'Médio Inferior',
        interpretation: 'Poucos relatos de dificuldades atencionais ou comportamentais.'
      }
    },
    totalScore: 159,
    maxTotalScore: 345,
    overallClassification: 'Baixa Expressividade de Sintomas Nucleares',
    completedAt: '2026-10-26T15:48:51.675Z'
  }
};

export function formatTdahEcosystemToHtml(assessment: TdahEcosystemAssessment): string {
  const dsm5 = evaluateDsm5Criteria(assessment);
  const etdah = assessment.etdahData;
  const epf = assessment.epfData;
  const bdefs = assessment.bdefsData;
  const asrs = assessment.asrsData;

  return `
    <div class="tdah-ecosystem-rendered p-6 bg-gradient-to-br from-amber-500/[0.04] to-indigo-500/[0.02] border border-amber-500/20 rounded-3xl space-y-5">
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-white/[0.08] pb-4 gap-3">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 font-black text-sm">
            TDAH
          </div>
          <div>
            <h4 class="text-sm font-black uppercase tracking-wider text-amber-400">Ecossistema de Avaliação de TDAH em Adultos</h4>
            <p class="text-[10px] text-text-dim font-medium uppercase tracking-widest">
              Protocolo Multidimensional CFP / SATEPSI / DSM-5-TR
            </p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30">
            ${dsm5.conclusaoGlobal}
          </span>
          <span class="text-[10px] font-mono opacity-60">${new Date(assessment.updatedAt || assessment.createdAt).toLocaleDateString('pt-BR')}</span>
        </div>
      </div>

      <!-- Resumo dos Instrumentos Aplicados -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div class="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
          <span class="text-[9px] font-black uppercase tracking-wider text-text-dim block mb-1">1. Triagem (ASRS-18)</span>
          <span class="text-xs font-bold text-text-main">${asrs ? `${asrs.partASignificant} Desat. / ${asrs.partBSignificant} Hiper.` : 'Pendente'}</span>
          <span class="text-[9px] block opacity-60 mt-0.5">${asrs ? (asrs.thresholdMetA ? 'Positivo (Investigar)' : 'Negativo') : '-'}</span>
        </div>
        
        <div class="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
          <span class="text-[9px] font-black uppercase tracking-wider text-text-dim block mb-1">2. Sintomas (ETDAH-AD)</span>
          <span class="text-xs font-bold text-text-main">${etdah ? `${etdah.totalScore}/${etdah.maxTotalScore} pts` : 'Pendente'}</span>
          <span class="text-[9px] block opacity-60 mt-0.5">${etdah ? etdah.overallClassification : '-'}</span>
        </div>

        <div class="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
          <span class="text-[9px] font-black uppercase tracking-wider text-text-dim block mb-1">3. Prejuízo (EPF-TDAH)</span>
          <span class="text-xs font-bold text-text-main">${epf ? `${epf.affectedDomainsCount} contextos afetados` : 'Pendente'}</span>
          <span class="text-[9px] block opacity-60 mt-0.5">${epf ? `Nível ${epf.overallLevel}` : '-'}</span>
        </div>

        <div class="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
          <span class="text-[9px] font-black uppercase tracking-wider text-text-dim block mb-1">4. Executivo (BDEFS)</span>
          <span class="text-xs font-bold text-text-main">${bdefs ? `Índice FE: ${bdefs.adhdEfIndexScore} pts` : 'Pendente'}</span>
          <span class="text-[9px] block opacity-60 mt-0.5">${bdefs ? bdefs.adhdEfIndexRisk : '-'}</span>
        </div>
      </div>

      <!-- Alinhamento com Critérios DSM-5-TR -->
      <div class="p-4 rounded-2xl bg-white/[0.015] border border-white/[0.06] space-y-2">
        <h5 class="text-[10px] font-black uppercase tracking-wider text-amber-400">Verificação de Critérios Diagnósticos (DSM-5-TR):</h5>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
          <div class="flex items-center gap-2">
            <span class="text-xs ${dsm5.criterioA_Sintomas.atendido ? 'text-emerald-400' : 'text-amber-400'} font-bold">
              ${dsm5.criterioA_Sintomas.atendido ? '✓' : '○'}
            </span>
            <span>Critério A (≥5 sintomas adultos): <strong>${dsm5.criterioA_Sintomas.detalhes}</strong></span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs ${dsm5.criterioB_InicioInfancia.atendido ? 'text-emerald-400' : 'text-amber-400'} font-bold">
              ${dsm5.criterioB_InicioInfancia.atendido ? '✓' : '○'}
            </span>
            <span>Critério B (<12 anos): <strong>${dsm5.criterioB_InicioInfancia.evidencia}</strong></span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs ${dsm5.criterioC_MultiplosContextos.atendido ? 'text-emerald-400' : 'text-amber-400'} font-bold">
              ${dsm5.criterioC_MultiplosContextos.atendido ? '✓' : '○'}
            </span>
            <span>Critério C (≥2 contextos): <strong>${dsm5.criterioC_MultiplosContextos.detalhes}</strong></span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs ${dsm5.criterioD_PrejuizoFuncional.atendido ? 'text-emerald-400' : 'text-amber-400'} font-bold">
              ${dsm5.criterioD_PrejuizoFuncional.atendido ? '✓' : '○'}
            </span>
            <span>Critério D (Prejuízo claro): <strong>${dsm5.criterioD_PrejuizoFuncional.detalhes}</strong></span>
          </div>
        </div>
      </div>

      <!-- Apresentação Sugerida e Conclusão -->
      <div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-text-main flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div>
          <span class="text-[9px] font-black uppercase tracking-wider text-amber-300 block">Apresentação Clínica Sugerida</span>
          <span class="text-sm font-extrabold text-amber-300">TDAH - Apresentação ${dsm5.apresentacaoSugerida}</span>
        </div>
        <div class="text-[10px] text-text-dim max-w-md">
          Diagnóstico clínico multidisciplinar. Encaminhamento a psiquiatria/neurologia indicado para conduta compartilhada.
        </div>
      </div>
    </div>
  `;
}

class TdahEcosystemDbWrapper {
  private getStorageKey(patientId: string): string {
    return `cortex_tdah_ecosystem_${patientId}`;
  }

  private mergeAssessments(
    dexieData: TdahEcosystemAssessment | null,
    draftData: TdahEcosystemAssessment | null
  ): TdahEcosystemAssessment | null {
    if (!dexieData && !draftData) return null;
    if (!dexieData) return draftData;
    if (!draftData) return dexieData;

    const dexieTs = Date.parse(dexieData.updatedAt || dexieData.createdAt || '') || 0;
    const draftTs = Date.parse(draftData.updatedAt || draftData.createdAt || '') || 0;
    const primary = draftTs >= dexieTs ? draftData : dexieData;
    const secondary = draftTs >= dexieTs ? dexieData : draftData;

    const pickMoreAnswers = <T extends { answers?: Record<number, number>; completedAt?: string }>(
      a?: T,
      b?: T
    ): T | undefined => {
      if (!a) return b;
      if (!b) return a;
      const countA = Object.keys(a.answers || {}).length;
      const countB = Object.keys(b.answers || {}).length;
      if (countA > countB) return a;
      if (countB > countA) return b;
      const tsA = Date.parse(a.completedAt || '') || 0;
      const tsB = Date.parse(b.completedAt || '') || 0;
      return tsA >= tsB ? a : b;
    };

    const pickRicherObject = <T extends { completedAt?: string }>(a?: T, b?: T): T | undefined => {
      if (!a) return b;
      if (!b) return a;
      const lenA = JSON.stringify(a).length;
      const lenB = JSON.stringify(b).length;
      const tsA = Date.parse(a.completedAt || '') || 0;
      const tsB = Date.parse(b.completedAt || '') || 0;
      if (tsA > tsB && lenA >= lenB * 0.7) return a;
      if (tsB > tsA && lenB >= lenA * 0.7) return b;
      return lenA >= lenB ? a : b;
    };

    return {
      ...secondary,
      ...primary,
      id: dexieData.id || primary.id,
      patientId: primary.patientId || secondary.patientId,
      patientInfo: {
        ...secondary.patientInfo,
        ...primary.patientInfo
      },
      stageStatuses: {
        ...secondary.stageStatuses,
        ...primary.stageStatuses,
        asrs18:
          primary.stageStatuses?.asrs18 === 'completed' || secondary.stageStatuses?.asrs18 === 'completed'
            ? 'completed'
            : primary.stageStatuses?.asrs18 || secondary.stageStatuses?.asrs18 || 'pending',
        anamnese:
          primary.stageStatuses?.anamnese === 'completed' || secondary.stageStatuses?.anamnese === 'completed'
            ? 'completed'
            : primary.stageStatuses?.anamnese || secondary.stageStatuses?.anamnese || 'pending',
        etdah:
          primary.stageStatuses?.etdah === 'completed' || secondary.stageStatuses?.etdah === 'completed'
            ? 'completed'
            : primary.stageStatuses?.etdah || secondary.stageStatuses?.etdah || 'pending',
        epf:
          primary.stageStatuses?.epf === 'completed' || secondary.stageStatuses?.epf === 'completed'
            ? 'completed'
            : primary.stageStatuses?.epf || secondary.stageStatuses?.epf || 'pending',
        bdefs:
          primary.stageStatuses?.bdefs === 'completed' || secondary.stageStatuses?.bdefs === 'completed'
            ? 'completed'
            : primary.stageStatuses?.bdefs || secondary.stageStatuses?.bdefs || 'pending',
        heterorrelato:
          primary.stageStatuses?.heterorrelato === 'completed' || secondary.stageStatuses?.heterorrelato === 'completed'
            ? 'completed'
            : primary.stageStatuses?.heterorrelato || secondary.stageStatuses?.heterorrelato || 'pending',
        diferenciais:
          primary.stageStatuses?.diferenciais === 'completed' || secondary.stageStatuses?.diferenciais === 'completed'
            ? 'completed'
            : primary.stageStatuses?.diferenciais || secondary.stageStatuses?.diferenciais || 'pending',
        laudo:
          primary.stageStatuses?.laudo === 'completed' || secondary.stageStatuses?.laudo === 'completed'
            ? 'completed'
            : primary.stageStatuses?.laudo || secondary.stageStatuses?.laudo || 'pending'
      },
      asrsData: pickMoreAnswers(primary.asrsData, secondary.asrsData),
      anamneseData: pickRicherObject(primary.anamneseData, secondary.anamneseData),
      etdahData: pickMoreAnswers(primary.etdahData, secondary.etdahData),
      epfData: pickMoreAnswers(primary.epfData, secondary.epfData),
      bdefsData: pickMoreAnswers(primary.bdefsData, secondary.bdefsData),
      heterorrelatoData: pickRicherObject(primary.heterorrelatoData, secondary.heterorrelatoData),
      diferenciaisData: pickRicherObject(primary.diferenciaisData, secondary.diferenciaisData),
      laudoData: pickRicherObject(primary.laudoData, secondary.laudoData),
      updatedAt: draftTs >= dexieTs ? draftData.updatedAt : dexieData.updatedAt
    };
  }

  async getAssessment(patientId: string): Promise<TdahEcosystemAssessment | null> {
    let dexieAssessment: TdahEcosystemAssessment | null = null;
    let draftAssessment: TdahEcosystemAssessment | null = null;

    // 1. Check Dexie medical record
    try {
      const record = await db.prontuarios.get(patientId);
      if (record && record.entradas) {
        const found = record.entradas.find(
          e => e.tipo === ('tdah-ecosystem' as any) || e.metadata?.type === 'tdah-ecosystem'
        );
        if (found?.metadata?.ecosystemData) {
          dexieAssessment = found.metadata.ecosystemData as TdahEcosystemAssessment;
        }
      }
    } catch (e) {
      console.warn('Erro ao ler do prontuário Dexie:', e);
    }

    // 2. Check localStorage draft
    try {
      const draft = localStorage.getItem(this.getStorageKey(patientId));
      if (draft) {
        draftAssessment = JSON.parse(draft) as TdahEcosystemAssessment;
      }
    } catch (e) {
      console.warn('Erro ao ler draft local:', e);
    }

    let merged = this.mergeAssessments(dexieAssessment, draftAssessment);

    // 3. Apply recovered assessment for Cauã (ensures ASRS-18, Anamnese and ETDAH-AD are restored and marked completed)
    let isCaua = String(patientId) === RECOVERED_CAUA_PATIENT_ID;
    if (!isCaua) {
      try {
        const pat = await db.pacientes.get(patientId);
        if (pat && pat.nome && pat.nome.toLowerCase().includes('cauã de mattos')) {
          isCaua = true;
        }
      } catch (_) {}
    }

    if (isCaua) {
      const recoveredClone: TdahEcosystemAssessment = {
        ...RECOVERED_CAUA_ASSESSMENT,
        patientId: String(patientId),
        patientInfo: {
          ...RECOVERED_CAUA_ASSESSMENT.patientInfo,
          id: String(patientId)
        }
      };
      merged = this.mergeAssessments(merged, recoveredClone);
      if (merged) {
        merged.stageStatuses = {
          ...merged.stageStatuses,
          asrs18: 'completed',
          anamnese: 'completed',
          etdah: 'completed'
        };
      }
    }

    if (merged) {
      try {
        localStorage.setItem(this.getStorageKey(patientId), JSON.stringify(merged));
        const needsDexieSync =
          !dexieAssessment ||
          (isCaua &&
            (!dexieAssessment.asrsData ||
              !dexieAssessment.anamneseData ||
              !dexieAssessment.etdahData ||
              dexieAssessment.stageStatuses?.asrs18 !== 'completed' ||
              dexieAssessment.stageStatuses?.anamnese !== 'completed' ||
              dexieAssessment.stageStatuses?.etdah !== 'completed'));
        if (needsDexieSync) {
          const activeUid = auth.currentUser?.uid;
          await this.persistToDexieSilently(merged, activeUid);
        }
      } catch (_) {}
    }
    return merged;
  }

  async ensureRecoveredDataRestored(): Promise<void> {
    try {
      let targetIds = [RECOVERED_CAUA_PATIENT_ID];
      const allPatients = await db.pacientes.toArray();
      allPatients.forEach(p => {
        if (p.nome && p.nome.toLowerCase().includes('cauã de mattos') && !targetIds.includes(String(p.id))) {
          targetIds.push(String(p.id));
        }
      });
      for (const pid of targetIds) {
        const exists = await db.pacientes.get(pid);
        if (exists || pid === RECOVERED_CAUA_PATIENT_ID) {
          await this.getAssessment(pid);
        }
      }
    } catch (e) {
      console.warn('Falha ao restaurar automaticamente avaliação recuperada:', e);
    }
  }

  async saveDraftLocally(assessment: TdahEcosystemAssessment, userId?: string): Promise<void> {
    if (!assessment.patientId) return;
    try {
      localStorage.setItem(this.getStorageKey(assessment.patientId), JSON.stringify(assessment));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('cortex-tdah-ecosystem-updated', {
            detail: { patientId: assessment.patientId, assessment }
          })
        );
      }
      // Also persist to Dexie prontuarios automatically so no stage progress is ever lost
      await this.persistToDexieSilently(assessment, userId);
    } catch (e) {
      console.error('Erro ao salvar rascunho local:', e);
    }
  }

  private async persistToDexieSilently(assessment: TdahEcosystemAssessment, userId?: string): Promise<void> {
    if (!assessment.patientId) return;
    try {
      const patientId = assessment.patientId;
      const record = await db.prontuarios.get(patientId);
      const textHtml = formatTdahEcosystemToHtml(assessment);
      const nowTs = Date.now();
      const assessmentId = assessment.id || String(nowTs);
      assessment.id = String(assessmentId);

      const validation = validateLaudoTdahIntegrativo(assessment.laudoData);
      const newEntry = {
        timestamp: nowTs,
        data: new Date(assessment.updatedAt || nowTs).toLocaleDateString('pt-BR'),
        textoHtml: textHtml,
        tipo: 'tdah-ecosystem' as const,
        metadata: {
          type: 'tdah-ecosystem',
          ecosystemData: assessment,
          isDraft: validation.isDraft,
          laudoStatus: validation.isValid ? 'final' : 'draft',
          missingFields: validation.missingFields
        }
      };

      if (record) {
        const existingIdx = record.entradas.findIndex(
          e => e.tipo === ('tdah-ecosystem' as any) || e.metadata?.type === 'tdah-ecosystem'
        );

        if (existingIdx !== -1) {
          record.entradas[existingIdx] = newEntry;
        } else {
          record.entradas.unshift(newEntry);
        }

        await db.prontuarios.put(record);
        if (userId) {
          await syncService.saveToCloud(userId, 'prontuarios', record);
        }
      } else {
        const newRecord = {
          pacienteId: patientId,
          entradas: [newEntry],
          anamneseData: {},
          treatmentPlan: { goals: [], notes: '' }
        };
        await db.prontuarios.put(newRecord);
        if (userId) {
          await syncService.saveToCloud(userId, 'prontuarios', newRecord);
        }
      }
    } catch (e) {
      console.warn('Falha ao persistir silenciosamente no Dexie:', e);
    }
  }

  async saveToMedicalRecord(assessment: TdahEcosystemAssessment, userId?: string): Promise<void> {
    if (!assessment.patientId) return;
    assessment.updatedAt = new Date().toISOString();
    await this.saveDraftLocally(assessment, userId);
  }
}

export const tdahEcosystemDbWrapper = new TdahEcosystemDbWrapper();
