"""Simple, Zero-Knowledge Interactive 14-Slide CircuitVerse PPTX Builder.

Strict adherence to user instructions:
- Clean CircuitVerse-style Green & White UI (uncluttered, zero stacked toolbars)
- Beginner-friendly plain-English explanations ("zero prior knowledge")
- 14 slides total (within 10-15 slide range)
- Slide 1: ONLY Project Name + Learning Group 4 (LG-4) Members
- Covers all 6 CircuitVerse simulations, 2D Morph steps, optional 3D view,
  ANSI logic gates, TC-1..TC-8 tests, truth tables, real screenshots,
  real-world applications/limitations, and website + future features.
"""

import json
from pathlib import Path
from lxml import etree
from PIL import Image, ImageDraw, ImageFilter
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt
import win32com.client

# ==============================================================================
# Clean Green & White Website Palette
# ==============================================================================
BG_PAGE = RGBColor(0xF7, 0xFC, 0xF9)
BG_MINT_SOFT = RGBColor(0xEC, 0xFD, 0xF5)
BG_MINT_TINT = RGBColor(0xD1, 0xFA, 0xE5)
BORDER_SOFT = RGBColor(0xBB, 0xF7, 0xD0)
BORDER_MED = RGBColor(0xA7, 0xF3, 0xD0)
BORDER_SLATE = RGBColor(0xCB, 0xD5, 0xE1)
EMERALD = RGBColor(0x05, 0x96, 0x69)
EMERALD_BRIGHT = RGBColor(0x10, 0xB9, 0x81)
EMERALD_DEEP = RGBColor(0x06, 0x4E, 0x3B)
EMERALD_DARK = RGBColor(0x04, 0x78, 0x57)
TEXT_MAIN = RGBColor(0x0F, 0x17, 0x2A)
TEXT_MUTED = RGBColor(0x47, 0x55, 0x69)
TEXT_SUB = RGBColor(0x64, 0x74, 0x8B)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
SLATE_WIRE = RGBColor(0x94, 0xA3, 0xB8)
BLUE_OUT = RGBColor(0x25, 0x63, 0xEB)
BLUE_DARK = RGBColor(0x1E, 0x40, 0xAF)

CIRCUITVERSE_URL = "https://circuitverse.org/users/491924/projects/8-bit-bidirectional-universal-shift-register-system"
VERCEL_URL = "https://8-bit-bidirectional-universal-shift-register-system.vercel.app/"
GITHUB_URL = "https://github.com/syedisrarhussain976-lgtm/8-bit-bidirectional-universal-shift-register-system"

NS_A = "http://schemas.openxmlformats.org/drawingml/2006/main"
NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS_MC = "http://schemas.openxmlformats.org/markup-compatibility/2006"
NS_P14 = "http://schemas.microsoft.com/office/powerpoint/2010/main"
NS_P159 = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"

def P(tag): return f"{{{NS_P}}}{tag}"
def A(tag): return f"{{{NS_A}}}{tag}"


def render_clean_bg_plates(out_dir: Path):
    out_dir.mkdir(parents=True, exist_ok=True)
    W, H = 1920, 1080
    plates = {}
    for fname, grid in [("bg_simple_clean.png", False), ("bg_simple_grid.png", True)]:
        im = Image.new("RGBA", (W, H), (247, 252, 249, 255))
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        for cx, cy, r, col, peak in [
            (220, 130, 620, (16, 185, 129), 30),
            (1700, 930, 680, (52, 211, 153), 26),
        ]:
            for step in range(24, 0, -1):
                rad = int(r * step / 24)
                alpha = int(peak * (1 - step / 26) ** 1.4)
                od.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=(*col, alpha))
        ov = ov.filter(ImageFilter.GaussianBlur(44))
        im = Image.alpha_composite(im, ov)

        if grid:
            gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            gd = ImageDraw.Draw(gl)
            for gx in range(0, W, 40):
                gd.line([(gx, 0), (gx, H)], fill=(16, 185, 129, 14), width=1)
            for gy in range(0, H, 40):
                gd.line([(0, gy), (W, gy)], fill=(16, 185, 129, 14), width=1)
            im = Image.alpha_composite(im, gl)

        p = out_dir / fname
        im.convert("RGB").save(p, optimize=True)
        plates[fname] = p
    return plates


def apply_3d_soft(shape, extrude_pt=4.0, extrude_hex="D1FAE5", glow_hex=None, camera="orthographicFront", rot_x=None):
    spPr = shape._element.spPr
    for tag in ("effectLst", "scene3d", "sp3d"):
        old = spPr.find(A(tag))
        if old is not None:
            spPr.remove(old)

    eff = etree.SubElement(spPr, A("effectLst"))
    if glow_hex:
        gl = etree.SubElement(eff, A("glow"), rad=str(int(5 * 12700)))
        sc = etree.SubElement(gl, A("srgbClr"), val=glow_hex)
        etree.SubElement(sc, A("alpha"), val="30000")
    os_el = etree.SubElement(eff, A("outerShdw"), blurRad=str(int(9 * 12700)), dist=str(int(3 * 12700)), dir="5400000", rotWithShape="0")
    clr = etree.SubElement(os_el, A("srgbClr"), val="064E3B")
    etree.SubElement(clr, A("alpha"), val="18000")

    sc3d = etree.SubElement(spPr, A("scene3d"))
    cam = etree.SubElement(sc3d, A("camera"), prst=camera)
    if rot_x is not None:
        etree.SubElement(cam, A("rot"), lat=str(int(rot_x * 60000)), lon="0", rev="0")
    etree.SubElement(sc3d, A("lightRig"), rig="threePt", dir="tl")

    sp3d = etree.SubElement(spPr, A("sp3d"), extrusionH=str(int(extrude_pt * 12700)), contourW=str(int(0.6 * 12700)), prstMaterial="plastic")
    etree.SubElement(sp3d, A("bevelT"), w=str(int(3.5 * 12700)), h=str(int(1.8 * 12700)), prst="relaxedInset")
    ex = etree.SubElement(sp3d, A("extrusionClr"))
    etree.SubElement(ex, A("srgbClr"), val=extrude_hex)


def set_slide_jump(shape, src_slide, dst_slide):
    rel_id = src_slide.part.relate_to(dst_slide.part, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide")
    cNvPr = shape._element.nvSpPr.cNvPr
    for old in cNvPr.findall(A("hlinkClick")):
        cNvPr.remove(old)
    etree.SubElement(cNvPr, A("hlinkClick"), {f"{{{NS_R}}}id": rel_id, "action": "ppaction://hlinksldjump"})


def set_web_link(shape, url: str):
    rel_id = shape.part.relate_to(url, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", is_external=True)
    cNvPr = shape._element.nvSpPr.cNvPr
    for old in cNvPr.findall(A("hlinkClick")):
        cNvPr.remove(old)
    etree.SubElement(cNvPr, A("hlinkClick"), {f"{{{NS_R}}}id": rel_id})


def add_transition(slide, kind: str = "fade", direction: str = "r", morph: bool = False):
    sld = slide._element
    for old in sld.findall(P("transition")):
        sld.remove(old)
    for old in sld.findall(f"{{{NS_MC}}}AlternateContent"):
        sld.remove(old)
    clr = sld.find(P("clrMapOvr"))
    ins_idx = (list(sld).index(clr) + 1) if clr is not None else len(sld)

    if morph:
        mc = etree.Element(f"{{{NS_MC}}}AlternateContent", nsmap={"mc": NS_MC, "p159": NS_P159})
        ch = etree.SubElement(mc, f"{{{NS_MC}}}Choice", Requires="p159")
        tr_m = etree.SubElement(ch, P("transition"), spd="med", advClick="1")
        etree.SubElement(tr_m, f"{{{NS_P159}}}morph", option="byObject")
        fb = etree.SubElement(mc, f"{{{NS_MC}}}Fallback")
        tr_f = etree.SubElement(fb, P("transition"), spd="med", advClick="1")
        etree.SubElement(tr_f, P("push"), dir="r")
        sld.insert(ins_idx, mc)
        return

    if kind in ("vortex", "prism", "switch"):
        mc = etree.Element(f"{{{NS_MC}}}AlternateContent", nsmap={"mc": NS_MC, "p14": NS_P14})
        ch = etree.SubElement(mc, f"{{{NS_MC}}}Choice", Requires="p14")
        tr14 = etree.SubElement(ch, P("transition"), spd="med", advClick="1")
        etree.SubElement(tr14, f"{{{NS_P14}}}{kind}", dir=direction)
        fb = etree.SubElement(mc, f"{{{NS_MC}}}Fallback")
        tr_f = etree.SubElement(fb, P("transition"), spd="med", advClick="1")
        etree.SubElement(tr_f, P("push"), dir=direction)
        sld.insert(ins_idx, mc)
        return

    tr = etree.Element(P("transition"), spd="med", advClick="1")
    if kind == "push":
        etree.SubElement(tr, P("push"), dir=direction)
    else:
        etree.SubElement(tr, P("fade"))
    sld.insert(ins_idx, tr)


def add_animations_and_triggers(slide, main_events: list[dict], trigger_groups: list[dict] | None = None):
    if not main_events and not trigger_groups:
        return
    sld = slide._element
    for old in sld.findall(P("timing")):
        sld.remove(old)

    tm = etree.Element(P("timing"), nsmap={"p": NS_P})
    tn = etree.SubElement(tm, P("tnLst"))
    p_root = etree.SubElement(tn, P("par"))
    c_root = etree.SubElement(p_root, P("cTn"), id="1", dur="indefinite", restart="never", nodeType="tmRoot")
    root_ch = etree.SubElement(c_root, P("childTnLst"))

    cid = [2]
    grp_id = [0]
    def nx():
        v = str(cid[0]); cid[0] += 1; return v

    def set_vis(ct_lst, spid):
        st = etree.SubElement(ct_lst, P("set"))
        bh = etree.SubElement(st, P("cBhvr"))
        c = etree.SubElement(bh, P("cTn"), id=nx(), dur="1", fill="hold")
        etree.SubElement(etree.SubElement(c, P("stCondLst")), P("cond"), delay="0")
        etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
        etree.SubElement(etree.SubElement(bh, P("attrNameLst")), P("attrName")).text = "style.visibility"
        etree.SubElement(etree.SubElement(st, P("to")), P("strVal"), val="visible")

    preset_map = {"fly_b": ("entr", "2", "4"), "zoom": ("entr", "23", "16"), "fade": ("entr", "10", "0"), "pulse": ("emph", "6", "0"), "motion": ("path", "1", "0")}

    def emit_eff(sub_ch, shp, kind, nt, dur, delay_ms, path_str, gid):
        spid = str(shp.shape_id)
        d_s = str(dur)
        pcls, pid, psub = preset_map.get(kind, ("entr", "23", "16"))
        p3 = etree.SubElement(sub_ch, P("par"))
        c3 = etree.SubElement(p3, P("cTn"), id=nx(), presetID=pid, presetClass=pcls, presetSubtype=psub, fill="hold", grpId=str(gid), nodeType=nt)
        etree.SubElement(etree.SubElement(c3, P("stCondLst")), P("cond"), delay=str(delay_ms))
        ct3 = etree.SubElement(c3, P("childTnLst"))

        if kind == "fly_b":
            set_vis(ct3, spid)
            an = etree.SubElement(ct3, P("anim"), calcmode="lin", valueType="num")
            bh = etree.SubElement(an, P("cBhvr"), additive="base")
            etree.SubElement(bh, P("cTn"), id=nx(), dur=d_s, decel="85000", fill="hold")
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
            etree.SubElement(etree.SubElement(bh, P("attrNameLst")), P("attrName")).text = "ppt_y"
            tl = etree.SubElement(an, P("tavLst"))
            for tm_v, val_s in [("0", "1+#ppt_h/2"), ("100000", "#ppt_y")]:
                tv = etree.SubElement(tl, P("tav"), tm=tm_v)
                etree.SubElement(etree.SubElement(tv, P("val")), P("strVal"), val=val_s)
        elif kind == "zoom":
            set_vis(ct3, spid)
            af = etree.SubElement(ct3, P("animEffect"), transition="in", filter="fade")
            bhf = etree.SubElement(af, P("cBhvr"))
            etree.SubElement(bhf, P("cTn"), id=nx(), dur="260")
            etree.SubElement(etree.SubElement(bhf, P("tgtEl")), P("spTgt"), spid=spid)
            sc = etree.SubElement(ct3, P("animScale"))
            bh = etree.SubElement(sc, P("cBhvr"))
            etree.SubElement(bh, P("cTn"), id=nx(), dur=d_s, decel="70000", fill="hold")
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
            etree.SubElement(sc, P("from"), x="35000", y="35000"); etree.SubElement(sc, P("to"), x="100000", y="100000")
        elif kind == "pulse":
            sc = etree.SubElement(ct3, P("animScale"))
            bh = etree.SubElement(sc, P("cBhvr"))
            etree.SubElement(bh, P("cTn"), id=nx(), dur=d_s, autoRev="1")
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
            etree.SubElement(sc, P("by"), x="115000", y="115000")
        elif kind == "motion":
            mo = etree.SubElement(ct3, P("animMotion"), origin="layout", path=path_str or "M 0 0 L 0.25 0 E", pathEditMode="relative", rAng="0", ptsTypes="AA")
            bh = etree.SubElement(mo, P("cBhvr"))
            etree.SubElement(bh, P("cTn"), id=nx(), dur=d_s, accel="20000", decel="35000", fill="hold")
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)
            al = etree.SubElement(bh, P("attrNameLst"))
            etree.SubElement(al, P("attrName")).text = "ppt_x"; etree.SubElement(al, P("attrName")).text = "ppt_y"
        else:
            set_vis(ct3, spid)
            af = etree.SubElement(ct3, P("animEffect"), transition="in", filter="fade")
            bh = etree.SubElement(af, P("cBhvr"))
            etree.SubElement(bh, P("cTn"), id=nx(), dur=d_s)
            etree.SubElement(etree.SubElement(bh, P("tgtEl")), P("spTgt"), spid=spid)

    def _flatten(obj):
        if isinstance(obj, (list, tuple)):
            out = []
            for x in obj: out.extend(_flatten(x))
            return out
        return [obj]

    def pop_seq(seq_el, events, is_int=False):
        seq_ch = etree.SubElement(seq_el, P("childTnLst"))
        cur_sub = None
        for idx, ev in enumerate(events):
            trig = ev.get("trigger", "with" if (is_int and idx > 0) else "after")
            kind = ev.get("kind", "zoom"); dur = ev.get("dur", 500); dly = ev.get("delay", 0); pstr = ev.get("path")
            tgts = _flatten(ev["target"])
            if idx == 0 or trig == "click" or cur_sub is None:
                p1 = etree.SubElement(seq_ch, P("par"))
                c1 = etree.SubElement(p1, P("cTn"), id=nx(), fill="hold")
                etree.SubElement(etree.SubElement(c1, P("stCondLst")), P("cond"), delay="0" if is_int else "indefinite")
                p2 = etree.SubElement(etree.SubElement(c1, P("childTnLst")), P("par"))
                c2 = etree.SubElement(p2, P("cTn"), id=nx(), fill="hold")
                etree.SubElement(etree.SubElement(c2, P("stCondLst")), P("cond"), delay="0")
                cur_sub = etree.SubElement(c2, P("childTnLst"))
                fnt = "clickEffect" if (is_int or trig == "click") else "withEffect"
            else:
                fnt = "afterEffect" if trig == "after" else "withEffect"
            gid = grp_id[0]; grp_id[0] += 1
            for j, shp in enumerate(tgts):
                emit_eff(cur_sub, shp, kind, fnt if j == 0 else "withEffect", dur, dly if j == 0 else dly + j * 15, pstr, gid)

    seq_m = etree.SubElement(root_ch, P("seq"), concurrent="1", nextAc="seek")
    cm = etree.SubElement(seq_m, P("cTn"), id=nx(), dur="indefinite", nodeType="mainSeq")
    if main_events:
        pop_seq(cm, main_events, is_int=False)
    for tag, evn in [("prevCondLst", "onPrev"), ("nextCondLst", "onNext")]:
        c = etree.SubElement(etree.SubElement(seq_m, P(tag)), P("cond"), evt=evn, delay="0")
        etree.SubElement(etree.SubElement(c, P("tgtEl")), P("sldTgt"))

    if trigger_groups:
        for tg in trigger_groups:
            bsp = str(tg["button"].shape_id)
            st = etree.SubElement(root_ch, P("seq"), concurrent="1", nextAc="seek")
            ct = etree.SubElement(st, P("cTn"), id=nx(), restart="whenNotActive", fill="hold", evtFilter="cancelBubble", nodeType="interactiveSeq")
            cs = etree.SubElement(etree.SubElement(ct, P("stCondLst")), P("cond"), evt="onClick", delay="0")
            etree.SubElement(etree.SubElement(cs, P("tgtEl")), P("spTgt"), spid=bsp)
            pop_seq(ct, tg["events"], is_int=True)
            cn = etree.SubElement(etree.SubElement(st, P("nextCondLst")), P("cond"), evt="onClick", delay="0")
            etree.SubElement(etree.SubElement(cn, P("tgtEl")), P("spTgt"), spid=bsp)
    sld.append(tm)


def set_custom_geom(shape, pts_list, w_norm=1000, h_norm=1000):
    spPr = shape._element.spPr
    for tag in ("prstGeom", "custGeom"):
        old = spPr.find(A(tag))
        if old is not None: spPr.remove(old)
    cg = etree.SubElement(spPr, A("custGeom"))
    for t in ("avLst", "gdLst", "ahLst", "cxnLst"): etree.SubElement(cg, A(t))
    etree.SubElement(cg, A("rect"), l="0", t="0", r="r", b="b")
    pl = etree.SubElement(cg, A("pathLst"))
    for p_cmds in pts_list:
        p_el = etree.SubElement(pl, A("path"), w=str(w_norm), h=str(h_norm), fill="norm" if p_cmds.get("fill", True) else "none")
        for cmd in p_cmds["cmds"]:
            if cmd[0] == "M":
                etree.SubElement(etree.SubElement(p_el, A("moveTo")), A("pt"), x=str(cmd[1]), y=str(cmd[2]))
            elif cmd[0] == "L":
                etree.SubElement(etree.SubElement(p_el, A("lnTo")), A("pt"), x=str(cmd[1]), y=str(cmd[2]))
            elif cmd[0] == "C":
                cb = etree.SubElement(p_el, A("cubicBezTo"))
                etree.SubElement(cb, A("pt"), x=str(cmd[1]), y=str(cmd[2]))
                etree.SubElement(cb, A("pt"), x=str(cmd[3]), y=str(cmd[4]))
                etree.SubElement(cb, A("pt"), x=str(cmd[5]), y=str(cmd[6]))
            elif cmd[0] == "Z":
                etree.SubElement(p_el, A("close"))


# ==============================================================================
# Simple, Clean UI Helpers (No Cluttered Navbars!)
# ==============================================================================
def add_bg(slide, path: Path | None):
    if path and path.exists():
        pic = slide.shapes.add_picture(str(path), Inches(0), Inches(0), width=Inches(13.333), height=Inches(7.5))
        pic.name = "bg_plate"
    else:
        f = slide.background.fill; f.solid(); f.fore_color.rgb = BG_PAGE


def add_simple_header(slide, badge_text, title, subtitle, slide_num, total_slides, home_slide=None, sim_slide=None):
    # Top slim accent line
    top = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.06))
    top.fill.solid(); top.fill.fore_color.rgb = EMERALD_BRIGHT; top.line.fill.background()

    # Clean emerald pill badge
    pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.48), Inches(0.24), Inches(2.55), Inches(0.30))
    pill.adjustments[0] = 0.5
    pill.fill.solid(); pill.fill.fore_color.rgb = BG_MINT_SOFT
    pill.line.color.rgb = BORDER_MED; pill.line.width = Pt(1.0)
    ptf = pill.text_frame; ptf.vertical_anchor = MSO_ANCHOR.MIDDLE; ptf.margin_left = ptf.margin_right = 0
    pp = ptf.paragraphs[0]; pp.alignment = PP_ALIGN.CENTER
    pr = pp.add_run(); pr.text = badge_text.upper()
    pr.font.name = "Segoe UI"; pr.font.size = Pt(8.5); pr.font.bold = True; pr.font.color.rgb = EMERALD_DEEP

    # Minimal quick-return pill at top right (ONLY 2 clean links max, zero clutter!)
    if home_slide is not None:
        add_btn(slide, 10.65, 0.22, 1.05, 0.32, "Home", active=False, font_size=8.6, jump_to=home_slide)
    if sim_slide is not None:
        add_btn(slide, 11.80, 0.22, 1.05, 0.32, "2D Sim", active=False, font_size=8.6, jump_to=sim_slide)

    tb = slide.shapes.add_textbox(Inches(0.48), Inches(0.58), Inches(12.35), Inches(0.76))
    tf = tb.text_frame; tf.word_wrap = True; tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    p0 = tf.paragraphs[0]; p0.space_after = Pt(2)
    r0 = p0.add_run(); r0.text = title
    r0.font.name = "Segoe UI"; r0.font.size = Pt(21.5); r0.font.bold = True; r0.font.color.rgb = TEXT_MAIN
    p1 = tf.add_paragraph()
    r1 = p1.add_run(); r1.text = subtitle
    r1.font.name = "Segoe UI"; r1.font.size = Pt(10.8); r1.font.color.rgb = TEXT_MUTED

    # Calm bottom footer + thin green progress bar
    ft = slide.shapes.add_textbox(Inches(0.48), Inches(7.14), Inches(9.5), Inches(0.24))
    ft.text_frame.margin_left = ft.text_frame.margin_top = 0
    rf = ft.text_frame.paragraphs[0].add_run()
    rf.text = "Learning Group 4 (LG-4)  •  8-Bit Bidirectional Universal Shift Register"
    rf.font.name = "Segoe UI"; rf.font.size = Pt(8.5); rf.font.color.rgb = TEXT_SUB

    pg = slide.shapes.add_textbox(Inches(11.85), Inches(7.14), Inches(1.00), Inches(0.24))
    pg.text_frame.margin_top = 0
    pgp = pg.text_frame.paragraphs[0]; pgp.alignment = PP_ALIGN.RIGHT
    rp = pgp.add_run(); rp.text = f"{slide_num:02d} / {total_slides:02d}"
    rp.font.name = "Consolas"; rp.font.size = Pt(9.2); rp.font.bold = True; rp.font.color.rgb = EMERALD

    pbg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(7.44), Inches(13.333), Inches(0.06))
    pbg.fill.solid(); pbg.fill.fore_color.rgb = BG_MINT_TINT; pbg.line.fill.background()
    pfg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(7.44), Inches(13.333 * slide_num / total_slides), Inches(0.06))
    pfg.fill.solid(); pfg.fill.fore_color.rgb = EMERALD_BRIGHT; pfg.line.fill.background()


def add_btn(slide, x, y, w, h, text, active=False, primary=False, font_size=9.5, jump_to=None, web_url=None):
    shp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    shp.adjustments[0] = 0.25
    if active or primary:
        shp.fill.solid(); shp.fill.fore_color.rgb = EMERALD_BRIGHT if primary else EMERALD
        shp.line.color.rgb = EMERALD_DARK; shp.line.width = Pt(1.2)
        apply_3d_soft(shp, extrude_pt=3.0, extrude_hex="047857", glow_hex="10B981")
        fg = WHITE
    else:
        shp.fill.solid(); shp.fill.fore_color.rgb = WHITE
        shp.line.color.rgb = BORDER_MED; shp.line.width = Pt(1.1)
        apply_3d_soft(shp, extrude_pt=2.0, extrude_hex="D1FAE5")
        fg = EMERALD_DEEP
    tf = shp.text_frame; tf.word_wrap = False; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.06); tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = text
    r.font.name = "Segoe UI"; r.font.size = Pt(font_size); r.font.bold = True; r.font.color.rgb = fg
    if jump_to is not None: set_slide_jump(shp, slide, jump_to)
    elif web_url: set_web_link(shp, web_url)
    return shp


def add_card(slide, x, y, w, h, title, lines, accent=EMERALD, fill=WHITE, title_size=13.0, body_size=10.5, glow=False, name=None):
    c = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    c.adjustments[0] = 0.05
    c.fill.solid(); c.fill.fore_color.rgb = fill
    c.line.color.rgb = accent if glow else BORDER_SOFT; c.line.width = Pt(1.7 if glow else 1.2)
    apply_3d_soft(c, extrude_pt=4.5, extrude_hex="A7F3D0" if glow else "D1FAE5", glow_hex="10B981" if glow else None)
    if name: c.name = name

    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x + 0.04), Inches(y + 0.16), Inches(0.07), Inches(h - 0.32))
    bar.fill.solid(); bar.fill.fore_color.rgb = accent; bar.line.fill.background()

    tb = slide.shapes.add_textbox(Inches(x + 0.22), Inches(y + 0.14), Inches(w - 0.34), Inches(h - 0.26))
    tf = tb.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p0 = tf.paragraphs[0]; p0.space_after = Pt(5)
    r0 = p0.add_run(); r0.text = title
    r0.font.name = "Segoe UI"; r0.font.size = Pt(title_size); r0.font.bold = True; r0.font.color.rgb = accent

    for idx, item in enumerate(lines):
        p = tf.add_paragraph(); p.space_after = Pt(4 if idx < len(lines) - 1 else 0); p.line_spacing = 1.18
        if isinstance(item, (list, tuple)) and len(item) == 2:
            rl = p.add_run(); rl.text = str(item[0]) + " "
            rl.font.name = "Segoe UI"; rl.font.size = Pt(body_size); rl.font.bold = True; rl.font.color.rgb = TEXT_MAIN
            rr = p.add_run(); rr.text = str(item[1])
            rr.font.name = "Segoe UI"; rr.font.size = Pt(body_size); rr.font.color.rgb = TEXT_MUTED
        else:
            rr = p.add_run(); rr.text = str(item)
            rr.font.name = "Segoe UI"; rr.font.size = Pt(body_size); rr.font.color.rgb = TEXT_MUTED
    return [c, bar, tb]


def add_canvas_box(slide, x, y, w, h, left_txt, right_txt):
    b = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    b.adjustments[0] = 0.03
    b.fill.solid(); b.fill.fore_color.rgb = WHITE
    b.line.color.rgb = BORDER_MED; b.line.width = Pt(1.4)
    apply_3d_soft(b, extrude_pt=3.5, extrude_hex="D1FAE5")
    hdr = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x + 0.04), Inches(y + 0.04), Inches(w - 0.08), Inches(0.32))
    hdr.fill.solid(); hdr.fill.fore_color.rgb = BG_MINT_SOFT; hdr.line.fill.background()
    hl = slide.shapes.add_textbox(Inches(x + 0.16), Inches(y + 0.08), Inches(w * 0.68), Inches(0.24))
    hl.text_frame.margin_left = hl.text_frame.margin_top = 0
    rl = hl.text_frame.paragraphs[0].add_run(); rl.text = left_txt
    rl.font.name = "Segoe UI"; rl.font.size = Pt(9.2); rl.font.bold = True; rl.font.color.rgb = EMERALD_DEEP
    hr = slide.shapes.add_textbox(Inches(x + w * 0.70), Inches(y + 0.08), Inches(w * 0.28), Inches(0.24))
    hr.text_frame.margin_right = hr.text_frame.margin_top = 0
    pr = hr.text_frame.paragraphs[0]; pr.alignment = PP_ALIGN.RIGHT
    rr = pr.add_run(); rr.text = right_txt
    rr.font.name = "Consolas"; rr.font.size = Pt(9.0); rr.font.bold = True; rr.font.color.rgb = EMERALD
    return b


def add_pin(slide, x, y, w, h, val, lbl, is_in=True, active=False):
    b = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    b.adjustments[0] = 0.18
    if is_in:
        b.fill.solid(); b.fill.fore_color.rgb = EMERALD_BRIGHT if active else BG_MINT_SOFT
        b.line.color.rgb = EMERALD; b.line.width = Pt(1.5)
        fg = WHITE if active else EMERALD_DEEP
    else:
        b.fill.solid(); b.fill.fore_color.rgb = EMERALD_BRIGHT if active else WHITE
        b.line.color.rgb = EMERALD_DARK if active else BLUE_OUT; b.line.width = Pt(1.5)
        fg = WHITE if active else BLUE_DARK
    tf = b.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = val; r.font.name = "Consolas"; r.font.size = Pt(9.2); r.font.bold = True; r.font.color.rgb = fg
    if lbl:
        lx = x - 1.38 if is_in else x + w + 0.08
        tb = slide.shapes.add_textbox(Inches(lx), Inches(y - 0.01), Inches(1.30 if is_in else 1.50), Inches(h + 0.02))
        ttf = tb.text_frame; ttf.vertical_anchor = MSO_ANCHOR.MIDDLE
        ttf.margin_left = ttf.margin_right = ttf.margin_top = ttf.margin_bottom = 0
        tp = ttf.paragraphs[0]; tp.alignment = PP_ALIGN.RIGHT if is_in else PP_ALIGN.LEFT
        tr = tp.add_run(); tr.text = lbl; tr.font.name = "Consolas"; tr.font.size = Pt(8.6); tr.font.bold = True; tr.font.color.rgb = TEXT_MAIN
    return b


def add_wire(slide, x1, y1, x2, y2, active=False, width_pt=2.1, dashed=False):
    ln = slide.shapes.add_connector(1, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    ln.line.color.rgb = EMERALD_BRIGHT if active else SLATE_WIRE
    ln.line.width = Pt(width_pt if active else 1.3)
    if dashed and active:
        lnPr = ln._element.spPr.find(A("ln"))
        if lnPr is not None: etree.SubElement(lnPr, A("prstDash"), val="dash")
    return ln


def add_poly(slide, pts, active=False, dashed=False):
    for i in range(len(pts) - 1):
        add_wire(slide, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], active=active, dashed=dashed)


def add_led(slide, x, y, on=False, val="0", label="", r=0.12):
    led = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x - r), Inches(y - r), Inches(2 * r), Inches(2 * r))
    led.fill.solid(); led.fill.fore_color.rgb = EMERALD_BRIGHT if on else RGBColor(0xE2, 0xE8, 0xF0)
    led.line.color.rgb = EMERALD_DARK if on else SLATE_WIRE; led.line.width = Pt(1.5)
    if on: apply_3d_soft(led, extrude_pt=2.0, extrude_hex="047857", glow_hex="10B981")
    add_wire(slide, x + r, y, x + r + 0.14, y, active=on)
    add_pin(slide, x + r + 0.14, y - 0.13, 0.28, 0.26, val, label, is_in=False, active=on)


def add_seven_seg(slide, x, y, hex_char, title, sub, w=0.70, h=1.06):
    SM = {"0":(1,1,1,1,1,1,0),"2":(1,1,0,1,1,0,1),"5":(1,0,1,1,0,1,1),"A":(1,1,1,0,1,1,1),"D":(0,1,1,1,1,0,1)}
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    card.adjustments[0] = 0.08
    card.fill.solid(); card.fill.fore_color.rgb = WHITE; card.line.color.rgb = TEXT_MAIN; card.line.width = Pt(1.8)
    seg = SM.get(hex_char.upper(), SM["0"])
    off_col = RGBColor(0xEE, 0xF2, 0xF6)
    ox, oy, sw, sh, t = x + 0.14, y + 0.13, w - 0.28, h - 0.26, 0.052
    coords = [(ox+t,oy,sw-2*t,t),(ox+sw-t,oy+t*0.7,t,sh/2-t),(ox+sw-t,oy+sh/2+t*0.3,t,sh/2-t),(ox+t,oy+sh-t,sw-2*t,t),(ox,oy+sh/2+t*0.3,t,sh/2-t),(ox,oy+t*0.7,t,sh/2-t),(ox+t,oy+sh/2-t/2,sw-2*t,t)]
    for on, (sx, sy, rw, rh) in zip(seg, coords):
        s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(sx), Inches(sy), Inches(rw), Inches(rh))
        s.adjustments[0] = 0.45; s.fill.solid(); s.fill.fore_color.rgb = EMERALD if on else off_col; s.line.fill.background()
    tb = slide.shapes.add_textbox(Inches(x - 0.10), Inches(y + h + 0.04), Inches(w + 0.20), Inches(0.36))
    tb.text_frame.margin_top = tb.text_frame.margin_bottom = 0
    for idx, (txt, col) in enumerate([(title, TEXT_MAIN), (sub, EMERALD)]):
        p = tb.text_frame.paragraphs[0] if idx == 0 else tb.text_frame.add_paragraph()
        p.alignment = PP_ALIGN.CENTER
        r = p.add_run(); r.text = txt; r.font.name = "Consolas"; r.font.size = Pt(8.2); r.font.bold = True; r.font.color.rgb = col


def add_orb(slide, x, y, size=0.24, name=None):
    o = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x - size / 2), Inches(y - size / 2), Inches(size), Inches(size))
    o.fill.solid(); o.fill.fore_color.rgb = EMERALD_BRIGHT; o.line.color.rgb = WHITE; o.line.width = Pt(1.5)
    apply_3d_soft(o, extrude_pt=2.0, extrude_hex="047857", glow_hex="10B981")
    if name: o.name = name
    return o


def add_trapezoid(slide, x, y, w=0.64, h=1.05, label="4:1\nMUX", active=False):
    shp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    set_custom_geom(shp, [{"fill": True, "cmds": [("M", 0, 0), ("L", 1000, 180), ("L", 1000, 820), ("L", 0, 1000), ("Z",)]}])
    shp.fill.solid(); shp.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
    shp.line.color.rgb = EMERALD if active else TEXT_MAIN; shp.line.width = Pt(2.0 if active else 1.5)
    tf = shp.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE; tf.margin_left = tf.margin_right = 0
    for i, ln in enumerate(label.split("\n")):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); p.alignment = PP_ALIGN.CENTER
        r = p.add_run(); r.text = ln; r.font.name = "Consolas"; r.font.size = Pt(8.2); r.font.bold = True; r.font.color.rgb = EMERALD_DEEP if active else TEXT_MAIN
    return shp


def add_gate_and(slide, x, y, w=0.78, h=0.48, active=False, label="AND"):
    shp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    set_custom_geom(shp, [{"fill": True, "cmds": [("M", 0, 60), ("L", 480, 60), ("C", 820, 60, 1000, 240, 1000, 500), ("C", 1000, 760, 820, 940, 480, 940), ("L", 0, 940), ("Z",)]}])
    shp.fill.solid(); shp.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
    shp.line.color.rgb = EMERALD if active else TEXT_MAIN; shp.line.width = Pt(2.0 if active else 1.6)
    tf = shp.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE; tf.margin_left = tf.margin_right = 0
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = label; r.font.name = "Consolas"; r.font.size = Pt(8.0); r.font.bold = True; r.font.color.rgb = EMERALD_DEEP if active else TEXT_MAIN
    return shp


def add_gate_or(slide, x, y, w=0.90, h=0.60, active=False, label="OR", bubble=False, xor=False):
    out = []
    if xor:
        arc = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x - 0.13), Inches(y), Inches(0.30), Inches(h))
        set_custom_geom(arc, [{"fill": False, "cmds": [("M", 150, 70), ("C", 580, 350, 580, 650, 150, 930)]}])
        arc.fill.background(); arc.line.color.rgb = EMERALD if active else TEXT_MAIN; arc.line.width = Pt(2.0 if active else 1.6)
        out.append(arc)
    shp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    set_custom_geom(shp, [{"fill": True, "cmds": [("M", 40, 70), ("C", 380, 70, 700, 180, 980, 500), ("C", 700, 820, 380, 930, 40, 930), ("C", 250, 650, 250, 350, 40, 70), ("Z",)]}])
    shp.fill.solid(); shp.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
    shp.line.color.rgb = EMERALD if active else TEXT_MAIN; shp.line.width = Pt(2.0 if active else 1.6)
    tf = shp.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE; tf.margin_left = Inches(0.12); tf.margin_right = 0
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = label; r.font.name = "Consolas"; r.font.size = Pt(8.2); r.font.bold = True; r.font.color.rgb = EMERALD_DEEP if active else TEXT_MAIN
    out.append(shp)
    if bubble:
        bub = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x + w - 0.03), Inches(y + h / 2 - 0.065), Inches(0.13), Inches(0.13))
        bub.fill.solid(); bub.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
        bub.line.color.rgb = EMERALD if active else TEXT_MAIN; bub.line.width = Pt(1.7)
        out.append(bub)
    return out


def add_gate_not(slide, x, y, w=0.34, h=0.28, active=False, label=""):
    tri = slide.shapes.add_shape(MSO_SHAPE.ISOSCELES_TRIANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    tri.rotation = 90; tri.fill.solid(); tri.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
    tri.line.color.rgb = EMERALD if active else TEXT_MAIN; tri.line.width = Pt(1.7)
    bub = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x + w - 0.03), Inches(y + h / 2 - 0.05), Inches(0.10), Inches(0.10))
    bub.fill.solid(); bub.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
    bub.line.color.rgb = EMERALD if active else TEXT_MAIN; bub.line.width = Pt(1.5)
    if label:
        tb = slide.shapes.add_textbox(Inches(x - 0.16), Inches(y - 0.24), Inches(w + 0.45), Inches(0.20))
        tb.text_frame.margin_top = 0; p = tb.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
        r = p.add_run(); r.text = label; r.font.name = "Consolas"; r.font.size = Pt(7.5); r.font.bold = True; r.font.color.rgb = EMERALD if active else TEXT_MUTED
    return [tri, bub]


def add_4_steps_row(slide, items, active_idx, y=5.82):
    w, gap, sx = 3.00, 0.12, 0.48
    for i, (st, sd) in enumerate(items):
        now = (i + 1 == active_idx)
        c = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(sx + i * (w + gap)), Inches(y), Inches(w), Inches(1.18))
        c.adjustments[0] = 0.08
        if now:
            c.fill.solid(); c.fill.fore_color.rgb = EMERALD; c.line.color.rgb = EMERALD_DARK; c.line.width = Pt(1.6)
            apply_3d_soft(c, extrude_pt=5.0, extrude_hex="047857", glow_hex="10B981")
        else:
            c.fill.solid(); c.fill.fore_color.rgb = WHITE; c.line.color.rgb = BORDER_MED; c.line.width = Pt(1.2)
            apply_3d_soft(c, extrude_pt=2.0, extrude_hex="D1FAE5")
        tf = c.text_frame; tf.word_wrap = True
        tf.margin_left = tf.margin_right = Inches(0.12); tf.margin_top = Inches(0.10); tf.margin_bottom = Inches(0.06)
        p0 = tf.paragraphs[0]; p0.space_after = Pt(3)
        r0 = p0.add_run(); r0.text = st + ("  [NOW]" if now else "")
        r0.font.name = "Segoe UI"; r0.font.size = Pt(9.5); r0.font.bold = True; r0.font.color.rgb = WHITE if now else EMERALD_DEEP
        p1 = tf.add_paragraph(); p1.line_spacing = 1.15
        r1 = p1.add_run(); r1.text = sd
        r1.font.name = "Segoe UI"; r1.font.size = Pt(8.8); r1.font.color.rgb = BG_MINT_SOFT if now else TEXT_MUTED


# ==============================================================================
# Build 14-Slide Simple, Zero-Knowledge Interactive Presentation
# ==============================================================================
def build_simple_deck(out_pptx: Path, shots_dir: Path, assets_dir: Path):
    plates = render_clean_bg_plates(assets_dir)
    bg_clean = plates["bg_simple_clean.png"]
    bg_grid = plates["bg_simple_grid.png"]

    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]
    total = 14
    slides = [prs.slides.add_slide(blank) for _ in range(total)]

    # --------------------------------------------------------------------------
    # SLIDE 1: INTRODUCTION PAGE — ONLY Project Name + Learning Group 4 Members!
    # --------------------------------------------------------------------------
    s1 = slides[0]
    add_bg(s1, bg_clean)
    bar_t = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.08))
    bar_t.fill.solid(); bar_t.fill.fore_color.rgb = EMERALD_BRIGHT; bar_t.line.fill.background()

    lg_pill = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(4.55), Inches(0.75), Inches(4.23), Inches(0.42))
    lg_pill.adjustments[0] = 0.5; lg_pill.fill.solid(); lg_pill.fill.fore_color.rgb = BG_MINT_SOFT
    lg_pill.line.color.rgb = BORDER_MED; lg_pill.line.width = Pt(1.4)
    p_lg = lg_pill.text_frame.paragraphs[0]; p_lg.alignment = PP_ALIGN.CENTER
    r_lg = p_lg.add_run(); r_lg.text = "COA COURSE PROJECT  •  LEARNING GROUP 4"
    r_lg.font.name = "Segoe UI"; r_lg.font.size = Pt(11.0); r_lg.font.bold = True; r_lg.font.color.rgb = EMERALD_DEEP

    title_box = s1.shapes.add_textbox(Inches(1.0), Inches(1.38), Inches(11.333), Inches(1.45))
    ttf = title_box.text_frame; ttf.word_wrap = True
    tp = ttf.paragraphs[0]; tp.alignment = PP_ALIGN.CENTER
    tr = tp.add_run(); tr.text = "8-Bit Bidirectional Universal Shift Register System"
    tr.font.name = "Segoe UI"; tr.font.size = Pt(36); tr.font.bold = True; tr.font.color.rgb = TEXT_MAIN

    members_lg4 = [
        ("Syed Israr Hussain", "252U1R1235"),
        ("Sylada Sai Manikanta Bharat", "252U1R1236"),
        ("Yerram Srijani", "252U1R1232"),
        ("Sure Abhiram", "252U1R1234"),
        ("Ashish", "252U1R1233"),
    ]
    m_cards = []
    for i, (mname, mreg) in enumerate(members_lg4):
        mx = 0.55 + i * 2.48
        mc = add_card(
            s1, mx, 3.25, 2.32, 2.25,
            mname,
            [f"Reg No: {mreg}", "Learning Group 4"],
            accent=EMERALD, fill=WHITE, title_size=12.0, body_size=10.2, glow=True,
        )
        m_cards.append(mc[0])

    start_btn = add_btn(s1, 4.95, 6.08, 3.43, 0.54, "Start Interactive Demo →", primary=True, font_size=12.0, jump_to=slides[1])
    pg1 = s1.shapes.add_textbox(Inches(11.85), Inches(7.10), Inches(1.0), Inches(0.24))
    p_1 = pg1.text_frame.paragraphs[0]; p_1.alignment = PP_ALIGN.RIGHT
    r_1 = p_1.add_run(); r_1.text = "01 / 14"; r_1.font.name = "Consolas"; r_1.font.size = Pt(9.2); r_1.font.bold = True; r_1.font.color.rgb = EMERALD
    add_transition(s1, "fade")
    add_animations_and_triggers(s1, [{"trigger": "with", "target": m_cards + [start_btn], "kind": "zoom", "dur": 520}])

    # --------------------------------------------------------------------------
    # SLIDE 2: What Is This Project? (Plain-English Overview + Why We Built It)
    # --------------------------------------------------------------------------
    s2 = slides[1]
    add_bg(s2, bg_grid)
    add_simple_header(s2, "1. Beginner Overview", "What Is an 8-Bit Universal Shift Register?", "Explained simply — no computer hardware background needed!", 2, total, home_slide=slides[0], sim_slide=slides[3])
    c_why = add_card(s2, 0.48, 1.58, 6.05, 2.55, "Why Did We Build a Full System Instead of One Gate?", [
        ["University Rule:", "Single logic gates or 1 flip-flop are too small for a 5-member COA team project."],
        ["Our Real Hardware Solution:", "We built an 8-bit memory chip inspired by the real IC 74LS194, split into 6 neat CircuitVerse rooms."],
    ], title_size=13.5, body_size=11.0)
    c_toy = add_card(s2, 6.80, 1.58, 6.05, 2.55, "Think of It Like 8 Toy Boxes Holding 0 or 1", [
        ["The 8 Boxes (Q7..Q0):", "Together they hold any 8-bit number (like 10100101 = 0xA5)."],
        ["Rule Picker + Clock Bell:", "Pick 1 of 4 tricks with S[1:0], then ring the Clock Bell so all 8 boxes update together!"],
    ], accent=EMERALD_BRIGHT, fill=BG_MINT_SOFT, title_size=13.5, body_size=11.0, glow=True)

    tricks = [
        ("00  Freeze!", "Data Hold — keeps every box unchanged."),
        ("01  Pass Right →", "Every box hands its bit to the neighbor on its right."),
        ("10  ← Pass Left", "Every box hands its bit to the neighbor on its left."),
        ("11  Copy All 8!", "Loads all 8 switch numbers D[7:0] at once."),
    ]
    for i, (tt, td) in enumerate(tricks):
        add_card(s2, 0.48 + i * 3.12, 4.42, 2.98, 1.75, tt, [td], title_size=12.0, body_size=10.0)
    add_btn(s2, 4.85, 6.42, 3.63, 0.48, "See How the 6 Parts Connect →", primary=True, font_size=10.5, jump_to=slides[2])
    add_transition(s2, "push", "r")
    add_animations_and_triggers(s2, [{"trigger": "with", "target": [c_why[0], c_toy[0]], "kind": "fly_b", "dur": 500}])

    # --------------------------------------------------------------------------
    # SLIDE 3: Simple Map of All 6 CircuitVerse Parts (Click Any Part to Simulate)
    # --------------------------------------------------------------------------
    s3 = slides[2]
    add_bg(s3, bg_grid)
    add_simple_header(s3, "2. System Architecture", "6 Clean CircuitVerse Modules Working Together", "Click any module box below to jump straight to its interactive simulation!", 3, total, home_slide=slides[0], sim_slide=slides[3])
    parts = [
        ("1. 8-Bit USR System (Main)", "Connects everything cleanly with HexDisplay digits and status lamps.", slides[3], True),
        ("2. UsrBitCell", "One single memory box: 4:1 Rule Picker (MUX) + 1 Flip-Flop.", slides[6], False),
        ("3. Usr4BitSlice (74LS194)", "Chains 4 UsrBitCells side-by-side to form half of the 8-bit register.", slides[6], False),
        ("4. ShiftFeedbackUnit", "Decides what fills the empty end seat (External, Rotate, ASR, Johnson).", slides[7], False),
        ("5. StatusFlagUnit", "Checks the 8 bits using NOR8 & XOR8 gates to light Zero, Parity & Sign.", slides[8], False),
        ("6. ClockAndModeUnit", "Rings the safe Clock Bell and lights the active Mode LED.", slides[8], False),
    ]
    p_cards = []
    for i, (pn, pd, pj, pgl) in enumerate(parts):
        px = 0.48 + (i % 3) * 4.20
        py = 1.62 + (i // 3) * 2.40
        pc = add_card(s3, px, py, 3.98, 2.15, pn, [pd, "Click card -> Open Live Sim →"], title_size=12.5, body_size=10.2, glow=pgl)
        set_slide_jump(pc[0], s3, pj)
        p_cards.append(pc[0])
    add_btn(s3, 4.75, 6.46, 3.83, 0.46, "Open Main 2D Step Simulator →", primary=True, font_size=10.5, jump_to=slides[3])
    add_transition(s3, "push", "r")
    add_animations_and_triggers(s3, [{"trigger": "with", "target": p_cards, "kind": "zoom", "dur": 480}])

    # --------------------------------------------------------------------------
    # SLIDES 4 & 5: Main 2D CircuitVerse Simulator (Simple Morph Story: Step 1 -> 4!)
    # --------------------------------------------------------------------------
    MAIN_STEPS = [
        ("1. Pick Rule & End Bit", "S=01 (Pass Right) & F=01 (Merry-Go-Round). Feedback sends Q0=1 around to Q7."),
        ("2. Boxes Peek Next Bits", "Upper [7:4] previews 1101 and Lower [3:0] previews 0010 across the Q4->Q3 bridge."),
        ("3. DING! Clock Bell Locks", "Clock edge swaps all 8 boxes at once: 10100101 (0xA5) becomes 11010010 (0xD2)!"),
        ("4. Hex Digits & 3 Lamps", "Dual HexDisplay shows 'D' and '2' (0xD2). Sign lamp N=1 glows green!"),
    ]
    for st_idx, s_num, sl in [(1, 4, slides[3]), (4, 5, slides[4])]:
        add_bg(sl, bg_grid)
        is_end = (st_idx == 4)
        add_simple_header(
            sl,
            "3. Interactive 2D Simulator",
            "Live 2D CircuitVerse Simulation — Step 1–2: Inputs & Peeking" if not is_end else "Live 2D CircuitVerse Simulation — Step 3–4: Clock Locks 0xA5 → 0xD2",
            "Simple interactive CircuitVerse canvas: click 'Animate Signal Flow' to watch signals travel left-to-right!",
            s_num, total, home_slide=slides[0],
        )
        # Only 3 simple action buttons! (No cluttered double navbars)
        trig_btn = add_btn(sl, 0.48, 1.46, 2.35, 0.36, "▶ Click: Animate Signal Flow", primary=True, font_size=9.5)
        add_btn(sl, 2.98, 1.46, 2.65, 0.36, "Next: Clock Locks 0xD2 →" if not is_end else "← Replay Inputs (Step 1)", active=False, font_size=9.5, jump_to=slides[4] if not is_end else slides[3])
        add_btn(sl, 5.78, 1.46, 2.05, 0.36, "Switch to 3D View →", active=False, font_size=9.5, jump_to=slides[5])

        add_canvas_box(sl, 0.48, 1.92, 12.37, 3.74, "8-Bit USR CircuitVerse Canvas (Inputs Left  →  Slices Middle  →  Displays Right)", "STEPS 1–2 READY" if not is_end else "STEPS 3–4 COMPLETE (0xD2)")

        q_str = "1 1 0 1 0 0 1 0" if is_end else "1 0 1 0 0 1 0 1"
        hx1, hx2 = ("D", "2") if is_end else ("A", "5")
        add_pin(sl, 1.95, 2.40, 1.48, 0.25, "1 0 1 1 0 1 0 1", "D[7:0]", True, False)
        add_pin(sl, 2.05, 2.84, 0.46, 0.25, "0 1", "S[1:0] (Rule)", True, not is_end)
        add_pin(sl, 2.05, 3.28, 0.46, 0.25, "0 1", "F[1:0] (Loop)", True, not is_end)
        add_pin(sl, 2.15, 3.72, 0.28, 0.25, "0", "Ext_SR", True, False)
        add_pin(sl, 2.15, 4.16, 0.28, 0.25, "1", "Ext_SL", True, False)
        add_pin(sl, 2.15, 4.62, 0.28, 0.25, "1" if is_end else "0", "CLK_Step", True, is_end)
        add_pin(sl, 2.15, 5.06, 0.28, 0.25, "0", "CLR (Reset)", True, False)

        add_wire(sl, 3.43, 2.52, 5.55, 2.52, active=False)
        add_poly(sl, [(2.51, 2.96), (3.10, 2.96), (3.10, 4.82), (3.42, 4.82)], active=not is_end, dashed=True)
        add_wire(sl, 2.51, 3.40, 3.42, 3.40, active=not is_end, dashed=True)
        add_wire(sl, 2.43, 4.74, 3.42, 4.74, active=is_end, dashed=True)

        fb = add_card(sl, 3.42, 3.12, 1.88, 1.10, "Feedback Ctrl", ["Circular Rotate (F=01)", "Sends Q0=1 to Q7"], title_size=10.0, body_size=8.4, glow=(not is_end), name="!!s_fb")
        cm = add_card(sl, 3.42, 4.42, 1.88, 1.08, "Clock & Mode", ["Shift Right (01)", "CLK_Out=" + ("1" if is_end else "0")], title_size=10.0, body_size=8.4, glow=is_end, name="!!s_cm")

        up = add_card(sl, 5.65, 2.34, 2.12, 1.40, "Upper 4 Boxes [7:4]", [f"Holding: {'1101' if is_end else '1010'} (Hex {hx1})", "Next: 1101" if not is_end else "Locked on CLK ↑"], title_size=10.2, body_size=8.6, glow=True, name="!!s_up")
        lo = add_card(sl, 5.65, 4.02, 2.12, 1.40, "Lower 4 Boxes [3:0]", [f"Holding: {'0010' if is_end else '0101'} (Hex {hx2})", "Bridge Q4 -> Q3"], title_size=10.2, body_size=8.6, glow=True, name="!!s_lo")
        add_poly(sl, [(7.77, 3.50), (7.98, 3.50), (7.98, 3.88), (5.45, 3.88), (5.45, 4.45), (5.65, 4.45)], active=True, dashed=True)

        st_c = add_card(sl, 8.28, 3.22, 1.82, 1.32, "Status Analyzer", [f"Hex: 0x{hx1}{hx2}", "NOR8, XOR8, Q7"], title_size=10.0, body_size=8.4, glow=is_end, name="!!s_st")
        add_wire(sl, 7.77, 2.84, 8.28, 3.60, active=is_end, dashed=True)
        add_wire(sl, 7.77, 4.55, 8.28, 3.98, active=is_end, dashed=True)

        add_pin(sl, 9.75, 2.46, 1.56, 0.25, q_str, "Q[7:0]", False, is_end)
        add_wire(sl, 7.77, 2.58, 9.75, 2.58, active=is_end, dashed=True)
        add_seven_seg(sl, 10.35, 3.04, hx1, "MSB [7:4]", f"Hex {hx1}")
        add_seven_seg(sl, 11.20, 3.04, hx2, "LSB [3:0]", f"Hex {hx2}")
        add_led(sl, 10.42, 4.74, on=False, val="0", label="Zero (Z)")
        add_led(sl, 10.42, 5.06, on=False, val="0", label="Parity (P)")
        add_led(sl, 10.42, 5.38, on=True, val="1", label="Sign (N)")

        orb = add_orb(sl, 2.90 if not is_end else 10.35, 3.40 if not is_end else 3.55, name="!!main_orb")
        add_4_steps_row(sl, MAIN_STEPS, active_idx=(2 if not is_end else 4), y=5.82)
        add_transition(sl, morph=is_end, kind="vortex")
        add_animations_and_triggers(
            sl,
            main_events=[{"trigger": "with", "target": orb, "kind": "pulse", "dur": 480}],
            trigger_groups=[{"button": trig_btn, "events": [
                {"trigger": "with", "target": orb, "kind": "motion", "dur": 900, "path": "M 0 0 L 0.42 0 E" if not is_end else "M -0.25 0 L 0 0 E"},
                {"trigger": "after", "target": [up[0], lo[0], st_c[0]], "kind": "pulse", "dur": 520},
            ]}],
        )

    # --------------------------------------------------------------------------
    # SLIDE 6: Optional 3D Hardware View (Simple 8-Box Silicon Board)
    # --------------------------------------------------------------------------
    s6 = slides[5]
    add_bg(s6, bg_clean)
    add_simple_header(s6, "4. Optional 3D View", "3D Silicon Hardware Board (Same 8 Boxes in 3D)", "Tall green blocks = 1, flat white blocks = 0 — matches our website's optional 3D view!", 6, total, home_slide=slides[0], sim_slide=slides[3])
    b3d = add_btn(s6, 0.48, 1.48, 2.30, 0.38, "▶ Click: Send Clock Wave", primary=True, font_size=9.5)
    add_btn(s6, 2.95, 1.48, 2.20, 0.38, "← Back to 2D Schematic", active=False, font_size=9.5, jump_to=slides[3])

    pcb = s6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.65), Inches(2.05), Inches(12.03), Inches(3.85))
    pcb.adjustments[0] = 0.04; pcb.fill.solid(); pcb.fill.fore_color.rgb = WHITE
    pcb.line.color.rgb = EMERALD; pcb.line.width = Pt(2.0)
    apply_3d_soft(pcb, extrude_pt=12.0, extrude_hex="6EE7B7", camera="perspectiveAbove", rot_x=16, glow_hex="10B981")
    add_card(s6, 1.00, 2.32, 5.45, 2.58, "Upper Bay [7:4]  (Hex D = 13)", [], fill=BG_MINT_SOFT, title_size=11.0, glow=True)
    add_card(s6, 6.88, 2.32, 5.45, 2.58, "Lower Bay [3:0]  (Hex 2 = 2)", [], fill=BG_MINT_SOFT, title_size=11.0, glow=True)

    cubes = []
    bits3d = [1, 1, 0, 1, 0, 0, 1, 0]
    for i, bv in enumerate(bits3d):
        cx = (1.26 + i * 1.25) if i < 4 else (2.15 + i * 1.25)
        cy = 3.05 if bv == 1 else 3.24
        cb = s6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(cx), Inches(cy), Inches(1.02), Inches(1.18))
        cb.adjustments[0] = 0.14
        cb.fill.solid(); cb.fill.fore_color.rgb = EMERALD if bv else WHITE
        cb.line.color.rgb = EMERALD_DARK if bv else BORDER_SLATE; cb.line.width = Pt(1.7 if bv else 1.3)
        apply_3d_soft(cb, extrude_pt=12.0 if bv else 5.0, extrude_hex="064E3B" if bv else "CBD5E1", glow_hex="10B981" if bv else None)
        tf = cb.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p0 = tf.paragraphs[0]; p0.alignment = PP_ALIGN.CENTER
        r0 = p0.add_run(); r0.text = str(bv); r0.font.name = "Consolas"; r0.font.size = Pt(22); r0.font.bold = True; r0.font.color.rgb = WHITE if bv else TEXT_MAIN
        p1 = tf.add_paragraph(); p1.alignment = PP_ALIGN.CENTER
        r1 = p1.add_run(); r1.text = f"Q{7-i}"; r1.font.name = "Consolas"; r1.font.size = Pt(8.8); r1.font.bold = True; r1.font.color.rgb = BG_MINT_TINT if bv else TEXT_SUB
        cubes.append(cb)
    add_wire(s6, 1.00, 5.32, 12.33, 5.32, active=True, width_pt=3.0, dashed=True)
    orb3d = add_orb(s6, 1.35, 5.32, size=0.28)
    add_card(s6, 0.65, 6.08, 12.03, 0.90, "Why 3D Helps Visual Learners", ["Every green cube sticking up is a '1' bit and every flat white tile is a '0'. Watch them shift together when the clock pulse travels down the rail!"], title_size=10.5, body_size=9.8)
    add_transition(s6, "switch", "r")
    add_animations_and_triggers(s6, [{"trigger": "with", "target": cubes, "kind": "zoom", "dur": 480}], [{"button": b3d, "events": [{"trigger": "with", "target": orb3d, "kind": "motion", "dur": 900, "path": "M 0 0 L 0.78 0 E"}, {"trigger": "after", "target": [c for c, b in zip(cubes, bits3d) if b], "kind": "pulse", "dur": 560}]}])

    # --------------------------------------------------------------------------
    # SLIDE 7: Subcircuits 1 & 2 — UsrBitCell & Usr4BitSlice
    # --------------------------------------------------------------------------
    s7 = slides[6]
    add_bg(s7, bg_grid)
    add_simple_header(s7, "5. Subcircuits 1 & 2", "Inside the Memory Boxes: UsrBitCell & Usr4BitSlice", "1 single bit cell (4:1 Rule Picker + Flip-Flop) repeated 4 times to build an IC 74LS194 nibble slice", 7, total, home_slide=slides[0], sim_slide=slides[3])
    b_sub1 = add_btn(s7, 0.48, 1.48, 2.35, 0.36, "▶ Click: Simulate Cell & Slice", primary=True, font_size=9.2)

    # Left Box: UsrBitCell
    add_canvas_box(s7, 0.48, 1.94, 6.05, 3.65, "Subcircuit 1: UsrBitCell (1-Bit Box)", "Bharat (252U1R1236)")
    for yy, vv, ll, aa in [(2.65,"0","Hold_Q",False),(3.08,"1","Right_In",True),(3.51,"1","Left_In",False),(3.94,"1","Par_In",False),(4.58,"0 1","S[1:0]",True)]:
        add_pin(s7, 1.72, yy, 0.42, 0.25, vv, ll, True, aa)
        add_wire(s7, 2.14, yy + 0.125, 2.75, yy + 0.125, active=aa, dashed=aa)
    mux = add_trapezoid(s7, 2.75, 2.65, 0.62, 1.42, "4:1\nMUX", active=True)
    add_wire(s7, 3.37, 3.36, 3.90, 3.36, active=True, dashed=True)
    dff = add_card(s7, 3.90, 2.75, 1.15, 1.25, "D-FF", ["D = 1", "CLK ↑ locks"], title_size=10.2, body_size=8.4, glow=True)
    add_wire(s7, 5.05, 3.36, 5.38, 3.36, active=True, dashed=True)
    add_led(s7, 5.48, 3.36, on=True, val="1", label="Q", r=0.11)
    orb7a = add_orb(s7, 2.22, 3.20)

    # Right Box: Usr4BitSlice
    add_canvas_box(s7, 6.80, 1.94, 6.05, 3.65, "Subcircuit 2: Usr4BitSlice (4-Bit IC 74LS194)", "Srijani (252U1R1232)")
    add_pin(s7, 7.82, 2.55, 0.85, 0.25, "1 0 1 0", "D[3:0]", True, False)
    add_pin(s7, 7.92, 3.26, 0.34, 0.25, "1", "SR_In", True, True)
    add_wire(s7, 8.26, 3.38, 8.55, 3.38, active=True, dashed=True)
    sl_cells = []
    for bi, (bn, bv, act) in enumerate([("Bit3","1",True),("Bit2","1",True),("Bit1","0",False),("Bit0","1",True)]):
        bx = 8.55 + bi * 0.90
        c = add_card(s7, bx, 3.00, 0.78, 1.05, bn, [f"Q={bv}"], fill=BG_MINT_SOFT if act else WHITE, title_size=9.2, body_size=8.5, glow=act)
        sl_cells.append(c[0])
        if bi < 3: add_wire(s7, bx + 0.78, 3.45, bx + 0.90, 3.45, active=True, dashed=True)
    add_pin(s7, 11.45, 4.45, 0.88, 0.25, "1 1 0 1", "Q[3:0]", False, True)
    add_pin(s7, 11.75, 4.92, 0.32, 0.25, "1", "SO_L", False, True)
    orb7b = add_orb(s7, 8.55, 3.45)

    add_card(s7, 0.48, 5.78, 6.05, 1.18, "How UsrBitCell Works (Simple)", ["The 4:1 MUX acts like a railroad track switch: S[1:0] decides which wire reaches the D Flip-Flop before the Clock rings."], title_size=10.5, body_size=9.4)
    add_card(s7, 6.80, 5.78, 6.05, 1.18, "How Usr4BitSlice Works (Simple)", ["Four cells stand in a row (Bit 3 -> Bit 0). Two slices connect via SO_R/SO_L to make our full 8-bit register!"], title_size=10.5, body_size=9.4)
    add_transition(s7, "push", "r")
    add_animations_and_triggers(s7, [{"trigger": "with", "target": [orb7a, orb7b], "kind": "pulse", "dur": 460}], [{"button": b_sub1, "events": [{"trigger": "with", "target": orb7a, "kind": "motion", "dur": 750, "path": "M 0 0 L 0.24 0 E"}, {"trigger": "with", "target": orb7b, "kind": "motion", "dur": 750, "path": "M 0 0 L 0.22 0 E"}, {"trigger": "after", "target": [mux, dff[0]] + sl_cells, "kind": "pulse", "dur": 520}]}])

    # --------------------------------------------------------------------------
    # SLIDE 8: Subcircuit 3 — ShiftFeedbackUnit ("Who Fills the Empty Seat?")
    # --------------------------------------------------------------------------
    s8 = slides[7]
    add_bg(s8, bg_grid)
    add_simple_header(s8, "6. Subcircuit 3 (Own Touch)", "ShiftFeedbackUnit: Who Fills the Empty End Seat?", "When all 8 bits shift sideways, 1 end seat opens up — F[1:0] picks which smart loop fills it!", 8, total, home_slide=slides[0], sim_slide=slides[3])
    b_fb = add_btn(s8, 0.48, 1.48, 2.35, 0.36, "▶ Click: Simulate Loop Router", primary=True, font_size=9.2)

    add_canvas_box(s8, 0.48, 1.94, 12.37, 3.68, "Subcircuit 3: ShiftFeedbackUnit (Dual 4:1 Smart Multiplexers)", "Abhiram (252U1R1234)")
    for yy, vv, ll, aa in [(2.55,"0","Ext_SR",False),(2.98,"1","Ext_SL",False),(3.41,"1","Q7 (MSB)",False),(3.84,"0","Q0 (LSB)",True),(4.55,"0 1","F[1:0]",True)]:
        add_pin(s8, 2.10, yy, 0.44, 0.25, vv, ll, True, aa)
        add_wire(s8, 2.54, yy + 0.125, 4.10, yy + 0.125, active=aa, dashed=aa)
    add_gate_not(s8, 3.15, 3.58, active=False, label="~Q7")
    msr = add_trapezoid(s8, 4.10, 2.50, 0.78, 1.15, "4:1\nSR_MUX", active=True)
    msl = add_trapezoid(s8, 4.10, 4.02, 0.78, 1.15, "4:1\nSL_MUX", active=True)
    add_wire(s8, 4.88, 3.08, 5.55, 3.30, active=True, dashed=True)
    add_wire(s8, 4.88, 4.58, 5.55, 4.20, active=True, dashed=True)

    fb_modes = add_card(s8, 5.55, 2.75, 4.10, 2.12, "Active Mode: F=01 Merry-Go-Round", [
        ["00 Outside Pin:", "Takes fresh input from Ext_SR / Ext_SL."],
        ["01 Merry-Go-Round:", "Wraps Q0 around to Q7 (zero lost bits!)."],
        ["10 Sign Copycat:", "Copies Q7 to preserve negative sign (ASR ÷2)."],
        ["11 Magic Mirror:", "Feeds inverted ~Q7 / ~Q0 for Johnson Ring."],
    ], title_size=11.0, body_size=9.2, glow=True)
    add_wire(s8, 9.65, 3.35, 10.65, 3.35, active=True, dashed=True)
    add_wire(s8, 9.65, 4.35, 10.65, 4.35, active=True, dashed=True)
    add_pin(s8, 10.65, 3.22, 0.42, 0.25, "0", "SR_Out", False, True)
    add_pin(s8, 10.65, 4.22, 0.42, 0.25, "1", "SL_Out", False, True)
    orb8 = add_orb(s8, 2.70, 3.96)
    add_4_steps_row(s8, [
        ("1. Edge Bits Enter", "Ext_SR, Ext_SL, Q7, Q0 & ~Q7 arrive at ShiftFeedbackUnit."),
        ("2. F[1:0] Chooses Trick", "F=01 selects Circular Rotate inside both 4:1 MUXes."),
        ("3. Cross-Loop Output", "SR_Out grabs Q0 while SL_Out grabs Q7 effortlessly."),
        ("4. Fills Empty Box", "Empty end seat receives the chosen bit on the next clock!"),
    ], active_idx=4, y=5.82)
    add_transition(s8, "push", "r")
    add_animations_and_triggers(s8, [{"trigger": "with", "target": orb8, "kind": "pulse", "dur": 460}], [{"button": b_fb, "events": [{"trigger": "with", "target": orb8, "kind": "motion", "dur": 850, "path": "M 0 0 L 0.55 0 E"}, {"trigger": "after", "target": [msr, msl, fb_modes[0]], "kind": "pulse", "dur": 520}]}])

    # --------------------------------------------------------------------------
    # SLIDE 9: Subcircuits 4 & 5 — StatusFlagUnit & ClockAndModeUnit (ANSI Gates!)
    # --------------------------------------------------------------------------
    s9 = slides[8]
    add_bg(s9, bg_grid)
    add_simple_header(s9, "7. Subcircuits 4 & 5", "Real ANSI Logic Gates: Status Flags & Safe Clock Decoder", "Left: NOR8, XOR8 & Sign gates light 3 helper lamps  •  Right: AND/OR clock + 2-to-4 Mode Decoder", 9, total, home_slide=slides[0], sim_slide=slides[3])
    b_gates = add_btn(s9, 0.48, 1.48, 2.45, 0.36, "▶ Click: Simulate Logic Gates", primary=True, font_size=9.2)

    # Left: StatusFlagUnit with ANSI NOR8 + XOR8
    add_canvas_box(s9, 0.48, 1.94, 6.05, 3.68, "Subcircuit 4: StatusFlagUnit (ANSI NOR8 & XOR8)", "Ashish (252U1R1233)")
    add_pin(s9, 1.20, 2.52, 1.32, 0.24, "1 0 1 0 0 1 0 1", "Q[7:0]", True, True)
    add_wire(s9, 2.52, 2.64, 2.86, 2.64, active=True)
    spl9 = add_trapezoid(s9, 2.86, 2.34, 0.55, 0.64, "4:7\nSplit", active=True)
    add_wire(s9, 3.41, 2.48, 4.82, 2.48, active=True)
    add_wire(s9, 3.41, 2.78, 4.82, 2.78, active=True)
    add_pin(s9, 4.82, 2.36, 0.66, 0.23, "1010", "Hi (A)", False, True)
    add_pin(s9, 4.82, 2.68, 0.66, 0.23, "0101", "Lo (5)", False, True)
    add_poly(s9, [(2.66, 2.64), (2.66, 3.55), (3.45, 3.55)], active=True, dashed=True)
    add_poly(sl_s := s9, [(2.66, 3.55), (2.66, 4.35), (3.45, 4.35)], active=True, dashed=True)
    add_poly(s9, [(2.66, 4.35), (2.66, 5.12), (4.85, 5.12)], active=True, dashed=True)
    gnor = add_gate_or(s9, 3.45, 3.25, 0.86, 0.58, active=True, label="NOR8", bubble=True)
    gxor = add_gate_or(s9, 3.45, 4.05, 0.86, 0.58, active=True, label="XOR8", xor=True)
    add_wire(s9, 4.41, 3.54, 4.85, 3.54, active=False)
    add_wire(s9, 4.31, 4.34, 4.85, 4.34, active=False)
    add_led(s9, 4.95, 3.54, on=False, val="0", label="Zero_Z", r=0.10)
    add_led(s9, 4.95, 4.34, on=False, val="0", label="Parity_P", r=0.10)
    add_led(s9, 4.95, 5.12, on=True, val="1", label="Sign_N", r=0.10)
    orb9a = add_orb(s9, 2.66, 3.55)

    # Right: ClockAndModeUnit with ANSI AND / OR / NOT
    add_canvas_box(s9, 6.80, 1.94, 6.05, 3.68, "Subcircuit 5: ClockAndModeUnit (AND/OR/NOT)", "Ashish (252U1R1233)")
    add_pin(s9, 7.65, 2.40, 0.30, 0.22, "0", "CLK_St", True, False)
    add_pin(s9, 7.65, 2.74, 0.30, 0.22, "0", "AutoEN", True, False)
    add_wire(s9, 7.95, 2.51, 9.65, 2.51, active=False)
    add_wire(s9, 7.95, 2.85, 8.45, 2.85, active=False)
    gand_c = add_gate_and(s9, 8.45, 2.68, 0.68, 0.42, active=False, label="AND")
    add_wire(s9, 9.13, 2.89, 9.65, 2.89, active=False)
    gor_c = add_gate_or(s9, 9.65, 2.42, 0.78, 0.52, active=False, label="OR")
    add_wire(s9, 10.43, 2.68, 11.15, 2.68, active=False)
    add_pin(s9, 11.15, 2.56, 0.34, 0.23, "0", "CLK_Out", False, False)

    add_pin(s9, 7.60, 3.74, 0.40, 0.23, "0 1", "S[1:0]", True, True)
    add_wire(s9, 8.00, 3.85, 8.10, 3.85, active=True)
    add_trapezoid(s9, 8.10, 3.60, 0.38, 0.46, "0:1", active=True)
    add_wire(s9, 8.48, 3.72, 8.65, 3.62, active=True)
    add_wire(s9, 8.48, 3.94, 8.65, 4.14, active=False)
    n1 = add_gate_not(s9, 8.65, 3.50, w=0.30, h=0.24, active=True, label="~S1")
    n0 = add_gate_not(s9, 8.65, 4.02, w=0.30, h=0.24, active=False, label="~S0")
    add_wire(s9, 9.05, 3.62, 9.05, 5.10, active=True)
    add_wire(s9, 9.22, 4.14, 9.22, 5.10, active=False)
    dec_g = []
    for idx, (gy, gl, ll, ga) in enumerate([(3.48,"~S1~S0","Hold",False),(3.96,"~S1·S0","ShR",True),(4.44,"S1~S0","ShL",False),(4.92,"S1·S0","Load",False)]):
        add_wire(s9, 9.05 if idx < 2 else 9.22, gy + 0.12, 9.55, gy + 0.12, active=ga, dashed=ga)
        dg = add_gate_and(s9, 9.55, gy, 0.72, 0.34, active=ga, label=gl)
        dec_g.append(dg)
        add_wire(s9, 10.27, gy + 0.17, 11.05, gy + 0.17, active=ga, dashed=ga)
        add_led(s9, 11.16, gy + 0.17, on=ga, val="1" if ga else "0", label=ll, r=0.095)
    orb9b = add_orb(s9, 8.20, 4.13)

    add_card(s9, 0.48, 5.78, 6.05, 1.18, "3 Helper Lamps (Plain English)", ["Zero = All 8 boxes 0? (NOR8)  •  Parity = Odd number of 1s? (XOR8)  •  Sign = Leftmost box Q7 equal to 1?"], title_size=10.5, body_size=9.4)
    add_card(s9, 6.80, 5.78, 6.05, 1.18, "Safe Clock Bell & Mode Lights", ["Safely combines Manual & Auto clocks (AND + OR), then 2 NOTs + 4 ANDs light only the 1 active mode lamp!"], title_size=10.5, body_size=9.4)
    add_transition(s9, "prism", "r")
    add_animations_and_triggers(s9, [{"trigger": "with", "target": [orb9a, orb9b], "kind": "pulse", "dur": 460}], [{"button": b_gates, "events": [{"trigger": "with", "target": orb9a, "kind": "motion", "dur": 750, "path": "M 0 0 L 0.16 0 E"}, {"trigger": "with", "target": orb9b, "kind": "motion", "dur": 750, "path": "M 0 0 L 0.18 0 E"}, {"trigger": "after", "target": [gnor[0], gxor[-1], dec_g[1]], "kind": "pulse", "dur": 520}]}])

    # --------------------------------------------------------------------------
    # SLIDE 10: 8 Proven Test Cases (TC-1 to TC-8)
    # --------------------------------------------------------------------------
    s10 = slides[9]
    add_bg(s10, bg_grid)
    add_simple_header(s10, "8. Test Results", "All 8 Test Cases Verified (8 / 8 PASS)", "Every mode, signed shift, asynchronous reset, and Johnson ring sequence tested & confirmed", 10, total, home_slide=slides[0], sim_slide=slides[3])
    trows = [
        ["TC-1", "Parallel Broadside Load", "S=11, D=0xA5", "0x00", "0xA5 (10100101)", "Copied all 8 switches cleanly", "PASS"],
        ["TC-2", "Data Hold Immunity", "S=00, D=0x00", "0xA5", "0xA5 (10100101)", "Ignored changes, froze 0xA5", "PASS"],
        ["TC-3", "Logical Shift Right", "S=01, F=00, SR=0", "0xA5", "0x52 (01010010)", "Shifted right, 0 entered Q7", "PASS"],
        ["TC-4", "Serial Shift Left", "S=10, F=00, SL=1", "0x52", "0xA5 (10100101)", "Shifted left, 1 entered Q0", "PASS"],
        ["TC-5", "Circular Rotate Right", "S=01, F=01", "0xA5", "0xD2 (11010010)", "Q0 wrapped cleanly to Q7", "PASS"],
        ["TC-6", "Signed Arithmetic ShR", "S=01, F=10 (-42)", "0xD6", "0xEB (-21)", "Sign Q7=1 preserved (-42÷2)", "PASS"],
        ["TC-7", "Asynchronous Reset", "CLR=1 (Immediate)", "0xEB", "0x00 (00000000)", "Instant reset, Zero_Z = 1", "PASS"],
        ["TC-8", "Johnson Twisted Ring", "S=01, F=11 (~Q7)", "0x00", "0x80 (10000000)", "Inverted ~Q7=1 fed into Q7", "PASS"],
    ]
    tbl = s10.shapes.add_table(9, 7, Inches(0.48), Inches(1.62), Inches(12.37), Inches(5.18)).table
    for ci, w in enumerate([0.75, 2.20, 1.95, 0.90, 2.25, 3.22, 1.10]):
        tbl.columns[ci].width = Inches(w)
    for ci, h in enumerate(["ID", "Test Name", "Inputs", "Start", "Result Q'", "What Happened (Simple)", "Status"]):
        c = tbl.cell(0, ci); c.fill.solid(); c.fill.fore_color.rgb = EMERALD; c.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = c.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
        r = p.add_run(); r.text = h; r.font.name = "Segoe UI"; r.font.size = Pt(10.0); r.font.bold = True; r.font.color.rgb = WHITE
    for ri, rw in enumerate(trows):
        bg = WHITE if ri % 2 == 0 else BG_MINT_SOFT
        for ci, val in enumerate(rw):
            c = tbl.cell(ri + 1, ci); c.fill.solid(); c.fill.fore_color.rgb = bg; c.vertical_anchor = MSO_ANCHOR.MIDDLE
            p = c.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.CENTER if ci in (0, 3, 6) else PP_ALIGN.LEFT
            r = p.add_run(); r.text = val
            r.font.name = "Consolas" if ci in (0, 2, 3, 4, 6) else "Segoe UI"; r.font.size = Pt(9.4)
            r.font.bold = (ci in (0, 6)); r.font.color.rgb = EMERALD if ci == 6 else (TEXT_MAIN if ci in (0, 1) else TEXT_MUTED)
    add_transition(s10, "vortex", "r")

    # --------------------------------------------------------------------------
    # SLIDE 11: Control Truth Tables & Core Equations
    # --------------------------------------------------------------------------
    s11 = slides[10]
    add_bg(s11, bg_grid)
    add_simple_header(s11, "9. Truth Tables", "Simple Rule Tables & Core Hardware Equations", "Exact mathematical rules behind S[1:0], F[1:0], Clock Gating, and Status Lamps", 11, total, home_slide=slides[0], sim_slide=slides[3])
    t1 = s11.shapes.add_table(5, 4, Inches(0.48), Inches(1.62), Inches(6.00), Inches(2.55)).table
    for ci, w in enumerate([0.90, 1.50, 2.15, 1.45]): t1.columns[ci].width = Inches(w)
    for ci, h in enumerate(["S1 S0", "Mode", "Next Value Q(t+1)", "Mode LED"]):
        c = t1.cell(0, ci); c.fill.solid(); c.fill.fore_color.rgb = EMERALD
        r = c.text_frame.paragraphs[0].add_run(); r.text = h; r.font.name = "Segoe UI"; r.font.size = Pt(9.8); r.font.bold = True; r.font.color.rgb = WHITE
    for ri, rw in enumerate([["0 0","Data Hold","Qi(t) (Keep)","M_Hold"],["0 1","Shift Right","Q(i+1), Q7=SR_Out","M_ShR"],["1 0","Shift Left","Q(i-1), Q0=SL_Out","M_ShL"],["1 1","Parallel Load","Di (Copy Input)","M_Load"]]):
        for ci, v in enumerate(rw):
            c = t1.cell(ri+1, ci); c.fill.solid(); c.fill.fore_color.rgb = WHITE if ri%2==0 else BG_MINT_SOFT
            r = c.text_frame.paragraphs[0].add_run(); r.text = v; r.font.name = "Consolas" if ci in (0,2,3) else "Segoe UI"; r.font.size = Pt(9.4); r.font.color.rgb = TEXT_MAIN

    t2 = s11.shapes.add_table(5, 4, Inches(6.85), Inches(1.62), Inches(6.00), Inches(2.55)).table
    for ci, w in enumerate([0.90, 1.90, 1.60, 1.60]): t2.columns[ci].width = Inches(w)
    for ci, h in enumerate(["F1 F0", "Feedback Style", "SR_Out (Q7)", "SL_Out (Q0)"]):
        c = t2.cell(0, ci); c.fill.solid(); c.fill.fore_color.rgb = EMERALD_DEEP
        r = c.text_frame.paragraphs[0].add_run(); r.text = h; r.font.name = "Segoe UI"; r.font.size = Pt(9.8); r.font.bold = True; r.font.color.rgb = WHITE
    for ri, rw in enumerate([["0 0","External Serial","Ext_SR","Ext_SL"],["0 1","Circular Rotate","Q0 (LSB)","Q7 (MSB)"],["1 0","Arithmetic ASR","Q7 (Sign Copy)","0 (Pad)"],["1 1","Johnson Ring","~Q7 (Invert)","~Q0 (Invert)"]]):
        for ci, v in enumerate(rw):
            c = t2.cell(ri+1, ci); c.fill.solid(); c.fill.fore_color.rgb = WHITE if ri%2==0 else BG_MINT_SOFT
            r = c.text_frame.paragraphs[0].add_run(); r.text = v; r.font.name = "Consolas" if ci in (0,2,3) else "Segoe UI"; r.font.size = Pt(9.4); r.font.color.rgb = TEXT_MAIN

    add_card(s11, 0.48, 4.45, 12.37, 2.45, "Core Hardware Equations", [
        ["1. Bit Cell MUX Formula:", "Di_next = S1'·S0'·Qi  +  S1'·S0·Right_In  +  S1·S0'·Left_In  +  S1·S0·Di"],
        ["2. Instant Clear (CLR=1):", "Resets all 8 D Flip-Flops to 00000000 immediately without waiting for Clock."],
        ["3. Status Flags & Clock:", "Zero = ~(Q7|...|Q0)   |   Parity = Q7^...^Q0   |   Sign = Q7   |   CLK_Out = (Auto_EN & Auto_CLK) | CLK_Step"],
    ], title_size=12.5, body_size=10.6, glow=True)
    add_transition(s11, "push", "r")

    # --------------------------------------------------------------------------
    # SLIDE 12: Real CircuitVerse Screenshots (All 6 Actual Project Captures)
    # --------------------------------------------------------------------------
    s12 = slides[11]
    add_bg(s12, bg_grid)
    add_simple_header(s12, "10. Live CircuitVerse Captures", "Actual Screenshots From Our Verified CircuitVerse Project", "Every subcircuit room simulated and verified with zero wire collisions", 12, total, home_slide=slides[0], sim_slide=slides[3])
    caps = [("1. 8-Bit USR System", shots_dir / "Main.png"), ("2. UsrBitCell", shots_dir / "Cell.png"), ("3. Usr4BitSlice", shots_dir / "Slice.png"), ("4. ShiftFeedbackUnit", shots_dir / "Feedback.png"), ("5. StatusFlagUnit", shots_dir / "Flags.png"), ("6. ClockAndModeUnit", shots_dir / "Clock.png")]
    for i, (cl, cp) in enumerate(caps):
        bx, by = 0.48 + (i % 3) * 4.20, 1.56 + (i // 3) * 2.75
        bz = s12.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(bx), Inches(by), Inches(4.00), Inches(2.58))
        bz.adjustments[0] = 0.04; bz.fill.solid(); bz.fill.fore_color.rgb = WHITE; bz.line.color.rgb = EMERALD; bz.line.width = Pt(1.4)
        apply_3d_soft(bz, extrude_pt=4.0, extrude_hex="A7F3D0")
        hd = s12.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(bx + 0.05), Inches(by + 0.05), Inches(3.90), Inches(0.28))
        hd.fill.solid(); hd.fill.fore_color.rgb = BG_MINT_SOFT; hd.line.fill.background()
        lb = s12.shapes.add_textbox(Inches(bx + 0.14), Inches(by + 0.07), Inches(3.7), Inches(0.24))
        lb.text_frame.margin_top = 0; rl = lb.text_frame.paragraphs[0].add_run(); rl.text = cl; rl.font.name = "Consolas"; rl.font.size = Pt(8.8); rl.font.bold = True; rl.font.color.rgb = EMERALD_DEEP
        if cp.exists():
            with Image.open(cp) as im: iw, ih = im.size
            aw, ah, rt = 3.82, 2.15, iw / max(1, ih)
            if aw / ah > rt: ph = ah; pw = ph * rt
            else: pw = aw; ph = pw / rt
            s12.shapes.add_picture(str(cp), Inches(bx + (4.00 - pw) / 2), Inches(by + 0.36 + (ah - ph) / 2), width=Inches(pw), height=Inches(ph))
    add_transition(s12, "prism", "r")

    # --------------------------------------------------------------------------
    # SLIDE 13: Real-World Uses, Website Features & Future Hardware Roadmap
    # --------------------------------------------------------------------------
    s13 = slides[12]
    add_bg(s13, bg_grid)
    add_simple_header(s13, "11. Uses & Future Features", "Real-World Uses, Website Capabilities & Future Upgrades", "How shift registers power modern devices + the interactive features & future roadmap from our website", 13, total, home_slide=slides[0], sim_slide=slides[3])
    c_u = add_card(s13, 0.48, 1.60, 3.95, 5.25, "Real-World Uses", [
        ["CPUs & ALUs:", "Fast ×2 / ÷2 math via signed arithmetic shifting."],
        ["Serial Links (USB / UART):", "Converts 8-bit CPU bytes into 1 wire stream (PISO/SIPO)."],
        ["LED Displays & SPI:", "Controls many pins using just 3 wires."],
        ["Current Limit:", "Fixed at 8 bits & 1 shift per clock tick."],
    ], title_size=12.5, body_size=10.0)
    c_w = add_card(s13, 4.68, 1.60, 3.95, 5.25, "Website Features (Here Too!)", [
        ["2D <-> 3D Switcher:", "Flip between flat wires and 3D green blocks."],
        ["4-Step Beginner Story:", "Explains every step clearly in plain English."],
        ["All 6 Subcircuit Tabs:", "Explore every gate inside each module."],
        ["One-Click 8 Tests:", "Replay TC-1 through TC-8 automatically."],
    ], accent=EMERALD_BRIGHT, fill=BG_MINT_SOFT, title_size=12.5, body_size=10.0, glow=True)
    c_f = add_card(s13, 8.88, 1.60, 3.95, 5.25, "Future Hardware Upgrades", [
        ["16 / 32-Bit Expansion:", "Plug in extra Usr4BitSlice chips effortlessly."],
        ["Tri-State Bus Output (OE):", "Share one common CPU data bus cleanly."],
        ["Barrel Shifter Upgrade:", "Shift any number of bits in 1 clock cycle."],
        ["Verilog & Waveform View:", "Export FPGA hardware code + signal graphs."],
    ], accent=EMERALD_DEEP, title_size=12.5, body_size=10.0)
    add_transition(s13, "switch", "r")
    add_animations_and_triggers(s13, [{"trigger": "with", "target": [c_u[0], c_w[0], c_f[0]], "kind": "fly_b", "dur": 500}])

    # --------------------------------------------------------------------------
    # SLIDE 14: Live Demo Launch & Conclusion (LG-4 Equal 20% Credits)
    # --------------------------------------------------------------------------
    s14 = slides[13]
    add_bg(s14, bg_clean)
    add_simple_header(s14, "12. Live Demonstration", "Thank You! Ready for Live CircuitVerse & Website Demo", "Click any button below during viva to open the interactive web simulator, live CircuitVerse circuit, or replay slides", 14, total, home_slide=slides[0], sim_slide=slides[3])
    add_card(s14, 0.48, 1.62, 12.37, 2.35, "Learning Group 4 (LG-4) — Summary of Verified Work", [
        ["Complete 6-Scope Design:", "Main 8-Bit USR + UsrBitCell + Usr4BitSlice + ShiftFeedbackUnit + StatusFlagUnit + ClockAndModeUnit (8/8 Test Cases PASS)."],
        ["Equal 20% Team Contribution:", "Syed Israr Hussain (252U1R1235)  •  Sylada Sai Manikanta Bharat (252U1R1236)  •  Yerram Srijani (252U1R1232)  •  Sure Abhiram (252U1R1234)  •  Ashish (252U1R1233)."],
    ], title_size=13.0, body_size=10.6, glow=True)

    add_btn(s14, 0.48, 4.30, 4.00, 0.65, "Open Interactive Website (Vercel) ↗", primary=True, font_size=10.8, web_url=VERCEL_URL)
    add_btn(s14, 4.66, 4.30, 4.00, 0.65, "Open Live CircuitVerse Project ↗", active=False, font_size=10.8, web_url=CIRCUITVERSE_URL)
    add_btn(s14, 8.85, 4.30, 4.00, 0.65, "Open GitHub Repository ↗", active=False, font_size=10.8, web_url=GITHUB_URL)

    add_btn(s14, 2.90, 5.35, 3.60, 0.50, "← Replay 2D Main Simulator", active=False, font_size=10.2, jump_to=slides[3])
    add_btn(s14, 6.83, 5.35, 3.60, 0.50, "↺ Back to Introduction (LG-4)", active=False, font_size=10.2, jump_to=slides[0])
    add_transition(s14, "fade")

    out_pptx.parent.mkdir(parents=True, exist_ok=True)
    prs.save(str(out_pptx))
    print(f"Built {total}-slide simple interactive PPTX: {out_pptx} ({out_pptx.stat().st_size} bytes)")


def audit_and_export(pptx_path: Path, render_dir: Path):
    render_dir.mkdir(parents=True, exist_ok=True)
    pp = win32com.client.Dispatch("PowerPoint.Application")
    pres = pp.Presentations.Open(str(pptx_path), WithWindow=False)
    rep = []
    for idx in range(1, pres.Slides.Count + 1):
        sl = pres.Slides(idx)
        tl = sl.TimeLine
        iq = tl.InteractiveSequences.Count
        ie = sum(tl.InteractiveSequences(k).Count for k in range(1, iq + 1)) if iq else 0
        rep.append((idx, int(sl.SlideShowTransition.EntryEffect), int(sl.Hyperlinks.Count), int(tl.MainSequence.Count), iq, ie))
        sl.Export(str(render_dir / f"slide_{idx:02d}.png"), "PNG", 1600, 900)
    pres.SaveAs(str(render_dir / "COA_Simple_14_Preview.pdf"), 32)
    pres.Close()
    pp.Quit()
    print(f"Audited {len(rep)} slides, links={sum(x[2] for x in rep)}, interactive_effects={sum(x[5] for x in rep)}")
    for row in rep:
        print(f"Slide {row[0]:02d}: effect={row[1]} links={row[2]} main={row[3]} trig={row[4]}({row[5]})")


if __name__ == "__main__":
    root = Path(r"c:\Users\ISRAR HUSSAIN\OneDrive\Documents\scam")
    shots = root / "COA-Project" / "public" / "screenshots"
    assets = Path(r"C:\Users\ISRAR HUSSAIN\.gemini\antigravity\brain\14fa43fa-9d0c-4c94-a61f-1c585cd5981b\scratch\ppt_simple_assets")
    renders = Path(r"C:\Users\ISRAR HUSSAIN\.gemini\antigravity\brain\14fa43fa-9d0c-4c94-a61f-1c585cd5981b\scratch\ppt_simple_renders")
    out = root / "COA_Project_8Bit_USR_Simple_Interactive.pptx"
    build_simple_deck(out, shots, assets)
    audit_and_export(out, renders)
