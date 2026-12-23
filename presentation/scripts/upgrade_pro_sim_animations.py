"""Add top-notch multi-stage step-by-step hardware simulation animations inside & under
the simulation on Slides 4-10 (both click-by-click mainSeq AND interactive button triggers),
while keeping ALL slide transitions and non-simulation slides (1-3, 11-15) strictly clean Fade In.
"""

import shutil
from pathlib import Path
from lxml import etree
from pptx import Presentation
import win32com.client

NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"
P = lambda tag: f"{{{NS_P}}}{tag}"


class TimingBuilder:
    def __init__(self, slide, trigger_button_spid: int | None = None):
        self.slide = slide
        self.trigger_button_spid = trigger_button_spid
        self.main_steps: list[list[dict]] = []      # Each step = list of parallel/staggered effects triggered on click
        self.auto_effects: list[dict] = []          # Plays automatically with slide entry
        self.trig_effects: list[dict] = []          # Plays when clicking ▶ Simulate button
        self.cid = 2
        self.grp = 0

    def _nx(self) -> str:
        v = str(self.cid)
        self.cid += 1
        return v

    def _emit_effect(self, parent_ch, ev: dict, node_type: str, grp_id: int):
        spid = str(ev["spid"])
        kind = ev["kind"]
        dur = str(ev.get("dur", 520))
        delay = str(ev.get("delay", 0))

        # Preserve Slide 6's existing raw animMotion/path XML when passed verbatim
        if kind == "raw_par":
            cloned = etree.fromstring(etree.tostring(ev["xml"]))
            c3 = cloned.find(P("cTn"))
            if c3 is not None:
                c3.set("nodeType", node_type)
                c3.set("grpId", str(grp_id))
                st = c3.find(P("stCondLst"))
                if st is not None:
                    cd = st.find(P("cond"))
                    if cd is not None:
                        cd.set("delay", delay)
            for ctn in cloned.findall(f".//{P('cTn')}"):
                ctn.set("id", self._nx())
            parent_ch.append(cloned)
            return

        preset_map = {
            "fade_in": ("entr", "10", "0"),
            "fade_out": ("exit", "10", "0"),
            "wipe_r": ("entr", "22", "8"),
            "zoom": ("entr", "23", "16"),
            "fly_b": ("entr", "2", "4"),
            "pulse": ("emph", "6", "0"),
            "motion": ("path", "1", "0"),
        }
        pcls, pid, psub = preset_map[kind]
        p3 = etree.SubElement(parent_ch, P("par"))
        c3 = etree.SubElement(
            p3, P("cTn"), id=self._nx(), presetID=pid, presetClass=pcls,
            presetSubtype=psub, fill="hold", grpId=str(grp_id), nodeType=node_type,
        )
        etree.SubElement(etree.SubElement(c3, P("stCondLst")), P("cond"), delay=delay)
        ct3 = etree.SubElement(c3, P("childTnLst"))

        def set_vis(vis_val="visible"):
            st = etree.SubElement(ct3, P("set"))
            bh = etree.SubElement(st, P("cBhvr"))
            c = etree.SubElement(bh, P("cTn"), id=self._nx(), dur="1", fill="hold")
            etree.SubElement(etree.SubElement(c, P("stCondLst")), P("cond"), delay="0")
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
            etree.SubElement(etree.SubElement(bh, P("attrNameLst")), P("attrName")).text = "style.visibility"
            etree.SubElement(etree.SubElement(st, P("to")), P("strVal"), val=vis_val)

        if kind == "fade_in":
            set_vis("visible")
            af = etree.SubElement(ct3, P("animEffect"), transition="in", filter="fade")
            bh = etree.SubElement(af, P("cBhvr"))
            etree.SubElement(bh, P("cTn"), id=self._nx(), dur=dur)
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
        elif kind == "fade_out":
            af = etree.SubElement(ct3, P("animEffect"), transition="out", filter="fade")
            bh = etree.SubElement(af, P("cBhvr"))
            etree.SubElement(bh, P("cTn"), id=self._nx(), dur=dur)
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
            set_vis("hidden")
        elif kind == "wipe_r":
            set_vis("visible")
            af = etree.SubElement(ct3, P("animEffect"), transition="in", filter="wipe(right)")
            bh = etree.SubElement(af, P("cBhvr"))
            etree.SubElement(bh, P("cTn"), id=self._nx(), dur=dur)
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
        elif kind == "zoom":
            set_vis("visible")
            af = etree.SubElement(ct3, P("animEffect"), transition="in", filter="fade")
            bhf = etree.SubElement(af, P("cBhvr"))
            etree.SubElement(bhf, P("cTn"), id=self._nx(), dur="220")
            etree.SubElement(etree.SubElement(bhf, P("tgtEl")), P("spTgt"), spid=spid)
            sc = etree.SubElement(ct3, P("animScale"))
            bh = etree.SubElement(sc, P("cBhvr"))
            etree.SubElement(bh, P("cTn"), id=self._nx(), dur=dur, decel="70000", fill="hold")
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
            etree.SubElement(sc, P("from"), x="55000", y="55000")
            etree.SubElement(sc, P("to"), x="100000", y="100000")
        elif kind == "fly_b":
            set_vis("visible")
            an = etree.SubElement(ct3, P("anim"), calcmode="lin", valueType="num")
            bh = etree.SubElement(an, P("cBhvr"), additive="base")
            etree.SubElement(bh, P("cTn"), id=self._nx(), dur=dur, decel="85000", fill="hold")
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
            etree.SubElement(etree.SubElement(bh, P("attrNameLst")), P("attrName")).text = "ppt_y"
            tl = etree.SubElement(an, P("tavLst"))
            for tm_v, val_s in [("0", "1+#ppt_h/2"), ("100000", "#ppt_y")]:
                tv = etree.SubElement(tl, P("tav"), tm=tm_v)
                etree.SubElement(etree.SubElement(tv, P("val")), P("strVal"), val=val_s)
        elif kind == "pulse":
            sc = etree.SubElement(ct3, P("animScale"))
            bh = etree.SubElement(sc, P("cBhvr"))
            attrs = {"id": self._nx(), "dur": dur, "autoRev": "1"}
            if ev.get("repeat"):
                attrs["repeatCount"] = str(ev["repeat"])
            etree.SubElement(bh, P("cTn"), **attrs)
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
            scale = str(ev.get("scale", 116000))
            etree.SubElement(sc, P("by"), x=scale, y=scale)
        elif kind == "motion":
            mo = etree.SubElement(
                ct3, P("animMotion"), origin="layout", path=ev["path"],
                pathEditMode="relative", rAng="0", ptsTypes="AA",
            )
            bh = etree.SubElement(mo, P("cBhvr"))
            etree.SubElement(bh, P("cTn"), id=self._nx(), dur=dur, accel="20000", decel="35000", fill="hold")
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
            al = etree.SubElement(bh, P("attrNameLst"))
            etree.SubElement(al, P("attrName")).text = "ppt_x"
            etree.SubElement(al, P("attrName")).text = "ppt_y"

    def write(self):
        sld = self.slide._element
        for old in sld.findall(P("timing")):
            sld.remove(old)

        tm = etree.Element(P("timing"), nsmap={"p": NS_P})
        tn = etree.SubElement(tm, P("tnLst"))
        p_root = etree.SubElement(tn, P("par"))
        c_root = etree.SubElement(p_root, P("cTn"), id="1", dur="indefinite", restart="never", nodeType="tmRoot")
        root_ch = etree.SubElement(c_root, P("childTnLst"))

        seq_m = etree.SubElement(root_ch, P("seq"), concurrent="1", nextAc="seek")
        cm = etree.SubElement(seq_m, P("cTn"), id=self._nx(), dur="indefinite", nodeType="mainSeq")
        m_ch = etree.SubElement(cm, P("childTnLst"))

        def add_block(events, is_click=False):
            if not events:
                return
            p1 = etree.SubElement(m_ch, P("par"))
            c1 = etree.SubElement(p1, P("cTn"), id=self._nx(), fill="hold")
            etree.SubElement(etree.SubElement(c1, P("stCondLst")), P("cond"), delay="indefinite" if is_click else "0")
            p2 = etree.SubElement(etree.SubElement(c1, P("childTnLst")), P("par"))
            c2 = etree.SubElement(p2, P("cTn"), id=self._nx(), fill="hold")
            etree.SubElement(etree.SubElement(c2, P("stCondLst")), P("cond"), delay="0")
            ch2 = etree.SubElement(c2, P("childTnLst"))
            for j, ev in enumerate(events):
                nt = ("clickEffect" if j == 0 else ev.get("node", "withEffect")) if is_click else ev.get("node", "withEffect")
                self.grp += 1
                self._emit_effect(ch2, ev, nt, self.grp)

        if self.auto_effects:
            add_block(self.auto_effects, is_click=False)
        for step_evs in self.main_steps:
            add_block(step_evs, is_click=True)

        for tag, evn in [("prevCondLst", "onPrev"), ("nextCondLst", "onNext")]:
            c = etree.SubElement(etree.SubElement(seq_m, P(tag)), P("cond"), evt=evn, delay="0")
            etree.SubElement(etree.SubElement(c, P("tgtEl")), P("sldTgt"))

        if self.trigger_button_spid and self.trig_effects:
            bsp = str(self.trigger_button_spid)
            st = etree.SubElement(root_ch, P("seq"), concurrent="1", nextAc="seek")
            ct = etree.SubElement(st, P("cTn"), id=self._nx(), restart="whenNotActive", fill="hold", evtFilter="cancelBubble", nodeType="interactiveSeq")
            cs = etree.SubElement(etree.SubElement(ct, P("stCondLst")), P("cond"), evt="onClick", delay="0")
            etree.SubElement(etree.SubElement(cs, P("tgtEl")), P("spTgt"), spid=bsp)
            t_ch = etree.SubElement(ct, P("childTnLst"))
            p1 = etree.SubElement(t_ch, P("par"))
            c1 = etree.SubElement(p1, P("cTn"), id=self._nx(), fill="hold")
            etree.SubElement(etree.SubElement(c1, P("stCondLst")), P("cond"), delay="0")
            p2 = etree.SubElement(etree.SubElement(c1, P("childTnLst")), P("par"))
            c2 = etree.SubElement(p2, P("cTn"), id=self._nx(), fill="hold")
            etree.SubElement(etree.SubElement(c2, P("stCondLst")), P("cond"), delay="0")
            ch2 = etree.SubElement(c2, P("childTnLst"))
            for j, ev in enumerate(self.trig_effects):
                nt = "clickEffect" if j == 0 else ev.get("node", "withEffect")
                self.grp += 1
                self._emit_effect(ch2, ev, nt, self.grp)
            cn = etree.SubElement(etree.SubElement(st, P("nextCondLst")), P("cond"), evt="onClick", delay="0")
            etree.SubElement(etree.SubElement(cn, P("tgtEl")), P("spTgt"), spid=bsp)

        sld.append(tm)


def build_pro_sim_timings(src_pptx: Path, out_ws: Path, out_dl: Path):
    prs = Presentation(str(src_pptx))

    # --------------------------------------------------------------------------
    # Slide 4: Main 2D Sim (Steps 1-2: Inputs & Peeking)
    # --------------------------------------------------------------------------
    tb = TimingBuilder(prs.slides[3], trigger_button_spid=11)
    tb.auto_effects = [{"spid": 93, "kind": "pulse", "dur": 520, "repeat": "2000"}]
    tb.main_steps = [
        # Step 1: Under-sim Step 1 banner wipes in + S[1:0]/F[1:0] pulse + dashed wires wipe + spotlight #1 + orb hops
        [
            {"spid": 99, "kind": "wipe_r", "dur": 420},
            {"spid": 98, "kind": "zoom", "dur": 380, "delay": 40},
            {"spid": 20, "kind": "pulse", "dur": 460, "delay": 80, "scale": 122000},
            {"spid": 22, "kind": "pulse", "dur": 460, "delay": 140, "scale": 122000},
            {"spid": 33, "kind": "wipe_r", "dur": 320, "delay": 120},
            {"spid": 34, "kind": "wipe_r", "dur": 320, "delay": 200},
            {"spid": 36, "kind": "wipe_r", "dur": 350, "delay": 220},
            {"spid": 93, "kind": "motion", "dur": 680, "delay": 150, "path": "M 0 0 L 0.05 0 E"},
        ],
        # Step 2: Previous Step 1 fades cleanly, Step 2 banner wipes in, Feedback & Clock cards pulse + orb enters Feedback
        [
            {"spid": 99, "kind": "fade_out", "dur": 200},
            {"spid": 98, "kind": "fade_out", "dur": 200},
            {"spid": 1113, "kind": "wipe_r", "dur": 420, "delay": 100},
            {"spid": 1112, "kind": "zoom", "dur": 380, "delay": 120},
            {"spid": 38, "kind": "pulse", "dur": 520, "delay": 180, "scale": 112000},
            {"spid": 41, "kind": "pulse", "dur": 520, "delay": 260, "scale": 112000},
            {"spid": 93, "kind": "motion", "dur": 700, "delay": 160, "path": "M 0.05 0 L 0.16 0 E"},
        ],
        # Step 3: Bridge wires wipe + Upper/Lower 4-bit boxes ripple pulse + orb hops across cascade bridge
        [
            {"spid": 1113, "kind": "fade_out", "dur": 200},
            {"spid": 1112, "kind": "fade_out", "dur": 200},
            {"spid": 1127, "kind": "wipe_r", "dur": 420, "delay": 100},
            {"spid": 1126, "kind": "zoom", "dur": 380, "delay": 120},
            {"spid": 50, "kind": "wipe_r", "dur": 260, "delay": 150},
            {"spid": 52, "kind": "wipe_r", "dur": 340, "delay": 240},
            {"spid": 44, "kind": "pulse", "dur": 520, "delay": 180, "scale": 112000},
            {"spid": 47, "kind": "pulse", "dur": 520, "delay": 320, "scale": 112000},
            {"spid": 93, "kind": "motion", "dur": 780, "delay": 160, "path": "M 0.16 0 C 0.22 -0.06 0.25 0.06 0.26 0.05 E"},
        ],
        # Step 4: Status Analyzer & Dual Hex A5 pulse while Step 4 card appears under simulation
        [
            {"spid": 1127, "kind": "fade_out", "dur": 200},
            {"spid": 1126, "kind": "fade_out", "dur": 200},
            {"spid": 1141, "kind": "wipe_r", "dur": 420, "delay": 100},
            {"spid": 1140, "kind": "zoom", "dur": 380, "delay": 120},
            {"spid": 55, "kind": "pulse", "dur": 480, "delay": 180, "scale": 112000},
            {"spid": 63, "kind": "pulse", "dur": 480, "delay": 280, "scale": 114000},
            {"spid": 72, "kind": "pulse", "dur": 480, "delay": 360, "scale": 114000},
            {"spid": 89, "kind": "pulse", "dur": 480, "delay": 420, "scale": 128000},
        ],
    ]
    tb.trig_effects = [
        {"spid": 93, "kind": "motion", "dur": 950, "path": "M 0 0 L 0.42 0 E"},
        {"spid": 38, "kind": "pulse", "dur": 450, "delay": 250, "scale": 112000},
        {"spid": 44, "kind": "pulse", "dur": 450, "delay": 480, "scale": 112000},
        {"spid": 47, "kind": "pulse", "dur": 450, "delay": 600, "scale": 112000},
        {"spid": 55, "kind": "pulse", "dur": 450, "delay": 780, "scale": 112000},
    ]
    tb.write()

    # --------------------------------------------------------------------------
    # Slide 5: Main 2D Sim (Steps 3-4: Clock Locks 0xA5 -> 0xD2)
    # --------------------------------------------------------------------------
    tb = TimingBuilder(prs.slides[4], trigger_button_spid=11)
    tb.auto_effects = [{"spid": 93, "kind": "pulse", "dur": 520, "repeat": "2000"}]
    tb.main_steps = [
        [
            {"spid": 99, "kind": "wipe_r", "dur": 420},
            {"spid": 98, "kind": "zoom", "dur": 380, "delay": 40},
            {"spid": 28, "kind": "pulse", "dur": 500, "delay": 100, "scale": 128000},
            {"spid": 37, "kind": "wipe_r", "dur": 360, "delay": 140},
            {"spid": 41, "kind": "pulse", "dur": 520, "delay": 240, "scale": 114000},
        ],
        [
            {"spid": 99, "kind": "fade_out", "dur": 200},
            {"spid": 98, "kind": "fade_out", "dur": 200},
            {"spid": 1113, "kind": "wipe_r", "dur": 420, "delay": 100},
            {"spid": 1112, "kind": "zoom", "dur": 380, "delay": 120},
            {"spid": 50, "kind": "wipe_r", "dur": 260, "delay": 150},
            {"spid": 52, "kind": "wipe_r", "dur": 320, "delay": 220},
            {"spid": 44, "kind": "pulse", "dur": 540, "delay": 200, "scale": 114000},
            {"spid": 47, "kind": "pulse", "dur": 540, "delay": 320, "scale": 114000},
        ],
        [
            {"spid": 1113, "kind": "fade_out", "dur": 200},
            {"spid": 1112, "kind": "fade_out", "dur": 200},
            {"spid": 1127, "kind": "wipe_r", "dur": 420, "delay": 100},
            {"spid": 1126, "kind": "zoom", "dur": 380, "delay": 120},
            {"spid": 62, "kind": "wipe_r", "dur": 380, "delay": 150},
            {"spid": 60, "kind": "pulse", "dur": 540, "delay": 300, "scale": 118000},
        ],
        [
            {"spid": 1127, "kind": "fade_out", "dur": 200},
            {"spid": 1126, "kind": "fade_out", "dur": 200},
            {"spid": 1141, "kind": "wipe_r", "dur": 420, "delay": 100},
            {"spid": 1140, "kind": "zoom", "dur": 380, "delay": 120},
            {"spid": 58, "kind": "wipe_r", "dur": 300, "delay": 140},
            {"spid": 59, "kind": "wipe_r", "dur": 300, "delay": 160},
            {"spid": 55, "kind": "pulse", "dur": 480, "delay": 220, "scale": 112000},
            {"spid": 63, "kind": "pulse", "dur": 520, "delay": 320, "scale": 116000},
            {"spid": 72, "kind": "pulse", "dur": 520, "delay": 400, "scale": 116000},
            {"spid": 89, "kind": "pulse", "dur": 520, "delay": 460, "scale": 128000},
        ],
    ]
    tb.trig_effects = [
        {"spid": 93, "kind": "motion", "dur": 900, "path": "M -0.25 0 L 0 0 E"},
        {"spid": 44, "kind": "pulse", "dur": 460, "delay": 220, "scale": 114000},
        {"spid": 47, "kind": "pulse", "dur": 460, "delay": 320, "scale": 114000},
        {"spid": 55, "kind": "pulse", "dur": 460, "delay": 520, "scale": 114000},
        {"spid": 63, "kind": "pulse", "dur": 460, "delay": 680, "scale": 116000},
        {"spid": 72, "kind": "pulse", "dur": 460, "delay": 760, "scale": 116000},
    ]
    tb.write()

    # --------------------------------------------------------------------------
    # Slide 6: Watch the Bits Move (Preserve exact bit motion paths + smooth Wipe/Fade Step banners)
    # --------------------------------------------------------------------------
    s6 = prs.slides[5]
    tm6 = s6._element.find(P("timing"))
    # Capture raw <p:par> nodes for the 8 bit motion paths (presetID="42") so their exact geometry stays untouched!
    bit_path_pars = [c.getparent() for c in tm6.findall(f".//{P('cTn')}[@presetClass='path']")]
    tb = TimingBuilder(s6)
    tb.main_steps = [
        [
            {"spid": 36, "kind": "wipe_r", "dur": 400},
            {"spid": 31, "kind": "pulse", "dur": 480, "delay": 100, "scale": 112000},
            {"spid": 30, "kind": "pulse", "dur": 520, "delay": 150, "repeat": "2000", "scale": 114000},
        ],
        [
            {"spid": 36, "kind": "fade_out", "dur": 180},
            {"spid": 1008, "kind": "wipe_r", "dur": 400, "delay": 80},
            *[{"spid": 0, "kind": "raw_par", "xml": p, "delay": 120 + idx * 45} for idx, p in enumerate(bit_path_pars)],
        ],
        [
            {"spid": 1008, "kind": "fade_out", "dur": 180},
            {"spid": 1037, "kind": "wipe_r", "dur": 400, "delay": 80},
            {"spid": 32, "kind": "fade_in", "dur": 420, "delay": 140},
            {"spid": 32, "kind": "pulse", "dur": 520, "delay": 420, "scale": 114000},
        ],
    ]
    tb.write()

    # --------------------------------------------------------------------------
    # Slide 7: 3D Silicon Hardware Board
    # --------------------------------------------------------------------------
    tb = TimingBuilder(prs.slides[6], trigger_button_spid=12)
    tb.auto_effects = [{"spid": sp, "kind": "zoom", "dur": 380, "delay": i * 45} for i, sp in enumerate(range(21, 29))]
    tb.main_steps = [
        [
            {"spid": 51, "kind": "wipe_r", "dur": 400},
            {"spid": 50, "kind": "zoom", "dur": 360, "delay": 40},
            *[{"spid": sp, "kind": "pulse", "dur": 420, "delay": 120 + k * 70, "scale": 114000} for k, sp in enumerate([21, 22, 23, 24])],
        ],
        [
            {"spid": 51, "kind": "fade_out", "dur": 180},
            {"spid": 50, "kind": "fade_out", "dur": 180},
            {"spid": 1113, "kind": "wipe_r", "dur": 400, "delay": 80},
            {"spid": 1112, "kind": "zoom", "dur": 360, "delay": 100},
            *[{"spid": sp, "kind": "pulse", "dur": 420, "delay": 160 + k * 70, "scale": 114000} for k, sp in enumerate([25, 26, 27, 28])],
        ],
        [
            {"spid": 1113, "kind": "fade_out", "dur": 180},
            {"spid": 1112, "kind": "fade_out", "dur": 180},
            {"spid": 1127, "kind": "wipe_r", "dur": 400, "delay": 80},
            {"spid": 1126, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": 29, "kind": "wipe_r", "dur": 600, "delay": 140},
            {"spid": 30, "kind": "motion", "dur": 920, "delay": 140, "path": "M 0 0 L 0.78 0 E"},
        ],
        [
            {"spid": 1127, "kind": "fade_out", "dur": 180},
            {"spid": 1126, "kind": "fade_out", "dur": 180},
            {"spid": 1141, "kind": "wipe_r", "dur": 400, "delay": 80},
            {"spid": 1140, "kind": "zoom", "dur": 360, "delay": 100},
            *[{"spid": sp, "kind": "pulse", "dur": 520, "delay": 180 + k * 70, "scale": 118000} for k, sp in enumerate([21, 22, 24, 27])],
        ],
    ]
    tb.trig_effects = [
        {"spid": 30, "kind": "motion", "dur": 900, "path": "M 0 0 L 0.78 0 E"},
        *[{"spid": sp, "kind": "pulse", "dur": 480, "delay": 250 + k * 75, "scale": 118000} for k, sp in enumerate([21, 22, 24, 27])],
    ]
    tb.write()

    # --------------------------------------------------------------------------
    # Slide 8: UsrBitCell & Usr4BitSlice
    # --------------------------------------------------------------------------
    tb = TimingBuilder(prs.slides[7], trigger_button_spid=12)
    tb.auto_effects = [
        {"spid": 42, "kind": "pulse", "dur": 480},
        {"spid": 71, "kind": "pulse", "dur": 480},
    ]
    tb.main_steps = [
        [
            {"spid": 79, "kind": "wipe_r", "dur": 400},
            {"spid": 78, "kind": "zoom", "dur": 360, "delay": 40},
            {"spid": 22, "kind": "wipe_r", "dur": 340, "delay": 100},
            {"spid": 31, "kind": "wipe_r", "dur": 340, "delay": 150},
            {"spid": 42, "kind": "motion", "dur": 550, "delay": 140, "path": "M 0 0 L 0.06 0 E"},
        ],
        [
            {"spid": 79, "kind": "fade_out", "dur": 180},
            {"spid": 78, "kind": "fade_out", "dur": 180},
            {"spid": 1113, "kind": "wipe_r", "dur": 400, "delay": 80},
            {"spid": 1112, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": 32, "kind": "pulse", "dur": 520, "delay": 160, "scale": 115000},
            {"spid": 33, "kind": "wipe_r", "dur": 340, "delay": 240},
            {"spid": 42, "kind": "motion", "dur": 600, "delay": 180, "path": "M 0.06 0 L 0.14 0 E"},
        ],
        [
            {"spid": 1113, "kind": "fade_out", "dur": 180},
            {"spid": 1112, "kind": "fade_out", "dur": 180},
            {"spid": 1127, "kind": "wipe_r", "dur": 400, "delay": 80},
            {"spid": 1126, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": 34, "kind": "pulse", "dur": 520, "delay": 180, "scale": 114000},
            {"spid": 37, "kind": "wipe_r", "dur": 320, "delay": 260},
            {"spid": 38, "kind": "pulse", "dur": 520, "delay": 340, "scale": 124000},
            {"spid": 42, "kind": "motion", "dur": 650, "delay": 180, "path": "M 0.14 0 L 0.25 0 E"},
        ],
        [
            {"spid": 1127, "kind": "fade_out", "dur": 180},
            {"spid": 1126, "kind": "fade_out", "dur": 180},
            {"spid": 1141, "kind": "wipe_r", "dur": 400, "delay": 80},
            {"spid": 1140, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": 71, "kind": "motion", "dur": 850, "delay": 120, "path": "M 0 0 L 0.22 0 E"},
            *[{"spid": sp, "kind": "pulse", "dur": 440, "delay": 180 + k * 90, "scale": 114000} for k, sp in enumerate([52, 56, 60, 64])],
            {"spid": 67, "kind": "pulse", "dur": 480, "delay": 520, "scale": 118000},
        ],
    ]
    tb.trig_effects = [
        {"spid": 42, "kind": "motion", "dur": 780, "path": "M 0 0 L 0.24 0 E"},
        {"spid": 71, "kind": "motion", "dur": 780, "path": "M 0 0 L 0.22 0 E"},
        *[{"spid": sp, "kind": "pulse", "dur": 440, "delay": 240 + k * 75, "scale": 114000} for k, sp in enumerate([32, 34, 52, 56, 60, 64])],
    ]
    tb.write()

    # --------------------------------------------------------------------------
    # Slide 9: ShiftFeedbackUnit
    # --------------------------------------------------------------------------
    tb = TimingBuilder(prs.slides[8], trigger_button_spid=12)
    tb.auto_effects = [{"spid": 48, "kind": "pulse", "dur": 480}]
    tb.main_steps = [
        [
            {"spid": 54, "kind": "wipe_r", "dur": 400},
            {"spid": 53, "kind": "zoom", "dur": 360, "delay": 40},
            {"spid": 28, "kind": "wipe_r", "dur": 360, "delay": 120},
            {"spid": 31, "kind": "wipe_r", "dur": 360, "delay": 160},
            {"spid": 48, "kind": "motion", "dur": 550, "delay": 140, "path": "M 0 0 L 0.12 0 E"},
        ],
        [
            {"spid": 54, "kind": "fade_out", "dur": 180},
            {"spid": 53, "kind": "fade_out", "dur": 180},
            {"spid": 1113, "kind": "wipe_r", "dur": 400, "delay": 80},
            {"spid": 1112, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": 35, "kind": "pulse", "dur": 500, "delay": 160, "scale": 115000},
            {"spid": 36, "kind": "pulse", "dur": 500, "delay": 240, "scale": 115000},
            {"spid": 48, "kind": "motion", "dur": 620, "delay": 180, "path": "M 0.12 0 L 0.25 0 E"},
        ],
        [
            {"spid": 1113, "kind": "fade_out", "dur": 180},
            {"spid": 1112, "kind": "fade_out", "dur": 180},
            {"spid": 1127, "kind": "wipe_r", "dur": 400, "delay": 80},
            {"spid": 1126, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": 39, "kind": "pulse", "dur": 520, "delay": 160, "scale": 112000},
            {"spid": 42, "kind": "wipe_r", "dur": 340, "delay": 240},
            {"spid": 43, "kind": "wipe_r", "dur": 340, "delay": 280},
            {"spid": 48, "kind": "motion", "dur": 700, "delay": 180, "path": "M 0.25 0 L 0.54 0 E"},
        ],
        [
            {"spid": 1127, "kind": "fade_out", "dur": 180},
            {"spid": 1126, "kind": "fade_out", "dur": 180},
            {"spid": 1141, "kind": "wipe_r", "dur": 400, "delay": 80},
            {"spid": 1140, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": 44, "kind": "pulse", "dur": 520, "delay": 180, "scale": 125000},
            {"spid": 46, "kind": "pulse", "dur": 520, "delay": 280, "scale": 125000},
        ],
    ]
    tb.trig_effects = [
        {"spid": 48, "kind": "motion", "dur": 880, "path": "M 0 0 L 0.55 0 E"},
        {"spid": 35, "kind": "pulse", "dur": 460, "delay": 260, "scale": 114000},
        {"spid": 36, "kind": "pulse", "dur": 460, "delay": 340, "scale": 114000},
        {"spid": 39, "kind": "pulse", "dur": 460, "delay": 540, "scale": 112000},
    ]
    tb.write()

    # --------------------------------------------------------------------------
    # Slide 10: StatusFlagUnit & ClockAndModeUnit (ANSI Logic Gates!)
    # --------------------------------------------------------------------------
    tb = TimingBuilder(prs.slides[9], trigger_button_spid=12)
    tb.auto_effects = [
        {"spid": 51, "kind": "pulse", "dur": 480},
        {"spid": 110, "kind": "pulse", "dur": 480},
    ]
    tb.main_steps = [
        [
            {"spid": 118, "kind": "wipe_r", "dur": 380},
            {"spid": 117, "kind": "zoom", "dur": 350, "delay": 40},
            {"spid": 28, "kind": "wipe_r", "dur": 280, "delay": 100},
            {"spid": 33, "kind": "pulse", "dur": 500, "delay": 180, "scale": 118000},
            {"spid": 39, "kind": "pulse", "dur": 460, "delay": 280, "scale": 124000},
            {"spid": 51, "kind": "motion", "dur": 520, "delay": 120, "path": "M 0 0 L 0.08 0 E"},
        ],
        [
            {"spid": 118, "kind": "fade_out", "dur": 160},
            {"spid": 117, "kind": "fade_out", "dur": 160},
            {"spid": 1113, "kind": "wipe_r", "dur": 380, "delay": 60},
            {"spid": 1112, "kind": "zoom", "dur": 350, "delay": 80},
            {"spid": 30, "kind": "wipe_r", "dur": 280, "delay": 120},
            {"spid": 36, "kind": "pulse", "dur": 500, "delay": 180, "scale": 118000},
            {"spid": 43, "kind": "pulse", "dur": 460, "delay": 280, "scale": 124000},
            {"spid": 51, "kind": "motion", "dur": 520, "delay": 120, "path": "M 0 0.04 L 0.08 0.11 E"},
        ],
        [
            {"spid": 1113, "kind": "fade_out", "dur": 160},
            {"spid": 1112, "kind": "fade_out", "dur": 160},
            {"spid": 1127, "kind": "wipe_r", "dur": 380, "delay": 60},
            {"spid": 1126, "kind": "zoom", "dur": 350, "delay": 80},
            {"spid": 32, "kind": "wipe_r", "dur": 440, "delay": 120},
            {"spid": 47, "kind": "pulse", "dur": 540, "delay": 300, "scale": 128000},
            {"spid": 49, "kind": "pulse", "dur": 540, "delay": 360, "scale": 122000},
        ],
        [
            {"spid": 1127, "kind": "fade_out", "dur": 160},
            {"spid": 1126, "kind": "fade_out", "dur": 160},
            {"spid": 1141, "kind": "wipe_r", "dur": 380, "delay": 60},
            {"spid": 1140, "kind": "zoom", "dur": 350, "delay": 80},
            {"spid": 62, "kind": "pulse", "dur": 480, "delay": 160, "scale": 116000},
            {"spid": 64, "kind": "pulse", "dur": 480, "delay": 260, "scale": 116000},
            {"spid": 66, "kind": "pulse", "dur": 480, "delay": 340, "scale": 122000},
        ],
        [
            {"spid": 1141, "kind": "fade_out", "dur": 160},
            {"spid": 1140, "kind": "fade_out", "dur": 160},
            {"spid": 1155, "kind": "wipe_r", "dur": 380, "delay": 60},
            {"spid": 1154, "kind": "zoom", "dur": 350, "delay": 80},
            {"spid": 110, "kind": "motion", "dur": 780, "delay": 100, "path": "M 0 0 L 0.22 0 E"},
            {"spid": 89, "kind": "wipe_r", "dur": 260, "delay": 160},
            {"spid": 90, "kind": "pulse", "dur": 520, "delay": 240, "scale": 118000},
            {"spid": 91, "kind": "wipe_r", "dur": 340, "delay": 340},
            {"spid": 92, "kind": "pulse", "dur": 540, "delay": 460, "scale": 128000},
            {"spid": 94, "kind": "pulse", "dur": 540, "delay": 520, "scale": 122000},
        ],
    ]
    tb.trig_effects = [
        {"spid": 51, "kind": "motion", "dur": 780, "path": "M 0 0 L 0.16 0 E"},
        {"spid": 110, "kind": "motion", "dur": 780, "path": "M 0 0 L 0.22 0 E"},
        {"spid": 33, "kind": "pulse", "dur": 460, "delay": 260, "scale": 116000},
        {"spid": 36, "kind": "pulse", "dur": 460, "delay": 340, "scale": 116000},
        {"spid": 90, "kind": "pulse", "dur": 460, "delay": 440, "scale": 116000},
    ]
    tb.write()

    out_ws.parent.mkdir(parents=True, exist_ok=True)
    prs.save(str(out_ws))
    shutil.copy2(out_ws, out_dl)
    print(f"Saved Pro Simulation + Clean Fade PPTX: {out_ws} ({out_ws.stat().st_size} bytes)")


def verify_com(pptx_path: Path):
    pp = win32com.client.Dispatch("PowerPoint.Application")
    pres = pp.Presentations.Open(str(pptx_path), WithWindow=False)
    for i in range(1, pres.Slides.Count + 1):
        sl = pres.Slides(i)
        tl = sl.TimeLine
        iq = tl.InteractiveSequences.Count
        ie = sum(tl.InteractiveSequences(k).Count for k in range(1, iq + 1)) if iq else 0
        print(f"Slide {i:02d}: effect={int(sl.SlideShowTransition.EntryEffect)} links={int(sl.Hyperlinks.Count)} main={int(tl.MainSequence.Count)} trig={iq}({ie})")
    pres.Close()
    pp.Quit()


if __name__ == "__main__":
    src = Path(r"c:\Users\ISRAR HUSSAIN\OneDrive\Documents\scam\COA_Project_8Bit_USR_Clean_Fade.pptx")
    out_ws = Path(r"c:\Users\ISRAR HUSSAIN\OneDrive\Documents\scam\COA_Project_8Bit_USR_ProSim_Fade.pptx")
    out_dl = Path(r"C:\Users\ISRAR HUSSAIN\Downloads\COA_8Bit_USR_ProSim_Fade.pptx")
    build_pro_sim_timings(src, out_ws, out_dl)
    verify_com(out_ws)
