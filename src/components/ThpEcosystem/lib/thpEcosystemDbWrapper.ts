import { db, MedicalRecordEntry } from '../../../lib/db';
import { syncService } from '../../../lib/syncService';
import {
  ThpEcosystemAssessment,
  buildOrderedStepIds,
  computeThpProgress,
  createDefaultStepRecord,
} from '../types';

function stripHtmlPreview(html?: string, maxLen = 190): string {
  if (!html) return '';
  const clean = html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen)}…` : clean;
}

export function formatThpEcosystemToHtml(assessment: ThpEcosystemAssessment): string {
  const prog = computeThpProgress(assessment);
  const p = assessment.patientInfo;
  const pathway = assessment.diagnosticGate?.pathway || 'indefinido';
  const pathwayLabel =
    pathway === 'pme_pdp'
      ? 'PME + PDP (Manejo de Estressores + Desenvolvimento Pessoal)'
      : pathway === 'pdp'
        ? 'PDP Exclusivo (Plano de Desenvolvimento Pessoal)'
        : 'Caminho ainda não definido no Diagnóstico';

  const pathwayColor =
    pathway === 'pme_pdp' ? '#f59e0b' : pathway === 'pdp' ? '#10b981' : '#64748b';

  const badge = (text: string, color: string) =>
    `<span style="display:inline-block;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;background:${color};color:#fff;margin-right:6px;margin-bottom:4px;">${text}</span>`;

  const stepItemsHtml = prog.orderedIds
    .map((id) => {
      const st = assessment.steps[id];
      if (!st) return '';
      const isOptionalPme = id === 'pme' && pathway === 'pdp';
      const icon = isOptionalPme
        ? '⚪'
        : st.status === 'completed'
          ? '✅'
          : st.status === 'in_progress'
            ? '🟡'
            : '⬜';
      const extra = st.syncedEntryDate
        ? ` <span style="opacity:0.75;">(Sincronizado em ${st.syncedEntryDate})</span>`
        : st.sessionDate
          ? ` <span style="opacity:0.75;">(${st.sessionDate})</span>`
          : '';
      const findings = st.keyFindings
        ? `<div style="margin-left:18px;font-size:11.5px;opacity:0.85;">• ${st.keyFindings}</div>`
        : '';
      return `<li style="margin-bottom:4px;">${icon} <strong>${st.label}</strong>${isOptionalPme ? ' <em>(Opcional — via PDP exclusivo)</em>' : ''}${extra}${findings}</li>`;
    })
    .join('');

  return `
    <div style="font-family:Inter,system-ui,sans-serif;line-height:1.5;">
      <h3 style="margin:0 0 8px 0;font-size:15px;">Ecossistema THP — Trilha Terapêutica Integrada</h3>
      <p style="margin:0 0 10px 0;font-size:12px;opacity:0.85;">
        Paciente: <strong>${p.name || 'Não informado'}</strong> • Atualizado em ${new Date(assessment.updatedAt || Date.now()).toLocaleDateString('pt-BR')}
      </p>
      <div style="margin-bottom:10px;">
        ${badge(`Progresso: ${prog.completedCount}/${prog.totalCount} etapas (${prog.percentage}%)`, '#0ea5e9')}
        ${badge(`Trilha: ${pathwayLabel}`, pathwayColor)}
        ${assessment.diagnosticGate?.targetHps?.length ? badge(`HPs Alvo: ${assessment.diagnosticGate.targetHps.length}`, '#8b5cf6') : ''}
      </div>
      ${assessment.diagnosticGate?.primaryHypothesis ? `<p style="margin:0 0 8px 0;font-size:12px;"><strong>Hipótese Diagnóstica Contextual-Funcional:</strong> ${assessment.diagnosticGate.primaryHypothesis}</p>` : ''}
      <ul style="margin:0;padding-left:16px;list-style:none;font-size:12px;">
        ${stepItemsHtml}
      </ul>
      ${assessment.synthesisNotes ? `<p style="margin:10px 0 0 0;font-size:12px;border-top:1px solid rgba(148,163,184,0.25);padding-top:8px;"><strong>Síntese Integrativa:</strong> ${assessment.synthesisNotes}</p>` : ''}
    </div>
  `;
}

function entryMatchesPsicometrikTool(entry: MedicalRecordEntry, toolIds: string[]): boolean {
  if (entry.tipo !== 'psicometrik') return false;
  const metaToolId = String(entry.metadata?.toolId || entry.metadata?.report?.toolId || '').toLowerCase();
  if (toolIds.includes(metaToolId)) return true;
  const htmlLower = (entry.textoHtml || '').toLowerCase();
  return toolIds.some((tid) => htmlLower.includes(tid.replace('_', ' ')));
}

class ThpEcosystemDbWrapper {
  private getStorageKey(patientId: string) {
    return `cortex_thp_ecosystem_${patientId}`;
  }

  async getAssessment(patientId: string): Promise<ThpEcosystemAssessment | null> {
    if (!patientId) return null;
    let localAssessment: ThpEcosystemAssessment | null = null;
    let dexieAssessment: ThpEcosystemAssessment | null = null;

    try {
      const raw = localStorage.getItem(this.getStorageKey(patientId));
      if (raw) localAssessment = JSON.parse(raw);
    } catch {
      // ignore local parse issues
    }

    try {
      const record = await db.prontuarios.get(patientId);
      if (record && Array.isArray(record.entradas)) {
        const entry = record.entradas.find(
          (e) => e.tipo === 'thp-ecosystem' || e.metadata?.type === 'thp-ecosystem'
        );
        if (entry?.metadata?.ecosystemData) {
          dexieAssessment = entry.metadata.ecosystemData as ThpEcosystemAssessment;
        }
      }
    } catch (e) {
      console.warn('Falha ao ler Ecossistema THP do Dexie:', e);
    }

    if (localAssessment && dexieAssessment) {
      const tLocal = new Date(localAssessment.updatedAt || 0).getTime();
      const tDexie = new Date(dexieAssessment.updatedAt || 0).getTime();
      return tLocal >= tDexie ? localAssessment : dexieAssessment;
    }

    return localAssessment || dexieAssessment || null;
  }

  /**
   * Synchronizes the THP Trail with real entries saved in the patient's Electronic Medical Record
   * (db.prontuarios) and active local scale drafts.
   */
  async syncWithProntuario(
    patientId: string,
    base: ThpEcosystemAssessment
  ): Promise<{ assessment: ThpEcosystemAssessment; syncedToolsCount: number }> {
    if (!patientId) return { assessment: base, syncedToolsCount: 0 };

    const record = await db.prontuarios.get(patientId).catch(() => undefined);
    const patient = await db.pacientes.get(patientId).catch(() => undefined);
    const entries: MedicalRecordEntry[] = Array.isArray(record?.entradas)
      ? [...record!.entradas].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0))
      : [];

    const ridEntries = entries.filter((e) => e.tipo === 'rid');
    const ihsEntries = entries.filter((e) => e.tipo === 'ihs');
    const ysqEntries = entries.filter((e) => e.tipo === 'ysq');
    const ihpEntries = entries.filter((e) => e.tipo === 'ihp_pr');
    const linhaVidaEntries = entries.filter((e) => e.tipo === 'linha_vida');
    const pciEntries = entries.filter((e) => e.tipo === 'pci');
    const diagEntries = entries.filter((e) => e.tipo === 'psidiagnostic');
    const pdpEntries = entries.filter(
      (e) => e.tipo === 'thp' || entryMatchesPsicometrikTool(e, ['acompanhamento_pdp'])
    );
    const pmeEntries = entries.filter((e) =>
      entryMatchesPsicometrikTool(e, ['acompanhamento_pme', 'mapeamento_estressores'])
    );

    // Ensure enough extra RID slots exist if the patient already has 5+ RIDs in their prontuário
    const neededExtraRids = Math.max(base.extraRidCount || 0, Math.max(0, ridEntries.length - 4));
    const orderedIds = buildOrderedStepIds(neededExtraRids);
    const nextSteps = { ...base.steps };
    let syncedToolsCount = 0;

    const hasLocalDraft = (draftPrefix: string): boolean => {
      try {
        const raw = localStorage.getItem(`cortex_scale_draft_${draftPrefix}_${patientId}`);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        return Boolean(parsed?.answers && Object.keys(parsed.answers).length > 0);
      } catch {
        return false;
      }
    };

    for (const stepId of orderedIds) {
      const existing = nextSteps[stepId] || createDefaultStepRecord(stepId);
      let matchedEntries: MedicalRecordEntry[] = [];
      let draftInProgress = false;

      if (stepId.startsWith('rid_')) {
        const idx = (parseInt(stepId.replace('rid_', ''), 10) || 1) - 1;
        if (ridEntries[idx]) {
          matchedEntries = [ridEntries[idx]];
        }
      } else if (stepId === 'ihs') {
        matchedEntries = ihsEntries;
        draftInProgress = hasLocalDraft('ihs');
      } else if (stepId === 'ysq') {
        matchedEntries = ysqEntries;
        draftInProgress = hasLocalDraft('ysq_s3');
      } else if (stepId === 'ihp') {
        matchedEntries = ihpEntries;
        draftInProgress = hasLocalDraft('ihp_pr');
      } else if (stepId === 'linha_vida') {
        matchedEntries = linhaVidaEntries;
      } else if (stepId === 'pci') {
        matchedEntries = pciEntries;
      } else if (stepId === 'diagnostico') {
        matchedEntries = diagEntries;
      } else if (stepId === 'pdp') {
        matchedEntries = pdpEntries;
      } else if (stepId === 'pme') {
        matchedEntries = pmeEntries;
      }

      const latest = matchedEntries.length > 0 ? matchedEntries[matchedEntries.length - 1] : null;
      const hasPatientDiagHtml =
        stepId === 'diagnostico' &&
        Boolean(patient?.psicodiagnosticoHtml && stripHtmlPreview(patient.psicodiagnosticoHtml).length > 10);

      let syncedCount = matchedEntries.length;
      let syncedEntryDate = latest?.data;
      let syncedSummary = latest ? stripHtmlPreview(latest.textoHtml) : existing.syncedSummary;

      if (!latest && hasPatientDiagHtml) {
        syncedCount = 1;
        syncedEntryDate = patient?.updatedAt
          ? new Date(patient.updatedAt).toLocaleDateString('pt-BR')
          : 'Prontuário';
        syncedSummary = stripHtmlPreview(patient?.psicodiagnosticoHtml);
      }

      if (syncedCount > 0) syncedToolsCount++;

      // Determine status respecting manual override if set
      let computedStatus = existing.status;
      if (existing.manualStatusOverride) {
        computedStatus = existing.manualStatusOverride;
      } else if (syncedCount > 0) {
        computedStatus = 'completed';
      } else if (
        stepId === 'diagnostico' &&
        base.diagnosticGate?.pathway &&
        base.diagnosticGate.pathway !== 'indefinido'
      ) {
        computedStatus = 'completed';
      } else if (draftInProgress || existing.keyFindings.trim() || existing.clinicalNotes.trim()) {
        computedStatus = 'in_progress';
      } else {
        computedStatus = 'pending';
      }

      nextSteps[stepId] = {
        ...existing,
        syncedCount,
        syncedEntryDate,
        syncedSummary,
        status: computedStatus,
      };
    }

    const updated: ThpEcosystemAssessment = {
      ...base,
      extraRidCount: neededExtraRids,
      steps: nextSteps,
      lastSyncedAt: new Date().toISOString(),
    };

    return { assessment: updated, syncedToolsCount };
  }

  saveLocalCacheSync(assessment: ThpEcosystemAssessment): void {
    if (!assessment.patientId) return;
    try {
      localStorage.setItem(this.getStorageKey(assessment.patientId), JSON.stringify(assessment));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('cortex-thp-ecosystem-updated', {
            detail: { patientId: assessment.patientId, assessment },
          })
        );
      }
    } catch (e) {
      console.error('Erro ao salvar cache local THP Ecosystem:', e);
    }
  }

  async saveDraftLocally(assessment: ThpEcosystemAssessment, userId?: string): Promise<void> {
    if (!assessment.patientId) return;
    this.saveLocalCacheSync(assessment);
    await this.persistToDexieSilently(assessment, userId);
  }

  private async persistToDexieSilently(
    assessment: ThpEcosystemAssessment,
    _userId?: string
  ): Promise<void> {
    if (!assessment.patientId) return;
    try {
      const patientId = assessment.patientId;
      const record = await db.prontuarios.get(patientId);
      const textHtml = formatThpEcosystemToHtml(assessment);
      const nowTs = Date.now();
      const prog = computeThpProgress(assessment);

      const newEntry: MedicalRecordEntry = {
        timestamp: nowTs,
        data: new Date(assessment.updatedAt || nowTs).toLocaleDateString('pt-BR'),
        textoHtml: textHtml,
        tipo: 'thp-ecosystem',
        metadata: {
          type: 'thp-ecosystem',
          ecosystemData: assessment,
          pathway: assessment.diagnosticGate?.pathway || 'indefinido',
          progressPct: prog.percentage,
        },
      };

      if (record) {
        const entradas = Array.isArray(record.entradas) ? [...record.entradas] : [];
        const existingIdx = entradas.findIndex(
          (e) => e.tipo === 'thp-ecosystem' || e.metadata?.type === 'thp-ecosystem'
        );
        if (existingIdx >= 0) {
          entradas[existingIdx] = newEntry;
        } else {
          entradas.push(newEntry);
        }
        await db.prontuarios.update(patientId, { entradas });
      } else {
        await db.prontuarios.put({
          pacienteId: patientId,
          entradas: [newEntry],
          anamneseData: {},
        });
      }
    } catch (err) {
      console.warn('Falha ao persistir Ecossistema THP no Dexie:', err);
    }
  }

  async saveFinalAssessment(assessment: ThpEcosystemAssessment, userId?: string): Promise<void> {
    if (!assessment.patientId) return;
    const stamped: ThpEcosystemAssessment = {
      ...assessment,
      updatedAt: new Date().toISOString(),
    };
    this.saveLocalCacheSync(stamped);
    await this.persistToDexieSilently(stamped, userId);
    if (userId) {
      syncService.syncAll(userId).catch((err) => {
        console.warn('Sync nuvem em segundo plano falhou:', err);
      });
    }
  }
}

export const thpEcosystemDbWrapper = new ThpEcosystemDbWrapper();
