import React, { useState, useEffect } from 'react';
import { TdmAnamneseData } from '../types';
import { BookOpen, Wifi, ShieldCheck, ArrowRight } from 'lucide-react';

interface StageAnamneseViewProps {
  anamneseData?: TdmAnamneseData;
  onUpdate: (data: TdmAnamneseData) => void;
  onNextStage: () => void;
}

const DEFAULT_ANAMNESE: TdmAnamneseData = {
  queixaPrincipal: '',
  motivoProcuraAgora: '',
  inicioEMudancaBaseline: '',
  episodiosAnterioresERecuperacao: '',
  tratamentosAnteriores: {
    fezTratamento: false,
    psicoterapiaOuFarmacologia: '',
    beneficios: '',
    efeitosAdversos: '',
    interrupcoes: ''
  },
  medicamentosESubstancias: {
    medicacoesAtuais: '',
    alcoolEOutrasSubstancias: ''
  },
  saudeFisicaESono: {
    sono: '',
    alimentacaoEPeso: '',
    dorECondicoesMedicas: ''
  },
  contextoPsicossocial: {
    familiarESocial: '',
    profissionalEFinanceiro: '',
    eventosRecentesPerdasViolencia: '',
    fontesDeApoio: ''
  },
  objetivosPessoais: '',
  atendimentoRemoto: {
    modalidade: 'remoto',
    consentimentoInformado: false,
    localizacaoAtual: '',
    contatoAlternativo: '',
    pessoaDeApoioNome: '',
    pessoaDeApoioTelefone: '',
    procedimentoQuedaConexao: 'Em caso de interrupção de vídeo/internet, reconectar via WhatsApp/ligação em até 5 minutos. Em urgência, acionar contato de apoio ou SAMU 192 / CVV 188.',
    orientacaoUrgenciaInformada: false
  }
};

export default function StageAnamneseView({
  anamneseData,
  onUpdate,
  onNextStage
}: StageAnamneseViewProps) {
  const [data, setData] = useState<TdmAnamneseData>(() => ({
    ...DEFAULT_ANAMNESE,
    ...anamneseData,
    tratamentosAnteriores: { ...DEFAULT_ANAMNESE.tratamentosAnteriores, ...anamneseData?.tratamentosAnteriores },
    medicamentosESubstancias: { ...DEFAULT_ANAMNESE.medicamentosESubstancias, ...anamneseData?.medicamentosESubstancias },
    saudeFisicaESono: { ...DEFAULT_ANAMNESE.saudeFisicaESono, ...anamneseData?.saudeFisicaESono },
    contextoPsicossocial: { ...DEFAULT_ANAMNESE.contextoPsicossocial, ...anamneseData?.contextoPsicossocial },
    atendimentoRemoto: { ...DEFAULT_ANAMNESE.atendimentoRemoto, ...anamneseData?.atendimentoRemoto }
  }));

  useEffect(() => {
    if (anamneseData) {
      setData(prev => ({ ...prev, ...anamneseData }));
    }
  }, [anamneseData]);

  const commit = (updated: TdmAnamneseData) => {
    const withTs = { ...updated, completedAt: new Date().toISOString() };
    setData(withTs);
    onUpdate(withTs);
  };

  const inputCls =
    'w-full rounded-xl bg-white/[0.03] border border-border-subtle px-3 py-2 text-xs text-text-main placeholder:text-text-dim/50 focus:outline-none focus:border-indigo-400';

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-black text-text-main flex items-center gap-2">
            <BookOpen size={18} className="text-indigo-400" />
            1. Acolhimento Digital & Anamnese Clínica (TDM)
          </h2>
          <p className="text-xs text-text-dim mt-0.5">
            Registro breve e estruturado com aprofundamento na entrevista clínica. Inclui protocolo de segurança para atendimento remoto (CFP).
          </p>
        </div>
        <button
          onClick={onNextStage}
          className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
        >
          <span>Avançar para PHQ-9</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Bloco 1: Demanda e Trajetória */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
        <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400">Demanda, Início e Trajetória</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">Queixa principal</label>
            <textarea
              rows={3}
              className={inputCls}
              value={data.queixaPrincipal}
              onChange={e => commit({ ...data, queixaPrincipal: e.target.value })}
              placeholder="Descreva a queixa principal nas palavras do paciente..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">Motivo de procurar avaliação agora</label>
            <textarea
              rows={3}
              className={inputCls}
              value={data.motivoProcuraAgora}
              onChange={e => commit({ ...data, motivoProcuraAgora: e.target.value })}
              placeholder="Gatilho atual, agravamento ou encaminhamento..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">
              Início dos sintomas e mudança em relação ao funcionamento habitual (baseline)
            </label>
            <textarea
              rows={3}
              className={inputCls}
              value={data.inicioEMudancaBaseline}
              onChange={e => commit({ ...data, inicioEMudancaBaseline: e.target.value })}
              placeholder="Quando começou e como era o funcionamento habitual antes do episódio..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">
              Episódios anteriores e períodos de recuperação
            </label>
            <textarea
              rows={3}
              className={inputCls}
              value={data.episodiosAnterioresERecuperacao}
              onChange={e => commit({ ...data, episodiosAnterioresERecuperacao: e.target.value })}
              placeholder="Número de episódios prévios, duração e grau de remissão entre eles..."
            />
          </div>
        </div>
      </div>

      {/* Bloco 2: Tratamentos, Medicações e Saúde Física */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
        <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400">
          Tratamentos Anteriores, Substâncias e Saúde Física
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">
              Tratamentos anteriores (psicoterapia / psiquiatria), benefícios, efeitos adversos e interrupções
            </label>
            <textarea
              rows={3}
              className={inputCls}
              value={data.tratamentosAnteriores.psicoterapiaOuFarmacologia}
              onChange={e =>
                commit({
                  ...data,
                  tratamentosAnteriores: {
                    ...data.tratamentosAnteriores,
                    fezTratamento: Boolean(e.target.value.trim()),
                    psicoterapiaOuFarmacologia: e.target.value
                  }
                })
              }
              placeholder="Medicações prévias, doses, resposta clínica, efeitos adversos, motivos de parada..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">
              Medicamentos atuais, álcool e outras substâncias
            </label>
            <textarea
              rows={3}
              className={inputCls}
              value={data.medicamentosESubstancias.medicacoesAtuais}
              onChange={e =>
                commit({
                  ...data,
                  medicamentosESubstancias: { ...data.medicamentosESubstancias, medicacoesAtuais: e.target.value }
                })
              }
              placeholder="Prescrições vigentes, uso de álcool, tabaco, cannabis ou outras substâncias..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">Sono e alimentação</label>
            <textarea
              rows={2}
              className={inputCls}
              value={data.saudeFisicaESono.sono}
              onChange={e =>
                commit({ ...data, saudeFisicaESono: { ...data.saudeFisicaESono, sono: e.target.value } })
              }
              placeholder="Padrão de sono, despertar precoce, alterações de apetite/peso..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">Dor e condições médicas gerais</label>
            <textarea
              rows={2}
              className={inputCls}
              value={data.saudeFisicaESono.dorECondicoesMedicas}
              onChange={e =>
                commit({
                  ...data,
                  saudeFisicaESono: { ...data.saudeFisicaESono, dorECondicoesMedicas: e.target.value }
                })
              }
              placeholder="Doenças crônicas, tireoide, dor persistente, exames recentes..."
            />
          </div>
        </div>
      </div>

      {/* Bloco 3: Contexto Psicossocial & Objetivos */}
      <div className="rounded-2xl bg-bg-card border border-border-subtle p-5 space-y-4">
        <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400">
          Contexto Psicossocial, Estressores e Objetivos
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">
              Contexto familiar, profissional, financeiro e social
            </label>
            <textarea
              rows={2}
              className={inputCls}
              value={data.contextoPsicossocial.familiarESocial}
              onChange={e =>
                commit({
                  ...data,
                  contextoPsicossocial: { ...data.contextoPsicossocial, familiarESocial: e.target.value }
                })
              }
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">
              Eventos recentes, perdas, violência e fontes de apoio
            </label>
            <textarea
              rows={2}
              className={inputCls}
              value={data.contextoPsicossocial.eventosRecentesPerdasViolencia}
              onChange={e =>
                commit({
                  ...data,
                  contextoPsicossocial: {
                    ...data.contextoPsicossocial,
                    eventosRecentesPerdasViolencia: e.target.value
                  }
                })
              }
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-text-dim mb-1">Objetivos pessoais para a avaliação</label>
            <input
              type="text"
              className={inputCls}
              value={data.objetivosPessoais}
              onChange={e => commit({ ...data, objetivosPessoais: e.target.value })}
              placeholder="O que o paciente espera esclarecer ou construir com esta avaliação..."
            />
          </div>
        </div>
      </div>

      {/* Bloco 4: Protocolo de Atendimento Remoto (CFP) */}
      <div className="rounded-2xl bg-sky-500/5 border border-sky-500/25 p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-sky-400 flex items-center gap-2">
            <Wifi size={15} /> Condições do Atendimento Remoto & Contingência (CFP)
          </h3>
          <div className="flex items-center gap-1.5">
            {(['presencial', 'remoto', 'hibrido'] as const).map(m => (
              <button
                key={m}
                onClick={() =>
                  commit({ ...data, atendimentoRemoto: { ...data.atendimentoRemoto, modalidade: m } })
                }
                className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase cursor-pointer border ${
                  data.atendimentoRemoto.modalidade === m
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-white/5 text-text-dim border-white/10'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">Localização atual do paciente</label>
            <input
              type="text"
              className={inputCls}
              value={data.atendimentoRemoto.localizacaoAtual}
              onChange={e =>
                commit({
                  ...data,
                  atendimentoRemoto: { ...data.atendimentoRemoto, localizacaoAtual: e.target.value }
                })
              }
              placeholder="Cidade / endereço de referência para eventual assistência presencial"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">Contato alternativo (telefone/canal)</label>
            <input
              type="text"
              className={inputCls}
              value={data.atendimentoRemoto.contatoAlternativo}
              onChange={e =>
                commit({
                  ...data,
                  atendimentoRemoto: { ...data.atendimentoRemoto, contatoAlternativo: e.target.value }
                })
              }
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">Pessoa de apoio (nome)</label>
            <input
              type="text"
              className={inputCls}
              value={data.atendimentoRemoto.pessoaDeApoioNome}
              onChange={e =>
                commit({
                  ...data,
                  atendimentoRemoto: { ...data.atendimentoRemoto, pessoaDeApoioNome: e.target.value }
                })
              }
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-text-dim mb-1">Telefone da pessoa de apoio</label>
            <input
              type="text"
              className={inputCls}
              value={data.atendimentoRemoto.pessoaDeApoioTelefone}
              onChange={e =>
                commit({
                  ...data,
                  atendimentoRemoto: { ...data.atendimentoRemoto, pessoaDeApoioTelefone: e.target.value }
                })
              }
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-text-dim mb-1">
              Procedimento combinado para interrupção de conexão ou urgência
            </label>
            <textarea
              rows={2}
              className={inputCls}
              value={data.atendimentoRemoto.procedimentoQuedaConexao}
              onChange={e =>
                commit({
                  ...data,
                  atendimentoRemoto: { ...data.atendimentoRemoto, procedimentoQuedaConexao: e.target.value }
                })
              }
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="flex items-center gap-2 text-xs text-text-main cursor-pointer">
            <input
              type="checkbox"
              checked={data.atendimentoRemoto.consentimentoInformado}
              onChange={e =>
                commit({
                  ...data,
                  atendimentoRemoto: { ...data.atendimentoRemoto, consentimentoInformado: e.target.checked }
                })
              }
              className="accent-sky-500"
            />
            <ShieldCheck size={14} className="text-sky-400" />
            <span>Consentimento informado e termos de privacidade (LGPD/CFP) confirmados</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-text-main cursor-pointer">
            <input
              type="checkbox"
              checked={data.atendimentoRemoto.orientacaoUrgenciaInformada}
              onChange={e =>
                commit({
                  ...data,
                  atendimentoRemoto: { ...data.atendimentoRemoto, orientacaoUrgenciaInformada: e.target.checked }
                })
              }
              className="accent-sky-500"
            />
            <span>Paciente ciente dos horários de monitoramento e canais de urgência (CVV 188 / SAMU 192)</span>
          </label>
        </div>
      </div>
    </div>
  );
}
