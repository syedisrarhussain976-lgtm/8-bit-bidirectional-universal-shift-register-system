import React from 'react';
import { evalUsrBitCell, evalUsr4BitSlice, getBits, getFlags, resolveFeedbackInputs } from '../data/usrLogic';

function CvPinIn({ x, y, label, val, onClick, width = 22, danger = false, tip = 'Click to toggle 0/1' }) {
  return (
    <g>
      <text x={x - 10} y={y + 4} fill="#0f172a" fontSize="11.5" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">
        {label}
      </text>
      <g onClick={onClick} style={{ cursor: 'pointer' }}>
        <title>{tip}</title>
        <rect
          x={x}
          y={y - 12}
          width={width}
          height="24"
          rx="4"
          fill={val ? (danger ? '#fee2e2' : '#d1fae5') : '#ffffff'}
          stroke={danger && val ? '#dc2626' : '#059669'}
          strokeWidth="2"
        />
        <text
          x={x + width / 2}
          y={y + 4}
          fill={danger && val ? '#b91c1c' : val ? '#065f46' : '#0f172a'}
          fontSize="12"
          fontWeight="800"
          textAnchor="middle"
          fontFamily="JetBrains Mono"
        >
          {val}
        </text>
      </g>
    </g>
  );
}

function CvPinOut({ x, y, label, val }) {
  return (
    <g>
      <rect x={x} y={y - 11} width="22" height="22" rx="3" fill="#ffffff" stroke={val ? '#059669' : '#2563eb'} strokeWidth="2" />
      <text x={x + 11} y={y + 4} fill={val ? '#059669' : '#1e40af'} fontSize="11.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
        {val}
      </text>
      <text x={x + 30} y={y + 4} fill="#0f172a" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono">
        {label}
      </text>
    </g>
  );
}

function CvLed({ x, y, on, label }) {
  return (
    <g>
      <circle cx={x} cy={y} r="10" fill={on ? '#10b981' : '#e2e8f0'} stroke={on ? '#047857' : '#94a3b8'} strokeWidth="2" />
      {on && <circle cx={x} cy={y} r="15" fill="#10b981" opacity="0.22" />}
      {label && (
        <text x={x + 18} y={y + 4} fill={on ? '#065f46' : '#475569'} fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono">
          {label}
        </text>
      )}
    </g>
  );
}

function useStepWire(microStep) {
  const col = (step, on = true) =>
    on && microStep === step ? '#10b981' : on && microStep > step ? '#059669' : '#94a3b8';
  const w = (step, on = true) => (on && microStep === step ? 3.5 : 1.8);
  const cls = (step, on = true) => (on && microStep === step ? 'wire-flow' : '');
  const Packet = ({ step, path, dur = '0.85s', cond = true }) =>
    cond && microStep === step ? (
      <circle r="5" fill="#10b981" stroke="#ffffff" strokeWidth="2">
        <animateMotion dur={dur} repeatCount="indefinite" path={path} />
      </circle>
    ) : null;
  return { col, w, cls, Packet };
}

function CanvasShell({ title, microStep, height = 435, children }) {
  return (
    <div className="rounded-2xl border-2 border-emerald-200 bg-white overflow-hidden shadow-md">
      <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-emerald-950">
          {title} — <span className="text-emerald-700">Click any green input box on the left to test!</span>
        </span>
        <span className="mono font-bold text-emerald-700">
          {microStep === 0 ? 'IDLE (Press Play Step-by-Step or Click Any Step)' : `ANIMATING STEP ${microStep} OF 4`}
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
        <svg viewBox={`0 0 1120 ${height}`} className="w-full min-w-[800px] h-auto select-none">
          {children}
        </svg>
      </div>
    </div>
  );
}

/* ==================== 1. UsrBitCell ==================== */
export function UsrBitCellCanvas({ state, setState, microStep, onPulse }) {
  const { qBit, beforeQBit, rightIn, leftIn, parIn, s, clr } = state;
  const baseQ = microStep >= 3 ? beforeQBit : qBit;
  const ev = evalUsrBitCell({ qBit: baseQ, rightIn, leftIn, parIn, s, clr });
  const { col, w, cls, Packet } = useStepWire(microStep);
  const sBits = [(s >> 1) & 1, s & 1];

  return (
    <CanvasShell title="Subcircuit 1: UsrBitCell (4:1 Mode MUX + D Flip-Flop)" microStep={microStep}>
      <text x="560" y="26" fill="#334155" fontSize="13" fontWeight="700" textAnchor="middle">
        UsrBitCell: 1-Bit Universal Storage Cell (I0:Hold | I1:Right_In | I2:Left_In | I3:Par_In)
      </text>

      <CvPinIn x={135} y={120} label="Right_In" val={rightIn} onClick={() => setState((st) => ({ ...st, rightIn: st.rightIn ^ 1 }))} />
      <CvPinIn x={135} y={165} label="Left_In" val={leftIn} onClick={() => setState((st) => ({ ...st, leftIn: st.leftIn ^ 1 }))} />
      <CvPinIn x={135} y={210} label="Par_In" val={parIn} onClick={() => setState((st) => ({ ...st, parIn: st.parIn ^ 1 }))} />

      <text x="125" y="284" fill="#0f172a" fontSize="11.5" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">S[1:0]</text>
      <rect x="135" y="268" width="42" height="24" rx="4" fill="#ffffff" stroke="#059669" strokeWidth="2" />
      {sBits.map((b, i) => (
        <g key={i} onClick={() => setState((st) => ({ ...st, s: st.s ^ (1 << (1 - i)) }))} style={{ cursor: 'pointer' }}>
          <rect x={136 + i * 20} y="269" width="19" height="22" rx="2" fill={b ? '#d1fae5' : '#ffffff'} />
          <text x={145 + i * 20} y="284" fill={b ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{b}</text>
        </g>
      ))}

      <CvPinIn x={135} y={335} label="CLK" val={microStep === 3 ? 1 : 0} onClick={onPulse} tip="Click CLK to step!" />
      <CvPinIn x={135} y={385} label="CLR" val={clr} danger onClick={() => setState((st) => ({ ...st, clr: st.clr ^ 1 }))} />

      {/* Stage 1 Wires -> MUX */}
      <path d="M 157 120 L 385 120" fill="none" stroke={col(1, s === 1)} strokeWidth={w(1, s === 1)} className={cls(1, s === 1)} />
      <path d="M 157 165 L 385 165" fill="none" stroke={col(1, s === 2)} strokeWidth={w(1, s === 2)} className={cls(1, s === 2)} />
      <path d="M 157 210 L 385 210" fill="none" stroke={col(1, s === 3)} strokeWidth={w(1, s === 3)} className={cls(1, s === 3)} />
      <path d="M 177 280 L 425 280 L 425 227" fill="none" stroke={col(1)} strokeWidth={w(1)} className={cls(1)} />
      <Packet step={1} path="M 157 120 L 385 120" cond={s === 1} />
      <Packet step={1} path="M 157 165 L 385 165" cond={s === 2} />
      <Packet step={1} path="M 157 210 L 385 210" cond={s === 3} />
      <Packet step={1} path="M 177 280 L 425 280 L 425 227" />

      {/* Hold Feedback Wire Q -> I0 */}
      <path d="M 815 145 L 845 145 L 845 52 L 330 52 L 330 78 L 385 78" fill="none" stroke={col(4)} strokeWidth={w(4)} className={cls(4)} />
      <Packet step={4} path="M 815 145 L 845 145 L 845 52 L 330 52 L 330 78 L 385 78" dur="1.1s" />

      {/* 4:1 MUX Block */}
      <polygon
        points="385,60 475,92 475,208 385,240"
        fill={microStep === 2 ? '#ecfdf5' : '#ffffff'}
        stroke={microStep === 2 ? '#059669' : '#0f172a'}
        strokeWidth={microStep === 2 ? 3 : 2}
      />
      <text x="452" y="146" fill="#065f46" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">MUX</text>
      <text x="452" y="162" fill="#059669" fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">4:1</text>
      {['I0:Hold', 'I1:R_In', 'I2:L_In', 'I3:Par'].map((lbl, i) => (
        <text key={lbl} x="392" y={83 + i * 43} fill={s === i ? '#059669' : '#64748b'} fontSize="8.5" fontWeight={s === i ? '800' : '600'} fontFamily="JetBrains Mono">
          {lbl}
        </text>
      ))}

      {/* Stage 2 Wire MUX -> DFF.D (plenty of label space) */}
      <path d="M 475 150 L 650 150" fill="none" stroke={col(2)} strokeWidth={w(2)} className={cls(2)} />
      <Packet step={2} path="M 475 150 L 650 150" dur="0.7s" />
      <text x="562" y="138" fill="#059669" fontSize="10.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
        D = {ev.muxOut} ({ev.sourceName})
      </text>

      {/* Stage 3 CLK & CLR -> DFF */}
      <path d="M 157 335 L 615 335 L 615 205 L 650 205" fill="none" stroke={col(3)} strokeWidth={w(3)} className={cls(3)} />
      <Packet step={3} path="M 157 335 L 615 335 L 615 205 L 650 205" dur="0.75s" />
      <path d="M 157 385 L 715 385 L 715 245" fill="none" stroke={clr ? '#dc2626' : '#94a3b8'} strokeWidth={clr ? 3 : 1.5} className={clr ? 'wire-flow' : ''} />

      {/* D Flip-Flop Block */}
      <rect
        x="650"
        y="120"
        width="130"
        height="125"
        rx="10"
        fill={microStep === 3 ? '#ecfdf5' : '#ffffff'}
        stroke={microStep === 3 ? '#059669' : '#0f172a'}
        strokeWidth={microStep === 3 ? 3 : 2}
      />
      <text x="715" y="144" fill="#065f46" fontSize="11.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">D Flip-Flop</text>
      <rect x="685" y="156" width="60" height="52" rx="8" fill={qBit ? '#059669' : '#f1f5f9'} stroke="#10b981" strokeWidth="1.5" />
      <text x="715" y="191" fill={qBit ? '#ffffff' : '#0f172a'} fontSize="26" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
        {qBit}
      </text>
      <text x="659" y="154" fill="#475569" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">D</text>
      <text x="659" y="209" fill="#475569" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">&gt;CLK</text>
      <text x="715" y="236" fill="#64748b" fontSize="9" textAnchor="middle" fontFamily="JetBrains Mono">CLR={clr}</text>
      <text x="771" y="150" fill="#059669" fontSize="10" fontWeight="800" textAnchor="end" fontFamily="JetBrains Mono">Q</text>

      {/* Stage 4 Wire DFF -> Output Q */}
      <path d="M 780 145 L 920 145" fill="none" stroke={col(4)} strokeWidth={w(4)} className={cls(4)} />
      <Packet step={4} path="M 780 145 L 920 145" dur="0.7s" />
      <CvPinOut x={920} y={145} label="Q (Stored Bit)" val={qBit} />
    </CanvasShell>
  );
}

/* ==================== 2. Usr4BitSlice (ALL wires connected!) ==================== */
export function Usr4BitSliceCanvas({ state, setState, microStep, onPulse }) {
  const { q4, beforeQ4, d4, srIn, slIn, s, clr } = state;
  const baseQ4 = microStep >= 3 ? beforeQ4 : q4;
  const ev = evalUsr4BitSlice({ q4: baseQ4, d4, srIn, slIn, s, clr });
  const qBits = [3, 2, 1, 0].map((b) => (q4 >> b) & 1);
  const dBits = [3, 2, 1, 0].map((b) => (d4 >> b) & 1);
  const sBits = [(s >> 1) & 1, s & 1];
  const { col, w, cls, Packet } = useStepWire(microStep);
  const cellXs = [295, 435, 575, 715];

  return (
    <CanvasShell title="Subcircuit 2: Usr4BitSlice (4-Bit IC 74LS194 Cascade)" microStep={microStep} height={445}>
      <text x="560" y="24" fill="#334155" fontSize="13" fontWeight="700" textAnchor="middle">
        Usr4BitSlice: 4 Interconnected UsrBitCells (Bit 3 ↔ Bit 2 ↔ Bit 1 ↔ Bit 0)
      </text>

      {/* Left Inputs */}
      <text x="108" y="84" fill="#0f172a" fontSize="11.5" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">D[3:0]</text>
      <rect x="118" y="68" width="82" height="24" rx="4" fill="#ffffff" stroke="#059669" strokeWidth="2" />
      {dBits.map((b, i) => (
        <g key={i} onClick={() => setState((st) => ({ ...st, d4: st.d4 ^ (1 << (3 - i)) }))} style={{ cursor: 'pointer' }}>
          <rect x={119 + i * 20} y="69" width="19" height="22" rx="2" fill={b ? '#d1fae5' : '#ffffff'} />
          <text x={128 + i * 20} y="84" fill={b ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{b}</text>
        </g>
      ))}

      <CvPinIn x={118} y={190} label="SR_In" val={srIn} onClick={() => setState((st) => ({ ...st, srIn: st.srIn ^ 1 }))} />
      <CvPinIn x={118} y={260} label="SL_In" val={slIn} onClick={() => setState((st) => ({ ...st, slIn: st.slIn ^ 1 }))} />

      <text x="108" y="314" fill="#0f172a" fontSize="11.5" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">S[1:0]</text>
      <rect x="118" y="298" width="42" height="24" rx="4" fill="#ffffff" stroke="#059669" strokeWidth="2" />
      {sBits.map((b, i) => (
        <g key={i} onClick={() => setState((st) => ({ ...st, s: st.s ^ (1 << (1 - i)) }))} style={{ cursor: 'pointer' }}>
          <rect x={119 + i * 20} y="299" width="19" height="22" rx="2" fill={b ? '#d1fae5' : '#ffffff'} />
          <text x={128 + i * 20} y="314" fill={b ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{b}</text>
        </g>
      ))}

      <CvPinIn x={118} y={360} label="CLK" val={microStep === 3 ? 1 : 0} onClick={onPulse} />
      <CvPinIn x={118} y={405} label="CLR" val={clr} danger onClick={() => setState((st) => ({ ...st, clr: st.clr ^ 1 }))} />

      {/* 1. D[3:0] top bus -> 4 cells (cx+30) */}
      <path d="M 200 80 L 745 80" fill="none" stroke={col(1, s === 3)} strokeWidth={w(1, s === 3)} className={cls(1, s === 3)} />
      {cellXs.map((cx, i) => (
        <g key={`din_${i}`}>
          <path d={`M ${cx + 30} 80 L ${cx + 30} 145`} fill="none" stroke={col(2, s === 3)} strokeWidth={w(2, s === 3)} className={cls(2, s === 3)} />
          <Packet step={2} path={`M ${cx + 30} 80 L ${cx + 30} 145`} cond={s === 3} dur="0.6s" />
        </g>
      ))}

      {/* 2. SR_In & SL_In wires */}
      <path d="M 140 190 L 295 190" fill="none" stroke={col(2, s === 1)} strokeWidth={w(2, s === 1)} className={cls(2, s === 1)} />
      <Packet step={2} path="M 140 190 L 295 190" cond={s === 1} />
      <path d="M 140 260 L 845 260 L 845 205 L 815 205" fill="none" stroke={col(2, s === 2)} strokeWidth={w(2, s === 2)} className={cls(2, s === 2)} />
      <Packet step={2} path="M 140 260 L 845 260 L 845 205 L 815 205" cond={s === 2} dur="1.1s" />

      {/* 3. S[1:0], CLK, and CLR buses WITH vertical taps into EVERY cell! */}
      <path d="M 160 310 L 745 310" fill="none" stroke={col(1)} strokeWidth={w(1)} className={cls(1)} />
      <path d="M 140 360 L 765 360" fill="none" stroke={col(3)} strokeWidth={w(3)} className={cls(3)} />
      <path d="M 140 405 L 785 405" fill="none" stroke={clr ? '#dc2626' : '#94a3b8'} strokeWidth={clr ? 3 : 1.6} className={clr ? 'wire-flow' : ''} />
      {cellXs.map((cx, i) => (
        <g key={`ctrl_${i}`}>
          {/* S[1:0] tap */}
          <path d={`M ${cx + 30} 310 L ${cx + 30} 235`} fill="none" stroke={col(1)} strokeWidth={w(1)} className={cls(1)} />
          {/* CLK tap */}
          <path d={`M ${cx + 50} 360 L ${cx + 50} 235`} fill="none" stroke={col(3)} strokeWidth={w(3)} className={cls(3)} />
          <Packet step={3} path={`M 140 360 L ${cx + 50} 360 L ${cx + 50} 235`} dur="0.75s" />
          {/* CLR tap */}
          <path d={`M ${cx + 70} 405 L ${cx + 70} 235`} fill="none" stroke={clr ? '#dc2626' : '#94a3b8'} strokeWidth={clr ? 2.5 : 1.4} className={clr ? 'wire-flow' : ''} />
        </g>
      ))}

      {/* 4. Neighbor inter-bit shift wires */}
      {[0, 1, 2].map((i) => {
        const x1 = cellXs[i] + 100;
        const x2 = cellXs[i + 1];
        const path = s === 2 ? `M ${x2} 190 L ${x1} 190` : `M ${x1} 190 L ${x2} 190`;
        const act = s === 1 || s === 2;
        return (
          <g key={`nw_${i}`}>
            <path d={path} fill="none" stroke={col(2, act)} strokeWidth={w(2, act)} className={cls(2, act)} />
            <Packet step={2} path={path} cond={act} dur="0.65s" />
          </g>
        );
      })}

      {/* 5. 4x UsrBitCell Blocks */}
      {cellXs.map((cx, i) => (
        <g key={`bc_${i}`}>
          <rect
            x={cx}
            y="145"
            width="100"
            height="90"
            rx="10"
            fill={microStep === 3 ? '#ecfdf5' : '#ffffff'}
            stroke={microStep >= 2 ? '#059669' : '#0f172a'}
            strokeWidth={microStep === 3 ? 2.8 : 2}
          />
          <text x={cx + 50} y="164" fill="#065f46" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
            Bit {3 - i}
          </text>
          <rect x={cx + 28} y="172" width="44" height="36" rx="6" fill={qBits[i] ? '#059669' : '#f1f5f9'} />
          <text x={cx + 50} y="198" fill={qBits[i] ? '#ffffff' : '#0f172a'} fontSize="20" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
            {qBits[i]}
          </text>
          <text x={cx + 50} y="224" fill="#059669" fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
            {microStep === 2 ? `Wait:${ev.targets[i]}` : `Q${3 - i}=${qBits[i]}`}
          </text>
        </g>
      ))}

      {/* 6. Output Collector Bus Q[3:0] + SO_Left (from Bit 3) + SO_Right (from Bit 0) */}
      {/* SO_Left (Q3) directly from Bit 3 (x=365) */}
      <path d="M 365 145 L 365 52 L 920 52" fill="none" stroke={col(4)} strokeWidth={w(4)} className={cls(4)} />
      <Packet step={4} path="M 365 145 L 365 52 L 920 52" />
      <CvPinOut x={920} y={52} label="SO_Left (Q3)" val={qBits[0]} />

      {/* Combiner Q[3:0] collecting Bit 3..0 at y=112 -> x=920 */}
      {cellXs.map((cx, i) => (
        <path key={`qo_${i}`} d={`M ${cx + 72} 145 L ${cx + 72} 112`} fill="none" stroke={col(4)} strokeWidth={w(4)} className={cls(4)} />
      ))}
      <path d="M 367 112 L 920 112" fill="none" stroke={col(4)} strokeWidth={w(4)} className={cls(4)} />
      <Packet step={4} path="M 367 112 L 920 112" />

      <rect x="920" y="100" width="82" height="24" rx="4" fill="#ffffff" stroke="#059669" strokeWidth="2" />
      {qBits.map((b, i) => (
        <g key={i}>
          <rect x={921 + i * 20} y="101" width="19" height="22" rx="2" fill={b ? '#d1fae5' : '#ffffff'} />
          <text x={930 + i * 20} y="116" fill={b ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{b}</text>
        </g>
      ))}
      <text x="1010" y="116" fill="#0f172a" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono">Q[3:0]</text>

      {/* SO_Right (Q0) directly from Bit 0 right pin (x=815, y=180) */}
      <path d="M 815 180 L 920 180" fill="none" stroke={col(4)} strokeWidth={w(4)} className={cls(4)} />
      <Packet step={4} path="M 815 180 L 920 180" />
      <CvPinOut x={920} y={180} label="SO_Right (Q0)" val={qBits[3]} />
    </CanvasShell>
  );
}

/* ==================== 3. ShiftFeedbackUnit (ALL MUX inputs wired cleanly!) ==================== */
export function ShiftFeedbackCanvas({ state, setState, microStep }) {
  const { extSR, extSL, q7, q0, f } = state;
  const res = resolveFeedbackInputs({ q: ((q7 & 1) << 7) | (q0 & 1), f, extSR, extSL });
  const fBits = [(f >> 1) & 1, f & 1];
  const { col, w, cls, Packet } = useStepWire(microStep);

  return (
    <CanvasShell title="Subcircuit 3: ShiftFeedbackUnit (Dual 4:1 MUX Serial Selector)" microStep={microStep} height={445}>
      <text x="560" y="24" fill="#334155" fontSize="13" fontWeight="700" textAnchor="middle">
        ShiftFeedbackUnit: Routes Ext_SR, Ext_SL, Q7, Q0, ~Q7, or ~Q0 Using Feedback Type F[1:0]
      </text>

      <CvPinIn x={140} y={84} label="Ext_SR" val={extSR} onClick={() => setState((st) => ({ ...st, extSR: st.extSR ^ 1 }))} />
      <CvPinIn x={140} y={248} label="Ext_SL" val={extSL} onClick={() => setState((st) => ({ ...st, extSL: st.extSL ^ 1 }))} />
      <CvPinIn x={140} y={154} label="Q7_MSB" val={q7} onClick={() => setState((st) => ({ ...st, q7: st.q7 ^ 1 }))} />
      <CvPinIn x={140} y={322} label="Q0_LSB" val={q0} onClick={() => setState((st) => ({ ...st, q0: st.q0 ^ 1 }))} />

      <text x="130" y="402" fill="#0f172a" fontSize="11.5" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">F[1:0]</text>
      <rect x="140" y="386" width="42" height="24" rx="4" fill="#ffffff" stroke="#059669" strokeWidth="2" />
      {fBits.map((b, i) => (
        <g key={i} onClick={() => setState((st) => ({ ...st, f: st.f ^ (1 << (1 - i)) }))} style={{ cursor: 'pointer' }}>
          <rect x={141 + i * 20} y="387" width="19" height="22" rx="2" fill={b ? '#d1fae5' : '#ffffff'} />
          <text x={150 + i * 20} y="402" fill={b ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{b}</text>
        </g>
      ))}

      {/* ---- STAGE 1: Input Wires -> MUXes & NOT Gates ---- */}
      {/* Ext_SR -> SR_MUX I0 (y=84) */}
      <path d="M 162 84 L 560 84" fill="none" stroke={col(1, f === 0)} strokeWidth={w(1, f === 0)} className={cls(1, f === 0)} />
      <Packet step={1} path="M 162 84 L 560 84" cond={f === 0} />

      {/* Ext_SL -> SL_MUX I0 (y=248) */}
      <path d="M 162 248 L 560 248" fill="none" stroke={col(1, f === 0)} strokeWidth={w(1, f === 0)} className={cls(1, f === 0)} />
      <Packet step={1} path="M 162 248 L 560 248" cond={f === 0} />

      {/* Q7_MSB -> NOT (~Q7) + branch to SR_MUX I2 (y=154) & SL_MUX I1 (y=282) */}
      <path d="M 162 154 L 315 154" fill="none" stroke={col(1)} strokeWidth={w(1)} className={cls(1)} />
      <path d="M 270 154 L 270 120 L 560 120" fill="none" stroke={col(2, f === 2)} strokeWidth={w(2, f === 2)} className={cls(2, f === 2)} />
      <path d="M 270 154 L 270 282 L 560 282" fill="none" stroke={col(2, f === 1)} strokeWidth={w(2, f === 1)} className={cls(2, f === 1)} />
      <Packet step={2} path="M 270 154 L 270 120 L 560 120" cond={f === 2} />
      <Packet step={2} path="M 270 154 L 270 282 L 560 282" cond={f === 1} />

      {/* Q0_LSB -> NOT (~Q0) + branch to SR_MUX I1 (y=102) */}
      <path d="M 162 322 L 315 322" fill="none" stroke={col(1)} strokeWidth={w(1)} className={cls(1)} />
      <path d="M 250 322 L 250 102 L 560 102" fill="none" stroke={col(2, f === 1)} strokeWidth={w(2, f === 1)} className={cls(2, f === 1)} />
      <Packet step={2} path="M 250 322 L 250 102 L 560 102" cond={f === 1} />

      {/* Const 0 -> SL_MUX I2 (y=316) */}
      <rect x="470" y="306" width="20" height="20" rx="3" fill="#f1f5f9" stroke="#64748b" strokeWidth="1.5" />
      <text x="480" y="320" fill="#0f172a" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">0</text>
      <path d="M 490 316 L 560 316" fill="none" stroke={col(2, f === 2)} strokeWidth={w(2, f === 2)} className={cls(2, f === 2)} />

      {/* ---- STAGE 2: NOT Inverters -> I3 Ports ---- */}
      <polygon points="315,140 357,154 315,168" fill={microStep === 2 ? '#ecfdf5' : '#ffffff'} stroke="#0f172a" strokeWidth="2" />
      <circle cx="363" cy="154" r="5" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
      <text x="380" y="147" fill="#059669" fontSize="10" fontWeight="800" fontFamily="JetBrains Mono">~Q7={q7 ^ 1}</text>
      <path d="M 368 154 L 445 154 L 445 186 L 560 186" fill="none" stroke={col(2, f === 3)} strokeWidth={w(2, f === 3)} className={cls(2, f === 3)} />
      <Packet step={2} path="M 368 154 L 445 154 L 445 186 L 560 186" cond={f === 3} />

      <polygon points="315,308 357,322 315,336" fill={microStep === 2 ? '#ecfdf5' : '#ffffff'} stroke="#0f172a" strokeWidth="2" />
      <circle cx="363" cy="322" r="5" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
      <text x="380" y="315" fill="#059669" fontSize="10" fontWeight="800" fontFamily="JetBrains Mono">~Q0={q0 ^ 1}</text>
      <path d="M 368 322 L 445 322 L 445 348 L 560 348" fill="none" stroke={col(2, f === 3)} strokeWidth={w(2, f === 3)} className={cls(2, f === 3)} />
      <Packet step={2} path="M 368 322 L 445 322 L 445 348 L 560 348" cond={f === 3} />

      {/* ---- STAGE 3: F[1:0] Selector Bus cleanly into Bottoms of SR_MUX & SL_MUX ---- */}
      <path d="M 182 398 L 690 398 L 690 218 L 610 218 L 610 198" fill="none" stroke={col(3)} strokeWidth={w(3)} className={cls(3)} />
      <path d="M 610 398 L 610 356" fill="none" stroke={col(3)} strokeWidth={w(3)} className={cls(3)} />
      <Packet step={3} path="M 182 398 L 690 398 L 690 218 L 610 218 L 610 198" />

      {/* Upper SR_MUX (labels cleanly INSIDE polygon!) */}
      <polygon points="560,64 660,96 660,180 560,212" fill={microStep === 3 ? '#ecfdf5' : '#ffffff'} stroke={microStep === 3 ? '#059669' : '#0f172a'} strokeWidth={microStep === 3 ? 3 : 2} />
      <text x="635" y="132" fill="#065f46" fontSize="10.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">SR</text>
      <text x="635" y="147" fill="#059669" fontSize="10" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">={res.srIn}</text>
      {[`00 Ext`, `01 Q0`, `10 Q7`, `11 ~Q7`].map((lbl, i) => {
        const ys = [87, 107, 130, 189];
        return <text key={lbl} x="568" y={ys[i]} fill={f === i ? '#059669' : '#64748b'} fontSize="8.5" fontWeight={f === i ? '800' : '600'} fontFamily="JetBrains Mono">{lbl}</text>;
      })}

      {/* Lower SL_MUX */}
      <polygon points="560,232 660,262 660,340 560,370" fill={microStep === 3 ? '#ecfdf5' : '#ffffff'} stroke={microStep === 3 ? '#059669' : '#0f172a'} strokeWidth={microStep === 3 ? 3 : 2} />
      <text x="635" y="296" fill="#065f46" fontSize="10.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">SL</text>
      <text x="635" y="311" fill="#059669" fontSize="10" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">={res.slIn}</text>
      {[`00 Ext`, `01 Q7`, `10 0`, `11 ~Q0`].map((lbl, i) => {
        const ys = [252, 285, 319, 350];
        return <text key={lbl} x="568" y={ys[i]} fill={f === i ? '#059669' : '#64748b'} fontSize="8.5" fontWeight={f === i ? '800' : '600'} fontFamily="JetBrains Mono">{lbl}</text>;
      })}

      {/* ---- STAGE 4: Outputs ---- */}
      <path d="M 660 138 L 890 138" fill="none" stroke={col(4)} strokeWidth={w(4)} className={cls(4)} />
      <path d="M 660 301 L 890 301" fill="none" stroke={col(4)} strokeWidth={w(4)} className={cls(4)} />
      <Packet step={4} path="M 660 138 L 890 138" />
      <Packet step={4} path="M 660 301 L 890 301" />
      <CvPinOut x={890} y={138} label={`SR_Out (${res.srSource})`} val={res.srIn} />
      <CvPinOut x={890} y={301} label={`SL_Out (${res.slSource})`} val={res.slIn} />
    </CanvasShell>
  );
}

/* ==================== 4. StatusFlagUnit ==================== */
export function StatusFlagCanvas({ state, setState, microStep }) {
  const { q } = state;
  const bits = getBits(q);
  const fl = getFlags(q);
  const { col, w, cls, Packet } = useStepWire(microStep);

  return (
    <CanvasShell title="Subcircuit 4: StatusFlagUnit (Nibbles + NOR8 Zero + XOR8 Parity + Sign)" microStep={microStep}>
      <text x="560" y="26" fill="#334155" fontSize="13" fontWeight="700" textAnchor="middle">
        StatusFlagUnit: Splits Q[7:0] into Hex Nibbles and Evaluates Zero (Z), Parity (P), and Sign (N)
      </text>

      <text x="50" y="184" fill="#0f172a" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono">Q[7:0]</text>
      <rect x="102" y="168" width="160" height="24" rx="4" fill="#ffffff" stroke="#059669" strokeWidth="2" />
      {bits.map((b, i) => (
        <g key={i} onClick={() => setState((st) => ({ ...st, q: st.q ^ (1 << (7 - i)) }))} style={{ cursor: 'pointer' }}>
          <rect x={103 + i * 20} y="169" width="18" height="22" rx="2" fill={b ? '#d1fae5' : '#ffffff'} />
          <text x={112 + i * 20} y="184" fill={b ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{b}</text>
        </g>
      ))}

      <path d="M 262 180 L 340 180" fill="none" stroke={col(1)} strokeWidth={w(1)} className={cls(1)} />
      <Packet step={1} path="M 262 180 L 340 180" />
      <polygon points="340,152 365,142 365,218 340,208" fill={microStep === 2 ? '#ecfdf5' : '#ffffff'} stroke="#0f172a" strokeWidth="2" />
      <text x="352" y="184" fill="#0f172a" fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">4:7</text>

      <path d="M 365 155 L 740 155 L 740 85 L 860 85" fill="none" stroke={col(2)} strokeWidth={w(2)} className={cls(2)} />
      <path d="M 365 205 L 740 205 L 740 140 L 860 140" fill="none" stroke={col(2)} strokeWidth={w(2)} className={cls(2)} />
      <Packet step={2} path="M 365 155 L 740 155 L 740 85 L 860 85" />
      <Packet step={2} path="M 365 205 L 740 205 L 740 140 L 860 140" />

      <path d="M 300 180 L 300 265 L 540 265" fill="none" stroke={col(3)} strokeWidth={w(3)} className={cls(3)} />
      <path d="M 300 265 L 300 325 L 540 325" fill="none" stroke={col(3)} strokeWidth={w(3)} className={cls(3)} />
      <path d="M 300 325 L 300 380 L 860 380" fill="none" stroke={col(3)} strokeWidth={w(3)} className={cls(3)} />
      <Packet step={3} path="M 300 180 L 300 265 L 540 265" />

      <rect x="540" y="242" width="140" height="44" rx="12" fill={microStep === 3 ? '#ecfdf5' : '#ffffff'} stroke={fl.z ? '#059669' : '#0f172a'} strokeWidth="2" />
      <text x="610" y="263" fill="#065f46" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">8-Input NOR</text>
      <text x="610" y="278" fill="#64748b" fontSize="9" textAnchor="middle" fontFamily="JetBrains Mono">All zeros? Z={fl.z}</text>

      <rect x="540" y="302" width="140" height="44" rx="12" fill={microStep === 3 ? '#ecfdf5' : '#ffffff'} stroke={fl.p ? '#059669' : '#0f172a'} strokeWidth="2" />
      <text x="610" y="323" fill="#065f46" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">8-Input XOR</text>
      <text x="610" y="338" fill="#64748b" fontSize="9" textAnchor="middle" fontFamily="JetBrains Mono">{fl.onesCount} ones (P={fl.p})</text>

      <path d="M 680 265 L 860 265" fill="none" stroke={col(4)} strokeWidth={w(4)} className={cls(4)} />
      <path d="M 680 325 L 860 325" fill="none" stroke={col(4)} strokeWidth={w(4)} className={cls(4)} />
      <Packet step={4} path="M 680 265 L 860 265" />
      <Packet step={4} path="M 680 325 L 860 325" />

      <rect x="860" y="73" width="82" height="24" rx="4" fill="#d1fae5" stroke="#059669" strokeWidth="2" />
      <text x="901" y="89" fill="#065f46" fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{bits.slice(0, 4).join('')}</text>
      <text x="952" y="89" fill="#0f172a" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono">Hi_Nib ({fl.hexMsb})</text>

      <rect x="860" y="128" width="82" height="24" rx="4" fill="#d1fae5" stroke="#059669" strokeWidth="2" />
      <text x="901" y="144" fill="#065f46" fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{bits.slice(4, 8).join('')}</text>
      <text x="952" y="144" fill="#0f172a" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono">Lo_Nib ({fl.hexLsb})</text>

      <CvLed x={820} y={265} on={fl.z === 1} />
      <CvPinOut x={860} y={265} label="Zero_Z" val={fl.z} />

      <CvLed x={820} y={325} on={fl.p === 1} />
      <CvPinOut x={860} y={325} label="Parity_P" val={fl.p} />

      <CvLed x={820} y={380} on={fl.n === 1} />
      <CvPinOut x={860} y={380} label="Sign_N (Q7)" val={fl.n} />
    </CanvasShell>
  );
}

/* ==================== 5. ClockAndModeUnit ==================== */
export function ClockAndModeCanvas({ state, setState, microStep }) {
  const { clkStep, autoEn, autoClk, s } = state;
  const gatedAuto = autoEn & autoClk;
  const clkOut = gatedAuto || clkStep ? 1 : 0;
  const sBits = [(s >> 1) & 1, s & 1];
  const { col, w, cls, Packet } = useStepWire(microStep);
  const modeLabels = ['M_Hold (00)', 'M_ShR (01)', 'M_ShL (10)', 'M_Load (11)'];

  return (
    <CanvasShell title="Subcircuit 5: ClockAndModeUnit (Gated Clock + 2-to-4 Mode Decoder)" microStep={microStep}>
      <text x="560" y="26" fill="#334155" fontSize="13" fontWeight="700" textAnchor="middle">
        ClockAndModeUnit: Safely Combines Manual CLK_Step &amp; Auto_CLK, and Decodes Mode S[1:0]
      </text>

      <CvPinIn x={140} y={85} label="CLK_Step" val={clkStep} onClick={() => setState((st) => ({ ...st, clkStep: st.clkStep ^ 1 }))} />
      <CvPinIn x={140} y={135} label="Auto_EN" val={autoEn} onClick={() => setState((st) => ({ ...st, autoEn: st.autoEn ^ 1 }))} />
      <CvPinIn x={140} y={175} label="Auto_CLK" val={autoClk} onClick={() => setState((st) => ({ ...st, autoClk: st.autoClk ^ 1 }))} />

      <text x="130" y="294" fill="#0f172a" fontSize="11.5" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">S[1:0]</text>
      <rect x="140" y="278" width="42" height="24" rx="4" fill="#ffffff" stroke="#059669" strokeWidth="2" />
      {sBits.map((b, i) => (
        <g key={i} onClick={() => setState((st) => ({ ...st, s: st.s ^ (1 << (1 - i)) }))} style={{ cursor: 'pointer' }}>
          <rect x={141 + i * 20} y="279" width="19" height="22" rx="2" fill={b ? '#d1fae5' : '#ffffff'} />
          <text x={150 + i * 20} y="294" fill={b ? '#065f46' : '#0f172a'} fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">{b}</text>
        </g>
      ))}

      <path d="M 162 135 L 350 135" fill="none" stroke={col(1)} strokeWidth={w(1)} className={cls(1)} />
      <path d="M 162 175 L 350 175" fill="none" stroke={col(1)} strokeWidth={w(1)} className={cls(1)} />
      <Packet step={1} path="M 162 135 L 350 135" />
      <Packet step={1} path="M 162 175 L 350 175" />

      <rect x="350" y="122" width="90" height="66" rx="10" fill={microStep === 2 ? '#ecfdf5' : '#ffffff'} stroke={gatedAuto ? '#059669' : '#0f172a'} strokeWidth="2" />
      <text x="395" y="152" fill="#065f46" fontSize="11.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">AND</text>
      <text x="395" y="168" fill="#64748b" fontSize="9.5" textAnchor="middle" fontFamily="JetBrains Mono">Out={gatedAuto}</text>

      <path d="M 162 85 L 540 85 L 540 120 L 570 120" fill="none" stroke={col(2)} strokeWidth={w(2)} className={cls(2)} />
      <path d="M 440 155 L 570 155" fill="none" stroke={col(2)} strokeWidth={w(2)} className={cls(2)} />
      <Packet step={2} path="M 162 85 L 540 85 L 540 120 L 570 120" />
      <Packet step={2} path="M 440 155 L 570 155" />

      <rect x="570" y="105" width="95" height="66" rx="10" fill={microStep === 2 ? '#ecfdf5' : '#ffffff'} stroke={clkOut ? '#059669' : '#0f172a'} strokeWidth="2" />
      <text x="617" y="136" fill="#065f46" fontSize="11.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">OR Gate</text>
      <text x="617" y="152" fill="#059669" fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">CLK_Out={clkOut}</text>

      <path d="M 665 138 L 870 138" fill="none" stroke={col(4)} strokeWidth={w(4)} className={cls(4)} />
      <Packet step={4} path="M 665 138 L 870 138" />
      <CvPinOut x={870} y={138} label="CLK_Out" val={clkOut} />

      <path d="M 182 290 L 380 290" fill="none" stroke={col(3)} strokeWidth={w(3)} className={cls(3)} />
      <Packet step={3} path="M 182 290 L 380 290" />
      <rect x="380" y="230" width="230" height="150" rx="12" fill={microStep === 3 ? '#ecfdf5' : '#ffffff'} stroke={microStep === 3 ? '#059669' : '#0f172a'} strokeWidth="2" />
      <text x="495" y="256" fill="#065f46" fontSize="11.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">2-to-4 Mode Decoder</text>
      <text x="495" y="274" fill="#64748b" fontSize="9.5" textAnchor="middle" fontFamily="JetBrains Mono">(2 NOTs + 4 AND Gates)</text>
      <text x="495" y="315" fill="#059669" fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
        Active: {modeLabels[s]}
      </text>

      {modeLabels.map((lbl, idx) => {
        const y = 235 + idx * 44;
        const on = s === idx;
        return (
          <g key={lbl}>
            <path d={`M 610 ${y} L 870 ${y}`} fill="none" stroke={col(4, on)} strokeWidth={w(4, on)} className={cls(4, on)} />
            <Packet step={4} path={`M 610 ${y} L 870 ${y}`} cond={on} />
            <CvLed x={832} y={y} on={on} />
            <CvPinOut x={870} y={y} label={lbl} val={on ? 1 : 0} />
          </g>
        );
      })}
    </CanvasShell>
  );
}
