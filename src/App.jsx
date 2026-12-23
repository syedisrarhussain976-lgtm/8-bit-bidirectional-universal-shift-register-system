import React from 'react';
import { ExternalLink, Download, Presentation, Layers, CheckCircle2, Users, Sparkles } from 'lucide-react';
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
              <div className="text-[11px] font-semibold text-emerald-700">COA Course Project • Interactive 2D &amp; 3D Simulator</div>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-700">
            <a href="#simulator" className="hover:text-emerald-700 no-underline text-slate-700">2D Simulator</a>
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
                <Sparkles size={13} /> Green &amp; White 2D Schematic + Optional 3D Hardware View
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
                  Launch 2D Step Simulator
                </a>
                <a href={`${baseUrl}COA_Project_8Bit_USR_System.cv`} download className="btn-secondary">
                  <Download size={16} /> Download .CV Circuit
                </a>
                <a href={`${baseUrl}COA_Project_8Bit_USR_ProSim_Fade_v2.pptx`} download className="btn-secondary">
                  <Presentation size={16} /> Download Interactive PPTX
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

      {/* Live CircuitVerse Launch Console (External Simulator) */}
      <section id="circuitverse" className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="pill-emerald"><Layers size={13} /> Live Hosted Simulator</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              Open Live CircuitVerse Project &amp; Download Netlist
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              CircuitVerse prevents cross-origin iframe embedding via X-Frame-Options, so launch the live interactive circuit directly in a dedicated tab or inspect the local backup file.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a href={`${baseUrl}COA_Project_8Bit_USR_System.cv`} download className="btn-secondary text-xs">
              <Download size={14} /> Download .CV File
            </a>
            <a href={`${baseUrl}COA_Project_8Bit_USR_ProSim_Fade_v2.pptx`} download className="btn-secondary text-xs">
              <Presentation size={14} /> Download 15-Slide PPTX
            </a>
            <a href={CIRCUITVERSE_URL} target="_blank" rel="noreferrer" className="btn-primary text-xs">
              Launch Live Simulator <ExternalLink size={14} />
            </a>
          </div>
        </div>

        <div className="card-3d overflow-hidden border-2 border-emerald-300 bg-white">
          <div className="px-4 py-2.5 bg-emerald-600 text-white flex flex-wrap items-center justify-between gap-2 text-xs font-bold mono">
            <span className="truncate">{CIRCUITVERSE_URL}</span>
            <span>PUBLIC • VERIFIED 6 SCOPES • 0 COLLISIONS</span>
          </div>
          <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 rounded-2xl border border-emerald-200 overflow-hidden bg-white shadow-sm">
              <img
                src={`${baseUrl}screenshots/Main.png`}
                alt="Live CircuitVerse 8-Bit USR Top-Level Schematic"
                className="w-full h-auto block"
              />
            </div>
            <div className="lg:col-span-5 space-y-4">
              <h3 className="text-xl font-extrabold text-slate-900">Ready for Live Examiner Viva</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every switch, mode LED, status flag (<span className="mono font-semibold text-emerald-700">Z / P / N</span>), and dual{' '}
                <span className="mono font-semibold text-emerald-700">HexDisplay</span> works interactively in CircuitVerse.
              </p>
              <ul className="space-y-2 text-xs text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Team Submission:</strong> Equal 5-Member Learning Group Collaboration — Public CircuitVerse Build</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Quick Viva Test:</strong> Set <span className="mono font-semibold">D=0xA5, S=11</span> and toggle <span className="mono font-semibold">CLK_Step</span> &rarr; HEX shows <span className="mono font-semibold text-emerald-700">A 5</span></span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Signed ASR Test:</strong> Load <span className="mono font-semibold">0xD6 (-42)</span>, set <span className="mono font-semibold">S=01, F=10</span> &rarr; outputs <span className="mono font-semibold text-emerald-700">E B (-21)</span></span>
                </li>
              </ul>
              <a href={CIRCUITVERSE_URL} target="_blank" rel="noreferrer" className="btn-primary w-full sm:w-auto">
                Open CircuitVerse Simulator Now <ExternalLink size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 5-Member Equal LG Ownership */}
      <section id="team" className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div>
          <span className="pill-emerald"><Users size={13} /> Equal Learning Group Contributions (20% Each)</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            5-Member Collaborative Hardware Team &amp; Shared Ownership
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Designed, verified, documented, and presented collaboratively with equal 20% hardware &amp; viva contribution from every member.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {LG_MEMBERS.map((m) => (
            <div key={m.reg} className="card-3d p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="mono text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                    {m.reg}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
                    {m.share}
                  </span>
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
            Built with React, Three.js &amp; CircuitVerse • Hosted on Vercel &amp; GitHub Pages
          </div>
        </div>
      </footer>
    </div>
  );
}
