import React, { useState } from 'react';
import { Cpu, UserCheck } from 'lucide-react';
import { MODULES } from '../data/projectData';

export default function ModuleExplorer() {
  const [selectedId, setSelectedId] = useState(MODULES[0].id);
  const active = MODULES.find((m) => m.id === selectedId) || MODULES[0];
  const baseUrl = import.meta.env.BASE_URL;

  return (
    <section id="modules" className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <span className="pill-emerald">6 Hierarchical CircuitVerse Scopes</span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
          Subcircuit Architecture &amp; Live Schematics
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Inspect each module tab captured directly from CircuitVerse with zero wire collisions and full ownership mapping.
        </p>
      </div>

      {/* Tab Pill Switcher */}
      <div className="flex flex-wrap gap-2">
        {MODULES.map((m) => {
          const isAct = m.id === active.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                isAct
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-md'
                  : 'bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-50'
              }`}
            >
              {m.tab}
            </button>
          );
        })}
      </div>

      {/* Active Schematic Showcase Card */}
      <div className="card-3d p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7">
          <div className="rounded-2xl border-2 border-emerald-200 overflow-hidden bg-white shadow-md">
            <div className="px-4 py-2 bg-emerald-600 text-white flex items-center justify-between text-xs mono font-bold">
              <span>TAB: {active.tab}</span>
              <span>LIVE CIRCUITVERSE CAPTURE • 0 ERRORS</span>
            </div>
            <img
              src={`${baseUrl}${active.img}`}
              alt={`CircuitVerse schematic for ${active.tab}`}
              className="w-full h-auto block bg-white"
            />
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
            <UserCheck size={14} className="text-emerald-600" />
            {active.owner}
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">{active.role}</div>
            <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{active.tab}</h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">{active.purpose}</p>

          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <div className="text-[11px] font-extrabold uppercase text-emerald-900 mb-1">Characteristic Logic</div>
            <div className="mono text-xs font-bold text-emerald-800 break-words">{active.equation}</div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-slate-700 mb-2">
              <Cpu size={14} className="text-emerald-600" /> Interface Pins
            </div>
            <div className="flex flex-wrap gap-1.5">
              {active.signals.map((sig) => (
                <span key={sig} className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-xs font-semibold mono text-emerald-900">
                  {sig}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
