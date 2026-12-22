import React from 'react';
import { computeNextRegisterState, getBits, getFlags } from '../data/usrLogic';
import { FEEDBACK_TYPES, MODES } from '../data/projectData';

// 7-Segment active segments map [a,b,c,d,e,f,g] for 0..F
const SEGMENTS = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
  A: [1, 1, 1, 0, 1, 1, 1],
  B: [0, 0, 1, 1, 1, 1, 1],
  C: [1, 0, 0, 1, 1, 1, 0],
  D: [0, 1, 1, 1, 1, 0, 1],
  E: [1, 0, 0, 1, 1, 1, 1],
  F: [1, 0, 0, 0, 1, 1, 1],
};

function SevenSeg({ x, y, hexChar, title, sub }) {
  const nx = Number(x);
  const ny = Number(y);
  const seg = SEGMENTS[hexChar] || SEGMENTS['0'];
  const onCol = '#10b981';
  const offCol = '#e2e8f0';
  return (
    <g>
      <rect x={nx} y={ny} width="56" height="86" rx="6" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
      <g transform={`translate(${nx + 11}, ${ny + 12})`}>
        {/* a */}
        <rect x="4" y="0" width="26" height="5" rx="2.5" fill={seg[0] ? onCol : offCol} />
        {/* b */}
        <rect x="29" y="4" width="5" height="24" rx="2.5" fill={seg[1] ? onCol : offCol} />
        {/* c */}
        <rect x="29" y="31" width="5" height="24" rx="2.5" fill={seg[2] ? onCol : offCol} />
        {/* d */}
        <rect x="4" y="54" width="26" height="5" rx="2.5" fill={seg[3] ? onCol : offCol} />
        {/* e */}
        <rect x="0" y="31" width="5" height="24" rx="2.5" fill={seg[4] ? onCol : offCol} />
        {/* f */}
        <rect x="0" y="4" width="5" height="24" rx="2.5" fill={seg[5] ? onCol : offCol} />
        {/* g */}
        <rect x="4" y="27" width="26" height="5" rx="2.5" fill={seg[6] ? onCol : offCol} />
      </g>
      <text x={nx + 28} y={ny + 101} fill="#0f172a" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
        {title}
      </text>
      <text x={nx + 28} y={ny + 114} fill="#059669" fontSize="10" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
        {sub}
      </text>
    </g>
  );
}

function LedBulb({ x, y, on, label, val }) {
  const nx = Number(x);
  const ny = Number(y);
  return (
    <g>
      <circle
        cx={nx}
        cy={ny}
        r="11"
        fill={on ? '#10b981' : '#e2e8f0'}
        stroke={on ? '#047857' : '#94a3b8'}
        strokeWidth="2"
      />
      {on && <circle cx={nx} cy={ny} r="16" fill="#10b981" opacity="0.2" />}
      <rect x={nx + 34} y={ny - 10} width="20" height="20" rx="3" fill="#ffffff" stroke={on ? '#059669' : '#2563eb'} strokeWidth="2" />
      <text x={nx + 44} y={ny + 4} fill={on ? '#059669' : '#1e40af'} fontSize="11.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
        {val}
      </text>
      <text x={nx + 62} y={ny + 4} fill="#0f172a" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">
        {label}
      </text>
    </g>
  );
}

/**
 * CircuitVerse-Authentic Interactive 2D Simulator Canvas.
 * Left: Direct clickable CircuitVerse input boxes (D[7:0], S[1:0], F[1:0], Ext_SR, Ext_SL, CLK_Step, CLR).
 * Middle: Feedback Ctrl, Clock & Mode, Upper [7:4] Slice, Lower [3:0] Slice.
 * Right: Status Analyzer, Dual 7-Segment HexDisplays, Q[7:0] Bus, Zero/Parity/Sign LEDs.
 * Animates sequentially Input -> Middle -> Slices -> Output across Steps 1-4!
 */
export default function Circuit2DSimulator({
  q,
  beforeQ = q,
  d,
  s,
  f,
  extSR,
  extSL,
  clr,
  microStep,
  onToggleDBit,
  onToggleSBit,
  onToggleFBit,
  onToggleExtSR,
  onToggleExtSL,
  onToggleCLR,
  onPulseClock,
}) {
  const cycleBaseQ = microStep >= 3 ? beforeQ : q;
  const sim = computeNextRegisterState({ q: cycleBaseQ, d, s, f, extSR, extSL, clr });
  const shownQ = q;
  const shownBits = getBits(shownQ);
  const dBits = getBits(d);
  const flags = getFlags(shownQ);
  const sBits = [(s >> 1) & 1, s & 1];
  const fBits = [(f >> 1) & 1, f & 1];

  const isShiftR = clr === 0 && s === 1;
  const isShiftL = clr === 0 && s === 2;
  const activeMode = MODES[s];
  const activeFb = FEEDBACK_TYPES[f];

  const wCol = (activeStep, onlyWhen = true) =>
    onlyWhen && microStep === activeStep ? '#10b981' : onlyWhen && microStep > activeStep ? '#059669' : '#94a3b8';
  const wWidth = (activeStep, onlyWhen = true) => (onlyWhen && microStep === activeStep ? 3.5 : 1.8);
  const wCls = (activeStep, onlyWhen = true) => (onlyWhen && microStep === activeStep ? 'wire-flow' : '');

  const Packet = ({ step, path, dur = '0.9s', cond = true }) =>
    cond && microStep === step ? (
      <circle r="5.5" fill="#10b981" stroke="#ffffff" strokeWidth="2">
        <animateMotion dur={dur} repeatCount="indefinite" path={path} />
      </circle>
    ) : null;

  return (
    <div className="rounded-2xl border-2 border-emerald-200 bg-white overflow-hidden shadow-md">
      {/* Subtle Graph Paper Canvas Header */}
      <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-emerald-950">
          Interactive CircuitVerse Canvas — <span className="text-emerald-700">Click any green input box on the left to change 0 ↔ 1!</span>
        </span>
        <span className="mono font-bold text-emerald-700">
          {microStep === 0 ? 'IDLE (Press Play or Click CLK_Step)' : `ANIMATING STEP ${microStep} OF 4`}
        </span>
      </div>

      <div
        className="overflow-x-auto p-2"
        style={{
          backgroundColor: '#ffffff',
          backgroundImage:
            'linear-gradient(to right, rgba(16,185,129,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.08) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <svg viewBox="0 0 1120 500" className="w-full min-w-[820px] h-auto select-none">
          {/* Circuit Title (exactly like Image 2) */}
          <text x="560" y="24" fill="#334155" fontSize="13" fontWeight="700" textAnchor="middle" fontFamily="Inter, sans-serif">
            COA Course Project: 8-Bit Bidirectional Universal Shift Register System (00:Hold | 01:Right | 10:Left | 11:Load)
          </text>

          {/* ================= LEFT INPUTS (CLICKABLE LIKE CIRCUITVERSE!) ================= */}
          {/* D[7:0] */}
          <text x="20" y="72" fill="#0f172a" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono">D[7:0]</text>
          <rect x="68" y="55" width="160" height="24" rx="4" fill="#ffffff" stroke="#059669" strokeWidth="2" />
          {dBits.map((bit, i) => {
            const bitNum = 7 - i;
            const bx = 68 + i * 20;
            return (
              <g key={`din_${bitNum}`} onClick={() => onToggleDBit(bitNum)} style={{ cursor: 'pointer' }}>
                <title>{`Click to toggle D${bitNum} (currently ${bit})`}</title>
                <rect x={bx + 1} y="56" width="18" height="22" rx="2" fill={bit ? '#d1fae5' : '#ffffff'} />
                <text x={bx + 10} y="71" fill={bit ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                  {bit}
                </text>
              </g>
            );
          })}

          {/* S[1:0] (Mode) */}
          <text x="20" y="152" fill="#0f172a" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono">S[1:0] (Mode)</text>
          <rect x="122" y="135" width="42" height="24" rx="4" fill="#ffffff" stroke="#059669" strokeWidth="2" />
          {sBits.map((b, i) => (
            <g key={`sin_${i}`} onClick={() => onToggleSBit(1 - i)} style={{ cursor: 'pointer' }}>
              <title>{`Click to toggle Mode bit S${1 - i}`}</title>
              <rect x={123 + i * 20} y="136" width="19" height="22" rx="2" fill={b ? '#d1fae5' : '#ffffff'} />
              <text x={132 + i * 20} y="151" fill={b ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                {b}
              </text>
            </g>
          ))}

          {/* F[1:0] (Type) */}
          <text x="20" y="220" fill="#0f172a" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono">F[1:0] (Type)</text>
          <rect x="122" y="203" width="42" height="24" rx="4" fill="#ffffff" stroke="#059669" strokeWidth="2" />
          {fBits.map((b, i) => (
            <g key={`fin_${i}`} onClick={() => onToggleFBit(1 - i)} style={{ cursor: 'pointer' }}>
              <title>{`Click to toggle Feedback bit F${1 - i}`}</title>
              <rect x={123 + i * 20} y="204" width="19" height="22" rx="2" fill={b ? '#d1fae5' : '#ffffff'} />
              <text x={132 + i * 20} y="219" fill={b ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                {b}
              </text>
            </g>
          ))}

          {/* Ext_SR */}
          <text x="20" y="274" fill="#0f172a" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono">Ext_SR</text>
          <g onClick={onToggleExtSR} style={{ cursor: 'pointer' }}>
            <title>Click to toggle Ext_SR (0 or 1)</title>
            <rect x="122" y="257" width="22" height="24" rx="4" fill={extSR ? '#d1fae5' : '#ffffff'} stroke="#059669" strokeWidth="2" />
            <text x="133" y="273" fill={extSR ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{extSR}</text>
          </g>

          {/* Ext_SL */}
          <text x="20" y="319" fill="#0f172a" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono">Ext_SL</text>
          <g onClick={onToggleExtSL} style={{ cursor: 'pointer' }}>
            <title>Click to toggle Ext_SL (0 or 1)</title>
            <rect x="122" y="302" width="22" height="24" rx="4" fill={extSL ? '#d1fae5' : '#ffffff'} stroke="#059669" strokeWidth="2" />
            <text x="133" y="318" fill={extSL ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{extSL}</text>
          </g>

          {/* CLK_Step Button (Clicking animates 1 clock pulse!) */}
          <text x="20" y="392" fill="#0f172a" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono">CLK_Step</text>
          <g onClick={onPulseClock} style={{ cursor: 'pointer' }}>
            <title>Click CLK_Step to run animated clock step!</title>
            <rect
              x="122"
              y="375"
              width="24"
              height="24"
              rx="4"
              fill={microStep === 3 ? '#10b981' : '#ecfdf5'}
              stroke="#059669"
              strokeWidth="2.2"
            />
            <text x="134" y="391" fill={microStep === 3 ? '#ffffff' : '#065f46'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              {microStep === 3 ? '1' : '0'}
            </text>
          </g>

          {/* CLR (Reset) */}
          <text x="20" y="454" fill="#0f172a" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono">CLR (Reset)</text>
          <g onClick={onToggleCLR} style={{ cursor: 'pointer' }}>
            <title>Click to toggle Reset Broom CLR (0 or 1)</title>
            <rect
              x="122"
              y="437"
              width="22"
              height="24"
              rx="4"
              fill={clr ? '#fee2e2' : '#ffffff'}
              stroke={clr ? '#dc2626' : '#059669'}
              strokeWidth="2"
            />
            <text x="133" y="453" fill={clr ? '#b91c1c' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{clr}</text>
          </g>

          {/* ================= STAGE 1 WIRES: INPUTS -> SPLITTER, FEEDBACK, CLOCK ================= */}
          {/* D[7:0] -> Splitter */}
          <path d="M 228 67 L 266 67" fill="none" stroke={wCol(1)} strokeWidth={wWidth(1)} className={wCls(1)} />
          <Packet step={1} path="M 228 67 L 266 67" />

          {/* Splitter Box [4:7 / 0:3] */}
          <polygon points="266,52 288,58 288,88 266,82" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
          <text x="277" y="74" fill="#0f172a" fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">4:7</text>

          {/* S[1:0] -> Clock & Mode AND Slices */}
          <path d="M 164 147 L 245 147 L 245 438 L 285 438" fill="none" stroke={wCol(1)} strokeWidth={wWidth(1)} className={wCls(1)} />
          <Packet step={1} path="M 164 147 L 245 147 L 245 438 L 285 438" />

          {/* F[1:0], Ext_SR, Ext_SL -> Feedback Ctrl */}
          <path d="M 164 215 L 285 215" fill="none" stroke={wCol(1)} strokeWidth={wWidth(1)} className={wCls(1)} />
          <Packet step={1} path="M 164 215 L 285 215" />
          <path d="M 144 269 L 285 269" fill="none" stroke={wCol(1)} strokeWidth={wWidth(1)} className={wCls(1)} />
          <Packet step={1} path="M 144 269 L 285 269" cond={isShiftR} />
          <path d="M 144 314 L 285 314" fill="none" stroke={wCol(1)} strokeWidth={wWidth(1)} className={wCls(1)} />
          <Packet step={1} path="M 144 314 L 285 314" cond={isShiftL} />

          {/* CLK_Step -> Clock & Mode */}
          <path d="M 146 387 L 285 387" fill="none" stroke={wCol(3)} strokeWidth={wWidth(3)} className={wCls(3)} />
          <Packet step={3} path="M 146 387 L 285 387" dur="0.6s" />

          {/* ================= STAGE 2 WIRES: SPLITTER, FEEDBACK, S -> UPPER & LOWER SLICES ================= */}
          {/* Splitter -> Upper D[3:0] */}
          <path d="M 288 64 L 495 64" fill="none" stroke={wCol(2, s === 3)} strokeWidth={wWidth(2, s === 3)} className={wCls(2, s === 3)} />
          <Packet step={2} path="M 288 64 L 495 64" cond={s === 3} />

          {/* Splitter -> Lower D[3:0] */}
          <path d="M 288 78 L 456 78 L 456 268 L 495 268" fill="none" stroke={wCol(2, s === 3)} strokeWidth={wWidth(2, s === 3)} className={wCls(2, s === 3)} />
          <Packet step={2} path="M 288 78 L 456 78 L 456 268 L 495 268" cond={s === 3} />

          {/* S[1:0] branch -> Upper & Lower slices */}
          <path d="M 245 147 L 495 147" fill="none" stroke={wCol(2)} strokeWidth={wWidth(2)} className={wCls(2)} />
          <path d="M 468 147 L 468 351 L 495 351" fill="none" stroke={wCol(2)} strokeWidth={wWidth(2)} className={wCls(2)} />
          <Packet step={2} path="M 245 147 L 495 147" />
          <Packet step={2} path="M 468 147 L 468 351 L 495 351" />

          {/* Feedback SR_Out -> Upper SR_IN */}
          <path d="M 435 235 L 446 235 L 446 92 L 495 92" fill="none" stroke={wCol(2, isShiftR)} strokeWidth={wWidth(2, isShiftR)} className={wCls(2, isShiftR)} />
          <Packet step={2} path="M 435 235 L 446 235 L 446 92 L 495 92" cond={isShiftR} />

          {/* Feedback SL_Out -> Lower SL_IN */}
          <path d="M 435 296 L 495 296" fill="none" stroke={wCol(2, isShiftL)} strokeWidth={wWidth(2, isShiftL)} className={wCls(2, isShiftL)} />
          <Packet step={2} path="M 435 296 L 495 296" cond={isShiftL} />

          {/* CASCADE BRIDGE: Upper SO_R -> Lower SR_IN & Lower SO_L -> Upper SL_IN */}
          <path d="M 643 125 L 664 125 L 664 218 L 480 218 L 480 296 L 495 296" fill="none" stroke={wCol(2, isShiftR)} strokeWidth={wWidth(2, isShiftR)} className={wCls(2, isShiftR)} />
          <Packet step={2} path="M 643 125 L 664 125 L 664 218 L 480 218 L 480 296 L 495 296" cond={isShiftR} dur="1.1s" />

          <path d="M 643 356 L 676 356 L 676 230 L 474 230 L 474 120 L 495 120" fill="none" stroke={wCol(2, isShiftL)} strokeWidth={wWidth(2, isShiftL)} className={wCls(2, isShiftL)} />
          <Packet step={2} path="M 643 356 L 676 356 L 676 230 L 474 230 L 474 120 L 495 120" cond={isShiftL} dur="1.1s" />

          {/* ================= STAGE 3 WIRES: CLK_Out & CLR -> SLICES -> COMBINER -> Q[7:0] ================= */}
          {/* CLK_Out -> Slices */}
          <path d="M 435 387 L 482 387 L 482 170 L 495 170" fill="none" stroke={wCol(3)} strokeWidth={wWidth(3)} className={wCls(3)} />
          <path d="M 482 376 L 495 376" fill="none" stroke={wCol(3)} strokeWidth={wWidth(3)} className={wCls(3)} />
          <Packet step={3} path="M 435 387 L 482 387 L 482 170 L 495 170" dur="0.7s" />

          {/* CLR wire */}
          <path d="M 144 449 L 548 449 L 548 398" fill="none" stroke={clr ? '#dc2626' : '#94a3b8'} strokeWidth={clr ? 3 : 1.5} className={clr ? 'wire-flow' : ''} />
          <path d="M 564 398 L 564 194" fill="none" stroke={clr ? '#dc2626' : '#94a3b8'} strokeWidth={clr ? 3 : 1.5} className={clr ? 'wire-flow' : ''} />

          {/* Upper Q[3:0] & Lower Q[3:0] -> Combiner [4:7 / 0:3] */}
          <path d="M 643 82 L 700 82 L 700 182 L 716 182" fill="none" stroke={wCol(3)} strokeWidth={wWidth(3)} className={wCls(3)} />
          <path d="M 643 284 L 700 284 L 700 198 L 716 198" fill="none" stroke={wCol(3)} strokeWidth={wWidth(3)} className={wCls(3)} />
          <Packet step={3} path="M 643 82 L 700 82 L 700 182 L 716 182" dur="0.8s" />
          <Packet step={3} path="M 643 284 L 700 284 L 700 198 L 716 198" dur="0.8s" />

          {/* Combiner Box */}
          <polygon points="716,172 738,164 738,216 716,208" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
          <text x="727" y="194" fill="#0f172a" fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">0:7</text>

          {/* SO_Left (Q7) & SO_Right (Q0) tap wires */}
          <path d="M 643 152 L 690 152 L 690 48 L 748 48" fill="none" stroke={wCol(3)} strokeWidth="1.6" />
          <rect x="748" y="37" width="22" height="22" rx="3" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
          <text x="759" y="52" fill="#1e40af" fontSize="11.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{shownBits[0]}</text>
          <text x="778" y="52" fill="#0f172a" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono">SO_Left (Q7)</text>

          <path d="M 643 328 L 690 328 L 690 448 L 748 448" fill="none" stroke={wCol(3)} strokeWidth="1.6" />
          <rect x="748" y="437" width="22" height="22" rx="3" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
          <text x="759" y="452" fill="#1e40af" fontSize="11.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{shownBits[7]}</text>
          <text x="778" y="452" fill="#0f172a" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono">SO_Right (Q0)</text>

          {/* ================= STAGE 4 WIRES: COMBINER -> Q[7:0], STATUS ANALYZER, HEX & LEDs ================= */}
          <path d="M 738 190 L 764 190 L 764 78 L 860 78" fill="none" stroke={wCol(4)} strokeWidth={wWidth(4)} className={wCls(4)} />
          <path d="M 764 190 L 786 190" fill="none" stroke={wCol(4)} strokeWidth={wWidth(4)} className={wCls(4)} />
          <Packet step={4} path="M 738 190 L 764 190 L 764 78 L 860 78" dur="0.8s" />
          <Packet step={4} path="M 764 190 L 786 190" dur="0.6s" />

          {/* Status Analyzer -> Hex Displays & LEDs */}
          <path d="M 916 185 L 972 185 L 972 215" fill="none" stroke={wCol(4)} strokeWidth={wWidth(4)} className={wCls(4)} />
          <path d="M 916 205 L 1044 205 L 1044 215" fill="none" stroke={wCol(4)} strokeWidth={wWidth(4)} className={wCls(4)} />
          <path d="M 916 232 L 948 232 L 948 312 L 972 312" fill="none" stroke={wCol(4)} strokeWidth={wWidth(4)} className={wCls(4)} />
          <path d="M 916 250 L 940 250 L 940 364 L 972 364" fill="none" stroke={wCol(4)} strokeWidth={wWidth(4)} className={wCls(4)} />
          <path d="M 916 268 L 932 268 L 932 416 L 972 416" fill="none" stroke={wCol(4)} strokeWidth={wWidth(4)} className={wCls(4)} />
          <Packet step={4} path="M 916 185 L 972 185 L 972 215" dur="0.7s" />

          {/* ================= SUBCIRCUIT BLOCKS ================= */}
          {/* Feedback Ctrl (ShiftFeedbackUnit) */}
          <g>
            <rect
              x="285"
              y="196"
              width="150"
              height="136"
              rx="8"
              fill={microStep === 1 ? '#ecfdf5' : '#ffffff'}
              stroke={microStep === 1 ? '#059669' : '#0f172a'}
              strokeWidth={microStep === 1 ? '2.8' : '2'}
            />
            <text x="360" y="218" fill="#065f46" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              Feedback Ctrl
            </text>
            <text x="360" y="232" fill="#64748b" fontSize="9" textAnchor="middle" fontFamily="JetBrains Mono">
              ShiftFeedbackUnit
            </text>
            <rect x="297" y="242" width="126" height="36" rx="5" fill="#f0fdf4" stroke="#a7f3d0" />
            <text x="360" y="257" fill="#065f46" fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              {activeFb.name.split(' (')[0]}
            </text>
            <text x="360" y="271" fill="#059669" fontSize="9.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              SR_Out={sim.srIn} | SL_Out={sim.slIn}
            </text>
            <text x="295" y="297" fill="#475569" fontSize="8.5" fontFamily="JetBrains Mono">Ext_SR</text>
            <text x="295" y="317" fill="#475569" fontSize="8.5" fontFamily="JetBrains Mono">Ext_SL</text>
            <text x="427" y="242" fill="#059669" fontSize="8.5" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">SR_Out</text>
            <text x="427" y="302" fill="#059669" fontSize="8.5" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">SL_Out</text>
          </g>

          {/* Clock & Mode (ClockAndModeUnit) */}
          <g>
            <rect
              x="285"
              y="362"
              width="150"
              height="108"
              rx="8"
              fill={microStep === 1 || microStep === 3 ? '#ecfdf5' : '#ffffff'}
              stroke={microStep === 1 || microStep === 3 ? '#059669' : '#0f172a'}
              strokeWidth={microStep === 1 || microStep === 3 ? '2.8' : '2'}
            />
            <text x="360" y="382" fill="#065f46" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              Clock &amp; Mode
            </text>
            <text x="360" y="395" fill="#64748b" fontSize="8.5" textAnchor="middle" fontFamily="JetBrains Mono">
              ClockAndModeUnit
            </text>
            {/* 4 Mode Status LEDs matching Image 2 (M_Hold, M_ShR, M_ShL, M_Load) */}
            {MODES.map((m, idx) => {
              const ly = 404 + idx * 14.5;
              const on = clr === 0 && s === m.s;
              return (
                <g key={`mled_${m.key}`}>
                  <text x="424" y={ly + 7} fill={on ? '#059669' : '#64748b'} fontSize="8.5" fontWeight={on ? '800' : '600'} textAnchor="end" fontFamily="JetBrains Mono">
                    {m.name}
                  </text>
                  <rect x="444" y={ly - 1} width="14" height="12" rx="2" fill={on ? '#10b981' : '#ffffff'} stroke={on ? '#047857' : '#2563eb'} strokeWidth="1.4" />
                  <text x="451" y={ly + 8} fill={on ? '#ffffff' : '#1e40af'} fontSize="8.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                    {on ? '1' : '0'}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Upper [7:4] Slice */}
          <g>
            <rect
              x="495"
              y="44"
              width="148"
              height="150"
              rx="8"
              fill={microStep === 2 || microStep === 3 ? '#ecfdf5' : '#ffffff'}
              stroke={microStep === 2 || microStep === 3 ? '#059669' : '#0f172a'}
              strokeWidth={microStep === 2 || microStep === 3 ? '2.8' : '2'}
            />
            <text x="569" y="64" fill="#065f46" fontSize="11.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              Upper [7:4]
            </text>
            <text x="569" y="78" fill="#64748b" fontSize="9" textAnchor="middle" fontFamily="JetBrains Mono">
              Usr4BitSlice #1
            </text>
            <rect x="513" y="92" width="112" height="44" rx="6" fill="#064e3b" />
            <text x="569" y="108" fill="#a7f3d0" fontSize="8.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              4 BITS NOW (Q7..Q4)
            </text>
            <text x="569" y="128" fill="#34d399" fontSize="18" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono" letterSpacing="4">
              {shownBits.slice(0, 4).join('')}
            </text>
            <text x="569" y="156" fill="#059669" fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              {microStep === 2 ? `Next -> ${sim.muxTargets.slice(0, 4).join('')}` : `Hex: ${flags.hexMsb} (${flags.upperNibble})`}
            </text>
            <text x="569" y="178" fill="#64748b" fontSize="8.5" textAnchor="middle" fontFamily="JetBrains Mono">
              Mode: {activeMode.name}
            </text>
          </g>

          {/* Lower [3:0] Slice */}
          <g>
            <rect
              x="495"
              y="246"
              width="148"
              height="150"
              rx="8"
              fill={microStep === 2 || microStep === 3 ? '#ecfdf5' : '#ffffff'}
              stroke={microStep === 2 || microStep === 3 ? '#059669' : '#0f172a'}
              strokeWidth={microStep === 2 || microStep === 3 ? '2.8' : '2'}
            />
            <text x="569" y="266" fill="#065f46" fontSize="11.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              Lower [3:0]
            </text>
            <text x="569" y="280" fill="#64748b" fontSize="9" textAnchor="middle" fontFamily="JetBrains Mono">
              Usr4BitSlice #2
            </text>
            <rect x="513" y="294" width="112" height="44" rx="6" fill="#064e3b" />
            <text x="569" y="310" fill="#a7f3d0" fontSize="8.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              4 BITS NOW (Q3..Q0)
            </text>
            <text x="569" y="330" fill="#34d399" fontSize="18" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono" letterSpacing="4">
              {shownBits.slice(4, 8).join('')}
            </text>
            <text x="569" y="358" fill="#059669" fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              {microStep === 2 ? `Next -> ${sim.muxTargets.slice(4, 8).join('')}` : `Hex: ${flags.hexLsb} (${flags.lowerNibble})`}
            </text>
            <text x="569" y="380" fill="#64748b" fontSize="8.5" textAnchor="middle" fontFamily="JetBrains Mono">
              SO_R ↔ SO_L Bridge
            </text>
          </g>

          {/* Q[7:0] Output Box (Top-Right like Image 2) */}
          <rect x="860" y="66" width="160" height="24" rx="4" fill="#ffffff" stroke="#059669" strokeWidth="2" />
          {shownBits.map((b, i) => (
            <g key={`qout_${i}`}>
              <rect x={861 + i * 20} y="67" width="18" height="22" rx="2" fill={b ? '#d1fae5' : '#ffffff'} />
              <text x={870 + i * 20} y="82" fill={b ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                {b}
              </text>
            </g>
          ))}
          <text x="1030" y="82" fill="#0f172a" fontSize="12" fontWeight="800" fontFamily="JetBrains Mono">Q[7:0]</text>

          {/* Status Analyzer (StatusFlagUnit) */}
          <g>
            <rect
              x="786"
              y="156"
              width="130"
              height="136"
              rx="8"
              fill={microStep === 4 ? '#ecfdf5' : '#ffffff'}
              stroke={microStep === 4 ? '#059669' : '#0f172a'}
              strokeWidth={microStep === 4 ? '2.8' : '2'}
            />
            <text x="851" y="177" fill="#065f46" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              Status Analyzer
            </text>
            <text x="851" y="191" fill="#64748b" fontSize="8.5" textAnchor="middle" fontFamily="JetBrains Mono">
              StatusFlagUnit
            </text>
            <rect x="798" y="203" width="106" height="40" rx="5" fill="#f0fdf4" stroke="#a7f3d0" />
            <text x="851" y="219" fill="#065f46" fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              Hex: 0x{flags.hexMsb}{flags.hexLsb}
            </text>
            <text x="851" y="234" fill="#059669" fontSize="9.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              Signed: {flags.signedVal}
            </text>
            <text x="908" y="238" fill="#475569" fontSize="8.5" textAnchor="end" fontFamily="JetBrains Mono">Z →</text>
            <text x="908" y="256" fill="#475569" fontSize="8.5" textAnchor="end" fontFamily="JetBrains Mono">P →</text>
            <text x="908" y="274" fill="#475569" fontSize="8.5" textAnchor="end" fontFamily="JetBrains Mono">N →</text>
          </g>

          {/* Dual 7-Segment Displays */}
          <SevenSeg x={944} y={128} hexChar={flags.hexMsb} title="MSB [7:4]" sub={`Sum=${flags.upperNibble}`} />
          <SevenSeg x={1016} y={128} hexChar={flags.hexLsb} title="LSB [3:0]" sub={`Sum=${flags.lowerNibble}`} />

          {/* Zero, Parity, Sign LED Bulbs */}
          <LedBulb x={972} y={312} on={flags.z === 1} label="Zero (Z)" val={flags.z} />
          <LedBulb x={972} y={364} on={flags.p === 1} label="Parity (P)" val={flags.p} />
          <LedBulb x={972} y={416} on={flags.n === 1} label="Sign (N)" val={flags.n} />
        </svg>
      </div>
    </div>
  );
}
