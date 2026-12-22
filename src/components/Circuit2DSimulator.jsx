import React from 'react';
import { computeNextRegisterState, getBits, getFlags } from '../data/usrLogic';
import { FEEDBACK_TYPES, MODES } from '../data/projectData';

const KID_MODES = ['Freeze! (Hold)', 'Pass Right →', '← Pass Left', 'Copy D! (Load)'];
const KID_FB = ['Outside Pin', 'Merry-Go-Round', 'Sign Copycat', 'Magic Mirror'];
const WEIGHTS = [8, 4, 2, 1, 8, 4, 2, 1];

export default function Circuit2DSimulator({ q, beforeQ = q, d, s, f, extSR, extSL, clr, microStep }) {
  const cycleBaseQ = microStep >= 3 ? beforeQ : q;
  const curBits = getBits(q);
  const dBits = getBits(d);
  const sim = computeNextRegisterState({ q: cycleBaseQ, d, s, f, extSR, extSL, clr });
  const shownQ = q;
  const shownBits = getBits(shownQ);
  const flags = getFlags(shownQ);
  const activeMode = MODES[s];

  const isShiftR = clr === 0 && s === 1;
  const isShiftL = clr === 0 && s === 2;
  const isLoad = clr === 0 && s === 3;
  const isHold = clr === 0 && s === 0;

  const cellXs = [235, 345, 455, 565, 235, 345, 455, 565];
  const cellYs = [132, 132, 132, 132, 340, 340, 340, 340];

  return (
    <div className="rounded-2xl border-2 border-emerald-200 bg-white overflow-hidden shadow-sm">
      <div className="px-4 py-2.5 bg-emerald-50/90 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 uppercase tracking-wider">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          2D Step-by-Step Toy-Box Circuit (Every Wire, Switch &amp; Math Weight Shown!)
        </div>
        <div className="text-[11px] font-bold mono text-emerald-700">
          {microStep === 0 ? 'READY — Press Step or Animate' : `WATCHING STEP ${microStep} / 4`}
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

          <rect x="0" y="0" width="980" height="545" rx="14" fill="#fafffc" />

          {/* ================= 1. RULE PICKER & BELL (ClockAndModeUnit) ================= */}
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
            <text x="105" y="36" fill="#ffffff" fontSize="10.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              1. Rule Picker &amp; Bell
            </text>

            <text x="28" y="63" fill="#065f46" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono">
              Rule S={activeMode.code} ({KID_MODES[s]})
            </text>
            {MODES.map((m, idx) => {
              const ly = 73 + idx * 24;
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
                  <text x="51" y={ly + 13} fill={on ? '#ffffff' : '#475569'} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono">
                    {m.code} {KID_MODES[idx]}
                  </text>
                </g>
              );
            })}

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
              fontSize="10.2"
              fontWeight="800"
              textAnchor="middle"
              fontFamily="JetBrains Mono"
            >
              {clr === 1 ? 'BROOM SWEEP ON!' : microStep === 3 ? 'BELL: DING! SWAP!' : 'Clock Bell: Waiting'}
            </text>
            <text
              x="105"
              y="211"
              fill={microStep === 3 ? '#d1fae5' : '#64748b'}
              fontSize="9"
              textAnchor="middle"
              fontFamily="JetBrains Mono"
            >
              {microStep === 3 ? 'All 8 boxes update now' : 'Rings at Step 3'}
            </text>
          </g>

          {/* ================= 2. HELPER LOOP (ShiftFeedbackUnit) ================= */}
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
            <text x="105" y="278" fill="#ffffff" fontSize="10.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              2. Helper Loop (F[1:0])
            </text>
            <text x="28" y="305" fill="#065f46" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono">
              Who fills empty end box?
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
                  <text x="36" y={fy + 13} fill={on ? '#ffffff' : '#0f172a'} fontSize="9.5" fontWeight="800" fontFamily="JetBrains Mono">
                    {fb.code} • {KID_FB[idx]}
                  </text>
                  <text x="36" y={fy + 25} fill={on ? '#d1fae5' : '#64748b'} fontSize="8.5" fontFamily="JetBrains Mono">
                    Feeds: {fb.srExpr} / {fb.slExpr}
                  </text>
                </g>
              );
            })}

            <rect x="28" y="466" width="73" height="46" rx="8" fill={isShiftR ? '#059669' : '#f1f5f9'} stroke="#10b981" />
            <text x="64" y="484" fill={isShiftR ? '#d1fae5' : '#475569'} fontSize="8.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              Into Box7
            </text>
            <text x="64" y="504" fill={isShiftR ? '#ffffff' : '#0f172a'} fontSize="14" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              {sim.srIn}
            </text>

            <rect x="109" y="466" width="73" height="46" rx="8" fill={isShiftL ? '#059669' : '#f1f5f9'} stroke="#10b981" />
            <text x="145" y="484" fill={isShiftL ? '#d1fae5' : '#475569'} fontSize="8.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              Into Box0
            </text>
            <text x="145" y="504" fill={isShiftL ? '#ffffff' : '#0f172a'} fontSize="14" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              {sim.slIn}
            </text>
          </g>

          {/* ================= 3. LEFT 4 BOXES & RIGHT 4 BOXES ================= */}
          <rect x="212" y="18" width="510" height="218" rx="16" fill="#f0fdf4" stroke="#6ee7b7" strokeWidth="1.8" />
          <text x="228" y="39" fill="#065f46" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono">
            Left 4 Toy Boxes [Box 7..4] • Weights (8, 4, 2, 1)
          </text>
          <text x="708" y="39" fill="#059669" fontSize="10.5" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">
            Sum = {flags.upperNibble} → Hex "{flags.hexMsb}"
          </text>

          <rect x="212" y="290" width="510" height="235" rx="16" fill="#ecfdf5" stroke="#34d399" strokeWidth="1.8" />
          <text x="228" y="311" fill="#065f46" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono">
            Right 4 Toy Boxes [Box 3..0] • Weights (8, 4, 2, 1)
          </text>
          <text x="708" y="311" fill="#059669" fontSize="10.5" fontWeight="700" textAnchor="end" fontFamily="JetBrains Mono">
            Sum = {flags.lowerNibble} → Hex "{flags.hexLsb}"
          </text>

          {/* Control bus line */}
          <path
            d="M 194 95 L 222 95 L 222 52 L 665 52"
            fill="none"
            stroke={microStep >= 1 ? '#10b981' : '#cbd5e1'}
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
            Bell Wire (Rings All 8 Boxes Together!)
          </text>

          {microStep === 3 && (
            <circle r="6" fill="#059669" stroke="#ffffff" strokeWidth="2">
              <animateMotion dur="0.9s" repeatCount="indefinite" path="M 194 198 L 204 198 L 204 260 L 665 260" />
            </circle>
          )}

          {/* Outer-left SR_Out wire cleanly avoiding ShiftFeedbackUnit text */}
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

          {/* Bottom SL_Out wire cleanly entering Box 0 */}
          {isShiftL && (
            <>
              <path
                d="M 145 512 L 145 533 L 680 533 L 680 390 L 657 390"
                fill="none"
                stroke="#059669"
                strokeWidth={microStep >= 1 && microStep <= 2 ? '3.5' : '2'}
                className={microStep === 1 || microStep === 2 ? 'wire-flow' : ''}
                markerEnd="url(#arrowGreen)"
              />
              {(microStep === 1 || microStep === 2) && (
                <circle r="6" fill="#10b981" stroke="#ffffff" strokeWidth="2">
                  <animateMotion dur="1.2s" repeatCount="indefinite" path="M 145 512 L 145 533 L 680 533 L 680 390 L 657 390" />
                </circle>
              )}
            </>
          )}

          {/* Horizontal neighbor wires */}
          {[0, 1, 2, 4, 5, 6].map((i) => {
            const xA = cellXs[i] + 92;
            const xB = cellXs[i + 1];
            const yM = cellYs[i] + 45;
            const pathD = isShiftL ? `M ${xB} ${yM} L ${xA} ${yM}` : `M ${xA} ${yM} L ${xB} ${yM}`;
            const active = isShiftR || isShiftL;
            return (
              <g key={`hw_${i}`}>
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

          {/* Bridge Q4 <-> Q3 */}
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
                <rect x="394" y="266" width="148" height="17" rx="8" fill={active ? '#059669' : '#e2e8f0'} />
                <text x="468" y="278" fill={active ? '#ffffff' : '#475569'} fontSize="8.8" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                  {isShiftL ? 'Pass Bridge: Box3 → Box4' : 'Pass Bridge: Box4 → Box3'}
                </text>
                {active && microStep === 2 && (
                  <circle r="5.5" fill="#10b981" stroke="#ffffff" strokeWidth="2">
                    <animateMotion dur="1.15s" repeatCount="indefinite" path={activePath} />
                  </circle>
                )}
              </g>
            );
          })()}

          {/* ================= 8 TOY BOXES (Cell Q7..Q0 + Weight Badges) ================= */}
          {curBits.map((bit, idx) => {
            const bitNum = 7 - idx;
            const x = cellXs[idx];
            const y = cellYs[idx];
            const muxOut = sim.muxTargets[idx];
            const valShown = shownBits[idx];
            const isOne = valShown === 1;
            const latchedNow = microStep === 3;
            const weight = WEIGHTS[idx];
            const sourceShort = sim.sourceTags[idx];

            return (
              <g key={`cell_${bitNum}`}>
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
                      Btn D{bitNum}={dBits[idx]}
                    </text>
                  </>
                )}

                {isHold && microStep === 2 && (
                  <path
                    d={`M ${x + 76} ${y + 12} C ${x + 88} ${y - 10}, ${x + 8} ${y - 10}, ${x + 16} ${y + 12}`}
                    fill="none"
                    stroke="#059669"
                    strokeWidth="2.5"
                    className="wire-flow"
                  />
                )}

                <rect
                  x={x}
                  y={y}
                  width="92"
                  height="96"
                  rx="11"
                  fill={isOne ? '#ecfdf5' : '#ffffff'}
                  stroke={latchedNow ? '#059669' : isOne ? '#10b981' : '#cbd5e1'}
                  strokeWidth={latchedNow ? '3' : '1.8'}
                />

                {/* Top Header with Box Number & Weight */}
                <rect x={x} y={y} width="92" height="20" rx="9" fill={isOne ? '#059669' : '#e2e8f0'} />
                <text x={x + 46} y={y + 13.5} fill={isOne ? '#ffffff' : '#334155'} fontSize="9.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                  Box {bitNum} (×{weight})
                </text>

                {/* Train Switch (MUX) */}
                <rect
                  x={x + 6}
                  y={y + 25}
                  width="40"
                  height="43"
                  rx="5"
                  fill={microStep === 2 ? '#d1fae5' : '#f8fafc'}
                  stroke={microStep === 2 ? '#059669' : '#94a3b8'}
                  strokeWidth="1.2"
                />
                <text x={x + 26} y={y + 37} fill="#065f46" fontSize="7.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
                  Switch
                </text>
                <text x={x + 26} y={y + 49} fill="#047857" fontSize="8" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                  Wait:{muxOut}
                </text>
                <text x={x + 26} y={y + 61} fill="#64748b" fontSize="6.5" textAnchor="middle" fontFamily="JetBrains Mono">
                  {sourceShort.slice(0, 8)}
                </text>

                <line
                  x1={x + 46}
                  y1={y + 46}
                  x2={x + 52}
                  y2={y + 46}
                  stroke={microStep >= 2 ? '#059669' : '#94a3b8'}
                  strokeWidth="2"
                />

                {/* Flip-Flop Memory Door */}
                <rect
                  x={x + 52}
                  y={y + 25}
                  width="34"
                  height="43"
                  rx="5"
                  fill={isOne ? '#059669' : '#ffffff'}
                  stroke={latchedNow ? '#047857' : '#10b981'}
                  strokeWidth="1.4"
                />
                <text x={x + 69} y={y + 37} fill={isOne ? '#d1fae5' : '#059669'} fontSize="7" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
                  Box
                </text>
                <text x={x + 69} y={y + 57} fill={isOne ? '#ffffff' : '#0f172a'} fontSize="16" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
                  {valShown}
                </text>

                {/* Bottom Math Contribution Pill */}
                <text
                  x={x + 46}
                  y={y + 84}
                  fill={isOne ? '#047857' : '#64748b'}
                  fontSize="8.5"
                  fontWeight="800"
                  textAnchor="middle"
                  fontFamily="JetBrains Mono"
                >
                  {microStep === 3 ? 'LOCKED!' : isOne ? `Counts +${weight}` : 'Counts +0'}
                </text>
              </g>
            );
          })}

          {/* ================= 4. SECRET HEX CODE & 3 HELPER LAMPS ================= */}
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

          {/* Secret Hex Code Converter Card */}
          <g>
            <rect
              x="776"
              y="18"
              width="188"
              height="218"
              rx="14"
              fill={microStep === 4 ? '#ecfdf5' : '#ffffff'}
              stroke={microStep === 4 ? '#059669' : '#a7f3d0'}
              strokeWidth={microStep === 4 ? '2.5' : '1.5'}
            />
            <rect x="776" y="18" width="188" height="28" rx="12" fill="#059669" />
            <text x="870" y="36" fill="#ffffff" fontSize="10.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              Secret Hex Code
            </text>

            <rect x="794" y="60" width="68" height="86" rx="10" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
            <text x="828" y="79" fill="#a7f3d0" fontSize="8.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              LEFT 4 = {flags.upperNibble}
            </text>
            <text x="828" y="127" fill="#34d399" fontSize="38" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              {flags.hexMsb}
            </text>

            <rect x="878" y="60" width="68" height="86" rx="10" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
            <text x="912" y="79" fill="#a7f3d0" fontSize="8.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              RIGHT 4 = {flags.lowerNibble}
            </text>
            <text x="912" y="127" fill="#34d399" fontSize="38" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              {flags.hexLsb}
            </text>

            <rect x="790" y="160" width="160" height="62" rx="9" fill="#ffffff" stroke="#bbf7d0" />
            <text x="870" y="179" fill="#0f172a" fontSize="11.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              0x{flags.hexMsb}{flags.hexLsb} (Signed: {flags.signedVal})
            </text>
            <text x="870" y="196" fill="#059669" fontSize="9.5" fontWeight="700" textAnchor="middle" fontFamily="JetBrains Mono">
              Add ON weights: 8,4,2,1
            </text>
            <text x="870" y="211" fill="#475569" fontSize="9" fontWeight="600" textAnchor="middle" fontFamily="JetBrains Mono">
              {shownBits.join('')}
            </text>
          </g>

          {/* 3 Helper Lamps Card */}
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
            <text x="870" y="278" fill="#ffffff" fontSize="10.5" fontWeight="800" textAnchor="middle" fontFamily="JetBrains Mono">
              3 Helper Lamps (Flags)
            </text>

            {[
              { lbl: 'All Zero? (Z)', hint: 'Are all 8 boxes 0?', val: flags.z },
              { lbl: 'Odd 1s? (P)', hint: `${flags.onesCount} green box(es) ON`, val: flags.p },
              { lbl: 'Minus? (N)', hint: `Is Box 7 equal to 1?`, val: flags.n },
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
                    {fl.hint}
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
