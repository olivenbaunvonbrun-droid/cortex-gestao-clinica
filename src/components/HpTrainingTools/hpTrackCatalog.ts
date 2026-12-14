/**
 * Mapeamento completo de Ferramentas Terapêuticas do Cortex (BibliotecaAvaliacao F1–F38),
 * Exercícios Interativos THP e Protocolos/Quadros Clínicos Expandidos do Manual Poubel & Rodrigues
 * para cada um dos 10 Ecossistemas de Treinamento de Habilidades Psicológicas.
 */

export interface HpLinkedToolRef {
  toolId: string;
  pdpStage: 'Motivação' | 'Autoconhecimento' | 'Reestruturação' | 'Imersão' | 'Reversão' | 'Refinamento';
  clinicalRole: string;
}

export interface HpExpandedProtocolCard {
  title: string;
  category: 'Protocolo' | 'Tabela Clínica' | 'Script / Fórmula' | 'Checklist / Radar';
  summary: string;
  items: string[];
}

export interface HpTrackResources {
  hpId: string;
  thpExerciseKey?: 'autoestima' | 'rro' | 'autocontrole' | 'sociabilidade' | 'sensibilidade' | 'hedonismo';
  linkedTools: HpLinkedToolRef[];
  expandedProtocols: HpExpandedProtocolCard[];
}

export const HP_TRACK_RESOURCES: Record<string, HpTrackResources> = {
  'hp-autoconhecimento': {
    hpId: 'hp-autoconhecimento',
    linkedTools: [
      { toolId: 'avaliacao_central', pdpStage: 'Autoconhecimento', clinicalRole: 'Formulação clínica integrada de contingências, forças, esquemas e necessidades.' },
      { toolId: 'radar_multidimensional', pdpStage: 'Autoconhecimento', clinicalRole: 'Diagnóstico visual das 18 subescalas nas 6 Dimensões da Vida (6D).' },
      { toolId: 'radar_habilidades', pdpStage: 'Autoconhecimento', clinicalRole: 'Mapeamento polar das 10 Habilidades Psicológicas do Sistema THP.' },
      { toolId: 'linha_vida', pdpStage: 'Autoconhecimento', clinicalRole: 'Mapeamento cronológico-biográfico de experiências fortalecedoras e adversidades (4º Nível).' },
      { toolId: 'genealogia_atributos', pdpStage: 'Autoconhecimento', clinicalRole: 'Genograma transgeracional de forças, déficits e heranças comportamentais.' },
      { toolId: 'exame_atributos_parentais', pdpStage: 'Autoconhecimento', clinicalRole: 'Análise de 52 características dos cuidadores (Nutrição vs. Estressores Parentais).' },
      { toolId: 'exame_provisao_emocional', pdpStage: 'Autoconhecimento', clinicalRole: 'Rastreio histórico de 23 sentimentos e necessidades afetivas na infância.' },
      { toolId: 'exame_atributos_pessoais', pdpStage: 'Reestruturação', clinicalRole: '4 quadrantes de autoimagem ("Sou/Não sou" × "Gosto/Não gosto").' },
      { toolId: 'exame_singulares_compartilhadas', pdpStage: 'Reestruturação', clinicalRole: 'Diferenciação entre traços singulares e pertencimento compartilhado.' },
      { toolId: 'mentalidades_autoconhecimento', pdpStage: 'Reestruturação', clinicalRole: 'Consolidação das mentalidades saudáveis de auto-observação sem autoengano.' },
      { toolId: 'exame_atitudes_dimensoes', pdpStage: 'Imersão', clinicalRole: 'Matriz "O que sou / O que faço / O que tenho" nas 6 dimensões vitais.' },
      { toolId: 'exame_reacoes_sociais', pdpStage: 'Reversão', clinicalRole: 'Espelho sociométrico dos efeitos dos próprios comportamentos no ambiente.' },
      { toolId: 'exame_feedbacks', pdpStage: 'Refinamento', clinicalRole: 'Comparação entre autopercepção e 31 rótulos percebidos por observadores (zona Vendada).' },
      { toolId: 'exame_feedbacks_entrevista', pdpStage: 'Refinamento', clinicalRole: 'Entrevista estruturada de feedback filtrada pelas lentes da Ética e da Ciência.' }
    ],
    expandedProtocols: [
      {
        title: 'Janela de Conhecimento sobre Si (4 Zonas)',
        category: 'Tabela Clínica',
        summary: 'Mapeia o que está visível ou oculto para o paciente e para o ambiente social.',
        items: [
          '1. Explícito: Conhecido por mim e conhecido pelos outros (clareza identitária).',
          '2. Vendado (Ponto Cego): Desconhecido por mim, mas visível aos outros — reduzir via Exame de Feedbacks (F7/F8).',
          '3. Confidencial (Oculto): Conhecido por mim, mas escondido dos outros — avaliar custos de inibição e vergonha.',
          '4. Inexplorado (Latente): Desconhecido por mim e pelos outros — despertar via novas experiências e exposição.'
        ]
      },
      {
        title: 'Classificação dos 9 Tipos de Experiências Formativas (F11)',
        category: 'Checklist / Radar',
        summary: 'Categorias do Manual THP para organizar a história ontogenética sem vitimização.',
        items: [
          'Fortalecedoras: vivências que consolidaram autoeficácia, coragem e competências.',
          'Enfraquecedoras / Sabotadoras: punições, críticas ou superproteção que inibiram repertórios.',
          'De Sofrimento vs. De Elevação: dores processadas vs. marcos de superação e sentido.',
          'Instruidoras & De Responsabilização: regras claras e consequências naturais educativas.',
          'De Socialização, Autonomia/Enfrentamento e Recreativas: repertórios relacionais e hedônicos.'
        ]
      }
    ]
  },

  'hp-autorregulacao': {
    hpId: 'hp-autorregulacao',
    linkedTools: [
      { toolId: 'rid_interacoes', pdpStage: 'Autoconhecimento', clinicalRole: 'Registro detalhado de gatilhos, emoções, respostas motoras e consequências curto/longo prazo.' },
      { toolId: 'mapeamento_estressores', pdpStage: 'Autoconhecimento', clinicalRole: 'Classificação de estressores em Controláveis vs. Incontroláveis para reduzir hiperativação.' },
      { toolId: 'mentalidades_autorregulacao_emocional', pdpStage: 'Reestruturação', clinicalRole: 'Âncoras cognitivas para tolerar ondas emocionais sem supressão nem explosão.' },
      { toolId: 'cartao_enfrentamento', pdpStage: 'Reestruturação', clinicalRole: 'Cartões de bolso para desarmar picos de ansiedade, raiva ou desespero em crise.' },
      { toolId: 'transicao_mecanismo', pdpStage: 'Imersão', clinicalRole: 'Migração de respostas de fuga/esquiva/supressão para estratégias funcionais.' },
      { toolId: 'hierarquia_exposicao_enfrentamento', pdpStage: 'Reversão', clinicalRole: 'Escada graduada (F-I-D / SUDS) para dessensibilização e tolerância ao desconforto.' },
      { toolId: 'acompanhamento_pdp', pdpStage: 'Refinamento', clinicalRole: 'Monitoramento longitudinal da consolidação da Autorregulação Emocional.' }
    ],
    expandedProtocols: [
      {
        title: '3 Estratégias Saudáveis × 4 Estratégias Prejudiciais',
        category: 'Tabela Clínica',
        summary: 'Critério central do Manual THP para auditar o manejo emocional do paciente.',
        items: [
          'SAUDÁVEL 1 — Resolução Direta: agir sobre o estressor quando ele é controlável.',
          'SAUDÁVEL 2 — Contemplação (Mindfulness): observar a sensação corporal sem lutar nem fugir até decair.',
          'SAUDÁVEL 3 — Interpretação Inteligente: decodificar a mensagem adaptativa da emoção (RRO).',
          'PREJUDICIAL 1 — Evitação: fugir de contextos/emoções (reforço negativo que aumenta o medo).',
          'PREJUDICIAL 2 — Supressão: engolir/negar o afeto (gera efeito rebote e somatização).',
          'PREJUDICIAL 3 — Dependência: anestesiar via comida, telas, substâncias ou reasseguramento.',
          'PREJUDICIAL 4 — Agressividade: descarregar tensão ferindo a si, objetos ou terceiros.'
        ]
      },
      {
        title: 'Interpretação Inteligente das 12 Emoções Desagradáveis (T109)',
        category: 'Protocolo',
        summary: 'Função adaptativa de cada emoção para substituir o medo do sentir por leitura inteligente.',
        items: [
          'Medo / Ansiedade: sinaliza preparação e checagem probabilística (Possibilidade ≠ Probabilidade).',
          'Raiva: sinaliza percepção de injustiça ou limite violado — converter em firmeza assertiva.',
          'Tristeza / Luto: sinaliza perda significativa — pede acolhimento, ritmo desacelerado e vínculo.',
          'Frustração / Sobrecarga: sinaliza desalinhamento entre expectativa, recursos e estratégia.',
          'Inveja: sinaliza desejo próprio ainda não transformado em meta de ação.',
          'Tédio / Solidão / Desilusão: sinalizam necessidade de novidade, conexão genuína ou recalibragem.'
        ]
      },
      {
        title: 'Protocolo A.C.A.L.M.E.-S.E. & Ancoragem 5-4-3-2-1',
        category: 'Protocolo',
        summary: 'Roteiro de emergência para picos agudos de pânico, angústia ou raiva.',
        items: [
          'A — Aceite a ansiedade/emoção como onda fisiológica temporária.',
          'C — Contemple as coisas à sua volta (5 coisas que vê, 4 que toca, 3 que ouve, 2 que cheira, 1 que saboreia).',
          'A — Aja apesar do desconforto, em ritmo 30% mais lento.',
          'L — Libere o ar dos pulmões lentamente (ciclo 4-7-8).',
          'M — Mantenha os passos anteriores sem checar sintomas compulsivamente.',
          'E — Examine seus pensamentos com lente probabilística.',
          'S — Sorria / solte maxilar e ombros; E — Espere o futuro com aceitação.'
        ]
      }
    ]
  },

  'hp-raciocinio-otimista': {
    hpId: 'hp-raciocinio-otimista',
    thpExerciseKey: 'rro',
    linkedTools: [
      { toolId: 'exame_evidencias_cognicao', pdpStage: 'Reestruturação', clinicalRole: 'Confronto sistemático de fatos a favor e contra pensamentos catastróficos (T78).' },
      { toolId: 'reestruturacao_semantica', pdpStage: 'Reestruturação', clinicalRole: 'Desconstrução de termos rígidos/fóbicos e redes associativas errôneas (T83).' },
      { toolId: 'despolarizacao_alternativas', pdpStage: 'Reestruturação', clinicalRole: 'Técnica Ponto-Contraponto para construir a alternativa realista intermediária (T88).' },
      { toolId: 'espectro_cognitivo', pdpStage: 'Reestruturação', clinicalRole: 'Posicionamento em 5 níveis: Catastrofismo → Pessimismo → Realismo → Otimismo → Utopismo.' },
      { toolId: 'mentalidades_raciocinio_otimista', pdpStage: 'Reestruturação', clinicalRole: 'Consolidação de premissas probabilísticas e esperança ativa (T32).' },
      { toolId: 'cartao_enfrentamento', pdpStage: 'Imersão', clinicalRole: 'Cartões de bolso validados ética e cientificamente para gatilhos diários (T87).' },
      { toolId: 'exame_duplo_vantagens', pdpStage: 'Reversão', clinicalRole: 'Balanço decisório filtrando fantasias catastróficas e utópicas (T177).' }
    ],
    expandedProtocols: [
      {
        title: 'Os 5 Passos de Criticidade & Possibilismo vs. Probabilismo',
        category: 'Protocolo',
        summary: 'Método passo a passo do Manual THP para testar qualquer pensamento automático.',
        items: [
          'Passo 1 — Capturar a hipótese: transformar afirmação absoluta em hipótese testável.',
          'Passo 2 — Checar evidências: listar fatos verificáveis (nunca sentimentos) pró e contra.',
          'Passo 3 — Testar probabilidade: distinguir "é possível (1%)" de "é provável (>50%)".',
          'Passo 4 — Eliminar duplos-padrões: aplicar a mesma régua justa que usaria com um amigo.',
          'Passo 5 — Formular síntese RRO + ação: resposta realista com margem de agência.'
        ]
      },
      {
        title: 'Catálogo das 11 Distorções Cognitivas & Perguntas Socráticas',
        category: 'Checklist / Radar',
        summary: 'Principais distorções mapeadas no capítulo RRO do Manual THP.',
        items: [
          'Pensamento Tudo-ou-Nada / Dicotômico -> "Existe um meio-termo realista entre 0 e 100?"',
          'Catastrofização / Adivinhação -> "Qual é o cenário mais provável baseado nos fatos?"',
          'Leitura Mental -> "Tenho prova concreta do que o outro pensou ou estou supondo?"',
          'Personalização / Hiper-responsabilização -> "No gráfico circular (F19), que outros fatores atuaram?"',
          'Afirmações de "Deveria" -> "Posso trocar essa obrigação rígida por uma preferência flexível?"',
          'Rotulação, Filtro Mental, Desqualificação do Positivo, Generalização e Raciocínio Emocional.'
        ]
      }
    ]
  },

  'hp-autoestima': {
    hpId: 'hp-autoestima',
    thpExerciseKey: 'autoestima',
    linkedTools: [
      { toolId: 'exame_desenvolvimento_autoestima', pdpStage: 'Autoconhecimento', clinicalRole: 'Diagnóstico e plano de investimento nos alicerces da autoestima (T61).' },
      { toolId: 'exame_atributos_pessoais', pdpStage: 'Autoconhecimento', clinicalRole: '4 quadrantes de autoimagem ("Sou/Gosto", "Sou/Não gosto", metas de self - T46).' },
      { toolId: 'exame_singulares_compartilhadas', pdpStage: 'Autoconhecimento', clinicalRole: 'Mapeamento de qualidades singulares e pertencimento compartilhado (T47).' },
      { toolId: 'analise_modelos_pessoais', pdpStage: 'Reestruturação', clinicalRole: 'Discriminação de modelos atuais vs. modelos ideais para atualização de repertório (T62/T63).' },
      { toolId: 'mentalidades_autoestima', pdpStage: 'Reestruturação', clinicalRole: 'Âncoras cognitivas de amor-próprio, autocompaixão e dignidade incondicional (T31).' },
      { toolId: 'rid_interacoes', pdpStage: 'Imersão', clinicalRole: 'Rastreio de episódios de autocrítica, vergonha e esquemas de defectividade (T64).' },
      { toolId: 'transicao_mecanismo', pdpStage: 'Reversão', clinicalRole: 'Migração do modo Pai Punitivo / autodepreciação para o Adulto Saudável (T65).' },
      { toolId: 'exame_feedbacks_entrevista', pdpStage: 'Refinamento', clinicalRole: 'Coleta estruturada de validação realista com pessoas de confiança (T43).' }
    ],
    expandedProtocols: [
      {
        title: 'Os 4 Alicerces da Autoestima (Manual THP)',
        category: 'Tabela Clínica',
        summary: 'Pilares práticos que sustentam uma autoestima sólida e mensurável.',
        items: [
          '1. Estética & Autocuidado: cuidar da saúde, sono, aparência e vitalidade sem obsessão.',
          '2. Competências: reconhecer habilidades adquiridas e investir em aprendizado contínuo.',
          '3. Sociabilidade: cultivar vínculos nutritivos onde você é aceito pelo que realmente é.',
          '4. Valores de Sensibilidade: agir com integridade, honestidade, generosidade e ética.'
        ]
      },
      {
        title: '6 Pilares da Autoaceitação & Ser Encaixado × Ser Aceito',
        category: 'Protocolo',
        summary: 'Desarmamento da vergonha tóxica e do perfeccionismo performático.',
        items: [
          'Distinção Pessoa × Comportamento: um erro pontual não define minha dignidade global.',
          'Ser Encaixado = deformar-se para agradar; Ser Aceito = ser valorizado com autenticidade.',
          'Autoperdão Maduro: reconhecer o erro, reparar o que for possível, extrair lição e encerrar a autopunição.',
          'Blindagem de Comparações: comparar minha evolução de hoje apenas com minha própria linha de base.'
        ]
      }
    ]
  },

  'hp-resolutividade': {
    hpId: 'hp-resolutividade',
    linkedTools: [
      { toolId: 'mapeamento_estressores', pdpStage: 'Autoconhecimento', clinicalRole: 'Inventário de pendências e discriminação entre Controlável vs. Incontrolável (T126).' },
      { toolId: 'exame_duplo_vantagens', pdpStage: 'Reestruturação', clinicalRole: 'Matriz matemática de prós/contras ponderados para decisões difíceis (T177).' },
      { toolId: 'mentalidades_resolutividade_enfrentamento', pdpStage: 'Reestruturação', clinicalRole: 'Regras de agência, variabilidade comportamental e enfrentamento ativo (T35).' },
      { toolId: 'cartao_enfrentamento', pdpStage: 'Imersão', clinicalRole: 'Cartões de ação para vencer a paralisia diante de tarefas aversivas (T87).' },
      { toolId: 'transicao_mecanismo', pdpStage: 'Imersão', clinicalRole: 'Substituição de esquiva/ruminação por comportamento resolutivo (T65).' },
      { toolId: 'hierarquia_exposicao_enfrentamento', pdpStage: 'Reversão', clinicalRole: 'Escada métrica F-I-D (Frequência, Incômodo, Dificuldade) para enfrentamento gradual (T130).' },
      { toolId: 'acompanhamento_pdp', pdpStage: 'Refinamento', clinicalRole: 'Acompanhamento estruturado de execução e consolidação da HP (T181).' }
    ],
    expandedProtocols: [
      {
        title: '4 Fórmulas Assertivas (Modelos A, B, C, D) & 12 Formas de Dizer Não',
        category: 'Script / Fórmula',
        summary: 'Scripts diretos do Manual THP para posicionar-se com clareza sem passividade nem agressividade.',
        items: [
          'Modelo A (Assertividade Simples): "Eu prefiro / não posso / decidi X."',
          'Modelo B (Empático): "Compreendo sua necessidade de X, porém no momento eu preciso de Y."',
          'Modelo C (Fato + Impacto + Pedido): "Quando ocorre X, o impacto é Y; peço que façamos Z."',
          'Modelo D (Disco Arranhado): repetir calmamente o limite sem entrar em debates manipulativos.',
          'Recusas limpas: Não direto • Não com alternativa • Não adiado ("respondo amanhã") • Não sem justificativa excessiva.'
        ]
      },
      {
        title: '3 Etapas da Resolução de Problemas & Coragem',
        category: 'Protocolo',
        summary: 'Fórmula: Coragem = Autorregulação Emocional + Enfrentamento Ativo.',
        items: [
          'Etapa 1 — Avaliação: definir o problema em termos concretos e mensurar sua complexidade.',
          'Etapa 2 — Brainstorming / Combinatividade: gerar no mínimo 4 alternativas sem censura prévia.',
          'Etapa 3 — Matriz (+1..+5 / -1..-5) e Execução: escolher a melhor rota, executar micro-passo e revisar.',
          'Distinção Chave: Persistência ajusta a estratégia; Insistência repete o mesmo erro esperando resultado diferente.'
        ]
      }
    ]
  },

  'hp-autocontrole': {
    hpId: 'hp-autocontrole',
    thpExerciseKey: 'autocontrole',
    linkedTools: [
      { toolId: 'exame_atitudes_dimensoes', pdpStage: 'Autoconhecimento', clinicalRole: 'Auditoria de congruência entre identidade, ações diárias e resultados materiais/ocupacionais (T52).' },
      { toolId: 'mapeamento_estressores', pdpStage: 'Autoconhecimento', clinicalRole: 'Mapeamento de gargalos e distrações que sabotam a rotina produtiva (T126).' },
      { toolId: 'mentalidades_autocontrole', pdpStage: 'Reestruturação', clinicalRole: 'Substituição da falácia da "força de vontade" por engenharia de rotina (T36).' },
      { toolId: 'exame_duplo_vantagens', pdpStage: 'Reestruturação', clinicalRole: 'Confronto entre reforçadores imediatos armadilosos e ganhos tardios (T177).' },
      { toolId: 'transicao_mecanismo', pdpStage: 'Imersão', clinicalRole: 'Troca de ciclos de procrastinação/compulsão por hábitos estruturados (T65).' },
      { toolId: 'acompanhamento_pdp', pdpStage: 'Reversão', clinicalRole: 'Trilha completa de acompanhamento de metas, fontes e 10 exercícios práticos (T181).' },
      { toolId: 'acompanhamento_pme', pdpStage: 'Refinamento', clinicalRole: 'Integração PME+PDP quando há esquemas de autodisciplina insuficiente ou fracasso (T180).' }
    ],
    expandedProtocols: [
      {
        title: 'Plano de Mudança dos 6 Fatores (F31 — Fim da Falácia da Força de Vontade)',
        category: 'Tabela Clínica',
        summary: 'Engenharia comportamental completa para sustentar hábitos sem depender de motivação momentânea.',
        items: [
          '1. Motivação Pessoal: conectar o hábito a valores reais e recompensas intermediárias.',
          '2. Competência Pessoal: quebrar em micro-passos treináveis (Objetivos Intermediários F30).',
          '3. Motivação Social: comprometimento público e parceiros de responsabilidade.',
          '4. Competência Social: pedir apoio, mentoria ou instrução técnica.',
          '5. Motivação Contextual: tornar o ambiente visualmente convidativo ao hábito desejado.',
          '6. Competência Contextual: criar fricção/barreiras físicas contra tentações e armadilhas de reforço.'
        ]
      },
      {
        title: '5 Filtros de Atividades (F34), 5 Tipos de Troca (F33) & Pirâmide Temporal',
        category: 'Protocolo',
        summary: 'Gestão do tempo e produtividade baseada em Pareto 80/20 e Matriz Urgência × Importância.',
        items: [
          '5 Filtros: Eliminar supérfluas -> Limitar excessivas -> Proteger recreativas -> Delegar urgentes não importantes -> Priorizar essenciais.',
          '5 Tipos de Troca: Simples, Complexas, Adiáveis, Temporárias e Inegociáveis.',
          'Pirâmide Temporal (F35–F37): Visão Anual -> Marcos Mensais -> Blocos Semanais -> 3 Prioridades Diárias.'
        ]
      }
    ]
  },

  'hp-sociabilidade': {
    hpId: 'hp-sociabilidade',
    thpExerciseKey: 'sociabilidade',
    linkedTools: [
      { toolId: 'exame_reacoes_sociais', pdpStage: 'Autoconhecimento', clinicalRole: 'Mapeamento das reações que seus comportamentos provocam em contextos sociais/profissionais (T53).' },
      { toolId: 'exame_feedbacks', pdpStage: 'Autoconhecimento', clinicalRole: 'Alinhamento perceptivo entre como você se vê e como o grupo o percebe (T41).' },
      { toolId: 'mentalidades_sociabilidade', pdpStage: 'Reestruturação', clinicalRole: 'Crenças saudáveis sobre conversação, pedidos diretos e manejo de negativas (T37).' },
      { toolId: 'analise_modelos_pessoais', pdpStage: 'Imersão', clinicalRole: 'Estudo de modelos de comunicação fluente, carisma e liderança ética (T62/T63).' },
      { toolId: 'hierarquia_exposicao_enfrentamento', pdpStage: 'Reversão', clinicalRole: 'Exposição graduada para iniciar conversas, falar em público e fazer pedidos diretos (T130).' },
      { toolId: 'exame_feedbacks_entrevista', pdpStage: 'Refinamento', clinicalRole: 'Treino real de dar e receber feedback construtivo com pessoas próximas (T43).' }
    ],
    expandedProtocols: [
      {
        title: 'Treino Paralinguístico, Não-Verbal & 3 Zonas de Proximidade',
        category: 'Checklist / Radar',
        summary: 'Calibragem dos componentes observáveis da comunicação eficaz (Manual THP).',
        items: [
          'Paralinguística: Volume audível • Tom modulado • Velocidade pausada • Latência equilibrada • Ênfase clara.',
          'Não-Verbal: Contato visual natural • Postura aberta • Expressão facial congruente • Gestos ilustrativos.',
          '3 Zonas de Proximidade: Íntima, Pessoal e Social — respeitar o espaço e sinais corporais do outro.',
          'Conversa Emocional × Racional: validar o sentimento antes de propor soluções técnicas.'
        ]
      },
      {
        title: '7 Passos do Feedback Construtivo & Pedidos Diretos',
        category: 'Script / Fórmula',
        summary: 'Estrutura para comunicar elogios, ajustes e pedidos sem ruído ou defensividade.',
        items: [
          '1. Escolher momento/local reservado • 2. Iniciar com contexto respeitoso • 3. Descrever o comportamento observável (nunca rotular a pessoa).',
          '4. Explicar o impacto concreto • 5. Ouvir a perspectiva do outro • 6. Pactuar mudança específica • 7. Agradecer a abertura.',
          'Pedidos Diretos: "Gostaria que você fizesse X até Y. Isso é possível para você?" (eliminar insinuações).'
        ]
      }
    ]
  },

  'hp-imunidade-social': {
    hpId: 'hp-imunidade-social',
    linkedTools: [
      { toolId: 'analise_criticos', pdpStage: 'Autoconhecimento', clinicalRole: 'Classificação dos críticos em 4 quadrantes: Ignorante, Repetidor, Pesquisador e Pensante (T150).' },
      { toolId: 'exame_feedbacks', pdpStage: 'Autoconhecimento', clinicalRole: 'Mapeamento de rótulos recebidos e nível de vulnerabilidade ao julgamento externo (T41).' },
      { toolId: 'espectro_cognitivo', pdpStage: 'Reestruturação', clinicalRole: 'Descatastrofização diante de críticas, rejeições e pressão de grupo (T157).' },
      { toolId: 'despolarizacao_alternativas', pdpStage: 'Reestruturação', clinicalRole: 'Quebra de extremos ("todos me odeiam" vs. "preciso agradar a todos" - T88).' },
      { toolId: 'mentalidades_imunidade_social', pdpStage: 'Reestruturação', clinicalRole: 'Consolidação de autonomia emocional e neutralidade reativa frente a ataques (T34).' },
      { toolId: 'cartao_enfrentamento', pdpStage: 'Imersão', clinicalRole: 'Fórmula cognitiva de imunização pronta para momentos de cobrança ou ironia (T87).' },
      { toolId: 'exame_feedbacks_entrevista', pdpStage: 'Refinamento', clinicalRole: 'Aplicação dos Filtros Científico e Ético sobre críticas recebidas (T43).' }
    ],
    expandedProtocols: [
      {
        title: 'Radar dos 21 Comportamentos Manipuladores (Manual THP)',
        category: 'Checklist / Radar',
        summary: 'Nomear a tática manipuladora reduz imediatamente seu poder coercitivo.',
        items: [
          'Coerção Emocional: Vitimização • Culpabilização • Chantagem • Drama • Silenciamento (tratamento de gelo) • Afastamento punitivo.',
          'Distorção & Ataque: Mentira • Dissimulação • Negação • Inferiorização • Subjugação • Intimidação • Rotulação • Fofoca.',
          'Sedução & Controle Indireto: Bajulação • Barganha • Sedução • Impressionismo • Justificação • Desculpismo • Bloqueio material.'
        ]
      },
      {
        title: 'Pessoa "Boa" × Pessoa "Boazinha" & 3 Tipos de Feedback',
        category: 'Tabela Clínica',
        summary: 'Diferenciação essencial para estabelecer limites sem culpa.',
        items: [
          'Feedback Depreciador: visa humilhar ou controlar -> descartar e aplicar imunização.',
          'Feedback Motivador: reconhece valor e progresso -> acolher com gratidão.',
          'Feedback Aperfeiçoador: aponta ajuste concreto com respeito -> avaliar pelo filtro ético/científico.',
          'Pessoa Boa: ética, empática e com limites firmes. Pessoa "Boazinha": anula-se por medo de desagradar.',
          'Regra de Ouro: Opinar ≠ Obrigar | Preferência alheia ≠ Prescrição para minha vida.'
        ]
      }
    ]
  },

  'hp-sensibilidade-social': {
    hpId: 'hp-sensibilidade-social',
    thpExerciseKey: 'sensibilidade',
    linkedTools: [
      { toolId: 'exame_provisao_emocional', pdpStage: 'Autoconhecimento', clinicalRole: 'Consciência sobre provisão afetiva recebida e oferecida nos vínculos (T51).' },
      { toolId: 'exame_atributos_parentais', pdpStage: 'Autoconhecimento', clinicalRole: 'Compreensão da modelagem familiar de empatia, cuidado e respeito (T48).' },
      { toolId: 'exame_reacoes_sociais', pdpStage: 'Autoconhecimento', clinicalRole: 'Leitura sensível do impacto das próprias atitudes sobre pessoas próximas (T53).' },
      { toolId: 'mentalidades_sensibilidade_social', pdpStage: 'Reestruturação', clinicalRole: 'Premissas de empatia integral, cooperação, perdão maduro e benevolência (T38).' },
      { toolId: 'rid_interacoes', pdpStage: 'Imersão', clinicalRole: 'Análise funcional de conflitos relacionais e necessidades emocionais em jogo (T64).' },
      { toolId: 'exame_feedbacks', pdpStage: 'Refinamento', clinicalRole: 'Verificação da percepção de cuidado, justiça e afeto por parte do convívio (T41).' }
    ],
    expandedProtocols: [
      {
        title: '3 Posturas Interpessoais (Explorar × Barganhar × Doar) & 6 Tipos de Elogio',
        category: 'Tabela Clínica',
        summary: 'Desenvolvimento de metacontingências saudáveis e vínculos nutritivos.',
        items: [
          'Explorar: buscar vantagem unilateral -> destrói confiança e isola.',
          'Barganhar: só oferecer cuidado mediante troca contabilizada -> gera tensão e cobrança.',
          'Doar (com limites): contribuir genuinamente para o bem-estar alheio preservando a própria dignidade.',
          '6 Tipos de Elogio: 1) Aparência/estilo • 2) Competência/habilidade • 3) Esforço/processo • 4) Caráter/valores • 5) Impacto positivo em você • 6) Reconhecimento em público.'
        ]
      },
      {
        title: '4 Tipos de Amor, Escuta Ativa & Perdão Maduro',
        category: 'Protocolo',
        summary: 'Recursos práticos para aprofundar intimidade, amizade e cooperação.',
        items: [
          '4 Tipos de Amor: Eros (atração/paixão) • Storge (afeto familiar/cuidado) • Philia (amizade/admiração) • Agape (benevolência/compaixão).',
          'Escuta Ativa: presença sem celular + validar emoção + parafrasear o essencial + perguntar antes de aconselhar.',
          'Perdão Maduro: liberar ressentimento corrosivo para preservar sua paz (perdoar ≠ aceitar abuso ou manter vínculo tóxico).'
        ]
      }
    ]
  },

  'hp-hedonismo': {
    hpId: 'hp-hedonismo',
    thpExerciseKey: 'hedonismo',
    linkedTools: [
      { toolId: 'satisfacao_multidimensional', pdpStage: 'Autoconhecimento', clinicalRole: 'Mapeamento do Índice de Satisfação Geral (ISG) e fontes de gratificação nas 6D\'s (T2).' },
      { toolId: 'radar_multidimensional', pdpStage: 'Autoconhecimento', clinicalRole: 'Calibragem visual das esferas Recreativa, Existencial e de Qualidade de Vida (T39).' },
      { toolId: 'mentalidades_hedonismo_responsavel', pdpStage: 'Reestruturação', clinicalRole: 'Combate à culpa ao descansar e equilíbrio dever × prazer sustentável (T29).' },
      { toolId: 'exame_atitudes_dimensoes', pdpStage: 'Imersão', clinicalRole: 'Alinhamento entre valores existenciais, lazer real e rotina cotidiana (T52).' },
      { toolId: 'exame_duplo_vantagens', pdpStage: 'Reversão', clinicalRole: 'Diferenciação entre prazeres sustentáveis e armadilhas de reforço imediato (T177).' },
      { toolId: 'acompanhamento_pdp', pdpStage: 'Refinamento', clinicalRole: 'Consolidação semanal da rotina de lazer, descanso e 5P\'s da Felicidade (T181).' }
    ],
    expandedProtocols: [
      {
        title: 'Os 3 Estados de Felicidade (F1) & Necessidade × Prazer',
        category: 'Tabela Clínica',
        summary: 'Diagnóstico da qualidade do prazer na rotina do paciente.',
        items: [
          'Felicidade Plena (FP): prazer presente + coerência ética + consequências tardias saudáveis.',
          'Felicidade Limitada (FL): prazer restrito por culpa, padrões inflexíveis ou falta de repertório recreativo.',
          'Felicidade Simulada (FS — Armadilha): alívio/euforia imediata seguida de ressaca emocional, financeira ou física.',
          'Minimalismo Consciente: separar Preço (custo de consumo) de Valor (experiência que nutre os 5P\'s).'
        ]
      },
      {
        title: 'Interpretação Inteligente das 8 Emoções Agradáveis & Savoring',
        category: 'Protocolo',
        summary: 'Ampliar a retenção neural de experiências positivas (Broaden-and-Build + Manual THP).',
        items: [
          '8 Emoções Agradáveis a cultivar: Alegria • Gratidão • Paz • Interesse • Esperança • Autoconfiança • Coragem • Alívio.',
          'Exercício "Subtração de Tudo": imaginar temporariamente a ausência de um bem/vínculo cotidiano para reativar gratidão real.',
          'Agenda F39 (Repertório Recreativo): manter ao menos 3 micro-prazeres diários (5–15 min) e 1 atividade recreativa plena semanal sem culpa.'
        ]
      }
    ]
  }
};
