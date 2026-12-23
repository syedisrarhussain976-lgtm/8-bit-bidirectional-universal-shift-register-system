import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipForward, SkipBack, RotateCcw, CheckCircle2, Layers, Box } from 'lucide-react';
import Circuit2DSimulator from './Circuit2DSimulator';

const Silicon3DBoard = lazy(() => import('./Silicon3DBoard'));
import {
  UsrBitCellCanvas,
  Usr4BitSliceCanvas,
  ShiftFeedbackCanvas,
  StatusFlagCanvas,
  ClockAndModeCanvas,
} from './SubcircuitSimulators';
import { TEST_CASES } from '../data/projectData';
import {
  buildAllFourSteps,
  buildSubcircuitFourSteps,
  computeNextRegisterState,
  evalUsrBitCell,
  evalUsr4BitSlice,
} from '../data/usrLogic';

const SUBCIRCUIT_TABS = [
  { id: 'main', label: '8-Bit USR System' },
  { id: 'cell', label: 'UsrBitCell' },
  { id: 'slice', label: 'Usr4BitSlice' },
  { id: 'feedback', label: 'ShiftFeedbackUnit' },
  { id: 'flags', label: 'StatusFlagUnit' },
  { id: 'clock', label: 'ClockAndModeUnit' },
];

export default function SimulatorStudio() {
  const [viewMode, setViewMode] = useState('2d');
  const [activeTab, setActiveTab] = useState('main');

  // Main 8-Bit System state
  const [q, setQ] = useState(0xA5);
  const [beforeQ, setBeforeQ] = useState(0xA5);
  const [d, setD] = useState(0xB5);
  const [s, setS] = useState(1);
  const [f, setF] = useState(1);
  const [extSR, setExtSR] = useState(0);
  const [extSL, setExtSL] = useState(1);
  const [clr, setClr] = useState(0);

  // Subcircuit states
  const [cellSt, setCellSt] = useState({ qBit: 1, beforeQBit: 1, rightIn: 0, leftIn: 1, parIn: 1, s: 1, clr: 0 });
  const [sliceSt, setSliceSt] = useState({ q4: 0xA, beforeQ4: 0xA, d4: 0x5, srIn: 1, slIn: 0, s: 1, clr: 0 });
  const [fbSt, setFbSt] = useState({ extSR: 0, extSL: 1, q7: 1, q0: 0, f: 1 });
  const [flagSt, setFlagSt] = useState({ q: 0xA5 });
  const [clkSt, setClkSt] = useState({ clkStep: 0, autoEn: 0, autoClk: 1, s: 1 });

  const [microStep, setMicroStep] = useState(0);
  const [isStepping, setIsStepping] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [speedMs, setSpeedMs] = useState(1100);
  const [activeTestId, setActiveTestId] = useState(null);

  const timerRef = useRef(null);

  const commitActiveTransition = () => {
    if (activeTab === 'main') {
      const res = computeNextRegisterState({ q, d, s, f, extSR, extSL, clr });
      setBeforeQ(q);
      setQ(res.nextQ);
    } else if (activeTab === 'cell') {
      const ev = evalUsrBitCell(cellSt);
      setCellSt((st) => ({ ...st, beforeQBit: st.qBit, qBit: ev.nextQ }));
    } else if (activeTab === 'slice') {
      const ev = evalUsr4BitSlice(sliceSt);
      setSliceSt((st) => ({ ...st, beforeQ4: st.q4, q4: ev.nextQ4 }));
    }
  };

  const revertActiveTransition = () => {
    if (activeTab === 'main') setQ(beforeQ);
    else if (activeTab === 'cell') setCellSt((st) => ({ ...st, qBit: st.beforeQBit }));
    else if (activeTab === 'slice') setSliceSt((st) => ({ ...st, q4: st.beforeQ4 }));
  };

  const snapshotCycleStart = () => {
    if (activeTab === 'main') setBeforeQ(q);
    else if (activeTab === 'cell') setCellSt((st) => ({ ...st, beforeQBit: st.qBit }));
    else if (activeTab === 'slice') setSliceSt((st) => ({ ...st, beforeQ4: st.q4 }));
  };

  const triggerAnimatedPulse = () => {
    if (isStepping) return;
    snapshotCycleStart();
    setIsStepping(true);
    setMicroStep(1);
  };

  useEffect(() => {
    if (!isStepping) return;
    timerRef.current = setTimeout(() => {
      if (microStep < 4) {
        if (microStep === 2) commitActiveTransition();
        setMicroStep((prev) => prev + 1);
      } else {
        setIsStepping(false);
        setMicroStep(0);
      }
    }, speedMs);
    return () => clearTimeout(timerRef.current);
  }, [isStepping, microStep, speedMs, activeTab]);

  useEffect(() => {
    if (!autoPlay || isStepping) return;
    const id = setTimeout(() => triggerAnimatedPulse(), 450);
    return () => clearTimeout(id);
  }, [autoPlay, isStepping, q, cellSt.qBit, sliceSt.q4, activeTab]);

  const switchTab = (tabId) => {
    setAutoPlay(false);
    setIsStepping(false);
    setMicroStep(0);
    setActiveTab(tabId);
    setViewMode('2d');
  };

  const nextStep = () => {
    setAutoPlay(false);
    setIsStepping(false);
    if (microStep === 0) {
      snapshotCycleStart();
      setMicroStep(1);
    } else if (microStep === 2) {
      commitActiveTransition();
      setMicroStep(3);
    } else if (microStep === 3) {
      setMicroStep(4);
    } else if (microStep >= 4) {
      snapshotCycleStart();
      setMicroStep(0);
    } else {
      setMicroStep(microStep + 1);
    }
  };

  const prevStep = () => {
    setAutoPlay(false);
    setIsStepping(false);
    if (microStep === 3) revertActiveTransition();
    setMicroStep((prev) => Math.max(0, prev - 1));
  };

  const jumpToStep = (target) => {
    setAutoPlay(false);
    setIsStepping(false);
    if (target >= 3 && microStep < 3) commitActiveTransition();
    else if (target < 3 && microStep >= 3) revertActiveTransition();
    setMicroStep(target);
  };

  const resetActiveTab = () => {
    setAutoPlay(false);
    setIsStepping(false);
    setMicroStep(0);
    if (activeTab === 'main') {
      setBeforeQ(0xA5); setQ(0xA5); setD(0xB5); setS(1); setF(1); setExtSR(0); setExtSL(1); setClr(0);
    } else if (activeTab === 'cell') {
      setCellSt({ qBit: 1, beforeQBit: 1, rightIn: 0, leftIn: 1, parIn: 1, s: 1, clr: 0 });
    } else if (activeTab === 'slice') {
      setSliceSt({ q4: 0xA, beforeQ4: 0xA, d4: 0x5, srIn: 1, slIn: 0, s: 1, clr: 0 });
    } else if (activeTab === 'feedback') {
      setFbSt({ extSR: 0, extSL: 1, q7: 1, q0: 0, f: 1 });
    } else if (activeTab === 'flags') {
      setFlagSt({ q: 0xA5 });
    } else {
      setClkSt({ clkStep: 0, autoEn: 0, autoClk: 1, s: 1 });
    }
  };

  const loadTestCase = (tc) => {
    setAutoPlay(false);
    setIsStepping(false);
    setActiveTab('main');
    setViewMode('2d');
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

  const allSteps =
    activeTab === 'main'
      ? buildAllFourSteps({ q, beforeQ, d, s, f, extSR, extSL, clr, microStep })
      : buildSubcircuitFourSteps(
          activeTab,
          { cell: cellSt, slice: sliceSt, feedback: fbSt, flags: flagSt, clock: clkSt }[activeTab],
          microStep
        );

  return (
    <section id="simulator" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Interactive Circuit Simulation (All 6 CircuitVerse Tabs)
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Switch between the main 8-Bit USR System or any subcircuit, click the green inputs on the left, and press <strong className="text-emerald-700">Play Step-by-Step</strong>!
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
            onClick={() => { setActiveTab('main'); setViewMode('3d'); }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition ${
              viewMode === '3d' ? 'bg-emerald-600 text-white shadow-sm' : 'text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            <Box size={14} /> 3D View (Optional)
          </button>
        </div>
      </div>

      {/* CircuitVerse-Style 6 Subcircuit Tabs */}
      {viewMode === '2d' && (
        <div className="flex flex-wrap gap-1.5 bg-emerald-50/70 p-1.5 rounded-xl border border-emerald-200">
          {SUBCIRCUIT_TABS.map((t) => {
            const on = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-extrabold mono cursor-pointer transition ${
                  on
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white text-emerald-900 border border-emerald-100 hover:bg-emerald-100'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Playback Bar */}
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
          <button type="button" onClick={resetActiveTab} className="btn-secondary text-xs py-2 px-3">
            <RotateCcw size={13} /> Reset
          </button>
        </div>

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

      {/* Active Interactive Diagram (Main OR Subcircuit OR Optional 3D) */}
      {viewMode === '3d' ? (
        <Suspense
          fallback={
            <div className="rounded-2xl border border-emerald-200 bg-white p-12 text-center shadow-sm">
              <div className="inline-block h-7 w-7 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600 mb-3" />
              <p className="text-sm font-extrabold text-emerald-900">Loading Interactive 3D Silicon Board...</p>
              <p className="text-xs text-slate-500 mt-1">Initializing Three.js WebGL scene</p>
            </div>
          }
        >
          <Silicon3DBoard q={q} s={s} f={f} extSR={extSR} extSL={extSL} clr={clr} microStep={microStep} />
        </Suspense>
      ) : activeTab === 'main' ? (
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
      ) : activeTab === 'cell' ? (
        <UsrBitCellCanvas state={cellSt} setState={setCellSt} microStep={microStep} onPulse={triggerAnimatedPulse} />
      ) : activeTab === 'slice' ? (
        <Usr4BitSliceCanvas state={sliceSt} setState={setSliceSt} microStep={microStep} onPulse={triggerAnimatedPulse} />
      ) : activeTab === 'feedback' ? (
        <ShiftFeedbackCanvas state={fbSt} setState={setFbSt} microStep={microStep} />
      ) : activeTab === 'flags' ? (
        <StatusFlagCanvas state={flagSt} setState={setFlagSt} microStep={microStep} />
      ) : (
        <ClockAndModeCanvas state={clkSt} setState={setClkSt} microStep={microStep} />
      )}

      {/* All 4 Step Explanations Shown Simultaneously for the Active Circuit */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {allSteps.map((st) => {
          const active = microStep === st.id;
          const done = microStep > st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => jumpToStep(st.id)}
              style={active ? { backgroundColor: '#059669', color: '#ffffff', borderColor: '#047857' } : undefined}
              className={`rounded-2xl p-3.5 border-2 text-left cursor-pointer transition-transform duration-150 ${
                active
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-lg scale-[1.01]'
                  : done
                  ? 'bg-emerald-50 text-emerald-950 border-emerald-400'
                  : 'bg-white text-slate-800 border-emerald-200 hover:border-emerald-400'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-extrabold uppercase tracking-wide ${active ? 'text-white' : 'text-emerald-800'}`}>
                  {st.title}
                </span>
                {active && (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white/20 text-white mono">
                    NOW
                  </span>
                )}
              </div>
              <p className={`text-xs mt-1.5 leading-relaxed ${active ? 'text-emerald-50' : 'text-slate-600'}`}>
                {st.what}
              </p>
            </button>
          );
        })}
      </div>

      {/* Quick Test Presets */}
      <div id="tests" className="pt-2">
        <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 mb-2">
          One-Click 8-Bit Test Scenarios (Main System):
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {TEST_CASES.map((tc) => (
            <button
              key={tc.id}
              type="button"
              onClick={() => loadTestCase(tc)}
              className={`p-2.5 rounded-xl border text-left cursor-pointer transition ${
                activeTestId === tc.id && activeTab === 'main'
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
