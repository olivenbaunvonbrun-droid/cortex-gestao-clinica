export interface Gad7Question {
  id: number;
  text: string;
}

export const GAD7_OPTIONS = [
  { value: 0, label: 'Nenhuma vez' },
  { value: 1, label: 'Vários dias' },
  { value: 2, label: 'Mais da metade dos dias' },
  { value: 3, label: 'Quase todos os dias' }
] as const;

/**
 * Redação oficial PT-BR — Escala Generalized Anxiety Disorder – 7 (GAD-7).
 */
export const GAD7_QUESTIONS: Gad7Question[] = [
  { id: 1, text: 'Sentir-se nervoso/a, ansioso/a ou muito tenso/a' },
  { id: 2, text: 'Não ser capaz de impedir ou de controlar as preocupações' },
  { id: 3, text: 'Preocupar-se muito com diversas coisas' },
  { id: 4, text: 'Dificuldade para relaxar' },
  { id: 5, text: 'Ficar tão agitado/a que se torna difícil permanecer sentado/a' },
  { id: 6, text: 'Ficar facilmente aborrecido/a ou irritado/a' },
  { id: 7, text: 'Sentir medo como se algo horrível fosse acontecer' }
];
