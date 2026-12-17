/**
 * Contextual-Functional & THP Clinical Enrichment Map for all PsicoMetrik tools.
 * Grounded in:
 * - Livro 1: Manual Diagnóstico Contextual-Funcional dos Transtornos Psicológicos (Poubel & Rodrigues)
 * - Livro 2: Manual Cognitivo-Comportamental de Habilidades Psicológicas (Poubel & Rodrigues)
 */

export interface PsicometrikManualProfile {
  code: string;
  manualRef: string;
  primaryHp: string;
  synergisticHps: string[];
  pdpStage: string;
  linked6Ds: string[];
  linked5Ps: string[];
  contextualFocus: string;
  interpretationRule: string;
  goldenQuestion: string;
  nextRecommendedTools: string[];
}

const DEFAULT_PROFILE: PsicometrikManualProfile = {
  code: 'THP',
  manualRef: 'Manuais Contextual-Funcional (Livro 1) & Habilidades Psicológicas (Livro 2)',
  primaryHp: 'Autoconhecimento & Autorregulação',
  synergisticHps: ['Raciocínio Realisticamente Otimista (RRO)', 'Resolutividade e Enfrentamento'],
  pdpStage: 'Etapa 2–4 do PDP (Autoconhecimento, Reestruturação & Imersão)',
  linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional'],
  linked5Ps: ['Paz', 'Positividade', 'Propósito'],
  contextualFocus:
    'Diferenciar topografia (forma do sintoma) de função (contingências antecedentes, estressores reais vs. distorcidos e reforçamento curto vs. longo prazo).',
  interpretationRule:
    'Interprete pontuações baixas ou itens não marcados estritamente como ausência/déficit conforme a polaridade do instrumento, sem extrapolar confirmações inexistentes.',
  goldenQuestion:
    'Qual necessidade emocional ou estressor está no pano de fundo desse padrão, e qual ganho imediato (R-/R+) tem mantido essa resposta apesar do custo futuro?',
  nextRecommendedTools: ['F17 (RID)', 'F18 (Transição para Mecanismo Funcional)', 'F28 (Acompanhamento PDP)'],
};

export const PSICOMETRIK_MANUAL_PROFILES: Record<string, PsicometrikManualProfile> = {
  satisfacao_multidimensional: {
    code: 'F1 (T2)',
    manualRef: 'Livro 2 — Cap. 2 (Equação FI: 10 HPs × 6D\'s / 5P\'s) & F1 (p. 336)',
    primaryHp: 'Autoconhecimento & Hedonismo Responsável',
    synergisticHps: ['Resolutividade e Enfrentamento', 'Autocontrole'],
    pdpStage: 'Etapa 1 do PDP — Motivação, Valores & Linha de Base das 6D\'s',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional', 'Material', 'Recreativa', 'Existencial'],
    linked5Ps: ['Prazer', 'Paz', 'Pertencimento', 'Propósito', 'Positividade'],
    contextualFocus:
      'Avalia o equilíbrio de reforçadores naturais nas 6 Dimensões da Vida (6D\'s) e identifica áreas de privação crônica que funcionam como Operações Estabelecedoras para sofrimento ou desamparo.',
    interpretationRule:
      'Dimensões com satisfação baixa (<50%) sinalizam privações reforçadoras que aumentam vulnerabilidade a armadilhas de reforço; dimensões altas são reservas protetivas.',
    goldenQuestion:
      'Qual das 6 dimensões da sua vida hoje está mais privada de reforçadores genuínos e qual micro-ação realista elevaria esse índice na próxima semana?',
    nextRecommendedTools: ['F5 (Radar Multidimensional)', 'F6 (Radar de HPs)', 'F28 (Acompanhamento PDP)'],
  },
  avaliacao_central: {
    code: 'F2 (T32)',
    manualRef: 'Livro 2 — Cap. 5 (Autoconhecimento, 4 Níveis) & F2 (p. 337)',
    primaryHp: 'Autoconhecimento',
    synergisticHps: ['Raciocínio Realisticamente Otimista (RRO)', 'Autoestima'],
    pdpStage: 'Etapa 2 do PDP — Autoconhecimento nos 4 Níveis',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Existencial'],
    linked5Ps: ['Paz', 'Positividade', 'Propósito'],
    contextualFocus:
      'Integra contingências disfuncionais, necessidades frustradas, esquemas (EIDs), forças de assinatura, HPs prioritárias e contingências curativas em uma formulação funcional única.',
    interpretationRule:
      'Cruzar sempre os itens de maior gravidade com as forças de assinatura e contingências curativas para evitar formulação exclusivamente centrada em déficit.',
    goldenQuestion:
      'Quais forças e contingências curativas você já possui hoje que podem servir de alavanca para enfraquecer esses esquemas desadaptativos?',
    nextRecommendedTools: ['F4 (Linha da Vida)', 'F17 (RID)', 'F18 (Transição para Mecanismo Funcional)'],
  },
  genealogia_atributos: {
    code: 'F3 (T35)',
    manualRef: 'Livro 2 — Cap. 5 (4º Nível: Filogênese, Ontogênese e Sociogênese) & F3 (p. 338)',
    primaryHp: 'Autoconhecimento',
    synergisticHps: ['Autoestima', 'Imunidade Social'],
    pdpStage: 'Etapa 2 do PDP — Autoconhecimento (4º Nível: Histórico Formativo)',
    linked6Ds: ['Pessoal', 'Interpessoal'],
    linked5Ps: ['Pertencimento', 'Paz'],
    contextualFocus:
      'Mapeia modelagem transgeracional e regras familiares herdadas (sociogênese), diferenciando repertórios aprendidos de essência imutável.',
    interpretationRule:
      'Diferenciar virtudes herdadas (recursos a preservar) de padrões disfuncionais modelados (repertórios passíveis de atualização no PDP).',
    goldenQuestion:
      'Quais padrões da sua linhagem familiar você escolhe honrar e manter, e quais regras antigas já não servem à vida que você quer construir?',
    nextRecommendedTools: ['F11 (Atributos Parentais)', 'F16 (Modelos Pessoais)', 'F12 (Provisão Emocional)'],
  },
  linha_vida: {
    code: 'F4 (T37)',
    manualRef: 'Livro 1 — Cap. 1.3 (Histórico Formativo) & Livro 2 — F4 (p. 339)',
    primaryHp: 'Autoconhecimento',
    synergisticHps: ['Autoestima', 'Autorregulação Emocional'],
    pdpStage: 'Etapa 2 do PDP — Autoconhecimento (4º Nível: Biografia)',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Existencial'],
    linked5Ps: ['Propósito', 'Paz', 'Positividade'],
    contextualFocus:
      'Reconstrói a curva biográfica de experiências fortalecedoras (recursos) e adversidades (origens de sensibilidade emocional, esquemas e desamparo).',
    interpretationRule:
      'Conectar eventos negativos precoces às contingências atuais mantenedoras (evitar determinismo: passado explica a origem, presente mantém a função).',
    goldenQuestion:
      'Olhando sua linha do tempo, que aprendizados de resiliência emergiram nos vales mais difíceis e como eles se conectam às suas reações hoje?',
    nextRecommendedTools: ['F12 (Provisão Emocional)', 'F17 (RID)', 'F28-B (PME+PDP)'],
  },
  radar_multidimensional: {
    code: 'F5 (T39)',
    manualRef: 'Livro 2 — Cap. 2 (6D\'s em 18 Subesferas) & F5 (p. 340)',
    primaryHp: 'Autoconhecimento',
    synergisticHps: ['Autocontrole', 'Hedonismo Responsável'],
    pdpStage: 'Etapa 2 do PDP — Diagnóstico Visual de Equilíbrio Vital',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional', 'Material', 'Recreativa', 'Existencial'],
    linked5Ps: ['Prazer', 'Paz', 'Pertencimento', 'Propósito', 'Positividade'],
    contextualFocus:
      'Exibe graficamente onde há excesso de investimento (sobrecarga) versus negligência (privação crônica) nas 18 subesferas das 6D\'s.',
    interpretationRule:
      'Priorizar as 2–3 subesferas mais baixas com maior impacto transversal sobre as demais (efeito dominó positivo).',
    goldenQuestion:
      'Se você pudesse elevar em 2 pontos apenas duas fatias deste radar nos próximos 30 dias, quais gerariam o maior alívio na sua rotina?',
    nextRecommendedTools: ['F6 (Radar de HPs)', 'F13 (Atitudes nas Dimensões)', 'F28 (Acompanhamento PDP)'],
  },
  radar_habilidades: {
    code: 'F6 (T41)',
    manualRef: 'Livro 2 — Cap. 2.3 (As 10 HPs) & F6/F14 (p. 341, 349)',
    primaryHp: 'Todas as 10 Habilidades Psicológicas',
    synergisticHps: ['Autoconhecimento', 'Autocontrole', 'Resolutividade e Enfrentamento'],
    pdpStage: 'Etapa 2 do PDP — Priorização da Trilha THP',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional', 'Existencial'],
    linked5Ps: ['Paz', 'Positividade', 'Pertencimento', 'Propósito'],
    contextualFocus:
      'Identifica a distribuição entre HPs transversais (Autoconhecimento, Autorregulação, RRO) e HPs específicas/sociais, definindo a ordem ótima de treinamento.',
    interpretationRule:
      'Notas 1–4 indicam déficits prioritários de treino; notas 8–10 indicam forças que podem servir de andaime para treinar as demais.',
    goldenQuestion:
      'Qual habilidade com nota baixa hoje está gerando o maior custo emocional, e qual habilidade forte você pode usar como apoio para treiná-la?',
    nextRecommendedTools: ['IHP-PR Digital', 'F28 (Acompanhamento PDP)', 'Ecossistemas Individuais de HP'],
  },
  exame_feedbacks: {
    code: 'F7 (T41)',
    manualRef: 'Livro 2 — Cap. 5 (Autoconhecimento Interpessoal) & F7 (p. 342)',
    primaryHp: 'Autoconhecimento & Sensibilidade Social',
    synergisticHps: ['Imunidade Social', 'Sociabilidade'],
    pdpStage: 'Etapa 2 & 6 do PDP — Pontos Cegos & Feedback Extraconsultório',
    linked6Ds: ['Interpessoal', 'Ocupacional'],
    linked5Ps: ['Pertencimento', 'Paz'],
    contextualFocus:
      'Confronta autopercepção versus percepção de múltiplos observadores, revelando pontos cegos relacionais e discrepâncias de impacto social.',
    interpretationRule:
      'Diferenciar convergências consistentes (dados objetivos de ajuste) de críticas isoladas/enviesadas (alvo de Imunidade Social).',
    goldenQuestion:
      'Onde a percepção das pessoas próximas coincide com a sua, e qual ponto cego chamou mais atenção para ajustarmos na prática?',
    nextRecommendedTools: ['F8 (Entrevista e Filtros de Feedback)', 'F14 (Reações Sociais)', 'F25 (Tipos de Críticos)'],
  },
  exame_feedbacks_entrevista: {
    code: 'F8 (T43)',
    manualRef: 'Livro 2 — Cap. 5 & Cap. 10 (Filtros Ético e Científico) & F8 (p. 343)',
    primaryHp: 'Autoconhecimento & Imunidade Social',
    synergisticHps: ['Autoestima', 'Raciocínio Realisticamente Otimista (RRO)'],
    pdpStage: 'Etapa 2–3 do PDP — Filtragem Racional de Feedbacks',
    linked6Ds: ['Interpessoal', 'Pessoal'],
    linked5Ps: ['Paz', 'Pertencimento'],
    contextualFocus:
      'Aplica filtros de verificabilidade factual e ética sobre feedbacks recebidos, separando feedback aperfeiçoador de manipulação ou rótulo depreciativo.',
    interpretationRule:
      'Validar apenas feedbacks verificáveis e eticamente respeitosos como metas de ajuste; rejeitar rótulos globais sobre o valor pessoal.',
    goldenQuestion:
      'Passando esse feedback pelo filtro dos fatos e da ética, o que há nele de útil para seu crescimento e o que pertence apenas ao limite do outro?',
    nextRecommendedTools: ['F25 (Análise dos Tipos de Críticos)', 'F9 (Atributos Pessoais)', 'F21 (Cartão de Enfrentamento)'],
  },
  exame_atributos_pessoais: {
    code: 'F9 (T46)',
    manualRef: 'Livro 2 — Cap. 5 & 6 (Quadrantes do Autoconceito) & F9 (p. 344)',
    primaryHp: 'Autoestima & Autoconhecimento',
    synergisticHps: ['Raciocínio Realisticamente Otimista (RRO)'],
    pdpStage: 'Etapa 2–3 do PDP — Reconciliação do Autoconceito',
    linked6Ds: ['Pessoal', 'Existencial'],
    linked5Ps: ['Positividade', 'Paz', 'Propósito'],
    contextualFocus:
      'Organiza a autoimagem nos 4 quadrantes operacionais ("Sou e gosto", "Sou e não gosto", "Não sou e gostaria", "Não sou e gosto de não ser"), transformando autocrítica difusa em projeto comportamental.',
    interpretationRule:
      'Excesso de itens em "Sou e não gosto" sem contraponto em "Sou e gosto" sugere viés negativo/esquema de defectividade.',
    goldenQuestion:
      'Qual característica de "Não sou e gostaria de ser" pode virar uma meta comportamental observável neste mês?',
    nextRecommendedTools: ['F10 (Singulares e Compartilhadas)', 'F15 (Desenvolvimento da Autoestima)', 'F28 (PDP)'],
  },
  exame_singulares_compartilhadas: {
    code: 'F10 (T47)',
    manualRef: 'Livro 2 — Cap. 5 & 6 (Identidade Singular vs. Pertencimento) & F10 (p. 345)',
    primaryHp: 'Autoestima & Autoconhecimento',
    synergisticHps: ['Sociabilidade', 'Imunidade Social'],
    pdpStage: 'Etapa 2–3 do PDP — Diferenciação Saudável do Self',
    linked6Ds: ['Pessoal', 'Interpessoal'],
    linked5Ps: ['Pertencimento', 'Positividade'],
    contextualFocus:
      'Equilibra senso de singularidade (valor único) e características compartilhadas (pertencimento humano), combatendo tanto o esquema de Isolamento Social quanto a dependência de encaixe.',
    interpretationRule:
      'Observar se o paciente desvaloriza suas singularidades (vergonha/alienação) ou ignora semelhanças (hipercompensação/isolamento).',
    goldenQuestion:
      'Como suas características singulares enriquecem os grupos dos quais você participa sem precisar se deformar para ser aceito?',
    nextRecommendedTools: ['F15 (Desenvolvimento da Autoestima)', 'F31 (Mentalidades de Autoestima)'],
  },
  exame_atributos_parentais: {
    code: 'F11 (T48)',
    manualRef: 'Livro 1 — Cap. 1.3 & Livro 2 — Cap. 5 (Experiências Formativas) & F11 (p. 346)',
    primaryHp: 'Autoconhecimento',
    synergisticHps: ['Autoestima', 'Autorregulação Emocional'],
    pdpStage: 'Etapa 2 do PDP — 4º Nível (Ontogênese & Origem Esquemática)',
    linked6Ds: ['Pessoal', 'Interpessoal'],
    linked5Ps: ['Paz', 'Pertencimento'],
    contextualFocus:
      'Quantifica nutrição parental versus estressores parentais precoces (controle coercitivo, negligência, crítica, instabilidade), explicando a formação de EIDs e regras rígidas.',
    interpretationRule:
      'Correlacionar altos estressores parentais com hipóteses de EIDs (sem afirmar diagnóstico definitivo sem entrevista clínica).',
    goldenQuestion:
      'Que estratégias você precisou aprender para sobreviver emocionalmente a esses estilos parentais — e quais delas hoje já não precisam mais comandar sua vida adulta?',
    nextRecommendedTools: ['F12 (Provisão Emocional)', 'F16 (Modelos Pessoais)', 'F28-B (PME+PDP)'],
  },
  exame_provisao_emocional: {
    code: 'F12 (T51)',
    manualRef: 'Livro 2 — Cap. 5 (Necessidades Emocionais & Privação) & F12 (p. 347)',
    primaryHp: 'Autoconhecimento & Autoestima',
    synergisticHps: ['Sociabilidade', 'Sensibilidade Social'],
    pdpStage: 'Etapa 2 do PDP — Mapeamento de Privações Afetivas',
    linked6Ds: ['Pessoal', 'Interpessoal'],
    linked5Ps: ['Pertencimento', 'Paz', 'Prazer'],
    contextualFocus:
      'Mapeia carências históricas nas necessidades emocionais básicas (afeto, validação, proteção, autonomia), explicando operações estabelecedoras de busca desesperada ou esquiva de intimidade.',
    interpretationRule:
      'Identificar as privações mais severas para orientar reparentalização limitada e construção de vínculos adultos recíprocos.',
    goldenQuestion:
      'De que formas saudáveis e adultas você pode começar a prover hoje — para si e em vínculos recíprocos — o que faltou na sua história?',
    nextRecommendedTools: ['F17 (RID)', 'F28-B (PME+PDP)', 'F37 (Mentalidades de Sociabilidade)'],
  },
  exame_atitudes_dimensoes: {
    code: 'F13 (T52)',
    manualRef: 'Livro 2 — Cap. 5 (Congruência Ser–Fazer–Ter nas 6D\'s) & F13 (p. 348)',
    primaryHp: 'Autoconhecimento & Autocontrole',
    synergisticHps: ['Resolutividade e Enfrentamento', 'Autoestima'],
    pdpStage: 'Etapa 2–3 do PDP — Congruência Identidade × Ação × Resultado',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional', 'Material', 'Recreativa', 'Existencial'],
    linked5Ps: ['Propósito', 'Positividade', 'Prazer'],
    contextualFocus:
      'Alinha valores/identidade ("O que sou"), repertório comportamental ("O que faço") e consequências produzidas ("O que tenho") em cada uma das 6D\'s.',
    interpretationRule:
      'Lacunas entre "O que sou" e "O que faço" indicam barreiras comportamentais (esquiva, procrastinação ou déficit de HP específica).',
    goldenQuestion:
      'Em qual dimensão suas ações diárias estão mais desalinhadas de quem você é e do que deseja construir?',
    nextRecommendedTools: ['F5 (Radar Multidimensional)', 'F27 (Exame Duplo de Vantagens)', 'F28 (PDP)'],
  },
  exame_reacoes_sociais: {
    code: 'F14 (T53)',
    manualRef: 'Livro 1 — Cap. 1.2 (Contingências Sociais) & Livro 2 — F14 (p. 349)',
    primaryHp: 'Sensibilidade Social & Autoconhecimento',
    synergisticHps: ['Sociabilidade', 'Imunidade Social'],
    pdpStage: 'Etapa 2 & 5 do PDP — Consequências Interpessoais & Reversão',
    linked6Ds: ['Interpessoal', 'Ocupacional'],
    linked5Ps: ['Pertencimento', 'Paz'],
    contextualFocus:
      'Evidencia a função social dos comportamentos do paciente (como suas topografias evocam acolhimento, afastamento, conflito ou submissão no ambiente).',
    interpretationRule:
      'Analisar padrões recorrentes de reações adversas recebidas como pistas de déficits em assertividade, sensibilidade ou regulação.',
    goldenQuestion:
      'Que ajuste específico na sua forma de se comunicar mudaria a resposta que as pessoas costumam ter diante dessa atitude?',
    nextRecommendedTools: ['F7 (Exame de Feedbacks)', 'F37 (Sociabilidade)', 'F38 (Sensibilidade Social)'],
  },
  exame_desenvolvimento_autoestima: {
    code: 'F15 (T61)',
    manualRef: 'Livro 2 — Cap. 6 (HP Autoestima: Autoapreciação & Autoinvestimento) & F15 (p. 350)',
    primaryHp: 'Autoestima',
    synergisticHps: ['Autocontrole', 'Raciocínio Realisticamente Otimista (RRO)'],
    pdpStage: 'Etapa 3–5 do PDP — Plano de Autoinvestimento',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional'],
    linked5Ps: ['Positividade', 'Paz', 'Prazer'],
    contextualFocus:
      'Converte autoestima de sentimento passivo em comportamento operacional de autocuidado, competência, autonomia e coerência de valores.',
    interpretationRule:
      'Comparar autoapreciação atual com ações concretas de autoinvestimento para evitar tanto autodepreciação quanto inércia.',
    goldenQuestion:
      'Qual dos 5 pilares da autoestima (estética/saúde, competências, estilo interpessoal, autonomia ou valores) pede um investimento prático esta semana?',
    nextRecommendedTools: ['F16 (Modelos Pessoais)', 'F31 (Mentalidades de Autoestima)', 'F28 (PDP)'],
  },
  analise_modelos_pessoais: {
    code: 'F16 (T62–T63)',
    manualRef: 'Livro 2 — Cap. 3 (Etapa 3: Mentoriação) & Cap. 6 (Modelos) & F16 (p. 351)',
    primaryHp: 'Autoestima & Autoconhecimento',
    synergisticHps: ['Resolutividade e Enfrentamento', 'Sociabilidade'],
    pdpStage: 'Etapa 3–4 do PDP — Mentoriação & Imersão em Modelos Funcionais',
    linked6Ds: ['Pessoal', 'Ocupacional', 'Existencial'],
    linked5Ps: ['Propósito', 'Positividade'],
    contextualFocus:
      'Substitui modelagem inconsciente de figuras punitivas/limitantes por mentoriação intencional de modelos saudáveis com filtro crítico.',
    interpretationRule:
      'Extrair comportamentos observáveis e replicáveis dos modelos ideais (evitando idealização utópica).',
    goldenQuestion:
      'Diante do seu desafio atual, que atitude concreta um dos seus modelos ideais adotaria nos primeiros 5 minutos?',
    nextRecommendedTools: ['F18 (Transição para Mecanismo Funcional)', 'F28 (PDP)'],
  },
  rid_interacoes: {
    code: 'F17 (T64)',
    manualRef: 'Livro 1 — Fig. 1 (p. 12–14) & Livro 2 — F12/F17 (Análise Funcional Completa)',
    primaryHp: 'Autoconhecimento & Autorregulação Emocional',
    synergisticHps: ['Raciocínio Realisticamente Otimista (RRO)', 'Autocontrole'],
    pdpStage: 'Etapa 2–3 do PDP — Análise Funcional & Armadilhas de Reforço',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional'],
    linked5Ps: ['Paz', 'Positividade'],
    contextualFocus:
      'Decompõe o episódio em Contexto (Situação + Necessidade + Estressores Reais/Distorcidos) → Respostas (Cognição, Emoção, Ação) → Consequências Imediatas (R-/R+) vs. Finais (P+/P-).',
    interpretationRule:
      'Destacar explicitamente a Armadilha de Reforço: qual alívio/ganho imediato reforça o comportamento disfuncional apesar do prejuízo cumulativo.',
    goldenQuestion:
      'Qual foi o ganho ou alívio imediato que seu comportamento produziu na hora, e qual custo silencioso ele cobrou depois?',
    nextRecommendedTools: ['F18 (Transição para Mecanismo Funcional)', 'F19 (Exame de Evidências)', 'F21 (Cartão de Enfrentamento)'],
  },
  transicao_mecanismo: {
    code: 'F18 (T65)',
    manualRef: 'Livro 1 — Reabilitação por HPs & Livro 2 — F18 (p. 353)',
    primaryHp: 'Raciocínio Realisticamente Otimista (RRO) & Resolutividade',
    synergisticHps: ['Autoestima', 'Autorregulação Emocional', 'Autocontrole'],
    pdpStage: 'Etapa 3–5 do PDP — Reestruturação & Reversão Comportamental',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional'],
    linked5Ps: ['Paz', 'Positividade', 'Propósito'],
    contextualFocus:
      'Confronta lado a lado o Mecanismo Disfuncional (armadilha de curto prazo) com o Mecanismo Funcional (nova topografia com reforçamento sustentável de longo prazo).',
    interpretationRule:
      'Verificar se a alternativa funcional desenhada é comportamentalmente executável e reforçadora o suficiente para competir com o hábito antigo.',
    goldenQuestion:
      'O que precisa estar pronto no seu ambiente para facilitar a execução do Mecanismo Funcional na próxima vez que o gatilho surgir?',
    nextRecommendedTools: ['F21 (Cartão de Enfrentamento)', 'F24 (Hierarquia de Exposição)', 'F28 (PDP)'],
  },
  exame_evidencias_cognicao: {
    code: 'F19 (T78)',
    manualRef: 'Livro 2 — Cap. 7 (HP Raciocínio Realisticamente Otimista) & F19 (p. 354)',
    primaryHp: 'Raciocínio Realisticamente Otimista (RRO)',
    synergisticHps: ['Autorregulação Emocional', 'Autoestima'],
    pdpStage: 'Etapa 3 do PDP — Reestruturação Cognitiva Factual',
    linked6Ds: ['Pessoal', 'Ocupacional', 'Interpessoal'],
    linked5Ps: ['Paz', 'Positividade'],
    contextualFocus:
      'Separa fatos verificáveis de interpretações/estressores distorcidos, combatendo possibilismo (tratar 1% de chance como certeza), falácias e vieses de confirmação.',
    interpretationRule:
      'Avaliar se o pensamento alternativo é verdadeiramente probabilístico e baseado em evidências (não positividade tóxica/utópica).',
    goldenQuestion:
      'Diante das evidências concretas a favor e contra, qual é o cenário mais provável — e não apenas o pior cenário imaginável?',
    nextRecommendedTools: ['F20 (Reestruturação Semântica)', 'F21 (Cartão de Enfrentamento)', 'F26 (Espectro Cognitivo)'],
  },
  reestruturacao_semantica: {
    code: 'F20 (T83)',
    manualRef: 'Livro 2 — Cap. 7 (Regras Verbais & Fusão Semântica) & F20 (p. 355)',
    primaryHp: 'Raciocínio Realisticamente Otimista (RRO)',
    synergisticHps: ['Autoconhecimento', 'Autoestima'],
    pdpStage: 'Etapa 3 do PDP — Flexibilização de Regras Verbais',
    linked6Ds: ['Pessoal', 'Existencial'],
    linked5Ps: ['Paz', 'Positividade'],
    contextualFocus:
      'Desfaz associações verbais rígidas (ex.: "errar = fracasso", "dizer não = egoísmo", "racional = frio") que funcionam como estressores distorcidos.',
    interpretationRule:
      'Destacar a substituição de sinônimos punitivos por definições funcionais e proporcionais.',
    goldenQuestion:
      'Quando você redefine esse conceito com clareza factual, que peso emocional desnecessário deixa de existir?',
    nextRecommendedTools: ['F21 (Cartão de Enfrentamento)', 'F22 (Despolarização)', 'F32 (Mentalidades RRO)'],
  },
  cartao_enfrentamento: {
    code: 'F21 (T87)',
    manualRef: 'Livro 2 — Cap. 7 & 8 (Auto-instrução & Regulação em Crise) & F21 (p. 356)',
    primaryHp: 'Raciocínio Realisticamente Otimista (RRO) & Autorregulação Emocional',
    synergisticHps: ['Imunidade Social', 'Autocontrole'],
    pdpStage: 'Etapa 3–5 do PDP — Ancoragem Intersessão',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional'],
    linked5Ps: ['Paz', 'Positividade'],
    contextualFocus:
      'Cria estímulos discriminativos verbais saudáveis de acesso rápido para interromper automatismos em momentos de alta ativação emocional.',
    interpretationRule:
      'Validar convicção subjetiva (>70%) e clareza prática; frases genéricas perdem eficácia sob estresse agudo.',
    goldenQuestion:
      'Em qual momento exato da sua rotina você vai reler este cartão para que ele entre em ação antes do impulso automático?',
    nextRecommendedTools: ['Gerador de Cartão WhatsApp (PNG)', 'F24 (Hierarquia de Exposição)'],
  },
  despolarizacao_alternativas: {
    code: 'F22 (T88)',
    manualRef: 'Livro 2 — Cap. 7 (Combate à Falsa Dicotomia / Pensamento Tudo-ou-Nada) & F22',
    primaryHp: 'Raciocínio Realisticamente Otimista (RRO)',
    synergisticHps: ['Resolutividade e Enfrentamento', 'Sensibilidade Social'],
    pdpStage: 'Etapa 3 do PDP — Flexibilidade Cognitiva',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional'],
    linked5Ps: ['Paz', 'Positividade'],
    contextualFocus:
      'Desarma a falácia da falsa dicotomia (extremos rígidos) construindo soluções intermediárias viáveis e eticamente equilibradas.',
    interpretationRule:
      'Verificar se a alternativa intermediária integra evidências de ambos os polos sem cair em passividade ou perfeccionismo.',
    goldenQuestion:
      'Entre os dois extremos que sua mente apresentou, qual caminho intermediário preserva seus valores e é realmente executável hoje?',
    nextRecommendedTools: ['F26 (Espectro Cognitivo)', 'F27 (Exame Duplo de Vantagens)'],
  },
  mapeamento_estressores: {
    code: 'F23 (T126)',
    manualRef: 'Livro 1 — Cap. 1.2.1 (Estressores Reais vs. Distorcidos) & Livro 2 — Cap. 9 (Resolutividade)',
    primaryHp: 'Resolutividade e Enfrentamento',
    synergisticHps: ['Autorregulação Emocional', 'Raciocínio Realisticamente Otimista (RRO)'],
    pdpStage: 'Etapa 4–5 do PDP — Discriminação de Controle & Ação Resolutiva',
    linked6Ds: ['Ocupacional', 'Pessoal', 'Material', 'Interpessoal'],
    linked5Ps: ['Paz', 'Propósito'],
    contextualFocus:
      'Separa estressores reais controláveis (alvo de resolução direta) de incontroláveis (alvo de contemplação/aceitação ativa) e estressores distorcidos (alvo de RRO).',
    interpretationRule:
      'Acompanhar proporção controlável vs. incontrolável; tentar controlar o incontrolável gera esgotamento e desamparo.',
    goldenQuestion:
      'Dos estressores controláveis listados, qual é o menor micro-passo executável em 10 minutos para romper a paralisia?',
    nextRecommendedTools: ['F24 (Hierarquia de Exposição)', 'F27 (Exame Duplo de Vantagens)', 'F35 (Resolutividade)'],
  },
  hierarquia_exposicao_enfrentamento: {
    code: 'F24 (T130)',
    manualRef: 'Livro 2 — Cap. 3 (Etapa 5: Reversão/Exposição) & Cap. 9 (Resolutividade)',
    primaryHp: 'Resolutividade e Enfrentamento & Autorregulação Emocional',
    synergisticHps: ['Autocontrole', 'Imunidade Social'],
    pdpStage: 'Etapa 5 do PDP — Reversão (Exposição Graduada & Dessensibilização)',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional'],
    linked5Ps: ['Paz', 'Positividade', 'Propósito'],
    contextualFocus:
      'Quebra o ciclo de esquiva mantida por Reforçamento Negativo (R-) expondo o paciente gradualmente do menor ao maior índice F-I-D até a habituação.',
    interpretationRule:
      'Iniciar sempre pelos degraus de dificuldade baixa/moderada para gerar experiências de domínio e evitar recaída na esquiva.',
    goldenQuestion:
      'Qual degrau inicial desta hierarquia você se compromete a enfrentar esta semana, e qual técnica de autorregulação levará junto?',
    nextRecommendedTools: ['F21 (Cartão de Enfrentamento)', 'F28 (Acompanhamento PDP)'],
  },
  analise_criticos: {
    code: 'F25 (T150)',
    manualRef: 'Livro 2 — Cap. 10 (HP Imunidade Social — 4 Tipos de Críticos) & F25',
    primaryHp: 'Imunidade Social',
    synergisticHps: ['Autoestima', 'Raciocínio Realisticamente Otimista (RRO)'],
    pdpStage: 'Etapa 3–5 do PDP — Blindagem contra Crítica & Manipulação',
    linked6Ds: ['Interpessoal', 'Ocupacional', 'Pessoal'],
    linked5Ps: ['Paz', 'Pertencimento'],
    contextualFocus:
      'Classifica a origem da crítica (Ignorante, Repetidor, Pesquisador, Pensante) para neutralizar controle aversivo social e dependência de aprovação.',
    interpretationRule:
      'Alta reatividade a críticos Ignorantes/Repetidores aponta necessidade de treino em Fórmula de Imunização (F26) e 10 Direitos da Imunidade.',
    goldenQuestion:
      'A pessoa que fez essa crítica tem conhecimento factual e intenção construtiva (Pesquisador/Pensante), ou está apenas reagindo por ruído/hábito?',
    nextRecommendedTools: ['F26 (Espectro Cognitivo)', 'F34 (Mentalidades de Imunidade Social)', 'Arsenal THP (10 Direitos)'],
  },
  espectro_cognitivo: {
    code: 'F26 (T157)',
    manualRef: 'Livro 2 — Cap. 7 & 10 (Espectro Catastrofismo → Realismo → Otimismo → Utopismo)',
    primaryHp: 'Imunidade Social & Raciocínio Realisticamente Otimista (RRO)',
    synergisticHps: ['Autorregulação Emocional', 'Autoestima'],
    pdpStage: 'Etapa 3–4 do PDP — Calibragem Realístico-Otimista',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Ocupacional'],
    linked5Ps: ['Paz', 'Positividade'],
    contextualFocus:
      'Posiciona a cognição automática nos 5 degraus do espectro, substituindo tanto o catastrofismo paralisante quanto o utopismo ingênuo pela lente Realístico-Otimista.',
    interpretationRule:
      'Foco terapêutico está no deslocamento mensurável dos polos extremos para a faixa Realismo/Otimismo Factual.',
    goldenQuestion:
      'Em qual ponto do espectro sua mente se fixou hoje, e qual formulação une fatos reais com ação construtiva?',
    nextRecommendedTools: ['F19 (Exame de Evidências)', 'F21 (Cartão de Enfrentamento)'],
  },
  exame_duplo_vantagens: {
    code: 'F27 (T177)',
    manualRef: 'Livro 2 — Cap. 11 (HP Autocontrole — Tomada de Decisão) & F27',
    primaryHp: 'Autocontrole & Resolutividade e Enfrentamento',
    synergisticHps: ['Raciocínio Realisticamente Otimista (RRO)'],
    pdpStage: 'Etapa 4–5 do PDP — Quebra de Paralisia Decisória & Armadilhas',
    linked6Ds: ['Ocupacional', 'Material', 'Interpessoal', 'Pessoal'],
    linked5Ps: ['Propósito', 'Paz'],
    contextualFocus:
      'Torna explícitas as consequências de curto e longo prazo de duas rotas concorrentes, desarmando impulsividade e procrastinação por ambivalência.',
    interpretationRule:
      'Verificar se os pesos atribuídos refletem valores duradouros (longo prazo) ou apenas alívio imediato (R-).',
    goldenQuestion:
      'Olhando para o saldo líquido de vantagens no longo prazo, qual decisão te aproxima da vida que você valoriza daqui a 1 ano?',
    nextRecommendedTools: ['F28 (Acompanhamento PDP)', 'F36 (Mentalidades de Autocontrole)'],
  },
  acompanhamento_pdp: {
    code: 'F28 (T181)',
    manualRef: 'Livro 2 — Cap. 3 (6 Etapas do Processo de Desenvolvimento Psicológico — PDP)',
    primaryHp: 'Autocontrole & Formação Contínua de HPs',
    synergisticHps: ['Autoconhecimento', 'Resolutividade e Enfrentamento'],
    pdpStage: 'Todas as 6 Etapas do PDP (Visão Longitudinal)',
    linked6Ds: ['Pessoal', 'Ocupacional', 'Interpessoal', 'Existencial'],
    linked5Ps: ['Propósito', 'Positividade', 'Paz'],
    contextualFocus:
      'Orquestra a jornada completa de aquisição de repertório novo: Motivação → Autoconhecimento → Reestruturação → Imersão → Reversão → Refinamento.',
    interpretationRule:
      'Identificar em qual etapa o paciente travou (ex.: entende na teoria mas não faz Reversão/prática natural) para destravar a evolução.',
    goldenQuestion:
      'Qual etapa do PDP precisa de maior atenção nesta semana para converter o que você já compreendeu em hábito automático?',
    nextRecommendedTools: ['Ecossistemas Individuais HP 1–10', 'F28-B (PME+PDP)'],
  },
  acompanhamento_pme: {
    code: 'F28-B (T180)',
    manualRef: 'Livro 2 — Integração PME (Modificação Esquemática) + PDP (Formação de HPs)',
    primaryHp: 'Autoconhecimento, Autoestima & Autocontrole',
    synergisticHps: ['Autorregulação Emocional', 'Raciocínio Realisticamente Otimista (RRO)'],
    pdpStage: 'Integração Completa PME (8 Fases) + PDP (6 Etapas)',
    linked6Ds: ['Pessoal', 'Interpessoal', 'Existencial'],
    linked5Ps: ['Paz', 'Pertencimento', 'Positividade', 'Propósito'],
    contextualFocus:
      'Une a reabilitação de memórias/esquemas precoces (PME) com a construção ativa da HP sinérgica substituta no presente (PDP).',
    interpretationRule:
      'Equilibrar avanço do PME (cura do passado) com avanço do PDP (competência no presente); desequilíbrio >30% entre os dois indica ponto de ajuste.',
    goldenQuestion:
      'Como o fortalecimento da nova HP no presente está ajudando a desconfirmar na prática o esquema antigo?',
    nextRecommendedTools: ['YSQ-S3', 'IHP-PR Digital', 'F18 (Transição para Mecanismo Funcional)'],
  },
  idai: {
    code: 'IDAI',
    manualRef: 'Livro 1 — Cap. 2 & 4 (Transtornos do Humor & Ansiedade — Espectro Sintomático)',
    primaryHp: 'Autorregulação Emocional & Resolutividade',
    synergisticHps: ['Autoconhecimento', 'Raciocínio Realisticamente Otimista (RRO)', 'Hedonismo Responsável'],
    pdpStage: 'Etapa 2 do PDP — Rastreio Sintomático & Linha de Base',
    linked6Ds: ['Pessoal', 'Ocupacional', 'Recreativa'],
    linked5Ps: ['Paz', 'Prazer', 'Positividade'],
    contextualFocus:
      'Mapeia indicadores de Espectro Depressivo (desamparo/privação de reforçadores), Hiperativação Simpática (esquiva ansiosa) e Tensão Somática (estresse crônico).',
    interpretationRule:
      'Itens marcados como 0 (Ausente) representam ausência do sintoma; nunca descrever sintomas zerados como presentes. Pontuações elevadas pedem investigação funcional + segurança.',
    goldenQuestion:
      'Quais estressores recentes ou perdas de reforçadores têm alimentado esses sintomas específicos nas últimas semanas?',
    nextRecommendedTools: ['Ecossistema Depressão Maior (TDM)', 'F17 (RID)', 'F23 (Mapeamento de Estressores)'],
  },
  efca: {
    code: 'EFCA',
    manualRef: 'Livro 1 — Cap. 1.2 (Esquiva Experiencial & Regras Rígidas) & Livro 2 — Cap. 7–8',
    primaryHp: 'Autorregulação Emocional & Raciocínio Realisticamente Otimista (RRO)',
    synergisticHps: ['Autoconhecimento', 'Resolutividade e Enfrentamento'],
    pdpStage: 'Etapa 2–3 do PDP — Avaliação de Flexibilidade Psicológica',
    linked6Ds: ['Pessoal', 'Existencial'],
    linked5Ps: ['Paz', 'Propósito', 'Positividade'],
    contextualFocus:
      'Avalia Esquiva Experiencial (R-), Fusão Cognitiva (regras tomadas como fatos absolutos) e Compromisso com Valores (itens invertidos e3, e5, e6).',
    interpretationRule:
      'ATENÇÃO À INVERSÃO: nos itens e3, e5 e e6 (Compromisso com Valores / Desfusão), notas altas indicam FORÇA/flexibilidade, nunca rigidez.',
    goldenQuestion:
      'Em que momentos você tem cedido à esquiva para evitar desconforto imediato em vez de agir na direção dos seus valores?',
    nextRecommendedTools: ['F18 (Transição para Mecanismo Funcional)', 'F19 (Exame de Evidências)', 'F24 (Exposição)'],
  },
};

export function getPsicometrikManualProfile(toolId: string, toolCode?: string, toolTitle?: string): PsicometrikManualProfile {
  if (PSICOMETRIK_MANUAL_PROFILES[toolId]) {
    return PSICOMETRIK_MANUAL_PROFILES[toolId];
  }

  // Dedicated dynamic enrichment for all 10 Mentalidades Saudáveis (F29–F38)
  if (toolId.startsWith('mentalidades_')) {
    const hpLabel = (toolTitle || toolId)
      .replace(/^Mentalidades Saudáveis:\s*/i, '')
      .replace(/\s*\(T\d+\)\s*$/i, '')
      .trim();
    return {
      code: toolCode || 'F29–F38',
      manualRef: `Livro 2 — Mentalidades Saudáveis & Reestruturação de Regras (${hpLabel})`,
      primaryHp: hpLabel || 'Habilidades Psicológicas (THP)',
      synergisticHps: ['Raciocínio Realisticamente Otimista (RRO)', 'Autoconhecimento'],
      pdpStage: 'Etapa 3 & 4 do PDP — Reestruturação Cognitiva & Imersão em Premissas Libertadoras',
      linked6Ds: ['Pessoal', 'Interpessoal', 'Existencial'],
      linked5Ps: ['Paz', 'Positividade', 'Propósito'],
      contextualFocus:
        `Substitui regras verbais rígidas, falácias e crenças limitantes por premissas libertadoras e funcionais voltadas à HP de ${hpLabel}.`,
      interpretationRule:
        'Valorizar as premissas efetivamente selecionadas pelo paciente como âncoras de maior ressonância; transformar 1–2 premissas prioritárias em escrita analítica e cartão de bolso.',
      goldenQuestion:
        `Qual dessas premissas libertadoras de ${hpLabel} mais desafia uma regra antiga sua hoje — e como ela mudaria sua próxima decisão prática?`,
      nextRecommendedTools: ['F21 (Cartão de Enfrentamento)', 'Cartão WhatsApp (PNG)', 'Ecossistema Individual da HP'],
    };
  }

  return {
    ...DEFAULT_PROFILE,
    code: toolCode || DEFAULT_PROFILE.code,
  };
}
