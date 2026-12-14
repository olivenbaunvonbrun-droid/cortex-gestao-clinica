import { GoogleGenAI, getApiKey, DEFAULT_CLINICAL_MODEL } from "../../../services/geminiService";
import { CONTEXTUAL_FUNCTIONAL_PROMPT_CORE } from "../../../data/contextualFunctionalManual";
import { RidEntry } from "../types";

export async function analyzeRid(data: Omit<RidEntry, 'id' | 'date' | 'analysis'>): Promise<string> {
  const apiKey = await getApiKey();
  const ai = new GoogleGenAI({ apiKey });
  const emotionsText = Array.isArray(data.emocoes) && data.emocoes.length > 0
    ? data.emocoes.map(e => `${e.name} (${e.intensity}%)`).join(', ')
    : `${data.emocao.name} (${data.emocao.intensity}%)`;
  const stressorsText = Array.isArray(data.estressores) && data.estressores.length > 0
    ? data.estressores.join(', ')
    : 'Não informado';

  const prompt = `
    Você é um assistente sênior especialista em Terapia Cognitivo-Comportamental (TCC) de quarta geração, Terapia do Esquema e Análise Contextual-Funcional / Sistema THP (Poubel & Rodrigues).
    Analise o seguinte Registro de Interações Diárias (RID) e forneça insights clínicos profundos, precisos e operacionalizáveis.

    ${CONTEXTUAL_FUNCTIONAL_PROMPT_CORE}

    DADOS DO REGISTRO:
    - Situação: ${data.situacao}
    - Estressores (Reais / Distorcidos / Interoceptivos): ${stressorsText}
    - Necessidade Emocional: ${Array.isArray(data.necessidade) ? data.necessidade.join(', ') : data.necessidade}
    - Esquema/Crença: ${Array.isArray(data.esquema) ? data.esquema.join(', ') : data.esquema}
    - Pensamentos Automáticos: ${data.pensamento}
    - Emoções e Intensidades: ${emotionsText}
    - Comportamento: ${data.comportamento}
    - Consequências de Curto Prazo: ${data.consequenciasCurtoPrazo}
    - Consequências de Longo Prazo: ${data.consequenciasLongoPrazo}

    SUA TAREFA:
    Analise o caso de forma multidimensional integrando Terapia do Esquema + Taxonomia Contextual-Funcional + Sistema THP (10 HPs, 6D's, 5P's e 6 Etapas do PDP):
    - **Análise Contextual-Funcional (Topografia × Função)**: Identificar Antecedentes/Operações Estabelecedoras (privações de necessidades emocionais), Respostas (Cognitividade, Emotividade, Atividade) e Consequências Imediatas vs. Tardias (R+, R-, P+, P-, Ext), destacando eventuais **Armadilhas de Reforço**.
    - **Esquemas Cognitivos e Modos**: Mapear EIDs (Domínios de Young), Esquemas Adaptativos, Crenças Centrais/Intermediárias e Modos Esquemáticos ativos.
    - **Distorções Cognitivas, Regras Verbais e Vieses**: Identificar distorções cognitivas (incluindo possibilismo vs. probabilismo, duplos-padrões, afirmações de "deveria") e vieses de processamento.
    - **Estratégias de Enfrentamento (Coping) e Função Mantenedora**: Diferenciar resignação, evitação, hipercompensação e estratégias prejudiciais (evitação, supressão, dependência, agressividade) das 3 estratégias saudáveis (resolução direta, contemplação, interpretação inteligente).
    - **Habilidades Psicológicas Alvo (10 HPs) e 6 Etapas do PDP**: Selecionar exatamente quais das 10 HPs estão deficitárias neste episódio e propor micro-intervenções estruturadas nas etapas do PDP (Motivação, Autoconhecimento nos 4 níveis, Reestruturação, Imersão, Reversão e Refinamento).

    Forneça a resposta em formato Markdown estruturado com:
    1. **Análise Contextual-Funcional (Contingências, Operações Estabelecedoras e Armadilhas de Reforço)**: Topografia vs. Função do comportamento, curto vs. longo prazo e impacto nas 6D's / 5P's.
    2. **Dinâmica de Esquemas, Necessidades Emocionais e Modos**: Como as necessidades frustradas e crenças ativaram EIDs e modos esquemáticos.
    3. **Distorções Cognitivas, Regras Verbais e Vieses**: Mapeamento preciso das distorções e falácias presentes.
    4. **Reestruturação Cognitiva (RRO) e Mentalidade Saudável**: Pensamentos e regras alternativas probabilísticas e funcionais (sobre si, outros e mundo).
    5. **Plano de Treinamento de Habilidades Psicológicas (10 HPs & 6 Etapas do PDP)**: HPs prioritárias a treinar, fichas/técnicas sugeridas e ações práticas de Reversão (ensaio/exposição/experienciação).
    6. **Mensagem de Apoio e Validação Empática**.

    Use uma linguagem profissional, rigorosa, mas acessível e acolhedora.
    IMPORTANTE: Não utilize notação LaTeX (como $\\rightarrow$). Use setas simples em texto se necessário (-> ou =>).
  `;

  try {
    const response = await ai.models.generateContent({
      model: DEFAULT_CLINICAL_MODEL,
      contents: prompt,
    });
    
    return response.text || "Não foi possível gerar a análise no momento.";
  } catch (error: any) {
    console.error("Gemini Analysis Error:", error);
    throw new Error(error?.message || "Falha na comunicação com a inteligência artificial.");
  }
}
