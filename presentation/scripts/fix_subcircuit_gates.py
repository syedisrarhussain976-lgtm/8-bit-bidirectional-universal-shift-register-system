"""Fix subcircuit logic gate geometries, wire connections, missing Auto_CLK / ~Q7 connections,
label clipping (Parity_P, 4:1 MUX, ~S1), and spotlight box bounds on Slides 4, 8, 9, and 10
of COA_Project_8Bit_USR_ProSim_Fade.pptx, while preserving all Clean Fade transitions
and pro step-by-step simulation animations.
"""

import shutil
from pathlib import Path
from lxml import etree
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt
import win32com.client

from upgrade_pro_sim_animations import TimingBuilder

NS_A = "http://schemas.openxmlformats.org/drawingml/2006/main"
NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"
A = lambda t: f"{{{NS_A}}}{t}"
P = lambda t: f"{{{NS_P}}}{t}"

BG_MINT_SOFT = RGBColor(0xEC, 0xFD, 0xF5)
EMERALD = RGBColor(0x05, 0x96, 0x69)
EMERALD_BRIGHT = RGBColor(0x10, 0xB9, 0x81)
EMERALD_DEEP = RGBColor(0x06, 0x4E, 0x3B)
EMERALD_DARK = RGBColor(0x04, 0x78, 0x57)
TEXT_MAIN = RGBColor(0x0F, 0x17, 0x2A)
TEXT_MUTED = RGBColor(0x47, 0x55, 0x69)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
SLATE_WIRE = RGBColor(0x94, 0xA3, 0xB8)
BLUE_OUT = RGBColor(0x25, 0x63, 0xEB)
BLUE_DARK = RGBColor(0x1E, 0x40, 0xAF)
AMBER_RING = RGBColor(0xF5, 0x9E, 0x0B)
DARK_STEP_BG = RGBColor(0x06, 0x2E, 0x22)


def set_cust_geom(shape, paths_cmds, w=1000, h=1000):
    spPr = shape._element.spPr
    for tag in ("prstGeom", "custGeom"):
        old = spPr.find(A(tag))
        if old is not None:
            spPr.remove(old)
    cg = etree.SubElement(spPr, A("custGeom"))
    for t in ("avLst", "gdLst", "ahLst", "cxnLst"):
        etree.SubElement(cg, A(t))
    etree.SubElement(cg, A("rect"), l="0", t="0", r="r", b="b")
    pl = etree.SubElement(cg, A("pathLst"))
    for pc in paths_cmds:
        pe = etree.SubElement(pl, A("path"), w=str(w), h=str(h), fill="norm" if pc.get("fill", True) else "none")
        for cmd in pc["cmds"]:
            op = cmd[0]
            if op == "M":
                etree.SubElement(etree.SubElement(pe, A("moveTo")), A("pt"), x=str(cmd[1]), y=str(cmd[2]))
            elif op == "L":
                etree.SubElement(etree.SubElement(pe, A("lnTo")), A("pt"), x=str(cmd[1]), y=str(cmd[2]))
            elif op == "C":
                cb = etree.SubElement(pe, A("cubicBezTo"))
                etree.SubElement(cb, A("pt"), x=str(cmd[1]), y=str(cmd[2]))
                etree.SubElement(cb, A("pt"), x=str(cmd[3]), y=str(cmd[4]))
                etree.SubElement(cb, A("pt"), x=str(cmd[5]), y=str(cmd[6]))
            elif op == "Z":
                etree.SubElement(pe, A("close"))


def add_pin(slide, x, y, w, h, val, lbl, is_in=True, active=False, lbl_w=1.25):
    b = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    b.adjustments[0] = 0.18
    b.fill.solid()
    if is_in:
        b.fill.fore_color.rgb = EMERALD_BRIGHT if active else BG_MINT_SOFT
        b.line.color.rgb = EMERALD; b.line.width = Pt(1.5)
        fg = WHITE if active else EMERALD_DEEP
    else:
        b.fill.fore_color.rgb = EMERALD_BRIGHT if active else WHITE
        b.line.color.rgb = EMERALD_DARK if active else BLUE_OUT; b.line.width = Pt(1.5)
        fg = WHITE if active else BLUE_DARK
    tf = b.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = val; r.font.name = "Consolas"; r.font.size = Pt(8.8); r.font.bold = True; r.font.color.rgb = fg
    if lbl:
        lx = x - lbl_w - 0.08 if is_in else x + w + 0.07
        tb = slide.shapes.add_textbox(Inches(lx), Inches(y - 0.01), Inches(lbl_w), Inches(h + 0.02))
        ttf = tb.text_frame; ttf.vertical_anchor = MSO_ANCHOR.MIDDLE; ttf.word_wrap = False
        ttf.margin_left = ttf.margin_right = ttf.margin_top = ttf.margin_bottom = 0
        tp = ttf.paragraphs[0]; tp.alignment = PP_ALIGN.RIGHT if is_in else PP_ALIGN.LEFT
        tr = tp.add_run(); tr.text = lbl; tr.font.name = "Consolas"; tr.font.size = Pt(8.4); tr.font.bold = True; tr.font.color.rgb = TEXT_MAIN
    return b


def add_wire(slide, x1, y1, x2, y2, active=False, width_pt=2.0, dashed=False):
    ln = slide.shapes.add_connector(1, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    ln.line.color.rgb = EMERALD_BRIGHT if active else SLATE_WIRE
    ln.line.width = Pt(width_pt if active else 1.35)
    if dashed and active:
        lnPr = ln._element.spPr.find(A("ln"))
        if lnPr is not None:
            etree.SubElement(lnPr, A("prstDash"), val="dash")
    return ln


def add_poly(slide, pts, active=False, width_pt=2.0, dashed=False):
    res = []
    for i in range(len(pts) - 1):
        res.append(add_wire(slide, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], active=active, width_pt=width_pt, dashed=dashed))
    return res


def add_dot(slide, x, y, active=True):
    d = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x - 0.035), Inches(y - 0.035), Inches(0.07), Inches(0.07))
    d.fill.solid(); d.fill.fore_color.rgb = EMERALD_BRIGHT if active else SLATE_WIRE
    d.line.fill.background()
    return d


def add_led(slide, x, y, on=False, val="0", label="", r=0.105, lbl_w=1.10):
    led = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x - r), Inches(y - r), Inches(2 * r), Inches(2 * r))
    led.fill.solid(); led.fill.fore_color.rgb = EMERALD_BRIGHT if on else RGBColor(0xE2, 0xE8, 0xF0)
    led.line.color.rgb = EMERALD_DARK if on else SLATE_WIRE; led.line.width = Pt(1.5)
    add_wire(slide, x + r, y, x + r + 0.13, y, active=on)
    pin = add_pin(slide, x + r + 0.13, y - 0.12, 0.26, 0.24, val, label, is_in=False, active=on, lbl_w=lbl_w)
    return led, pin


def add_orb(slide, x, y, size=0.22):
    o = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x - size / 2), Inches(y - size / 2), Inches(size), Inches(size))
    o.fill.solid(); o.fill.fore_color.rgb = EMERALD_BRIGHT; o.line.color.rgb = WHITE; o.line.width = Pt(1.5)
    return o


def add_trapezoid(slide, x, y, w=0.62, h=1.05, label="4:1\nMUX", active=False):
    shp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    set_cust_geom(shp, [{"fill": True, "cmds": [("M", 0, 0), ("L", 1000, 170), ("L", 1000, 830), ("L", 0, 1000), ("Z",)]}])
    shp.fill.solid(); shp.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
    shp.line.color.rgb = EMERALD if active else TEXT_MAIN; shp.line.width = Pt(2.0 if active else 1.6)
    tf = shp.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE; tf.word_wrap = False
    tf.margin_left = tf.margin_right = Inches(0.02); tf.margin_top = tf.margin_bottom = 0
    for i, ln in enumerate(label.split("\n")):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); p.alignment = PP_ALIGN.CENTER
        r = p.add_run(); r.text = ln; r.font.name = "Consolas"; r.font.size = Pt(8.0); r.font.bold = True; r.font.color.rgb = EMERALD_DEEP if active else TEXT_MAIN
    return shp


def add_gate_and_clean(slide, x, y, w=0.72, h=0.38, active=False, label="AND", font_sz=7.6):
    """Crisp flat-back ANSI/IEEE D-shaped AND gate."""
    shp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    set_cust_geom(shp, [{
        "fill": True,
        "cmds": [
            ("M", 0, 40), ("L", 520, 40),
            ("C", 820, 40, 1000, 220, 1000, 500),
            ("C", 1000, 780, 820, 960, 520, 960),
            ("L", 0, 960), ("Z",),
        ],
    }])
    shp.fill.solid(); shp.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
    shp.line.color.rgb = EMERALD if active else TEXT_MAIN; shp.line.width = Pt(2.0 if active else 1.7)
    tf = shp.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE; tf.word_wrap = False
    tf.margin_left = Inches(0.03); tf.margin_right = Inches(0.08); tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = label; r.font.name = "Consolas"; r.font.size = Pt(font_sz); r.font.bold = True; r.font.color.rgb = EMERALD_DEEP if active else TEXT_MAIN
    return shp


def add_gate_or_clean(slide, x, y, w=0.88, h=0.58, active=False, label="OR", bubble=False, xor=False):
    out = []
    if xor:
        arc = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x - 0.12), Inches(y), Inches(0.26), Inches(h))
        set_cust_geom(arc, [{"fill": False, "cmds": [("M", 120, 70), ("C", 560, 340, 560, 660, 120, 930)]}])
        arc.fill.background(); arc.line.color.rgb = EMERALD if active else TEXT_MAIN; arc.line.width = Pt(2.0 if active else 1.7)
        out.append(arc)
    shp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    set_cust_geom(shp, [{
        "fill": True,
        "cmds": [
            ("M", 50, 60),
            ("C", 380, 60, 720, 180, 985, 500),
            ("C", 720, 820, 380, 940, 50, 940),
            ("C", 270, 660, 270, 340, 50, 60),
            ("Z",),
        ],
    }])
    shp.fill.solid(); shp.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
    shp.line.color.rgb = EMERALD if active else TEXT_MAIN; shp.line.width = Pt(2.0 if active else 1.7)
    tf = shp.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE; tf.word_wrap = False
    tf.margin_left = Inches(0.16); tf.margin_right = Inches(0.04); tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = label; r.font.name = "Consolas"; r.font.size = Pt(8.2); r.font.bold = True; r.font.color.rgb = EMERALD_DEEP if active else TEXT_MAIN
    out.append(shp)
    if bubble:
        bub = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x + w - 0.02), Inches(y + h / 2 - 0.065), Inches(0.13), Inches(0.13))
        bub.fill.solid(); bub.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
        bub.line.color.rgb = EMERALD if active else TEXT_MAIN; bub.line.width = Pt(1.8)
        out.append(bub)
    return out


def add_gate_not_clean(slide, x, y, w=0.28, h=0.26, active=False, label="", lbl_dy=-0.22):
    """Unrotated crisp right-pointing NOT triangle (<a:custGeom>) + inversion bubble."""
    tri = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    set_cust_geom(tri, [{"fill": True, "cmds": [("M", 0, 0), ("L", 1000, 500), ("L", 0, 1000), ("Z",)]}])
    tri.fill.solid(); tri.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
    tri.line.color.rgb = EMERALD if active else TEXT_MAIN; tri.line.width = Pt(1.8)
    bub = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x + w - 0.02), Inches(y + h / 2 - 0.05), Inches(0.10), Inches(0.10))
    bub.fill.solid(); bub.fill.fore_color.rgb = BG_MINT_SOFT if active else WHITE
    bub.line.color.rgb = EMERALD if active else TEXT_MAIN; bub.line.width = Pt(1.6)
    if label:
        tb = slide.shapes.add_textbox(Inches(x - 0.14), Inches(y + lbl_dy), Inches(w + 0.42), Inches(0.20))
        tb.text_frame.margin_top = tb.text_frame.margin_bottom = 0; tb.text_frame.word_wrap = False
        p = tb.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
        r = p.add_run(); r.text = label; r.font.name = "Consolas"; r.font.size = Pt(7.5); r.font.bold = True; r.font.color.rgb = EMERALD if active else TEXT_MUTED
    return [tri, bub]


def add_ring(slide, x, y, w, h):
    ring = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    ring.adjustments[0] = 0.06
    ring.fill.background()
    ring.line.color.rgb = AMBER_RING; ring.line.width = Pt(2.6)
    return ring


def add_step_banner(slide, text):
    b = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.50), Inches(5.80), Inches(12.33), Inches(1.12))
    b.adjustments[0] = 0.12
    b.fill.solid(); b.fill.fore_color.rgb = DARK_STEP_BG
    b.line.color.rgb = AMBER_RING; b.line.width = Pt(1.8)
    tf = b.text_frame; tf.word_wrap = True; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.22); tf.margin_top = tf.margin_bottom = Inches(0.08)
    parts = text.split("\n", 1)
    p0 = tf.paragraphs[0]; p0.alignment = PP_ALIGN.CENTER; p0.space_after = Pt(3)
    r0 = p0.add_run(); r0.text = parts[0]
    r0.font.name = "Segoe UI"; r0.font.size = Pt(10.5); r0.font.bold = True; r0.font.color.rgb = AMBER_RING
    if len(parts) > 1:
        p1 = tf.add_paragraph(); p1.alignment = PP_ALIGN.CENTER
        r1 = p1.add_run(); r1.text = parts[1]
        r1.font.name = "Segoe UI"; r1.font.size = Pt(12.5); r1.font.bold = True; r1.font.color.rgb = WHITE
    return b


def clear_slide_canvas_content(slide):
    """Remove all shapes below the header/action button (top >= 1.92) AND any orange/step overlays."""
    to_del = []
    for sh in slide.shapes:
        t = sh.top.inches
        if 1.92 <= t <= 7.05:
            to_del.append(sh)
    for sh in to_del:
        sp = sh._element
        sp.getparent().remove(sp)


def add_canvas_shell(slide, x, y, w, h, left_txt, right_txt):
    b = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    b.adjustments[0] = 0.03; b.fill.solid(); b.fill.fore_color.rgb = WHITE
    b.line.color.rgb = RGBColor(0xA7, 0xF3, 0xD0); b.line.width = Pt(1.4)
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
    rr.font.name = "Consolas"; rr.font.size = Pt(8.8); rr.font.bold = True; rr.font.color.rgb = EMERALD
    return b


def add_small_card(slide, x, y, w, h, title, lines, glow=True):
    c = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    c.adjustments[0] = 0.06; c.fill.solid(); c.fill.fore_color.rgb = BG_MINT_SOFT if glow else WHITE
    c.line.color.rgb = EMERALD if glow else RGBColor(0xBB, 0xF7, 0xD0); c.line.width = Pt(1.6 if glow else 1.2)
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x + 0.04), Inches(y + 0.14), Inches(0.06), Inches(h - 0.28))
    bar.fill.solid(); bar.fill.fore_color.rgb = EMERALD if glow else TEXT_MUTED; bar.line.fill.background()
    tb = slide.shapes.add_textbox(Inches(x + 0.18), Inches(y + 0.12), Inches(w - 0.26), Inches(h - 0.22))
    tf = tb.text_frame; tf.word_wrap = True; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p0 = tf.paragraphs[0]; p0.space_after = Pt(3)
    r0 = p0.add_run(); r0.text = title; r0.font.name = "Segoe UI"; r0.font.size = Pt(9.8); r0.font.bold = True; r0.font.color.rgb = EMERALD
    for item in lines:
        p = tf.add_paragraph(); p.space_after = Pt(2)
        if isinstance(item, tuple):
            rl = p.add_run(); rl.text = item[0] + " "; rl.font.name = "Segoe UI"; rl.font.size = Pt(8.8); rl.font.bold = True; rl.font.color.rgb = TEXT_MAIN
            rr = p.add_run(); rr.text = item[1]; rr.font.name = "Segoe UI"; rr.font.size = Pt(8.8); rr.font.color.rgb = TEXT_MUTED
        else:
            rr = p.add_run(); rr.text = item; rr.font.name = "Segoe UI"; rr.font.size = Pt(8.8); rr.font.color.rgb = TEXT_MUTED
    return c


def fix_slides(src_pptx: Path, out_ws: Path, out_dl: Path):
    prs = Presentation(str(src_pptx))

    # --------------------------------------------------------------------------
    # Slide 4 tweak: prevent orange spotlight id=1140 from clipping MSB/LSB label
    # --------------------------------------------------------------------------
    s4 = prs.slides[3]
    for sh in s4.shapes:
        if sh.shape_id == 1140:
            sh.left = Inches(10.16); sh.top = Inches(2.94)
            sh.width = Inches(1.92); sh.height = Inches(1.66)

    # --------------------------------------------------------------------------
    # Rebuild Slide 8 (UsrBitCell + Usr4BitSlice) with clean MUX wiring & bounds
    # --------------------------------------------------------------------------
    s8 = prs.slides[7]
    trig8 = next(sh.shape_id for sh in s8.shapes if sh.has_text_frame and "Simulate Cell" in sh.text)
    clear_slide_canvas_content(s8)

    add_canvas_shell(s8, 0.48, 1.94, 6.05, 3.65, "Subcircuit 1: UsrBitCell (1-Bit Box)", "Bharat (252U1R1236)")
    add_pin(s8, 1.56, 2.58, 0.42, 0.25, "0", "Hold_Q", True, False, lbl_w=0.95)
    add_pin(s8, 1.56, 3.00, 0.42, 0.25, "1", "Right_In", True, True, lbl_w=0.95)
    add_pin(s8, 1.56, 3.42, 0.42, 0.25, "1", "Left_In", True, False, lbl_w=0.95)
    add_pin(s8, 1.56, 3.84, 0.42, 0.25, "1", "Par_In", True, False, lbl_w=0.95)
    add_pin(s8, 1.56, 4.62, 0.42, 0.25, "0 1", "S[1:0]", True, True, lbl_w=0.95)

    w_hold = add_wire(s8, 1.98, 2.705, 2.58, 2.705, active=False)
    w_right = add_wire(s8, 1.98, 3.125, 2.58, 3.125, active=True, dashed=True)
    w_left = add_wire(s8, 1.98, 3.545, 2.58, 3.545, active=False)
    w_par = add_wire(s8, 1.98, 3.965, 2.58, 3.965, active=False)
    # Clean orthogonal S[1:0] wire entering bottom edge of 4:1 MUX!
    w_sel = add_poly(s8, [(1.98, 4.745), (2.94, 4.745), (2.94, 4.02)], active=True, dashed=True)

    mux8 = add_trapezoid(s8, 2.58, 2.56, 0.72, 1.52, "4:1\nMUX", active=True)
    w_mux_dff = add_wire(s8, 3.30, 3.32, 3.86, 3.32, active=True, dashed=True)
    dff8 = add_small_card(s8, 3.86, 2.70, 1.15, 1.24, "D-FF", ["D = 1", "CLK ↑ locks"], glow=True)
    w_dff_led = add_wire(s8, 5.01, 3.32, 5.38, 3.32, active=True, dashed=True)
    led8, pin8_q = add_led(s8, 5.48, 3.32, on=True, val="1", label="Q", r=0.11, lbl_w=0.45)
    orb8a = add_orb(s8, 2.12, 3.125)

    add_canvas_shell(s8, 6.80, 1.94, 6.05, 3.65, "Subcircuit 2: Usr4BitSlice (4-Bit IC 74LS194)", "Srijani (252U1R1232)")
    add_pin(s8, 7.75, 2.52, 0.85, 0.25, "1 0 1 0", "D[3:0]", True, False, lbl_w=0.80)
    add_wire(s8, 8.60, 2.645, 11.65, 2.645, active=False)
    add_pin(s8, 7.86, 3.26, 0.34, 0.25, "1", "SR_In", True, True, lbl_w=0.80)
    add_wire(s8, 8.20, 3.385, 8.52, 3.385, active=True, dashed=True)
    sl_cells = []
    for bi, (bn, bv, act) in enumerate([("Bit3", "1", True), ("Bit2", "1", True), ("Bit1", "0", False), ("Bit0", "1", True)]):
        bx = 8.52 + bi * 0.90
        c = add_small_card(s8, bx, 3.00, 0.78, 1.04, bn, [f"Q={bv}"], glow=act)
        sl_cells.append(c)
        add_wire(s8, bx + 0.39, 2.645, bx + 0.39, 3.00, active=False)
        if bi < 3:
            add_wire(s8, bx + 0.78, 3.45, bx + 0.90, 3.45, active=True, dashed=True)
    add_wire(s8, 11.61, 4.04, 11.61, 4.44, active=True, dashed=True)
    add_pin(s8, 11.20, 4.44, 0.88, 0.25, "1 1 0 1", "Q[3:0]", False, True, lbl_w=0.65)
    add_pin(s8, 11.50, 4.92, 0.32, 0.25, "1", "SO_L", False, True, lbl_w=0.65)
    orb8b = add_orb(s8, 8.42, 3.385)

    add_small_card(s8, 0.48, 5.78, 6.05, 1.18, "How UsrBitCell Works (Simple)", ["The 4:1 MUX acts like a railroad track switch: S[1:0] picks which wire reaches the D-FF before Clock rings."], glow=False)
    add_small_card(s8, 6.80, 5.78, 6.05, 1.18, "How Usr4BitSlice Works (Simple)", ["Four cells stand in a row (Bit 3 -> Bit 0). Two slices connect via SO_R/SO_L to make our 8-bit register!"], glow=False)

    r8_1 = add_ring(s8, 0.60, 2.46, 1.88, 2.52)   # cleanly frames all inputs & S[1:0] without clipping MUX!
    r8_2 = add_ring(s8, 2.50, 2.48, 0.88, 1.68)   # cleanly frames 4:1 MUX without clipping label!
    r8_3 = add_ring(s8, 3.78, 2.60, 2.42, 1.46)   # D-FF -> LED Q
    r8_4 = add_ring(s8, 8.44, 2.90, 3.68, 1.24)   # Bit3..Bit0
    b8_1 = add_step_banner(s8, "STEP 1 OF 4  •  Four inputs wait\nHold_Q, Right_In, Left_In, and Par_In wait while S[1:0] = 01 picks Right_In.")
    b8_2 = add_step_banner(s8, "STEP 2 OF 4  •  4:1 MUX selects\nS = 01 steers Right_In = 1 cleanly through the 4:1 MUX to D.")
    b8_3 = add_step_banner(s8, "STEP 3 OF 4  •  D Flip-Flop latches\nRising Clock locks D = 1 inside the D-FF and lights output LED Q = 1!")
    b8_4 = add_step_banner(s8, "STEP 4 OF 4  •  Build a 4-bit slice\nFour UsrBitCells in a row shift bits Bit 3 → Bit 2 → Bit 1 → Bit 0 together.")

    tb8 = TimingBuilder(s8, trigger_button_spid=trig8)
    tb8.auto_effects = [{"spid": orb8a.shape_id, "kind": "pulse", "dur": 480}, {"spid": orb8b.shape_id, "kind": "pulse", "dur": 480}]
    tb8.main_steps = [
        [
            {"spid": b8_1.shape_id, "kind": "wipe_r", "dur": 400},
            {"spid": r8_1.shape_id, "kind": "zoom", "dur": 360, "delay": 40},
            {"spid": w_right.shape_id, "kind": "wipe_r", "dur": 320, "delay": 100},
            *[ {"spid": seg.shape_id, "kind": "wipe_r", "dur": 260, "delay": 140 + k * 70} for k, seg in enumerate(w_sel) ],
            {"spid": orb8a.shape_id, "kind": "motion", "dur": 550, "delay": 140, "path": "M 0 0 L 0.04 0 E"},
        ],
        [
            {"spid": b8_1.shape_id, "kind": "fade_out", "dur": 180}, {"spid": r8_1.shape_id, "kind": "fade_out", "dur": 180},
            {"spid": b8_2.shape_id, "kind": "wipe_r", "dur": 400, "delay": 80}, {"spid": r8_2.shape_id, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": mux8.shape_id, "kind": "pulse", "dur": 500, "delay": 150, "scale": 115000},
            {"spid": w_mux_dff.shape_id, "kind": "wipe_r", "dur": 340, "delay": 240},
            {"spid": orb8a.shape_id, "kind": "motion", "dur": 600, "delay": 180, "path": "M 0.04 0 L 0.14 0 E"},
        ],
        [
            {"spid": b8_2.shape_id, "kind": "fade_out", "dur": 180}, {"spid": r8_2.shape_id, "kind": "fade_out", "dur": 180},
            {"spid": b8_3.shape_id, "kind": "wipe_r", "dur": 400, "delay": 80}, {"spid": r8_3.shape_id, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": dff8.shape_id, "kind": "pulse", "dur": 500, "delay": 160, "scale": 114000},
            {"spid": w_dff_led.shape_id, "kind": "wipe_r", "dur": 320, "delay": 240},
            {"spid": led8.shape_id, "kind": "pulse", "dur": 520, "delay": 340, "scale": 124000},
            {"spid": orb8a.shape_id, "kind": "motion", "dur": 640, "delay": 180, "path": "M 0.14 0 L 0.25 0 E"},
        ],
        [
            {"spid": b8_3.shape_id, "kind": "fade_out", "dur": 180}, {"spid": r8_3.shape_id, "kind": "fade_out", "dur": 180},
            {"spid": b8_4.shape_id, "kind": "wipe_r", "dur": 400, "delay": 80}, {"spid": r8_4.shape_id, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": orb8b.shape_id, "kind": "motion", "dur": 850, "delay": 120, "path": "M 0 0 L 0.22 0 E"},
            *[{"spid": c.shape_id, "kind": "pulse", "dur": 440, "delay": 180 + k * 90, "scale": 114000} for k, c in enumerate(sl_cells)],
        ],
    ]
    tb8.trig_effects = [
        {"spid": orb8a.shape_id, "kind": "motion", "dur": 780, "path": "M 0 0 L 0.25 0 E"},
        {"spid": orb8b.shape_id, "kind": "motion", "dur": 780, "path": "M 0 0 L 0.22 0 E"},
        *[{"spid": sp, "kind": "pulse", "dur": 440, "delay": 220 + k * 75, "scale": 114000} for k, sp in enumerate([mux8.shape_id, dff8.shape_id] + [c.shape_id for c in sl_cells])],
    ]
    tb8.write()

    # --------------------------------------------------------------------------
    # Rebuild Slide 9 (ShiftFeedbackUnit) with real connected ~Q7 NOT gate & F[1:0] bus
    # --------------------------------------------------------------------------
    s9 = prs.slides[8]
    trig9 = next(sh.shape_id for sh in s9.shapes if sh.has_text_frame and "Simulate Loop" in sh.text)
    clear_slide_canvas_content(s9)

    add_canvas_shell(s9, 0.48, 1.94, 12.37, 3.68, "Subcircuit 3: ShiftFeedbackUnit (Dual 4:1 Smart Multiplexers)", "Abhiram (252U1R1234)")
    add_pin(s9, 1.95, 2.52, 0.44, 0.24, "0", "Ext_SR", True, False, lbl_w=1.05)
    add_pin(s9, 1.95, 2.90, 0.44, 0.24, "1", "Ext_SL", True, False, lbl_w=1.05)
    add_pin(s9, 1.95, 3.30, 0.44, 0.24, "1", "Q7 (MSB)", True, False, lbl_w=1.05)
    add_pin(s9, 1.95, 3.74, 0.44, 0.24, "0", "Q0 (LSB)", True, True, lbl_w=1.05)
    add_pin(s9, 1.95, 4.62, 0.44, 0.24, "0 1", "F[1:0]", True, True, lbl_w=1.05)

    # Clean orthogonal wires into 4:1 SR_MUX & 4:1 SL_MUX including real connected ~Q7 NOT gate!
    add_wire(s9, 2.39, 2.64, 4.05, 2.64, active=False)     # Ext_SR -> SR_MUX port 0
    add_poly(s9, [(2.39, 3.02), (2.75, 3.02), (2.75, 4.18), (4.05, 4.18)], active=False)  # Ext_SL -> SL_MUX port 0
    add_wire(s9, 2.39, 3.42, 4.05, 3.42, active=False)     # Q7 -> SR_MUX port 2
    add_dot(s9, 2.96, 3.42, active=False)
    add_poly(s9, [(2.96, 3.42), (2.96, 3.68), (3.18, 3.68)], active=False)  # Q7 branch into NOT gate!
    add_gate_not_clean(s9, 3.18, 3.55, w=0.28, h=0.26, active=False, label="~Q7", lbl_dy=-0.20)
    add_wire(s9, 3.54, 3.68, 4.05, 3.68, active=False)     # ~Q7 bubble -> SR_MUX port 3!

    w_q0_sr = add_poly(s9, [(2.39, 3.86), (3.85, 3.86), (3.85, 2.92), (4.05, 2.92)], active=True, dashed=True)  # Q0 -> SR_MUX port 1 (ACTIVE!)
    w_q7_sl = add_wire(s9, 2.75, 3.42, 2.75, 4.44, active=False)
    add_wire(s9, 2.75, 4.44, 4.05, 4.44, active=False)     # Q7 -> SL_MUX port 1

    # F[1:0] selector feeding bottom of BOTH SL_MUX and SR_MUX!
    w_f = add_poly(s9, [(2.39, 4.74), (4.44, 4.74), (4.44, 5.06)], active=True, dashed=True)
    add_dot(s9, 3.72, 4.74, active=True)
    add_poly(s9, [(3.72, 4.74), (3.72, 3.98), (4.44, 3.98), (4.44, 3.66)], active=True, dashed=True)

    msr = add_trapezoid(s9, 4.05, 2.50, 0.78, 1.24, "4:1\nSR_MUX", active=True)
    msl = add_trapezoid(s9, 4.05, 4.02, 0.78, 1.15, "4:1\nSL_MUX", active=True)

    w_m_card1 = add_wire(s9, 4.83, 3.12, 5.55, 3.30, active=True, dashed=True)
    w_m_card2 = add_wire(s9, 4.83, 4.59, 5.55, 4.22, active=True, dashed=True)
    fb_card = add_small_card(s9, 5.55, 2.76, 4.05, 2.08, "Active Mode: F=01 Merry-Go-Round", [
        ("00 Outside Pin:", "Takes fresh input from Ext_SR / Ext_SL."),
        ("01 Merry-Go-Round:", "Wraps Q0 around to Q7 (zero lost bits!)."),
        ("10 Sign Copycat:", "Copies Q7 to preserve negative sign (ASR ÷2)."),
        ("11 Magic Mirror:", "Feeds inverted ~Q7 / ~Q0 for Johnson Ring."),
    ], glow=True)
    w_sr_out = add_wire(s9, 9.60, 3.35, 10.65, 3.35, active=True, dashed=True)
    w_sl_out = add_wire(s9, 9.60, 4.35, 10.65, 4.35, active=True, dashed=True)
    pin9_sr = add_pin(s9, 10.65, 3.22, 0.42, 0.25, "0", "SR_Out", False, True, lbl_w=0.95)
    pin9_sl = add_pin(s9, 10.65, 4.22, 0.42, 0.25, "1", "SL_Out", False, True, lbl_w=0.95)
    orb9 = add_orb(s9, 2.55, 3.86)

    # Bottom 4 steps
    for idx, (st, sd) in enumerate([
        ("1. Edge Bits Enter", "Ext_SR, Ext_SL, Q7, Q0 & ~Q7 arrive at ShiftFeedbackUnit."),
        ("2. F[1:0] Chooses Trick", "F=01 selects Circular Rotate inside both 4:1 MUXes."),
        ("3. Cross-Loop Output", "SR_Out grabs Q0 while SL_Out grabs Q7 effortlessly."),
        ("4. Fills Empty Box", "Empty end seat receives the chosen bit on the next clock!"),
    ]):
        add_small_card(s9, 0.48 + idx * 3.12, 5.82, 3.00, 1.18, st, [sd], glow=(idx == 3))

    r9_1 = add_ring(s9, 0.72, 2.38, 2.95, 2.60)
    r9_2 = add_ring(s9, 3.96, 2.40, 0.96, 2.86)
    r9_3 = add_ring(s9, 10.52, 3.05, 1.65, 1.60)
    r9_4 = add_ring(s9, 10.52, 3.08, 1.65, 0.56)
    b9_1 = add_step_banner(s9, "STEP 1 OF 4  •  Candidates arrive\nExt_SR, Ext_SL, Q7, ~Q7 (via NOT gate), and Q0 arrive at the router.")
    b9_2 = add_step_banner(s9, "STEP 2 OF 4  •  F[1:0] chooses mode\nF = 01 tells both 4:1 MUXes to run Circular Rotate (Merry-Go-Round).")
    b9_3 = add_step_banner(s9, "STEP 3 OF 4  •  Cross the loop\nSR_Out routes Q0 while SL_Out routes Q7 seamlessly with zero lost bits.")
    b9_4 = add_step_banner(s9, "STEP 4 OF 4  •  Fill the empty seat\nWhen shifting right, SR_Out enters Q7 on the next rising clock edge.")

    tb9 = TimingBuilder(s9, trigger_button_spid=trig9)
    tb9.auto_effects = [{"spid": orb9.shape_id, "kind": "pulse", "dur": 480}]
    tb9.main_steps = [
        [
            {"spid": b9_1.shape_id, "kind": "wipe_r", "dur": 400}, {"spid": r9_1.shape_id, "kind": "zoom", "dur": 360, "delay": 40},
            *[{"spid": sg.shape_id, "kind": "wipe_r", "dur": 260, "delay": 100 + k * 55} for k, sg in enumerate(w_q0_sr)],
            {"spid": orb9.shape_id, "kind": "motion", "dur": 550, "delay": 120, "path": "M 0 0 L 0.10 0 E"},
        ],
        [
            {"spid": b9_1.shape_id, "kind": "fade_out", "dur": 180}, {"spid": r9_1.shape_id, "kind": "fade_out", "dur": 180},
            {"spid": b9_2.shape_id, "kind": "wipe_r", "dur": 400, "delay": 80}, {"spid": r9_2.shape_id, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": msr.shape_id, "kind": "pulse", "dur": 500, "delay": 150, "scale": 115000},
            {"spid": msl.shape_id, "kind": "pulse", "dur": 500, "delay": 230, "scale": 115000},
            {"spid": orb9.shape_id, "kind": "motion", "dur": 620, "delay": 180, "path": "M 0.10 0 L 0.24 0 E"},
        ],
        [
            {"spid": b9_2.shape_id, "kind": "fade_out", "dur": 180}, {"spid": r9_2.shape_id, "kind": "fade_out", "dur": 180},
            {"spid": b9_3.shape_id, "kind": "wipe_r", "dur": 400, "delay": 80}, {"spid": r9_3.shape_id, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": fb_card.shape_id, "kind": "pulse", "dur": 500, "delay": 160, "scale": 110000},
            {"spid": w_sr_out.shape_id, "kind": "wipe_r", "dur": 320, "delay": 240},
            {"spid": w_sl_out.shape_id, "kind": "wipe_r", "dur": 320, "delay": 280},
            {"spid": orb9.shape_id, "kind": "motion", "dur": 700, "delay": 180, "path": "M 0.24 0 L 0.56 0 E"},
        ],
        [
            {"spid": b9_3.shape_id, "kind": "fade_out", "dur": 180}, {"spid": r9_3.shape_id, "kind": "fade_out", "dur": 180},
            {"spid": b9_4.shape_id, "kind": "wipe_r", "dur": 400, "delay": 80}, {"spid": r9_4.shape_id, "kind": "zoom", "dur": 360, "delay": 100},
            {"spid": pin9_sr.shape_id, "kind": "pulse", "dur": 520, "delay": 160, "scale": 124000},
            {"spid": pin9_sl.shape_id, "kind": "pulse", "dur": 520, "delay": 260, "scale": 124000},
        ],
    ]
    tb9.trig_effects = [
        {"spid": orb9.shape_id, "kind": "motion", "dur": 880, "path": "M 0 0 L 0.58 0 E"},
        {"spid": msr.shape_id, "kind": "pulse", "dur": 460, "delay": 250, "scale": 115000},
        {"spid": msl.shape_id, "kind": "pulse", "dur": 460, "delay": 330, "scale": 115000},
        {"spid": fb_card.shape_id, "kind": "pulse", "dur": 460, "delay": 520, "scale": 110000},
    ]
    tb9.write()

    # --------------------------------------------------------------------------
    # Rebuild Slide 10 (StatusFlagUnit + ClockAndModeUnit) — ALL GATES & RAILS CRISP!
    # --------------------------------------------------------------------------
    s10 = prs.slides[9]
    trig10 = next(sh.shape_id for sh in s10.shapes if sh.has_text_frame and "Simulate Logic Gates" in sh.text)
    clear_slide_canvas_content(s10)

    # LEFT: StatusFlagUnit (shifted slightly left so Parity_P never touches card border!)
    add_canvas_shell(s10, 0.48, 1.94, 6.05, 3.68, "Subcircuit 4: StatusFlagUnit (ANSI NOR8 & XOR8)", "Ashish (252U1R1233)")
    add_pin(s10, 1.04, 2.50, 1.24, 0.24, "1 0 1 0 0 1 0 1", "Q[7:0]", True, True, lbl_w=0.52)
    add_wire(s10, 2.28, 2.62, 2.60, 2.62, active=True)
    spl10 = add_trapezoid(s10, 2.60, 2.34, 0.54, 0.62, "4:7\nSplit", active=True)
    add_wire(s10, 3.14, 2.48, 4.55, 2.48, active=True)
    add_wire(s10, 3.14, 2.78, 4.55, 2.78, active=True)
    add_pin(s10, 4.55, 2.36, 0.62, 0.23, "1010", "Hi (A)", False, True, lbl_w=0.80)
    add_pin(s10, 4.55, 2.68, 0.62, 0.23, "0101", "Lo (5)", False, True, lbl_w=0.80)

    # Trunk + 4 crisp fan-in stubs into NOR8 & XOR8!
    add_dot(s10, 2.44, 2.62, active=True)
    add_poly(s10, [(2.44, 2.62), (2.44, 3.55), (2.90, 3.55)], active=True, dashed=True)
    add_dot(s10, 2.44, 3.55, active=True)
    w_nor_in = add_wire(s10, 2.90, 3.55, 3.22, 3.55, active=True, dashed=True)
    add_poly(s10, [(2.44, 3.55), (2.44, 4.35), (2.90, 4.35)], active=True, dashed=True)
    add_dot(s10, 2.44, 4.35, active=True)
    w_xor_in = add_wire(s10, 2.90, 4.35, 3.14, 4.35, active=True, dashed=True)
    w_sign = add_poly(s10, [(2.44, 4.35), (2.44, 5.12), (4.68, 5.12)], active=True, dashed=True)

    # Fan-in parallel bus stubs for NOR8 and XOR8
    for dy in (-0.15, -0.05, 0.05, 0.15):
        add_wire(s10, 2.90, 3.55 + dy, 3.28, 3.55 + dy, active=True, width_pt=1.2)
        add_wire(s10, 2.90, 4.35 + dy, 3.18, 4.35 + dy, active=True, width_pt=1.2)

    gnor = add_gate_or_clean(s10, 3.20, 3.26, 0.88, 0.58, active=True, label="NOR8", bubble=True)
    gxor = add_gate_or_clean(s10, 3.24, 4.06, 0.88, 0.58, active=True, label="XOR8", xor=True)
    add_wire(s10, 4.19, 3.55, 4.68, 3.55, active=False)
    add_wire(s10, 4.12, 4.35, 4.68, 4.35, active=False)
    led_z, _ = add_led(s10, 4.78, 3.55, on=False, val="0", label="Zero_Z", r=0.10, lbl_w=0.95)
    led_p, _ = add_led(s10, 4.78, 4.35, on=False, val="0", label="Parity_P", r=0.10, lbl_w=0.95)
    led_n, pin_n = add_led(s10, 4.78, 5.12, on=True, val="1", label="Sign_N", r=0.10, lbl_w=0.95)
    orb10a = add_orb(s10, 2.44, 3.55)

    # RIGHT: ClockAndModeUnit (Real Auto_CLK pin + crisp 4-rail 2-to-4 Decoder + clean D-shaped AND gates!)
    add_canvas_shell(s10, 6.80, 1.94, 6.05, 3.68, "Subcircuit 5: ClockAndModeUnit (AND/OR/NOT)", "Ashish (252U1R1233)")
    add_pin(s10, 7.56, 2.38, 0.30, 0.22, "0", "CLK_St", True, False, lbl_w=0.72)
    add_pin(s10, 7.56, 2.68, 0.30, 0.22, "0", "AutoEN", True, False, lbl_w=0.72)
    add_pin(s10, 7.56, 2.98, 0.30, 0.22, "1", "AutoCLK", True, True, lbl_w=0.72)
    add_poly(s10, [(7.86, 2.49), (9.62, 2.49)], active=False)
    add_poly(s10, [(7.86, 2.79), (8.46, 2.79)], active=False)
    add_poly(s10, [(7.86, 3.09), (8.46, 3.09)], active=True)
    gand_c = add_gate_and_clean(s10, 8.46, 2.72, 0.72, 0.44, active=False, label="AND", font_sz=8.0)
    add_poly(s10, [(9.18, 2.94), (9.42, 2.94), (9.42, 2.78), (9.68, 2.78)], active=False)
    gor_c = add_gate_or_clean(s10, 9.60, 2.36, 0.80, 0.54, active=False, label="OR")
    add_wire(s10, 10.40, 2.63, 11.12, 2.63, active=False)
    pin_clk_out = add_pin(s10, 11.12, 2.51, 0.34, 0.23, "0", "CLK_Out", False, False, lbl_w=0.85)

    # Lower 2-to-4 Mode Decoder with clean 4 vertical rails (S1, ~S1, S0, ~S0)
    add_pin(s10, 7.50, 3.82, 0.38, 0.23, "0 1", "S[1:0]", True, True, lbl_w=0.58)
    add_wire(s10, 7.88, 3.935, 8.04, 3.935, active=True)
    add_trapezoid(s10, 8.04, 3.68, 0.34, 0.50, "0:1", active=True)

    add_wire(s10, 8.38, 3.80, 8.68, 3.80, active=False)
    add_dot(s10, 8.56, 3.80, active=False)
    add_gate_not_clean(s10, 8.68, 3.67, w=0.28, h=0.26, active=True, label="~S1", lbl_dy=-0.20)
    add_wire(s10, 9.04, 3.80, 9.14, 3.80, active=True)
    add_dot(s10, 9.14, 3.80, active=True)

    # Bottom splitter output -> S0 (1, green) -> rail at 9.26 -> NOT(~S0=0, gray) -> rail at 9.80?
    # Better spacing: put rails cleanly at x = 8.46 (S1), 9.08 (~S1), 9.24 (S0), 9.82 (~S0)? No, put ~S1 & ~S0 side by side at y=3.80 & y=4.22, rails at 8.44 (S1), 9.06 (~S1), 9.22 (S0), 9.48 (~S0) and AND gates at x=9.76!
    add_poly(s10, [(8.38, 4.06), (8.48, 4.06), (8.48, 4.24), (8.68, 4.24)], active=True)
    add_dot(s10, 8.48, 4.24, active=True)
    add_gate_not_clean(s10, 8.68, 4.11, w=0.28, h=0.26, active=False, label="~S0", lbl_dy=-0.19)
    add_wire(s10, 9.04, 4.24, 9.44, 4.24, active=False)

    add_wire(s10, 8.56, 3.80, 8.56, 5.12, active=False, width_pt=1.3)
    add_wire(s10, 9.14, 3.62, 9.14, 4.12, active=True, width_pt=1.8)
    add_poly(s10, [(8.48, 4.24), (8.48, 4.46), (9.29, 4.46), (9.29, 5.26)], active=True, width_pt=1.8)
    add_wire(s10, 9.44, 3.76, 9.44, 4.76, active=False, width_pt=1.3)

    dec_gates = []
    dec_wires_shr = []
    dec_leds = []
    # Four clean AND gates at x=9.76, width=0.76, height=0.34
    for idx, (gy, gl, ll, ga, r1, r2) in enumerate([
        (3.52, "~S1·~S0", "Hold", False, 9.14, 9.44),
        (4.02, "~S1·S0",  "ShR",  True,  9.14, 9.29),
        (4.52, "S1·~S0",  "ShL",  False, 8.56, 9.44),
        (5.02, "S1·S0",   "Load", False, 8.56, 9.29),
    ]):
        # Two crisp inputs per AND gate!
        w_top = add_wire(s10, r1, gy + 0.10, 9.76, gy + 0.10, active=ga, dashed=ga)
        w_bot = add_wire(s10, r2, gy + 0.24, 9.76, gy + 0.24, active=ga, dashed=ga)
        ag = add_gate_and_clean(s10, 9.76, gy, 0.76, 0.34, active=ga, label=gl, font_sz=7.4)
        dec_gates.append(ag)
        w_out = add_wire(s10, 10.52, gy + 0.17, 11.12, gy + 0.17, active=ga, dashed=ga)
        ld, _ = add_led(s10, 11.22, gy + 0.17, on=ga, val="1" if ga else "0", label=ll, r=0.095, lbl_w=0.65)
        dec_leds.append(ld)
        if ga:
            dec_wires_shr.extend([w_top, w_bot, w_out])
    orb10b = add_orb(s10, 7.86, 3.935)

    add_small_card(s10, 0.48, 5.78, 6.05, 1.18, "3 Helper Lamps (Plain English)", ["Zero = All 8 boxes 0? (NOR8)  •  Parity = Odd number of 1s? (XOR8)  •  Sign = Leftmost box Q7 equal to 1?"], glow=False)
    add_small_card(s10, 6.80, 5.78, 6.05, 1.18, "Safe Clock Bell & Mode Lights", ["Combines Manual & Auto clocks (AND + OR), then 2 NOTs + 4 ANDs light only the 1 active mode lamp!"], glow=False)

    r10_1 = add_ring(s10, 2.75, 3.16, 3.45, 0.78)
    r10_2 = add_ring(s10, 2.75, 3.96, 3.45, 0.78)
    r10_3 = add_ring(s10, 2.75, 4.82, 3.45, 0.58)
    r10_4 = add_ring(s10, 6.95, 2.22, 5.70, 1.06)
    r10_5 = add_ring(s10, 6.95, 3.38, 5.70, 2.12)
    b10_1 = add_step_banner(s10, "STEP 1 OF 5  •  Zero flag (NOR8)\nQ = 10100101 is not all zero, so NOR8 outputs Zero_Z = 0.")
    b10_2 = add_step_banner(s10, "STEP 2 OF 5  •  Parity flag (XOR8)\nThere are 4 ones (even count), so XOR8 outputs Parity_P = 0.")
    b10_3 = add_step_banner(s10, "STEP 3 OF 5  •  Sign flag (Q7)\nSign copies Q7 directly: since Q7 = 1, the Sign_N lamp turns ON green!")
    b10_4 = add_step_banner(s10, "STEP 4 OF 5  •  Clock gating (AND + OR)\nCLK_Out = (AutoEN & AutoCLK) | CLK_St safely mixes Manual & Auto clocks.")
    b10_5 = add_step_banner(s10, "STEP 5 OF 5  •  2-to-4 Mode decoder\n2 NOTs + 4 ANDs decode S = 01 to light only the ShR lamp!")

    tb10 = TimingBuilder(s10, trigger_button_spid=trig10)
    tb10.auto_effects = [{"spid": orb10a.shape_id, "kind": "pulse", "dur": 480}, {"spid": orb10b.shape_id, "kind": "pulse", "dur": 480}]
    tb10.main_steps = [
        [
            {"spid": b10_1.shape_id, "kind": "wipe_r", "dur": 380}, {"spid": r10_1.shape_id, "kind": "zoom", "dur": 350, "delay": 40},
            {"spid": w_nor_in.shape_id, "kind": "wipe_r", "dur": 280, "delay": 100},
            {"spid": gnor[-2 if len(gnor) > 1 else 0].shape_id, "kind": "pulse", "dur": 500, "delay": 180, "scale": 116000},
            {"spid": led_z.shape_id, "kind": "pulse", "dur": 460, "delay": 280, "scale": 122000},
            {"spid": orb10a.shape_id, "kind": "motion", "dur": 520, "delay": 120, "path": "M 0 0 L 0.08 0 E"},
        ],
        [
            {"spid": b10_1.shape_id, "kind": "fade_out", "dur": 160}, {"spid": r10_1.shape_id, "kind": "fade_out", "dur": 160},
            {"spid": b10_2.shape_id, "kind": "wipe_r", "dur": 380, "delay": 60}, {"spid": r10_2.shape_id, "kind": "zoom", "dur": 350, "delay": 80},
            {"spid": w_xor_in.shape_id, "kind": "wipe_r", "dur": 280, "delay": 120},
            {"spid": gxor[-1].shape_id, "kind": "pulse", "dur": 500, "delay": 180, "scale": 116000},
            {"spid": led_p.shape_id, "kind": "pulse", "dur": 460, "delay": 280, "scale": 122000},
            {"spid": orb10a.shape_id, "kind": "motion", "dur": 520, "delay": 120, "path": "M 0 0.04 L 0.08 0.11 E"},
        ],
        [
            {"spid": b10_2.shape_id, "kind": "fade_out", "dur": 160}, {"spid": r10_2.shape_id, "kind": "fade_out", "dur": 160},
            {"spid": b10_3.shape_id, "kind": "wipe_r", "dur": 380, "delay": 60}, {"spid": r10_3.shape_id, "kind": "zoom", "dur": 350, "delay": 80},
            *[{"spid": sg.shape_id, "kind": "wipe_r", "dur": 300, "delay": 100 + k * 70} for k, sg in enumerate(w_sign)],
            {"spid": led_n.shape_id, "kind": "pulse", "dur": 540, "delay": 280, "scale": 128000},
            {"spid": pin_n.shape_id, "kind": "pulse", "dur": 540, "delay": 340, "scale": 122000},
        ],
        [
            {"spid": b10_3.shape_id, "kind": "fade_out", "dur": 160}, {"spid": r10_3.shape_id, "kind": "fade_out", "dur": 160},
            {"spid": b10_4.shape_id, "kind": "wipe_r", "dur": 380, "delay": 60}, {"spid": r10_4.shape_id, "kind": "zoom", "dur": 350, "delay": 80},
            {"spid": gand_c.shape_id, "kind": "pulse", "dur": 480, "delay": 160, "scale": 116000},
            {"spid": gor_c[0].shape_id, "kind": "pulse", "dur": 480, "delay": 260, "scale": 116000},
            {"spid": pin_clk_out.shape_id, "kind": "pulse", "dur": 480, "delay": 340, "scale": 122000},
        ],
        [
            {"spid": b10_4.shape_id, "kind": "fade_out", "dur": 160}, {"spid": r10_4.shape_id, "kind": "fade_out", "dur": 160},
            {"spid": b10_5.shape_id, "kind": "wipe_r", "dur": 380, "delay": 60}, {"spid": r10_5.shape_id, "kind": "zoom", "dur": 350, "delay": 80},
            {"spid": orb10b.shape_id, "kind": "motion", "dur": 780, "delay": 100, "path": "M 0 0 L 0.24 0 E"},
            *[{"spid": w.shape_id, "kind": "wipe_r", "dur": 260, "delay": 140 + k * 70} for k, w in enumerate(dec_wires_shr)],
            {"spid": dec_gates[1].shape_id, "kind": "pulse", "dur": 520, "delay": 260, "scale": 116000},
            {"spid": dec_leds[1].shape_id, "kind": "pulse", "dur": 540, "delay": 420, "scale": 128000},
        ],
    ]
    tb10.trig_effects = [
        {"spid": orb10a.shape_id, "kind": "motion", "dur": 780, "path": "M 0 0 L 0.16 0 E"},
        {"spid": orb10b.shape_id, "kind": "motion", "dur": 780, "path": "M 0 0 L 0.24 0 E"},
        {"spid": gnor[-2 if len(gnor) > 1 else 0].shape_id, "kind": "pulse", "dur": 460, "delay": 260, "scale": 116000},
        {"spid": gxor[-1].shape_id, "kind": "pulse", "dur": 460, "delay": 340, "scale": 116000},
        {"spid": dec_gates[1].shape_id, "kind": "pulse", "dur": 460, "delay": 440, "scale": 116000},
    ]
    tb10.write()

    out_ws.parent.mkdir(parents=True, exist_ok=True)
    prs.save(str(out_ws))
    shutil.copy2(out_ws, out_dl)
    print(f"Saved fixed gates PPTX: {out_ws} ({out_ws.stat().st_size} bytes)")


def export_and_audit(pptx_path: Path, render_dir: Path):
    render_dir.mkdir(parents=True, exist_ok=True)
    pp = win32com.client.Dispatch("PowerPoint.Application")
    pres = pp.Presentations.Open(str(pptx_path), WithWindow=False)
    for i in range(1, pres.Slides.Count + 1):
        sl = pres.Slides(i)
        tl = sl.TimeLine
        iq = tl.InteractiveSequences.Count
        ie = sum(tl.InteractiveSequences(k).Count for k in range(1, iq + 1)) if iq else 0
        print(f"Slide {i:02d}: effect={int(sl.SlideShowTransition.EntryEffect)} links={int(sl.Hyperlinks.Count)} main={int(tl.MainSequence.Count)} trig={iq}({ie})")
        if i in (4, 8, 9, 10):
            sl.Export(str(render_dir / f"fixed_slide_{i:02d}.png"), "PNG", 1920, 1080)
    pres.Close()
    pp.Quit()


if __name__ == "__main__":
    src = Path(r"c:\Users\ISRAR HUSSAIN\OneDrive\Documents\scam\COA_Project_8Bit_USR_ProSim_Fade.pptx")
    out_ws = Path(r"c:\Users\ISRAR HUSSAIN\OneDrive\Documents\scam\COA_Project_8Bit_USR_ProSim_Fade_v2.pptx")
    out_dl = Path(r"C:\Users\ISRAR HUSSAIN\Downloads\COA_8Bit_USR_ProSim_Fade_v2.pptx")
    renders = Path(r"C:\Users\ISRAR HUSSAIN\.gemini\antigravity\brain\14fa43fa-9d0c-4c94-a61f-1c585cd5981b\scratch\ppt_gate_fixed")
    fix_slides(src, out_ws, out_dl)
    export_and_audit(out_ws, renders)
