import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Search,
  Copy,
  HelpCircle,
  Shield,
  Heart,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  X,
  Scale
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface ArsenalThpAppProps {
  onClose?: () => void;
}

const SOCRATIC_QUESTIONS = [
  { cat: 'Evidências', q: 'Quais fatos concretos e verificáveis sustentam esse pensamento — e quais fatos o contradizem?' },
  { cat: 'Evidências', q: 'Estou tratando uma hipótese ou sentimento como se fosse uma prova forense?' },
  { cat: 'Probabilidade', q: 'Qual é a diferença entre isso ser "possível (1%)" e ser realmente "provável (>50%)"?' },
  { cat: 'Probabilidade', q: 'Qual é o pior cenário, o melhor cenário e o cenário mais provável e realista?' },
  { cat: 'Probabilidade', q: 'Mesmo se o pior cenário ocorresse, que recursos concretos eu teria para lidar e me recuperar?' },
  { cat: 'Duplo-Padrão', q: 'Se um amigo que eu respeito estivesse passando exatamente por isso, o que eu diria a ele?' },
  { cat: 'Duplo-Padrão', q: 'Estou usando uma régua implacável comigo que jamais aplicaria a outra pessoa?' },
  { cat: 'Reatribuição', q: 'Além da minha ação, que outros fatores contextuais e escolhas de terceiros influenciaram esse resultado?' },
  { cat: 'Reatribuição', q: 'Essa culpa pertence realmente a uma conduta minha ou foi transferida por alguém?' },
  { cat: 'Flexibilidade', q: 'Existe um ponto intermediário realista entre os dois extremos que minha mente criou?' },
  { cat: 'Flexibilidade', q: 'Como posso transformar esse "eu tenho que / deveria" rígido em uma preferência realista?' },
  { cat: 'Temporalidade', q: 'Daqui a 6 meses ou 5 anos, qual será o peso real desse episódio na minha trajetória?' },
  { cat: 'Utilidade', q: 'Acreditar nesse pensamento me aproxima ou me afasta dos meus valores e das minhas 6D\'s?' },
  { cat: 'Utilidade', q: 'Qual é o custo emocional e comportamental de continuar ruminando isso hoje?' },
  { cat: 'Agência', q: 'O que está sob meu controle direto nesta situação e o que está fora do meu controle?' },
  { cat: 'Agência', q: 'Qual é o menor micro-passo executável nos próximos 5 minutos que me tira da paralisia?' },
  { cat: 'Identidade', q: 'Um comportamento falho define quem eu sou globalmente, ou é apenas um dado de ajuste?' },
  { cat: 'Social', q: 'Estou lendo a mente do outro ou verifiquei diretamente o que ele realmente quis dizer?' },
  { cat: 'Social', q: 'Essa crítica é um feedback aperfeiçoador útil ou apenas opinião/manipulação depreciadora?' },
  { cat: 'Social', q: 'Estou buscando ser aceito por quem sou ou me deformando para ser encaixado?' }
];

const LOGICAL_FALLACIES = [
  { name: 'Ad Hominem', desc: 'Atacar a pessoa em vez de avaliar o argumento ou comportamento concreto.' },
  { name: 'Falsa Dicotomia', desc: 'Reduzir um espectro complexo a apenas duas opções extremas ("ou é perfeito ou é lixo").' },
  { name: 'Ladeira Escorregadia (Catastrofismo)', desc: 'Assumir que um pequeno revés desencadeará inevitavelmente uma tragédia total.' },
  { name: 'Apelo à Emoção (Raciocínio Emocional)', desc: 'Concluir que algo é fato verdadeiro apenas porque gera medo, culpa ou raiva.' },
  { name: 'Generalização Apressada', desc: 'Extrair uma regra universal definitiva a partir de um ou dois eventos isolados.' },
  { name: 'Post Hoc (Contiguidade / Superstição)', desc: 'Assumir causa e efeito apenas porque dois eventos ocorreram próximos no tempo (muito comum no TOC).' },
  { name: 'Apelo à Maioria (Ad Populum)', desc: 'Aceitar uma regra como obrigatória apenas porque "todo mundo faz" ou "sempre foi assim".' },
  { name: 'Viés de Confirmação', desc: 'Selecionar apenas evidências que confirmam o esquema prévio e ignorar dados contrários.' }
];

const CLINICAL_PILLARS = [
  {
    title: '7 Princípios da Autorresponsabilidade (Etapa 1 PDP)',
    color: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/5',
    items: [
      '1. Não sou culpado pelo que fizeram comigo na infância, mas sou responsável pelo que faço com isso hoje.',
      '2. Mudar repertórios exige prática deliberada, não esperar motivação mágica.',
      '3. Reclamar sem agir reforça o desamparo; agir em micro-passos constrói autoeficácia.',
      '4. Reconhecer erros sem autopunição acelera o aprendizado.',
      '5. Minhas escolhas de curto prazo constroem (ou sabotam) minhas consequências tardias.',
      '6. Não controlo o comportamento alheio, mas controlo meus limites e respostas.',
      '7. Sou o protagonista da minha Equação da Felicidade Integral (10 HPs × 6D\'s / 5P\'s).'
    ]
  },
  {
    title: '10 Direitos da Imunidade Social & Assertividade',
    color: 'text-amber-300 border-amber-500/30 bg-amber-500/5',
    items: [
      '1. Direito de dizer "não" sem culpa e sem justificativas excessivas.',
      '2. Direito de cometer erros e ser falível sem perder minha dignidade.',
      '3. Direito de mudar de opinião diante de novas evidências.',
      '4. Direito de expressar sentimentos, incômodos e preferências com respeito.',
      '5. Direito de não atender expectativas irrealistas ou manipuladoras alheias.',
      '6. Direito de pedir ajuda, esclarecimentos e tempo para pensar antes de decidir.',
      '7. Direito de priorizar minha saúde, descanso e valores éticos.',
      '8. Direito de não ser aprovado por todas as pessoas.',
      '9. Direito de encerrar conversas desrespeitosas ou abusivas.',
      '10. Direito de celebrar conquistas e receber elogios sem me diminuir.'
    ]
  },
  {
    title: 'Resolução Colaborativa de Conflitos (4 Passos)',
    color: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/5',
    items: [
      'Passo 1 — Descrever o fato sem rótulos: relatar o comportamento observável sem atacar o caráter do outro.',
      'Passo 2 — Expressar impacto e necessidade: falar em 1ª pessoa ("Quando ocorre X, sinto Y e preciso de Z").',
      'Passo 3 — Escuta ativa da perspectiva alheia: validar o ponto de vista e a necessidade do outro antes de negociar.',
      'Passo 4 — Pactuar solução ganha-ganha verificável: definir combinado concreto com data de revisão.'
    ]
  },
  {
    title: '10 Características de Amizade e Amor Saudáveis (T252)',
    color: 'text-rose-300 border-rose-500/30 bg-rose-500/5',
    items: [
      '1. Cordialidade, gentileza e acolhimento genuíno.',
      '2. Humildade para reconhecer falhas, pedir desculpas e aceitar ajuda.',
      '3. Honestidade e transparência (sem jogos, dissimulação ou manipulação).',
      '4. Escuta ativa e interesse real pelo universo do outro.',
      '5. Reciprocidade equilibrada (doar com limites, sem exploração nem barganha rígida).',
      '6. Reconhecimento e elogios sinceros pelas virtudes e esforços do outro.',
      '7. Respeito à autonomia, individualidade e espaço pessoal.',
      '8. Lealdade e proteção emocional nos momentos de vulnerabilidade.',
      '9. Bom humor saudável e cultivo de momentos recreativos compartilhados.',
      '10. Capacidade de diálogo maduro e perdão para superar atritos.'
    ]
  }
];

export default function ArsenalThpApp({ onClose }: ArsenalThpAppProps) {
  const [activeTab, setActiveTab] = useState<'socratic' | 'pillars' | 'fallacies' | 'meditation'>('socratic');
  const [query, setQuery] = useState('');
  const [timerActive, setTimerActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(180);

  useEffect(() => {
    if (!timerActive || secondsLeft <= 0) return undefined;
    const t = setTimeout(() => setSecondsLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timerActive, secondsLeft]);

  const filteredQuestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SOCRATIC_QUESTIONS;
    return SOCRATIC_QUESTIONS.filter(it => it.q.toLowerCase().includes(q) || it.cat.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="flex flex-col h-full bg-[#0d1117] text-text-main rounded-xl overflow-hidden border border-white/10">
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-amber-500/20 via-purple-600/15 to-cyan-500/10 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
            <BookOpen size={20} />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              Livro 2 • Manual Cognitivo-Comportamental de Habilidades Psicológicas
            </span>
            <h2 className="text-base font-black text-white tracking-wide">
              Arsenal Clínico THP — Perguntas Socráticas, Falácias, Direitos & Práticas Guiadas
            </h2>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1.5 rounded-lg text-text-dim hover:text-white hover:bg-white/10 cursor-pointer">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-black/30 border-b border-white/10 overflow-x-auto shrink-0">
        {[
          { id: 'socratic' as const, label: 'Questionamento Socrático', icon: HelpCircle },
          { id: 'pillars' as const, label: 'Direitos, Conflitos & Autorresponsabilidade', icon: Shield },
          { id: 'fallacies' as const, label: 'Catálogo de Falácias Lógicas', icon: Scale },
          { id: 'meditation' as const, label: 'Prática Guiada: Savoring & Subtração de Tudo', icon: Heart }
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-all ${
              activeTab === t.id
                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50'
                : 'bg-white/[0.02] text-text-dim border border-white/10 hover:text-white'
            }`}
          >
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {activeTab === 'socratic' && (
          <div className="max-w-5xl mx-auto space-y-4">
            <div className="relative">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-dim" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filtrar perguntas socráticas por tema (evidências, probabilidade, duplo-padrão, social, agência)..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredQuestions.map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 hover:border-amber-500/35 flex flex-col justify-between gap-2">
                  <div>
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      {item.cat}
                    </span>
                    <p className="text-xs text-white font-medium mt-2 leading-relaxed">"{item.q}"</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(item.q);
                      toast.success('Pergunta socrática copiada!');
                    }}
                    className="self-end text-[10px] text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Copy size={11} /> Copiar pergunta
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'pillars' && (
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-4">
            {CLINICAL_PILLARS.map((pillar, idx) => (
              <div key={idx} className={`p-5 rounded-2xl border space-y-3 ${pillar.color}`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">{pillar.title}</h3>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`${pillar.title}\n${pillar.items.join('\n')}`);
                      toast.success('Bloco copiado!');
                    }}
                    className="text-[10px] text-cyan-300 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Copy size={11} /> Copiar
                  </button>
                </div>
                <ul className="space-y-2 text-xs text-text-main">
                  {pillar.items.map((it, i) => (
                    <li key={i} className="p-2 rounded-lg bg-black/30 border border-white/[0.06] leading-relaxed">{it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'fallacies' && (
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {LOGICAL_FALLACIES.map((f, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-1.5">
                <h4 className="text-xs font-black text-rose-300 uppercase tracking-wider">{f.name}</h4>
                <p className="text-xs text-text-muted leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'meditation' && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-500/15 via-cyan-500/10 to-transparent border border-emerald-500/30 text-center space-y-4">
              <Sparkles className="w-8 h-8 text-emerald-400 mx-auto" />
              <h3 className="text-base font-black text-white">Meditação para Emoções Agradáveis & "Subtração de Tudo"</h3>
              <p className="text-xs text-text-muted leading-relaxed max-w-xl mx-auto">
                Exercício vivencial de Hedonismo Responsável (Manual THP): conduza 3 minutos de pausa com o paciente imaginando a ausência temporária de bens, saúde ou vínculos cotidianos — e em seguida reativando a presença plena e gratidão pelo que existe hoje.
              </p>
              <div className="text-4xl font-black font-mono text-emerald-300">
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setTimerActive(a => !a)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  {timerActive ? <Pause size={14} /> : <Play size={14} />}
                  <span>{timerActive ? 'Pausar Prática' : 'Iniciar 3 Minutos'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerActive(false);
                    setSecondsLeft(180);
                  }}
                  className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-text-muted hover:text-white cursor-pointer"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
