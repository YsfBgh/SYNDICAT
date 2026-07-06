from pathlib import Path
import os

from PIL import Image as PILImage, ImageDraw, ImageFont
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm, mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "outputs" / "rapport_profyle_style"
PDF = OUT / "Rapport_PFA_SyndicPro_style_PROFYLE.pdf"
TMP = OUT / "_tmp_build.pdf"

GREEN = colors.HexColor("#2f7d20")
BLUE = colors.HexColor("#1f4e79")
INK = colors.HexColor("#111111")
LIGHT = colors.HexColor("#f4f7fb")
LINE = colors.HexColor("#222222")

ASSETS = {
    "logo": ROOT / "outputs" / "rapport_final" / "brand" / "syndicpro_logo.png",
    "stack": ROOT / "outputs" / "rapport_final" / "brand" / "tech_stack.png",
    "arch": ROOT / "outputs" / "rapport_final" / "diagrams" / "architecture_jee_postgresql.png",
    "jee_academic": OUT / "architecture_backend_jee_academique_postgresql.png",
    "tech_logos": OUT / "planche_technologies_syndicpro.png",
    "security_flow": OUT / "schema_securite_jwt_otp.png",
    "ux_board": OUT / "principes_ui_ux_syndicpro.png",
    "usecase": ROOT / "outputs" / "uml_redesign" / "01_use_case_syndicpro.png",
    "classes": ROOT / "outputs" / "uml_redesign" / "02_classes_syndicpro.png",
    "sequence": ROOT / "outputs" / "uml_redesign" / "03_sequence_connexion.png",
    "uml_arch": ROOT / "outputs" / "uml_redesign" / "04_architecture_jee.png",
    "login": ROOT / "outputs" / "rapport_final" / "screens" / "login.png",
    "dashboard": ROOT / "outputs" / "rapport_final" / "screens" / "dashboard.png",
    "residences": ROOT / "outputs" / "rapport_final" / "screens" / "residences.png",
    "appels": ROOT / "outputs" / "rapport_final" / "screens" / "appels.png",
    "paiements": ROOT / "outputs" / "rapport_final" / "screens" / "paiements.png",
}


def register_fonts():
    candidates = {
        "TNR": r"C:\Windows\Fonts\times.ttf",
        "TNR-Bold": r"C:\Windows\Fonts\timesbd.ttf",
        "TNR-Italic": r"C:\Windows\Fonts\timesi.ttf",
        "TNR-BoldItalic": r"C:\Windows\Fonts\timesbi.ttf",
    }
    try:
        for name, file in candidates.items():
            if os.path.exists(file):
                pdfmetrics.registerFont(TTFont(name, file))
        return "TNR"
    except Exception:
        return "Times-Roman"
    return "Times-Roman"


BASE_FONT = register_fonts()
FONT = BASE_FONT
FONT_BOLD = "TNR-Bold" if BASE_FONT == "TNR" else "Times-Bold"
FONT_ITALIC = "TNR-Italic" if BASE_FONT == "TNR" else "Times-Italic"
FONT_BOLDITALIC = "TNR-BoldItalic" if BASE_FONT == "TNR" else "Times-BoldItalic"


class ReportDoc(BaseDocTemplate):
    def __init__(self, filename, **kwargs):
        super().__init__(filename, pagesize=A4, **kwargs)
        self.toc_entries = []
        self.fig_entries = []
        frame = Frame(2.55 * cm, 2.35 * cm, A4[0] - 5.1 * cm, A4[1] - 4.75 * cm, id="main")
        template = PageTemplate(id="profyle", frames=[frame], onPage=draw_page)
        self.addPageTemplates([template])

    def afterFlowable(self, flowable):
        text = getattr(flowable, "_toc_text", None)
        if text:
            level = getattr(flowable, "_toc_level", 0)
            self.toc_entries.append((level, text, self.canv.getPageNumber() - 1))
        fig = getattr(flowable, "_fig_text", None)
        if fig:
            num = getattr(flowable, "_fig_num", "")
            self.fig_entries.append((num, fig, self.canv.getPageNumber() - 1))


def draw_diag_triangle(c, points, fill=GREEN):
    c.setFillColor(fill)
    p = c.beginPath()
    p.moveTo(points[0][0], points[0][1])
    for x, y in points[1:]:
        p.lineTo(x, y)
    p.close()
    c.drawPath(p, fill=1, stroke=0)


def draw_emsi_mark(c, x, y, scale=1.0):
    c.setFillColor(GREEN)
    c.setFont(FONT_BOLD, 13 * scale)
    c.drawString(x, y + 18 * scale, "ECOLE MAROCAINE DES")
    c.drawString(x, y + 4 * scale, "SCIENCES DE L'INGENIEUR")
    c.setFillColor(colors.black)
    c.setFont(FONT, 7.5 * scale)
    c.drawString(x, y - 8 * scale, "Membre de HONORIS UNITED UNIVERSITIES")
    c.setStrokeColor(GREEN)
    c.setLineWidth(1.0)
    c.line(x, y - 12 * scale, x + 145 * scale, y - 12 * scale)


def draw_cover(c):
    w, h = A4
    draw_diag_triangle(c, [(0, h), (0, h - 220), (170, h)], GREEN)
    draw_diag_triangle(c, [(w, 0), (w, 220), (w - 170, 0)], GREEN)

    c.setStrokeColor(colors.black)
    c.setFillColor(colors.white)
    c.roundRect(143, h - 143, 34, 34, 6, fill=1, stroke=1)
    c.setFillColor(colors.black)
    c.setFont(FONT_BOLD, 12)
    c.drawCentredString(160, h - 123, "SP")
    c.setFont(FONT_BOLD, 19)
    c.drawString(190, h - 126, "SYNDICPRO")
    c.setFont(FONT, 8.5)
    c.drawString(190, h - 139, "Gestion moderne de copropriété")
    draw_emsi_mark(c, 330, h - 130, 0.82)

    c.setStrokeColor(colors.black)
    c.setLineWidth(0.8)
    c.line(85, h - 205, w - 85, h - 205)
    c.line(85, h - 292, w - 85, h - 292)
    c.setFillColor(colors.black)
    c.setFont(FONT_BOLD, 24)
    c.drawCentredString(w / 2, h - 245, "Plateforme web de gestion de copropriété -")
    c.drawCentredString(w / 2, h - 276, "SYNDICPRO")

    c.setFont(FONT, 18)
    names = ["BOUGHANEM YOUSSEF", "SRATI SAAD", "AMRANI IMAD"]
    y = h - 355
    for name in names:
        c.drawCentredString(w / 2, y, name)
        y -= 23

    c.setFont(FONT, 13)
    c.drawCentredString(w / 2, h - 470, "4EME ANNEE DEVELOPPEMENT DIGITAL ET SYSTEMES D'INFORMATION")
    c.drawCentredString(w / 2, h - 518, "2025-2026")

    c.setFont(FONT_BOLDITALIC, 12)
    c.drawString(120, 115, "Tuteur(s) EMSI :")
    c.drawString(370, 115, "Membres du jury :")
    c.setFont(FONT, 12)
    c.drawString(120, 98, "HOUSSAM BAZZA")
    c.drawString(370, 98, "A préciser")
    c.setFont(FONT, 10)
    c.drawRightString(w - 22, 18, "EMSI Tanger")


def draw_page(c, doc):
    page = c.getPageNumber()
    if page == 1:
        draw_cover(c)
        return
    c.setFillColor(colors.black)
    c.setFont(FONT, 10)
    c.drawCentredString(A4[0] / 2, 18 * mm, str(page - 1))


styles = getSampleStyleSheet()
styles.add(
    ParagraphStyle(
        "BodyFr",
        parent=styles["Normal"],
        fontName=FONT,
        fontSize=11.2,
        leading=14.1,
        alignment=TA_JUSTIFY,
        firstLineIndent=0.7 * cm,
        spaceAfter=7,
    )
)
styles.add(ParagraphStyle("CenterTitle", fontName=FONT_BOLD, fontSize=13, leading=16, alignment=TA_CENTER, spaceAfter=18))
styles.add(ParagraphStyle("ChapterNum", fontName=FONT_BOLD, fontSize=24, leading=28, alignment=TA_LEFT, spaceAfter=24))
styles.add(ParagraphStyle("ChapterTitle", fontName=FONT_BOLD, fontSize=25, leading=31, alignment=TA_LEFT, spaceAfter=30))
styles.add(ParagraphStyle("Sec", fontName=FONT_BOLD, fontSize=17, leading=22, alignment=TA_LEFT, spaceBefore=14, spaceAfter=10))
styles.add(ParagraphStyle("SubSec", fontName=FONT_BOLD, fontSize=13.5, leading=17, alignment=TA_LEFT, spaceBefore=9, spaceAfter=6))
styles.add(ParagraphStyle("Small", fontName=FONT, fontSize=9.5, leading=12.5, alignment=TA_JUSTIFY, spaceAfter=5))
styles.add(ParagraphStyle("TOC", fontName=FONT, fontSize=11.2, leading=16, alignment=TA_LEFT))
styles.add(ParagraphStyle("TOCBold", fontName=FONT_BOLD, fontSize=11.5, leading=16, alignment=TA_LEFT))
styles.add(ParagraphStyle("Caption", fontName=FONT_ITALIC, fontSize=9.6, leading=12, alignment=TA_CENTER, spaceBefore=4, spaceAfter=10))
styles.add(ParagraphStyle("BulletFr", fontName=FONT, fontSize=10.9, leading=13.8, alignment=TA_JUSTIFY, leftIndent=0.7 * cm, bulletIndent=0.25 * cm, spaceAfter=4))


def p(text, style="BodyFr"):
    return Paragraph(text, styles[style])


def heading(text, level=1):
    st = "ChapterTitle" if level == 0 else ("Sec" if level == 1 else "SubSec")
    para = Paragraph(text, styles[st])
    para._toc_text = text
    para._toc_level = 0 if level == 0 else level
    return para


def bullet(text):
    return Paragraph(text, styles["BulletFr"], bulletText="-")


def hr(width=1):
    return Table([[""]], colWidths=[A4[0] - 5.1 * cm], rowHeights=[1], style=[("LINEBELOW", (0, 0), (-1, -1), width, colors.black)])


def caption(num, text):
    para = Paragraph(f"Figure {num} - {text}", styles["Caption"])
    para._fig_num = num
    para._fig_text = text
    return para


def image_flow(path, max_w=15.4 * cm, max_h=13.8 * cm):
    img = Image(str(path))
    iw, ih = img.imageWidth, img.imageHeight
    ratio = min(max_w / iw, max_h / ih, 1.0)
    img.drawWidth = iw * ratio
    img.drawHeight = ih * ratio
    img.hAlign = "CENTER"
    return img


def figure(story, num, title, key, max_w=15.5 * cm, max_h=12.8 * cm):
    path = ASSETS[key]
    if path.exists():
        story.append(Spacer(1, 8))
        story.append(image_flow(path, max_w, max_h))
        story.append(caption(num, title))


def pil_font(size=28, bold=False):
    choices = [
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\timesbd.ttf" if bold else r"C:\Windows\Fonts\times.ttf",
    ]
    for file in choices:
        if os.path.exists(file):
            return ImageFont.truetype(file, size)
    return ImageFont.load_default()


def draw_arrow(draw, start, end, fill="#222222", width=3):
    x1, y1 = start
    x2, y2 = end
    draw.line((x1, y1, x2, y2), fill=fill, width=width)
    if x2 >= x1:
        pts = [(x2, y2), (x2 - 12, y2 - 7), (x2 - 12, y2 + 7)]
    else:
        pts = [(x2, y2), (x2 + 12, y2 - 7), (x2 + 12, y2 + 7)]
    draw.polygon(pts, fill=fill)


def generate_academic_architecture():
    path = ASSETS["jee_academic"]
    path.parent.mkdir(parents=True, exist_ok=True)
    img = PILImage.new("RGB", (1500, 820), "white")
    draw = ImageDraw.Draw(img)
    grid = "#e8edf3"
    for x in range(0, 1500, 18):
        draw.line((x, 0, x, 820), fill=grid, width=1)
    for y in range(0, 820, 18):
        draw.line((0, y, 1500, y), fill=grid, width=1)

    title = pil_font(40, True)
    small = pil_font(21, False)
    box_title = pil_font(27, True)
    box_text = pil_font(20, False)
    draw.text((55, 38), "Architecture Backend JEE - SyndicPro", fill="#111111", font=title)
    draw.text((55, 80), "Flux React -> REST Controller / Servlet -> Service Layer -> DAO / Repository -> PostgreSQL", fill="#4c5967", font=small)
    draw.rectangle((70, 128, 1430, 760), outline="#222222", width=3)
    draw.rectangle((95, 112, 305, 145), fill="white", outline="#222222", width=2)
    draw.text((112, 118), "Architecture applicative", fill="#111111", font=small)

    boxes = [
        (125, 300, 340, 440, "<<Client>>", "React Frontend", "HTTP / JSON"),
        (415, 300, 635, 440, "<<JAX-RS>>", "REST Controller", "DTO + validation"),
        (710, 300, 930, 440, "<<Service>>", "Service Layer", "Règles métier"),
        (1005, 300, 1235, 440, "<<DAO>>", "DAO / Repository", "JDBC / SQL"),
        (1085, 525, 1335, 665, "<<Database>>", "PostgreSQL", "Contraintes + index"),
    ]
    for x1, y1, x2, y2, stereo, name, desc in boxes:
        draw.rectangle((x1, y1, x2, y2), fill="#eaf2f8", outline="#1f3349", width=2)
        draw.rectangle((x1 + 12, y1 + 17, x1 + 30, y1 + 35), fill="white", outline="#78909c", width=1)
        draw.text((x1 + 42, y1 + 18), stereo, fill="#52606d", font=pil_font(14, False))
        draw.text((x1 + 25, y1 + 55), name, fill="#111111", font=box_title)
        draw.text((x1 + 25, y1 + 95), desc, fill="#475569", font=box_text)

    draw_arrow(draw, (340, 370), (415, 370))
    draw_arrow(draw, (635, 370), (710, 370))
    draw_arrow(draw, (930, 370), (1005, 370))
    draw_arrow(draw, (1120, 440), (1165, 525))
    draw.text((358, 340), "HTTP", fill="#334155", font=pil_font(15, False))
    draw.text((655, 340), "DTO", fill="#334155", font=pil_font(15, False))
    draw.text((950, 340), "métier", fill="#334155", font=pil_font(15, False))
    draw.text((1135, 475), "JDBC", fill="#334155", font=pil_font(15, False))

    draw.rectangle((345, 570, 900, 710), fill="#edf8f4", outline="#0f766e", width=2)
    draw.text((375, 595), "Responsabilités transversales", fill="#0f766e", font=pil_font(25, True))
    for i, line in enumerate(["- JWT Bearer + OTP email SMTP", "- Validation backend + CORS contrôlé", "- Hash mots de passe + contrôle rôles"]):
        draw.text((385, 635 + i * 24), line, fill="#102a43", font=pil_font(18, False))

    img.save(path)


def center_text(draw, box, text, font, fill="#111111"):
    x1, y1, x2, y2 = box
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text((x1 + (x2 - x1 - tw) / 2, y1 + (y2 - y1 - th) / 2), text, fill=fill, font=font)


def generate_tech_logos_panel():
    path = ASSETS["tech_logos"]
    img = PILImage.new("RGB", (1500, 900), "white")
    draw = ImageDraw.Draw(img)
    title = pil_font(42, True)
    sub = pil_font(22, False)
    card_title = pil_font(28, True)
    card_text = pil_font(18, False)
    draw.text((70, 55), "Stack technique - SyndicPro", fill="#111111", font=title)
    draw.text((70, 105), "Frontend React, backend Java Enterprise Edition, PostgreSQL, sécurité JWT/OTP et SMTP", fill="#52606d", font=sub)
    colors_cards = [
        ("React", "#61dafb", "Interface SPA\nVite + composants"),
        ("JEE", "#e76f00", "API REST\nJakarta / Servlets"),
        ("PostgreSQL", "#336791", "Base relationnelle\nContraintes + index"),
        ("JWT", "#111827", "Session stateless\nBearer token"),
        ("SMTP", "#16a34a", "OTP email\nCompte applicatif"),
        ("CSS", "#2563eb", "Design system\nResponsive UI"),
        ("Docker", "#2496ed", "Déploiement\nConteneurisation"),
        ("Git", "#f05032", "Versionning\nTraçabilité code"),
    ]
    x0, y0 = 95, 175
    w, h, gap = 300, 235, 35
    for i, (name, color, desc) in enumerate(colors_cards):
        col = i % 4
        row = i // 4
        x = x0 + col * (w + gap)
        y = y0 + row * (h + 45)
        draw.rounded_rectangle((x, y, x + w, y + h), radius=18, fill="#f8fafc", outline="#b8c2cc", width=2)
        draw.ellipse((x + 28, y + 28, x + 102, y + 102), fill=color, outline=color)
        center_text(draw, (x + 28, y + 28, x + 102, y + 102), name[:3].upper(), pil_font(20, True), "white")
        draw.text((x + 125, y + 34), name, fill="#111111", font=card_title)
        draw.line((x + 28, y + 124, x + w - 28, y + 124), fill="#d5dde7", width=2)
        for j, line in enumerate(desc.split("\n")):
            draw.text((x + 32, y + 145 + j * 28), line, fill="#334155", font=card_text)
    draw.rectangle((70, 805, 1430, 845), fill="#eef8f3", outline="#2f7d20")
    draw.text((92, 815), "Choix directeur : technologie simple, maintenable, sécurisée et explicable pour une soutenance académique et un vrai déploiement.", fill="#123d2c", font=pil_font(20, False))
    img.save(path)


def generate_security_flow():
    path = ASSETS["security_flow"]
    img = PILImage.new("RGB", (1500, 820), "white")
    draw = ImageDraw.Draw(img)
    for x in range(0, 1500, 20):
        draw.line((x, 0, x, 820), fill="#eef2f7")
    for y in range(0, 820, 20):
        draw.line((0, y, 1500, y), fill="#eef2f7")
    draw.text((70, 50), "Chaîne de sécurité - Authentification SyndicPro", fill="#111111", font=pil_font(38, True))
    draw.text((70, 95), "Mot de passe haché, OTP email, JWT signé, contrôle des rôles et accès protégé aux ressources.", fill="#52606d", font=pil_font(21, False))
    steps = [
        ("1", "Saisie email\nmot de passe", "#dbeafe"),
        ("2", "Vérification\nPostgreSQL", "#e0f2fe"),
        ("3", "Envoi OTP\nSMTP", "#dcfce7"),
        ("4", "Validation\ncode OTP", "#fef3c7"),
        ("5", "Création\nJWT", "#ede9fe"),
        ("6", "Accès API\npar rôle", "#fee2e2"),
    ]
    y = 280
    box_w = 170
    x = 90
    for i, (num, label, fill) in enumerate(steps):
        draw.rounded_rectangle((x, y, x + box_w, y + 155), radius=12, fill=fill, outline="#334155", width=2)
        draw.ellipse((x + 18, y + 18, x + 56, y + 56), fill="#111827")
        center_text(draw, (x + 18, y + 18, x + 56, y + 56), num, pil_font(20, True), "white")
        for j, line in enumerate(label.split("\n")):
            draw.text((x + 24, y + 78 + j * 30), line, fill="#111111", font=pil_font(21, True if j == 0 else False))
        if i < len(steps) - 1:
            draw_arrow(draw, (x + box_w, y + 78), (x + box_w + 50, y + 78), "#111827", 4)
        x += box_w + 60
    draw.rounded_rectangle((210, 560, 1290, 690), radius=14, fill="#f8fafc", outline="#94a3b8", width=2)
    draw.text((245, 585), "Règle importante", fill="#111111", font=pil_font(28, True))
    draw.text((245, 625), "Le copropriétaire ne s'auto-inscrit pas : le syndic crée ou invite les comptes rattachés à sa résidence.", fill="#334155", font=pil_font(23, False))
    img.save(path)


def generate_ux_board():
    path = ASSETS["ux_board"]
    img = PILImage.new("RGB", (1500, 860), "white")
    draw = ImageDraw.Draw(img)
    draw.text((70, 55), "Principes UI/UX retenus", fill="#111111", font=pil_font(40, True))
    draw.text((70, 104), "Interface sobre pour un syndic professionnel : navigation stable, actions visibles, formulaires courts et feedback immédiat.", fill="#52606d", font=pil_font(21, False))
    cards = [
        ("Navigation claire", "Menu latéral par domaines : pilotage, recouvrement, opérations, administration.", "#dbeafe"),
        ("Action principale visible", "Chaque écran met en avant une action métier unique : ajouter, créer, enregistrer ou relancer.", "#dcfce7"),
        ("Données lisibles", "Cartes d'indicateurs, tableaux propres et états vides utiles pour éviter la confusion.", "#fef3c7"),
        ("Simplicité métier", "Pas d'inscription copropriétaire publique. Le syndic garde le contrôle des comptes.", "#ede9fe"),
        ("Feedback système", "Messages API, statuts de connexion PostgreSQL et confirmations après sauvegarde.", "#fee2e2"),
        ("Responsive", "Mise en page adaptée pour ordinateur et écrans plus petits, sans surcharge visuelle.", "#e0f2fe"),
    ]
    x0, y0 = 85, 180
    w, h, gapx, gapy = 405, 185, 55, 42
    for i, (title, body, fill) in enumerate(cards):
        col = i % 3
        row = i // 3
        x = x0 + col * (w + gapx)
        y = y0 + row * (h + gapy)
        draw.rounded_rectangle((x, y, x + w, y + h), radius=14, fill=fill, outline="#94a3b8", width=2)
        draw.text((x + 28, y + 24), f"0{i+1}", fill="#1f2937", font=pil_font(30, True))
        draw.text((x + 92, y + 28), title, fill="#111111", font=pil_font(25, True))
        words = body.split()
        lines, line = [], ""
        for word in words:
            test = f"{line} {word}".strip()
            if draw.textlength(test, font=pil_font(18, False)) < w - 55:
                line = test
            else:
                lines.append(line)
                line = word
        if line:
            lines.append(line)
        for j, ln in enumerate(lines[:4]):
            draw.text((x + 28, y + 80 + j * 25), ln, fill="#334155", font=pil_font(18, False))
    draw.line((95, 720, 1405, 720), fill="#111111", width=2)
    draw.text((95, 746), "Objectif de design : une application professionnelle, compréhensible rapidement par un syndic non technicien.", fill="#111111", font=pil_font(23, True))
    img.save(path)


def table(data, widths=None, font_size=9.5):
    t = Table(data, colWidths=widths, repeatRows=1)
    t.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (-1, 0), FONT_BOLD),
                ("FONTNAME", (0, 1), (-1, -1), FONT),
                ("FONTSIZE", (0, 0), (-1, -1), font_size),
                ("LEADING", (0, 0), (-1, -1), font_size + 2.5),
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e8eef5")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.black),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#9ca8b8")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    return t


def toc_page(story, toc_entries):
    story.append(p("Table des matières", "CenterTitle"))
    story.append(Spacer(1, 8))
    if not toc_entries:
        toc_entries = [
            (0, "Introduction Générale", 8),
            (0, "Chapitre 1 - Cadre général du projet", 10),
            (0, "Chapitre 2 - Spécifications du projet", 16),
            (0, "Chapitre 3 - Analyse et Conception", 24),
            (0, "Chapitre 4 - Développement", 34),
            (0, "Chapitre 5 - Tests, Validation et Qualité", 45),
            (0, "Conclusion Générale", 52),
        ]
    rows = []
    for level, text, page in toc_entries:
        style = styles["TOCBold"] if level == 0 else styles["TOC"]
        indent = 0.0 if level == 0 else 0.55 * cm
        rows.append([Paragraph(text, ParagraphStyle(f"toc{len(rows)}", parent=style, leftIndent=indent)), Paragraph(str(page), style)])
    t = Table(rows, colWidths=[13.5 * cm, 1.2 * cm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("ALIGN", (1, 0), (1, -1), "RIGHT"), ("BOTTOMPADDING", (0, 0), (-1, -1), 4)]))
    story.append(t)
    story.append(PageBreak())


def figures_page(story, fig_entries):
    story.append(p("Table des figures", "CenterTitle"))
    story.append(Spacer(1, 8))
    if not fig_entries:
        fig_entries = [
            ("1.1", "Positionnement fonctionnel de SyndicPro", 12),
            ("2.1", "Architecture technique cible", 22),
            ("3.1", "Diagramme de cas d'utilisation", 29),
            ("3.2", "Diagramme de classes", 30),
            ("3.3", "Diagramme de séquence Connexion", 32),
            ("4.1", "Ecran de connexion", 40),
        ]
    rows = [[Paragraph(f"Figure {n} - {txt}", styles["TOC"]), Paragraph(str(pg), styles["TOC"])] for n, txt, pg in fig_entries]
    t = Table(rows, colWidths=[13.5 * cm, 1.2 * cm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("ALIGN", (1, 0), (1, -1), "RIGHT"), ("BOTTOMPADDING", (0, 0), (-1, -1), 4)]))
    story.append(t)
    story.append(PageBreak())


def chapter(story, num, title, intro):
    story.append(PageBreak())
    story.append(Spacer(1, 72))
    story.append(heading(f"Chapitre {num}", 0))
    story.append(heading(title, 0))
    story.append(p(intro))
    story.append(Spacer(1, 14))


def add_resume(story):
    story.append(Spacer(1, 128))
    story.append(p("Résumé", "CenterTitle"))
    story.append(
        p(
            "Ce rapport présente la conception, le développement et la validation de SyndicPro, "
            "une plateforme web de gestion de copropriété destinée aux syndics professionnels au Maroc, "
            "avec un premier périmètre orienté vers la ville de Tanger. Le projet répond au besoin de "
            "digitaliser les opérations quotidiennes d'un syndic: gestion des résidences, lots, copropriétaires, "
            "appels de fonds, paiements, reçus, dépenses, notifications et tableaux de bord. La solution est "
            "construite avec un frontend React et un backend Java Enterprise Edition expose sous forme d'API REST, "
            "sécurisé par JWT, OTP et contrôle des rôles. La base de données PostgreSQL permet de conserver les "
            "données métier réelles et de préparer l'évolution vers un produit professionnel déployable.",
        )
    )
    story.append(
        p(
            "Le travail a été réalisé par Youssef Boughanem, Saad Srati et Imad Amrani dans le cadre de la "
            "4ème année Développement Digital et Systèmes d'Information à l'EMSI Tanger, sous l'encadrement de "
            "Monsieur Houssam Bazza. Le rapport adopte une démarche complète: étude du contexte marocain, "
            "analyse des besoins, conception UML, choix technologiques, développement de l'interface, "
            "réalisation du backend JEE, connexion à PostgreSQL et validation des scénarios critiques."
        )
    )
    story.append(Spacer(1, 18))
    story.append(hr())
    story.append(Spacer(1, 38))
    story.append(p("Summary", "CenterTitle"))
    story.append(
        p(
            "This report presents the design, development and validation of SyndicPro, a web platform for "
            "condominium management aimed at professional property managers in Morocco, initially focused on "
            "Tangier. The project addresses the need to digitize daily operations such as residences, units, "
            "owners, fund calls, payments, receipts, expenses, notifications and dashboards. The system is built "
            "with a React frontend and a Java Enterprise Edition backend exposed through REST APIs, secured with "
            "JWT, OTP and role based access control. PostgreSQL stores the operational data and prepares the "
            "application for a professional deployment.",
        )
    )
    story.append(
        p(
            "The project was carried out by Youssef Boughanem, Saad Srati and Imad Amrani as part of the fourth "
            "year Digital Development and Information Systems program at EMSI Tangier, supervised by Mr. Houssam "
            "Bazza. The report follows an academic engineering approach, from context and requirements to UML "
            "design, JEE implementation, PostgreSQL persistence, security and validation."
        )
    )
    story.append(PageBreak())


def add_remerciements(story):
    story.append(Spacer(1, 116))
    story.append(p("Remerciements", "CenterTitle"))
    story.append(
        p(
            "Nous tenons à exprimer notre profonde gratitude à l'Ecole Marocaine des Sciences de l'Ingénieur - EMSI "
            "Tanger - pour le cadre pédagogique et technique qui a permis la réalisation de ce projet. Nous remercions "
            "particulièrement notre encadrant Monsieur Houssam Bazza pour son accompagnement, ses remarques et ses "
            "orientations durant les phases d'analyse, de conception, de développement et de préparation du rapport.",
        )
    )
    story.append(
        p(
            "Nous remercions également l'ensemble des enseignants de la filière Développement Digital et Systèmes "
            "d'Information pour les connaissances transmises dans les domaines du développement web, des bases de "
            "données, de la sécurité et de l'ingénierie logicielle. Ces acquis ont été essentiels pour transformer "
            "une idée métier en application structurée, sécurisée et présentable dans un contexte professionnel.",
        )
    )
    story.append(
        p(
            "Enfin, nous remercions toutes les personnes ayant contribué, directement ou indirectement, à la réflexion "
            "sur les besoins des syndics, les difficultés de gestion des copropriétés et la qualité de l'expérience "
            "utilisateur attendue par les professionnels du domaine."
        )
    )
    story.append(PageBreak())


def add_intro(story):
    story.append(Spacer(1, 60))
    story.append(heading("Introduction Générale", 0))
    paragraphs = [
        "La gestion de copropriété représente un domaine où les tâches administratives, financières et relationnelles sont nombreuses. Un syndic doit suivre les lots, les copropriétaires, les appels de fonds, les encaissements, les dépenses, les pièces justificatives et la communication avec les résidents. Lorsque ces opérations restent gérées par fichiers dispersés ou par échanges informels, le risque d'erreur, de retard et de manque de transparence augmente.",
        "Au Maroc, la professionnalisation de la gestion des copropriétés devient plus importante avec l'évolution des exigences de transparence comptable. Le Décret n° 2.23.700, publié au Bulletin Officiel n° 7391 du 31 mars 2025, fixe les règles comptables spécifiques aux syndicats de copropriétaires. Ce contexte encourage la mise en place d'outils capables de structurer les données et de produire des états exploitables.",
        "SyndicPro est proposé comme une application web professionnelle, simple et orientée métier. L'objectif n'est pas de multiplier les écrans, mais de fournir une base fiable pour gérer les résidences, les copropriétaires, les appels de fonds et les paiements dans une interface claire, avec un backend Java Enterprise Edition et une base PostgreSQL.",
        "Le choix du sujet provient d'un constat concret: la copropriété est un besoin quotidien, proche de la vie urbaine marocaine, mais la gestion numérique reste encore inégale selon les syndics. Certains acteurs utilisent des solutions généralistes qui ne reflètent pas exactement leurs processus, tandis que d'autres s'appuient sur des méthodes manuelles difficiles à maintenir. Une solution dédiée permet de formaliser les règles métier et de réduire les tâches répétitives.",
        "Le projet ne se limite donc pas à une interface graphique. Il cherche à démontrer une démarche complète d'ingénierie: identification du problème, définition du périmètre, conception UML, choix d'une architecture JEE simple, sécurisation des accès, modélisation relationnelle et préparation d'une base technique capable d'être prolongée après la soutenance.",
        "Le présent rapport décrit le contexte du projet, le cahier des charges, la conception UML, l'architecture technique, les choix de développement, la sécurité, les tests réalisés et les perspectives d'évolution.",
    ]
    for text in paragraphs:
        story.append(p(text))
    story.append(PageBreak())


def add_ch1(story):
    chapter(
        story,
        1,
        "Cadre général du projet",
        "Ce premier chapitre situe le projet SyndicPro dans son contexte pédagogique, métier et économique. Il présente la problématique, les objectifs et les raisons qui justifient la réalisation d'une application spécialisée pour les syndics de copropriété au Maroc.",
    )
    story.append(heading("1  Contexte du projet", 1))
    for text in [
        "Le syndic de copropriété gère des opérations répétitives mais sensibles: collecte des charges, suivi des paiements, conservation des documents, communication avec les copropriétaires et préparation des états financiers. Ces opérations exigent une traçabilité et une organisation rigoureuse.",
        "Dans plusieurs petites structures, une partie de cette gestion reste réalisée avec des tableurs, des messages WhatsApp, des reçus manuels ou des dossiers non centralisés. Cette pratique peut fonctionner au début, mais elle devient fragile dès qu'un syndic gère plusieurs résidences ou plusieurs dizaines de copropriétaires.",
        "SyndicPro vise donc un usage professionnel: un syndic peut piloter ses résidences, créer des appels de fonds, enregistrer les paiements, suivre les impayés et produire des justificatifs depuis un espace unique.",
        "Le projet s'inscrit aussi dans une logique de transformation digitale locale. Les grandes plateformes de gestion peuvent être coûteuses ou trop complexes pour un syndic indépendant. À l'inverse, un outil trop simplifié ne répond pas aux exigences de suivi financier et de traçabilité. SyndicPro cherche un équilibre: une interface compréhensible, mais une base métier suffisamment structurée pour accompagner l'évolution vers un produit SaaS.",
        "Le choix de Tanger comme périmètre initial est cohérent avec la croissance urbaine de la ville, la multiplication des résidences et le besoin de services de gestion mieux organisés. Ce périmètre permet de concevoir un MVP réaliste avant d'envisager une extension à d'autres villes marocaines.",
    ]:
        story.append(p(text))

    story.append(heading("2  Problématique", 1))
    story.append(
        p(
            "La problématique principale peut être formulée ainsi: comment concevoir une application web simple, sécurisée et adaptée au contexte marocain, permettant à un syndic professionnel de gérer plusieurs résidences, les copropriétaires et les flux financiers, tout en gardant une architecture backend claire et exploitable en Java Enterprise Edition ?"
        )
    )
    story.append(
        p(
            "Cette problématique combine deux dimensions. La première est fonctionnelle: le système doit représenter correctement le métier du syndic, les lots, les copropriétaires, les appels de fonds et les paiements. La deuxième est technique: l'application doit être maintenable, sécurisée, connectée à une vraie base PostgreSQL et conçue de façon suffisamment simple pour être comprise, soutenue et améliorée par une équipe d'étudiants."
        )
    )
    story.append(bullet("Centraliser les données liées aux résidences, lots, copropriétaires et paiements."))
    story.append(bullet("Réduire les erreurs de calcul et de suivi dans les appels de fonds."))
    story.append(bullet("Sécuriser l'accès par authentification, JWT, OTP et rôles métier."))
    story.append(bullet("Préparer une base de données PostgreSQL réelle pour un déploiement professionnel."))

    story.append(heading("3  Objectifs pédagogiques", 1))
    for text in [
        "Le projet permet de mettre en pratique les notions de conception UML, architecture web, base de données relationnelle, sécurité applicative et séparation des couches backend.",
        "Le choix d'un backend JEE permet de travailler une architecture proche des applications d'entreprise: contrôleurs REST, services métier, repositories DAO, DTO, validations et configuration centralisée.",
        "La partie frontend permet de renforcer les compétences en React, ergonomie, structuration des composants et consommation d'API. La partie backend met l'accent sur la logique métier, la sécurité, les transactions et la persistance relationnelle. La combinaison des deux donne un projet complet, proche d'un cas réel de développement en entreprise.",
        "Le projet a aussi un intérêt documentaire: les diagrammes UML, les captures, les tableaux et les justifications techniques permettent d'expliquer chaque choix. Le rapport devient ainsi un support de soutenance et un document de transmission pour reprendre le projet après la phase PFA.",
    ]:
        story.append(p(text))

    story.append(heading("4  Périmètre du MVP", 1))
    data = [
        ["Module", "Objectif"],
        ["Authentification", "Connexion sécurisée, JWT, OTP email et gestion de session."],
        ["Résidences", "Créer et gérer les immeubles administrés par le syndic."],
        ["Lots", "Associer des lots à une résidence et à un copropriétaire."],
        ["Copropriétaires", "Créer les comptes depuis l'espace syndic, sans auto-inscription copropriétaire."],
        ["Appels de fonds", "Créer les appels et suivre leur état par lot."],
        ["Paiements", "Enregistrer les encaissements et générer les reçus."],
        ["Tableaux de bord", "Afficher les indicateurs de pilotage: lots, impayés, recouvrement, trésorerie."],
    ]
    story.append(table(data, [3.8 * cm, 11.0 * cm]))

    story.append(heading("5  Positionnement produit", 1))
    story.append(
        p(
            "La cible principale est le syndic professionnel indépendant qui gère plusieurs résidences, mais qui n'a pas encore besoin d'un ERP lourd. L'interface doit rester claire, rapide et centrée sur les opérations réellement fréquentes."
        )
    )
    story.append(
        p(
            "Le produit est volontairement positionné entre le tableur et la solution enterprise. Il ne cherche pas à couvrir immédiatement tous les modules possibles, mais à traiter correctement le noyau métier: résidences, lots, copropriétaires, appels, paiements et suivi financier. Cette stratégie réduit la complexité du MVP et facilite l'adoption par un utilisateur non technicien."
        )
    )
    figure(story, "1.1", "Positionnement fonctionnel de SyndicPro", "stack", 14.8 * cm, 9.5 * cm)


def add_ch2(story):
    chapter(
        story,
        2,
        "Spécifications du projet",
        "Ce chapitre définit le cahier des charges fonctionnel et technique. Il précise les utilisateurs, les règles métier, les exigences de sécurité et les technologies retenues.",
    )
    story.append(heading("1  Acteurs du système", 1))
    data = [
        ["Acteur", "Rôle dans l'application"],
        ["Super administrateur", "Compte interne déjà créé. Il supervise l'ensemble de l'application et les comptes syndics."],
        ["Syndic", "Utilisateur principal. Il crée ses résidences, ses lots, ses copropriétaires et pilote les paiements."],
        ["Copropriétaire", "Compte créé par le syndic. Il consulte ses charges, paiements, reçus et notifications."],
    ]
    story.append(table(data, [4.2 * cm, 10.6 * cm]))

    story.append(heading("2  Besoins fonctionnels", 1))
    for text in [
        "Le copropriétaire ne crée pas son compte depuis l'interface publique. Cette règle évite les inscriptions non contrôlées et respecte le fonctionnement métier: le syndic connaît les lots et invite ou crée les copropriétaires rattachés à ses résidences.",
        "Le syndic dispose d'une interface de pilotage lui permettant d'ajouter une résidence, de créer des lots, d'affecter les propriétaires, de générer les appels de fonds, d'enregistrer les paiements et de suivre l'état des encaissements.",
        "Le super administrateur existe pour l'administration globale. Il n'est pas exposé comme option d'inscription dans l'interface utilisateur.",
        "Cette séparation des responsabilités permet de garder un modèle cohérent. Dans une résidence réelle, un copropriétaire ne peut pas déclarer seul qu'il possède un lot: cette information doit être validée par le syndic. L'application reproduit donc cette logique en donnant au syndic le contrôle de la création des comptes copropriétaires et des affectations de lots.",
    ]:
        story.append(p(text))
    story.append(bullet("Gestion des résidences avec informations de base: nom, quartier, adresse, ville."))
    story.append(bullet("Gestion des lots: numéro, surface, quote-part et propriétaire lié."))
    story.append(bullet("Gestion des copropriétaires: identité, email, téléphone, statut et résidence."))
    story.append(bullet("Appels de fonds avec montant, période, date limite et statut."))
    story.append(bullet("Paiements par virement, espèces ou carte selon les intégrations disponibles."))
    story.append(bullet("Génération de reçus et préparation de rapports PDF."))

    story.append(heading("3  Besoins non fonctionnels", 1))
    story.append(
        p(
            "Les besoins non fonctionnels ont un rôle central dans la crédibilité du projet. Une application de syndic manipule des données personnelles, des montants financiers et des documents justificatifs. Elle doit donc être fiable, compréhensible, sécurisée et prête à évoluer sans réécriture complète."
        )
    )
    data = [
        ["Exigence", "Description"],
        ["Sécurité", "Hash du mot de passe, JWT, OTP, rôles et contrôle d'accès côté API."],
        ["Simplicité", "UI directe, peu de concepts, formulaires courts et navigation lisible."],
        ["Fiabilité", "Transactions côté base pour appels de fonds et paiements."],
        ["Maintenabilité", "Architecture JEE structurée: Controller, Service, DAO/Repository, DTO."],
        ["Déploiement", "Configuration externalisée, PostgreSQL, SMTP et variables d'environnement."],
    ]
    story.append(table(data, [4 * cm, 10.8 * cm]))

    story.append(heading("4  Choix technologiques", 1))
    story.append(
        p(
            "La stack retenue a été choisie selon trois critères: adéquation avec les compétences de la filière, capacité à produire une application réellement exploitable et simplicité d'explication lors de la soutenance. Le backend n'utilise pas Spring Boot afin de respecter l'orientation JEE demandée. Les couches sont donc explicites: ressources REST, services, DAO/repositories et configuration."
        )
    )
    tech = [
        ["Couche", "Technologie", "Justification"],
        ["Frontend", "React + Vite", "Application rapide, composants réutilisables, expérience SPA."],
        ["Backend", "Java Enterprise Edition / Jakarta REST", "Architecture académique et entreprise, sans Spring Boot."],
        ["Base de données", "PostgreSQL", "SGBD robuste, relationnel, adapté aux contraintes métier."],
        ["Sécurité", "JWT + OTP SMTP", "Session stateless et validation de l'identité par email."],
        ["Style UI", "CSS modulaire + Lucide icons", "Interface professionnelle, sobre et maintenable."],
    ]
    story.append(table(tech, [3.4 * cm, 4.2 * cm, 7.2 * cm], 9.1))
    figure(story, "2.1", "Planche des technologies utilisées", "tech_logos", 15.2 * cm, 9.5 * cm)
    figure(story, "2.2", "Architecture technique cible", "arch", 15.2 * cm, 10 * cm)

    story.append(heading("5  Règles métier principales", 1))
    for text in [
        "Un lot appartient à une seule résidence, mais une résidence contient plusieurs lots.",
        "Un copropriétaire peut posséder plusieurs lots. Cette relation permet de gérer les propriétaires disposant de plusieurs appartements ou locaux.",
        "Un appel de fonds est créé par le syndic et se décline en détails par lot. Le statut de chaque détail évolue selon les paiements enregistrés.",
        "Lorsqu'un paiement est enregistré, le système met à jour le solde et l'état du détail d'appel concerné: en attente, partiel ou payé.",
        "Les règles métier doivent être appliquées côté backend, et non seulement dans l'interface. Cette décision évite qu'une modification du frontend ou un appel direct à l'API contourne les validations. Le service métier reste donc l'emplacement principal des contrôles.",
        "La logique de paiement est particulièrement importante. Un paiement ne représente pas uniquement une ligne d'historique; il influence le recouvrement, les reçus, les relances et la perception de transparence par le copropriétaire. Le modèle doit donc conserver le lien entre le paiement, l'appel concerné et l'utilisateur qui a réalisé ou reçu l'opération.",
    ]:
        story.append(p(text))

    story.append(heading("6  Contraintes de conception", 1))
    for text in [
        "La première contrainte est de limiter la complexité fonctionnelle. Le projet ne doit pas introduire trop de concepts au démarrage, car un MVP trop large devient difficile à tester et à expliquer. Les organisations complexes, les abonnements avancés et les intégrations de paiement externes peuvent être préparés comme perspectives, mais le noyau doit rester maîtrisé.",
        "La deuxième contrainte concerne la sécurité. L'application doit éviter les comptes anonymes, les inscriptions copropriétaires libres et les secrets codés directement dans les fichiers sources. Les accès doivent passer par une authentification vérifiable et un contrôle de rôle côté serveur.",
        "La troisième contrainte est la cohérence entre les diagrammes, le code et l'interface. Les diagrammes UML servent à guider la construction du système; ils ne doivent pas décrire une application différente de celle présentée dans les captures."
    ]:
        story.append(p(text))


def add_ch3(story):
    chapter(
        story,
        3,
        "Analyse et Conception",
        "Ce chapitre présente la modélisation UML du système. Les diagrammes ont été réorganisés dans un style académique: acteurs lisibles, relations simplifiées, classes espacées et stéréotypes utiles.",
    )
    story.append(heading("1  Diagramme de cas d'utilisation", 1))
    story.append(
        p(
            "Le diagramme de cas d'utilisation décrit les fonctionnalités accessibles aux acteurs principaux. Les actions sensibles incluent la connexion. Les moyens de paiement sont représentés comme extensions du paiement des charges."
        )
    )
    story.append(
        p(
            "Le système distingue clairement les responsabilités des trois profils. Le copropriétaire dispose d'un espace de consultation et de paiement, le syndic administre les résidences et les opérations financières, tandis que le gestionnaire intervient sur des tâches de suivi opérationnel. Cette séparation réduit les ambiguïtés de droits et permet de mettre en place un contrôle d'accès cohérent dans le backend JEE."
        )
    )
    figure(story, "3.1", "Diagramme de cas d'utilisation SyndicPro", "usecase", 15.4 * cm, 12.2 * cm)

    story.append(heading("2  Diagramme de classes", 1))
    story.append(
        p(
            "Le diagramme de classes reprend les entités essentielles: Utilisateur, Coproprietaire, SyndicAdmin, Gestionnaire, Organisation, Lot, AppelFonds, Paiement, Document et Notification. Les énumérations structurent les statuts et types de paiement."
        )
    )
    story.append(
        p(
            "La classe Utilisateur sert de base aux profils applicatifs. Les classes spécialisées ajoutent les opérations propres au métier. Les relations entre Organisation, Lot, AppelFonds et Paiement permettent de représenter la chaîne financière complète: une résidence possède des lots, chaque lot reçoit des appels de fonds, et les paiements soldent progressivement ces appels."
        )
    )
    story.append(
        p(
            "Les énumérations sont importantes car elles évitent l'utilisation de chaînes libres dans le code. Par exemple, le statut d'un paiement ne doit pas être écrit différemment selon les écrans. En regroupant les valeurs possibles dans des types contrôlés, le système devient plus fiable et plus facile à maintenir."
        )
    )
    figure(story, "3.2", "Diagramme de classes SyndicPro", "classes", 15.4 * cm, 13.2 * cm)

    story.append(heading("3  Diagramme de séquence Connexion", 1))
    story.append(
        p(
            "Le scénario de connexion illustre le passage entre l'interface React, l'API JEE, le service d'authentification et la base de données. En cas d'erreur, l'utilisateur reçoit un message. En cas de succès, un token JWT et les informations utilisateur sont retournés."
        )
    )
    story.append(
        p(
            "Ce diagramme montre aussi pourquoi l'authentification ne peut pas être traitée uniquement côté frontend. React collecte les informations et affiche les retours, mais la vérification réelle est effectuée par le backend. Le service d'authentification interroge PostgreSQL, applique les règles de sécurité et génère le token uniquement si les conditions sont validées."
        )
    )
    figure(story, "3.3", "Diagramme de séquence du cas Connexion", "sequence", 15.4 * cm, 10.5 * cm)

    story.append(heading("4  Architecture backend JEE", 1))
    story.append(
        p(
            "L'architecture backend suit une séparation claire des responsabilités. Le contrôleur REST reçoit les requêtes, le service applique la logique métier, le repository/DAO échange avec PostgreSQL, et les DTO isolent les objets exposés par l'API."
        )
    )
    story.append(
        p(
            "Ce découpage rend le code explicable. Un contrôleur ne doit pas contenir directement des requêtes SQL, car cela mélangerait la couche HTTP et la persistance. Un DAO ne doit pas décider des règles métier, car il est responsable de l'accès aux données. Le service devient donc le centre de la logique applicative."
        )
    )
    figure(story, "3.4", "Architecture backend JEE avec PostgreSQL", "jee_academic", 15.4 * cm, 10.5 * cm)

    story.append(heading("5  Modèle de données", 1))
    data = [
        ["Table", "Rôle"],
        ["utilisateur", "Comptes applicatifs: syndic, copropriétaire et super administrateur."],
        ["residence / syndicat", "Résidence ou copropriété administrée."],
        ["lot", "Appartement, local ou lot rattaché à une résidence."],
        ["appel_fonds", "Appel global créé par le syndic pour une période donnée."],
        ["appel_fonds_detail", "Ligne d'appel par lot avec montant et statut."],
        ["paiement", "Encaissement lié à un détail d'appel."],
        ["document", "Reçus, justificatifs et rapports."],
        ["notification", "Messages système et alertes utilisateur."],
    ]
    story.append(table(data, [4.1 * cm, 10.7 * cm]))
    story.append(
        p(
            "Le modèle de données reste volontairement centré sur les informations nécessaires au MVP. Les tables futures comme audit_log, abonnement ou invitation peuvent enrichir le produit, mais elles ne doivent pas rendre la première version difficile à comprendre. Cette approche progressive est importante dans un projet académique et dans un futur produit SaaS."
        )
    )


def add_ch4(story):
    chapter(
        story,
        4,
        "Développement",
        "Ce chapitre décrit la réalisation technique de l'application. Il présente le backend JEE, le frontend React, la sécurité, la base PostgreSQL et les écrans réalisés.",
    )
    story.append(heading("1  Organisation du backend JEE", 1))
    story.append(
        p(
            "Le backend est conçu pour rester lisible et explicable. Chaque ressource métier suit la même organisation: un contrôleur expose les routes REST, un service contient les règles métier et un DAO ou repository gère l'accès aux données."
        )
    )
    story.append(
        p(
            "Ce choix répond à l'objectif exprimé pour le projet: disposer d'un backend humainement compréhensible, sans génération artificielle complexe ni abstraction inutile. Les noms des classes, méthodes et packages doivent refléter directement le métier: AuthService, ResidenceService, CoproprietaireService, AppelFondsService ou PaiementService."
        )
    )
    data = [
        ["Package", "Responsabilité"],
        ["controller", "Endpoints REST, validation des entrées et réponses HTTP."],
        ["service", "Logique métier: authentification, appels de fonds, paiements, rapports."],
        ["repository / dao", "Requêtes SQL et mapping vers les objets métier."],
        ["dto", "Objets d'entrée et de sortie pour isoler l'API."],
        ["security", "JWT, filtres, rôles, hash mot de passe et OTP."],
        ["config", "CORS, base de données, SMTP et paramètres d'environnement."],
    ]
    story.append(table(data, [4.3 * cm, 10.5 * cm]))

    story.append(heading("2  Contrats API principaux", 1))
    api = [
        ["Méthode", "Endpoint", "Description"],
        ["POST", "/api/auth/login", "Connexion avec email et mot de passe."],
        ["POST", "/api/auth/verify-otp", "Validation du code OTP."],
        ["POST", "/api/syndics/register", "Création d'un compte syndic par le parcours autorisé."],
        ["GET", "/api/residences", "Liste des résidences du syndic connecté."],
        ["POST", "/api/residences", "Création d'une résidence."],
        ["POST", "/api/coproprietaires", "Création d'un copropriétaire par le syndic."],
        ["POST", "/api/appels", "Création d'un appel de fonds."],
        ["POST", "/api/paiements", "Enregistrement d'un paiement."],
    ]
    story.append(table(api, [2.2 * cm, 5.2 * cm, 7.4 * cm], 8.9))
    story.append(
        p(
            "Les contrats API constituent un accord entre le frontend et le backend. Le frontend React sait quelles routes appeler, quels champs envoyer et quelles réponses attendre. Le backend JEE reste libre d'organiser sa logique interne, mais il doit respecter ces contrats pour maintenir la stabilité de l'application."
        )
    )

    story.append(heading("3  Sécurité applicative", 1))
    story.append(
        p(
            "La sécurité repose sur quatre niveaux: authentification par email et mot de passe, validation OTP, émission d'un token JWT et contrôle des rôles côté backend. Le frontend ne décide pas seul des autorisations; l'API reste responsable du contrôle final."
        )
    )
    story.append(
        p(
            "Le parcours d'authentification a été pensé pour éviter les comptes non vérifiés. Après la saisie des identifiants, le backend peut envoyer un code OTP par email via SMTP. Une fois le code validé, le token JWT est retourné et utilisé comme preuve d'authentification dans les appels suivants. Cette logique est plus robuste qu'une simple session locale non vérifiée."
        )
    )
    story.append(bullet("Les mots de passe sont stockés sous forme hachée et jamais en clair."))
    story.append(bullet("Le token JWT est ajouté aux requêtes protégées et vérifié par le backend."))
    story.append(bullet("Les routes sensibles vérifient le rôle: super administrateur, syndic ou copropriétaire."))
    story.append(bullet("La configuration SMTP et les secrets restent dans les variables d'environnement."))
    figure(story, "4.1", "Chaîne de sécurité JWT et OTP", "security_flow", 15.4 * cm, 9.0 * cm)

    story.append(heading("4  Interface frontend React", 1))
    story.append(
        p(
            "L'interface a été simplifiée pour un usage professionnel. La navigation latérale regroupe les modules métier et les écrans privilégient les actions directes: ajouter une résidence, créer un lot, enregistrer un paiement ou suivre les indicateurs."
        )
    )
    story.append(
        p(
            "Un effort particulier a été fait sur l'expérience utilisateur. Une application de gestion ne doit pas ressembler à une page marketing: elle doit permettre de travailler vite, de trouver les données importantes et de comprendre les erreurs. Les cartes, tableaux et formulaires sont donc organisés pour servir le flux de travail du syndic."
        )
    )
    figure(story, "4.2", "Principes UI/UX appliqués à SyndicPro", "ux_board", 15.4 * cm, 9.0 * cm)
    figure(story, "4.3", "Ecran de connexion sécurisé", "login", 15.4 * cm, 9.3 * cm)
    figure(story, "4.4", "Tableau de bord syndic", "dashboard", 15.4 * cm, 9.3 * cm)
    figure(story, "4.5", "Gestion des résidences", "residences", 15.4 * cm, 9.3 * cm)
    figure(story, "4.6", "Création et suivi des appels de fonds", "appels", 15.4 * cm, 9.3 * cm)
    figure(story, "4.7", "Paiements et reçus", "paiements", 15.4 * cm, 9.3 * cm)

    story.append(heading("5  Base PostgreSQL", 1))
    story.append(
        p(
            "La base de données PostgreSQL conserve les données réelles de l'application. Elle permet de représenter les relations entre les résidences, les lots, les copropriétaires, les appels de fonds et les paiements avec des contraintes relationnelles."
        )
    )
    story.append(
        p(
            "PostgreSQL a été retenu parce qu'il correspond bien à la nature relationnelle du domaine. Les liens entre résidences, lots, utilisateurs et paiements peuvent être exprimés par des clés étrangères. Les contraintes permettent de réduire les incohérences, par exemple un paiement sans appel de fonds ou un lot sans résidence."
        )
    )
    story.append(
        p(
            "Les relations clés sont conservées par des clés étrangères: une résidence contient plusieurs lots, un copropriétaire peut être affecté à plusieurs lots, un appel de fonds possède plusieurs lignes de détail et un paiement met à jour le statut financier du détail concerné."
        )
    )
    story.append(heading("6  Intégration et configuration", 1))
    for text in [
        "La configuration de l'application repose sur des variables d'environnement. Cette approche évite d'exposer les informations sensibles dans le code source: mot de passe PostgreSQL, secret JWT, identifiants SMTP et URL du frontend.",
        "Le frontend communique avec le backend via HTTP/JSON. En développement, Vite facilite le travail local, tandis que le backend JEE expose les endpoints REST. En production, l'application devra être servie en HTTPS et connectée à une base PostgreSQL sécurisée.",
        "Cette séparation rend le projet plus facile à déployer: le frontend peut être hébergé comme application statique, le backend comme service Java, et PostgreSQL comme base managée ou instance dédiée."
    ]:
        story.append(p(text))


def add_ch5(story):
    chapter(
        story,
        5,
        "Tests, Validation et Qualité",
        "Ce dernier chapitre présente les tests réalisés et la démarche de validation. L'objectif est de vérifier que l'application fonctionne de manière cohérente, sécurisée et prête pour une démonstration professionnelle.",
    )
    story.append(heading("1  Stratégie de test", 1))
    story.append(
        p(
            "Les tests couvrent les parcours critiques: connexion, validation OTP, accès protégé, création de résidence, création de lot, création de copropriétaire, génération d'appel de fonds et enregistrement d'un paiement."
        )
    )
    story.append(
        p(
            "La stratégie de test est orientée scénario utilisateur. L'objectif n'est pas seulement de vérifier qu'une fonction retourne une valeur, mais de s'assurer qu'un syndic peut réellement effectuer une opération complète sans incohérence: créer une résidence, ajouter ses lots, créer les copropriétaires, générer les appels de fonds et suivre les paiements."
        )
    )
    tests = [
        ["Cas testé", "Résultat attendu"],
        ["Connexion avec identifiants valides", "Token JWT, utilisateur chargé et redirection vers le dashboard."],
        ["Connexion avec mot de passe incorrect", "Message d'erreur et aucune session créée."],
        ["Accès à une route protégée sans token", "Rejet de la requête par l'API."],
        ["Création copropriétaire depuis compte syndic", "Compte créé et rattaché au périmètre du syndic."],
        ["Création appel de fonds", "Lignes générées pour les lots concernés."],
        ["Enregistrement paiement", "Statut du détail d'appel mis à jour."],
    ]
    story.append(table(tests, [5.6 * cm, 9.2 * cm]))

    story.append(heading("2  Validation de l'expérience utilisateur", 1))
    for text in [
        "Les écrans ont été revus pour éviter la surcharge visuelle. L'utilisateur doit comprendre rapidement quoi faire: consulter le portefeuille, gérer les résidences, gérer les copropriétaires, créer les appels de fonds et enregistrer les paiements.",
        "Le parcours copropriétaire reste volontairement limité. Il ne crée pas son compte lui-même; il accède aux données qui le concernent après création ou invitation par le syndic.",
        "Les messages de statut API et les validations de formulaires permettent de réduire les erreurs de saisie.",
        "La validation de l'expérience utilisateur prend également en compte les états vides. Lorsqu'aucune résidence ou aucun paiement n'existe encore, l'application affiche une information claire au lieu de laisser un tableau vide incompréhensible. Cette pratique améliore la prise en main pendant les premières minutes d'utilisation.",
        "Les boutons d'action sont placés près des formulaires concernés. Les libellés évitent les expressions trop techniques pour que le syndic comprenne immédiatement l'action: ajouter résidence, enregistrer paiement, créer appel de fonds ou inviter copropriétaire.",
    ]:
        story.append(p(text))

    story.append(heading("3  Qualité de code", 1))
    story.append(
        p(
            "La qualité du code repose sur la lisibilité et la séparation des responsabilités. Un projet académique peut devenir difficile à maintenir si la logique métier est mélangée à l'interface, ou si les requêtes SQL sont dispersées dans plusieurs couches. L'architecture retenue cherche à éviter ces problèmes."
        )
    )
    story.append(bullet("Séparation claire entre frontend, backend, services et base de données."))
    story.append(bullet("Noms de classes et méthodes proches du métier pour garder un code humainement explicable."))
    story.append(bullet("Configuration centralisée pour éviter les secrets dans le code source."))
    story.append(bullet("Réutilisation de composants React pour garder une UI cohérente."))

    story.append(heading("4  Préparation au déploiement", 1))
    story.append(
        p(
            "Pour être prête au déploiement, l'application doit disposer d'un environnement propre: base PostgreSQL dédiée, secrets configurés hors du dépôt, SMTP fonctionnel, HTTPS activé et stratégie de sauvegarde. Ces éléments ne sont pas seulement techniques; ils conditionnent la confiance des utilisateurs dans l'application."
        )
    )
    deploy = [
        ["Elément", "Statut attendu avant production"],
        ["Variables d'environnement", "DB URL, JWT secret, SMTP host, SMTP user, SMTP password."],
        ["Base de données", "Instance PostgreSQL dédiée, sauvegardes et migrations versionnées."],
        ["HTTPS", "Obligatoire pour protéger les tokens et les formulaires."],
        ["SMTP", "Compte applicatif ou fournisseur email transactionnel."],
        ["Observabilité", "Logs backend, erreurs API et suivi des actions sensibles."],
    ]
    story.append(table(deploy, [5.2 * cm, 9.6 * cm]))
    story.append(heading("5  Limites et perspectives", 1))
    for text in [
        "La version actuelle couvre les besoins essentiels du MVP. Certaines fonctionnalités peuvent être améliorées dans une version suivante: invitations par lien sécurisé, audit log détaillé, export comptable avancé, intégration CMI Maroc, génération automatique de relances et espace mobile pour copropriétaires.",
        "Une perspective importante concerne l'automatisation documentaire. Les reçus, rapports mensuels, situations de trésorerie et états par copropriétaire peuvent être générés en PDF à partir des données stockées. Cette évolution renforcerait l'intérêt professionnel de l'application.",
        "Enfin, le projet peut évoluer vers une logique SaaS multi-tenant avec abonnements, gestion de cabinets, équipe de gestionnaires et supervision par super administrateur. Cette évolution devra toutefois rester progressive pour ne pas dégrader la simplicité du produit initial."
    ]:
        story.append(p(text))


def add_conclusion(story):
    story.append(PageBreak())
    story.append(Spacer(1, 60))
    story.append(heading("Conclusion Générale", 0))
    for text in [
        "Le projet SyndicPro a permis de concevoir et développer une application web de gestion de copropriété adaptée au contexte marocain et aux besoins d'un syndic professionnel. La solution couvre les modules essentiels: authentification, résidences, lots, copropriétaires, appels de fonds, paiements, reçus, notifications et tableau de bord.",
        "L'architecture retenue s'appuie sur un frontend React et un backend Java Enterprise Edition connecté à PostgreSQL. Cette organisation facilite la séparation des responsabilités, la sécurité et l'évolution future du système.",
        "Les perspectives d'évolution concernent l'intégration du paiement CMI, la génération avancée de rapports comptables, l'espace mobile copropriétaire, le module d'invitation par email, l'audit log et le déploiement cloud avec pipeline CI/CD.",
        "Sur le plan pédagogique, le projet a permis de mobiliser plusieurs compétences de la filière Développement Digital et Systèmes d'Information: analyse fonctionnelle, conception UML, développement frontend, développement backend, sécurité, base de données et préparation d'un rapport technique. La cohérence entre le code, les diagrammes et les captures constitue un point essentiel pour défendre le projet en soutenance.",
        "Sur le plan professionnel, SyndicPro répond à un besoin réel. Les syndics ont besoin d'outils simples pour suivre les copropriétés, améliorer la transparence et gagner du temps dans les opérations quotidiennes. Même si la version actuelle reste un MVP, elle pose une base solide pour construire un produit plus complet et déployable."
    ]:
        story.append(p(text))

    story.append(heading("Bibliographie", 0))
    bib = [
        "Secrétariat Général du Gouvernement du Maroc, Bulletin Officiel n° 7391, Décret n° 2.23.700 relatif aux règles comptables spécifiques aux syndicats des copropriétaires.",
        "Ministère de l'Economie et des Finances, Règles comptables spécifiques aux syndicats des copropriétaires.",
        "Documentation Jakarta EE: JAX-RS, Servlet, CDI et sécurité applicative.",
        "Documentation PostgreSQL: contraintes relationnelles, transactions et types de données.",
        "Documentation React et Vite: construction d'applications frontend modernes.",
    ]
    for item in bib:
        story.append(bullet(item))

    story.append(PageBreak())
    story.append(Spacer(1, 55))
    story.append(heading("Annexes", 0))
    story.append(heading("Annexe A - Variables d'environnement", 1))
    env = [
        ["Variable", "Usage"],
        ["DATABASE_URL", "Connexion PostgreSQL."],
        ["JWT_SECRET", "Signature des tokens JWT."],
        ["SMTP_HOST", "Serveur SMTP utilisé pour les OTP."],
        ["SMTP_USER", "Adresse email d'envoi."],
        ["SMTP_PASSWORD", "Mot de passe d'application ou secret SMTP."],
        ["FRONTEND_URL", "Origine autorisée pour CORS."],
    ]
    story.append(table(env, [5.2 * cm, 9.6 * cm]))
    story.append(heading("Annexe B - Principes de déploiement", 1))
    story.append(bullet("Construire le frontend React et servir les fichiers statiques via un serveur web ou une plateforme cloud."))
    story.append(bullet("Déployer le backend JEE dans un conteneur compatible Jakarta EE ou un runtime Java configuré pour l'API REST."))
    story.append(bullet("Utiliser une instance PostgreSQL externe avec sauvegardes automatiques."))
    story.append(bullet("Activer HTTPS, configurer CORS strictement et utiliser des secrets longs et non versionnés."))


def build_story(toc_entries=None, fig_entries=None):
    story = []
    story.append(Spacer(1, 1))
    story.append(PageBreak())
    add_resume(story)
    add_remerciements(story)
    toc_page(story, toc_entries or [])
    figures_page(story, fig_entries or [])
    add_intro(story)
    add_ch1(story)
    add_ch2(story)
    add_ch3(story)
    add_ch4(story)
    add_ch5(story)
    add_conclusion(story)
    return story


def build_once(path, toc_entries=None, fig_entries=None):
    doc = ReportDoc(str(path))
    doc.build(build_story(toc_entries, fig_entries))
    return doc.toc_entries, doc.fig_entries


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    generate_academic_architecture()
    generate_tech_logos_panel()
    generate_security_flow()
    generate_ux_board()
    toc, figs = [], []
    for _ in range(3):
        toc, figs = build_once(TMP, toc, figs)
    toc, figs = build_once(PDF, toc, figs)
    if TMP.exists():
        TMP.unlink()
    print(PDF)
    print(f"toc_entries={len(toc)} fig_entries={len(figs)}")


if __name__ == "__main__":
    main()
