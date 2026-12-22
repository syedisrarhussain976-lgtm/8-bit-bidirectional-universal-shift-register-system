import React from 'react';
import { getBits, getFlags, computeNextRegisterState } from '../data/usrLogic';
import { MODES, FEEDBACK_TYPES } from '../data/projectData';

const STEPS = [
  { id: 1, title: '1. Mode & Feedback Unit', sub: 'Decode S[1:0] + select F[1:0] loop' },
  { id: 2, title: '2. 4:1 MUX Data Path', sub: 'Steer I0..I3 & cross Q4↔Q3 bridge' },
  { id: 3, title: '3. CLK_Out ↑ Latch', sub: 'Rising edge captures 8 D-Flip-Flops' },
  { id: 4, title: '4. Flags & HexDisplay', sub: 'Zero (Z), Parity (P), Sign (N) update' },
];

export default function MicroStepPipeline({ q, d, s, f, extSR, extSL, clr, microStep }) {
  const curBits = getBits(q);
  const sim = computeNextRegisterState({ q, d, s, f, extSR, extSL, clr });
  const displayQ = microStep >= 3 ? sim.nextQ : q;
  const flags = getFlags(displayQ);
  const activeMode = MODES[s];
  const activeFb = FEEDBACK_TYPES[f];

  return (
    <div className="space-y-4">
      {/* 4-Stage Step Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {STEPS.map((st) => {
          const isActive = microStep === st.id;
          const isDone = microStep > st.id;
          return (
            <div
              key={st.id}
              style={
                isActive
                  ? { backgroundColor: '#059669', color: '#ffffff', borderColor: '#047857' }
                  : undefined
              }
              className={`rounded-xl p-3 border transition-transform duration-150 ${
                isActive
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-lg pulse-step scale-[1.02]'
                  : isDone
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-400'
                  : 'bg-white text-slate-700 border-emerald-100'
              }`}
            >
              <div className="text-xs font-extrabold tracking-wide uppercase">{st.title}</div>
              <div className={`text-[11px] mt-0.5 ${isActive ? 'text-white/90' : 'text-slate-500'}`}>{st.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Animated SVG Signal Flow + Live 8-Bit Stage */}
      <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="text-xs font-bold text-emerald-900 mono uppercase">
            {clr === 1
              ? 'ALERT: Async CLR = 1 Active (Bypasses Clock Edge)'
              : `${activeMode.code} ${activeMode.name}  |  F=${activeFb.code} (${activeFb.name})`}
          </div>
          <div className="text-xs font-semibold text-emerald-700 mono">
            SR_In = {sim.srIn} ({sim.srSource}) &nbsp;•&nbsp; SL_In = {sim.slIn} ({sim.slSource})
          </div>
        </div>

        {/* Interactive Animated 2D Bit-Cell Cards + MUX Preview */}
        <div className="bit-stage-3d grid grid-cols-4 sm:grid-cols-8 gap-2">
          {curBits.map((bit, idx) => {
            const bitIndex = 7 - idx;
            const nextBit = sim.muxTargets[idx];
            const shownBit = microStep >= 3 ? nextBit : bit;
            const willChange = bit !== nextBit;
            return (
              <div key={bitIndex} className="flex flex-col items-center gap-1.5">
                <div className="text-[10px] font-bold mono text-emerald-800">
                  {bitIndex >= 4 ? `S1:Q${bitIndex}` : `S2:Q${bitIndex}`}
                </div>
                <div
                  className={`bit-cube-css w-full py-2.5 rounded-xl border-2 text-center select-none ${
                    shownBit === 1 ? 'is-one' : 'is-zero'
                  } ${microStep === 2 && willChange ? 'ring-2 ring-emerald-400' : ''}`}
                >
                  <div className="text-xl font-extrabold mono leading-none">{shownBit}</div>
                  <div className={`text-[9px] mt-1 font-semibold mono ${shownBit === 1 ? 'text-emerald-100' : 'text-slate-500'}`}>
                    {microStep === 2 ? `MUX→${nextBit}` : microStep >= 3 ? 'LATCHED' : 'STORED'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Animated SVG Cascade & Feedback Wires */}
        <svg viewBox="0 0 880 78" className="w-full h-16 mt-3">
          {/* Upper Slice Box */}
          <rect x="10" y="10" width="380" height="56" rx="10" fill="#ecfdf5" stroke="#10b981" strokeWidth="1.5" />
          <text x="24" y="33" fill="#065f46" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono">
            Usr4BitSlice #1 — MSB [Q7..Q4]
          </text>
          <text x="24" y="51" fill="#047857" fontSize="11" fontFamily="JetBrains Mono">
            SR_In={sim.srIn} ({sim.srSource}) | MSB Hex: 0x{flags.hexMsb}
          </text>

          {/* Cascade Arrow between Q4 & Q3 */}
          <line
            x1="392"
            y1="38"
            x2="488"
            y2="38"
            stroke={s === 1 || s === 2 ? '#059669' : '#94a3b8'}
            strokeWidth={microStep === 2 && (s === 1 || s === 2) ? '4' : '2.5'}
            className={microStep >= 1 && (s === 1 || s === 2) ? 'wire-flow' : ''}
          />
          <rect x="404" y="21" width="72" height="15" rx="6" fill="#059669" />
          <text x="440" y="32" fill="#ffffff" fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
            {s === 2 ? 'SO_L Q3→Q4' : 'SO_R Q4→Q3'}
          </text>

          {/* Lower Slice Box */}
          <rect x="490" y="10" width="380" height="56" rx="10" fill="#ecfdf5" stroke="#10b981" strokeWidth="1.5" />
          <text x="504" y="33" fill="#065f46" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono">
            Usr4BitSlice #2 — LSB [Q3..Q0]
          </text>
          <text x="504" y="51" fill="#047857" fontSize="11" fontFamily="JetBrains Mono">
            SL_In={sim.slIn} ({sim.slSource}) | LSB Hex: 0x{flags.hexLsb}
          </text>
        </svg>

        {/* Live Flags & Narration Strip */}
        <div className="mt-2 pt-3 border-t border-emerald-100 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-medium text-slate-700">{sim.narration}</div>
          <div className="flex items-center gap-2">
            {[
              { label: 'HEX', val: `0x${flags.hexMsb}${flags.hexLsb}`, on: true },
              { label: 'Signed', val: `${flags.signedVal}`, on: true },
              { label: 'Z (Zero)', val: flags.z, on: flags.z === 1 },
              { label: 'P (Parity)', val: flags.p, on: flags.p === 1 },
              { label: 'N (Sign)', val: flags.n, on: flags.n === 1 },
            ].map((item) => (
              <span
                key={item.label}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold mono border ${
                  item.on
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                {item.label}: {item.val}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
