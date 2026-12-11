/**
 * Inventário de Depressão de Beck – II (BDI-II) — 21 grupos de afirmações (PT-BR).
 */

export interface Bdi2Option {
  code: string; // '0', '1', '2', '3', '1a', '1b', '2a', '2b', '3a', '3b'
  score: number; // 0..3
  text: string;
}

export interface Bdi2Question {
  id: number;
  title: string;
  isSuicideItem?: boolean;
  options: Bdi2Option[];
}

export const BDI2_QUESTIONS: Bdi2Question[] = [
  {
    id: 1,
    title: 'Tristeza',
    options: [
      { code: '0', score: 0, text: 'Não me sinto triste' },
      { code: '1', score: 1, text: 'Eu me sinto triste grande parte do tempo' },
      { code: '2', score: 2, text: 'Estou triste o tempo todo' },
      { code: '3', score: 3, text: 'Estou tão triste ou infeliz que não consigo suportar' }
    ]
  },
  {
    id: 2,
    title: 'Pessimismo',
    options: [
      { code: '0', score: 0, text: 'Não estou desanimado a respeito do meu futuro' },
      { code: '1', score: 1, text: 'Eu me sinto mais desanimado a respeito do meu futuro do que de costume' },
      { code: '2', score: 2, text: 'Não espero que as coisas deem certo para mim' },
      { code: '3', score: 3, text: 'Sinto que não há esperança quanto ao meu futuro. Acho que só vai piorar' }
    ]
  },
  {
    id: 3,
    title: 'Fracasso passado',
    options: [
      { code: '0', score: 0, text: 'Não me sinto fracassado(a)' },
      { code: '1', score: 1, text: 'Tenho fracassado mais do que deveria' },
      { code: '2', score: 2, text: 'Quando penso no passado, vejo muitos fracassos' },
      { code: '3', score: 3, text: 'Sinto que como pessoa sou um fracasso total' }
    ]
  },
  {
    id: 4,
    title: 'Perda de prazer',
    options: [
      { code: '0', score: 0, text: 'Continuo sentindo o mesmo prazer que sentia com as coisas de que eu gosto' },
      { code: '1', score: 1, text: 'Não sinto tanto prazer com as coisas, como costumava sentir' },
      { code: '2', score: 2, text: 'Tenho muito pouco prazer nas coisas que costumava gostar' },
      { code: '3', score: 3, text: 'Não tenho mais nenhum prazer nas coisas que costumava gostar' }
    ]
  },
  {
    id: 5,
    title: 'Sentimento de culpa',
    options: [
      { code: '0', score: 0, text: 'Não me sinto particularmente culpado(a)' },
      { code: '1', score: 1, text: 'Eu me sinto culpado(a) a respeito de várias coisas que fiz e/ou que deveria ter feito' },
      { code: '2', score: 2, text: 'Eu me sinto culpado(a) a maior parte do tempo' },
      { code: '3', score: 3, text: 'Eu me sinto culpado(a) o tempo todo' }
    ]
  },
  {
    id: 6,
    title: 'Sentimentos de punição',
    options: [
      { code: '0', score: 0, text: 'Não sinto que estou sendo punido(a)' },
      { code: '1', score: 1, text: 'Sinto que posso ser punido(a)' },
      { code: '2', score: 2, text: 'Eu acho que serei punido(a)' },
      { code: '3', score: 3, text: 'Sinto que estou sendo punido(a)' }
    ]
  },
  {
    id: 7,
    title: 'Auto-estima',
    options: [
      { code: '0', score: 0, text: 'Eu me sinto como sempre me senti em relação a mim mesmo(a)' },
      { code: '1', score: 1, text: 'Perdi a confiança em mim mesmo(a)' },
      { code: '2', score: 2, text: 'Estou desapontado comigo mesmo(a)' },
      { code: '3', score: 3, text: 'Não gosto de mim' }
    ]
  },
  {
    id: 8,
    title: 'Autocrítica',
    options: [
      { code: '0', score: 0, text: 'Não me critico nem me culpo mais do que o habitual' },
      { code: '1', score: 1, text: 'Estou sendo mais crítico(a) comigo mesmo(a) do que costumava ser' },
      { code: '2', score: 2, text: 'Eu me critico por todos os meus erros' },
      { code: '3', score: 3, text: 'Eu me culpo por tudo de ruim que acontece' }
    ]
  },
  {
    id: 9,
    title: 'Pensamentos ou desejos suicidas',
    isSuicideItem: true,
    options: [
      { code: '0', score: 0, text: 'Não tenho nenhum pensamento de me matar' },
      { code: '1', score: 1, text: 'Tenho pensamentos de me matar, mas não levaria isso adiante' },
      { code: '2', score: 2, text: 'Gostaria de me matar' },
      { code: '3', score: 3, text: 'Eu me mataria se tivesse oportunidade' }
    ]
  },
  {
    id: 10,
    title: 'Choro',
    options: [
      { code: '0', score: 0, text: 'Não choro mais do que chorava antes' },
      { code: '1', score: 1, text: 'Choro mais agora do que costumava chorar' },
      { code: '2', score: 2, text: 'Choro por qualquer coisinha' },
      { code: '3', score: 3, text: 'Sinto vontade de chorar, mas não consigo' }
    ]
  },
  {
    id: 11,
    title: 'Agitação',
    options: [
      { code: '0', score: 0, text: 'Não me sinto mais inquieto(a) ou agitado(a) do que me sentia antes' },
      { code: '1', score: 1, text: 'Eu me sinto mais inquieto(a) ou agitado(a) do que me sentia antes' },
      { code: '2', score: 2, text: 'Eu me sinto tão inquieto(a) ou agitado(a) que é difícil ficar parado' },
      { code: '3', score: 3, text: 'Estou tão inquieto(a) ou agitado(a) que tenho que estar sempre me mexendo ou fazendo alguma coisa' }
    ]
  },
  {
    id: 12,
    title: 'Perda de interesse',
    options: [
      { code: '0', score: 0, text: 'Não perdi o interesse pelas outras pessoas ou por minhas atividades' },
      { code: '1', score: 1, text: 'Estou menos interessado pelas outras pessoas ou coisas do que costumava estar' },
      { code: '2', score: 2, text: 'Perdi quase todo o interesse pelas outras pessoas ou coisas' },
      { code: '3', score: 3, text: 'É difícil me interessar por alguma coisa' }
    ]
  },
  {
    id: 13,
    title: 'Indecisão',
    options: [
      { code: '0', score: 0, text: 'Tomo minhas decisões tão bem quanto antes' },
      { code: '1', score: 1, text: 'Acho mais difícil tomar decisões agora do que antes' },
      { code: '2', score: 2, text: 'Tenho muito mais dificuldades em tomar decisões agora do que antes' },
      { code: '3', score: 3, text: 'Tenho dificuldade para tomar qualquer decisão' }
    ]
  },
  {
    id: 14,
    title: 'Desvalorização',
    options: [
      { code: '0', score: 0, text: 'Não me sinto sem valor' },
      { code: '1', score: 1, text: 'Não me considero hoje tão útil ou não me valorizo como antes' },
      { code: '2', score: 2, text: 'Eu me sinto com menos valor quando me comparo com outras pessoas' },
      { code: '3', score: 3, text: 'Eu me sinto completamente sem valor' }
    ]
  },
  {
    id: 15,
    title: 'Falta de energia',
    options: [
      { code: '0', score: 0, text: 'Tenho tanta energia hoje como sempre tive' },
      { code: '1', score: 1, text: 'Tenho menos energia do que costumava ter' },
      { code: '2', score: 2, text: 'Não tenho energia suficiente para fazer muita coisa' },
      { code: '3', score: 3, text: 'Não tenho energia suficiente para nada' }
    ]
  },
  {
    id: 16,
    title: 'Alterações no padrão de sono',
    options: [
      { code: '0', score: 0, text: 'Não percebi nenhuma mudança no meu sono' },
      { code: '1a', score: 1, text: 'Durmo um pouco mais do que o habitual' },
      { code: '1b', score: 1, text: 'Durmo um pouco menos do que o habitual' },
      { code: '2a', score: 2, text: 'Durmo muito mais do que o habitual' },
      { code: '2b', score: 2, text: 'Durmo muito menos do que o habitual' },
      { code: '3a', score: 3, text: 'Durmo a maior parte do dia' },
      { code: '3b', score: 3, text: 'Acordo 1 ou 2 horas mais cedo e não consigo voltar a dormir' }
    ]
  },
  {
    id: 17,
    title: 'Irritabilidade',
    options: [
      { code: '0', score: 0, text: 'Não estou mais irritado(a) do que o habitual' },
      { code: '1', score: 1, text: 'Estou mais irritado(a) do que o habitual' },
      { code: '2', score: 2, text: 'Estou muito mais irritado(a) do que o habitual' },
      { code: '3', score: 3, text: 'Fico irritado(a) o tempo todo' }
    ]
  },
  {
    id: 18,
    title: 'Alterações de apetite',
    options: [
      { code: '0', score: 0, text: 'Não percebi nenhuma mudança no meu apetite' },
      { code: '1a', score: 1, text: 'Meu apetite está um pouco menor do que o habitual' },
      { code: '1b', score: 1, text: 'Meu apetite está um pouco maior do que o habitual' },
      { code: '2a', score: 2, text: 'Meu apetite está muito menor do que antes' },
      { code: '2b', score: 2, text: 'Meu apetite está muito maior do que antes' },
      { code: '3a', score: 3, text: 'Não tenho nenhum apetite' },
      { code: '3b', score: 3, text: 'Quero comer o tempo todo' }
    ]
  },
  {
    id: 19,
    title: 'Dificuldade de concentração',
    options: [
      { code: '0', score: 0, text: 'Posso me concentrar tão bem quanto antes' },
      { code: '1', score: 1, text: 'Não posso me concentrar tão bem quanto habitualmente' },
      { code: '2', score: 2, text: 'É muito difícil para mim manter a concentração em alguma coisa por muito tempo' },
      { code: '3', score: 3, text: 'Eu acho que não consigo me concentrar em nada' }
    ]
  },
  {
    id: 20,
    title: 'Cansaço ou fadiga',
    options: [
      { code: '0', score: 0, text: 'Não estou mais cansado(a) ou fatigado(a) do que o habitual' },
      { code: '1', score: 1, text: 'Fico cansado(a) ou fatigado(a) mais facilmente do que o habitual' },
      { code: '2', score: 2, text: 'Eu me sinto muito cansado(a) ou fatigado(a) para fazer muitas das coisas que costumava fazer' },
      { code: '3', score: 3, text: 'Eu me sinto muito cansado(a) ou fatigado(a) para fazer a maioria das coisas que costumava fazer' }
    ]
  },
  {
    id: 21,
    title: 'Perda de interesse por sexo',
    options: [
      { code: '0', score: 0, text: 'Não notei qualquer mudança recente no meu interesse por sexo' },
      { code: '1', score: 1, text: 'Estou menos interessado(a) em sexo do que costumava estar' },
      { code: '2', score: 2, text: 'Estou muito menos interessado(a) em sexo agora' },
      { code: '3', score: 3, text: 'Perdi completamente o interesse por sexo' }
    ]
  }
];
