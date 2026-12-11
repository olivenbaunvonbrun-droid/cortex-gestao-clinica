/**
 * WHODAS 2.0 — Versão com 36 itens, administrada por entrevistador (PT-BR — Castro et al., UFTM / OMS).
 */

export interface WhodasItem {
  id: string;
  domainId: string;
  text: string;
  workOnly?: boolean;
}

export interface WhodasDomainDef {
  id: string;
  title: string;
  subtitle: string;
}

export const WHODAS_OPTIONS = [
  { value: 1, label: 'Nenhuma' },
  { value: 2, label: 'Leve' },
  { value: 3, label: 'Moderada' },
  { value: 4, label: 'Grave' },
  { value: 5, label: 'Extrema / Não consegue' }
] as const;

export const WHODAS_DOMAINS: WhodasDomainDef[] = [
  { id: 'D1', title: 'Domínio 1 — Cognição', subtitle: 'Compreensão e comunicação (últimos 30 dias)' },
  { id: 'D2', title: 'Domínio 2 — Mobilidade', subtitle: 'Locomoção e/ou movimentação (últimos 30 dias)' },
  { id: 'D3', title: 'Domínio 3 — Autocuidado', subtitle: 'Cuidar de si mesmo(a) (últimos 30 dias)' },
  { id: 'D4', title: 'Domínio 4 — Relações interpessoais', subtitle: 'Dificuldades decorrentes de problemas de saúde (últimos 30 dias)' },
  { id: 'D5', title: 'Domínio 5 — Atividades de vida', subtitle: 'Atividades domésticas e trabalho/escola (últimos 30 dias)' },
  { id: 'D6', title: 'Domínio 6 — Participação', subtitle: 'Participação social e impacto sobre você e sua família (últimos 30 dias)' }
];

export const WHODAS_ITEMS: WhodasItem[] = [
  // D1 Cognição
  { id: 'D1.1', domainId: 'D1', text: 'Concentrar-se para fazer alguma coisa durante dez minutos?' },
  { id: 'D1.2', domainId: 'D1', text: 'Lembrar-se de fazer coisas importantes?' },
  { id: 'D1.3', domainId: 'D1', text: 'Analisar e encontrar soluções para problemas do dia-a-dia?' },
  { id: 'D1.4', domainId: 'D1', text: 'Aprender uma nova tarefa, por exemplo, como chegar a um lugar desconhecido?' },
  { id: 'D1.5', domainId: 'D1', text: 'Compreender de forma geral o que as pessoas dizem?' },
  { id: 'D1.6', domainId: 'D1', text: 'Começar e manter uma conversa?' },

  // D2 Mobilidade
  { id: 'D2.1', domainId: 'D2', text: 'Ficar em pé por longos períodos como 30 minutos?' },
  { id: 'D2.2', domainId: 'D2', text: 'Levantar-se a partir da posição sentada?' },
  { id: 'D2.3', domainId: 'D2', text: 'Movimentar-se dentro de sua casa?' },
  { id: 'D2.4', domainId: 'D2', text: 'Sair da sua casa?' },
  { id: 'D2.5', domainId: 'D2', text: 'Andar por longas distâncias como por 1 quilômetro?' },

  // D3 Autocuidado
  { id: 'D3.1', domainId: 'D3', text: 'Lavar seu corpo inteiro?' },
  { id: 'D3.2', domainId: 'D3', text: 'Vestir-se?' },
  { id: 'D3.3', domainId: 'D3', text: 'Comer?' },
  { id: 'D3.4', domainId: 'D3', text: 'Ficar sozinho sem a ajuda de outras pessoas por alguns dias?' },

  // D4 Relações interpessoais
  { id: 'D4.1', domainId: 'D4', text: 'Lidar com pessoas que você não conhece?' },
  { id: 'D4.2', domainId: 'D4', text: 'Manter uma amizade?' },
  { id: 'D4.3', domainId: 'D4', text: 'Relacionar-se com pessoas que são próximas a você?' },
  { id: 'D4.4', domainId: 'D4', text: 'Fazer novas amizades?' },
  { id: 'D4.5', domainId: 'D4', text: 'Ter atividades sexuais?' },

  // D5(1) Atividades domésticas
  { id: 'D5.1', domainId: 'D5', text: 'Cuidar das suas responsabilidades domésticas?' },
  { id: 'D5.2', domainId: 'D5', text: 'Fazer bem as suas tarefas domésticas mais importantes?' },
  { id: 'D5.3', domainId: 'D5', text: 'Fazer todas as tarefas domésticas que você precisava?' },
  { id: 'D5.4', domainId: 'D5', text: 'Fazer as tarefas domésticas na velocidade necessária?' },

  // D5(2) Atividades escolares ou do trabalho (opcional se trabalha/estuda)
  { id: 'D5.5', domainId: 'D5', text: 'Suas atividades diárias do trabalho/escola?', workOnly: true },
  { id: 'D5.6', domainId: 'D5', text: 'Realizar bem as atividades mais importantes do trabalho/escola?', workOnly: true },
  { id: 'D5.7', domainId: 'D5', text: 'Fazer todo o trabalho que precisava?', workOnly: true },
  { id: 'D5.8', domainId: 'D5', text: 'Fazer todo o trabalho na velocidade necessária?', workOnly: true },

  // D6 Participação
  { id: 'D6.1', domainId: 'D6', text: 'Quanta dificuldade você teve ao participar em atividades comunitárias (festividades, atividades religiosas ou outra atividade) do mesmo modo que qualquer outra pessoa?' },
  { id: 'D6.2', domainId: 'D6', text: 'Quanta dificuldade você teve por causa de barreiras ou obstáculos no mundo à sua volta?' },
  { id: 'D6.3', domainId: 'D6', text: 'Quanta dificuldade você teve para viver com dignidade por causa das atitudes e ações de outros?' },
  { id: 'D6.4', domainId: 'D6', text: 'Quanto tempo você gastou com sua condição de saúde ou suas consequências?' },
  { id: 'D6.5', domainId: 'D6', text: 'Quanto você tem sido emocionalmente afetado por sua condição de saúde?' },
  { id: 'D6.6', domainId: 'D6', text: 'Quanto a sua saúde tem prejudicado financeiramente você ou sua família?' },
  { id: 'D6.7', domainId: 'D6', text: 'Quanta dificuldade sua família teve por causa da sua condição de saúde?' },
  { id: 'D6.8', domainId: 'D6', text: 'Quanta dificuldade você teve para fazer as coisas por si mesmo(a) para relaxamento ou lazer?' }
];
