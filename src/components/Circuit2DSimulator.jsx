import React from 'react';
import { computeNextRegisterState, getBits, getFlags } from '../data/usrLogic';
import { FEEDBACK_TYPES, MODES } from '../data/projectData';

/**
 * Interactive 2D Hardware Schematic & Step-by-Step Signal Animation Canvas.
 * Renders all 6 CircuitVerse scopes in Green & White 2D schematic layout with
 * live wire flow, traveling signal packets, 4:1 MUX port selection, D-FF latching,
 * cascade bridge routing, and Z/P/N + HexDisplay updates across Steps 1-4.
 */
export default function Circuit2DSimulator({ q, d, s, f, extSR, extSL, clr, microStep }) {
  const curBits = getBits(q);
  const dBits = getBits(d);
  const sim = computeNextRegisterState({ q, d, s, f, extSR, extSL, clr });
  const shownQ = microStep >= 3 ? sim.nextQ : q;
  const shownBits = getBits(shownQ);
  const flags = getFlags(shownQ);
  const activeMode = MODES[s];
  const activeFb = FEEDBACK_TYPES[f];

  const isShiftR = clr === 0 && s === 1;
  const isShiftL = clr === 0 && s === 2;
  const isLoad = clr === 0 && s === 3;
  const isHold = clr === 0 && s === 0;

  // Cell geometry for Q7..Q4 (Slice 1) and Q3..Q0 (Slice 2)
  const cellXs = [235, 345, 455, 565, 235, 345, 455, 565];
  const cellYs = [132, 132, 132, 132, 340, 340, 340, 340];

  const stepWireHighlight = (stepRequired) => microStep >= stepRequired;

  return (
    <div className="rounded-2xl border-2 border-emerald-200 bg-white overflow-hidden shadow-sm">
      <div className="px-4 py-2.5 bg-emerald-50/90 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 uppercase tracking-wider">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          2D Hardware Schematic Simulation (All 6 Modules &amp; Signal Paths Live)
        </div>
        <div className="text-[11px] font-bold mono text-emerald-700">
          {microStep === 0
            ? 'IDLE — Click "Animate 1 Clock" or any Step 1–4 below'
            : `ACTIVE STAGE: STEP ${microStep} / 4`}
        </div>
      </div>

      <div className="p-2 sm:p-3 bg-[#fafffc] overflow-x-auto">
        <svg viewBox="0 0 980 545" className="w-full min-w-[760px] h-auto select-none">
          <defs>
            <marker id="arrowGreen" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
            </marker>
            <marker id="arrowSlate" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
            </marker>
          </defs>

          {/* Background PCB Sub-grid */}
          <rect x="0" y="0" width="980" height="545" rx="14" fill="#fafffc" />

          {/* ================= 1. CLOCK & MODE UNIT (TOP-LEFT) ================= */}
          <g>
            <rect
              x="16"
              y="18"
              width="178"
              height="215"
              rx="14"
              fill={microStep === 1 || microStep === 3 ? '#ecfdf5' : '#ffffff'}
              stroke={microStep === 1 || microStep === 3 ? '#059669' : '#a7f3d0'}
              strokeWidth={microStep === 1 || microStep === 3 ? '2.5' : '1.5'}
            />
            <rect x="16" y="18" width="178" height="28" rx="12" fill="#059669" />
            <text x="105" y="36" fill="#ffffff" fontSize="11" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              ClockAndModeUnit
            </text>

            {/* S[1:0] Mode Selector LEDs */}
            <text x="28" y="64" fill="#065f46" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">
              S[1:0] = {activeMode.code} ({activeMode.key})
            </text>
            {MODES.map((m, idx) => {
              const ly = 74 + idx * 24;
              const on = clr === 0 && s === m.s;
              return (
                <g key={m.key}>
                  <rect
                    x="28"
                    y={ly}
                    width="154"
                    height="19"
                    rx="6"
                    fill={on ? '#059669' : '#f8fafc'}
                    stroke={on ? '#047857' : '#cbd5e1'}
                  />
                  <circle cx="40" cy={ly + 9.5} r="4" fill={on ? '#a7f3d0' : '#cbd5e1'} />
                  <text x="52" y={ly + 13} fill={on ? '#ffffff' : '#475569'} fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">
                    {m.code} {m.name}
                  </text>
                </g>
              );
            })}

            {/* CLK_Out Pulse Box */}
            <rect
              x="28"
              y="174"
              width="154"
              height="48"
              rx="8"
              fill={microStep === 3 ? '#059669' : clr === 1 ? '#fef2f2' : '#f0fdf4'}
              stroke={microStep === 3 ? '#047857' : clr === 1 ? '#ef4444' : '#86efac'}
              strokeWidth="1.5"
            />
            <text
              x="105"
              y="194"
              fill={microStep === 3 ? '#ffffff' : clr === 1 ? '#b91c1c' : '#065f46'}
              fontSize="10.5"
              fontWeight="700"
              textAnchor="middle"
              fontFamily="JetBrains Mono"
            >
              {clr === 1 ? 'ASYNC CLR = 1' : microStep === 3 ? 'CLK_Out ↑ RISING EDGE!' : 'CLK_Step = READY'}
            </text>
            <text
              x="105"
              y="211"
              fill={microStep === 3 ? '#d1fae5' : '#64748b'}
              fontSize="9.5"
              textAnchor="middle"
              fontFamily="JetBrains Mono"
            >
              {microStep === 3 ? 'Latching Q7..Q0 FFs' : 'Press Step or Animate'}
            </text>
          </g>

          {/* ================= 2. SHIFT FEEDBACK UNIT (BOTTOM-LEFT) ================= */}
          <g>
            <rect
              x="16"
              y="260"
              width="178"
              height="265"
              rx="14"
              fill={microStep === 1 ? '#ecfdf5' : '#ffffff'}
              stroke={microStep === 1 ? '#059669' : '#a7f3d0'}
              strokeWidth={microStep === 1 ? '2.5' : '1.5'}
            />
            <rect x="16" y="260" width="178" height="28" rx="12" fill="#047857" />
            <text x="105" y="278" fill="#ffffff" fontSize="11" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              ShiftFeedbackUnit
            </text>
            <text x="28" y="305" fill="#065f46" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">
              F[1:0] = {activeFb.code} Selection
            </text>

            {FEEDBACK_TYPES.map((fb, idx) => {
              const fy = 315 + idx * 36;
              const on = f === fb.f && (isShiftR || isShiftL);
              return (
                <g key={fb.code}>
                  <rect
                    x="28"
                    y={fy}
                    width="154"
                    height="30"
                    rx="7"
                    fill={on ? '#059669' : '#f8fafc'}
                    stroke={on ? '#047857' : '#cbd5e1'}
                  />
                  <text x="36" y={fy + 13} fill={on ? '#ffffff' : '#0f172a'} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono">
                    {fb.code} • {fb.name.split(' (')[0]}
                  </text>
                  <text x="36" y={fy + 25} fill={on ? '#d1fae5' : '#64748b'} fontSize="8.8" fontFamily="JetBrains Mono">
                    SR:{fb.srExpr} | SL:{fb.slExpr}
                  </text>
                </g>
              );
            })}

            {/* Live Serial Outputs SR_Out / SL_Out */}
            <rect x="28" y="466" width="73" height="46" rx="8" fill={isShiftR ? '#059669' : '#f1f5f9'} stroke="#10b981" />
            <text x="64" y="485" fill={isShiftR ? '#d1fae5' : '#475569'} fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              SR_Out
            </text>
            <text x="64" y="504" fill={isShiftR ? '#ffffff' : '#0f172a'} fontSize="14" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              {sim.srIn}
            </text>

            <rect x="109" y="466" width="73" height="46" rx="8" fill={isShiftL ? '#059669' : '#f1f5f9'} stroke="#10b981" />
            <text x="145" y="485" fill={isShiftL ? '#d1fae5' : '#475569'} fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              SL_Out
            </text>
            <text x="145" y="504" fill={isShiftL ? '#ffffff' : '#0f172a'} fontSize="14" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              {sim.slIn}
            </text>
          </g>

          {/* ================= 3. SLICE #1 [7:4] & SLICE #2 [3:0] CONTAINERS ================= */}
          <rect x="212" y="18" width="510" height="215" rx="16" fill="#f0fdf4" stroke="#6ee7b7" strokeWidth="1.8" />
          <text x="228" y="40" fill="#065f46" fontSize="12" fontWeight="800" fontFamily="JetBrains Mono">
            Usr4BitSlice #1 — Upper Nibble [Q7..Q4] (IC 74LS194)
          </text>
          <text x="708" y="40" fill="#059669" fontSize="11" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">
            D[7:4] = {dBits.slice(0, 4).join('')}
          </text>

          <rect x="212" y="290" width="510" height="235" rx="16" fill="#ecfdf5" stroke="#34d399" strokeWidth="1.8" />
          <text x="228" y="312" fill="#065f46" fontSize="12" fontWeight="800" fontFamily="JetBrains Mono">
            Usr4BitSlice #2 — Lower Nibble [Q3..Q0] (IC 74LS194)
          </text>
          <text x="708" y="312" fill="#059669" fontSize="11" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">
            D[3:0] = {dBits.slice(4, 8).join('')}
          </text>

          {/* ================= WIRES: CONTROL BUS, FEEDBACK SERIAL & CASCADE ================= */}
          {/* Control bus line S[1:0] + CLK_Out from ClockAndModeUnit */}
          <path
            d="M 194 95 L 222 95 L 222 52 L 665 52"
            fill="none"
            stroke={stepWireHighlight(1) ? '#10b981' : '#cbd5e1'}
            strokeWidth={microStep === 1 ? '3' : '1.5'}
            className={microStep === 1 ? 'wire-flow' : ''}
          />
          <path
            d="M 194 198 L 204 198 L 204 260 L 665 260"
            fill="none"
            stroke={microStep === 3 ? '#059669' : '#cbd5e1'}
            strokeWidth={microStep === 3 ? '3.5' : '1.5'}
            className={microStep === 3 ? 'wire-flow' : ''}
          />
          <text x="467" y="253" fill={microStep === 3 ? '#047857' : '#64748b'} fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
            Common Synchronous Clock Bus (CLK_Out)
          </text>

          {/* Animated clock packet during Step 3 */}
          {microStep === 3 && (
            <circle r="6" fill="#059669" stroke="#ffffff" strokeWidth="2">
              <animateMotion dur="0.9s" repeatCount="indefinite" path="M 194 198 L 204 198 L 204 260 L 665 260" />
            </circle>
          )}

          {/* Serial Right Wire: ShiftFeedbackUnit.SR_Out -> Q7 Right_In */}
          {isShiftR && (
            <>
              <path
                d="M 28 489 L 8 489 L 8 245 L 225 245 L 225 182 L 235 182"
                fill="none"
                stroke="#059669"
                strokeWidth={microStep >= 1 && microStep <= 2 ? '3.5' : '2'}
                className={microStep === 1 || microStep === 2 ? 'wire-flow' : ''}
                markerEnd="url(#arrowGreen)"
              />
              {(microStep === 1 || microStep === 2) && (
                <circle r="6" fill="#10b981" stroke="#ffffff" strokeWidth="2">
                  <animateMotion dur="1.1s" repeatCount="indefinite" path="M 28 489 L 8 489 L 8 245 L 225 245 L 225 182 L 235 182" />
                </circle>
              )}
            </>
          )}

          {/* Serial Left Wire: ShiftFeedbackUnit.SL_Out -> Q0 Left_In */}
          {isShiftL && (
            <>
              <path
                d="M 145 512 L 145 532 L 680 532 L 680 390 L 657 390"
                fill="none"
                stroke="#059669"
                strokeWidth={microStep >= 1 && microStep <= 2 ? '3.5' : '2'}
                className={microStep === 1 || microStep === 2 ? 'wire-flow' : ''}
                markerEnd="url(#arrowGreen)"
              />
              {(microStep === 1 || microStep === 2) && (
                <circle r="6" fill="#10b981" stroke="#ffffff" strokeWidth="2">
                  <animateMotion dur="1.2s" repeatCount="indefinite" path="M 145 512 L 145 532 L 680 532 L 680 390 L 657 390" />
                </circle>
              )}
            </>
          )}

          {/* Inter-cell horizontal arrows inside Slice 1 (Q7..Q4) */}
          {[0, 1, 2].map((i) => {
            const xA = cellXs[i] + 92;
            const xB = cellXs[i + 1];
            const yM = cellYs[i] + 45;
            const pathD = isShiftL ? `M ${xB} ${yM} L ${xA} ${yM}` : `M ${xA} ${yM} L ${xB} ${yM}`;
            const active = isShiftR || isShiftL;
            return (
              <g key={`w1_${i}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={active ? '#059669' : '#cbd5e1'}
                  strokeWidth={active && microStep === 2 ? '3' : '1.8'}
                  className={active && microStep === 2 ? 'wire-flow' : ''}
                  markerEnd={active ? 'url(#arrowGreen)' : 'url(#arrowSlate)'}
                />
                {active && microStep === 2 && (
                  <circle r="4.5" fill="#10b981" stroke="#fff" strokeWidth="1.5">
                    <animateMotion dur="0.7s" repeatCount="indefinite" path={pathD} />
                  </circle>
                )}
              </g>
            );
          })}

          {/* Inter-cell horizontal arrows inside Slice 2 (Q3..Q0) */}
          {[4, 5, 6].map((i) => {
            const xA = cellXs[i] + 92;
            const xB = cellXs[i + 1];
            const yM = cellYs[i] + 45;
            const pathD = isShiftL ? `M ${xB} ${yM} L ${xA} ${yM}` : `M ${xA} ${yM} L ${xB} ${yM}`;
            const active = isShiftR || isShiftL;
            return (
              <g key={`w2_${i}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={active ? '#059669' : '#cbd5e1'}
                  strokeWidth={active && microStep === 2 ? '3' : '1.8'}
                  className={active && microStep === 2 ? 'wire-flow' : ''}
                  markerEnd={active ? 'url(#arrowGreen)' : 'url(#arrowSlate)'}
                />
                {active && microStep === 2 && (
                  <circle r="4.5" fill="#10b981" stroke="#fff" strokeWidth="1.5">
                    <animateMotion dur="0.7s" repeatCount="indefinite" path={pathD} />
                  </circle>
                )}
              </g>
            );
          })}

          {/* CASCADE BRIDGE Q4 <-> Q3 between Slice #1 and Slice #2 */}
          {(() => {
            const bridgePathR = 'M 657 177 L 694 177 L 694 275 L 222 275 L 222 385 L 235 385';
            const bridgePathL = 'M 235 385 L 222 385 L 222 275 L 694 275 L 694 177 L 657 177';
            const activePath = isShiftL ? bridgePathL : bridgePathR;
            const active = isShiftR || isShiftL;
            return (
              <g>
                <path
                  d={activePath}
                  fill="none"
                  stroke={active ? '#047857' : '#cbd5e1'}
                  strokeWidth={active && microStep === 2 ? '3.5' : '2'}
                  className={active && microStep === 2 ? 'wire-flow' : ''}
                  markerEnd={active ? 'url(#arrowGreen)' : 'url(#arrowSlate)'}
                />
                <rect x="400" y="266" width="136" height="17" rx="8" fill={active ? '#059669' : '#e2e8f0'} />
                <text x="468" y="278" fill={active ? '#ffffff' : '#475569'} fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
                  {isShiftL ? 'SO_L Bridge: Q3 → Q4' : 'SO_R Bridge: Q4 → Q3'}
                </text>
                {active && microStep === 2 && (
                  <circle r="5.5" fill="#10b981" stroke="#ffffff" strokeWidth="2">
                    <animateMotion dur="1.15s" repeatCount="indefinite" path={activePath} />
                  </circle>
                )}
              </g>
            );
          })()}

          {/* ================= 8x UsrBitCell 2D CARDS (MUX + D-FF) ================= */}
          {curBits.map((bit, idx) => {
            const bitNum = 7 - idx;
            const x = cellXs[idx];
            const y = cellYs[idx];
            const muxOut = sim.muxTargets[idx];
            const valShown = shownBits[idx];
            const isOne = valShown === 1;
            const latchedNow = microStep === 3;

            return (
              <g key={`cell_${bitNum}`}>
                {/* Parallel Input Drop Arrow D_i during Load */}
                {isLoad && (
                  <>
                    <line
                      x1={x + 46}
                      y1={y - 24}
                      x2={x + 46}
                      y2={y - 2}
                      stroke="#059669"
                      strokeWidth={microStep === 2 ? '3' : '1.8'}
                      className={microStep === 2 ? 'wire-flow' : ''}
                      markerEnd="url(#arrowGreen)"
                    />
                    <text x={x + 46} y={y - 27} fill="#047857" fontSize="9" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                      D{bitNum}={dBits[idx]}
                    </text>
                  </>
                )}

                {/* Hold Loop indicator when s===0 */}
                {isHold && microStep === 2 && (
                  <path
                    d={`M ${x + 76} ${y + 12} C ${x + 88} ${y - 10}, ${x + 8} ${y - 10}, ${x + 16} ${y + 12}`}
                    fill="none"
                    stroke="#059669"
                    strokeWidth="2.5"
                    className="wire-flow"
                  />
                )}

                {/* Outer UsrBitCell Card */}
                <rect
                  x={x}
                  y={y}
                  width="92"
                  height="92"
                  rx="11"
                  fill={isOne ? '#ecfdf5' : '#ffffff'}
                  stroke={latchedNow ? '#059669' : isOne ? '#10b981' : '#cbd5e1'}
                  strokeWidth={latchedNow ? '3' : '1.8'}
                />

                {/* Top Cell Header */}
                <rect x={x} y={y} width="92" height="20" rx="9" fill={isOne ? '#059669' : '#e2e8f0'} />
                <text x={x + 46} y={y + 13.5} fill={isOne ? '#ffffff' : '#334155'} fontSize="10" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                  Cell Q{bitNum}
                </text>

                {/* 4:1 MUX mini-block */}
                <rect
                  x={x + 7}
                  y={y + 26}
                  width="36"
                  height="42"
                  rx="5"
                  fill={microStep === 2 ? '#d1fae5' : '#f8fafc'}
                  stroke={microStep === 2 ? '#059669' : '#94a3b8'}
                  strokeWidth="1.2"
                />
                <text x={x + 25} y={y + 40} fill="#065f46" fontSize="8" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
                  MUX
                </text>
                <text x={x + 25} y={y + 52} fill="#047857" fontSize="8" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                  I{s}→{muxOut}
                </text>
                <text x={x + 25} y={y + 63} fill="#64748b" fontSize="7" textAnchor="middle" fontFamily="JetBrains Mono">
                  S={activeMode.code}
                </text>

                {/* Internal D wire MUX -> DFF */}
                <line
                  x1={x + 43}
                  y1={y + 47}
                  x2={x + 51}
                  y2={y + 47}
                  stroke={microStep >= 2 ? '#059669' : '#94a3b8'}
                  strokeWidth="2"
                />

                {/* D Flip-Flop mini-block */}
                <rect
                  x={x + 51}
                  y={y + 26}
                  width="34"
                  height="42"
                  rx="5"
                  fill={isOne ? '#059669' : '#ffffff'}
                  stroke={latchedNow ? '#047857' : '#10b981'}
                  strokeWidth="1.4"
                />
                <text x={x + 68} y={y + 39} fill={isOne ? '#d1fae5' : '#059669'} fontSize="7.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
                  DFF
                </text>
                <text x={x + 68} y={y + 59} fill={isOne ? '#ffffff' : '#0f172a'} fontSize="16" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                  {valShown}
                </text>

                {/* Bottom Live Status */}
                <text
                  x={x + 46}
                  y={y + 83}
                  fill={microStep === 3 ? '#059669' : microStep === 2 ? '#047857' : '#64748b'}
                  fontSize="8.5"
                  fontWeight="700"
                  textAnchor="middle"
                  fontFamily="JetBrains Mono"
                >
                  {microStep === 2 ? `Next D=${muxOut}` : microStep === 3 ? 'LATCH ↑' : `Q${bitNum} = ${valShown}`}
                </text>
              </g>
            );
          })}

          {/* ================= 4. OUTPUT BUS & STATUS FLAG UNIT (RIGHT COLUMN) ================= */}
          {/* Wire from Slices -> StatusFlagUnit & HexDisplay */}
          <path
            d="M 722 140 L 752 140 L 752 380 L 722 380 M 752 260 L 774 260"
            fill="none"
            stroke={microStep >= 4 ? '#059669' : '#94a3b8'}
            strokeWidth={microStep === 4 ? '3.5' : '2'}
            className={microStep === 4 ? 'wire-flow' : ''}
            markerEnd={microStep >= 4 ? 'url(#arrowGreen)' : 'url(#arrowSlate)'}
          />
          {microStep === 4 && (
            <circle r="5.5" fill="#10b981" stroke="#ffffff" strokeWidth="2">
              <animateMotion dur="0.8s" repeatCount="indefinite" path="M 722 140 L 752 140 L 752 260 L 774 260" />
            </circle>
          )}

          {/* Dual HexDisplay Panel */}
          <g>
            <rect
              x="776"
              y="18"
              width="188"
              height="215"
              rx="14"
              fill={microStep === 4 ? '#ecfdf5' : '#ffffff'}
              stroke={microStep === 4 ? '#059669' : '#a7f3d0'}
              strokeWidth={microStep === 4 ? '2.5' : '1.5'}
            />
            <rect x="776" y="18" width="188" height="28" rx="12" fill="#059669" />
            <text x="870" y="36" fill="#ffffff" fontSize="11" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              Dual HexDisplay
            </text>

            {/* MSB Hex */}
            <rect x="794" y="64" width="68" height="86" rx="10" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
            <text x="828" y="83" fill="#a7f3d0" fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              HEX MSB
            </text>
            <text x="828" y="130" fill="#34d399" fontSize="38" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              {flags.hexMsb}
            </text>

            {/* LSB Hex */}
            <rect x="878" y="64" width="68" height="86" rx="10" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
            <text x="912" y="83" fill="#a7f3d0" fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              HEX LSB
            </text>
            <text x="912" y="130" fill="#34d399" fontSize="38" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              {flags.hexLsb}
            </text>

            <rect x="794" y="164" width="152" height="52" rx="9" fill="#ffffff" stroke="#bbf7d0" />
            <text x="870" y="185" fill="#0f172a" fontSize="12" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              0x{flags.hexMsb}{flags.hexLsb} ({flags.signedVal})
            </text>
            <text x="870" y="203" fill="#059669" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              {shownBits.join('')}
            </text>
          </g>

          {/* StatusFlagUnit Panel */}
          <g>
            <rect
              x="776"
              y="260"
              width="188"
              height="265"
              rx="14"
              fill={microStep === 4 ? '#ecfdf5' : '#ffffff'}
              stroke={microStep === 4 ? '#059669' : '#a7f3d0'}
              strokeWidth={microStep === 4 ? '2.5' : '1.5'}
            />
            <rect x="776" y="260" width="188" height="28" rx="12" fill="#047857" />
            <text x="870" y="278" fill="#ffffff" fontSize="11" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              StatusFlagUnit
            </text>

            {[
              { lbl: 'Zero Flag (Z)', gate: '8-Input NOR', val: flags.z, eq: '~(Q7|...|Q0)' },
              { lbl: 'Parity Flag (P)', gate: '8-Input XOR', val: flags.p, eq: 'Q7^Q6^...^Q0' },
              { lbl: 'Sign Flag (N)', gate: 'Signed MSB', val: flags.n, eq: 'N = Q7' },
            ].map((fl, idx) => {
              const fy = 304 + idx * 70;
              const on = fl.val === 1;
              return (
                <g key={fl.lbl}>
                  <rect
                    x="790"
                    y={fy}
                    width="160"
                    height="58"
                    rx="10"
                    fill={on ? '#059669' : '#f8fafc'}
                    stroke={on ? '#047857' : '#cbd5e1'}
                    strokeWidth="1.5"
                  />
                  <circle cx="806" cy={fy + 22} r="6.5" fill={on ? '#a7f3d0' : '#cbd5e1'} />
                  <text x="820" y={fy + 25} fill={on ? '#ffffff' : '#0f172a'} fontSize="10" fontWeight="800" fontFamily="JetBrains Mono">
                    {fl.lbl} = {fl.val}
                  </text>
                  <text x="798" y={fy + 44} fill={on ? '#d1fae5' : '#64748b'} fontSize="8.8" fontFamily="JetBrains Mono">
                    {fl.gate} • {fl.eq}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}
