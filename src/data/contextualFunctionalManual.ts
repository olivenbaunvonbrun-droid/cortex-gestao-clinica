/**
 * Núcleo Cerebral Clínico do Cortex — Base Estruturada dos Manuais de
 * Lincoln Poubel & Pedro Rodrigues:
 * 1. Manual Diagnóstico Contextual-Funcional dos Transtornos Psicológicos
 * 2. Manual Cognitivo-Comportamental de Habilidades Psicológicas (Sistema THP)
 *
 * Fonte de referência para:
 * - Motores de Análise e Geração de Relatórios por IA (geminiService, RID, PCI, DFC, THP, etc.)
 * - Ecossistemas de Treinamento das 10 Habilidades Psicológicas (Protocolo PDP de 6 Etapas)
 * - Quadros Únicos de Seleção Rápida (Necessidades, Esquemas, HPs, Diagnóstico Funcional)
 */

export interface PdpStageInfo {
  id: 'motivacao' | 'autoconhecimento' | 'reestruturacao' | 'imersao' | 'reversao' | 'refinamento';
  number: number;
  title: string;
  shortTitle: string;
  objective: string;
  keyElements: string[];
}

export const PDP_STAGES: PdpStageInfo[] = [
  {
    id: 'motivacao',
    number: 1,
    title: 'Motivação & Psicoeducação',
    shortTitle: '1. Motivação',
    objective: 'Estabelecer engajamento, autorresponsabilidade, alinhamento de valores e compreensão da equação da Felicidade Integral.',
    keyElements: [
      'Auto-observação guiada e análise de consequências (curto vs. longo prazo)',
      'Análise identitária, valores comportamentais e declaração de direitos',
      'Psicoeducação THP: FI = (10 HPs × 6D\'s) / 5P\'s',
      'Reestruturação de resistências motivacionais e contrato de autorresponsabilidade'
    ]
  },
  {
    id: 'autoconhecimento',
    number: 2,
    title: 'Autoconhecimento & Linha de Base',
    shortTitle: '2. Autoconhecimento',
    objective: 'Mapear o funcionamento atual nos 4 Níveis de Autoconhecimento e estabelecer a linha de base da habilidade.',
    keyElements: [
      '1º Nível: Topografia (pensamentos, emoções e ações observáveis)',
      '2º Nível: Contextos, antecedentes, operações estabelecedoras e necessidades',
      '3º Nível: Consequências mantenedoras e armadilhas de reforço',
      '4º Nível: Histórico formativo (Filogênese, Ontogênese e Sociogênese)'
    ]
  },
  {
    id: 'reestruturacao',
    number: 3,
    title: 'Reestruturação & Mentoriação',
    shortTitle: '3. Reestruturação',
    objective: 'Desconstruir regras rígidas e distorções cognitivas específicas da habilidade, construindo mentalidade saudável e modelos de referência.',
    keyElements: [
      'Identificação e contestação de pensamentos limitantes específicos da HP',
      'Construção de Raciocínio Realisticamente Otimista (RRO) e frases de mentalidade saudável',
      'Plano de mentoriação e identificação de modelos comportamentais funcionais'
    ]
  },
  {
    id: 'imersao',
    number: 4,
    title: 'Imersão & Fichas Práticas',
    shortTitle: '4. Imersão',
    objective: 'Mergulhar em fontes de modelagem, técnicas estruturadas e fichas práticas oficiais do Manual THP.',
    keyElements: [
      'Consumo intencional de fontes de HPs (livros, filmes, podcasts, mentores) com filtro de personalização',
      'Execução das fichas e protocolos específicos da habilidade',
      'Prática guiada na ferramenta interativa especializada'
    ]
  },
  {
    id: 'reversao',
    number: 5,
    title: 'Reversão (Simulação, Exposição & Experienciação)',
    shortTitle: '5. Reversão',
    objective: 'Converter aprendizado cognitivo em repertório comportamental efetivo via ensaio, exposição graduada e prática no ambiente natural.',
    keyElements: [
      'Simulação (dramatização / role-play em sessão com feedback verbal e não-verbal)',
      'Exposição graduada com monitoramento de SUDS',
      'Experienciação em contexto natural e transformação contextual/social'
    ]
  },
  {
    id: 'refinamento',
    number: 6,
    title: 'Refinamento, Supervisor IA & Evolução',
    shortTitle: '6. Refinamento',
    objective: 'Consolidar a maestria da habilidade, coletar feedback extraconsultório e transicionar para reforçadores naturais.',
    keyElements: [
      'Checklist de maestria e avaliação de generalização',
      'Feedback extraconsultório com pessoas de confiança',
      'Complementação e transição de reforço contínuo para intermitente/natural'
    ]
  }
];

export interface EmotionalNeedCatalogItem {
  name: string;
  definition: string;
  domain: 'Vínculo e Afeto' | 'Autonomia e Identidade' | 'Reconhecimento e Valor' | 'Segurança e Limites' | 'Lazer e Propósito';
}

export const MANUAL_EMOTIONAL_NEEDS: EmotionalNeedCatalogItem[] = [
  { name: 'Aprovação', definition: 'Sentir-se aceito e validado sem precisar anular a própria identidade.', domain: 'Reconhecimento e Valor' },
  { name: 'Asserção', definition: 'Expressar opiniões, limites e direitos de forma clara e respeitosa.', domain: 'Autonomia e Identidade' },
  { name: 'Atenção', definition: 'Ser percebido, escutado e considerado presente nas interações.', domain: 'Vínculo e Afeto' },
  { name: 'Autoconceito', definition: 'Ter clareza coerente e realista sobre quem se é.', domain: 'Autonomia e Identidade' },
  { name: 'Autoestima', definition: 'Reconhecer o próprio valor e dignidade de forma estável.', domain: 'Reconhecimento e Valor' },
  { name: 'Autonomia', definition: 'Exercer independência, escolha e agência sobre a própria vida.', domain: 'Autonomia e Identidade' },
  { name: 'Carinho', definition: 'Receber e expressar afeto físico e verbal genuíno.', domain: 'Vínculo e Afeto' },
  { name: 'Compreensão', definition: 'Sentir que seus sentimentos e perspectivas são entendidos com empatia.', domain: 'Vínculo e Afeto' },
  { name: 'Confiança', definition: 'Poder contar com previsibilidade, lealdade e segurança relacional.', domain: 'Segurança e Limites' },
  { name: 'Controle', definition: 'Ter senso realista de influência e previsibilidade sobre a própria rotina.', domain: 'Segurança e Limites' },
  { name: 'Conversação', definition: 'Trocar ideias, experiências e afetos em diálogo recíproco.', domain: 'Vínculo e Afeto' },
  { name: 'Cooperação', definition: 'Construir objetivos em conjunto com reciprocidade e apoio mútuo.', domain: 'Vínculo e Afeto' },
  { name: 'Cuidado', definition: 'Ser amparado em momentos de vulnerabilidade e cuidar de forma saudável.', domain: 'Segurança e Limites' },
  { name: 'Desejabilidade', definition: 'Sentir-se atraente, querido e valorizado afetiva/sexualmente.', domain: 'Reconhecimento e Valor' },
  { name: 'Enfrentamento', definition: 'Sentir-se capaz de lidar com desafios e adversidades sem paralisar.', domain: 'Autonomia e Identidade' },
  { name: 'Entendimento', definition: 'Compreender regras, contextos e expectativas com clareza intelectual.', domain: 'Segurança e Limites' },
  { name: 'Gregária (Pertencimento)', definition: 'Fazer parte de grupos ou comunidades com senso de inclusão.', domain: 'Vínculo e Afeto' },
  { name: 'Intimidade', definition: 'Compartilhar vulnerabilidades com segurança e profundidade afetiva.', domain: 'Vínculo e Afeto' },
  { name: 'Liberdade', definition: 'Agir sem coerção excessiva, controle abusivo ou punição arbitrária.', domain: 'Autonomia e Identidade' },
  { name: 'Merecimento', definition: 'Sentir-se digno de bem-estar, conquistas e prazeres saudáveis.', domain: 'Reconhecimento e Valor' },
  { name: 'Otimismo', definition: 'Manter perspectiva esperançosa e realista diante do futuro.', domain: 'Lazer e Propósito' },
  { name: 'Proteção', definition: 'Estar seguro contra ameaças físicas, emocionais e abusos.', domain: 'Segurança e Limites' },
  { name: 'Realização', definition: 'Concluir metas significativas e experimentar senso de progresso.', domain: 'Lazer e Propósito' },
  { name: 'Reconhecimento', definition: 'Ter esforços, méritos e contribuições vistos e valorizados.', domain: 'Reconhecimento e Valor' },
  { name: 'Recreação', definition: 'Desfrutar de lazer, descanso, humor e experiências prazerosas.', domain: 'Lazer e Propósito' },
  { name: 'Responsabilidade', definition: 'Assumir compromissos compatíveis com a própria maturidade e valores.', domain: 'Segurança e Limites' },
  { name: 'Socialização', definition: 'Interagir com variedade de pessoas em contextos sociais saudáveis.', domain: 'Vínculo e Afeto' },
  { name: 'Vínculo', definition: 'Estabelecer laços afetivos duradouros, seguros e nutritivos.', domain: 'Vínculo e Afeto' }
];

export interface ContextualDisorderEntry {
  topographicName: string;
  contextualFunctionalName: string;
  maintainingFunction: string;
  coreCognitions: string;
  targetHps: string[];
}

export const CONTEXTUAL_FUNCTIONAL_TAXONOMY: ContextualDisorderEntry[] = [
  {
    topographicName: 'Transtorno Depressivo Maior (TDM)',
    contextualFunctionalName: 'Transtorno por Desamparo Generalizado',
    maintainingFunction: 'Extinção e punição generalizadas, desconexão das 6D\'s e manutenção por ganhos secundários (R+ social de cuidado e R- de esquiva de demandas aversivas).',
    coreCognitions: 'Regras rígidas de desamor, desvalor e desamparo; atribuições internas, estáveis e globais para fracassos.',
    targetHps: ['Autoconhecimento', 'Autorregulação Emocional', 'Raciocínio Realisticamente Otimista', 'Autoestima', 'Resolutividade e Enfrentamento', 'Hedonismo Responsável']
  },
  {
    topographicName: 'Transtorno Bipolar',
    contextualFunctionalName: 'Transtorno por Responsividade a Sinalizadores Armadilosos Alternado com Desamparo Generalizado',
    maintainingFunction: 'Na mania/hipomania: responsividade exacerbada a reforçadores imediatos armadilosos sem mediação de consequências tardias. Na depressão: desamparo generalizado.',
    coreCognitions: 'Grandiosidade/invulnerabilidade em elevação alternada com desesperança e desvalor em fase depressiva.',
    targetHps: ['Autoconhecimento', 'Raciocínio Realisticamente Otimista', 'Autocontrole', 'Autorregulação Emocional', 'Sociabilidade', 'Sensibilidade Social', 'Hedonismo Responsável']
  },
  {
    topographicName: 'Transtorno de Ansiedade Generalizada (TAG)',
    contextualFunctionalName: 'Transtorno por Desamparo e Remoção de Estimulação Aversiva Generalizada Estabelecida por Regras',
    maintainingFunction: 'Preocupação crônica mantida por reforço negativo (ilusão de controle/prevenção) sob raciocínio possibilista ("e se?") em vez de probabilista.',
    coreCognitions: 'Intolerância à incerteza, hiper-responsabilidade por catástrofes improváveis, fusão com cenários hipotéticos.',
    targetHps: ['Autoconhecimento', 'Raciocínio Realisticamente Otimista', 'Autorregulação Emocional', 'Resolutividade e Enfrentamento']
  },
  {
    topographicName: 'Transtorno de Ansiedade Social / Personalidade Evitativa',
    contextualFunctionalName: 'Transtorno por Remoção de Estimulação Aversiva Social / Evitação da Punição Social',
    maintainingFunction: 'Fuga e esquiva ativa/passiva de avaliação social (R-), impedindo extinção do medo e desenvolvimento de repertório interpessoal.',
    coreCognitions: 'Medo intenso de humilhação, rejeição, crítica e exposição de suposta inadequação.',
    targetHps: ['Autoestima', 'Autorregulação Emocional', 'Raciocínio Realisticamente Otimista', 'Imunidade Social', 'Sociabilidade', 'Resolutividade e Enfrentamento']
  },
  {
    topographicName: 'Transtorno do Pânico',
    contextualFunctionalName: 'Transtorno por Remoção de Estimulação Aversiva Interoceptiva',
    maintainingFunction: 'Hipervigilância autonômica seguida de interpretação catastrófica de sinais fisiológicos e comportamentos de segurança/fuga (R-).',
    coreCognitions: 'Confusão entre ativação fisiológica desconfortável e perigo iminente de morte, infarto ou loucura.',
    targetHps: ['Autoestima', 'Autorregulação Emocional', 'Resolutividade e Enfrentamento']
  },
  {
    topographicName: 'Transtorno Obsessivo-Compulsivo (TOC)',
    contextualFunctionalName: 'Transtorno por Remoção Contígua de Estimulação Aversiva Estabelecida por Regras',
    maintainingFunction: 'Rituais compulsivos reforçados negativamente por alívio imediato da angústia (contiguidade / comportamento supersticioso), fortalecendo a regra obsessiva.',
    coreCognitions: 'Fusão pensamento-ação, responsabilidade inflada, necessidade de certeza absoluta.',
    targetHps: ['Raciocínio Realisticamente Otimista', 'Autorregulação Emocional', 'Resolutividade e Enfrentamento']
  },
  {
    topographicName: 'Transtorno de Estresse Pós-Traumático (TEPT)',
    contextualFunctionalName: 'Transtorno por Desamparo sob Estimulação Aversiva Generalizada após Pareamento Agudo',
    maintainingFunction: 'Pareamento respondente agudo com generalização de estímulos aversivos e esquiva cognitiva/situacional que impede o reprocessamento.',
    coreCognitions: 'Mundo totalmente perigoso, hipervigilância permanente, culpa ou impotência generalizada.',
    targetHps: ['Autorregulação Emocional', 'Raciocínio Realisticamente Otimista', 'Resolutividade e Enfrentamento']
  },
  {
    topographicName: 'Compulsões / Controle do Impulso / Dependências',
    contextualFunctionalName: 'Transtorno por Obtenção de Reforçadores Armadilosos',
    maintainingFunction: 'Armadilha de reforço clássico: obtenção imediata de prazer (R+) ou alívio (R-) seguida de punições tardias acumuladas (saúde, finanças, vínculos).',
    coreCognitions: 'Baixa tolerância à frustração/privação, ilusão de controle ("só hoje"), racionalização do alívio imediato.',
    targetHps: ['Hedonismo Responsável', 'Autocontrole', 'Autorregulação Emocional']
  },
  {
    topographicName: 'Transtorno da Personalidade Borderline',
    contextualFunctionalName: 'Hipermobilização de Reforçamento Social sob Múltiplas Operações Estabelecedoras',
    maintainingFunction: 'Respostas emocionais e comportamentais intensas visando mobilizar cuidado/vínculo e evitar abandono sob intensa privação afetiva.',
    coreCognitions: 'Abandono iminente, polarização interpessoal (idealização/desvalorização), vazio e desregulação identitária.',
    targetHps: ['Raciocínio Realisticamente Otimista', 'Autocontrole', 'Autorregulação Emocional', 'Sociabilidade', 'Sensibilidade Social', 'Autoestima']
  },
  {
    topographicName: 'Transtorno da Personalidade Obsessivo-Compulsiva (TPOC)',
    contextualFunctionalName: 'Seguimento Indiscriminado de Regras para Evitação de Punição e Obtenção de Reforçamento Social',
    maintainingFunction: 'Rigidez comportamental e perfeccionismo mantidos por esquiva de crítica/erro (R-) e aprovação condicional (R+), sacrificando prazer e flexibilidade.',
    coreCognitions: 'Regras absolutistas ("devo fazer perfeito"), intolerância ao erro e rigidez moral.',
    targetHps: ['Raciocínio Realisticamente Otimista', 'Autorregulação Emocional', 'Hedonismo Responsável', 'Autoestima']
  },
  {
    topographicName: 'Transtorno da Personalidade Dependente',
    contextualFunctionalName: 'Mediação de Reforçamento',
    maintainingFunction: 'Submissão e transferência de decisões para terceiros (R- de evitar erro/responsabilidade), atrofiando a autoeficácia.',
    coreCognitions: 'Crença central de incompetência/desamparo e necessidade absoluta de um protetor.',
    targetHps: ['Autocontrole', 'Resolutividade e Enfrentamento', 'Autorregulação Emocional', 'Autoestima', 'Sociabilidade']
  }
];

export interface HpCognitivePair {
  limitingThought: string;
  healthyReframing: string;
  distortionTag?: string;
}

export interface HpManualFicha {
  code: string;
  title: string;
  objective: string;
  promptQuestion: string;
}

export interface HpEcosystemManualData {
  hpId: string;
  classification: 'Primária' | 'Secundária';
  linkedDimensions: string[];
  behavioralValues: { name: string; description: string }[];
  healthyMindsetQuotes: string[];
  cognitiveRestructuringTable: HpCognitivePair[];
  manualFichas: HpManualFicha[];
  immersionSources: { type: 'Livro' | 'Filme / Série' | 'Prática / Modelo'; title: string; focus: string }[];
  refinementChecklist: string[];
  keyManualConcepts: string[];
}

export const THP_HP_ECOSYSTEM_CATALOG: Record<string, HpEcosystemManualData> = {
  'hp-autoconhecimento': {
    hpId: 'hp-autoconhecimento',
    classification: 'Primária',
    linkedDimensions: ['Todas as 6D\'s (Base transversal do Sistema THP)'],
    behavioralValues: [
      { name: 'Autorreconhecimento', description: 'Olhar para próprias forças, limites e padrões sem autoengano.' },
      { name: 'Humildade', description: 'Admitir falhas e pontos cegos sem colapsar o próprio valor.' },
      { name: 'Modéstia', description: 'Avaliar conquistas e capacidades de forma proporcional e factual.' },
      { name: 'Simplicidade', description: 'Nomear experiências internas com clareza direta, sem dramatização.' }
    ],
    healthyMindsetQuotes: [
      'Conhecer meus padrões não é me condenar; é ganhar o mapa para escolher diferente.',
      'Entre o estímulo e minha resposta existe um espaço: minha consciência nos 4 níveis.',
      'O que está no meu ponto cego (Vendado) ou Inexplorado só deixa de me controlar quando ganha luz.'
    ],
    cognitiveRestructuringTable: [
      {
        limitingThought: 'Eu simplesmente sou assim, não tem explicação para o que eu faço.',
        healthyReframing: 'Todo comportamento tem função, antecedente, consequência e história formativa identificáveis.',
        distortionTag: 'Fatalismo / Essencialismo'
      },
      {
        limitingThought: 'Se eu olhar de verdade para meus defeitos, vou descobrir que não tenho conserto.',
        healthyReframing: 'Mapear déficits de habilidades é um dado técnico de treino, não uma sentença sobre meu caráter.',
        distortionTag: 'Rotulação'
      },
      {
        limitingThought: 'Eu não sei o que sinto, só fico mal de repente.',
        healthyReframing: 'Posso treinar a leitura corporal e contextual para identificar gatilhos e emoções antes do transbordamento.',
        distortionTag: 'Desamparo Cognitivo'
      }
    ],
    manualFichas: [
      { code: 'F3', title: 'Ser e Gostar de Ser', objective: 'Distinguir traços reais, desejados e impostos por terceiros.', promptQuestion: 'Quais características suas você genuinamente valoriza e quais mantém apenas para agradar?' },
      { code: 'F8', title: 'Mapa de Necessidades Emocionais', objective: 'Identificar quais necessidades emocionais estão em privação ou operação estabelecedora.', promptQuestion: 'Qual necessidade emocional não atendida está por trás do seu mal-estar recente?' },
      { code: 'F9 / F11', title: 'Relações Históricas & 9 Tipos de Experiências', objective: 'Classificar vivências fortalecedoras, enfraquecedoras, sabotadoras e de autonomia.', promptQuestion: 'Que experiências da sua ontogênese moldaram a forma como você reage hoje?' },
      { code: 'F12 / F13 / F14', title: 'Registro Comportamental & Radares 6D / 10 HPs', objective: 'Cruzar topografia, contexto, função e satisfação nas 6 dimensões da vida.', promptQuestion: 'Qual dimensão da vida (DP, DI, DO, DM, DR, DE) está mais drenada hoje e por qual contingência?' }
    ],
    immersionSources: [
      { type: 'Livro', title: 'Manual Cognitivo-Comportamental de Habilidades Psicológicas (Cap. Autoconhecimento)', focus: '4 Níveis de Autoconhecimento e Janela de Conhecimento (Explícito, Vendado, Confidencial, Inexplorado).' },
      { type: 'Prática / Modelo', title: 'Genograma de Habilidades Psicológicas', focus: 'Observar quais HPs foram modeladas ou punidas na família de origem.' },
      { type: 'Prática / Modelo', title: 'Auditoria da Janela de Conhecimento', focus: 'Pedir feedback estruturado a 2 pessoas de confiança para reduzir a zona Vendada.' }
    ],
    refinementChecklist: [
      'Identifico meus pensamentos, emoções e reações somáticas em tempo real (1º Nível)',
      'Reconheço contextos, gatilhos e necessidades emocionais antecedentes (2º Nível)',
      'Compreendo as consequências mantenedoras e armadilhas de reforço das minhas ações (3º Nível)',
      'Conecto padrões atuais à minha história formativa sem me vitimizar (4º Nível)',
      'Peço e acolho feedback externo para iluminar pontos cegos'
    ],
    keyManualConcepts: ['4 Níveis de Autoconhecimento', 'Janela de Conhecimento (Explícito/Vendado/Confidencial/Inexplorado)', '9 Tipos de Experiências', 'Genograma de HPs']
  },

  'hp-autorregulacao': {
    hpId: 'hp-autorregulacao',
    classification: 'Primária',
    linkedDimensions: ['Todas as 6D\'s (Modulação afetiva e fisiológica transversal)'],
    behavioralValues: [
      { name: 'Tolerância ao Desconforto', description: 'Sustentar sensações aversivas transitórias sem fuga impulsiva.' },
      { name: 'Tolerância à Frustração e Incerteza', description: 'Manter funcionalidade quando o resultado foge do previsto.' },
      { name: 'Aceitação Emocional', description: 'Validar a biologia da emoção sem fundir-se a ela.' },
      { name: 'Ética na Expressão', description: 'Modular a intensidade para não ferir a si nem aos outros.' }
    ],
    healthyMindsetQuotes: [
      'Uso as 3 estratégias saudáveis: resolução direta, contemplação ou interpretação inteligente.',
      'Evitação, supressão, dependência e agressividade trazem alívio curto e sofrimento longo.',
      'Desconforto emocional é informação biológica, não uma ordem para agir impulsivamente.'
    ],
    cognitiveRestructuringTable: [
      {
        limitingThought: 'Não suporto sentir essa ansiedade/raiva; preciso que passe agora!',
        healthyReframing: 'A onda emocional tem pico e declínio natural; posso contemplá-la e respirar até a curva autonômica cair.',
        distortionTag: 'Baixa Tolerância à Frustração'
      },
      {
        limitingThought: 'Se eu não explodir ou fugir, vou perder totalmente o controle.',
        healthyReframing: 'Pausar, ancorar o corpo e usar interpretação inteligente é justamente exercer o controle real.',
        distortionTag: 'Catastrofização'
      },
      {
        limitingThought: 'Sentir tristeza ou medo significa que estou retrocedendo ou sou fraco.',
        healthyReframing: 'Emoções desagradáveis fazem parte da fisiologia humana e sinalizam necessidades ou ajustes importantes.',
        distortionTag: 'Raciocínio Emocional'
      }
    ],
    manualFichas: [
      { code: 'T109', title: 'Vocabulário Emocional Otimista & Rótulo Emocional', objective: 'Substituir rótulos catastróficos por descritores emocionais proporcionais e funcionais.', promptQuestion: 'Qual palavra mais precisa e menos catastrófica descreve o que você está sentindo agora?' },
      { code: 'ARE-1', title: '3 Estratégias Saudáveis × 4 Prejudiciais', objective: 'Auditar se a resposta usada foi Resolução/Contemplação/Interpretação ou Evitação/Supressão/Dependência/Agressividade.', promptQuestion: 'Na última crise, qual estratégia prejudical você acionou e qual estratégia saudável poderia substituí-la?' },
      { code: 'ARE-2', title: 'Interpretação Inteligente de Emoções Desagradáveis', objective: 'Decodificar a função adaptativa de medo, raiva, tristeza, frustração, inveja, tédio, solidão e luto.', promptQuestion: 'O que essa emoção está tentando sinalizar que precisa de cuidado, limite ou ajuste?' },
      { code: 'ARE-3', title: 'Protocolo Somático: Respiração, RMP & Mindfulness', objective: 'Aplicar respiração 4-7-8, relaxamento muscular progressivo e contemplação emocional.', promptQuestion: 'Qual foi o seu nível de desconforto (SUDS 0-10) antes e depois da ancoragem somática?' }
    ],
    immersionSources: [
      { type: 'Livro', title: 'Manual THP — Cap. Autorregulação Emocional', focus: '3 estratégias saudáveis, vocabulário emocional e interpretação inteligente das 12 emoções desagradáveis.' },
      { type: 'Prática / Modelo', title: 'Treino Diário de Contemplação Emocional (Mindfulness)', focus: '5 minutos diários observando sensações sem supressão nem julgamento.' },
      { type: 'Prática / Modelo', title: 'Distinção Possibilidade × Probabilidade', focus: 'Treinar desaceleração cognitiva diante de gatilhos ansiosos.' }
    ],
    refinementChecklist: [
      'Nomeio minha emoção usando vocabulário preciso em vez de rótulos catastróficos',
      'Aplico pausa somática (respiração/ancoragem) antes de responder sob alta ativação',
      'Substituo evitação, supressão, dependência e agressividade pelas 3 estratégias saudáveis',
      'Consigo tolerar frustração, privação e incerteza sem abandonar meus valores',
      'Recupero meu equilíbrio basal em tempo progressivamente menor após estressores'
    ],
    keyManualConcepts: ['3 Estratégias Saudáveis vs. 4 Prejudiciais', 'Vocabulário Emocional Otimista (T109)', 'Interpretação Inteligente das Emoções', 'Tolerância ao Desconforto/Incerteza']
  },

  'hp-raciocinio-otimista': {
    hpId: 'hp-raciocinio-otimista',
    classification: 'Primária',
    linkedDimensions: ['Todas as 6D\'s (Processamento cognitivo e avaliação probabilística)'],
    behavioralValues: [
      { name: 'Pragmatismo e Realismo', description: 'Avaliar situações pelos fatos observáveis e probabilidades reais.' },
      { name: 'Ceticismo Saudável', description: 'Questionar pensamentos automáticos como hipóteses, nunca como dogmas.' },
      { name: 'Otimismo Realista', description: 'Enxergar recursos, aprendizado e margem de agência sem negar riscos.' },
      { name: 'Coerência e Justiça', description: 'Evitar duplos-padrões ao julgar a si mesmo e aos outros.' }
    ],
    healthyMindsetQuotes: [
      'Troco o raciocínio possibilista ("e se der tudo errado?") pelo probabilista ("o que os fatos indicam?").',
      'Aplico os 5 passos de criticidade antes de aceitar qualquer pensamento como verdade.',
      'Não uso duplo-padrão: julgo meus erros com a mesma régua justa que uso para quem respeito.'
    ],
    cognitiveRestructuringTable: [
      {
        limitingThought: 'Se existe 1% de chance de dar errado, certamente vai acontecer comigo.',
        healthyReframing: 'Possibilidade não é probabilidade. Os dados mostram que o cenário mais provável é manejável.',
        distortionTag: 'Catastrofização / Possibilismo'
      },
      {
        limitingThought: 'Eu deveria ter previsto tudo e não podia ter cometido esse erro.',
        healthyReframing: 'Transformo "deveria" rígido em preferência realista: eu gostaria de ter acertado, e agora posso corrigir.',
        distortionTag: 'Afirmações de "Deveria"'
      },
      {
        limitingThought: 'A culpa de tudo ter dado errado é 100% minha.',
        healthyReframing: 'No gráfico circular de reatribuição, vários fatores contextuais e terceiros contribuíram para o desfecho.',
        distortionTag: 'Personalização'
      }
    ],
    manualFichas: [
      { code: 'F19', title: 'Gráfico Circular de Reatribuição (Torta da Responsabilidade)', objective: 'Distribuir percentualmente todos os fatores que influenciaram um evento adverso.', promptQuestion: 'Além de você, quais outros fatores e pessoas tiveram parcela percentual nesse resultado?' },
      { code: 'F20', title: 'Exame de Evidências & 5 Passos de Criticidade', objective: 'Confrontar evidências pró e contra o pensamento automático e formular síntese probabilística.', promptQuestion: 'Que fatos objetivos contradizem a conclusão pessimista que sua mente gerou?' },
      { code: 'F21 / F22', title: 'Flexibilidade Cognitiva & Reestruturação Semântica', objective: 'Trocar termos absolutistas ("terrível", "nunca", "tenho que") por linguagem descritiva.', promptQuestion: 'Como você reescreveria essa frase em 3ª pessoa, como se estivesse orientando um amigo?' },
      { code: 'RRO-40', title: 'Questionamento Socrático & Catálogo de 11 Distorções', objective: 'Identificar distorções cognitivas, falácias lógicas e duplos-padrões.', promptQuestion: 'Qual distorção cognitiva está ativa aqui e qual seria o nível mais realista na escala de 5 níveis pessimismo-otimismo?' }
    ],
    immersionSources: [
      { type: 'Livro', title: 'Manual THP — Cap. Raciocínio Realisticamente Otimista', focus: '10 princípios de psicoeducação, 11 distorções cognitivas, falácias e 40 perguntas socráticas.' },
      { type: 'Prática / Modelo', title: 'Exercício de Observação em 3ª Pessoa', focus: 'Narrar o próprio dilema usando o próprio nome em 3ª pessoa para ganhar distância crítica.' },
      { type: 'Prática / Modelo', title: 'Auditoria de Duplos-Padrões', focus: 'Comparar o critério usado consigo versus o critério usado com colegas/amigos.' }
    ],
    refinementChecklist: [
      'Identifico rapidamente as 11 distorções cognitivas clássicas nos meus pensamentos',
      'Substituo "deveres" rígidos por preferências flexíveis e realistas',
      'Diferencio possibilidade remota de probabilidade real com base em evidências',
      'Aplico reatribuição equilibrada (F19) sem hiper-responsabilização',
      'Mantenho linguagem descritiva e otimismo fundamentado em ação diante de contratempos'
    ],
    keyManualConcepts: ['Possibilismo vs. Probabilismo', 'Gráfico de Reatribuição (F19)', '5 Passos de Criticidade', 'Reestruturação Semântica (F22)', '5 Níveis Pessimismo-Otimismo']
  },

  'hp-autoestima': {
    hpId: 'hp-autoestima',
    classification: 'Secundária',
    linkedDimensions: ['Dimensão Pessoal (DP)'],
    behavioralValues: [
      { name: 'Autorreconhecimento', description: 'Reconhecer competências, singularidades e histórico real de superações.' },
      { name: 'Autocuidado', description: 'Zelar por saúde física, aparência, descanso e dignidade pessoal.' },
      { name: 'Autonomia de Valor', description: 'Não terceirizar o próprio valor à aprovação inconstante de terceiros.' },
      { name: 'Realizador', description: 'Nutrir a autoestima por meio de ações coerentes e desenvolvimento contínuo.' }
    ],
    healthyMindsetQuotes: [
      'Eu separo quem eu sou (pessoa) do resultado pontual de um comportamento.',
      'Prefiro ser aceito pelo que realmente sou do que me deformar para ser encaixado.',
      'Minha autoestima se sustenta em 4 alicerces: autocuidado/estética, competências, sociabilidade e valores de sensibilidade.'
    ],
    cognitiveRestructuringTable: [
      {
        limitingThought: 'Cometi um erro, logo sou incompetente e inferior.',
        healthyReframing: 'Comportamento falho não define minha identidade global; erro é dado de ajuste.',
        distortionTag: 'Rotulação / Generalização'
      },
      {
        limitingThought: 'Outras pessoas são muito melhores do que eu; nunca vou alcançar o nível delas.',
        healthyReframing: 'Blindo comparações injustas: comparo minha evolução atual com minha própria linha de base.',
        distortionTag: 'Comparação Injusta'
      },
      {
        limitingThought: 'Não mereço elogios, só foram educados comigo.',
        healthyReframing: 'Acolho reconhecimentos legítimos com gratidão e simplicidade, sem autodepreciação.',
        distortionTag: 'Desqualificação do Positivo'
      }
    ],
    manualFichas: [
      { code: 'F15', title: 'Características Singulares e Compartilhadas', objective: 'Mapear traços únicos e forças compartilhadas que compõem a identidade saudável.', promptQuestion: 'Quais 5 qualidades genuínas você reconhece nos 4 alicerces da sua autoestima?' },
      { code: 'F16', title: 'Histórico de Realizações e Resolutividade', objective: 'Resgatar evidências concretas de competência e superação ao longo da vida.', promptQuestion: 'Quais 3 desafios difíceis você já superou que provam sua capacidade real?' },
      { code: 'F17', title: 'Plano de Desenvolvimento dos 4 Alicerces', objective: 'Criar micro-ações em estética/autocuidado, competências, sociabilidade e valores.', promptQuestion: 'Qual dos 4 alicerces da autoestima precisa de investimento prático nesta semana?' },
      { code: 'F18', title: 'Solicitação de Feedback & Autoperdão (6 Pilares)', objective: 'Solicitar feedback realista e praticar os 6 pilares da autoaceitação e autoperdão.', promptQuestion: 'De qual erro passado você precisa se perdoar hoje para parar de se punir?' }
    ],
    immersionSources: [
      { type: 'Livro', title: 'Manual THP — Cap. Autoestima', focus: '4 alicerces da autoestima, distinção pessoa vs. comportamento, 6 pilares da autoaceitação e blindagem de comparações.' },
      { type: 'Prática / Modelo', title: 'Ser Encaixado × Ser Aceito', focus: 'Auditar situações em que você se anulou para caber em expectativas alheias.' },
      { type: 'Prática / Modelo', title: 'Inventário de Evidências de Valor (F16)', focus: 'Atualizar semanalmente conquistas, atos de integridade e esforços legítimos.' }
    ],
    refinementChecklist: [
      'Separo meu valor como pessoa de erros ou desempenhos pontuais',
      'Cuido ativamente dos 4 alicerces (autocuidado, competências, sociabilidade, valores)',
      'Recebo elogios sem me diminuir ou desqualificar meu esforço',
      'Blindo-me de comparações injustas e redes sociais depreciativas',
      'Pratico autoperdão e voz de Adulto Saudável diante de deslizes'
    ],
    keyManualConcepts: ['4 Alicerces da Autoestima', 'Distinção Pessoa vs. Comportamento', '6 Pilares da Autoaceitação', 'Ser Encaixado vs. Ser Aceito', 'Fichas F15–F18']
  },

  'hp-resolutividade': {
    hpId: 'hp-resolutividade',
    classification: 'Primária',
    linkedDimensions: ['Todas as 6D\'s (Agência, enfrentamento e solução de problemas)'],
    behavioralValues: [
      { name: 'Audácia e Coragem', description: 'Agir com autorregulação mesmo na presença de medo ou desconforto.' },
      { name: 'Engajamento e Ativismo', description: 'Sair da passividade/ruminação para a ação mensurável.' },
      { name: 'Criatividade / Combinatividade', description: 'Gerar múltiplas alternativas antes de escolher a melhor rota.' },
      { name: 'Franqueza e Sinceridade', description: 'Posicionar-se com assertividade e clareza em conflitos.' }
    ],
    healthyMindsetQuotes: [
      'Coragem = Autorregulação Emocional + Enfrentamento Ativo.',
      'Persistência ajusta a estratégia; insistência repete o erro esperando resultado diferente.',
      'Dificuldade não é sinônimo de risco: posso agir mesmo quando o caminho exige esforço.'
    ],
    cognitiveRestructuringTable: [
      {
        limitingThought: 'Esse problema é grande demais; vou esperar me sentir pronto para agir.',
        healthyReframing: 'A prontidão vem da ação em micro-passos. Aplico as 3 etapas: Avaliação, Brainstorming e Execução.',
        distortionTag: 'Esquiva / Perfeccionismo'
      },
      {
        limitingThought: 'Se eu disser não ou me posicionar, vou parecer agressivo ou egoísta.',
        healthyReframing: 'Assertividade protege meus direitos respeitando os direitos do outro (Modelos A, B, C e D).',
        distortionTag: 'Pensamento Dicotômico'
      },
      {
        limitingThought: 'Já tentei uma vez e não deu certo; não adianta tentar de novo.',
        healthyReframing: 'Troco insistência cega por persistência inteligente: ajusto a variável que falhou e testo nova rota.',
        distortionTag: 'Desamparo Aprendido'
      }
    ],
    manualFichas: [
      { code: 'F23', title: 'Matriz de Custo-Benefício (+1..+5 / -1..-5)', objective: 'Avaliar alternativas objetivamente pesando ganhos e custos de curto e longo prazo.', promptQuestion: 'Quais são as 3 alternativas viáveis para seu problema atual e qual pontua melhor na matriz?' },
      { code: 'F24', title: 'Declaração de Direitos & 12 Formas de Dizer Não', objective: 'Consolidar limites pessoais e ensaiar recusas assertivas sem culpa.', promptQuestion: 'Qual direito pessoal você tem negligenciado e qual das 12 formas de dizer não se aplica hoje?' },
      { code: 'REF-3', title: '3 Etapas da Resolução de Problemas', objective: '1) Avaliação (5 complexidades), 2) Brainstorming/Combinatividade, 3) Execução monitorada.', promptQuestion: 'Qual é o micro-passo executável nas próximas 24 horas para tirar esse problema da ruminação?' },
      { code: 'REF-4', title: '4 Fórmulas Assertivas (Modelos A, B, C, D) & Conflitos', objective: 'Estruturar falas assertivas e conduzir resolução colaborativa de conflitos em 4 passos.', promptQuestion: 'Qual conversa difícil você precisa estruturar usando descrição factual + pedido claro?' }
    ],
    immersionSources: [
      { type: 'Livro', title: 'Manual THP — Cap. Resolutividade e Enfrentamento', focus: '3 etapas de resolução, coragem, insistência vs. persistência, 4 fórmulas assertivas e 12 formas de dizer não.' },
      { type: 'Prática / Modelo', title: 'Distinção Dificuldade × Risco', focus: 'Separar tarefas apenas trabalhosas de ameaças reais para vencer a inércia.' },
      { type: 'Prática / Modelo', title: 'Resolução Colaborativa de Conflitos (4 Passos)', focus: 'Treinar negociação ganha-ganha em situações de atrito interpessoal.' }
    ],
    refinementChecklist: [
      'Transformo queixas e ruminações em problemas definidos e micro-passos executáveis',
      'Aplico a matriz custo-benefício (F23) em decisões relevantes',
      'Diferencio dificuldade de risco real e ajo mesmo com desconforto',
      'Comunico limites e recusas com assertividade (sem passividade nem agressividade)',
      'Ajusto rotas com persistência inteligente quando um plano encontra obstáculos'
    ],
    keyManualConcepts: ['Coragem = Autorregulação + Enfrentamento', '3 Etapas da Resolução de Problemas', 'Matriz F23', 'Declaração de Direitos (F24)', '4 Fórmulas Assertivas & 12 Formas de Dizer Não']
  },

  'hp-autocontrole': {
    hpId: 'hp-autocontrole',
    classification: 'Secundária',
    linkedDimensions: ['Dimensão Ocupacional (DO)', 'Dimensão Material (DM)'],
    behavioralValues: [
      { name: 'Priorização e Foco', description: 'Escolher o essencial (Pareto 80/20) em vez de apenas ficar ocupado.' },
      { name: 'Planejamento e Organização', description: 'Estruturar ambiente e rotina para não depender da "força de vontade".' },
      { name: 'Perseverança', description: 'Sustentar consistência com foco no progresso, não na perfeição.' },
      { name: 'Realizador', description: 'Trocar gratificações imediatas armadilosas por resultados duradouros.' }
    ],
    healthyMindsetQuotes: [
      'Força de vontade é uma falácia: eu construo ambiente, rotina e contingências favoráveis.',
      'Estar ocupado não é estar produtivo; aplico a Matriz Urgência × Importância e os 5 filtros.',
      'Consequências imediatas seduzem; consequências tardias constroem minha vida.'
    ],
    cognitiveRestructuringTable: [
      {
        limitingThought: 'Eu não tenho força de vontade suficiente, sempre acabo cedendo.',
        healthyReframing: 'Autocontrole não é dom místico; é engenharia de contexto nos 6 fatores (F31) e gestão de estímulos.',
        distortionTag: 'Falácia da Força de Vontade'
      },
      {
        limitingThought: 'Só um pouquinho hoje não faz mal, amanhã eu retomo firme.',
        healthyReframing: 'Reconheço a armadilha de reforço imediato; protejo meu compromisso de longo prazo hoje.',
        distortionTag: 'Racionalização / Desconto Hiperbólico'
      },
      {
        limitingThought: 'Se eu não conseguir fazer tudo perfeitamente, nem vale a pena começar.',
        healthyReframing: 'Foco no progresso consistente e nos objetivos intermediários (F30), não na perfeição paralisante.',
        distortionTag: 'Pensamento Tudo-ou-Nada'
      }
    ],
    manualFichas: [
      { code: 'F27 / F28', title: 'Esforço × Eficiência & Matriz Urgência × Importância', objective: 'Priorizar atividades de alto retorno (Pareto 80/20) e eliminar drenos de tempo.', promptQuestion: 'Quais 20% das suas ações geram 80% dos seus resultados e quais tarefas urgentes são apenas ruído?' },
      { code: 'F29 / F30', title: 'Rota de Ação & Objetivos Intermediários', objective: 'Desdobrar metas grandes em marcos mensuráveis e recompensáveis.', promptQuestion: 'Qual é o próximo objetivo intermediário verificável desta semana?' },
      { code: 'F31', title: 'Plano de Mudança dos 6 Fatores', objective: 'Alinhar Motivação e Competência nas esferas Pessoal, Social e Contextual.', promptQuestion: 'O que você precisa mudar no ambiente físico e social hoje para tornar o hábito desejado mais fácil?' },
      { code: 'F33 / F34 / F35', title: '5 Tipos de Troca, 5 Filtros & Pirâmide Temporal', objective: 'Classificar trocas (simples/complexas/adiáveis/temporárias/inegociáveis) e organizar agenda anual→diária.', promptQuestion: 'Qual atividade supérflua ou excessiva precisa ser cortada da sua semana agora?' }
    ],
    immersionSources: [
      { type: 'Livro', title: 'Manual THP — Cap. Autocontrole', focus: 'Falácia da força de vontade, 5 fatores de produtividade, Plano dos 6 Fatores (F31) e Pirâmide Temporal (F35–F37).' },
      { type: 'Prática / Modelo', title: 'Auditoria de Armadilhas de Reforço', focus: 'Listar os 3 maiores reforçadores imediatos sabotadores e criar barreiras ambientais.' },
      { type: 'Prática / Modelo', title: 'Protocolo Antiprocrastinação + Urge Surfing', focus: 'Aguardar 3 minutos diante do impulso e iniciar bloco focado de 15 minutos.' }
    ],
    refinementChecklist: [
      'Organizo meu ambiente e rotina (F31) em vez de depender apenas de motivação momentânea',
      'Diferencio estar ocupado de ser produtivo usando Matriz Urgência × Importância (F28)',
      'Resisto a armadilhas de reforço imediato visualizando consequências tardias',
      'Executo metas em objetivos intermediários (F30) com acompanhamento na pirâmide temporal',
      'Aplico os 5 filtros de atividades para proteger energia e foco no essencial'
    ],
    keyManualConcepts: ['Falácia da Força de Vontade', 'Plano de Mudança 6 Fatores (F31)', '5 Tipos de Troca (F33)', '5 Filtros (F34)', 'Pirâmide Temporal (F35–F37)']
  },

  'hp-sociabilidade': {
    hpId: 'hp-sociabilidade',
    classification: 'Secundária',
    linkedDimensions: ['Dimensão Interpessoal (DI)'],
    behavioralValues: [
      { name: 'Civilidade e Cortesia', description: 'Cultivar respeito, cordialidade e boa convivência nos contatos sociais.' },
      { name: 'Expressão de Afeto e Humor', description: 'Tornar as interações calorosas, leves e genuínas.' },
      { name: 'Negociação e Liderança', description: 'Fazer pedidos diretos, dar instruções claras e persuadir com ética.' },
      { name: 'Iniciativa Relacional', description: 'Iniciar, manter e encerrar conversações com naturalidade.' }
    ],
    healthyMindsetQuotes: [
      'Pedidos diretos e claros constroem relações honestas; pedidos disfarçados geram ressentimento.',
      'Comunicação eficaz une conteúdo verbal, paralinguística (tom, volume, velocidade) e postura não-verbal.',
      'Lidar com um "não" com elegância preserva minha dignidade e mantém portas abertas.'
    ],
    cognitiveRestructuringTable: [
      {
        limitingThought: 'Se eu iniciar conversa com alguém, vou parecer inconveniente ou chato.',
        healthyReframing: 'A maioria das pessoas aprecia cordialidade e interesse genuíno; posso testar com perguntas abertas leves.',
        distortionTag: 'Leitura Mental'
      },
      {
        limitingThought: 'Se a pessoa me ama, ela deveria adivinhar o que eu preciso sem eu pedir.',
        healthyReframing: 'Ninguém lê mentes. Fazer pedidos diretos é maturidade comunicacional e facilita a reciprocidade.',
        distortionTag: 'Expectativa Irrealista'
      },
      {
        limitingThought: 'Recebi uma recusa, isso prova que não gostam de mim.',
        healthyReframing: 'Uma negativa se refere à disponibilidade ou preferência naquele pedido, não ao meu valor pessoal.',
        distortionTag: 'Personalização'
      }
    ],
    manualFichas: [
      { code: 'F38', title: 'Autorregistro Semanal de Interações Sociais', objective: 'Mapear iniciativas, conversações, pedidos diretos e respostas obtidas na semana.', promptQuestion: 'Quais 2 interações sociais você iniciou ou conduziu melhor nesta semana?' },
      { code: 'SOC-1', title: 'Treino Paralinguístico & Não-Verbal', objective: 'Calibrar ênfase, latência, volume, tom, velocidade, intercâmbio e 3 zonas de proximidade.', promptQuestion: 'Qual componente paralinguístico (tom, velocidade ou contato visual) mais precisa de ajuste nas suas falas?' },
      { code: 'SOC-2', title: '7 Passos do Feedback Construtivo & 6 Tipos de Feedback', objective: 'Dar feedback específico, respeitoso e orientado a comportamento, sem atacar a pessoa.', promptQuestion: 'Qual feedback construtivo você precisa dar e como estruturá-lo nos 7 passos?' },
      { code: 'SOC-3', title: 'Perguntas Abertas, Conversa Emocional × Racional & 22 Direitos', objective: 'Aprofundar diálogos com perguntas abertas e alinhar o registro emocional/racional da conversa.', promptQuestion: 'Em sua última conversa difícil, o outro precisava de acolhimento emocional ou solução racional?' }
    ],
    immersionSources: [
      { type: 'Livro', title: 'Manual THP — Cap. Sociabilidade', focus: '22 direitos pessoais, 10 etapas do THS, paralinguística, espectro Evitativo–Mobilizador e scripts de conversação.' },
      { type: 'Prática / Modelo', title: 'Observação de Modelos de Comunicação Eficaz', focus: 'Analisar em entrevistas ou colegas como eles usam perguntas abertas, pausas e bom humor.' },
      { type: 'Prática / Modelo', title: 'Exercício dos Pedidos Diretos', focus: 'Substituir 3 insinuações/pedidos disfarçados por pedidos diretos na semana.' }
    ],
    refinementChecklist: [
      'Inicio, mantenho e encerro conversações usando perguntas abertas e escuta ativa',
      'Faço pedidos diretos e claros em vez de insinuações ou cobranças indiretas',
      'Ajusto paralinguística (tom, volume, latência, velocidade) e postura não-verbal ao contexto',
      'Aplico os 7 passos do feedback construtivo e recebo negativas sem rancor',
      'Diferencio o momento de conversa emocional (acolher) de conversa racional (resolver)'
    ],
    keyManualConcepts: ['22 Direitos Pessoais', 'Treinos Paralinguísticos', 'Espectro Evitativo–Introvertido–Extrovertido–Mobilizador', '7 Passos do Feedback Construtivo', 'Autorregistro F38']
  },

  'hp-imunidade-social': {
    hpId: 'hp-imunidade-social',
    classification: 'Primária',
    linkedDimensions: ['Todas as 6D\'s (Autonomia frente à pressão, crítica e manipulação)'],
    behavioralValues: [
      { name: 'Autonomia e Autossuficiência', description: 'Sustentar escolhas próprias sem submissão à aprovação compulsiva.' },
      { name: 'Firmeza e Libertário', description: 'Proteger-se de coerções, chantagens e controles abusivos.' },
      { name: 'Franqueza e Ética', description: 'Posicionar-se com clareza firme sem precisar retribuir agressões.' }
    ],
    healthyMindsetQuotes: [
      'Opinar não é obrigar; preferência alheia não é prescrição para a minha vida.',
      'Ser uma pessoa boa é ter valores éticos; ser "boazinha" é se anular por medo de desagradar.',
      'Separo feedback aperfeiçoador (útil) de crítica depreciadora ou manipulação (descartável).'
    ],
    cognitiveRestructuringTable: [
      {
        limitingThought: 'Se alguém me criticar ou ficar chateado comigo, é porque eu fiz algo errado.',
        healthyReframing: 'Contextualizo a crítica: avalio se é feedback aperfeiçoador ou projeção/manipulação do outro (F25).',
        distortionTag: 'Personalização / Subjugação'
      },
      {
        limitingThought: 'Preciso agradar a todos para ser uma boa pessoa.',
        healthyReframing: 'Pessoas boas têm limites firmes; agradar compulsivamente gera ressentimento e vulnerabilidade a abusos.',
        distortionTag: 'Regra Rígida ("Boazinho")'
      },
      {
        limitingThought: 'Se eu não fizer o que estão pressionando, vão me punir ou me rejeitar.',
        healthyReframing: 'Reconheço o comportamento manipulador (entre os 21 catalogados) e aplico minha fórmula cognitiva de imunização (F26).',
        distortionTag: 'Catastrofização Social'
      }
    ],
    manualFichas: [
      { code: 'F25', title: 'Reatribuição de Culpa & Contextualização da Crítica', objective: 'Separar responsabilidade real de culpabilização abusiva imposta por terceiros.', promptQuestion: 'Essa culpa que você está carregando pertence realmente a uma ação sua ou foi transferida por alguém?' },
      { code: 'F26', title: 'Fórmula Cognitiva de Imunização Social', objective: 'Aplicar o roteiro de blindagem frente a críticas depreciadoras, ironias e pressões.', promptQuestion: 'Qual frase de imunização você usará mentalmente e verbalmente na próxima pressão social?' },
      { code: 'IMS-21', title: 'Radar dos 21 Comportamentos Manipuladores', objective: 'Identificar táticas como vitimização, chantagem, silenciamento, culpabilização, drama e rotulação.', promptQuestion: 'Qual comportamento manipulador aparece com mais frequência no seu convívio e como você costuma reagir?' },
      { code: 'IMS-10', title: '10 Direitos da Imunidade & Pessoa Boa × Boazinha', objective: 'Consolidar os 6 direitos contra a anulação e substituir perfeccionismo por qualidade/progresso.', promptQuestion: 'Onde você tem dito "sim" como "pessoa boazinha" quando sua integridade pedia um "não"?' }
    ],
    immersionSources: [
      { type: 'Livro', title: 'Manual THP — Cap. Imunidade Social', focus: '3 tipos de feedback, 21 comportamentos manipuladores, Fórmula F26, pessoa boa vs. boazinha e 10 direitos.' },
      { type: 'Prática / Modelo', title: 'Treino para Ignorar & Blindagem da Autoestima', focus: 'Praticar não morder iscas de provocação, fofoca ou sarcasmo.' },
      { type: 'Prática / Modelo', title: 'Distinção Rir de Você × Rir com Você / Opinar × Obrigar', focus: 'Treinar discernimento rápido em ambientes familiares e corporativos.' }
    ],
    refinementChecklist: [
      'Diferencio feedback depreciador, motivador e aperfeiçoador antes de absorver uma crítica',
      'Identifico rapidamente táticas manipuladoras (chantagem, vitimização, silenciamento, culpa)',
      'Distingo opinião/preferência alheia de obrigação pessoal',
      'Mantenho meus limites sem culpa paralisante (pessoa boa, não "boazinha")',
      'Lido com erros próprios com foco em aprendizado, sem me render ao perfeccionismo'
    ],
    keyManualConcepts: ['3 Tipos de Feedback', '21 Comportamentos Manipuladores', 'Fórmula de Imunização (F26)', 'Reatribuição de Culpa (F25)', 'Pessoa Boa vs. Boazinha']
  },

  'hp-sensibilidade-social': {
    hpId: 'hp-sensibilidade-social',
    classification: 'Secundária',
    linkedDimensions: ['Dimensão Interpessoal (DI)'],
    behavioralValues: [
      { name: 'Empatia e Compaixão', description: 'Compreender e validar a experiência alheia com interesse genuíno.' },
      { name: 'Benevolência e Generosidade', description: 'Contribuir para o bem-estar do outro sem esperar barganha imediata.' },
      { name: 'Honestidade e Honradez', description: 'Agir com integridade, lealdade e transparência nos vínculos.' },
      { name: 'Cooperação e Perdão', description: 'Construir metacontingências saudáveis e liberar ressentimentos corrosivos.' }
    ],
    healthyMindsetQuotes: [
      'Troco a postura de explorar ou barganhar pela postura madura de doar com limites saudáveis.',
      'Escuta ativa é compreender o universo do outro antes de tentar corrigir ou aconselhar.',
      'Reconhecer as 24 necessidades emocionais humanas nos outros transforma conflitos em conexão.'
    ],
    cognitiveRestructuringTable: [
      {
        limitingThought: 'Se eu ceder ou demonstrar empatia, vão achar que sou fraco ou tirar vantagem.',
        healthyReframing: 'Sensibilidade social aliada à imunidade social é força madura: acolho com firmeza e respeito mútuo.',
        distortionTag: 'Desconfiança Rígida'
      },
      {
        limitingThought: 'As pessoas só se aproximam por interesse; não vale a pena investir nos outros.',
        healthyReframing: 'Existem vínculos baseados em cooperação e reciprocidade genuína; posso cultivá-los com discernimento.',
        distortionTag: 'Generalização Excessiva'
      },
      {
        limitingThought: 'Não preciso elogiar ou demonstrar carinho, a pessoa já sabe que gosto dela.',
        healthyReframing: 'Afeto e reconhecimento não expressos não nutrem o vínculo; elogios específicos fortalecem relações.',
        distortionTag: 'Pressuposto de Transparência'
      }
    ],
    manualFichas: [
      { code: 'F40', title: 'Ativação Programada de Sensibilidade Social', objective: 'Agendar gestos concretos de gentileza, escuta ativa, elogio e cuidado na semana.', promptQuestion: 'Qual gesto concreto de benevolência ou reconhecimento você vai realizar nesta semana?' },
      { code: 'SES-24', title: 'Mapa das 24 Necessidades Emocionais do Outro', objective: 'Identificar qual necessidade emocional está por trás do comportamento difícil de alguém próximo.', promptQuestion: 'Por trás da irritação ou afastamento da outra pessoa, qual necessidade emocional pode estar frustrada?' },
      { code: 'SES-3', title: 'Explorar × Barganhar × Doar & 6 Tipos de Elogio', objective: 'Avaliar a postura interpessoal predominante e praticar elogios genuínos e específicos.', promptQuestion: 'Em seus relacionamentos atuais, onde você tem barganhado quando poderia doar com leveza?' },
      { code: 'SES-4', title: 'Escuta Ativa, 4 Tipos de Amor & Perdão Maduro', objective: 'Praticar escuta sem interrupções/julgamentos e distinguir perdão de reconciliação obrigatória.', promptQuestion: 'Para quem você pode oferecer 10 minutos de escuta ativa total sem dar conselhos não solicitados?' }
    ],
    immersionSources: [
      { type: 'Livro', title: 'Manual THP — Cap. Sensibilidade Social', focus: '3 posturas interpessoais, metacontingência, 24 necessidades emocionais, 6 tipos de elogio e F40.' },
      { type: 'Prática / Modelo', title: 'Distinção Fama × Sucesso × Importância', focus: 'Refletir sobre o impacto humano real das próprias ações nos vínculos.' },
      { type: 'Prática / Modelo', title: '10 Características de Amizade e Amor Saudáveis', focus: 'Usar como régua para nutrir vínculos de qualidade.' }
    ],
    refinementChecklist: [
      'Pratico escuta ativa genuína sem interromper ou invalidar o sentimento alheio',
      'Identifico necessidades emocionais por trás das reações das pessoas próximas',
      'Faço elogios sinceros e específicos regularmente',
      'Adoto postura cooperativa (doar/construir) em vez de explorar ou barganhar',
      'Cultivo perdão maduro, honestidade e respeito mútuo nos vínculos importantes'
    ],
    keyManualConcepts: ['24 Necessidades Emocionais Humanas', 'Explorar vs. Barganhar vs. Doar', '6 Tipos de Elogio', '4 Tipos de Amor (Eros/Storge/Philia/Agape)', 'Ativação Programada (F40)']
  },

  'hp-hedonismo': {
    hpId: 'hp-hedonismo',
    classification: 'Secundária',
    linkedDimensions: ['Dimensão Recreativa (DR)', 'Dimensão Existencial (DE)'],
    behavioralValues: [
      { name: 'Alegria e Entusiasmo', description: 'Engajar-se com vitalidade e presença em experiências nutritivas.' },
      { name: 'Contentamento e Gratidão', description: 'Saborear o que já existe sem cair na esteira hedônica do consumo.' },
      { name: 'Ética e Autointeresse Saudável', description: 'Buscar prazer sem armadilhas de reforço nem prejuízo a si ou a terceiros.' },
      { name: 'Experienciação e Criatividade', description: 'Ampliar o repertório de lazer, descanso, arte e propósito.' }
    ],
    healthyMindsetQuotes: [
      'Distingo os 3 estados de felicidade: Felicidade Plena (FP), Limitada (FL) e Simulada (FS).',
      'Prazer responsável gera vitalidade hoje sem cobrar uma fatura destrutiva amanhã.',
      'Descansar e sentir alegria não são luxos egoístas; são pilares dos 5P\'s (Prazer, Paz, Pertencimento, Propósito, Positividade).'
    ],
    cognitiveRestructuringTable: [
      {
        limitingThought: 'Não tenho tempo para lazer; descansar enquanto há tarefas é preguiça ou culpa.',
        healthyReframing: 'Recreação sustentável restaura energia executiva e previne desamparo/esgotamento; é direito e necessidade.',
        distortionTag: 'Padrões Inflexíveis / Culpa'
      },
      {
        limitingThought: 'Só consigo relaxar se comer exageradamente, comprar ou ficar horas no celular.',
        healthyReframing: 'Esses são reforçadores armadilosos (alívio curto, prejuízo longo). Posso escolher prazeres nutritivos na lista F39.',
        distortionTag: 'Armadilha de Reforço'
      },
      {
        limitingThought: 'Nada mais me dá prazer, então não adianta tentar fazer nada diferente.',
        healthyReframing: 'Na anedonia/desamparo, a ação prazerosa precede a vontade; começo por micro-experiências sensoriais com presença.',
        distortionTag: 'Desesperança / Anedonia'
      }
    ],
    manualFichas: [
      { code: 'F1', title: 'Mapa dos 3 Estados de Felicidade (FP / FL / FS)', objective: 'Diferenciar Felicidade Plena, Limitada e Simulada no estilo de vida atual.', promptQuestion: 'Quais atividades da sua rotina trazem Felicidade Simulada (armadilha) e quais geram Felicidade Plena?' },
      { code: 'F39', title: 'Catálogo das 75 Atividades Recreativas & Agenda de Prazer', objective: 'Ampliar o repertório recreativo saudável de baixo custo e alta presença.', promptQuestion: 'Quais 3 atividades recreativas nutritivas você vai agendar nesta semana com proteção de horário?' },
      { code: 'HED-1', title: 'Declaração de Direitos Hedonistas & Minimalismo', objective: 'Separar Necessidade × Prazer e Preço × Valor, combatendo consumismo compensatório.', promptQuestion: 'Onde você tem confundido preço (consumo) com valor (experiência significativa)?' },
      { code: 'HED-2', title: 'Interpretação Inteligente de Emoções Agradáveis & Savoring', objective: 'Ampliar alegria, gratidão, paz, interesse, esperança, autoconfiança, coragem e alívio.', promptQuestion: 'Qual momento agradável recente você pode saborear por 60 segundos focando nos 5 sentidos?' }
    ],
    immersionSources: [
      { type: 'Livro', title: 'Manual THP — Cap. Hedonismo Responsável', focus: '3 estados de felicidade (F1), armadilhas de reforço, lista de 75 atividades (F39) e meditação para emoções agradáveis.' },
      { type: 'Prática / Modelo', title: 'Exercício "Subtração de Tudo"', focus: 'Imaginar a perda temporária de bens/vínculos cotidianos para reativar gratidão e contentamento.' },
      { type: 'Prática / Modelo', title: 'Equação da Felicidade Integral (5P\'s)', focus: 'Auditar semanalmente Prazer, Paz, Pertencimento, Propósito e Positividade.' }
    ],
    refinementChecklist: [
      'Agendo e protejo momentos reais de lazer e descanso sem culpa',
      'Diferencio prazeres sustentáveis de armadilhas de reforço imediato',
      'Pratico savoring e presença plena para amplificar emoções agradáveis',
      'Distingo necessidade de prazer e preço de valor (minimalismo consciente)',
      'Nutro equilibradamente os 5P\'s (Prazer, Paz, Pertencimento, Propósito e Positividade)'
    ],
    keyManualConcepts: ['3 Estados de Felicidade (FP/FL/FS — F1)', 'Armadilhas de Reforço', 'Lista de 75 Atividades Recreativas (F39)', 'Necessidade vs. Prazer / Preço vs. Valor', 'Interpretação Inteligente de Emoções Agradáveis']
  }
};

/**
 * Núcleo Cerebral Clínico para injeção nos motores de IA do Cortex
 * (Análises, Relatórios, Formulações de Caso, RID, PCI, DFC, THP, TDAH, TDM, Prontuário).
 */
export const CONTEXTUAL_FUNCTIONAL_PROMPT_CORE = `
9. NÚCLEO CONTEXTUAL-FUNCIONAL E SISTEMA THP (Lincoln Poubel & Pedro Rodrigues — Manuais de Referência):
   - TAXONOMIA CONTEXTUAL-FUNCIONAL (além da Topografia DSM/CID): diferenciar sempre TOPOGRAFIA (forma do sintoma) de FUNÇÃO (contingências mantenedoras). Evitar mentalismo, cerebralismo e metaforismo; analisar o comportamento nos 3 níveis de determinação: Filogênese (susceptibilidades temperamentais/reflexos), Ontogênese (pareamento respondente e modelagem operante) e Sociogênese (regras culturais, modelos e agências de controle).
   - MODELO FUNCIONAL DE INTERAÇÃO: Eventos Históricos -> Contexto/Antecedentes (Situação, Privações/Operações Estabelecedoras, Estressores reais ou distorcidos) -> Respostas (Cognitividade, Emotividade, Atividade: déficits, excessos, desamparo, inibição, fuga/esquiva, compensação, reasseguramento, dependência, mobilizadores) -> Consequências Imediatas e Tardias (R+, R-, Ext, P+, P-).
   - ARMADILHAS DE REFORÇO: identificar explicitamente ciclos de reforço imediato (alívio/prazer rápido) seguidos de punição tardia acumulada (custo funcional/relacional).
   - NOMENCLATURA CONTEXTUAL-FUNCIONAL QUANDO PERTINENTE: ex. Depressão como Transtorno por Desamparo Generalizado; TAG como Desamparo e Remoção de Estimulação Aversiva Generalizada Estabelecida por Regras (possibilismo "e se?" vs. probabilismo); Ansiedade Social como Remoção de Estimulação Aversiva Social; Pânico como Remoção de Estimulação Aversiva Interoceptiva; TOC como Remoção Contígua por Regras; Compulsões como Obtenção de Reforçadores Armadilosos; Borderline como Hipermobilização de Reforçamento Social sob Múltiplas Operações Estabelecedoras; TPOC como Seguimento Indiscriminado de Regras; Dependente como Mediação de Reforçamento.
   - EQUAÇÃO DA FELICIDADE INTEGRAL E SISTEMA THP: FI = (10 HPs × 6D's) / 5P's.
     * 5P's: Prazer, Paz, Pertencimento, Propósitos e Positividade.
     * 6D's: Pessoal (DP), Interpessoal (DI), Ocupacional (DO), Material (DM), Recreativa (DR) e Existencial (DE).
     * 5 HPs Primárias (transversais): Autoconhecimento, Autorregulação Emocional, Raciocínio Realisticamente Otimista (RRO), Resolutividade e Enfrentamento, Imunidade Social.
     * 5 HPs Secundárias (específicas por dimensão): Autoestima (DP), Sociabilidade (DI), Sensibilidade Social (DI), Autocontrole (DO/DM), Hedonismo Responsável (DR/DE).
   - 4 NÍVEIS DE AUTOCONHECIMENTO: (1) Topografia pensamentos/emoções/ações, (2) Contextos/antecedentes/necessidades emocionais, (3) Consequências mantenedoras, (4) Histórico formativo.
   - PROCESSO DE DESENVOLVIMENTO PSICOLÓGICO (6 ETAPAS DO PDP): quando propor planos de intervenção ou treino de habilidades, estruturar de forma progressiva em: 1. Motivação -> 2. Autoconhecimento -> 3. Reestruturação & Mentoriação -> 4. Imersão -> 5. Reversão (Simulação, Exposição e Experienciação) -> 6. Refinamento (Avaliação, Feedback e Complementação para reforçadores naturais).
`;
