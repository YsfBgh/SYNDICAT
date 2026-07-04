from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "outputs" / "rapport_final"
DIAGRAMS = ROOT / "outputs" / "uml_redesign"
SCREENS = OUT / "screens"
BRAND = OUT / "brand"
REPORT_DIAGRAMS = OUT / "diagrams"
FINAL_DOCX = OUT / "Rapport_SyndicPro_EMSI_Tanger_Deploiement.docx"


BLUE = RGBColor(31, 78, 121)
DARK = RGBColor(31, 42, 61)
MUTED = RGBColor(91, 106, 124)
TEAL = RGBColor(0, 104, 92)
LIGHT_BLUE = "EAF2F8"
LIGHT_GRAY = "F3F6FA"
LIGHT_TEAL = "EAF7F2"


def pick_font(size, bold=False):
    candidates = [
        Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"),
        Path("C:/Windows/Fonts/calibrib.ttf" if bold else "C:/Windows/Fonts/calibri.ttf"),
    ]
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def build_brand_assets():
    BRAND.mkdir(parents=True, exist_ok=True)
    REPORT_DIAGRAMS.mkdir(parents=True, exist_ok=True)
    logo_path = BRAND / "syndicpro_logo.png"
    tech_path = BRAND / "tech_stack.png"
    architecture_path = REPORT_DIAGRAMS / "architecture_jee_postgresql.png"

    logo = Image.new("RGB", (1100, 380), "#f4f7fb")
    d = ImageDraw.Draw(logo)
    d.rounded_rectangle((40, 45, 250, 255), radius=34, fill="#14213d")
    d.rounded_rectangle((72, 77, 218, 223), radius=24, fill="#ffffff")
    d.text((108, 123), "SP", font=pick_font(52, True), fill="#14213d")
    d.text((285, 76), "SyndicPro", font=pick_font(58, True), fill="#14213d")
    d.text((288, 146), "Gestion moderne de copropriete", font=pick_font(28), fill="#0f766e")
    d.text((288, 197), "React  |  Backend JEE  |  PostgreSQL  |  JWT/OTP", font=pick_font(26), fill="#5d6b7b")
    d.rounded_rectangle((288, 260, 870, 318), radius=16, fill="#eaf7f2", outline="#b8e6cb")
    d.text((315, 276), "MVP cible: syndics professionnels a Tanger", font=pick_font(23, True), fill="#0f766e")
    logo.save(logo_path)

    tech = Image.new("RGB", (1700, 620), "#ffffff")
    d = ImageDraw.Draw(tech)
    d.text((60, 42), "Stack technique SyndicPro", font=pick_font(44, True), fill="#14213d")
    d.text((62, 98), "Technologies retenues pour une application simple, securisee et deployable", font=pick_font(24), fill="#5d6b7b")
    cards = [
        ("React", "SPA frontend", "#dbeafe", "#2563eb"),
        ("Vite", "Build rapide", "#ede9fe", "#6d5bd0"),
        ("JEE", "JAX-RS / Services", "#eaf7f2", "#0f766e"),
        ("PostgreSQL", "Base relationnelle", "#e8eef5", "#1f4e79"),
        ("JWT", "Session securisee", "#fff2cf", "#b7791f"),
        ("SMTP OTP", "Verification email", "#fde2df", "#c2413d"),
    ]
    x, y = 60, 170
    for idx, (name, desc, fill, color) in enumerate(cards):
        cx = x + (idx % 3) * 520
        cy = y + (idx // 3) * 190
        d.rounded_rectangle((cx, cy, cx + 455, cy + 132), radius=22, fill=fill, outline="#d9e2ec", width=2)
        d.ellipse((cx + 24, cy + 30, cx + 94, cy + 100), fill="#ffffff", outline=color, width=3)
        short = "".join([part[0] for part in name.split()])[:3].upper()
        d.text((cx + 41, cy + 51), short, font=pick_font(20, True), fill=color)
        d.text((cx + 118, cy + 33), name, font=pick_font(30, True), fill="#14213d")
        d.text((cx + 120, cy + 75), desc, font=pick_font(22), fill="#5d6b7b")
    tech.save(tech_path)

    arch = Image.new("RGB", (1800, 900), "#f8fafc")
    d = ImageDraw.Draw(arch)
    d.text((70, 52), "Architecture Backend JEE - SyndicPro", font=pick_font(42, True), fill="#14213d")
    d.text((72, 104), "Flux React -> JAX-RS -> Service Layer -> DAO/Repository -> PostgreSQL", font=pick_font(22), fill="#5d6b7b")
    d.rounded_rectangle((70, 150, 1730, 785), radius=22, outline="#24364f", width=3, fill="#ffffff")
    boxes = [
        ("React Frontend", "Vite SPA\\nPages et formulaires", 150, 340, "#dbeafe", "#2563eb"),
        ("REST Resource", "JAX-RS / Servlet\\nDTO + HTTP JSON", 445, 340, "#eef2ff", "#6d5bd0"),
        ("Service Layer", "Regles metier\\nAuth, appels, paiements", 740, 340, "#eaf7f2", "#0f766e"),
        ("DAO / Repository", "JDBC\\nRequetes SQL", 1035, 340, "#fff2cf", "#b7791f"),
        ("PostgreSQL", "Tables metier\\nContraintes + index", 1330, 340, "#e8eef5", "#1f4e79"),
    ]
    centers = []
    for title, body, x, y, fill, color in boxes:
        d.rounded_rectangle((x, y, x + 230, y + 145), radius=18, fill=fill, outline=color, width=3)
        d.text((x + 24, y + 25), title, font=pick_font(25, True), fill="#14213d")
        for j, line in enumerate(body.split("\\n")):
            d.text((x + 24, y + 70 + j * 28), line, font=pick_font(20), fill="#5d6b7b")
        centers.append((x + 230, y + 72, x, y + 72))
    for i in range(len(boxes) - 1):
        x1, y1 = centers[i][0], centers[i][1]
        x2, y2 = centers[i + 1][2], centers[i + 1][3]
        d.line((x1, y1, x2, y2), fill="#24364f", width=4)
        d.polygon([(x2, y2), (x2 - 18, y2 - 9), (x2 - 18, y2 + 9)], fill="#24364f")
    d.rounded_rectangle((360, 610, 1440, 720), radius=18, fill="#eaf7f2", outline="#8fd3bd", width=2)
    d.text((390, 635), "Securite transversale", font=pick_font(24, True), fill="#0f766e")
    d.text((390, 672), "BCrypt pour les mots de passe | JWT Bearer | OTP email SMTP | CORS controle | Validation backend", font=pick_font(21), fill="#24364f")
    arch.save(architecture_path)

    return logo_path, tech_path, architecture_path


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=120, start=120, bottom=120, end=120):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for m, v in {"top": top, "start": start, "bottom": bottom, "end": end}.items():
        node = tc_mar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def set_table_width(table, widths_cm):
    table.autofit = False
    for row in table.rows:
        for idx, width in enumerate(widths_cm):
            row.cells[idx].width = Cm(width)
            set_cell_margins(row.cells[idx])
            row.cells[idx].vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def keep_with_next(paragraph):
    p_pr = paragraph._p.get_or_add_pPr()
    if p_pr.find(qn("w:keepNext")) is None:
        p_pr.append(OxmlElement("w:keepNext"))


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def add_run(paragraph, text, bold=False, italic=False, size=None, color=None):
    run = paragraph.add_run(text)
    run.bold = bold
    run.italic = italic
    if size:
        run.font.size = Pt(size)
    if color:
        run.font.color.rgb = color
    return run


def add_paragraph(doc, text="", style=None, bold_prefix=None):
    p = doc.add_paragraph(style=style)
    if bold_prefix and text.startswith(bold_prefix):
        add_run(p, bold_prefix, bold=True)
        add_run(p, text[len(bold_prefix):])
    else:
        p.add_run(text)
    return p


def add_bullet(doc, text, level=0):
    style = "List Bullet" if level == 0 else "List Bullet 2"
    return add_paragraph(doc, text, style=style)


def add_number(doc, text):
    return add_paragraph(doc, text, style="List Number")


def add_heading(doc, text, level=1):
    p = doc.add_heading(text, level=level)
    keep_with_next(p)
    return p


def add_caption(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(text)
    run.italic = True
    run.font.size = Pt(9)
    run.font.color.rgb = MUTED
    return p


def add_figure(doc, image_path, caption, width_cm=16.0):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run()
    run.add_picture(str(image_path), width=Cm(width_cm))
    add_caption(doc, caption)


def add_table(doc, headers, rows, widths_cm=None, header_fill=LIGHT_BLUE):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"
    hdr = table.rows[0]
    set_repeat_table_header(hdr)
    for i, h in enumerate(headers):
        cell = hdr.cells[i]
        set_cell_shading(cell, header_fill)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        add_run(p, h, bold=True, size=9, color=DARK)
    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row):
            p = cells[i].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            add_run(p, str(value), size=9)
    if widths_cm:
        set_table_width(table, widths_cm)
    return table


def add_callout(doc, title, body, fill=LIGHT_TEAL):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"
    cell = table.cell(0, 0)
    set_cell_shading(cell, fill)
    set_cell_margins(cell, top=160, start=180, bottom=160, end=180)
    p = cell.paragraphs[0]
    add_run(p, title + " : ", bold=True, color=TEAL)
    add_run(p, body)
    return table


def configure_document(doc):
    section = doc.sections[0]
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.0)
    section.bottom_margin = Cm(2.0)
    section.left_margin = Cm(2.0)
    section.right_margin = Cm(2.0)
    section.header_distance = Cm(1.2)
    section.footer_distance = Cm(1.2)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Calibri"
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")
    normal.font.size = Pt(11)
    normal.font.color.rgb = DARK
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.15

    for level, size in [(1, 16), (2, 13), (3, 12)]:
        style = styles[f"Heading {level}"]
        style.font.name = "Calibri"
        style._element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")
        style.font.bold = True
        style.font.size = Pt(size)
        style.font.color.rgb = BLUE if level < 3 else DARK
        style.paragraph_format.space_before = Pt(12 if level == 1 else 8)
        style.paragraph_format.space_after = Pt(6 if level == 1 else 4)

    for style_name in ["List Bullet", "List Bullet 2", "List Number"]:
        style = styles[style_name]
        style.font.name = "Calibri"
        style.font.size = Pt(10.5)
        style.paragraph_format.space_after = Pt(4)
        style.paragraph_format.line_spacing = 1.15

    header = section.header.paragraphs[0]
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = header.add_run("SyndicPro - Rapport de projet | EMSI Tanger")
    run.font.size = Pt(9)
    run.font.color.rgb = MUTED

    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer.add_run("Youssef Boughanem - Application de gestion de copropriete").font.size = Pt(9)


def cover(doc):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_run(p, "Ecole Marocaine des Sciences de l'Ingenieur\n", bold=True, size=18, color=BLUE)
    add_run(p, "EMSI Tanger", bold=True, size=16, color=DARK)

    doc.add_paragraph()
    logo = BRAND / "syndicpro_logo.png"
    if logo.exists():
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.add_run().add_picture(str(logo), width=Cm(13.5))

    for _ in range(2):
        doc.add_paragraph()

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_run(p, "Rapport de Projet", bold=True, size=24, color=BLUE)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_run(p, "SyndicPro", bold=True, size=28, color=DARK)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_run(
        p,
        "Application web de gestion de copropriete\nFrontend React et Backend JEE",
        size=15,
        color=MUTED,
    )

    for _ in range(3):
        doc.add_paragraph()

    meta = [
        ("Realise par", "Youssef Boughanem"),
        ("Etablissement", "EMSI Tanger"),
        ("Projet", "Conception et realisation d'une solution Syndic SaaS"),
        ("Marche cible", "Tanger, Maroc"),
        ("Annee universitaire", "2025-2026"),
    ]
    add_table(doc, ["Champ", "Information"], meta, [5.0, 11.0], LIGHT_GRAY)

    doc.add_page_break()


def abstract_and_thanks(doc):
    add_heading(doc, "Resume", 1)
    add_paragraph(
        doc,
        "Ce rapport presente la conception et la realisation de SyndicPro, une application web de gestion de copropriete "
        "destinee aux syndics professionnels marocains, avec un focus initial sur la ville de Tanger. La solution permet "
        "de centraliser la gestion des residences, lots, coproprietaires, appels de fonds, paiements, invitations, documents "
        "et notifications. Le projet s'appuie sur un frontend React/Vite, un backend JEE/Jakarta REST, une base PostgreSQL, "
        "une authentification JWT et une verification OTP par email."
    )
    add_paragraph(
        doc,
        "Le document detaille le contexte du projet, la problematique, les objectifs, l'etude de l'existant, les choix "
        "technologiques, l'architecture applicative, la conception UML, le modele de donnees, les interfaces utilisateur, "
        "les mesures de securite et les perspectives d'evolution. Des diagrammes et captures d'ecran actualises illustrent "
        "la solution et son niveau de maturite pour un deploiement progressif."
    )
    add_heading(doc, "Summary", 1)
    add_paragraph(
        doc,
        "This report describes the design and implementation of SyndicPro, a condominium management web application built "
        "for Moroccan property managers. The system combines a React frontend, a JEE/Jakarta REST backend, PostgreSQL, JWT "
        "authentication and email OTP verification. It covers residences, lots, owners, fund calls, payments, invitations, "
        "documents and notifications through a clear role-based user experience."
    )
    doc.add_page_break()

    add_heading(doc, "Remerciements", 1)
    add_paragraph(
        doc,
        "Je tiens a remercier l'Ecole Marocaine des Sciences de l'Ingenieur - EMSI Tanger - pour le cadre pedagogique, "
        "les ressources et l'accompagnement fournis durant la realisation de ce projet. Ce travail a permis de mettre en "
        "pratique des competences en analyse, conception UML, developpement frontend, architecture backend JEE, securite "
        "applicative et modelisation de base de donnees."
    )
    add_paragraph(
        doc,
        "Je remercie egalement les encadrants, les enseignants et les membres du jury pour leur disponibilite, leurs conseils "
        "et leurs remarques constructives. Leurs orientations ont contribue a ameliorer la rigueur technique, la lisibilite "
        "des diagrammes et la qualite de presentation du projet SyndicPro."
    )
    doc.add_page_break()


def toc(doc):
    add_heading(doc, "Sommaire", 1)
    items = [
        "1. Introduction generale",
        "2. Contexte et problematique",
        "3. Objectifs du projet",
        "4. Analyse de l'existant et besoins fonctionnels",
        "5. Choix technologiques",
        "6. Architecture generale de la solution",
        "7. Conception UML",
        "8. Modele de donnees et regles metier",
        "9. Interfaces utilisateur",
        "10. Securite, qualite et perspectives",
        "Conclusion",
        "Annexes",
    ]
    for item in items:
        add_paragraph(doc, item)
    doc.add_page_break()


def introduction(doc):
    add_heading(doc, "1. Introduction generale", 1)
    add_paragraph(
        doc,
        "Le projet SyndicPro consiste a concevoir une application web de gestion de copropriete adaptee aux besoins "
        "des syndics professionnels marocains. La solution vise a centraliser la gestion des residences, des lots, "
        "des coproprietaires, des appels de fonds, des paiements, des depenses et des documents administratifs."
    )
    add_paragraph(
        doc,
        "Le choix du sujet est lie a une realite frequente dans le marche marocain : beaucoup de syndics gerent encore "
        "les operations avec des fichiers Excel, des conversations WhatsApp, des documents papier et des suivis bancaires "
        "separes. Cette methode devient difficile lorsque le syndic gere plusieurs residences, plusieurs dizaines de lots "
        "et des obligations comptables plus strictes."
    )
    add_callout(
        doc,
        "Idee centrale",
        "SyndicPro transforme une gestion dispersee en un systeme web organise, traçable et accessible selon les roles.",
    )

    add_heading(doc, "2. Contexte et problematique", 1)
    add_paragraph(
        doc,
        "Au Maroc, la copropriete represente une part importante de l'habitat urbain, notamment dans les villes en croissance "
        "comme Tanger. Les residences modernes regroupent des appartements, parkings, commerces, espaces communs, ascenseurs, "
        "jardins et services de gardiennage. La gestion de ces elements exige une organisation rigoureuse."
    )
    add_paragraph(
        doc,
        "Les difficultes observees concernent surtout le recouvrement des charges, la repartition juste des montants, la "
        "communication avec les coproprietaires, la justification des paiements et la preparation des rapports comptables. "
        "Un syndic professionnel qui gere plusieurs residences doit pouvoir visualiser rapidement les impayes, generer des "
        "appels de fonds, suivre la tresorerie et produire des documents fiables."
    )
    add_callout(
        doc,
        "Contexte marocain",
        "Le decret n 2.23.700, publie au Bulletin Officiel n 7391 du 31 mars 2025, renforce le besoin de suivi comptable "
        "structure pour les syndicats de coproprietaires. SyndicPro s'inscrit dans cette logique de transparence et de "
        "professionnalisation.",
        LIGHT_BLUE,
    )
    add_heading(doc, "Problematique", 2)
    add_paragraph(
        doc,
        "Comment concevoir une application web simple, claire et evolutive permettant a un syndic professionnel marocain "
        "de gerer plusieurs coproprietes, de suivre les finances et de communiquer avec les coproprietaires tout en respectant "
        "une architecture technique propre basee sur React et JEE ?"
    )

    add_heading(doc, "3. Objectifs du projet", 1)
    add_heading(doc, "Objectif general", 2)
    add_paragraph(
        doc,
        "L'objectif general est de realiser une plateforme SaaS de gestion de copropriete permettant d'automatiser les "
        "processus principaux d'un syndic : residences, lots, coproprietaires, appels de fonds, paiements, depenses, "
        "documents, notifications et rapports."
    )
    add_heading(doc, "Objectifs specifiques", 2)
    bullets = [
        "Centraliser les donnees des residences et des coproprietaires.",
        "Gerer les lots avec leurs surfaces et quote-parts.",
        "Creer des appels de fonds avec repartition egalitaire ou par quote-part.",
        "Suivre les paiements et identifier les impayes.",
        "Preparer des rapports PDF pour le suivi comptable.",
        "Offrir une interface claire pour le syndic, le gestionnaire et le coproprietaire.",
        "Prevoir une architecture JEE modulaire, maintenable et compatible avec des API REST.",
    ]
    for b in bullets:
        add_bullet(doc, b)


def needs_and_scope(doc):
    add_heading(doc, "4. Analyse de l'existant et besoins fonctionnels", 1)
    add_heading(doc, "Analyse de l'existant", 2)
    add_paragraph(
        doc,
        "Les solutions traditionnelles de gestion de syndic reposent souvent sur des fichiers locaux et une communication "
        "manuelle. Cette organisation peut suffire pour une petite residence, mais elle devient fragile pour un syndic "
        "professionnel gerant plusieurs coproprietes. Les risques principaux sont la perte d'information, le retard de "
        "recouvrement, l'absence d'historique fiable et la difficulte de produire un rapport clair."
    )
    rows = [
        ("Fichiers Excel", "Simple au depart", "Risque d'erreurs, doublons, absence de controle d'acces"),
        ("Documents papier", "Facile a signer", "Archivage lourd, recherche lente, perte possible"),
        ("WhatsApp / Email", "Communication rapide", "Informations dispersees, faible tracabilite"),
        ("Application SyndicPro", "Centralisation et automatisation", "Necessite une bonne conception initiale"),
    ]
    add_table(doc, ["Methode", "Avantage", "Limite"], rows, [4.0, 5.2, 7.0])

    add_heading(doc, "Acteurs du systeme", 2)
    rows = [
        ("Coproprietaire", "Consulte ses charges, paie, telecharge les recus et lit les notifications."),
        ("Syndic/Admin", "Administre les residences, lots, coproprietaires, appels de fonds, paiements et rapports."),
        ("Gestionnaire", "Assiste le syndic dans la gestion operationnelle des lots, paiements et notifications."),
    ]
    add_table(doc, ["Acteur", "Responsabilites"], rows, [4.0, 12.2])

    add_heading(doc, "Besoins fonctionnels principaux", 2)
    for item in [
        "Authentification des utilisateurs et redirection selon le role.",
        "Gestion des coproprietaires avec affectation aux lots.",
        "Gestion multi-residences avec suivi des lots et quote-parts.",
        "Creation des appels de fonds et generation des lignes par lot.",
        "Paiement des charges par carte ou virement.",
        "Telechargement des recus apres paiement.",
        "Suivi des notifications, depenses, achats et documents.",
        "Generation d'un rapport PDF pour la comptabilite et le suivi du syndic.",
    ]:
        add_bullet(doc, item)

    add_heading(doc, "Besoins non fonctionnels", 2)
    for item in [
        "Lisibilite : interface claire pour des utilisateurs non techniques.",
        "Securite : protection des mots de passe et controle d'acces par role.",
        "Maintenabilite : separation frontend, controller, service, DAO et base de donnees.",
        "Evolutivite : possibilite d'ajouter des abonnements, invitations, audit logs et notifications avancees.",
        "Fiabilite : transactions pour les operations financieres sensibles.",
    ]:
        add_bullet(doc, item)


def technologies(doc):
    add_heading(doc, "5. Choix technologiques", 1)
    add_paragraph(
        doc,
        "La solution est orientee application web moderne : un frontend React pour l'experience utilisateur et un backend JEE "
        "pour exposer les API REST, appliquer les regles metier et acceder a la base de donnees."
    )
    rows = [
        ("Frontend", "React JS + Vite", "Interface rapide, composants reutilisables, experience SPA."),
        ("Communication", "HTTP / JSON", "Format standard entre React et les services REST."),
        ("Backend", "JEE / Jakarta REST", "Architecture academique robuste : Resource REST, Service, DAO/Repository."),
        ("API", "JAX-RS avec Jersey", "Expose les endpoints pour authentification, lots, appels, paiements et invitations."),
        ("Persistance", "JDBC + Repository", "Isole l'acces aux donnees et evite la logique SQL dans les controllers."),
        ("Base de donnees", "PostgreSQL", "Base relationnelle robuste pour les donnees financieres et les contraintes metier."),
        ("Securite", "BCrypt + JWT + OTP SMTP", "Mots de passe haches, session stateless, verification email et reset securise."),
    ]
    add_table(doc, ["Couche", "Technologie", "Justification"], rows, [3.2, 4.5, 8.5])
    tech = BRAND / "tech_stack.png"
    if tech.exists():
        add_figure(doc, tech, "Figure 1 : Logos et briques techniques du projet SyndicPro", 16.2)

    add_heading(doc, "Pourquoi JEE et non Spring Boot ?", 2)
    add_paragraph(
        doc,
        "Le projet est presente dans un cadre academique ou l'objectif est de montrer clairement les couches d'une application "
        "Java Enterprise : presentation REST, service metier, DAO/Repository et base de donnees. JEE permet de rendre cette "
        "separation visible et conforme aux notions vues en cours. Spring Boot pourrait accelerer le developpement, mais il "
        "masque parfois certains mecanismes que le projet veut demontrer, notamment les Servlets/JAX-RS, l'injection, les DAO "
        "et la gestion explicite des transactions."
    )

    add_heading(doc, "Pourquoi ce projet est pertinent au Maroc ?", 2)
    for item in [
        "Le marche immobilier urbain marocain augmente le nombre de residences en copropriete.",
        "Les syndics professionnels doivent gerer plusieurs residences avec des exigences de transparence.",
        "Les coproprietaires demandent plus de visibilite sur les charges et les paiements.",
        "La digitalisation permet de reduire les retards, les erreurs de calcul et les conflits de communication.",
        "Tanger est une ville cible pertinente grace a son developpement immobilier et a la presence de nombreuses residences.",
    ]:
        add_bullet(doc, item)


def architecture(doc):
    add_heading(doc, "6. Architecture generale de la solution", 1)
    add_paragraph(
        doc,
        "L'architecture retenue separe clairement l'interface utilisateur, l'API backend, la logique metier et l'acces aux "
        "donnees. Cette separation facilite la maintenance et permet au frontend React de consommer des endpoints JEE sans "
        "dependre directement de la structure de la base de donnees."
    )
    add_figure(
        doc,
        REPORT_DIAGRAMS / "architecture_jee_postgresql.png",
        "Figure 2 : Architecture Backend JEE de SyndicPro",
        16.5,
    )
    add_heading(doc, "Description des couches", 2)
    rows = [
        ("React Frontend", "Affiche les pages, formulaires, tableaux de bord et consomme les API REST."),
        ("REST Controller / Servlet", "Recoit les requetes HTTP, valide les DTO et retourne les reponses JSON."),
        ("Service Layer", "Contient les regles metier : creation d'appel, paiement, generation de rapport."),
        ("DAO / Repository", "Execute les operations de persistance et isole les requetes SQL/JPA."),
        ("Database PostgreSQL", "Stocke les utilisateurs, lots, appels de fonds, paiements, documents et notifications."),
    ]
    add_table(doc, ["Couche", "Role"], rows, [4.2, 12.0])


def uml(doc):
    add_heading(doc, "7. Conception UML", 1)
    add_paragraph(
        doc,
        "La conception UML a ete reorganisee pour produire des diagrammes lisibles, espaces et proches d'un rendu academique. "
        "Le contenu fonctionnel reste volontairement proche du besoin initial : les changements portent surtout sur le placement, "
        "la lisibilite et la presentation des relations."
    )

    add_heading(doc, "7.1 Diagramme de cas d'utilisation", 2)
    add_paragraph(
        doc,
        "Le diagramme de cas d'utilisation identifie les interactions principales entre les acteurs et le systeme SyndicPro. "
        "Les fonctionnalites sensibles incluent l'authentification. Le paiement des charges peut etre specialise par carte "
        "ou par virement, tandis que le telechargement du recu depend du paiement."
    )
    add_figure(
        doc,
        DIAGRAMS / "01_use_case_syndicpro.png",
        "Figure 3 : Diagramme de cas d'utilisation SyndicPro",
        16.5,
    )

    add_heading(doc, "7.2 Diagramme de classes", 2)
    add_paragraph(
        doc,
        "Le diagramme de classes represente les principales entites du domaine : Utilisateur et ses specialisations, "
        "Organisation, Lot, AppelFonds, Paiement, Document et Notification. Les enumerations structurent les valeurs "
        "autorisees pour les roles, statuts et types de paiement."
    )
    add_figure(
        doc,
        DIAGRAMS / "02_classes_syndicpro.png",
        "Figure 4 : Diagramme de classes SyndicPro",
        16.5,
    )

    add_heading(doc, "7.3 Diagramme de sequence : Connexion", 2)
    add_paragraph(
        doc,
        "Le diagramme de sequence Connexion decrit le scenario d'authentification. Le coproprietaire saisit ses identifiants, "
        "le frontend envoie une requete POST /login, l'API JEE delegue au service d'authentification, puis le systeme retourne "
        "soit une erreur 401, soit un token JWT avec les informations utilisateur."
    )
    add_figure(
        doc,
        DIAGRAMS / "03_sequence_connexion.png",
        "Figure 5 : Diagramme de sequence du cas Connexion",
        16.5,
    )


def database_and_rules(doc):
    add_heading(doc, "8. Modele de donnees et regles metier", 1)
    add_paragraph(
        doc,
        "Le modele de donnees de SyndicPro repose sur les concepts metier d'une copropriete : residence, lot, coproprietaire, "
        "cotisation, appel de fonds, detail par lot, paiement, tresorerie, depense et document. Les documents du projet "
        "definissent un schema relationnel complet permettant de couvrir le MVP."
    )
    rows = [
        ("role", "Definit les droits d'acces : SUPER_ADMIN, SYNDIC et COPROPRIETAIRE."),
        ("utilisateur", "Stocke les comptes, emails, mots de passe haches, roles et rattachements."),
        ("syndicat / organisation", "Regroupe les residences ou coproprietes gerees par le syndic."),
        ("lot", "Represente appartement, parking, commerce ou villa avec surface et quote-part."),
        ("appel_fonds", "Representente une charge globale a repartir sur les lots."),
        ("appel_fonds_detail", "Ligne individuelle due par lot apres calcul de repartition."),
        ("paiement", "Trace les encaissements et leur statut."),
        ("mouvement_financier", "Journalise les entrees et sorties de banque ou caisse."),
        ("document / notification", "Supporte les recus, rapports, messages et alertes utilisateur."),
    ]
    add_table(doc, ["Table / Entite", "Role"], rows, [4.2, 12.0])

    add_heading(doc, "Regles metier importantes", 2)
    for item in [
        "Un utilisateur possede un role permettant de limiter son acces aux fonctionnalites.",
        "Une organisation contient plusieurs lots.",
        "Un coproprietaire peut posseder plusieurs lots.",
        "Un appel de fonds genere des lignes par lot selon une repartition egalitaire ou par quote-part.",
        "Un paiement met a jour le statut du detail d'appel de fonds associe.",
        "Un mouvement financier doit etre lie soit a la banque soit a la caisse, jamais aux deux en meme temps.",
        "Les operations financieres sensibles doivent etre executees dans une transaction.",
    ]:
        add_bullet(doc, item)


def ui(doc):
    add_heading(doc, "9. Interfaces utilisateur", 1)
    add_paragraph(
        doc,
        "Le frontend React propose une interface orientee metier avec navigation laterale, indicateurs financiers, tableaux, "
        "formulaires et vues specialisees. L'objectif est de permettre au syndic de piloter rapidement ses residences et "
        "au coproprietaire de consulter les informations qui le concernent."
    )

    figures = [
        ("login.png", "Figure 6 : Ecran de connexion securise"),
        ("dashboard.png", "Figure 7 : Tableau de bord multi-residences"),
        ("residences.png", "Figure 8 : Gestion simplifiee des residences et lots"),
        ("appels.png", "Figure 9 : Creation et suivi des appels de fonds"),
        ("paiements.png", "Figure 10 : Paiements manuels, CMI et recus"),
    ]
    for filename, caption in figures:
        add_figure(doc, SCREENS / filename, caption, 16.5)

    add_heading(doc, "Principes ergonomiques", 2)
    for item in [
        "Navigation laterale stable pour faciliter l'acces aux modules.",
        "Header global compact : les textes marketing ont ete retires pour donner plus d'espace aux operations.",
        "Indicateurs principaux visibles des l'arrivee sur le dashboard.",
        "Tableaux clairs pour les donnees de gestion : lots, appels, paiements et mouvements.",
        "Formulaires courts et separes pour reduire les erreurs de saisie.",
        "Vocabulaire adapte au domaine de la copropriete marocaine.",
    ]:
        add_bullet(doc, item)

    add_heading(doc, "Animations et micro-interactions", 2)
    for item in [
        "Transition douce lors de l'affichage des pages pour eviter les changements brusques.",
        "Survol leger des cartes et lignes de tableau afin d'ameliorer la lecture.",
        "Focus visible sur les champs et boutons pour l'accessibilite clavier.",
        "Indicateur de synchronisation PostgreSQL/JEE avec feedback succes, chargement ou erreur.",
        "Boutons desactives clairement visibles lorsque les donnees obligatoires sont manquantes.",
    ]:
        add_bullet(doc, item)


def security_quality_perspectives(doc):
    add_heading(doc, "10. Securite, qualite et perspectives", 1)
    add_heading(doc, "Securite", 2)
    for item in [
        "Authentification par email et mot de passe.",
        "Hashage des mots de passe avant stockage.",
        "Generation d'un token JWT apres connexion reussie.",
        "Verification OTP par email pour l'inscription, la recuperation de mot de passe et certains flux sensibles.",
        "Controle d'acces par role : SUPER_ADMIN, SYNDIC et COPROPRIETAIRE.",
        "Validation backend obligatoire pour les montants, statuts et identifiants.",
    ]:
        add_bullet(doc, item)

    add_heading(doc, "Qualite logicielle", 2)
    for item in [
        "Separation stricte des couches : Controller, Service, DAO/Repository.",
        "DTO pour separer les objets API des entites persistantes.",
        "Transactions sur les operations financieres.",
        "Nommage coherent des classes et methodes.",
        "Diagrammes UML organises pour faciliter la comprehension du projet.",
    ]:
        add_bullet(doc, item)

    add_heading(doc, "Perspectives d'evolution", 2)
    rows = [
        ("Invitation coproprietaire", "Envoyer un lien securise pour activer un compte."),
        ("Paiement en ligne", "Integrer CMI Maroc ou un prestataire compatible."),
        ("Audit log", "Tracer chaque action sensible pour renforcer la transparence."),
        ("Notifications avancees", "Email, in-app et rappels automatiques des impayes."),
        ("Abonnements SaaS", "Plans Starter, Pro, Business selon nombre de residences."),
        ("Export comptable", "Rapports PDF annuels par residence et exercice."),
    ]
    add_table(doc, ["Evolution", "Interet"], rows, [5.0, 11.2])


def conclusion(doc):
    add_heading(doc, "Conclusion", 1)
    add_paragraph(
        doc,
        "SyndicPro repond a un besoin concret du marche marocain : digitaliser la gestion des coproprietes et fournir aux "
        "syndics professionnels un outil centralise, lisible et evolutif. Le projet combine une interface React moderne "
        "avec une architecture backend JEE academique, organisee autour des couches REST Controller/Servlet, Service, "
        "DAO/Repository et base de donnees PostgreSQL."
    )
    add_paragraph(
        doc,
        "La conception UML permet de clarifier les acteurs, les cas d'utilisation, les classes principales et le flux de "
        "connexion. Les captures d'ecran montrent une interface orientee usage reel : dashboard, residences, appels de fonds "
        "et comptabilite. Le projet constitue ainsi une base solide pour une implementation complete des API JEE et pour "
        "une evolution vers une solution SaaS exploitable a Tanger puis au niveau national."
    )

    add_heading(doc, "Annexes", 1)
    add_paragraph(doc, "Annexe A : Fichiers produits")
    rows = [
        ("Diagrammes UML PNG", "outputs/uml_redesign/"),
        ("PDF des diagrammes", "outputs/uml_redesign/Diagrammes_UML_SyndicPro_Clean.pdf"),
        ("Captures UI", "outputs/rapport_final/screens/"),
        ("Rapport final", "outputs/rapport_final/Rapport_SyndicPro_EMSI_Tanger_Deploiement.docx"),
    ]
    add_table(doc, ["Element", "Chemin"], rows, [5.0, 11.2])
    add_paragraph(doc, "Annexe B : Sources consultees")
    rows = [
        (
            "Decret n 2.23.700",
            "Publication au Bulletin Officiel n 7391 du 31 mars 2025 concernant les regles comptables specifiques aux syndicats des coproprietaires.",
        ),
        (
            "Projet de regles comptables",
            "Document du Ministere de l'Economie et des Finances sur les regles comptables specifiques aux syndicats des coproprietaires.",
        ),
        (
            "Documents internes SyndicPro",
            "AGENTS.md, README.md, DATABASE_DOCUMENTATION.md, backend-jee/README.md, scripts UML et captures d'ecran du projet.",
        ),
    ]
    add_table(doc, ["Source", "Utilisation"], rows, [4.8, 11.4])


def audit_required_files():
    required = [
        DIAGRAMS / "01_use_case_syndicpro.png",
        DIAGRAMS / "02_classes_syndicpro.png",
        DIAGRAMS / "03_sequence_connexion.png",
        REPORT_DIAGRAMS / "architecture_jee_postgresql.png",
        SCREENS / "dashboard.png",
        SCREENS / "residences.png",
        SCREENS / "appels.png",
        SCREENS / "paiements.png",
        SCREENS / "login.png",
    ]
    missing = [str(p) for p in required if not p.exists()]
    if missing:
        raise FileNotFoundError("Fichiers manquants:\n" + "\n".join(missing))


def main():
    build_brand_assets()
    audit_required_files()
    OUT.mkdir(parents=True, exist_ok=True)
    doc = Document()
    configure_document(doc)

    cover(doc)
    abstract_and_thanks(doc)
    toc(doc)
    introduction(doc)
    needs_and_scope(doc)
    technologies(doc)
    architecture(doc)
    uml(doc)
    database_and_rules(doc)
    ui(doc)
    security_quality_perspectives(doc)
    conclusion(doc)

    doc.core_properties.title = "Rapport SyndicPro EMSI Tanger"
    doc.core_properties.author = "Youssef Boughanem"
    doc.core_properties.subject = "Application web de gestion de copropriete - React et JEE"
    doc.core_properties.keywords = "SyndicPro, copropriete, JEE, React, UML, EMSI Tanger"
    doc.save(FINAL_DOCX)
    print(FINAL_DOCX)


if __name__ == "__main__":
    main()
