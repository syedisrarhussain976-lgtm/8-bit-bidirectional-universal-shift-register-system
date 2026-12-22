import React from 'react';
import { ExternalLink, Download, Layers, CheckCircle2, Users, Sparkles } from 'lucide-react';
import SimulatorStudio from './components/SimulatorStudio';
import ModuleExplorer from './components/ModuleExplorer';
import { CIRCUITVERSE_URL, LG_MEMBERS } from './data/projectData';

export default function App() {
  const baseUrl = import.meta.env.BASE_URL;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Green & White Glass Navigation */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-white/85 border-b border-emerald-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 no-underline">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center font-extrabold mono text-sm shadow-md">
              8B
            </div>
            <div>
              <div className="font-extrabold text-sm text-slate-900 leading-tight">8-Bit Universal Shift Register</div>
              <div className="text-[11px] font-semibold text-emerald-700">COA Course Project • Interactive 3D Showcase</div>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-700">
            <a href="#simulator" className="hover:text-emerald-700 no-underline text-slate-700">3D Simulator</a>
            <a href="#tests" className="hover:text-emerald-700 no-underline text-slate-700">8 Test Cases</a>
            <a href="#modules" className="hover:text-emerald-700 no-underline text-slate-700">6 Modules</a>
            <a href="#circuitverse" className="hover:text-emerald-700 no-underline text-slate-700">Live CircuitVerse</a>
            <a href="#team" className="hover:text-emerald-700 no-underline text-slate-700">Team LG</a>
          </nav>

          <a href={CIRCUITVERSE_URL} target="_blank" rel="noreferrer" className="btn-primary text-xs px-3.5 py-2">
            Open CircuitVerse <ExternalLink size={14} />
          </a>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-6">
        <div className="card-3d p-6 sm:p-10 bg-gradient-to-br from-white via-white to-emerald-50/70">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="pill-emerald">
                <Sparkles size={13} /> Green &amp; White 3D Hardware Visualizer
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
                8-Bit Bidirectional <span className="text-emerald-600">Universal Shift Register</span> System
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                Built around dual cascaded <span className="mono font-bold text-emerald-800">74LS194</span> 4-bit slices with
                multi-mode serial feedback (External, Circular Rotate, Signed Arithmetic ASR, Johnson Twisted Ring),
                glitch-free clock gating, and real-time <span className="mono font-bold text-emerald-800">Zero / Parity / Sign</span> flags.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <a href="#simulator" className="btn-primary">
                  Launch 3D Step Simulator
                </a>
                <a href={`${baseUrl}COA_Project_8Bit_USR_System.cv`} download className="btn-secondary">
                  <Download size={16} /> Download .CV Circuit
                </a>
                <a href={CIRCUITVERSE_URL} target="_blank" rel="noreferrer" className="btn-secondary">
                  <ExternalLink size={16} /> CircuitVerse Public Link
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              {[
                { val: '6 Scopes', lbl: 'Modular SubCircuits', sub: 'Main + 5 Submodules' },
                { val: '8 / 8 PASS', lbl: 'Verified Vectors', sub: 'Live & Simulated' },
                { val: '0 Overlaps', lbl: 'Clean Netlist', sub: 'Orthogonal Routing' },
                { val: '4 Feedbacks', lbl: 'Own-Touch Modes', sub: 'Ext / Rot / ASR / Ring' },
              ].map((kpi) => (
                <div key={kpi.lbl} className="rounded-2xl bg-white border-2 border-emerald-200 p-4 shadow-sm">
                  <div className="text-xl sm:text-2xl font-extrabold text-emerald-600 mono">{kpi.val}</div>
                  <div className="text-xs font-extrabold text-slate-900 mt-1">{kpi.lbl}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{kpi.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 3D Simulator + 8 Test Cases */}
      <SimulatorStudio />

      {/* 6 Subcircuit Tabs & Screenshots */}
      <ModuleExplorer />

      {/* Live Embedded CircuitVerse Project */}
      <section id="circuitverse" className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="pill-emerald"><Layers size={13} /> Live Hosted Simulator</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              Live CircuitVerse Interactive Canvas
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Test inputs directly inside the live public CircuitVerse deployment hosted under Syed Israr Hussain’s account.
            </p>
          </div>
          <a href={CIRCUITVERSE_URL} target="_blank" rel="noreferrer" className="btn-primary text-xs">
            Open Fullscreen Simulator <ExternalLink size={14} />
          </a>
        </div>

        <div className="card-3d overflow-hidden border-2 border-emerald-300">
          <div className="px-4 py-2.5 bg-emerald-600 text-white flex items-center justify-between text-xs font-bold mono">
            <span>{CIRCUITVERSE_URL}</span>
            <span>PUBLIC • VERIFIED</span>
          </div>
          <iframe
            src={CIRCUITVERSE_URL}
            title="Live CircuitVerse 8-Bit Bidirectional Universal Shift Register System"
            className="w-full h-[540px] border-0 bg-white"
            loading="lazy"
            allowFullScreen
          />
        </div>
      </section>

      {/* 5-Member LG Ownership */}
      <section id="team" className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div>
          <span className="pill-emerald"><Users size={13} /> Learning Group Contributions</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            5-Member Hardware Team &amp; Viva Ownership
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {LG_MEMBERS.map((m) => (
            <div key={m.reg} className={`card-3d p-4 flex flex-col justify-between ${m.lead ? 'border-emerald-500 ring-1 ring-emerald-400' : ''}`}>
              <div>
                <div className="flex items-center justify-between">
                  <span className="mono text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                    {m.reg}
                  </span>
                  {m.lead && (
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                      Lead
                    </span>
                  )}
                </div>
                <h3 className="font-extrabold text-sm text-slate-900 mt-3">{m.name}</h3>
                <div className="mono text-xs font-bold text-emerald-700 mt-1">{m.module}</div>
              </div>
              <p className="text-xs text-slate-600 mt-3 pt-2.5 border-t border-emerald-100 leading-relaxed">
                <CheckCircle2 size={12} className="inline text-emerald-600 mr-1" />
                {m.focus}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto bg-white border-t border-emerald-200 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="font-semibold text-slate-800">
            COA Course Project — 8-Bit Bidirectional Universal Shift Register System
          </div>
          <div className="mono text-emerald-700 font-semibold">
            Built with React, Three.js &amp; CircuitVerse • Hosted on GitHub Pages
          </div>
        </div>
      </footer>
    </div>
  );
}
