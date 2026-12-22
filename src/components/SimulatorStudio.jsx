import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipForward, SkipBack, Zap, RotateCcw, CheckCircle2, Layers, Box } from 'lucide-react';
import Circuit2DSimulator from './Circuit2DSimulator';
import Silicon3DBoard from './Silicon3DBoard';
import MicroStepPipeline from './MicroStepPipeline';
import StoryExplainer from './StoryExplainer';
import { MODES, FEEDBACK_TYPES, TEST_CASES } from '../data/projectData';
import { computeNextRegisterState, getBits } from '../data/usrLogic';

const KID_MODE_DESC = [
  'Freeze! Every box keeps its own number.',
  'Pass Right! Each box gives its number to the right.',
  'Pass Left! Each box gives its number to the left.',
  'Copy! All 8 boxes copy your top D buttons.',
];

export default function SimulatorStudio() {
  const [viewMode, setViewMode] = useState('2d'); // Default: '2d', Optional: '3d'
  const [q, setQ] = useState(0xA5);
  const [beforeQ, setBeforeQ] = useState(0xA5);
  const [d, setD] = useState(0xA5);
  const [s, setS] = useState(1);
  const [f, setF] = useState(1);
  const [extSR, setExtSR] = useState(0);
  const [extSL, setExtSL] = useState(1);
  const [clr, setClr] = useState(0);

  const [microStep, setMicroStep] = useState(0); // 0=idle, 1..4=micro-step
  const [isStepping, setIsStepping] = useState(false);
  const [autoClock, setAutoClock] = useState(false);
  const [speedMs, setSpeedMs] = useState(850);
  const [activeTestId, setActiveTestId] = useState(null);
  const [cycleCount, setCycleCount] = useState(0);

  const timerRef = useRef(null);

  const commitTransition = () => {
    const res = computeNextRegisterState({ q, d, s, f, extSR, extSL, clr });
    setBeforeQ(q);
    setQ(res.nextQ);
    setCycleCount((c) => c + 1);
  };

  const triggerAnimatedPulse = () => {
    if (isStepping) return;
    setBeforeQ(q);
    setIsStepping(true);
    setMicroStep(1);
  };

  useEffect(() => {
    if (!isStepping) return;
    timerRef.current = setTimeout(() => {
      if (microStep < 4) {
        if (microStep === 2) {
          commitTransition();
        }
        setMicroStep((prev) => prev + 1);
      } else {
        setIsStepping(false);
        setMicroStep(0);
      }
    }, speedMs);
    return () => clearTimeout(timerRef.current);
  }, [isStepping, microStep, speedMs]);

  useEffect(() => {
    if (!autoClock || isStepping) return;
    const id = setTimeout(() => {
      triggerAnimatedPulse();
    }, Math.max(300, speedMs * 0.8));
    return () => clearTimeout(id);
  }, [autoClock, isStepping, q, s, f, clr]);

  const advanceManualMicroStep = () => {
    setAutoClock(false);
    setIsStepping(false);
    if (microStep === 0) {
      setBeforeQ(q);
      setMicroStep(1);
    } else if (microStep === 2) {
      commitTransition();
      setMicroStep(3);
    } else if (microStep === 3) {
      setMicroStep(4);
    } else if (microStep >= 4) {
      setBeforeQ(q);
      setMicroStep(0);
    } else {
      setMicroStep(microStep + 1);
    }
  };

  const prevManualMicroStep = () => {
    setAutoClock(false);
    setIsStepping(false);
    if (microStep === 3) {
      setQ(beforeQ);
      setCycleCount((c) => Math.max(0, c - 1));
    }
    setMicroStep((prev) => Math.max(0, prev - 1));
  };

  const selectStepDirectly = (targetStep) => {
    setAutoClock(false);
    setIsStepping(false);
    if (targetStep >= 3 && microStep < 3) {
      commitTransition();
    } else if (targetStep < 3 && microStep >= 3) {
      setQ(beforeQ);
      setCycleCount((c) => Math.max(0, c - 1));
    }
    setMicroStep(targetStep);
  };

  const loadTestCase = (tc) => {
    setAutoClock(false);
    setIsStepping(false);
    setBeforeQ(tc.initQ);
    setQ(tc.initQ);
    setD(tc.d);
    setS(tc.s);
    setF(tc.f);
    setExtSR(tc.extSR);
    setExtSL(tc.extSL);
    setClr(tc.clr);
    setActiveTestId(tc.id);
    setMicroStep(1);
    setIsStepping(true);
  };

  const toggleDBit = (bitIndex) => {
    setD((prev) => prev ^ (1 << bitIndex));
  };

  const dBits = getBits(d);

  return (
    <section id="simulator" className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="pill-emerald">Zero-Knowledge Interactive Lesson • 2D Main + Optional 3D</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            Learn How the 8-Bit Shift Register Works — Step by Step!
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Every box, wire, number move, and Binary-to-Hex conversion is explained in simple everyday words in{' '}
            <strong className="text-emerald-700">both 2D and 3D</strong> — no prior computer knowledge needed.
          </p>
        </div>

        {/* 2D Default / Optional 3D Toggle + Cycle Counter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-xl bg-emerald-50 border border-emerald-200">
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                viewMode === '2d'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              <Layers size={14} /> 2D Schematic Sim (Main)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                viewMode === '3d'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              <Box size={14} /> 3D Silicon View (Optional)
            </button>
          </div>
          <div className="text-xs mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 rounded-xl">
            Cycles: <span className="text-emerald-600 text-sm">{cycleCount}</span>
          </div>
        </div>
      </div>

      {/* Main 2D (or Optional 3D) Canvas + Story Explainer + Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-5">
          {viewMode === '2d' ? (
            <Circuit2DSimulator q={q} beforeQ={beforeQ} d={d} s={s} f={f} extSR={extSR} extSL={extSL} clr={clr} microStep={microStep} />
          ) : (
            <Silicon3DBoard q={q} s={s} f={f} extSR={extSR} extSL={extSL} clr={clr} microStep={microStep} />
          )}

          <MicroStepPipeline
            q={q}
            beforeQ={beforeQ}
            d={d}
            s={s}
            f={f}
            extSR={extSR}
            extSL={extSL}
            clr={clr}
            microStep={microStep}
            onSelectStep={selectStepDirectly}
          />

          {/* Explain Like I'm 5 Story Panel — Shown in BOTH 2D and 3D! */}
          <StoryExplainer q={q} beforeQ={beforeQ} d={d} s={s} f={f} extSR={extSR} extSL={extSL} clr={clr} microStep={microStep} />
        </div>

        {/* Right Beginner-Friendly Control Console */}
        <div className="xl:col-span-4 card-3d p-5 space-y-5">
          <div>
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-emerald-900">
              1. Watch the Story Step-by-Step
            </h3>
            <div className="grid grid-cols-2 gap-2.5 mt-3">
              <button type="button" onClick={triggerAnimatedPulse} disabled={isStepping} className="btn-primary text-xs py-2.5 col-span-2 disabled:opacity-60">
                <Play size={15} />
                Animate Full 4-Step Story
              </button>
              <button type="button" onClick={prevManualMicroStep} className="btn-secondary text-xs py-2.5">
                <SkipBack size={15} />
                Prev Step
              </button>
              <button type="button" onClick={advanceManualMicroStep} className="btn-secondary text-xs py-2.5">
                <SkipForward size={15} />
                Next Step
              </button>
              <button
                type="button"
                onClick={() => setAutoClock((v) => !v)}
                className={`text-xs py-2.5 rounded-xl font-bold border flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  autoClock
                    ? 'bg-emerald-700 text-white border-emerald-800'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                {autoClock ? <Pause size={14} /> : <Zap size={14} />}
                {autoClock ? 'Stop Auto' : 'Keep Playing'}
              </button>
              <button
                type="button"
                onClick={() => { setAutoClock(false); setIsStepping(false); setMicroStep(0); setBeforeQ(0xA5); setQ(0xA5); setClr(0); }}
                className="btn-secondary text-xs py-2.5"
              >
                <RotateCcw size={14} />
                Reset (0xA5)
              </button>
            </div>

            <div className="mt-3">
              <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                <span>How Fast? (Slower = Easier to Read!)</span>
                <span className="mono text-emerald-700">{speedMs} ms</span>
              </div>
              <input
                type="range"
                min="300"
                max="1800"
                step="100"
                value={speedMs}
                onChange={(e) => setSpeedMs(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>
          </div>

          <hr className="border-emerald-100" />

          {/* Plain-English Rule Selector S[1:0] */}
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 mb-2">
              2. What Should the 8 Boxes Do? (S[1:0])
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MODES.map((m, idx) => (
                <button
                  key={m.s}
                  type="button"
                  onClick={() => setS(m.s)}
                  className={`text-left p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                    s === m.s
                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-md'
                      : 'bg-white text-slate-700 border-emerald-100 hover:border-emerald-300'
                  }`}
                >
                  <div className="font-bold mono">{m.code} • {m.name}</div>
                  <div className={`text-[10px] leading-tight mt-0.5 ${s === m.s ? 'text-emerald-100' : 'text-slate-500'}`}>
                    {KID_MODE_DESC[idx]}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Plain-English Feedback Selector F[1:0] */}
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 mb-2">
              3. Who Fills the Empty End Seat? (F[1:0])
            </div>
            <div className="grid grid-cols-2 gap-2">
              {FEEDBACK_TYPES.map((fb, idx) => {
                const kidNames = ['Outside Button', 'Merry-Go-Round', 'Sign Copycat (÷2)', 'Opposite Mirror'];
                return (
                  <button
                    key={fb.f}
                    type="button"
                    onClick={() => setF(fb.f)}
                    className={`text-left p-2 rounded-xl border text-xs cursor-pointer transition ${
                      f === fb.f
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500'
                        : 'bg-white border-emerald-100 text-slate-700 hover:border-emerald-300'
                    }`}
                  >
                    <div className="font-bold mono text-[11px]">{fb.code} • {kidNames[idx]}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">{fb.name.split(' (')[0]}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clickable 8 Toy Buttons D[7:0] */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                4. Your 8 Copy Buttons (Click to Flip!)
              </span>
              <span className="mono text-xs font-bold text-emerald-700">
                0x{d.toString(16).toUpperCase().padStart(2, '0')}
              </span>
            </div>
            <div className="grid grid-cols-8 gap-1">
              {dBits.map((bit, idx) => {
                const bitIndex = 7 - idx;
                return (
                  <button
                    key={bitIndex}
                    type="button"
                    onClick={() => toggleDBit(bitIndex)}
                    className={`py-1.5 rounded-lg border text-xs font-bold mono cursor-pointer transition ${
                      bit === 1
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    <div>{bit}</div>
                    <div className="text-[9px] opacity-75">D{bitIndex}</div>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {[
                { lbl: '0xA5 (10100101)', val: 0xA5 },
                { lbl: '0xD6 (-42)', val: 0xD6 },
                { lbl: 'All 1s', val: 0xFF },
                { lbl: 'All 0s', val: 0x00 },
              ].map((pre) => (
                <button
                  key={pre.lbl}
                  type="button"
                  onClick={() => setD(pre.val)}
                  className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-semibold mono text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                >
                  {pre.lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Serial + Clear Broom */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Right Pin', val: extSR, toggle: () => setExtSR((v) => v ^ 1), danger: false },
              { label: 'Left Pin', val: extSL, toggle: () => setExtSL((v) => v ^ 1), danger: false },
              { label: 'Broom CLR', val: clr, toggle: () => setClr((v) => v ^ 1), danger: true },
            ].map((sw) => (
              <button
                key={sw.label}
                type="button"
                onClick={sw.toggle}
                className={`p-2 rounded-xl border text-center cursor-pointer transition ${
                  sw.val === 1
                    ? sw.danger
                      ? 'bg-red-600 text-white border-red-700'
                      : 'bg-emerald-600 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-emerald-100'
                }`}
              >
                <div className="text-[10px] font-bold uppercase">{sw.label}</div>
                <div className="mono text-sm font-extrabold">{sw.val}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 8 Guided Test Case Cards */}
      <div id="tests" className="pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <span className="pill-emerald">8 Try-It-Yourself Mini Lessons</span>
            <h3 className="text-xl font-extrabold text-slate-900 mt-1.5">
              Click Any Lesson Card to Watch It Play Automatically!
            </h3>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {TEST_CASES.map((tc) => {
            const active = activeTestId === tc.id;
            return (
              <button
                key={tc.id}
                type="button"
                onClick={() => loadTestCase(tc)}
                className={`text-left card-3d p-4 cursor-pointer ${
                  active ? 'ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/40' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900">
                    {tc.id}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 size={13} /> PASS
                  </span>
                </div>
                <div className="font-bold text-sm text-slate-900 mt-2">{tc.title}</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{tc.summary}</p>
                <div className="mt-2.5 pt-2 border-t border-emerald-100 flex items-center justify-between text-[11px] mono font-bold text-emerald-800">
                  <span>End: 0x{tc.expectedQ.toString(16).toUpperCase().padStart(2, '0')}</span>
                  <span>{tc.flags}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
