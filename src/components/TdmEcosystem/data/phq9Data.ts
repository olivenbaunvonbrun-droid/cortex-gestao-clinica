export interface Phq9Question {
  id: number;
  text: string;
  isPhq2Item?: boolean;
  isSuicideItem?: boolean;
  dsmCriterionRef: string;
}

export const PHQ9_OPTIONS = [
  { value: 0, label: 'Nenhuma vez' },
  { value: 1, label: 'Vários dias' },
  { value: 2, label: 'Mais da metade dos dias' },
  { value: 3, label: 'Quase todos os dias' }
] as const;

export const PHQ9_FUNCTIONAL_OPTIONS = [
  { value: 'nenhuma', label: 'Nenhuma dificuldade' },
  { value: 'alguma', label: 'Alguma dificuldade' },
  { value: 'muita', label: 'Muita dificuldade' },
  { value: 'extrema', label: 'Extrema dificuldade' }
] as const;

/**
 * Redação oficial PT-BR (Pfizer Inc., 2005 — Portuguese for Brazil version of the PHQ-9, EPI0905.PHQ9P).
 */
export const PHQ9_QUESTIONS: Phq9Question[] = [
  {
    id: 1,
    text: 'Pouco interesse ou pouco prazer em fazer as coisas',
    isPhq2Item: true,
    dsmCriterionRef: 'Critério A2 (Anedonia)'
  },
  {
    id: 2,
    text: 'Se sentir “para baixo”, deprimido/a ou sem perspectiva',
    isPhq2Item: true,
    dsmCriterionRef: 'Critério A1 (Humor deprimido)'
  },
  {
    id: 3,
    text: 'Dificuldade para pegar no sono ou permanecer dormindo, ou dormir mais do que de costume',
    dsmCriterionRef: 'Critério A4 (Sono)'
  },
  {
    id: 4,
    text: 'Se sentir cansado/a ou com pouca energia',
    dsmCriterionRef: 'Critério A6 (Fadiga / energia)'
  },
  {
    id: 5,
    text: 'Falta de apetite ou comendo demais',
    dsmCriterionRef: 'Critério A3 (Apetite / peso)'
  },
  {
    id: 6,
    text: 'Se sentir mal consigo mesmo/a — ou achar que você é um fracasso ou que decepcionou sua família ou você mesmo/a',
    dsmCriterionRef: 'Critério A7 (Inutilidade / culpa)'
  },
  {
    id: 7,
    text: 'Dificuldade para se concentrar nas coisas, como ler o jornal ou ver televisão',
    dsmCriterionRef: 'Critério A8 (Concentração)'
  },
  {
    id: 8,
    text: 'Lentidão para se movimentar ou falar, a ponto das outras pessoas perceberem? Ou o oposto – estar tão agitado/a ou irrequieto/a que você fica andando de um lado para o outro muito mais do que de costume',
    dsmCriterionRef: 'Critério A5 (Psicomotricidade)'
  },
  {
    id: 9,
    text: 'Pensar em se ferir de alguma maneira ou que seria melhor estar morto/a',
    isSuicideItem: true,
    dsmCriterionRef: 'Critério A9 (Ideação de morte / suicida)'
  }
];
