import React from 'react';
import { BookOpen, ArrowRightLeft, Calculator, Sparkles } from 'lucide-react';
import { buildKidFriendlyStory } from '../data/usrLogic';

/**
 * Shared Zero-Knowledge "Explain Like I'm 5" Story Panel + "Where Each Box Gets Its Value"
 * + "How Binary Converts to Hex (8, 4, 2, 1)" displayed in BOTH 2D and 3D modes!
 */
export default function StoryExplainer({ q, beforeQ, d, s, f, extSR, extSL, clr, microStep }) {
  const story = buildKidFriendlyStory({ q, beforeQ, d, s, f, extSR, extSL, clr, microStep });

  return (
    <div className="rounded-2xl border-2 border-emerald-300 bg-white shadow-sm overflow-hidden">
      {/* Top Story Banner */}
      <div className="px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-extrabold text-sm">
          <BookOpen size={17} />
          <span>{story.headline}</span>
        </div>
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/20 mono">
          {microStep === 0 ? 'START' : `STEP ${microStep} OF 4`}
        </span>
      </div>

      <div className="p-4 space-y-4">
        {/* 3 Super-Simple Plain-English Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-xl p-3 bg-emerald-50/70 border border-emerald-200">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 uppercase mb-1">
              <Sparkles size={13} className="text-emerald-600" /> What Is Happening?
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{story.simpleWhy}</p>
          </div>

          <div className="rounded-xl p-3 bg-emerald-50/70 border border-emerald-200">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 uppercase mb-1">
              <ArrowRightLeft size={13} className="text-emerald-600" /> Where Are Values Going?
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{story.whereGoing}</p>
          </div>

          <div className="rounded-xl p-3 bg-emerald-50/70 border border-emerald-200">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 uppercase mb-1">
              <Calculator size={13} className="text-emerald-600" /> How It Converts &amp; Scores
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{story.howConverting}</p>
          </div>
        </div>

        {/* Visual Per-Box "Where Did Each Box Get Its Value?" Tracker */}
        <div className="rounded-xl border border-emerald-200 bg-[#f8fdfa] p-3">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900 mb-2">
            Box-by-Box Journey (See What Each of the 8 Toy Boxes Does!)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {story.boxMoves.map((bm) => (
              <div
                key={bm.bitNum}
                className={`rounded-lg p-2 border text-center ${
                  bm.nextV === 1
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="text-[10px] font-extrabold mono text-emerald-900">Box {bm.bitNum}</div>
                <div className="text-xs font-extrabold mono mt-0.5 text-slate-900">
                  {bm.oldV} &rarr; <span className="text-emerald-600">{bm.nextV}</span>
                </div>
                <div className="text-[10px] text-slate-600 mt-1 leading-tight">{bm.fromWho}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Simple 8-4-2-1 Binary -> Hex Converter Explainer */}
        <div className="rounded-xl border border-emerald-200 bg-white p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900">
              How 8 Boxes Turn Into 2 Hex Letters (Add the "ON" Weights: 8, 4, 2, 1!)
            </div>
            <div className="text-xs text-slate-700 mono">
              <div><strong>Left 4 Boxes (Q7..Q4):</strong> {story.hexConversion.leftFormula}</div>
              <div><strong>Right 4 Boxes (Q3..Q0):</strong> {story.hexConversion.rightFormula}</div>
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-extrabold mono text-xs shrink-0 text-center">
            {story.hexConversion.combined}
          </div>
        </div>
      </div>
    </div>
  );
}
