import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  Heart,
  ShieldCheck,
  Sparkles,
  Target,
  X,
  MessageCircle,
  Palette,
} from 'lucide-react';

export type PocketCardTemplateId = 'enfrentamento' | 'imunizacao' | 'mentalidade' | 'missao';

export interface PocketCardPreset {
  template?: PocketCardTemplateId;
  patientName?: string;
  badge?: string;
  title?: string;
  premise?: string;
  actions?: string[];
  footerNote?: string;
}

interface PocketCardGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  preset?: PocketCardPreset;
}

interface ThemePalette {
  id: string;
  label: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  accentSoft: string;
  badgeBg: string;
  textMuted: string;
}

const THEMES: ThemePalette[] = [
  {
    id: 'indigo',
    label: 'Índigo Clínico',
    bgStart: '#0f172a',
    bgEnd: '#1e1b4b',
    accent: '#818cf8',
    accentSoft: 'rgba(129, 140, 248, 0.16)',
    badgeBg: 'rgba(99, 102, 241, 0.24)',
    textMuted: '#cbd5e1',
  },
  {
    id: 'emerald',
    label: 'Esmeralda Calma',
    bgStart: '#042f2e',
    bgEnd: '#0f172a',
    accent: '#34d399',
    accentSoft: 'rgba(52, 211, 153, 0.16)',
    badgeBg: 'rgba(16, 185, 129, 0.24)',
    textMuted: '#cbd5e1',
  },
  {
    id: 'rose',
    label: 'Acolhimento',
    bgStart: '#2d0a1a',
    bgEnd: '#0f172a',
    accent: '#fb7185',
    accentSoft: 'rgba(251, 113, 133, 0.16)',
    badgeBg: 'rgba(244, 63, 94, 0.24)',
    textMuted: '#e2e8f0',
  },
  {
    id: 'amber',
    label: 'Energia & Ação',
    bgStart: '#271705',
    bgEnd: '#0f172a',
    accent: '#fbbf24',
    accentSoft: 'rgba(251, 191, 36, 0.16)',
    badgeBg: 'rgba(245, 158, 11, 0.24)',
    textMuted: '#e2e8f0',
  },
];

const TEMPLATE_DEFAULTS: Record<
  PocketCardTemplateId,
  {
    label: string;
    icon: React.FC<{ className?: string }>;
    badge: string;
    title: string;
    premise: string;
    actions: string[];
    footer: string;
  }
> = {
  enfrentamento: {
    label: 'Cartão de Enfrentamento',
    icon: ShieldCheck,
    badge: 'CARTÃO DE ENFRENTAMENTO • THP',
    title: 'Quando o gatilho surgir hoje...',
    premise: 'O desconforto emocional é passageiro e suportável. Posso sentir sem precisar obedecer ao impulso de fuga.',
    actions: [
      'Respirar devagar por 60 segundos antes de responder ou agir.',
      'Nomear o pensamento automático como hipótese, não como fato.',
      'Escolher uma micro-ação alinhada aos meus valores e metas.',
    ],
    footer: 'Releia sempre que notar ativação emocional ou urgência de esquiva.',
  },
  imunizacao: {
    label: 'Fórmula F26 (Imunização)',
    icon: Heart,
    badge: 'IMUNIDADE EMOCIONAL • FÓRMULA F26',
    title: 'Escudo contra Crítica e Rejeição',
    premise: 'A crítica fala mais sobre a lente e os limites do outro do que sobre o meu valor como ser humano.',
    actions: [
      'Agradecer ou reconhecer o que houver de útil, sem absorver o ataque.',
      'Lembrar: tenho direito de errar, aprender e não agradar a todos.',
      'Manter postura calma, voz firme e foco no que está sob meu controle.',
    ],
    footer: 'Fórmula de Imunização Emocional (HP4) — Treino de Habilidades Psicológicas.',
  },
  mentalidade: {
    label: 'Mentalidade Saudável',
    icon: Sparkles,
    badge: 'PREMISSA LIBERTADORA • THP',
    title: 'Minha Âncora de Mentalidade',
    premise: 'Não preciso de perfeição para ter valor. Consistência imperfeita constrói mais vida do que paralisia perfeita.',
    actions: [
      'Substituir "eu deveria" por "eu escolho priorizar agora".',
      'Reconhecer um avanço concreto do dia, mesmo que pequeno.',
      'Tratar a mim mesmo com o mesmo respeito que ofereço a quem amo.',
    ],
    footer: 'Prática diária de fortalecimento de crenças saudáveis.',
  },
  missao: {
    label: 'Missão Intersessão',
    icon: Target,
    badge: 'MISSÃO DA SEMANA • INTERSESSÃO',
    title: 'Meu Plano de Treino Até a Próxima Sessão',
    premise: 'A terapia ganha força nos 167 horas entre uma sessão e outra. Cada repetição consciente cria novas rotas neurais.',
    actions: [
      'Exposição prática 1: testar o novo comportamento em uma situação real.',
      'Registro breve: anotar 1 gatilho, o que pensei e como respondi.',
      'Autocuidado não negociável: preservar sono, pausa e 1 atividade prazerosa.',
    ],
    footer: 'Traga suas observações e conquistas para revisarmos juntos na próxima sessão.',
  },
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 6
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) break;
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

export const PocketCardGeneratorModal: React.FC<PocketCardGeneratorModalProps> = ({
  isOpen,
  onClose,
  preset,
}) => {
  const [template, setTemplate] = useState<PocketCardTemplateId>(preset?.template || 'missao');
  const [themeId, setThemeId] = useState<string>('indigo');
  const [patientName, setPatientName] = useState<string>(preset?.patientName || '');
  const [badge, setBadge] = useState<string>(preset?.badge || TEMPLATE_DEFAULTS[preset?.template || 'missao'].badge);
  const [title, setTitle] = useState<string>(preset?.title || TEMPLATE_DEFAULTS[preset?.template || 'missao'].title);
  const [premise, setPremise] = useState<string>(
    preset?.premise || TEMPLATE_DEFAULTS[preset?.template || 'missao'].premise
  );
  const [actionsText, setActionsText] = useState<string>(
    (preset?.actions && preset.actions.length > 0
      ? preset.actions
      : TEMPLATE_DEFAULTS[preset?.template || 'missao'].actions
    ).join('\n')
  );
  const [footerNote, setFooterNote] = useState<string>(
    preset?.footerNote || TEMPLATE_DEFAULTS[preset?.template || 'missao'].footer
  );
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const tpl = preset?.template || 'missao';
    const def = TEMPLATE_DEFAULTS[tpl];
    setTemplate(tpl);
    setPatientName(preset?.patientName || '');
    setBadge(preset?.badge || def.badge);
    setTitle(preset?.title || def.title);
    setPremise(preset?.premise || def.premise);
    setActionsText((preset?.actions && preset.actions.length > 0 ? preset.actions : def.actions).join('\n'));
    setFooterNote(preset?.footerNote || def.footer);
    setCopied(false);
    setDownloaded(false);
  }, [isOpen, preset]);

  const theme = useMemo(() => THEMES.find((t) => t.id === themeId) || THEMES[0], [themeId]);
  const actionsList = useMemo(
    () =>
      actionsText
        .split('\n')
        .map((line) => line.replace(/^[-•*0-9.)\s]+/, '').trim())
        .filter(Boolean)
        .slice(0, 5),
    [actionsText]
  );

  const handleSelectTemplate = (tpl: PocketCardTemplateId) => {
    const def = TEMPLATE_DEFAULTS[tpl];
    setTemplate(tpl);
    setBadge(def.badge);
    setTitle(def.title);
    setPremise(def.premise);
    setActionsText(def.actions.join('\n'));
    setFooterNote(def.footer);
  };

  const renderCanvas = (): HTMLCanvasElement | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, theme.bgStart);
    grad.addColorStop(1, theme.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Decorative ambient glows
    const glow1 = ctx.createRadialGradient(W * 0.85, H * 0.12, 10, W * 0.85, H * 0.12, 420);
    glow1.addColorStop(0, theme.accentSoft);
    glow1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    const glow2 = ctx.createRadialGradient(W * 0.15, H * 0.88, 10, W * 0.15, H * 0.88, 380);
    glow2.addColorStop(0, theme.accentSoft);
    glow2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // Outer frame
    const pad = 64;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 36);
    ctx.stroke();

    let y = 135;

    // Badge pill
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    const badgeText = badge.toUpperCase();
    const badgeWidth = Math.min(ctx.measureText(badgeText).width + 48, W - 200);
    ctx.fillStyle = theme.badgeBg;
    ctx.beginPath();
    ctx.roundRect(110, y - 34, badgeWidth, 52, 26);
    ctx.fill();
    ctx.fillStyle = theme.accent;
    ctx.fillText(badgeText, 134, y);
    y += 66;

    // Patient greeting if provided
    if (patientName.trim()) {
      ctx.font = '600 26px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = theme.textMuted;
      ctx.fillText(`Preparado para ${patientName.trim()}`, 110, y);
      y += 48;
    }

    // Main title
    ctx.font = '800 54px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    const titleLines = wrapCanvasText(ctx, title || 'Cartão de Bolso', W - 220, 3);
    for (const line of titleLines) {
      ctx.fillText(line, 110, y);
      y += 66;
    }
    y += 18;

    // Premise quote box
    ctx.font = '500 31px "Segoe UI", system-ui, sans-serif';
    const premiseLines = wrapCanvasText(ctx, `“${premise}”`, W - 280, 5);
    const boxHeight = Math.max(150, premiseLines.length * 46 + 64);

    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(110, y, W - 220, boxHeight, 24);
    ctx.fill();

    // Accent bar on left of premise box
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.roundRect(110, y, 10, boxHeight, [24, 0, 0, 24]);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    let py = y + 58;
    for (const line of premiseLines) {
      ctx.fillText(line, 148, py);
      py += 46;
    }
    y += boxHeight + 52;

    // Actions section header
    if (actionsList.length > 0) {
      ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = theme.accent;
      ctx.fillText('PASSOS PRÁTICOS & MICRO-AÇÕES', 110, y);
      y += 42;

      for (let i = 0; i < actionsList.length; i++) {
        const item = actionsList[i];
        ctx.font = '500 27px "Segoe UI", system-ui, sans-serif';
        const lines = wrapCanvasText(ctx, item, W - 300, 3);
        const itemH = lines.length * 38 + 34;

        ctx.fillStyle = 'rgba(255,255,255,0.045)';
        ctx.beginPath();
        ctx.roundRect(110, y - 26, W - 220, itemH, 18);
        ctx.fill();

        // Number circle
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.arc(148, y + 6, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(String(i + 1), 142, y + 13);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '500 27px "Segoe UI", system-ui, sans-serif';
        let ly = y + 12;
        for (const l of lines) {
          ctx.fillText(l, 184, ly);
          ly += 38;
        }
        y += itemH + 18;
      }
    }

    // Footer
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(110, H - 185);
    ctx.lineTo(W - 110, H - 185);
    ctx.stroke();

    ctx.font = '400 23px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = theme.textMuted;
    const footerLines = wrapCanvasText(ctx, footerNote, W - 220, 2);
    let fy = H - 140;
    for (const line of footerLines) {
      ctx.fillText(line, 110, fy);
      fy += 32;
    }

    ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText('CORTEX • GESTÃO CLÍNICA INTELIGENTE', 110, H - 82);

    return canvas;
  };

  useEffect(() => {
    if (isOpen) {
      renderCanvas();
    }
  });

  const handleDownloadPng = () => {
    const canvas = renderCanvas();
    if (!canvas) return;
    const link = document.createElement('a');
    const safeName = (patientName || 'cartao-bolso')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');
    link.download = `cortex-${template}-${safeName}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  const whatsappText = useMemo(() => {
    const header = patientName.trim()
      ? `*${badge}*\nOlá, *${patientName.trim()}*! Segue seu lembrete terapêutico:`
      : `*${badge}*`;
    const body = `\n\n*${title}*\n_"${premise}"_`;
    const steps =
      actionsList.length > 0
        ? `\n\n*Passos práticos:*\n${actionsList.map((a, idx) => `${idx + 1}. ${a}`).join('\n')}`
        : '';
    const foot = footerNote.trim() ? `\n\n_${footerNote.trim()}_` : '';
    return `${header}${body}${steps}${foot}`;
  }, [badge, patientName, title, premise, actionsList, footerNote]);

  const handleCopyWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = whatsappText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[10050] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white leading-tight">
                Cartão de Bolso & Missão Intersessão (WhatsApp / Celular)
              </h2>
              <p className="text-xs text-slate-400">
                Gere um cartão visual PNG (1080×1350) ou copie formatado para enviar ao paciente entre sessões.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 p-5">
          {/* Left Editor */}
          <div className="lg:col-span-7 space-y-4">
            {/* Template selector */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Modelo do Cartão
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(TEMPLATE_DEFAULTS) as PocketCardTemplateId[]).map((key) => {
                  const item = TEMPLATE_DEFAULTS[key];
                  const Icon = item.icon;
                  const active = template === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectTemplate(key)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left text-xs font-semibold transition-all ${
                        active
                          ? 'bg-indigo-600/20 border-indigo-400 text-white shadow-sm'
                          : 'bg-slate-800/50 border-slate-700/70 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0 text-indigo-300" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Palette selector */}
            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                <Palette className="w-3.5 h-3.5" /> Paleta Visual
              </label>
              <div className="flex flex-wrap gap-2">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setThemeId(t.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      themeId === t.id
                        ? 'border-white text-white bg-slate-800'
                        : 'border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: t.accent }}
                    />
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Nome do Paciente (opcional)
                </label>
                <input
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Ex.: Maria"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Etiqueta Superior
                </label>
                <input
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Título Principal
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Premissa Libertadora / Frase-Âncora
              </label>
              <textarea
                rows={3}
                value={premise}
                onChange={(e) => setPremise(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Passos Práticos / Micro-Ações (1 por linha, até 5)
              </label>
              <textarea
                rows={4}
                value={actionsText}
                onChange={(e) => setActionsText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Nota de Rodapé
              </label>
              <input
                value={footerNote}
                onChange={(e) => setFooterNote(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Right Live Preview */}
          <div className="lg:col-span-5 flex flex-col items-center justify-between bg-slate-950/70 border border-slate-800 rounded-2xl p-4 gap-4">
            <div className="w-full flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-slate-300">Prévia em Alta Resolução (4:5)</span>
              <span>1080 × 1350 px</span>
            </div>

            <div className="w-full max-w-[320px] aspect-[4/5] rounded-xl overflow-hidden shadow-2xl border border-slate-700/80 bg-slate-900">
              <canvas ref={canvasRef} className="w-full h-full object-contain block" />
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadPng}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors shadow-lg shadow-indigo-900/40"
              >
                {downloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                {downloaded ? 'PNG Baixado!' : 'Baixar PNG'}
              </button>
              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow-lg shadow-emerald-900/40"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copiado p/ WhatsApp!' : 'Copiar p/ WhatsApp'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
