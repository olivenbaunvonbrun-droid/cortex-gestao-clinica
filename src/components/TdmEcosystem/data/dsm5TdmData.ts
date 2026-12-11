import { Dsm5CriterionRecord } from '../types';

export interface Dsm5CriterionDef {
  id: string;
  code: string;
  title: string;
  isCore: boolean;
  frequencyRule: string;
  guidingPrompt: string;
}

/**
 * Roteiro Clínico Estruturado baseado nos critérios do DSM-5-TR para Episódio Depressivo Maior
 * e organizado na lógica modular da entrevista clínica estruturada (referência SCID-5-CV Módulo A).
 * NOTA: Identificado explicitamente como roteiro clínico (não substitui o manual licenciado da SCID-5-CV).
 */
export const DSM5_TDM_CRITERIA_A: Dsm5CriterionDef[] = [
  {
    id: 'A1',
    code: 'A1',
    title: 'Humor deprimido na maior parte do dia, quase todos os dias',
    isCore: true,
    frequencyRule: 'Maior parte do dia, quase todos os dias, por ≥ 2 semanas',
    guidingPrompt: 'Relato subjetivo (tristeza, vazio, desesperança) ou observação clínica/terceiros (parece choroso/abatido).'
  },
  {
    id: 'A2',
    code: 'A2',
    title: 'Acentuada diminuição do interesse ou prazer (anedonia)',
    isCore: true,
    frequencyRule: 'Em todas ou quase todas as atividades, na maior parte do dia, quase todos os dias',
    guidingPrompt: 'Investigar perda real de interesse/prazer em atividades antes valorizadas, não apenas falta de tempo.'
  },
  {
    id: 'A3',
    code: 'A3',
    title: 'Alteração significativa de peso ou apetite',
    isCore: false,
    frequencyRule: 'Perda/ganho > 5% do peso em 1 mês sem dieta, ou redução/aumento do apetite quase todos os dias',
    guidingPrompt: 'Diferenciar de dieta intencional, medicações ou condição médica geral.'
  },
  {
    id: 'A4',
    code: 'A4',
    title: 'Insônia ou hipersonia',
    isCore: false,
    frequencyRule: 'Quase todos os dias durante o período de 2 semanas',
    guidingPrompt: 'Especificar insônia inicial, de manutenção, despertar precoce ou hipersonia diurna.'
  },
  {
    id: 'A5',
    code: 'A5',
    title: 'Agitação ou retardo psicomotor observável',
    isCore: false,
    frequencyRule: 'Quase todos os dias — deve ser observável por outros, não apenas sensação subjetiva',
    guidingPrompt: 'Documentar observação clínica no exame do estado mental ou relato de terceiros.'
  },
  {
    id: 'A6',
    code: 'A6',
    title: 'Fadiga ou perda de energia',
    isCore: false,
    frequencyRule: 'Quase todos os dias',
    guidingPrompt: 'Diferenciar de privação crônica de sono, anemia, hipotireoidismo ou sobrecarga laboral.'
  },
  {
    id: 'A7',
    code: 'A7',
    title: 'Sentimentos de inutilidade ou culpa excessiva ou inapropriada',
    isCore: false,
    frequencyRule: 'Quase todos os dias (não meramente autorrecriminação por estar doente)',
    guidingPrompt: 'Investigar ruminações autodepreciativas, desvalorização global ou culpa desproporcional/delirante.'
  },
  {
    id: 'A8',
    code: 'A8',
    title: 'Capacidade diminuída para pensar, concentrar-se ou indecisão',
    isCore: false,
    frequencyRule: 'Quase todos os dias (por relato subjetivo ou observação)',
    guidingPrompt: 'Verificar se representa mudança em relação ao baseline (diferenciando de TDAH crônico desde a infância).'
  },
  {
    id: 'A9',
    code: 'A9',
    title: 'Pensamentos recorrentes de morte, ideação ou comportamento suicida',
    isCore: false,
    frequencyRule: 'Não somente medo de morrer; recorrentes, com ou sem plano/tentativa',
    guidingPrompt: 'Qualquer indício aciona obrigatoriamente o módulo de Segurança Clínica (C-SSRS + avaliação humana).'
  }
];

export const createInitialCriteriaA = (): Record<string, Dsm5CriterionRecord> => {
  const map: Record<string, Dsm5CriterionRecord> = {};
  DSM5_TDM_CRITERIA_A.forEach(c => {
    map[c.id] = {
      id: c.id,
      code: c.code,
      title: c.title,
      status: 'nao_investigado',
      evidencia: '',
      temporalidade: '',
      mudancaBaseline: '',
      explicacoesConcorrentes: ''
    };
  });
  return map;
};
