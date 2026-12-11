import { db } from '../../../lib/db';
import { syncService } from '../../../lib/syncService';
import { TdmEcosystemAssessment } from '../types';
import { evaluateTdmClinicalSynthesis } from './scoring';

export function formatTdmEcosystemToHtml(assessment: TdmEcosystemAssessment): string {
  const synth = evaluateTdmClinicalSynthesis(assessment);
  const p = assessment.patientInfo;
  const latestPhq9 = synth.latestPhq9;
  const latestGad7 = assessment.psychometricsData?.gad7Applications?.slice(-1)[0];
  const latestBdi2 = assessment.psychometricsData?.bdi2Applications?.slice(-1)[0];
  const latestEbadep = assessment.psychometricsData?.ebadepApplications?.slice(-1)[0];
  const whodas = assessment.functioningData?.whodas;

  const badge = (text: string, color: string) =>
    `<span style="display:inline-block;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;background:${color};color:#fff;margin-right:6px;">${text}</span>`;

  return `
    <div style="font-family:Inter,system-ui,sans-serif;line-height:1.5;">
      <h3 style="margin:0 0 8px 0;font-size:15px;">Ecossistema Clínico — Avaliação e Acompanhamento de Depressão Maior (TDM)</h3>
      <p style="margin:0 0 10px 0;font-size:12px;opacity:0.85;">
        Paciente: <strong>${p.name || 'Não informado'}</strong> • Atualizado em ${new Date(assessment.updatedAt || Date.now()).toLocaleDateString('pt-BR')}
      </p>
      <div style="margin-bottom:10px;">
        ${latestPhq9 ? badge(`PHQ-9: ${latestPhq9.totalScore}/27 (${latestPhq9.intensityBand})`, '#4f46e5') : badge('PHQ-9 pendente', '#64748b')}
        ${badge(`DSM-5-TR Critérios A: ${synth.presentCount}/9`, synth.meetsSymptomThresholdA ? '#0ea5e9' : '#64748b')}
        ${synth.bipolarInvestigated ? badge('Bipolaridade investigada', '#10b981') : badge('Bipolaridade NÃO investigada', '#f59e0b')}
        ${synth.pendingSafetyAlerts.length > 0 ? badge(`Alertas de segurança pendentes: ${synth.pendingSafetyAlerts.length}`, '#e11d48') : ''}
      </div>
      <ul style="margin:0;padding-left:18px;font-size:12px;">
        ${latestPhq9 ? `<li><strong>PHQ-9 (${latestPhq9.date}):</strong> ${latestPhq9.totalScore}/27 — Intensidade de sintomas: ${latestPhq9.intensityBand} (Item 9: ${latestPhq9.item9Positive ? 'Positivo — revisão humana acionada' : 'Negativo'}).</li>` : ''}
        ${latestBdi2 ? `<li><strong>BDI-II (${latestBdi2.date}):</strong> ${latestBdi2.totalScore}/63 (${latestBdi2.intensityBand}).</li>` : ''}
        ${latestEbadep ? `<li><strong>EBADEP-A (${latestEbadep.date}):</strong> Escore bruto ${latestEbadep.rawScore}/135 (${latestEbadep.referenceBand}${latestEbadep.percentil ? `, Percentil ${latestEbadep.percentil}` : ''}).</li>` : ''}
        ${latestGad7 ? `<li><strong>GAD-7 (${latestGad7.date}):</strong> ${latestGad7.totalScore}/21 (${latestGad7.intensityBand}).</li>` : ''}
        ${whodas ? `<li><strong>WHODAS 2.0:</strong> Funcionalidade geral ${whodas.globalScore0to100}/100 (escore simples ${whodas.totalSimpleScore}).</li>` : ''}
        ${assessment.laudoData?.conclusaoClinicaHumana ? `<li><strong>Conclusão Clínica Humana:</strong> ${assessment.laudoData.conclusaoClinicaHumana}</li>` : ''}
      </ul>
    </div>
  `;
}

class TdmEcosystemDbWrapper {
  private getStorageKey(patientId: string) {
    return `cortex_tdm_ecosystem_${patientId}`;
  }

  async getAssessment(patientId: string): Promise<TdmEcosystemAssessment | null> {
    if (!patientId) return null;
    let localAssessment: TdmEcosystemAssessment | null = null;
    let dexieAssessment: TdmEcosystemAssessment | null = null;

    try {
      const raw = localStorage.getItem(this.getStorageKey(patientId));
      if (raw) localAssessment = JSON.parse(raw);
    } catch (_) {}

    try {
      const record = await db.prontuarios.get(patientId);
      if (record && Array.isArray(record.entradas)) {
        const entry = record.entradas.find(
          e => e.tipo === 'tdm-ecosystem' || e.metadata?.type === 'tdm-ecosystem'
        );
        if (entry?.metadata?.ecosystemData) {
          dexieAssessment = entry.metadata.ecosystemData as TdmEcosystemAssessment;
        }
      }
    } catch (e) {
      console.warn('Falha ao ler TDM Ecosystem do Dexie:', e);
    }

    if (localAssessment && dexieAssessment) {
      const tLocal = new Date(localAssessment.updatedAt || 0).getTime();
      const tDexie = new Date(dexieAssessment.updatedAt || 0).getTime();
      return tLocal >= tDexie ? localAssessment : dexieAssessment;
    }

    return localAssessment || dexieAssessment || null;
  }

  saveLocalCacheSync(assessment: TdmEcosystemAssessment): void {
    if (!assessment.patientId) return;
    try {
      localStorage.setItem(this.getStorageKey(assessment.patientId), JSON.stringify(assessment));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('cortex-tdm-ecosystem-updated', {
            detail: { patientId: assessment.patientId, assessment }
          })
        );
      }
    } catch (e) {
      console.error('Erro ao salvar cache local TDM:', e);
    }
  }

  async saveDraftLocally(assessment: TdmEcosystemAssessment, userId?: string): Promise<void> {
    if (!assessment.patientId) return;
    this.saveLocalCacheSync(assessment);
    await this.persistToDexieSilently(assessment, userId);
  }

  private async persistToDexieSilently(assessment: TdmEcosystemAssessment, userId?: string): Promise<void> {
    if (!assessment.patientId) return;
    try {
      const patientId = assessment.patientId;
      const record = await db.prontuarios.get(patientId);
      const textHtml = formatTdmEcosystemToHtml(assessment);
      const nowTs = Date.now();
      assessment.id = String(assessment.id || nowTs);

      const newEntry = {
        timestamp: nowTs,
        data: new Date(assessment.updatedAt || nowTs).toLocaleDateString('pt-BR'),
        textoHtml: textHtml,
        tipo: 'tdm-ecosystem' as const,
        metadata: {
          type: 'tdm-ecosystem',
          ecosystemData: assessment,
          humanReviewed: Boolean(assessment.laudoData?.humanReviewed)
        }
      };

      if (record) {
        const existingIdx = record.entradas.findIndex(
          e => e.tipo === 'tdm-ecosystem' || e.metadata?.type === 'tdm-ecosystem'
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
      console.warn('Falha ao persistir TDM Ecosystem no Dexie:', e);
    }
  }

  async saveToMedicalRecord(assessment: TdmEcosystemAssessment, userId?: string): Promise<void> {
    if (!assessment.patientId) return;
    assessment.updatedAt = new Date().toISOString();
    await this.saveDraftLocally(assessment, userId);
  }
}

export const tdmEcosystemDbWrapper = new TdmEcosystemDbWrapper();
