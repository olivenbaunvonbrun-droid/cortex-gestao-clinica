/**
 * C-SSRS — Escala de Avaliação do Risco de Suicídio de Columbia
 * Base de partida / Versão de triagem (Versão 14/01/2009 — Brazil/Portuguese Mapi 07 Apr 14)
 */

export interface CssrsIdeationQuestion {
  key: 'q1WishToBeDead' | 'q2NonSpecificActive' | 'q3ActiveWithMethodNoIntent' | 'q4ActiveWithIntentNoPlan' | 'q5ActiveWithPlanAndIntent';
  number: 1 | 2 | 3 | 4 | 5;
  title: string;
  definition: string;
  prompt: string;
}

export const CSSRS_IDEATION_QUESTIONS: CssrsIdeationQuestion[] = [
  {
    key: 'q1WishToBeDead',
    number: 1,
    title: '1. Desejo de estar morto/a',
    definition: 'O/A paciente confirma ter pensamentos sobre o desejo de estar morto/a ou de não mais viver ou desejar dormir e nunca mais acordar.',
    prompt: 'Você desejou estar morto/a ou desejou poder dormir e nunca mais acordar?'
  },
  {
    key: 'q2NonSpecificActive',
    number: 2,
    title: '2. Pensamentos suicidas ativos não-específicos',
    definition: 'Pensamentos suicidas não-específicos de querer pôr fim à vida / cometer suicídio (p. ex., “Eu pensei em me matar”) sem ideia sobre como se matar / métodos associados, intenções ou planos durante o período de avaliação.',
    prompt: 'Você já pensou realmente em se matar?'
  },
  {
    key: 'q3ActiveWithMethodNoIntent',
    number: 3,
    title: '3. Ideação suicida ativa com algum método (sem plano) sem intenção de agir',
    definition: 'O/A paciente confirma pensamentos de suicídio e já pensou em pelo menos um método durante o período de avaliação. Isto difere de um plano específico com elaboração de detalhes de hora, lugar ou método.',
    prompt: 'Você tem pensado em como poderia fazer isso?'
  },
  {
    key: 'q4ActiveWithIntentNoPlan',
    number: 4,
    title: '4. Ideação suicida ativa com alguma intenção de agir, sem plano específico',
    definition: 'Pensamentos suicidas ativos de se matar e o/a paciente relata ter alguma intenção de pôr esses pensamentos em prática, ao invés de “Eu tenho os pensamentos, mas eu, com certeza, não os levarei adiante”.',
    prompt: 'Você teve esses pensamentos e teve alguma intenção de colocá-los em prática?'
  },
  {
    key: 'q5ActiveWithPlanAndIntent',
    number: 5,
    title: '5. Ideação suicida ativa com plano específico e intenção',
    definition: 'Pensamentos sobre se matar com detalhes do plano, totalmente ou parcialmente elaborados e o/a paciente tem alguma intenção de executá-lo.',
    prompt: 'Você já começou a elaborar ou já elaborou os detalhes de como se matar? Você pretende executar esse plano?'
  }
];

export const CSSRS_INTENSITY_OPTIONS = {
  frequency: [
    { value: 1, label: '(1) Menos de uma vez por semana' },
    { value: 2, label: '(2) Uma vez por semana' },
    { value: 3, label: '(3) 2-5 vezes por semana' },
    { value: 4, label: '(4) Todos os dias ou quase todos os dias' },
    { value: 5, label: '(5) Muitas vezes por dia' }
  ],
  duration: [
    { value: 1, label: '(1) Passageiros - alguns segundos ou minutos' },
    { value: 2, label: '(2) Menos de 1 hora / algum tempo' },
    { value: 3, label: '(3) 1-4 horas / muito tempo' },
    { value: 4, label: '(4) 4-8 horas / a maior parte do dia' },
    { value: 5, label: '(5) Mais de 8 horas / persistentes ou contínuos' }
  ],
  controllability: [
    { value: 1, label: '(1) É capaz de controlar os pensamentos facilmente' },
    { value: 2, label: '(2) Pode controlar os pensamentos com pouca dificuldade' },
    { value: 3, label: '(3) Pode controlar os pensamentos com alguma dificuldade' },
    { value: 4, label: '(4) Pode controlar os pensamentos com muita dificuldade' },
    { value: 5, label: '(5) É incapaz de controlar os pensamentos' },
    { value: 0, label: '(0) Não tenta controlar os pensamentos' }
  ],
  deterrents: [
    { value: 1, label: '(1) Essas razões, com certeza, o/a impediram de cometer suicídio' },
    { value: 2, label: '(2) Essas razões, provavelmente, o/a impediram' },
    { value: 3, label: '(3) Não tem certeza de que essas razões o/a impediram' },
    { value: 4, label: '(4) Essas razões, provavelmente, não o/a impediram' },
    { value: 5, label: '(5) Essas razões, com certeza, não o/a impediram' },
    { value: 0, label: '(0) Não se aplica ao seu caso' }
  ],
  reasonsForIdeation: [
    { value: 1, label: '(1) Com certeza para chamar a atenção, se vingar ou provocar a reação de outras pessoas' },
    { value: 2, label: '(2) Sobretudo para chamar a atenção, se vingar ou provocar a reação de outras pessoas' },
    { value: 3, label: '(3) Tanto para chamar a atenção/provocar reação como para acabar com o sofrimento' },
    { value: 4, label: '(4) Sobretudo para acabar com o sofrimento' },
    { value: 5, label: '(5) Com certeza para acabar com o sofrimento' },
    { value: 0, label: '(0) Não se aplica ao seu caso' }
  ]
} as const;

export const CSSRS_ACTUAL_LETHALITY_OPTIONS = [
  { value: 0, label: '0. Ausência de danos físicos ou danos físicos muito leves (escoriações superficiais).' },
  { value: 1, label: '1. Danos físicos leves (letargia da fala, queimaduras de 1º grau, sangramentos leves, entorses).' },
  { value: 2, label: '2. Danos físicos moderados; necessidade de cuidados médicos (queimaduras 2º grau, sangramento vasos importantes).' },
  { value: 3, label: '3. Danos físicos relativamente graves; necessidade de hospitalização e provavelmente cuidados intensivos.' },
  { value: 4, label: '4. Danos físicos graves; hospitalização com cuidados intensivos (sinais vitais instáveis, dano maior a regiões vitais).' },
  { value: 5, label: '5. Morte' }
] as const;

export const CSSRS_POTENTIAL_LETHALITY_OPTIONS = [
  { value: 0, label: '0 = Comportamento sem probabilidade de acarretar lesão' },
  { value: 1, label: '1 = Comportamento com probabilidade de acarretar lesão, mas não de causar morte' },
  { value: 2, label: '2 = Comportamento com probabilidade de acarretar morte apesar da existência de assistência médica' }
] as const;
