/**
 * Fichas e Instrumentos Oficiais do Anexo do Manual Cognitivo-Comportamental de
 * Habilidades Psicológicas (Poubel & Rodrigues — F4 a F40 + IMF-PR), estruturados
 * para execução interativa dentro de cada um dos 10 Ecossistemas de HP com legendas,
 * gráficos automáticos, relatório clínico via IA, salvamento no prontuário e impressão.
 */

export type WorksheetEngineType =
  | 'scale_inventory'
  | 'pie_reattribution'
  | 'quadrant_matrix'
  | 'weekly_tracker'
  | 'structured_script';

export interface ScaleOption {
  value: number;
  shortLabel: string;
  fullLabel: string;
}

export interface ManualWorksheetDefinition {
  id: string;
  code: string;
  hpIds: string[];
  title: string;
  subtitle: string;
  engine: WorksheetEngineType;
  legend: string;
  instructions: string;
  // For scale_inventory
  scaleOptions?: ScaleOption[];
  scaleItems?: { id: string; text: string; group?: string }[];
  // For quadrant_matrix
  quadrants?: { key: string; title: string; color: string; hint: string }[];
  // For weekly_tracker
  trackerRows?: string[];
  trackerCols?: string[];
  // For structured_script
  scriptIntro?: string;
  scriptFields?: { key: string; label: string; placeholder: string }[];
  // For pie_reattribution
  defaultFactors?: { label: string; weight: number }[];
}

export const MANUAL_WORKSHEETS: ManualWorksheetDefinition[] = [
  // =========================================================================
  // F4 — TENDÊNCIAS INTERPRETATIVAS (AUTOCONHECIMENTO / RRO)
  // =========================================================================
  {
    id: 'ws_f4_distorcoes',
    code: 'F4 (T37)',
    hpIds: ['hp-autoconhecimento', 'hp-raciocinio-otimista'],
    title: 'Inventário de Tendências Interpretativas (Distorções Cognitivas)',
    subtitle: 'Mapeia a frequência das 11 distorções cognitivas clássicas do Manual THP.',
    engine: 'scale_inventory',
    legend: 'N (0) = Nada | P (1) = Pouco | M (2) = Muito | S (3) = Sempre',
    instructions: 'Marque a frequência com que o paciente exibe cada tendência interpretativa no cotidiano.',
    scaleOptions: [
      { value: 0, shortLabel: 'N', fullLabel: 'Nada (0)' },
      { value: 1, shortLabel: 'P', fullLabel: 'Pouco (1)' },
      { value: 2, shortLabel: 'M', fullLabel: 'Muito (2)' },
      { value: 3, shortLabel: 'S', fullLabel: 'Sempre (3)' }
    ],
    scaleItems: [
      { id: 'd1', text: 'Filtro mental: focar apenas nos detalhes negativos que confirmam expectativas pessimistas.', group: 'Seleção' },
      { id: 'd2', text: 'Raciocínio emocional: acreditar que algo é verdade só porque sente intensamente.', group: 'Emocional' },
      { id: 'd3', text: 'Catastrofização: antecipar o pior cenário possível como se fosse o mais provável.', group: 'Previsão' },
      { id: 'd4', text: 'Pensamento dicotômico (tudo-ou-nada): enxergar situações em extremos absolutos sem meio-termo.', group: 'Rigidez' },
      { id: 'd5', text: 'Leitura mental: supor saber o que os outros pensam sem evidências concretas.', group: 'Social' },
      { id: 'd6', text: 'Personalização: assumir culpa exclusiva por eventos que dependem de múltiplos fatores.', group: 'Atribuição' },
      { id: 'd7', text: 'Afirmações de "deveria": impor regras rígidas e inflexíveis a si mesmo ou aos outros.', group: 'Rigidez' },
      { id: 'd8', text: 'Rotulação: reduzir a própria identidade ou a dos outros a um rótulo negativo global após um erro.', group: 'Identidade' },
      { id: 'd9', text: 'Generalização excessiva: concluir que um evento isolado se repetirá sempre.', group: 'Previsão' },
      { id: 'd10', text: 'Desqualificação do positivo: minimizar conquistas, méritos e elogios como "sorte" ou "obrigação".', group: 'Seleção' },
      { id: 'd11', text: 'Comparação injusta: comparar suas limitações com o recorte idealizado de outras pessoas.', group: 'Social' }
    ]
  },

  // =========================================================================
  // F11 — 9 TIPOS DE EXPERIÊNCIAS FORMATIVAS (AUTOCONHECIMENTO)
  // =========================================================================
  {
    id: 'ws_f11_experiencias',
    code: 'F11 (T48)',
    hpIds: ['hp-autoconhecimento', 'hp-autoestima'],
    title: 'Mapa dos 9 Tipos de Experiências Formativas',
    subtitle: 'Organiza a história ontogenética classificando vivências que moldaram o repertório atual.',
    engine: 'quadrant_matrix',
    legend: 'Adicione episódios concretos em cada categoria para visualizar o equilíbrio entre recursos e vulnerabilidades.',
    instructions: 'Registre experiências marcantes em cada uma das 9 categorias oficiais do Manual THP.',
    quadrants: [
      { key: 'fortalecedoras', title: '1. Fortalecedoras', color: 'emerald', hint: 'Vivências que ampliaram confiança e autoeficácia.' },
      { key: 'enfraquecedoras', title: '2. Enfraquecedoras', color: 'rose', hint: 'Experiências que geraram medo, dúvida ou inibição.' },
      { key: 'sofrimento', title: '3. De Sofrimento', color: 'rose', hint: 'Perdas, dores ou traumas relevantes.' },
      { key: 'instruidoras', title: '4. Instruidoras', color: 'sky', hint: 'Ensinamentos, regras úteis e aprendizados claros.' },
      { key: 'responsabilizacao', title: '5. De Responsabilização', color: 'cyan', hint: 'Momentos em que assumiu consequências e amadureceu.' },
      { key: 'sabotadoras', title: '6. Sabotadoras', color: 'amber', hint: 'Superproteção, invalidação ou reforço de esquiva.' },
      { key: 'socializacao', title: '7. De Socialização', color: 'purple', hint: 'Vínculos, grupos, amizades e pertencimento.' },
      { key: 'enfrentamento', title: '8. De Enfrentamento', color: 'emerald', hint: 'Desafios superados com coragem e autonomia.' },
      { key: 'recreativas', title: '9. Recreativas', color: 'amber', hint: 'Lazer, humor, leveza e prazeres marcantes.' }
    ]
  },

  // =========================================================================
  // F19 / F25 — GRÁFICO CIRCULAR DE REATRIBUIÇÃO (RRO & IMUNIDADE SOCIAL)
  // =========================================================================
  {
    id: 'ws_f19_reatribuicao',
    code: 'F19 / F25 (T78/T150)',
    hpIds: ['hp-raciocinio-otimista', 'hp-imunidade-social', 'hp-autoestima'],
    title: 'Gráfico Circular de Reatribuição (Torta da Responsabilidade)',
    subtitle: 'Combate a personalização e a culpabilização distribuindo o peso real de todos os fatores envolvidos.',
    engine: 'pie_reattribution',
    legend: 'Distribua os pesos percentuais entre todos os fatores (próprios, alheios e contextuais) para visualizar sua parcela real.',
    instructions: 'Liste todos os fatores que contribuíram para o evento adverso e ajuste o peso de cada um.',
    defaultFactors: [
      { label: 'Minha parcela real de ação/escolha', weight: 20 },
      { label: 'Ações e escolhas de outras pessoas', weight: 30 },
      { label: 'Fatores contextuais / imprevistos externos', weight: 25 },
      { label: 'Limitação de tempo, recursos ou informação prévia', weight: 25 }
    ]
  },

  // =========================================================================
  // F24 — DECLARAÇÃO DE DIREITOS ASSERTIVOS (RESOLUTIVIDADE)
  // =========================================================================
  {
    id: 'ws_f24_direitos',
    code: 'F24 (T130)',
    hpIds: ['hp-resolutividade', 'hp-imunidade-social', 'hp-sociabilidade'],
    title: 'Declaração de Direitos Pessoais & Assertividade',
    subtitle: 'Estrutura "Tenho o direito a..." -> "Portanto posso..." para sustentar limites sem culpa.',
    engine: 'structured_script',
    legend: 'Direitos Assertivos (Poubel & Rodrigues): legitimam limites, recusas e autenticidade sem ferir direitos alheios.',
    instructions: 'Formule as declarações de direitos prioritárias para o momento atual do paciente.',
    scriptIntro: 'Regra de ouro: Todo direito pessoal é legítimo quando exercido com ética e respeito mútuo.',
    scriptFields: [
      { key: 'direito1', label: '1. Tenho o direito a... (ex: dizer não sem me sentir culpado)', placeholder: 'Tenho o direito de recusar pedidos que ultrapassem meus limites...' },
      { key: 'posso1', label: 'Portanto, posso... (ação concreta decorrente)', placeholder: 'Portanto, posso responder com educação e firmeza que não assumirei esta demanda.' },
      { key: 'direito2', label: '2. Tenho o direito a... (ex: cometer erros e aprender)', placeholder: 'Tenho o direito de ser falível e revisar decisões...' },
      { key: 'posso2', label: 'Portanto, posso...', placeholder: 'Portanto, posso reconhecer falhas sem me punir ou aceitar humilhações.' },
      { key: 'direito3', label: '3. Tenho o direito a... (ex: mudar de opinião / expressar incômodo)', placeholder: 'Tenho o direito de expressar meus sentimentos e discordar...' },
      { key: 'posso3', label: 'Portanto, posso...', placeholder: 'Portanto, posso me posicionar claramente em conversas difíceis.' }
    ]
  },

  // =========================================================================
  // F26 — FÓRMULA COGNITIVA DE IMUNIZAÇÃO SOCIAL (IMUNIDADE SOCIAL)
  // =========================================================================
  {
    id: 'ws_f26_imunizacao',
    code: 'F26 (T157)',
    hpIds: ['hp-imunidade-social'],
    title: 'Fórmula Cognitiva de Imunização Social',
    subtitle: 'Roteiro oficial do Manual THP para blindagem frente a julgamentos, críticas e pressões.',
    engine: 'structured_script',
    legend: 'Baseada na separação entre o que está sob meu controle (minhas ações éticas) e o que não está (o julgamento alheio).',
    instructions: 'Complete a fórmula oficial do livro aplicando-a a uma situação concreta de pressão ou crítica.',
    scriptIntro: '"As pessoas podem me julgar. De fato, sempre estarei sujeito a julgamentos alheios. Eu não tenho o poder de controlar os pensamentos das pessoas e nem sou responsável por eles. Eu sou responsável pelas minhas ações e as fundamento em parâmetros éticos. O que está ao meu alcance interpessoalmente é a expressão dos meus sentimentos e intenções, visando ser compreendido."',
    scriptFields: [
      { key: 'situacao', label: 'Situação de crítica, julgamento ou pressão social', placeholder: 'Descreva quem criticou/pressionou e qual foi a fala ou expectativa...' },
      { key: 'tipo_critica', label: 'Classificação do feedback (Depreciador / Manipulador / Aperfeiçoador)', placeholder: 'Ex: Crítica depreciadora + chantagem emocional...' },
      { key: 'razoes_eticas', label: 'Assim sendo, as razões éticas e práticas que justificam minha decisão são:', placeholder: 'Liste os fatos, valores e critérios éticos que sustentam sua escolha...' },
      { key: 'resposta_firme', label: 'Resposta verbal firme e serena (sem submissão nem agressividade):', placeholder: 'Ex: "Compreendo que você pense diferente, mas decidi seguir este caminho pelas razões X e Y."' }
    ]
  },

  // =========================================================================
  // F27 — ESFORÇO × PRODUTIVIDADE (AUTOCONTROLE)
  // =========================================================================
  {
    id: 'ws_f27_eficiencia',
    code: 'F27 (T177)',
    hpIds: ['hp-autocontrole'],
    title: 'Auditoria Esforço × Produtividade (Pareto 80/20)',
    subtitle: 'Classifica as atividades da rotina na escala oficial 1–5 para distinguir estar ocupado de ser produtivo.',
    engine: 'scale_inventory',
    legend: '1 = Muito esforço e pouca produtividade | 2 = Pouco esforço e pouca produtividade | 3 = Proporcionais | 4 = Muito esforço e muita produtividade | 5 = Pouco esforço e muita produtividade (Alavancagem)',
    instructions: 'Avalie cada bloco de atividades da semana na escala oficial de eficiência (1 a 5).',
    scaleOptions: [
      { value: 1, shortLabel: '1', fullLabel: '1 - Muito esforço / Pouco resultado' },
      { value: 2, shortLabel: '2', fullLabel: '2 - Pouco esforço / Pouco resultado' },
      { value: 3, shortLabel: '3', fullLabel: '3 - Proporcionais' },
      { value: 4, shortLabel: '4', fullLabel: '4 - Muito esforço / Muito resultado' },
      { value: 5, shortLabel: '5', fullLabel: '5 - Pouco esforço / Muito resultado' }
    ],
    scaleItems: [
      { id: 'ef1', text: 'Reuniões, mensagens e checagem de notificações ao longo do dia', group: 'Comunicação' },
      { id: 'ef2', text: 'Execução da tarefa mais importante do dia (bloco focado)', group: 'Core' },
      { id: 'ef3', text: 'Planejamento semanal e revisão de prioridades', group: 'Gestão' },
      { id: 'ef4', text: 'Tarefas burocráticas / operacionais repetitivas', group: 'Operacional' },
      { id: 'ef5', text: 'Estudo dirigido e desenvolvimento de competências-chave', group: 'Crescimento' },
      { id: 'ef6', text: 'Uso de redes sociais / navegação sem propósito', group: 'Dreno' },
      { id: 'ef7', text: 'Autocuidado físico (sono, exercício, alimentação) como base de energia', group: 'Energia' }
    ]
  },

  // =========================================================================
  // F28 — MATRIZ URGÊNCIA × IMPORTÂNCIA (AUTOCONTROLE)
  // =========================================================================
  {
    id: 'ws_f28_matriz_urgencia',
    code: 'F28 (T181)',
    hpIds: ['hp-autocontrole', 'hp-resolutividade'],
    title: 'Matriz Urgência × Importância',
    subtitle: 'Organiza demandas em 4 quadrantes para eliminar incêndios crônicos e proteger o essencial.',
    engine: 'quadrant_matrix',
    legend: 'Q1 (Fazer Agora) | Q2 (Agendar/Proteger — Alta Performance) | Q3 (Delegar/Limitar) | Q4 (Eliminar)',
    instructions: 'Distribua as tarefas atuais do paciente nos 4 quadrantes oficiais.',
    quadrants: [
      { key: 'urg_imp', title: 'Urgente & Importante (Crises / Prazos)', color: 'rose', hint: 'Executar imediatamente e prevenir recorrência.' },
      { key: 'nurg_imp', title: 'Não Urgente & Importante (Estratégico)', color: 'emerald', hint: 'Agendar e proteger — coração da produtividade.' },
      { key: 'urg_nimp', title: 'Urgente & Não Importante (Interrupções)', color: 'amber', hint: 'Delegar, renegociar ou dizer não.' },
      { key: 'nurg_nimp', title: 'Não Urgente & Não Importante (Distrações)', color: 'purple', hint: 'Eliminar ou reduzir drasticamente.' }
    ]
  },

  // =========================================================================
  // F31 — PLANO DE MUDANÇA DOS 6 FATORES (AUTOCONTROLE)
  // =========================================================================
  {
    id: 'ws_f31_6fatores',
    code: 'F31 (T184)',
    hpIds: ['hp-autocontrole'],
    title: 'Plano de Mudança dos 6 Fatores (Engenharia de Hábitos)',
    subtitle: 'Substitui a falácia da "força de vontade" por alinhamento Pessoal, Social e Contextual.',
    engine: 'quadrant_matrix',
    legend: 'Mudanças sustentáveis exigem ativar Motivação e Competência nas 3 esferas: Pessoal, Social e Contextual.',
    instructions: 'Adicione ações concretas em cada um dos 6 quadrantes para blindar o novo hábito.',
    quadrants: [
      { key: 'mot_pes', title: '1. Motivação Pessoal', color: 'sky', hint: 'Por que isso importa? Como tornar o hábito mais prazeroso?' },
      { key: 'comp_pes', title: '2. Competência Pessoal', color: 'cyan', hint: 'Que habilidade ou micro-passo precisa aprender/treinar?' },
      { key: 'mot_soc', title: '3. Motivação Social', color: 'emerald', hint: 'Quem pode apoiar, cobrar ou celebrar junto?' },
      { key: 'comp_soc', title: '4. Competência Social', color: 'emerald', hint: 'Que mentor, profissional ou grupo pode instruir?' },
      { key: 'mot_ctx', title: '5. Motivação Contextual', color: 'amber', hint: 'Lembretes visuais, recompensas e organização do espaço.' },
      { key: 'comp_ctx', title: '6. Competência Contextual', color: 'rose', hint: 'Remover gatilhos de tentação e facilitar fisicamente a ação.' }
    ]
  },

  // =========================================================================
  // F33 & F34 — 5 TIPOS DE TROCA & 5 FILTROS DE ATIVIDADES (AUTOCONTROLE)
  // =========================================================================
  {
    id: 'ws_f34_filtros',
    code: 'F33 / F34 (T186/T189)',
    hpIds: ['hp-autocontrole'],
    title: '5 Filtros de Atividades & Trocas Estratégicas',
    subtitle: 'Classifica a agenda em Supérfluas, Recreativas, Excessivas, Urgentes e Essenciais.',
    engine: 'quadrant_matrix',
    legend: 'Corte supérfluas e excessivas para abrir espaço às essenciais e recreativas saudáveis.',
    instructions: 'Categorize as atividades atuais da semana nos 5 filtros oficiais do Manual THP.',
    quadrants: [
      { key: 'superfluas', title: '1. Supérfluas (Eliminar)', color: 'rose', hint: 'Consomem tempo sem gerar valor nem prazer real.' },
      { key: 'recreativas', title: '2. Recreativas (Proteger)', color: 'amber', hint: 'Lazer nutritivo que restaura energia.' },
      { key: 'excessivas', title: '3. Excessivas (Reduzir)', color: 'purple', hint: 'Boas atividades feitas além da conta (ex: perfeccionismo).' },
      { key: 'urgentes', title: '4. Urgentes (Organizar)', color: 'sky', hint: 'Demandas com prazo imediato.' },
      { key: 'essenciais', title: '5. Essenciais (Priorizar)', color: 'emerald', hint: 'Ações que realmente constroem suas metas e 6D\'s.' }
    ]
  },

  // =========================================================================
  // F38 — AUTORREGISTRO SEMANAL DE COMPORTAMENTOS SOCIAIS (SOCIABILIDADE)
  // =========================================================================
  {
    id: 'ws_f38_sociabilidade',
    code: 'F38 (T211)',
    hpIds: ['hp-sociabilidade'],
    title: 'Autorregistro Semanal dos 15 Comportamentos Sociais',
    subtitle: 'Grade semanal oficial (SEG–DOM) para monitorar a prática real dos repertórios de Sociabilidade.',
    engine: 'weekly_tracker',
    legend: 'Clique em cada célula (dia da semana) em que o comportamento social foi praticado. O gráfico calcula a frequência semanal.',
    instructions: 'Marque os dias em que o paciente executou cada uma das 15 habilidades sociais da Ficha F38.',
    trackerCols: ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'],
    trackerRows: [
      'Iniciar conversação',
      'Manter conversação',
      'Encerrar conversação',
      'Falar em público',
      'Fazer elogios',
      'Aceitar elogios',
      'Pedir favores',
      'Recusar pedidos',
      'Defender direitos',
      'Expressar afeto',
      'Expressar desagrado',
      'Expressar opinião',
      'Fazer negociação',
      'Responder a críticas',
      'Fazer humor'
    ]
  },

  // =========================================================================
  // F39 — INVENTÁRIO DE ATIVIDADES RECREATIVAS (HEDONISMO RESPONSÁVEL)
  // =========================================================================
  {
    id: 'ws_f39_recreativas',
    code: 'F39 (T235)',
    hpIds: ['hp-hedonismo'],
    title: 'Inventário de Atividades Recreativas (Escala -3 a +3)',
    subtitle: 'Lista oficial do Manual THP para mapear repertório de prazer sustentável e combater anedonia.',
    engine: 'scale_inventory',
    legend: '-3 = Detesto | -2 = Não gosto | -1 = Pouco interesse | 0 = Neutro | +1 = Gosto | +2 = Gosto muito | +3 = Amo / Prioritário',
    instructions: 'Avalie cada atividade de -3 a +3 para construir o cardápio personalizado de lazer saudável.',
    scaleOptions: [
      { value: -3, shortLabel: '-3', fullLabel: '-3 (Detesto)' },
      { value: -2, shortLabel: '-2', fullLabel: '-2 (Não gosto)' },
      { value: -1, shortLabel: '-1', fullLabel: '-1 (Pouco)' },
      { value: 0, shortLabel: '0', fullLabel: '0 (Neutro)' },
      { value: 1, shortLabel: '+1', fullLabel: '+1 (Gosto)' },
      { value: 2, shortLabel: '+2', fullLabel: '+2 (Muito)' },
      { value: 3, shortLabel: '+3', fullLabel: '+3 (Amo)' }
    ],
    scaleItems: [
      { id: 'rec1', text: 'Acampar', group: 'Natureza' }, { id: 'rec2', text: 'Andar a cavalo', group: 'Natureza' },
      { id: 'rec3', text: 'Andar de bicicleta', group: 'Corpo' }, { id: 'rec4', text: 'Arco e flecha', group: 'Esportes' },
      { id: 'rec5', text: 'Artesanato', group: 'Arte' }, { id: 'rec6', text: 'Assistir a filmes', group: 'Cultura' },
      { id: 'rec7', text: 'Assistir à Fórmula 1 / corridas', group: 'Esportes' }, { id: 'rec8', text: 'Assistir a jogos de basquete', group: 'Esportes' },
      { id: 'rec9', text: 'Assistir a jogos de futebol', group: 'Esportes' }, { id: 'rec10', text: 'Assistir a jogos de vôlei', group: 'Esportes' },
      { id: 'rec11', text: 'Assistir a lutas', group: 'Esportes' }, { id: 'rec12', text: 'Assistir à televisão / séries', group: 'Cultura' },
      { id: 'rec13', text: 'Aulas de teatro', group: 'Arte' }, { id: 'rec14', text: 'Boliche', group: 'Social' },
      { id: 'rec15', text: 'Caminhar', group: 'Corpo' }, { id: 'rec16', text: 'Canoagem', group: 'Natureza' },
      { id: 'rec17', text: 'Cantar', group: 'Arte' }, { id: 'rec18', text: 'Caratê / artes marciais', group: 'Corpo' },
      { id: 'rec19', text: 'Carpintaria / marcenaria', group: 'Arte' }, { id: 'rec20', text: 'Cinema', group: 'Cultura' },
      { id: 'rec21', text: 'Colecionar antiguidades', group: 'Hobbies' }, { id: 'rec22', text: 'Colecionar pedras / itens', group: 'Hobbies' },
      { id: 'rec23', text: 'Comprar roupas', group: 'Lazer' }, { id: 'rec24', text: 'Compras no supermercado / gastronomia', group: 'Lazer' },
      { id: 'rec25', text: 'Concerto de música clássica', group: 'Cultura' }, { id: 'rec26', text: 'Correr', group: 'Corpo' },
      { id: 'rec27', text: 'Corrida de cavalos', group: 'Esportes' }, { id: 'rec28', text: 'Dança de salão', group: 'Social' },
      { id: 'rec29', text: 'Equitação', group: 'Natureza' }, { id: 'rec30', text: 'Escultura', group: 'Arte' },
      { id: 'rec31', text: 'Esqui aquático', group: 'Natureza' }, { id: 'rec32', text: 'Exercício aeróbico', group: 'Corpo' },
      { id: 'rec33', text: 'Filmagem / produção de vídeo', group: 'Arte' }, { id: 'rec34', text: 'Fotografia', group: 'Arte' },
      { id: 'rec35', text: 'Ir à boate / festas', group: 'Social' }, { id: 'rec36', text: 'Ir à igreja / comunidade espiritual', group: 'Social' },
      { id: 'rec37', text: 'Ir a restaurantes / cafés', group: 'Social' }, { id: 'rec38', text: 'Ir a shows', group: 'Cultura' },
      { id: 'rec39', text: 'Jardinagem', group: 'Natureza' }, { id: 'rec40', text: 'Jogar basquete', group: 'Esportes' },
      { id: 'rec41', text: 'Jogar cartas', group: 'Jogos' }, { id: 'rec42', text: 'Jogar frescobol', group: 'Esportes' },
      { id: 'rec43', text: 'Jogar futebol', group: 'Esportes' }, { id: 'rec44', text: 'Jogar golfe', group: 'Esportes' },
      { id: 'rec45', text: 'Jogar voleibol', group: 'Esportes' }, { id: 'rec46', text: 'Jogo de damas', group: 'Jogos' },
      { id: 'rec47', text: 'Jogo de computador', group: 'Jogos' }, { id: 'rec48', text: 'Judô', group: 'Corpo' },
      { id: 'rec49', text: 'Mergulho', group: 'Natureza' }, { id: 'rec50', text: 'Modelismo', group: 'Hobbies' },
      { id: 'rec51', text: 'Montanhismo / trilhas', group: 'Natureza' }, { id: 'rec52', text: 'Musculação', group: 'Corpo' },
      { id: 'rec53', text: 'Natação', group: 'Corpo' }, { id: 'rec54', text: 'Ópera', group: 'Cultura' },
      { id: 'rec55', text: 'Parque de diversões', group: 'Social' }, { id: 'rec56', text: 'Passear de barco', group: 'Natureza' },
      { id: 'rec57', text: 'Patinar', group: 'Corpo' }, { id: 'rec58', text: 'Pescar', group: 'Natureza' },
      { id: 'rec59', text: 'Saltar de asa delta / parapente', group: 'Natureza' }, { id: 'rec60', text: 'Pintar', group: 'Arte' },
      { id: 'rec61', text: 'Poesia / escrita criativa', group: 'Arte' }, { id: 'rec62', text: 'Programar computadores', group: 'Hobbies' },
      { id: 'rec63', text: 'Remo', group: 'Natureza' }, { id: 'rec64', text: 'Sinuca', group: 'Jogos' },
      { id: 'rec65', text: 'Squash', group: 'Esportes' }, { id: 'rec66', text: 'Surfe', group: 'Natureza' },
      { id: 'rec67', text: 'Teatro', group: 'Cultura' }, { id: 'rec68', text: 'Tênis', group: 'Esportes' },
      { id: 'rec69', text: 'Tênis de mesa', group: 'Esportes' }, { id: 'rec70', text: 'Tiro ao alvo', group: 'Esportes' },
      { id: 'rec71', text: 'Tocar instrumentos', group: 'Arte' }, { id: 'rec72', text: 'Tricô e costura', group: 'Arte' },
      { id: 'rec73', text: 'Velejar / viajar', group: 'Natureza' }, { id: 'rec74', text: 'Vídeo-game', group: 'Jogos' },
      { id: 'rec75', text: 'Visitar museus / jogar xadrez', group: 'Cultura' }
    ]
  },

  // =========================================================================
  // F40 — ATIVAÇÃO PROGRAMADA DE SENSIBILIDADE SOCIAL (SENSIBILIDADE SOCIAL)
  // =========================================================================
  {
    id: 'ws_f40_ativacao_social',
    code: 'F40 (T249)',
    hpIds: ['hp-sensibilidade-social'],
    title: 'Ativação Programada de Sensibilidade Social',
    subtitle: 'Agenda semanal de ações concretas de benevolência, escuta ativa, elogio e cuidado (Manhã/Tarde/Noite).',
    engine: 'weekly_tracker',
    legend: 'Marque os turnos em que realizou ações intencionais de doação, empatia, escuta ativa ou gentileza.',
    instructions: 'Acompanhe o engajamento semanal nos gestos de Sensibilidade Social com pessoas do convívio.',
    trackerCols: ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'],
    trackerRows: [
      'Manhã — Cumprimentar com cordialidade e sorriso genuíno',
      'Manhã — Oferecer ajuda ou gentileza espontânea',
      'Tarde — Praticar escuta ativa sem interromper ou julgar',
      'Tarde — Fazer um elogio sincero e específico',
      'Tarde — Reconhecer necessidade emocional de alguém próximo',
      'Noite — Expressar gratidão, carinho ou cuidado à família/parceiro',
      'Noite — Gestos de cooperação, perdão ou apoio a amigo'
    ]
  },

  // =========================================================================
  // F32 — GERAÇÃO DE POSSIBILIDADES / 22 PERGUNTAS DE TRANSFORMAÇÃO
  // =========================================================================
  {
    id: 'ws_f32_possibilidades',
    code: 'F32 (T185)',
    hpIds: ['hp-autocontrole', 'hp-resolutividade'],
    title: 'Geração de Possibilidades (22 Perguntas de Transformação)',
    subtitle: 'Roteiro oficial completo (p. 392–393 do Manual THP) para desenhar a mudança estrutural de rotina e identidade.',
    engine: 'structured_script',
    legend: 'Responda às perguntas estratégicas vinculadas ao objetivo central do paciente.',
    instructions: 'Defina o objetivo principal e desdobre as decisões concretas em cada eixo de vida.',
    scriptIntro: 'Transformação real exige alinhar crenças, relacionamentos, finanças, rotina, corpo e identidade ao objetivo escolhido.',
    scriptFields: [
      { key: 'objetivo', label: 'Objetivo Central de Transformação', placeholder: 'Qual resultado concreto deseja construir nos próximos 6 a 12 meses?' },
      { key: 'mudar_crencas', label: 'O que vai mudar e quais crenças precisa reestruturar?', placeholder: 'Ex: Substituir perfeccionismo paralisante por execução em micro-passos...' },
      { key: 'cursos_livros', label: 'O que vai estudar, que cursos fará e quais livros vai ler?', placeholder: 'Ex: Curso técnico X + leitura de 20 min diários...' },
      { key: 'relacionamentos', label: 'De quais relacionamentos precisa se distanciar e de quais se aproximar?', placeholder: 'Distanciar de ambientes sabotadores; aproximar de mentores e pares saudáveis...' },
      { key: 'financas', label: 'Quanto economizará, investirá e reservará para diversão?', placeholder: 'Ex: Poupar 15%, investir em formação, reservar verba mensal de lazer sem culpa...' },
      { key: 'corpo_familia', label: 'Quais atividades físicas darão energia e quais horários dedicará à família?', placeholder: 'Ex: Treino 4x/semana às 7h + jantares sem celular com a família...' },
      { key: 'delegar_organizar', label: 'Como vai se organizar, o que delegará e que ferramentas adquirirá?', placeholder: 'Ex: Agenda semanal 7h-21h, delegar tarefas operacionais...' },
      { key: 'identidade_progresso', label: 'Quem vai deixar de ser, quem precisará ser e como medirá o progresso?', placeholder: 'Ex: Deixar de ser reativo; tornar-se consistente; revisão todo domingo...' }
    ]
  },

  // =========================================================================
  // F35/F36/F37 — GRADE SEMANAL DE GESTÃO DO TEMPO (7h–21h)
  // =========================================================================
  {
    id: 'ws_f36_grade_semanal',
    code: 'F35 / F36 / F37 (T193/T194)',
    hpIds: ['hp-autocontrole'],
    title: 'Grade Semanal de Gestão do Tempo (7h–21h) & Pirâmide Temporal',
    subtitle: 'Planejamento semanal oficial (SEG–DOM por faixa horária) para proteger blocos essenciais e recreativos.',
    engine: 'weekly_tracker',
    legend: 'Marque os blocos de horário em que o paciente compromete-se a proteger atividades essenciais / foco profundo.',
    instructions: 'Selecione os horários produtivos protegidos na semana (F36) e gere a análise de equilíbrio.',
    trackerCols: ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'],
    trackerRows: [
      '07h–09h (Rotina Matinal / Saúde / Foco 1)',
      '09h–11h (Bloco Essencial — Alta Energia)',
      '11h–13h (Operacional / Alinhamentos)',
      '13h–15h (Almoço / Descanso / Retomada)',
      '15h–17h (Bloco Produtivo — Projetos)',
      '17h–19h (Encerramento / Exercício / Transição)',
      '19h–21h (Família / Lazer Recreativo / Descompressão)'
    ]
  },

  // =========================================================================
  // IMF-PR — INVENTÁRIO MULTIDIMENSIONAL DE FELICIDADE (POUBEL & RODRIGUES)
  // =========================================================================
  {
    id: 'ws_imf_pr',
    code: 'IMF-PR (Anexo p. 403)',
    hpIds: ['hp-hedonismo', 'hp-autoconhecimento', 'hp-autoestima'],
    title: 'Inventário Multidimensional de Felicidade (IMF-PR)',
    subtitle: 'Avaliação oficial da satisfação nas 6 Dimensões da Vida (DP, DI, DO, DM, DR, DE).',
    engine: 'scale_inventory',
    legend: '1 = Nada satisfeito(a) | 2 = Pouco satisfeito(a) | 3 = Razoavelmente satisfeito(a) | 4 = Bastante satisfeito(a) | 5 = Totalmente satisfeito(a)',
    instructions: 'Avalie de 1 a 5 o nível atual de satisfação em cada dimensão da vida.',
    scaleOptions: [
      { value: 1, shortLabel: '1', fullLabel: '1 - Nada satisfeito' },
      { value: 2, shortLabel: '2', fullLabel: '2 - Pouco satisfeito' },
      { value: 3, shortLabel: '3', fullLabel: '3 - Razoavelmente' },
      { value: 4, shortLabel: '4', fullLabel: '4 - Bastante' },
      { value: 5, shortLabel: '5', fullLabel: '5 - Totalmente' }
    ],
    scaleItems: [
      { id: 'imf1', text: 'Aparência (estética e vestimenta)', group: 'Pessoal (DP)' },
      { id: 'imf2', text: 'Saúde física, vigor e disposição', group: 'Pessoal (DP)' },
      { id: 'imf3', text: 'Tempo dedicado ao autocuidado e características pessoais', group: 'Pessoal (DP)' },
      { id: 'imf4', text: 'Habilidades, competências e capacidades desenvolvidas', group: 'Pessoal (DP)' },
      { id: 'imf5', text: 'Vida familiar', group: 'Interpessoal (DI)' },
      { id: 'imf6', text: 'Vida íntima (sexualidade, romance, carinho, companheirismo)', group: 'Interpessoal (DI)' },
      { id: 'imf7', text: 'Amizades e capacidade de socialização', group: 'Interpessoal (DI)' },
      { id: 'imf8', text: 'Crescimento intelectual (estudo e aprendizagem)', group: 'Ocupacional (DO)' },
      { id: 'imf9', text: 'Trabalho ou atividade ocupacional principal', group: 'Ocupacional (DO)' },
      { id: 'imf10', text: 'Conquistas e realização profissional', group: 'Ocupacional (DO)' },
      { id: 'imf11', text: 'Independência financeira, renda e patrimônio', group: 'Material (DM)' },
      { id: 'imf12', text: 'Conforto material e qualidade de vida cotidiana', group: 'Material (DM)' },
      { id: 'imf13', text: 'Hobbies, lazer, descanso e diversão', group: 'Recreativa (DR)' },
      { id: 'imf14', text: 'Sentido de vida, valores, propósitos e contribuição social', group: 'Existencial (DE)' }
    ]
  }
];

export function getManualWorksheetsForHp(hpId: string): ManualWorksheetDefinition[] {
  return MANUAL_WORKSHEETS.filter(w => w.hpIds.includes(hpId));
}
