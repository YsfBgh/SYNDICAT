from pathlib import Path
import math
import textwrap

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.units import cm
from reportlab.pdfgen import canvas


OUT = Path(__file__).resolve().parent


def font(size, bold=False):
    candidates = [
        Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"),
        Path("C:/Windows/Fonts/calibrib.ttf" if bold else "C:/Windows/Fonts/calibri.ttf"),
    ]
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


F = {
    "title": font(36, True),
    "subtitle": font(18),
    "h": font(22, True),
    "class": font(19, True),
    "body": font(16),
    "small": font(14),
    "tiny": font(12),
}

INK = "#1d2a3d"
LINE = "#2f3742"
BLUE = "#1f6bff"
FILL = "#dcebef"
SOFT = "#f7fafc"
NOTE = "#eef8f3"


def grid(draw, w, h, step=20):
    for x in range(0, w + 1, step):
        draw.line((x, 0, x, h), fill="#dce2ea", width=1)
    for y in range(0, h + 1, step):
        draw.line((0, y, w, y), fill="#dce2ea", width=1)


def text_center(draw, box, text, fnt, fill=INK):
    x1, y1, x2, y2 = box
    lines = text.splitlines()
    total = len(lines) * (fnt.size + 2)
    y = y1 + (y2 - y1 - total) / 2
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=fnt)
        draw.text((x1 + (x2 - x1 - (bbox[2] - bbox[0])) / 2, y), line, font=fnt, fill=fill)
        y += fnt.size + 2


def title(draw, text, subtitle=None):
    draw.text((70, 38), text, font=F["title"], fill=INK)
    if subtitle:
        draw.text((72, 82), subtitle, font=F["subtitle"], fill="#5d6b7b")


def actor(draw, x, y, label):
    draw.ellipse((x - 16, y, x + 16, y + 32), outline=INK, width=3)
    draw.line((x, y + 32, x, y + 98), fill=INK, width=3)
    draw.line((x - 40, y + 55, x + 40, y + 55), fill=INK, width=3)
    draw.line((x, y + 98, x - 36, y + 145), fill=INK, width=3)
    draw.line((x, y + 98, x + 36, y + 145), fill=INK, width=3)
    bbox = draw.textbbox((0, 0), label, font=F["body"])
    draw.text((x - (bbox[2] - bbox[0]) / 2, y + 156), label, font=F["body"], fill=INK)


def use_case(draw, x, y, w, h, text, fill="#ffffff"):
    draw.ellipse((x, y, x + w, y + h), fill=fill, outline=BLUE, width=3)
    lines = textwrap.wrap(text, 24)
    total = len(lines) * 18
    cy = y + (h - total) / 2
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=F["small"])
        draw.text((x + (w - (bbox[2] - bbox[0])) / 2, cy), line, font=F["small"], fill=INK)
        cy += 19
    return (x, y, x + w, y + h)


def arrow_head(draw, end, angle, color=LINE):
    x, y = end
    size = 13
    p1 = (x - size * math.cos(angle - math.pi / 6), y - size * math.sin(angle - math.pi / 6))
    p2 = (x - size * math.cos(angle + math.pi / 6), y - size * math.sin(angle + math.pi / 6))
    draw.polygon([end, p1, p2], fill=color)


def draw_line(draw, start, end, label=None, dashed=False, color=LINE, width=2):
    x1, y1 = start
    x2, y2 = end
    if dashed:
        length = max(1, int(math.hypot(x2 - x1, y2 - y1)))
        steps = max(1, length // 18)
        for i in range(steps):
            if i % 2 == 0:
                sx = x1 + (x2 - x1) * i / steps
                sy = y1 + (y2 - y1) * i / steps
                ex = x1 + (x2 - x1) * (i + 1) / steps
                ey = y1 + (y2 - y1) * (i + 1) / steps
                draw.line((sx, sy, ex, ey), fill=color, width=width)
    else:
        draw.line((x1, y1, x2, y2), fill=color, width=width)
    angle = math.atan2(y2 - y1, x2 - x1)
    arrow_head(draw, end, angle, color)
    if label:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        bbox = draw.textbbox((0, 0), label, font=F["tiny"])
        pad = 8
        draw.rectangle((mx - (bbox[2] - bbox[0]) / 2 - pad, my - 14, mx + (bbox[2] - bbox[0]) / 2 + pad, my + 10), fill="#ffffff", outline="#cfd8e3")
        draw.text((mx - (bbox[2] - bbox[0]) / 2, my - 10), label, font=F["tiny"], fill=INK)


def polyline(draw, points, label=None, dashed=False, color=LINE, width=2, arrow=True):
    for i in range(len(points) - 1):
        a, b = points[i], points[i + 1]
        is_last = i == len(points) - 2
        if dashed:
            x1, y1 = a
            x2, y2 = b
            length = max(1, int(math.hypot(x2 - x1, y2 - y1)))
            steps = max(1, length // 18)
            for j in range(steps):
                if j % 2 == 0:
                    sx = x1 + (x2 - x1) * j / steps
                    sy = y1 + (y2 - y1) * j / steps
                    ex = x1 + (x2 - x1) * (j + 1) / steps
                    ey = y1 + (y2 - y1) * (j + 1) / steps
                    draw.line((sx, sy, ex, ey), fill=color, width=width)
        else:
            draw.line((a[0], a[1], b[0], b[1]), fill=color, width=width)
        if is_last and arrow:
            angle = math.atan2(b[1] - a[1], b[0] - a[0])
            arrow_head(draw, b, angle, color)
    if label:
        # Place label on the longest segment.
        longest = max(zip(points, points[1:]), key=lambda seg: math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]))
        a, b = longest
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        bbox = draw.textbbox((0, 0), label, font=F["tiny"])
        pad = 8
        draw.rectangle((mx - (bbox[2] - bbox[0]) / 2 - pad, my - 14, mx + (bbox[2] - bbox[0]) / 2 + pad, my + 10), fill="#ffffff", outline="#cfd8e3")
        draw.text((mx - (bbox[2] - bbox[0]) / 2, my - 10), label, font=F["tiny"], fill=INK)


def center_left(box): return (box[0], (box[1] + box[3]) / 2)
def center_right(box): return (box[2], (box[1] + box[3]) / 2)
def top_center(box): return ((box[0] + box[2]) / 2, box[1])
def bottom_center(box): return ((box[0] + box[2]) / 2, box[3])


def system_boundary(draw, label, x1, y1, x2, y2):
    draw.rectangle((x1, y1, x2, y2), outline=LINE, width=3)
    draw.rectangle((x1 + 15, y1 - 28, x1 + 270, y1 + 10), fill="#ffffff", outline=LINE, width=2)
    draw.text((x1 + 28, y1 - 20), label, font=F["h"], fill=INK)


def build_use_case():
    w, h = 2200, 1320
    img = Image.new("RGB", (w, h), "#ffffff")
    d = ImageDraw.Draw(img)
    grid(d, w, h)
    title(d, "Diagramme de cas d'utilisation - SyndicPro", "Acteurs, fonctionnalites principales et relations include/extend")
    system_boundary(d, "SyndicPro SaaS", 285, 150, 2020, 1185)

    actor(d, 120, 245, "Coproprietaire")
    actor(d, 120, 620, "Syndic/Admin")
    actor(d, 2090, 585, "Gestionnaire")

    login = use_case(d, 970, 215, 270, 82, "Se connecter")

    # Grouped use cases, one clean actor bus per group.
    d.rectangle((405, 375, 850, 835), outline="#cfd8e3", width=2)
    d.text((430, 390), "Espace coproprietaire", font=F["h"], fill=INK)
    consulter = use_case(d, 485, 450, 285, 82, "Consulter charges")
    payer = use_case(d, 485, 570, 285, 82, "Payer charges")
    recu = use_case(d, 485, 690, 285, 82, "Telecharger recu")
    notif_copro = use_case(d, 485, 810, 285, 82, "Consulter notifications")

    d.rectangle((930, 375, 1405, 835), outline="#cfd8e3", width=2)
    d.text((965, 390), "Espace Syndic/Admin", font=F["h"], fill=INK)
    gerer_copro = use_case(d, 1025, 450, 285, 82, "Gerer coproprietaires")
    gerer_lots = use_case(d, 1025, 570, 285, 82, "Gerer lots")
    creer_appel = use_case(d, 1025, 690, 285, 82, "Creer appel de fonds")
    suivre = use_case(d, 1025, 810, 285, 82, "Suivre paiements")
    rapport = use_case(d, 1025, 930, 285, 82, "Generer rapport PDF")

    d.rectangle((1510, 430, 1905, 790), outline="#cfd8e3", width=2)
    d.text((1545, 445), "Espace gestionnaire", font=F["h"], fill=INK)
    g_lots = use_case(d, 1570, 520, 275, 82, "Gerer lots")
    g_suivre = use_case(d, 1570, 640, 275, 82, "Suivre paiements")
    g_notif = use_case(d, 1570, 760, 275, 82, "Consulter notifications")

    paiement_carte = use_case(d, 405, 990, 285, 82, "Paiement par carte", "#fffaf0")
    paiement_virement = use_case(d, 720, 990, 310, 82, "Paiement par virement", "#fffaf0")

    # Actor associations routed to each functional area, without crossing use-case ovals.
    polyline(d, [(160, 320), (330, 320), (330, 610), (405, 610)], color="#4f5f70", arrow=False)
    polyline(d, [(160, 695), (315, 695), (315, 1065), (930, 1065), (930, 650)], color="#4f5f70", arrow=False)
    polyline(d, [(2050, 660), (1940, 660), (1905, 660)], color="#4f5f70", arrow=False)

    # Clean include notation: one dashed include per functional block.
    polyline(d, [(625, 375), (625, 305), center_left(login)], "<<include>>", dashed=True)
    polyline(d, [(1165, 375), (1165, 305), bottom_center(login)], "<<include>>", dashed=True)
    polyline(d, [(1705, 430), (1705, 255), center_right(login)], "<<include>>", dashed=True)

    # Payment extension and receipt include.
    polyline(d, [bottom_center(payer), (630, 950), top_center(paiement_carte)], "<<extend>>", dashed=True)
    polyline(d, [bottom_center(payer), (875, 950), top_center(paiement_virement)], "<<extend>>", dashed=True)
    polyline(d, [center_left(recu), (430, 730), (430, 610), center_left(payer)], "<<include>>", dashed=True)

    note = (1215, 1090, 1905, 1160)
    d.rectangle(note, fill=NOTE, outline="#8ac7b5", width=2)
    d.text((note[0] + 18, note[1] + 14), "Note UML", font=F["h"], fill=INK)
    d.text((note[0] + 135, note[1] + 18), "Les blocs fonctionnels sensibles incluent l'authentification via Se connecter.", font=F["small"], fill=INK)

    img.save(OUT / "01_use_case_syndicpro.png")


def class_box(draw, x, y, w, title, attrs, methods=None, stereotype=None):
    methods = methods or []
    row = 24
    h = 46 + max(1, len(attrs)) * row + 10 + max(1, len(methods)) * row + 12
    draw.rectangle((x, y, x + w, y + h), fill=FILL, outline=LINE, width=2)
    draw.rectangle((x, y, x + w, y + 46), fill="#f8fbfc", outline=LINE, width=2)
    if stereotype:
        text_center(draw, (x, y + 3, x + w, y + 20), stereotype, F["tiny"])
        text_center(draw, (x, y + 18, x + w, y + 44), title, F["class"])
    else:
        text_center(draw, (x, y, x + w, y + 46), title, F["class"])
    cy = y + 58
    for attr in attrs:
        draw.text((x + 14, cy), attr, font=F["small"], fill=INK)
        cy += row
    draw.line((x, cy + 4, x + w, cy + 4), fill=LINE, width=2)
    cy += 13
    for method in methods:
        draw.text((x + 14, cy), method, font=F["small"], fill=INK)
        cy += row
    return (x, y, x + w, y + h)


def inheritance(draw, child, parent):
    start = top_center(child)
    end = bottom_center(parent)
    draw.line((start[0], start[1], end[0], end[1] + 18), fill=LINE, width=2)
    x, y = end
    draw.polygon([(x, y), (x - 15, y + 24), (x + 15, y + 24)], fill="#ffffff", outline=LINE)


def association(draw, a, b, label=None):
    draw_line(draw, a, b, label=label, color=LINE, width=2)


def build_class_diagram():
    w, h = 2600, 1480
    img = Image.new("RGB", (w, h), "#ffffff")
    d = ImageDraw.Draw(img)
    grid(d, w, h)
    title(d, "Diagramme de classes - SyndicPro", "Classes principales, heritage, associations et enumerations")
    system_boundary(d, "Modele domaine SyndicPro", 70, 125, 2525, 1385)

    user = class_box(d, 830, 165, 520, "Utilisateur",
        ["+ id: Long", "+ nom: String", "+ email: String", "+ motDePasse: String", "+ role: RoleType"],
        ["+ login()", "+ changerMotDePasse()"])
    copro = class_box(d, 210, 440, 430, "Coproprietaire",
        ["+ telephone: String"],
        ["+ consulterCharges()", "+ payerCharge()", "+ telechargerRecu()"])
    syndic = class_box(d, 825, 440, 470, "SyndicAdmin",
        [],
        ["+ gererCoproprietaires()", "+ gererLots()", "+ creerAppelFonds()", "+ genererRapportPDF()"])
    gest = class_box(d, 1480, 440, 390, "Gestionnaire",
        [],
        ["+ suivrePaiements()", "+ gererDepenses()"])

    inheritance(d, copro, user)
    inheritance(d, syndic, user)
    inheritance(d, gest, user)

    org = class_box(d, 180, 805, 360, "Organisation",
        ["+ id: Long", "+ nom: String", "+ adresse: String"], [])
    lot = class_box(d, 650, 805, 360, "Lot",
        ["+ id: Long", "+ numero: String", "+ surface: Double", "+ quotePart: Double"], [])
    appel = class_box(d, 1120, 805, 420, "AppelFonds",
        ["+ id: Long", "+ montantTotal: BigDecimal", "+ dateLimite: Date", "+ statut: StatutAppel"], [])
    paiement = class_box(d, 1640, 805, 420, "Paiement",
        ["+ id: Long", "+ montant: BigDecimal", "+ datePaiement: Date", "+ typePaiement: TypePaiement", "+ statut: StatutPaiement"], [])

    doc = class_box(d, 300, 1135, 360, "Document",
        ["+ id: Long", "+ nom: String", "+ url: String"], [])
    notification = class_box(d, 815, 1135, 380, "Notification",
        ["+ id: Long", "+ message: String", "+ date: Date", "+ statut: String"], [])

    association(d, center_right(org), center_left(lot), "1      *")
    association(d, center_right(lot), center_left(appel), "1      *")
    association(d, center_right(appel), center_left(paiement), "1      *")
    polyline(d, [bottom_center(copro), (425, 720), (830, 720), top_center(lot)], "1      * possede")
    polyline(d, [(830, 250), (95, 250), (95, 1190), center_left(doc)], "1      * possede")
    polyline(d, [center_right(user), (1350, 140), (2510, 140), (2510, 1190), center_right(notification)], "1      * recoit")

    enum_x = 2180
    class_box(d, enum_x, 175, 300, "RoleType", ["ADMIN", "SYNDIC", "GESTIONNAIRE", "COPROPRIETAIRE"], [], "<<Enumeration>>")
    class_box(d, enum_x, 430, 300, "TypePaiement", ["CARTE", "VIREMENT"], [], "<<Enumeration>>")
    class_box(d, enum_x, 610, 300, "StatutAppel", ["BROUILLON", "PUBLIE", "CLOTURE"], [], "<<Enumeration>>")
    class_box(d, enum_x, 790, 300, "StatutPaiement", ["VALIDE", "PARTIEL", "ANNULE"], [], "<<Enumeration>>")

    img.save(OUT / "02_classes_syndicpro.png")


def frame(draw, x1, y1, x2, y2, label, fill=FILL):
    draw.rectangle((x1, y1, x2, y2), fill=fill, outline=LINE, width=2)
    draw.rectangle((x1, y1, x1 + 58, y1 + 26), fill="#ffffff", outline=LINE, width=1)
    draw.text((x1 + 10, y1 + 5), label, font=F["tiny"], fill=INK)


def lifeline(draw, x, y, label, bottom):
    draw.rectangle((x - 95, y, x + 95, y + 38), fill="#ffffff", outline=LINE, width=2)
    text_center(draw, (x - 95, y, x + 95, y + 38), label, F["small"])
    draw.line((x, y + 38, x, bottom), fill=LINE, width=2)


def msg(draw, xs, participants, src, dst, y, label, dashed=False):
    x1 = xs[participants.index(src)]
    x2 = xs[participants.index(dst)]
    draw_line(draw, (x1, y), (x2, y), label, dashed=dashed, color=LINE, width=2)


def build_sequence_login():
    w, h = 2100, 1200
    img = Image.new("RGB", (w, h), "#ffffff")
    d = ImageDraw.Draw(img)
    grid(d, w, h)
    title(d, "Diagramme de sequence - Connexion", "Authentification utilisateur et redirection vers dashboard")
    system_boundary(d, "Connexion", 180, 120, 1940, 1100)
    participants = ["Coproprietaire", "React Frontend", "API JEE", "AuthService", "Database"]
    xs = [330, 700, 1050, 1400, 1750]
    for x, p in zip(xs, participants):
        lifeline(d, x, 170, p, 1040)

    msg(d, xs, participants, "Coproprietaire", "React Frontend", 260, "saisit email + mot de passe")
    msg(d, xs, participants, "React Frontend", "API JEE", 340, "POST /login")
    msg(d, xs, participants, "API JEE", "AuthService", 420, "authentifier(email, mdp)")

    frame(d, 300, 485, 1850, 710, "Ref")
    msg(d, xs, participants, "AuthService", "Database", 560, "verifierIdentifiants()")
    msg(d, xs, participants, "Database", "AuthService", 640, "utilisateur ou introuvable", dashed=True)
    d.text((940, 595), "Verification des identifiants", font=F["h"], fill=INK)

    frame(d, 300, 755, 1850, 950, "Alt")
    msg(d, xs, participants, "AuthService", "API JEE", 810, "si incorrect: erreur 401", dashed=True)
    msg(d, xs, participants, "AuthService", "API JEE", 875, "si correct: token JWT + user", dashed=True)
    msg(d, xs, participants, "API JEE", "React Frontend", 1000, "retour token + user", dashed=True)
    msg(d, xs, participants, "React Frontend", "Coproprietaire", 1060, "redirection dashboard", dashed=True)

    img.save(OUT / "03_sequence_connexion.png")


def component(draw, x, y, w, h, title, stereotype=None):
    draw.rectangle((x, y, x + w, y + h), fill=FILL, outline=LINE, width=2)
    draw.rectangle((x + 12, y + 12, x + 42, y + 32), fill="#ffffff", outline=LINE, width=1)
    draw.rectangle((x + 12, y + 40, x + 42, y + 60), fill="#ffffff", outline=LINE, width=1)
    if stereotype:
        text_center(draw, (x, y + 18, x + w, y + 42), stereotype, F["tiny"])
        text_center(draw, (x, y + 45, x + w, y + h), title, F["h"])
    else:
        text_center(draw, (x, y, x + w, y + h), title, F["h"])
    return (x, y, x + w, y + h)


def build_architecture():
    w, h = 1900, 1050
    img = Image.new("RGB", (w, h), "#ffffff")
    d = ImageDraw.Draw(img)
    grid(d, w, h)
    title(d, "Architecture Backend JEE - SyndicPro", "Flux React -> REST Controller/Servlet -> Service Layer -> DAO/Repository -> MySQL")
    system_boundary(d, "Architecture applicative", 120, 150, 1780, 930)

    react = component(d, 210, 420, 270, 130, "React Frontend", "<<Client>>")
    rest = component(d, 620, 420, 300, 130, "REST Controller\n/ Servlet", "<<JAX-RS>>")
    service = component(d, 1040, 420, 270, 130, "Service Layer", "<<Service>>")
    dao = component(d, 1410, 420, 270, 130, "DAO / Repository", "<<DAO>>")
    db = component(d, 1410, 710, 270, 120, "Database MySQL", "<<Database>>")

    draw_line(d, center_right(react), center_left(rest), "HTTP / JSON")
    draw_line(d, center_right(rest), center_left(service), "DTO")
    draw_line(d, center_right(service), center_left(dao), "metier")
    draw_line(d, bottom_center(dao), top_center(db), "JDBC / JPA")

    note = (570, 720, 1260, 850)
    d.rectangle(note, fill=NOTE, outline="#8ac7b5", width=2)
    d.text((note[0] + 20, note[1] + 18), "Responsabilites", font=F["h"], fill=INK)
    d.text((note[0] + 25, note[1] + 55), "- Controller: reception HTTP et validation DTO\n- Service: logique metier et transactions\n- DAO: acces aux donnees\n- MySQL: stockage persistant", font=F["small"], fill=INK)

    img.save(OUT / "04_architecture_jee.png")


def build_pdf():
    pdf = OUT / "Diagrammes_UML_SyndicPro_Clean.pdf"
    c = canvas.Canvas(str(pdf), pagesize=landscape(A4))
    page_w, page_h = landscape(A4)
    images = [
        ("01_use_case_syndicpro.png", "Diagramme de cas d'utilisation"),
        ("02_classes_syndicpro.png", "Diagramme de classes"),
        ("03_sequence_connexion.png", "Diagramme de sequence - Connexion"),
        ("04_architecture_jee.png", "Architecture backend JEE"),
    ]
    for filename, caption in images:
        path = OUT / filename
        c.setFont("Helvetica-Bold", 14)
        c.drawString(1.2 * cm, page_h - 1.2 * cm, caption)
        with Image.open(path) as img:
            iw, ih = img.size
        max_w = page_w - 2.4 * cm
        max_h = page_h - 2.4 * cm
        scale = min(max_w / iw, max_h / ih)
        draw_w, draw_h = iw * scale, ih * scale
        c.drawImage(str(path), (page_w - draw_w) / 2, (page_h - draw_h) / 2 - 0.2 * cm, draw_w, draw_h)
        c.showPage()
    c.save()


def main():
    build_use_case()
    build_class_diagram()
    build_sequence_login()
    build_architecture()
    build_pdf()
    print(OUT)


if __name__ == "__main__":
    main()
