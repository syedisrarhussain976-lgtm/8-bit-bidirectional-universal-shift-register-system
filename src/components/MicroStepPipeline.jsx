import React from 'react';
import { getBits, getFlags, computeNextRegisterState } from '../data/usrLogic';
import { MODES, FEEDBACK_TYPES } from '../data/projectData';

const STEPS = [
  { id: 1, title: '1. Pick Rule & Extra Piece', sub: 'Choose trick & who enters end box' },
  { id: 2, title: '2. Boxes Peek at New Value', sub: 'Each box looks at neighbor or button' },
  { id: 3, title: '3. DING! Bell Swaps All 8', sub: 'Rising clock locks new numbers in' },
  { id: 4, title: '4. Add Weights & Check Lamps', sub: '8,4,2,1 turns boxes into Hex & Z/P/N' },
];

export default function MicroStepPipeline({ q, beforeQ = q, d, s, f, extSR, extSL, clr, microStep, onSelectStep }) {
  const curBits = getBits(q);
  const sim = computeNextRegisterState({ q: microStep >= 3 ? beforeQ : q, d, s, f, extSR, extSL, clr });
  const displayQ = q;
  const flags = getFlags(displayQ);
  const activeMode = MODES[s];
  const activeFb = FEEDBACK_TYPES[f];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {STEPS.map((st) => {
          const isActive = microStep === st.id;
          const isDone = microStep > st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onSelectStep?.(st.id)}
              style={
                isActive
                  ? { backgroundColor: '#059669', color: '#ffffff', borderColor: '#047857' }
                  : undefined
              }
              className={`text-left rounded-xl p-3 border transition-transform duration-150 cursor-pointer ${
                isActive
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-lg pulse-step scale-[1.02]'
                  : isDone
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-400 hover:bg-emerald-100'
                  : 'bg-white text-slate-700 border-emerald-100 hover:border-emerald-300'
              }`}
            >
              <div className="text-xs font-extrabold tracking-wide uppercase">{st.title}</div>
              <div className={`text-[11px] mt-0.5 ${isActive ? 'text-white/90' : 'text-slate-500'}`}>{st.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Live 8 Toy-Box Strip */}
      <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="text-xs font-bold text-emerald-900 mono uppercase">
            {clr === 1
              ? 'BROOM ACTIVE (CLR = 1) -> All 8 boxes wiped to 0!'
              : `${activeMode.code} ${activeMode.name}  |  Helper=${activeFb.code} (${activeFb.name})`}
          </div>
          <div className="text-xs font-semibold text-emerald-700 mono">
            {flags.onesCount} box(es) ON &nbsp;•&nbsp; Signed value = {flags.signedVal}
          </div>
        </div>

        <div className="bit-stage-3d grid grid-cols-4 sm:grid-cols-8 gap-2">
          {curBits.map((bit, idx) => {
            const bitIndex = 7 - idx;
            const nextBit = sim.muxTargets[idx];
            const shownBit = microStep >= 3 ? nextBit : bit;
            const willChange = bit !== nextBit;
            return (
              <div key={bitIndex} className="flex flex-col items-center gap-1.5">
                <div className="text-[10px] font-bold mono text-emerald-800">Box {bitIndex}</div>
                <div
                  className={`bit-cube-css w-full py-2 rounded-xl border-2 text-center select-none ${
                    shownBit === 1 ? 'is-one' : 'is-zero'
                  } ${microStep === 2 && willChange ? 'ring-2 ring-emerald-400' : ''}`}
                >
                  <div className="text-lg font-extrabold mono leading-none">{shownBit}</div>
                  <div className={`text-[9px] mt-1 font-semibold mono ${shownBit === 1 ? 'text-emerald-100' : 'text-slate-500'}`}>
                    {microStep === 2 ? `Next→${nextBit}` : microStep >= 3 ? 'LOCKED' : 'NOW'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
