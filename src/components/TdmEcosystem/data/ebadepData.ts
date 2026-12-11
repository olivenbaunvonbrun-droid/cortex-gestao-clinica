/**
 * EBADEP-A — Escala Baptista de Depressão (Versão Adulto) — 45 itens bipolares (0 a 3).
 * Cada item apresenta duas frases opostas com 4 posições intermediárias:
 * 0 = mais próximo da frase à esquerda (eutímico) ... 3 = mais próximo da frase à direita (sintomático).
 */

export interface EbadepQuestion {
  id: number;
  leftText: string;
  rightText: string;
  isSuicideItem?: boolean;
}

export const EBADEP_QUESTIONS: EbadepQuestion[] = [
  { id: 1, leftText: 'Não tenho vontade de chorar', rightText: 'Tenho sentido vontade de chorar' },
  { id: 2, leftText: 'Tenho me sentido muito bem', rightText: 'Tenho estado mais angustiado' },
  { id: 3, leftText: 'Consigo realizar tarefas', rightText: 'Sinto-me mais impotente para realizar tarefas' },
  { id: 4, leftText: 'Resolvo meus problemas', rightText: 'Sinto-me menos capaz para enfrentar meus problemas' },
  { id: 5, leftText: 'Faço coisas que gosto', rightText: 'Não tenho mais vontade de fazer coisas que gostava' },
  { id: 6, leftText: 'Não tenho chorado', rightText: 'Tenho chorado' },
  { id: 7, leftText: 'Não sinto solidão', rightText: 'Sinto-me cada vez mais sozinho' },
  { id: 8, leftText: 'Sei me comportar nas situações', rightText: 'Não sei como agir' },
  { id: 9, leftText: 'Consigo me virar sozinho', rightText: 'Não consigo mais me virar sozinho' },
  { id: 10, leftText: 'O futuro será melhor', rightText: 'Não acredito que as coisas melhorem' },
  { id: 11, leftText: 'Minhas atitudes me parecem normais', rightText: 'Acho minhas atitudes menos adequadas do que antes' },
  { id: 12, leftText: 'Faço planos para o futuro', rightText: 'Não consigo planejar meu futuro' },
  { id: 13, leftText: 'Acredito em mim', rightText: 'Estou acreditando menos em mim' },
  { id: 14, leftText: 'Não tenho problemas para decidir', rightText: 'Está mais difícil decidir' },
  { id: 15, leftText: 'Escolho com facilidade', rightText: 'Não consigo mais escolher sozinho' },
  { id: 16, leftText: 'Consigo fazer minhas tarefas sem ajuda', rightText: 'Estou precisando de ajuda para realizar meus trabalhos' },
  { id: 17, leftText: 'Sinto prazer em realizar minhas atividades', rightText: 'As coisas não me agradam como antigamente' },
  { id: 18, leftText: 'Sinto-me feliz com a minha vida', rightText: 'Antes eu era mais feliz' },
  { id: 19, leftText: 'Acredito que as coisas estão indo bem na minha vida', rightText: 'Acredito que atualmente nada vai bem' },
  { id: 20, leftText: 'Faço coisas que ajudam os outros', rightText: 'As coisas que faço não ajudam a mais ninguém' },
  { id: 21, leftText: 'Estar com pessoas é bom', rightText: 'Comecei a inventar desculpas para não me encontrar com as pessoas' },
  { id: 22, leftText: 'Compareço a festas e reuniões quando sou convidado', rightText: 'Tenho evitado festas e reuniões, mesmo convidado' },
  { id: 23, leftText: 'Consigo me concentrar nas minhas atividades', rightText: 'Não consigo mais me concentrar' },
  { id: 24, leftText: 'Tenho realizado minhas tarefas normalmente', rightText: 'Estou mais lento para realizar minhas tarefas' },
  { id: 25, leftText: 'Tenho realizado minhas tarefas normalmente', rightText: 'Estou me sentindo mais agitado do que antes' },
  { id: 26, leftText: 'Sempre achei minha vida boa', rightText: 'Hoje acho que meu passado não foi bom' },
  { id: 27, leftText: 'Sinto-me disposto', rightText: 'Logo pela manhã me sinto esgotado' },
  { id: 28, leftText: 'Minha vida é boa', rightText: 'Minha vida está cada vez pior' },
  { id: 29, leftText: 'Morrer não é a solução para problemas', rightText: 'Tenho pensado que seria melhor estar morto', isSuicideItem: true },
  { id: 30, leftText: 'Acredito em mim', rightText: 'Não acredito mais em mim' },
  { id: 31, leftText: 'Durmo bem', rightText: 'Não consigo mais dormir a noite inteira' },
  { id: 32, leftText: 'Faço normalmente o que é necessário', rightText: 'Não consigo mais fazer o necessário' },
  { id: 33, leftText: 'Gosto muito da minha vida', rightText: 'Não dou mais valor à minha vida' },
  { id: 34, leftText: 'Gosto de mim', rightText: 'Não gosto mais de mim' },
  { id: 35, leftText: 'Termino minhas tarefas', rightText: 'Não termino mais minhas tarefas' },
  { id: 36, leftText: 'Estou tranquilo', rightText: 'Perco a paciência por muito pouco' },
  { id: 37, leftText: 'Não venho me sentindo nervoso', rightText: 'Qualquer coisa me deixa nervoso' },
  { id: 38, leftText: 'Sinto-me com disposição', rightText: 'Ando mais cansado' },
  { id: 39, leftText: 'Sinto-me disposto', rightText: 'Não tenho mais vontade de fazer as coisas' },
  { id: 40, leftText: 'Durmo normalmente', rightText: 'Tenho dormido muito' },
  { id: 41, leftText: 'Minha fome continua como sempre', rightText: 'Tenho comido menos' },
  { id: 42, leftText: 'Tenho desejo sexual como antes', rightText: 'Meu desejo sexual vem diminuindo muito' },
  { id: 43, leftText: 'Meu peso continua o mesmo', rightText: 'Tenho emagrecido sem fazer regime' },
  { id: 44, leftText: 'Tomo remédio apenas quando preciso', rightText: 'Gosto de tomar remédio por precaução' },
  { id: 45, leftText: 'Não costumo sentir culpa', rightText: 'Venho me sentindo culpado pelos problemas' }
];
