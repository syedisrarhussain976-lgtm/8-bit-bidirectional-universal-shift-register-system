import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipForward, SkipBack, RotateCcw, CheckCircle2, Layers, Box, ArrowRight } from 'lucide-react';
import Circuit2DSimulator from './Circuit2DSimulator';
import Silicon3DBoard from './Silicon3DBoard';
import { TEST_CASES } from '../data/projectData';
import { buildKidFriendlyStory, computeNextRegisterState } from '../data/usrLogic';

const STEP_LABELS = [
  '1. Inputs Enter Units',
  '2. Bits Move to Slices',
  '3. Clock Locks Q[7:0]',
  '4. Hex & Lamps Update',
];

export default function SimulatorStudio() {
  const [viewMode, setViewMode] = useState('2d');
  const [q, setQ] = useState(0xA5);
  const [beforeQ, setBeforeQ] = useState(0xA5);
  const [d, setD] = useState(0xB5);
  const [s, setS] = useState(1); // Default Shift Right so user immediately sees bit movement!
  const [f, setF] = useState(1); // Circular Rotate
  const [extSR, setExtSR] = useState(0);
  const [extSL, setExtSL] = useState(1);
  const [clr, setClr] = useState(0);

  const [microStep, setMicroStep] = useState(0); // 0=idle, 1..4=animated step
  const [isStepping, setIsStepping] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [speedMs, setSpeedMs] = useState(1100);
  const [activeTestId, setActiveTestId] = useState(null);

  const timerRef = useRef(null);

  const commitTransition = () => {
    const res = computeNextRegisterState({ q, d, s, f, extSR, extSL, clr });
    setBeforeQ(q);
    setQ(res.nextQ);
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
        if (microStep === 2) commitTransition();
        setMicroStep((prev) => prev + 1);
      } else {
        setIsStepping(false);
        setMicroStep(0);
      }
    }, speedMs);
    return () => clearTimeout(timerRef.current);
  }, [isStepping, microStep, speedMs]);

  useEffect(() => {
    if (!autoPlay || isStepping) return;
    const id = setTimeout(() => triggerAnimatedPulse(), 450);
    return () => clearTimeout(id);
  }, [autoPlay, isStepping, q, s, f, clr]);

  const nextStep = () => {
    setAutoPlay(false);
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

  const prevStep = () => {
    setAutoPlay(false);
    setIsStepping(false);
    if (microStep === 3) setQ(beforeQ);
    setMicroStep((prev) => Math.max(0, prev - 1));
  };

  const jumpToStep = (target) => {
    setAutoPlay(false);
    setIsStepping(false);
    if (target >= 3 && microStep < 3) commitTransition();
    else if (target < 3 && microStep >= 3) setQ(beforeQ);
    setMicroStep(target);
  };

  const loadTestCase = (tc) => {
    setAutoPlay(false);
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

  const story = buildKidFriendlyStory({ q, beforeQ, d, s, f, extSR, extSL, clr, microStep });

  return (
    <section id="simulator" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-4">
      {/* Ultra-Simple Header + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Interactive Circuit Simulation (Step-by-Step)
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Click any green input on the left, then press <strong className="text-emerald-700">Play Step-by-Step</strong> to watch signals flow left &rarr; right!
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-emerald-50 border border-emerald-200">
          <button
            type="button"
            onClick={() => setViewMode('2d')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition ${
              viewMode === '2d' ? 'bg-emerald-600 text-white shadow-sm' : 'text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            <Layers size={14} /> 2D Circuit (Main)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('3d')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition ${
              viewMode === '3d' ? 'bg-emerald-600 text-white shadow-sm' : 'text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            <Box size={14} /> 3D View (Optional)
          </button>
        </div>
      </div>

      {/* Single Sleek Playback Toolbar + 4 Step Pills */}
      <div className="rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={triggerAnimatedPulse} disabled={isStepping} className="btn-primary text-xs py-2 px-4 disabled:opacity-60">
            <Play size={14} /> Play Step-by-Step
          </button>
          <button type="button" onClick={prevStep} className="btn-secondary text-xs py-2 px-3">
            <SkipBack size={14} /> Back
          </button>
          <button type="button" onClick={nextStep} className="btn-secondary text-xs py-2 px-3">
            Next Step <SkipForward size={14} />
          </button>
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className={`text-xs py-2 px-3 rounded-xl font-bold border cursor-pointer transition inline-flex items-center gap-1.5 ${
              autoPlay ? 'bg-emerald-700 text-white border-emerald-800' : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            {autoPlay ? <Pause size={13} /> : <Play size={13} />}
            {autoPlay ? 'Pause' : 'Loop'}
          </button>
          <button
            type="button"
            onClick={() => { setAutoPlay(false); setIsStepping(false); setMicroStep(0); setBeforeQ(0xA5); setQ(0xA5); setClr(0); }}
            className="btn-secondary text-xs py-2 px-3"
          >
            <RotateCcw size={13} /> Reset
          </button>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
          <span>Speed:</span>
          {[
            { lbl: 'Slow', ms: 1600 },
            { lbl: 'Normal', ms: 1000 },
            { lbl: 'Fast', ms: 550 },
          ].map((sp) => (
            <button
              key={sp.lbl}
              type="button"
              onClick={() => setSpeedMs(sp.ms)}
              className={`px-2.5 py-1 rounded-lg border cursor-pointer transition ${
                speedMs === sp.ms ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-white text-slate-700 border-emerald-200'
              }`}
            >
              {sp.lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Simple 4-Step Flow Indicator (Input -> Output) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {STEP_LABELS.map((lbl, idx) => {
          const stepNum = idx + 1;
          const active = microStep === stepNum;
          const done = microStep > stepNum;
          return (
            <button
              key={lbl}
              type="button"
              onClick={() => jumpToStep(stepNum)}
              style={active ? { backgroundColor: '#059669', color: '#ffffff', borderColor: '#047857' } : undefined}
              className={`px-3 py-2.5 rounded-xl border text-xs font-extrabold text-left cursor-pointer transition-transform duration-150 ${
                active
                  ? 'shadow-md scale-[1.02] pulse-step'
                  : done
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-400'
                  : 'bg-white text-slate-600 border-emerald-100 hover:border-emerald-300'
              }`}
            >
              {lbl}
            </button>
          );
        })}
      </div>

      {/* Full-Width Interactive CircuitVerse Canvas (OR Optional 3D View) */}
      {viewMode === '2d' ? (
        <Circuit2DSimulator
          q={q}
          beforeQ={beforeQ}
          d={d}
          s={s}
          f={f}
          extSR={extSR}
          extSL={extSL}
          clr={clr}
          microStep={microStep}
          onToggleDBit={(bitIdx) => setD((prev) => prev ^ (1 << bitIdx))}
          onToggleSBit={(bitIdx) => setS((prev) => prev ^ (1 << bitIdx))}
          onToggleFBit={(bitIdx) => setF((prev) => prev ^ (1 << bitIdx))}
          onToggleExtSR={() => setExtSR((v) => v ^ 1)}
          onToggleExtSL={() => setExtSL((v) => v ^ 1)}
          onToggleCLR={() => setClr((v) => v ^ 1)}
          onPulseClock={triggerAnimatedPulse}
        />
      ) : (
        <Silicon3DBoard q={q} s={s} f={f} extSR={extSR} extSL={extSL} clr={clr} microStep={microStep} />
      )}

      {/* Single Crystal-Clear Story Bubble Explaining This Exact Step (Works in BOTH 2D & 3D!) */}
      <div key={`${microStep}-${s}-${f}-${clr}`} className="story-transition rounded-2xl border-2 border-emerald-300 bg-white p-4 shadow-sm space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-extrabold text-sm sm:text-base text-emerald-900">{story.headline}</div>
          <span className="mono text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900">
            {story.hexConversion.combined}
          </span>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">{story.simpleWhy}</p>
        <p className="text-sm text-emerald-900 font-medium leading-relaxed flex items-start gap-1.5">
          <ArrowRight size={16} className="text-emerald-600 shrink-0 mt-1" />
          <span>{microStep === 4 ? `${story.whereGoing} — ${story.howConverting}` : story.whereGoing}</span>
        </p>
      </div>

      {/* Compact Quick Examples Strip */}
      <div id="tests" className="pt-2">
        <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 mb-2">
          One-Click Examples (Try Any Mode Automatically):
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {TEST_CASES.map((tc) => (
            <button
              key={tc.id}
              type="button"
              onClick={() => loadTestCase(tc)}
              className={`p-2.5 rounded-xl border text-left cursor-pointer transition ${
                activeTestId === tc.id
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                  : 'bg-white text-slate-800 border-emerald-200 hover:bg-emerald-50'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] mono font-extrabold">
                <span>{tc.id}</span>
                <CheckCircle2 size={11} />
              </div>
              <div className="text-[11px] font-bold mt-1 leading-tight">{tc.title.split(' (')[0]}</div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
