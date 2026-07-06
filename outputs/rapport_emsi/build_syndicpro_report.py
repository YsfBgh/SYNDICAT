from pathlib import Path
import math
import os
import textwrap
from PIL import Image, ImageDraw, ImageFont

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parent
DIAGRAM_DIR = ROOT / "diagrams"
SCREEN_DIR = ROOT / "screens"
OUT_DOCX = ROOT / "Rapport_SyndicPro_EMSI_Tanger_v2.docx"

DIAGRAM_DIR.mkdir(parents=True, exist_ok=True)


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
    "h": font(24, True),
    "smallh": font(19, True),
    "body": font(17),
    "small": font(14),
    "tiny": font(12),
    "mono": font(14),
}


def draw_wrapped(draw, xy, text, fnt, fill, width, line_gap=5):
    x, y = xy
    words = text.split()
    line = ""
    for word in words:
        candidate = f"{line} {word}".strip()
        if draw.textbbox((0, 0), candidate, font=fnt)[2] <= width:
            line = candidate
        else:
            draw.text((x, y), line, font=fnt, fill=fill)
            y += fnt.size + line_gap
            line = word
    if line:
        draw.text((x, y), line, font=fnt, fill=fill)
        y += fnt.size + line_gap
    return y


def draw_arrow(draw, start, end, fill="#24364f", width=3, text=None, text_offset=(0, 0)):
    x1, y1 = start
    x2, y2 = end
    draw.line((x1, y1, x2, y2), fill=fill, width=width)
    angle = math.atan2(y2 - y1, x2 - x1)
    head = 14
    left = (x2 - head * math.cos(angle - math.pi / 6), y2 - head * math.sin(angle - math.pi / 6))
    right = (x2 - head * math.cos(angle + math.pi / 6), y2 - head * math.sin(angle + math.pi / 6))
    draw.polygon([end, left, right], fill=fill)
    if text:
        mx = (x1 + x2) / 2 + text_offset[0]
        my = (y1 + y2) / 2 + text_offset[1]
        draw.rounded_rectangle((mx - 70, my - 13, mx + 70, my + 13), radius=6, fill="#ffffff", outline="#cbd5e1")
        tw = draw.textbbox((0, 0), text, font=F["tiny"])[2]
        draw.text((mx - tw / 2, my - 8), text, font=F["tiny"], fill="#24364f")


def draw_class_box(draw, x, y, w, title, attrs, methods, fill="#ffffff", stripe="#2563eb"):
    line_h = 18
    h = 54 + max(1, len(attrs)) * line_h + 16 + max(1, len(methods)) * line_h + 16
    draw.rounded_rectangle((x, y, x + w, y + h), radius=16, fill=fill, outline="#8aa0bd", width=2)
    draw.rounded_rectangle((x, y, x + w, y + 42), radius=16, fill=stripe, outline=stripe)
    draw.rectangle((x, y + 24, x + w, y + 42), fill=stripe)
    tw = draw.textbbox((0, 0), title, font=F["smallh"])[2]
    draw.text((x + (w - tw) / 2, y + 10), title, font=F["smallh"], fill="white")
    cy = y + 52
    for attr in attrs:
        draw.text((x + 14, cy), attr, font=F["small"], fill="#17202a")
        cy += line_h
    draw.line((x, cy + 5, x + w, cy + 5), fill="#d9e2ec", width=2)
    cy += 14
    for method in methods:
        draw.text((x + 14, cy), method, font=F["small"], fill="#0f766e")
        cy += line_h
    return (x, y, x + w, y + h)


def center_right(box): return (box[2], (box[1] + box[3]) / 2)
def center_left(box): return (box[0], (box[1] + box[3]) / 2)
def bottom_center(box): return ((box[0] + box[2]) / 2, box[3])
def top_center(box): return ((box[0] + box[2]) / 2, box[1])


def build_class_diagram():
    img = Image.new("RGB", (2600, 2100), "#f4f7fb")
    d = ImageDraw.Draw(img)
    d.text((80, 45), "Diagramme de classes - SyndicPro SaaS", font=F["title"], fill="#14213d")
    d.text((82, 92), "Classes, attributs, méthodes, énumérations et relations principales du domaine métier", font=F["body"], fill="#5d6b7b")

    domains = [
        (60, 150, 640, 600, "IDENTITÉ & SAAS"),
        (690, 150, 1240, 600, "RÉSIDENCES & LOTS"),
        (1290, 150, 2130, 600, "APPELS & PAIEMENTS"),
        (60, 670, 860, 1120, "FINANCE"),
        (910, 670, 1460, 1120, "DÉPENSES"),
        (1510, 670, 2130, 1120, "AUDIT & COMMUNICATION"),
    ]
    for x1, y1, x2, y2, label in domains:
        d.rounded_rectangle((x1, y1, x2, y2), radius=24, fill="#ffffff", outline="#d9e2ec", width=3)
        d.text((x1 + 20, y1 + 18), label, font=F["h"], fill="#0f766e")

    boxes = {}
    boxes["Organisation"] = draw_class_box(d, 95, 220, 250, "Organisation",
        ["- id: Long", "- nom: String", "- type: OrgType", "- plan: PlanType", "- statut: StatutOrg"],
        ["+ activer()", "+ suspendre()", "+ verifierQuota()"], "#ffffff", "#14213d")
    boxes["Utilisateur"] = draw_class_box(d, 365, 220, 250, "Utilisateur",
        ["- id: Long", "- nom: String", "- email: String", "- role: RoleType", "- statut: StatutCompte"],
        ["+ changerMotPasse()", "+ hasRole()", "+ estActif()"], "#ffffff", "#14213d")
    boxes["Abonnement"] = draw_class_box(d, 95, 430, 250, "Abonnement",
        ["- id: Long", "- plan: PlanType", "- prixMAD: BigDecimal", "- maxResidences: int"],
        ["+ calculerMRR()", "+ upgrader()", "+ resilier()"], "#ffffff", "#14213d")
    boxes["Invitation"] = draw_class_box(d, 365, 430, 250, "Invitation",
        ["- id: Long", "- token: UUID", "- email: String", "- expiryAt: DateTime", "- used: boolean"],
        ["+ estExpiree()", "+ consommer()", "+ genererLien()"], "#ffffff", "#14213d")

    boxes["Syndicat"] = draw_class_box(d, 725, 220, 245, "Syndicat",
        ["- id: Long", "- nom: String", "- adresse: String", "- ville: String"],
        ["+ ajouterLot()", "+ totalQuotePart()", "+ soldeGlobal()"], "#ffffff", "#2563eb")
    boxes["Lot"] = draw_class_box(d, 995, 220, 220, "Lot",
        ["- id: Long", "- numero: String", "- type: TypeLot", "- superficie: double", "- quotePart: BigDecimal"],
        ["+ affecterProprietaire()", "+ calculerPart()"], "#ffffff", "#2563eb")
    boxes["LotUtilisateur"] = draw_class_box(d, 850, 435, 250, "LotUtilisateur",
        ["- id: Long", "- dateAffectation: DateTime"],
        ["+ estProprietaire()", "+ cloreAffectation()"], "#ffffff", "#2563eb")

    boxes["Cotisation"] = draw_class_box(d, 1325, 220, 255, "Cotisation",
        ["- id: Long", "- type: String", "- montant: BigDecimal", "- mode: ModeRepartition"],
        ["+ validerMontant()", "+ modeRepartition()"], "#ffffff", "#6d5bd0")
    boxes["Exercice"] = draw_class_box(d, 1605, 220, 245, "ExerciceComptable",
        ["- id: Long", "- annee: int", "- dateDebut: Date", "- dateFin: Date"],
        ["+ estOuvert()", "+ cloturer()"], "#ffffff", "#6d5bd0")
    boxes["Appel"] = draw_class_box(d, 1325, 430, 255, "AppelFonds",
        ["- id: Long", "- montantTotal: BigDecimal", "- dateEmission: Date", "- dateLimite: Date"],
        ["+ genererDetails()", "+ notifier()", "+ calculerRecouvrement()"], "#ffffff", "#6d5bd0")
    boxes["Detail"] = draw_class_box(d, 1605, 430, 245, "AppelFondsDetail",
        ["- id: Long", "- montant: BigDecimal", "- statut: StatutDetail"],
        ["+ montantRestant()", "+ marquerPartiel()", "+ marquerPaye()"], "#ffffff", "#6d5bd0")

    boxes["Paiement"] = draw_class_box(d, 1870, 320, 230, "Paiement",
        ["- id: Long", "- mode: ModePaiement", "- montant: BigDecimal", "- statut: StatutPaiement"],
        ["+ valider()", "+ annuler()", "+ genererRecu()"], "#ffffff", "#6d5bd0")

    boxes["Banque"] = draw_class_box(d, 95, 780, 225, "Banque",
        ["- id: Long", "- nomBanque: String", "- rib: String", "- solde: BigDecimal"],
        ["+ crediter()", "+ debiter()"], "#ffffff", "#138a5b")
    boxes["Caisse"] = draw_class_box(d, 345, 780, 225, "Caisse",
        ["- id: Long", "- typeCaisse: String", "- solde: BigDecimal"],
        ["+ encaisser()", "+ decaisser()"], "#ffffff", "#138a5b")
    boxes["Mouvement"] = draw_class_box(d, 595, 780, 235, "MouvementFinancier",
        ["- id: Long", "- type: TypeMouvement", "- montant: BigDecimal", "- origine: String"],
        ["+ verifierXor()", "+ impacterSolde()", "+ journaliser()"], "#ffffff", "#138a5b")

    boxes["Fournisseur"] = draw_class_box(d, 945, 780, 225, "Fournisseur",
        ["- id: Long", "- nom: String", "- tel: String", "- email: String"],
        ["+ mettreAJourContact()", "+ soldeDu()"], "#ffffff", "#b7791f")
    boxes["Depense"] = draw_class_box(d, 1195, 780, 225, "Depense",
        ["- id: Long", "- categorie: String", "- montant: BigDecimal", "- date: Date"],
        ["+ valider()", "+ rattacherExercice()"], "#ffffff", "#b7791f")
    boxes["Achat"] = draw_class_box(d, 1068, 995, 225, "Achat",
        ["- id: Long", "- montant: BigDecimal", "- dateAchat: Date"],
        ["+ lierFournisseur()", "+ enregistrerSortie()"], "#ffffff", "#b7791f")

    boxes["Audit"] = draw_class_box(d, 1545, 780, 235, "AuditLog",
        ["- id: Long", "- action: String", "- entityType: String", "- payload: JSON"],
        ["+ tracer()", "+ rechercher()"], "#ffffff", "#0f766e")
    boxes["Notif"] = draw_class_box(d, 1805, 780, 235, "Notification",
        ["- id: Long", "- canal: CanalNotif", "- message: String", "- statut: StatutNotif"],
        ["+ envoyer()", "+ marquerLue()"], "#ffffff", "#0f766e")

    # Minimal visual relationship hints inside each aggregate to avoid unreadable crossings.
    hint_lines = [
        (center_right(boxes["Organisation"]), center_left(boxes["Utilisateur"]), "1..*"),
        (bottom_center(boxes["Organisation"]), top_center(boxes["Abonnement"]), "1"),
        (center_right(boxes["Syndicat"]), center_left(boxes["Lot"]), "1..*"),
        (bottom_center(boxes["Lot"]), top_center(boxes["LotUtilisateur"]), "1..*"),
        (center_right(boxes["Cotisation"]), center_left(boxes["Exercice"]), "exercice"),
        (bottom_center(boxes["Cotisation"]), top_center(boxes["Appel"]), "1..*"),
        (center_right(boxes["Appel"]), center_left(boxes["Detail"]), "1..*"),
        (center_right(boxes["Detail"]), center_left(boxes["Paiement"]), "0..*"),
        (center_right(boxes["Banque"]), center_left(boxes["Caisse"]), "XOR"),
        (center_right(boxes["Caisse"]), center_left(boxes["Mouvement"]), "0..*"),
        (center_right(boxes["Fournisseur"]), center_left(boxes["Depense"]), "facture"),
        (bottom_center(boxes["Fournisseur"]), top_center(boxes["Achat"]), "1..*"),
        (center_right(boxes["Audit"]), center_left(boxes["Notif"]), "trace"),
    ]
    for start, end, label in hint_lines:
        draw_arrow(d, start, end, "#607089", 2, label)

    # Relations table
    rel_x, rel_y = 2160, 155
    d.rounded_rectangle((rel_x, rel_y, 2540, 1120), radius=22, fill="#ffffff", outline="#d9e2ec", width=3)
    d.text((rel_x + 20, rel_y + 18), "Relations principales", font=F["h"], fill="#14213d")
    relation_rows = [
        "Organisation 1 -> * Utilisateur",
        "Organisation 1 -> * Syndicat",
        "Organisation 1 -> 1 Abonnement",
        "Utilisateur 1 -> * Invitation",
        "Syndicat 1 -> * Lot",
        "Lot * <-> * Utilisateur via LotUtilisateur",
        "Syndicat 1 -> * Cotisation",
        "Cotisation 1 -> * AppelFonds",
        "Exercice 1 -> * AppelFonds",
        "AppelFonds 1 -> * AppelFondsDetail",
        "Lot 1 -> * AppelFondsDetail",
        "AppelFondsDetail 1 -> * Paiement",
        "Syndicat 1 -> * Banque / Caisse",
        "MouvementFinancier -> Banque XOR Caisse",
        "Syndicat 1 -> * Depense / Achat",
        "Fournisseur 1 -> * Achat",
        "Utilisateur 1 -> * AuditLog",
        "Utilisateur 1 -> * Notification",
    ]
    yy = rel_y + 68
    for row in relation_rows:
        d.rounded_rectangle((rel_x + 20, yy, rel_x + 360, yy + 34), radius=8, fill="#f7fafc", outline="#d9e2ec")
        d.text((rel_x + 32, yy + 8), row, font=F["tiny"], fill="#24364f")
        yy += 43

    # Enumerations
    enum_x, enum_y = 80, 1240
    d.rounded_rectangle((60, 1200, 2540, 2000), radius=24, fill="#ffffff", outline="#d9e2ec", width=3)
    d.text((85, 1222), "Énumérations principales", font=F["h"], fill="#14213d")
    enums = [
        ("RoleType", "SUPER_ADMIN, ADMIN_ORG, GESTIONNAIRE, SYNDIC, COPROPRIETAIRE"),
        ("ModeRepartition", "EGALITAIRE, QUOTE_PART"),
        ("StatutDetail", "EN_ATTENTE, PARTIEL, PAYE"),
        ("ModePaiement", "CMI, VIREMENT, CHEQUE, ESPECES_CAISSE"),
        ("PlanType", "TRIAL, STARTER, PRO, BUSINESS, ENTERPRISE"),
        ("TypeMouvement", "ENTREE, SORTIE"),
        ("CanalNotif", "EMAIL, WHATSAPP, SMS, IN_APP"),
        ("StatutOrg", "PENDING, ACTIVE, SUSPENDED"),
    ]
    y = enum_y + 25
    for i, (name, values) in enumerate(enums):
        x = enum_x + (i % 3) * 800
        if i % 3 == 0 and i:
            y += 92
        d.rounded_rectangle((x, y, x + 710, y + 66), radius=12, fill="#f7fafc", outline="#cbd5e1")
        d.text((x + 18, y + 12), f"<<enumeration>> {name}", font=F["smallh"], fill="#0f766e")
        draw_wrapped(d, (x + 18, y + 38), values, F["tiny"], "#24364f", 660, 2)

    img.save(DIAGRAM_DIR / "diagramme_classes.png")


def actor(draw, x, y, label):
    draw.ellipse((x - 14, y, x + 14, y + 28), outline="#14213d", width=3)
    draw.line((x, y + 28, x, y + 88), fill="#14213d", width=3)
    draw.line((x - 34, y + 48, x + 34, y + 48), fill="#14213d", width=3)
    draw.line((x, y + 88, x - 30, y + 126), fill="#14213d", width=3)
    draw.line((x, y + 88, x + 30, y + 126), fill="#14213d", width=3)
    tw = draw.textbbox((0, 0), label, font=F["body"])[2]
    draw.text((x - tw / 2, y + 135), label, font=F["body"], fill="#14213d")


def usecase(draw, x, y, w, h, label, fill="#ffffff"):
    draw.ellipse((x, y, x + w, y + h), fill=fill, outline="#2563eb", width=3)
    lines = textwrap.wrap(label, width=25)
    total_h = len(lines) * 18
    cy = y + h / 2 - total_h / 2
    for line in lines:
        tw = draw.textbbox((0, 0), line, font=F["small"])[2]
        draw.text((x + w / 2 - tw / 2, cy), line, font=F["small"], fill="#17202a")
        cy += 19
    return (x, y, x + w, y + h)


def build_usecase_diagram():
    img = Image.new("RGB", (2200, 1500), "#f4f7fb")
    d = ImageDraw.Draw(img)
    d.text((70, 45), "Diagramme de cas d'utilisation - SyndicPro", font=F["title"], fill="#14213d")
    d.text((72, 92), "Organisation par acteur: les associations restent lisibles; les inclusions sont indiquées en vert.", font=F["body"], fill="#5d6b7b")
    d.rounded_rectangle((80, 140, 2120, 1380), radius=28, fill="#ffffff", outline="#cbd5e1", width=3)
    d.text((115, 175), "Système SyndicPro", font=F["h"], fill="#0f766e")

    lanes = [
        ("Super Admin", 130, "#eef6ff", ["Valider inscriptions", "Gérer organisations", "Gérer abonnements", "Consulter audit logs"]),
        ("Admin Org / Syndic", 530, "#ffffff", ["Créer résidences", "Gérer lots & quote-parts", "Inviter copropriétaires", "Définir cotisations", "Créer appels de fonds", "Suivre paiements", "Générer rapports PDF"]),
        ("Gestionnaire", 930, "#ffffff", ["Gérer lots", "Créer appels", "Suivre paiements", "Gérer dépenses"]),
        ("Copropriétaire", 1330, "#fffaf0", ["Consulter mes charges", "Payer en ligne CMI", "Télécharger reçu PDF"]),
        ("Système auto", 1730, "#f0fdf4", ["Notifier impayés", "Logger actions audit", "Mettre à jour statuts"]),
    ]
    cases = {}
    for actor_name, x, fill, labels in lanes:
        d.rounded_rectangle((x, 220, x + 340, 1320), radius=18, fill="#f8fafc", outline="#d9e2ec")
        actor(d, x + 170, 250, actor_name)
        bus_x = x + 24
        bus_top = 430
        bus_bottom = 470 + (len(labels) - 1) * 105 + 41
        d.line((x + 170, 390, bus_x, 390), fill="#607089", width=2)
        d.line((bus_x, 390, bus_x, bus_bottom), fill="#607089", width=2)
        y = 470
        for label in labels:
            box = usecase(d, x + 40, y, 260, 82, label, fill)
            cases[label] = box
            d.line((bus_x, y + 41, x + 40, y + 41), fill="#607089", width=2)
            y += 105

    note_x, note_y = 1240, 1125
    d.rounded_rectangle((note_x, note_y, note_x + 520, note_y + 150), radius=14, fill="#f0fdf4", outline="#8ac7b5", width=2)
    d.text((note_x + 18, note_y + 16), "Relations <<include>>", font=F["smallh"], fill="#0f766e")
    include_notes = [
        "Créer appels de fonds -> Notifier impayés",
        "Créer appels de fonds -> Logger actions audit",
        "Payer en ligne CMI -> Suivre paiements",
        "Payer en ligne CMI -> Mettre à jour statuts",
    ]
    yy = note_y + 48
    for note in include_notes:
        d.text((note_x + 20, yy), f"- {note}", font=F["small"], fill="#24364f")
        yy += 24
    img.save(DIAGRAM_DIR / "diagramme_use_case.png")


def sequence_diagram(filename, title, participants, messages):
    w = 2200
    h = 300 + len(messages) * 85
    img = Image.new("RGB", (w, h), "#f4f7fb")
    d = ImageDraw.Draw(img)
    d.text((70, 45), title, font=F["title"], fill="#14213d")
    x0, gap = 150, (w - 300) / (len(participants) - 1)
    xs = [x0 + i * gap for i in range(len(participants))]
    top = 155
    bottom = h - 70
    for x, p in zip(xs, participants):
        d.rounded_rectangle((x - 105, top, x + 105, top + 54), radius=12, fill="#ffffff", outline="#2563eb", width=2)
        tw = d.textbbox((0, 0), p, font=F["smallh"])[2]
        d.text((x - tw / 2, top + 16), p, font=F["smallh"], fill="#14213d")
        d.line((x, top + 54, x, bottom), fill="#9aa8b8", width=2)

    y = top + 105
    for src, dst, label, kind in messages:
        sx, dx = xs[participants.index(src)], xs[participants.index(dst)]
        fill = "#2563eb" if kind == "call" else "#0f766e"
        draw_arrow(d, (sx, y), (dx, y), fill, 3)
        label_y = y - 31
        label_x = min(sx, dx) + abs(dx - sx) / 2
        lines = textwrap.wrap(label, width=42)
        box_h = 22 + len(lines) * 18
        d.rounded_rectangle((label_x - 210, label_y - 6, label_x + 210, label_y + box_h), radius=8, fill="#ffffff", outline="#d9e2ec")
        ty = label_y + 4
        for line in lines:
            tw = d.textbbox((0, 0), line, font=F["small"])[2]
            d.text((label_x - tw / 2, ty), line, font=F["small"], fill="#17202a")
            ty += 18
        y += 85
    img.save(DIAGRAM_DIR / filename)


def build_sequence_diagrams():
    sequence_diagram(
        "sequence_creer_appel.png",
        "Diagramme de séquence 1 - Créer un appel de fonds",
        ["Syndic", "React UI", "AppelController", "AppelService", "Repositories", "NotificationService"],
        [
            ("Syndic", "React UI", "Saisir cotisation, exercice, montant et date limite", "call"),
            ("React UI", "AppelController", "POST /api/appels-fonds avec JWT", "call"),
            ("AppelController", "AppelService", "createAppelFonds(request, organisationId)", "call"),
            ("AppelService", "Repositories", "Charger cotisation, exercice et lots du syndicat", "call"),
            ("AppelService", "AppelService", "Calculer répartition EGALITAIRE ou QUOTE_PART", "return"),
            ("AppelService", "Repositories", "Transaction: sauver AppelFonds + AppelFondsDetail par lot", "call"),
            ("AppelService", "NotificationService", "Programmer notification aux copropriétaires", "call"),
            ("AppelService", "AppelController", "Retour DTO: appel, lignes, statut", "return"),
            ("AppelController", "React UI", "201 Created + résumé de génération", "return"),
        ],
    )
    sequence_diagram(
        "sequence_paiement.png",
        "Diagramme de séquence 2 - Paiement d'une charge copropriétaire",
        ["Copropriétaire", "Portail React", "PaiementController", "CMI Gateway", "PaiementService", "Database", "PdfService"],
        [
            ("Copropriétaire", "Portail React", "Choisir appel et cliquer Payer", "call"),
            ("Portail React", "PaiementController", "POST /api/paiements/initier", "call"),
            ("PaiementController", "CMI Gateway", "Initialiser transaction carte bancaire", "call"),
            ("CMI Gateway", "PaiementController", "Retour autorisation / échec", "return"),
            ("PaiementController", "PaiementService", "validerPaiement(detailId, montant, mode)", "call"),
            ("PaiementService", "Database", "Sauver Paiement et mouvement financier ENTREE", "call"),
            ("PaiementService", "Database", "Mettre à jour statut du détail: PARTIEL ou PAYE", "call"),
            ("PaiementService", "PdfService", "Générer reçu de paiement PDF", "call"),
            ("PaiementController", "Portail React", "Reçu, nouveau solde et statut actualisé", "return"),
        ],
    )


def set_cell_shading(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tcPr.append(shd)


def set_cell_text(cell, text, bold=False, color="17202A"):
    cell.text = ""
    p = cell.paragraphs[0]
    run = p.add_run(text)
    run.font.name = "Calibri"
    run.font.size = Pt(9.5)
    run.font.bold = bold
    run.font.color.rgb = RGBColor.from_string(color)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def add_table(doc, headers, rows, widths=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"
    hdr = table.rows[0].cells
    for i, header in enumerate(headers):
        set_cell_shading(hdr[i], "E8EEF5")
        set_cell_text(hdr[i], header, bold=True, color="14213D")
        if widths:
            hdr[i].width = Inches(widths[i])
    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row):
            set_cell_text(cells[i], str(value))
            if widths:
                cells[i].width = Inches(widths[i])
    doc.add_paragraph()
    return table


def add_heading(doc, text, level=1):
    p = doc.add_heading(text, level=level)
    return p


def add_figure(doc, path, caption, width=6.3):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run()
    run.add_picture(str(path), width=Inches(width))
    cap = doc.add_paragraph(caption)
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.runs[0].italic = True
    cap.runs[0].font.size = Pt(9)
    cap.runs[0].font.color.rgb = RGBColor(93, 107, 123)


def bullet(doc, text):
    p = doc.add_paragraph(style="List Bullet")
    p.add_run(text)


def numbered(doc, text):
    p = doc.add_paragraph(style="List Number")
    p.add_run(text)


def build_docx():
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Inches(8.5)
    sec.page_height = Inches(11)
    sec.top_margin = Inches(1)
    sec.bottom_margin = Inches(1)
    sec.left_margin = Inches(1)
    sec.right_margin = Inches(1)

    styles = doc.styles
    styles["Normal"].font.name = "Calibri"
    styles["Normal"].font.size = Pt(11)
    styles["Normal"].paragraph_format.space_after = Pt(6)
    styles["Normal"].paragraph_format.line_spacing = 1.1
    for style_name, size, color in [
        ("Heading 1", 16, "2E74B5"),
        ("Heading 2", 13, "2E74B5"),
        ("Heading 3", 12, "1F4D78"),
    ]:
        st = styles[style_name]
        st.font.name = "Calibri"
        st.font.size = Pt(size)
        st.font.color.rgb = RGBColor.from_string(color)
        st.font.bold = True

    header = sec.header.paragraphs[0]
    header.text = "EMSI Tanger - Rapport Projet SyndicPro"
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    header.runs[0].font.size = Pt(9)
    header.runs[0].font.color.rgb = RGBColor(93, 107, 123)

    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = title.add_run("Rapport détaillé du projet SyndicPro")
    r.font.name = "Calibri"
    r.font.size = Pt(26)
    r.font.bold = True
    r.font.color.rgb = RGBColor(20, 33, 61)
    sub = doc.add_paragraph()
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = sub.add_run("Application SaaS de gestion de copropriété - UI React et future API JEE")
    r.font.size = Pt(14)
    r.font.color.rgb = RGBColor(46, 116, 181)
    meta = doc.add_paragraph()
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta.add_run("École Marocaine des Sciences de l'Ingénieur - EMSI Tanger\n").bold = True
    meta.add_run("Étudiant: Youssef Boughanem\nEncadrement: Projet académique / Génie logiciel\nAnnée universitaire: 2025-2026")
    doc.add_paragraph()
    add_table(doc, ["Élément", "Description"], [
        ["Projet", "SyndicPro - Gestion de syndic et copropriété au Maroc"],
        ["Marché cible", "Syndics professionnels à Tanger, puis extension nationale"],
        ["Frontend", "React.js, Vite, React Router, CSS responsive"],
        ["Backend cible", "JEE / Spring Boot, API REST, JWT, PostgreSQL"],
        ["Livrables", "UI web, diagrammes UML, cas d'utilisation, séquences et rapport"],
    ], widths=[1.6, 4.6])

    doc.add_page_break()
    add_heading(doc, "1. Introduction", 1)
    doc.add_paragraph(
        "SyndicPro est une application SaaS destinée à digitaliser la gestion des copropriétés marocaines. "
        "Le projet cible prioritairement les syndics professionnels de Tanger qui gèrent plusieurs résidences "
        "et qui utilisent encore souvent Excel, WhatsApp, les reçus papier et des suivis manuels."
    )
    doc.add_paragraph(
        "La solution proposée couvre les résidences, les lots, les copropriétaires, les appels de fonds, les paiements, "
        "la trésorerie banque/caisse, les dépenses, les fournisseurs, les invitations, les notifications et les exports PDF."
    )

    add_heading(doc, "2. Contexte et problématique", 1)
    bullet(doc, "Manque de visibilité des copropriétaires sur leurs charges, paiements et reçus.")
    bullet(doc, "Risque d'erreurs dans la répartition des charges et le suivi des impayés.")
    bullet(doc, "Besoin de traçabilité comptable renforcée pour les copropriétés marocaines.")
    bullet(doc, "Nécessité d'une plateforme multi-résidences adaptée aux syndics professionnels.")

    add_heading(doc, "3. Objectifs du projet", 1)
    numbered(doc, "Concevoir une interface web moderne en React.js pour le métier de syndic.")
    numbered(doc, "Préparer une architecture compatible avec une API JEE/Spring Boot.")
    numbered(doc, "Modéliser les entités métier, les relations, les méthodes et les énumérations.")
    numbered(doc, "Décrire les cas d'utilisation principaux et les interactions dynamiques.")
    numbered(doc, "Fournir un rapport académique complet pour EMSI Tanger.")

    add_heading(doc, "4. Périmètre fonctionnel", 1)
    add_table(doc, ["Module", "Fonctionnalités principales"], [
        ["Organisation SaaS", "Tenant, abonnement, rôles, quotas, activation et suspension."],
        ["Résidences et lots", "Création résidence, gestion lots, quote-parts, affectation propriétaire."],
        ["Appels de fonds", "Cotisation, mode égalitaire ou quote-part, génération automatique des lignes."],
        ["Paiements", "Paiement CMI, virement, chèque, espèces, mise à jour automatique du statut."],
        ["Finance", "Banque, caisse, mouvements financiers et contrainte banque XOR caisse."],
        ["Dépenses", "Fournisseurs, achats, dépenses et rattachement à un exercice comptable."],
        ["Portail copropriétaire", "Consultation des charges, paiements, reçus et paiement en ligne."],
        ["Audit et notifications", "Journal des actions, relances impayés, notifications email/WhatsApp."],
    ], widths=[1.65, 4.85])

    add_heading(doc, "5. Architecture applicative", 1)
    doc.add_paragraph(
        "L'architecture cible respecte une séparation claire: React.js pour l'interface utilisateur, API REST JEE/Spring Boot "
        "pour la logique métier, services transactionnels pour les appels de fonds et paiements, repositories JPA pour l'accès "
        "aux données PostgreSQL, et JWT pour la sécurité."
    )
    add_table(doc, ["Couche", "Responsabilité"], [
        ["React UI", "Navigation, formulaires, tableaux de bord, portail copropriétaire et appels HTTP."],
        ["Controller", "Recevoir les requêtes REST, valider les DTO et déléguer au service."],
        ["Service", "Orchestrer la logique métier, transactions et règles de répartition."],
        ["Repository", "Accès aux entités via JPA/Hibernate."],
        ["Database", "Persistance PostgreSQL avec contraintes, index et relations."],
        ["Sécurité", "JWT, RBAC et isolation par organisation."],
    ], widths=[1.6, 4.9])

    add_heading(doc, "6. Captures de l'interface React", 1)
    add_figure(doc, SCREEN_DIR / "dashboard.png", "Figure 1 - Tableau de bord portefeuille syndic.", 6.3)
    add_figure(doc, SCREEN_DIR / "residences.png", "Figure 2 - Gestion des résidences, lots et quote-parts.", 6.3)
    add_figure(doc, SCREEN_DIR / "appels.png", "Figure 3 - Assistant de création d'appel de fonds.", 6.3)
    add_figure(doc, SCREEN_DIR / "finance.png", "Figure 4 - Comptabilité banque, caisse et mouvements.", 6.3)

    add_heading(doc, "7. Modélisation UML", 1)
    add_heading(doc, "7.1 Diagramme de classes", 2)
    doc.add_paragraph(
        "Le diagramme de classes ci-dessous regroupe les entités principales, leurs attributs, les méthodes métier et les "
        "énumérations. Les méthodes indiquées correspondent aux services ou comportements attendus côté backend JEE."
    )
    add_figure(doc, DIAGRAM_DIR / "diagramme_classes.png", "Figure 5 - Diagramme de classes complet avec relations, méthodes et énumérations.", 6.5)

    add_heading(doc, "7.2 Règles métier importantes", 2)
    bullet(doc, "Un appel de fonds génère une ligne AppelFondsDetail par lot du syndicat.")
    bullet(doc, "Le mode EGALITAIRE divise le montant entre les lots; le mode QUOTE_PART utilise la quote-part du lot.")
    bullet(doc, "Un paiement met à jour automatiquement le statut du détail: EN_ATTENTE, PARTIEL ou PAYE.")
    bullet(doc, "Un mouvement financier est lié soit à une banque soit à une caisse, jamais aux deux en même temps.")
    bullet(doc, "Chaque action importante est journalisée dans AuditLog pour assurer la traçabilité.")

    add_heading(doc, "8. Diagramme de cas d'utilisation", 1)
    doc.add_paragraph(
        "Le diagramme suivant présente les acteurs principaux et les fonctionnalités attendues dans la plateforme SyndicPro."
    )
    add_figure(doc, DIAGRAM_DIR / "diagramme_use_case.png", "Figure 6 - Diagramme de cas d'utilisation SyndicPro.", 6.5)

    add_heading(doc, "9. Diagrammes de séquence", 1)
    add_heading(doc, "9.1 Cas d'utilisation: créer un appel de fonds", 2)
    doc.add_paragraph(
        "Ce scénario illustre la transaction complète de création d'un appel de fonds: saisie par le syndic, validation, "
        "chargement des lots, calcul de la répartition, persistance des détails et notification."
    )
    add_figure(doc, DIAGRAM_DIR / "sequence_creer_appel.png", "Figure 7 - Séquence de création d'un appel de fonds.", 6.5)

    add_heading(doc, "9.2 Cas d'utilisation: payer une charge copropriétaire", 2)
    doc.add_paragraph(
        "Ce scénario montre le parcours de paiement depuis le portail copropriétaire jusqu'à la validation du paiement, "
        "la mise à jour du statut et la génération du reçu PDF."
    )
    add_figure(doc, DIAGRAM_DIR / "sequence_paiement.png", "Figure 8 - Séquence de paiement d'une charge.", 6.5)

    add_heading(doc, "10. Modèle de données et énumérations", 1)
    add_table(doc, ["Énumération", "Valeurs"], [
        ["RoleType", "SUPER_ADMIN, ADMIN_ORG, GESTIONNAIRE, SYNDIC, COPROPRIETAIRE"],
        ["ModeRepartition", "EGALITAIRE, QUOTE_PART"],
        ["StatutDetail", "EN_ATTENTE, PARTIEL, PAYE"],
        ["ModePaiement", "CMI, VIREMENT, CHEQUE, ESPECES_CAISSE"],
        ["TypeMouvement", "ENTREE, SORTIE"],
        ["PlanType", "TRIAL, STARTER, PRO, BUSINESS, ENTERPRISE"],
        ["CanalNotif", "EMAIL, WHATSAPP, SMS, IN_APP"],
    ], widths=[1.8, 4.7])

    add_heading(doc, "11. Proposition d'endpoints JEE", 1)
    add_table(doc, ["Endpoint", "Rôle"], [
        ["POST /api/auth/login", "Authentifier l'utilisateur et retourner le JWT."],
        ["GET /api/dashboard/portfolio", "Retourner les indicateurs multi-résidences."],
        ["POST /api/appels-fonds", "Créer un appel et générer automatiquement les détails par lot."],
        ["GET /api/appels-fonds/{id}/details", "Lister les lignes de l'appel de fonds."],
        ["POST /api/paiements", "Enregistrer ou valider un paiement."],
        ["POST /api/invitations", "Créer un token d'invitation copropriétaire."],
        ["GET /api/reports/exercice/{id}.pdf", "Exporter le rapport comptable annuel."],
    ], widths=[2.5, 4.0])

    add_heading(doc, "12. Sécurité et rôles", 1)
    bullet(doc, "JWT obligatoire sur les endpoints protégés.")
    bullet(doc, "RBAC par rôle: SUPER_ADMIN, ADMIN_ORG, GESTIONNAIRE, SYNDIC et COPROPRIETAIRE.")
    bullet(doc, "Isolation des données par id_organisation dans chaque requête métier.")
    bullet(doc, "Tokens d'invitation UUID à usage unique, expiration 7 jours.")
    bullet(doc, "AuditLog pour actions critiques: création appel, paiement, invitation, suppression, suspension.")

    add_heading(doc, "13. Conclusion", 1)
    doc.add_paragraph(
        "Le projet SyndicPro répond à un besoin concret du marché marocain de la copropriété: centraliser et fiabiliser "
        "la gestion des résidences, des charges et des paiements. Le frontend React réalisé représente une base UI solide "
        "et démontre les principaux parcours métier. La prochaine étape consiste à développer l'API JEE/Spring Boot, "
        "à implémenter les transactions métier et à connecter l'interface aux endpoints REST."
    )

    doc.save(OUT_DOCX)


def draw_grid(draw, width, height, step=18):
    for x in range(0, width, step):
        draw.line((x, 0, x, height), fill="#d6dce3", width=1)
    for y in range(0, height, step):
        draw.line((0, y, width, y), fill="#d6dce3", width=1)


def uml_box(draw, x, y, w, title, attrs=None, methods=None, stereotype=None):
    attrs = attrs or []
    methods = methods or []
    row_h = 24
    h = 48 + max(1, len(attrs)) * row_h + 12 + max(1, len(methods)) * row_h + 12
    draw.rectangle((x, y, x + w, y + h), fill="#dbe8ec", outline="#303030", width=2)
    draw.rectangle((x, y, x + w, y + 44), fill="#f8fbfc", outline="#303030", width=2)
    title_text = f"{stereotype}\n{title}" if stereotype else title
    lines = title_text.splitlines()
    ty = y + 6 if stereotype else y + 13
    for i, line in enumerate(lines):
        fnt = F["tiny"] if i == 0 and stereotype else F["smallh"]
        tw = draw.textbbox((0, 0), line, font=fnt)[2]
        draw.text((x + (w - tw) / 2, ty), line, font=fnt, fill="#14213d")
        ty += 17
    draw.line((x, y + 44, x + w, y + 44), fill="#303030", width=2)
    cy = y + 54
    for attr in attrs:
        draw.text((x + 14, cy), attr, font=F["small"], fill="#17202a")
        cy += row_h
    draw.line((x, cy + 2, x + w, cy + 2), fill="#303030", width=2)
    cy += 12
    for method in methods:
        draw.text((x + 14, cy), method, font=F["small"], fill="#17202a")
        cy += row_h
    return (x, y, x + w, y + h)


def enum_box(draw, x, y, w, title, values):
    h = 42 + len(values) * 25 + 12
    draw.rectangle((x, y, x + w, y + h), fill="#dbe8ec", outline="#303030", width=2)
    draw.rectangle((x, y, x + w, y + 42), fill="#f8fbfc", outline="#303030", width=2)
    tw = draw.textbbox((0, 0), "<<Enumeration>>", font=F["tiny"])[2]
    draw.text((x + (w - tw) / 2, y + 5), "<<Enumeration>>", font=F["tiny"], fill="#14213d")
    tw = draw.textbbox((0, 0), title, font=F["smallh"])[2]
    draw.text((x + (w - tw) / 2, y + 20), title, font=F["smallh"], fill="#14213d")
    cy = y + 52
    for value in values:
        draw.rectangle((x + 13, cy + 5, x + 23, cy + 14), outline="#2563eb", width=1)
        draw.text((x + 32, cy), value, font=F["small"], fill="#17202a")
        cy += 25
    return (x, y, x + w, y + h)


def line(draw, a, b, text=None, dashed=False):
    if dashed:
        x1, y1 = a
        x2, y2 = b
        steps = int(max(abs(x2 - x1), abs(y2 - y1)) / 16) or 1
        for i in range(steps):
            if i % 2 == 0:
                sx = x1 + (x2 - x1) * i / steps
                sy = y1 + (y2 - y1) * i / steps
                ex = x1 + (x2 - x1) * (i + 1) / steps
                ey = y1 + (y2 - y1) * (i + 1) / steps
                draw.line((sx, sy, ex, ey), fill="#303030", width=2)
    else:
        draw.line((a[0], a[1], b[0], b[1]), fill="#303030", width=2)
    if text:
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        draw.rectangle((mx - 70, my - 14, mx + 70, my + 12), fill="#f8fbfc", outline="#cbd5e1")
        tw = draw.textbbox((0, 0), text, font=F["tiny"])[2]
        draw.text((mx - tw / 2, my - 9), text, font=F["tiny"], fill="#14213d")


def inheritance(draw, child_box, parent_box):
    start = top_center(child_box)
    end = bottom_center(parent_box)
    draw.line((start[0], start[1], end[0], end[1] + 14), fill="#303030", width=2)
    x, y = end
    draw.polygon([(x, y), (x - 14, y + 22), (x + 14, y + 22)], fill="#f8fbfc", outline="#303030")


def composition(draw, owner_box, part_box, label=None):
    start = center_right(owner_box)
    end = center_left(part_box)
    x, y = start
    diamond = [(x, y), (x + 14, y - 10), (x + 28, y), (x + 14, y + 10)]
    draw.polygon(diamond, fill="#ffffff", outline="#303030")
    line(draw, (x + 28, y), end, label)


def build_class_diagram():
    img = Image.new("RGB", (2350, 1450), "#ffffff")
    d = ImageDraw.Draw(img)
    draw_grid(d, 2350, 1450)
    d.rectangle((80, 70, 2250, 1370), fill=None, outline="#303030", width=3)
    d.rectangle((92, 52, 505, 85), fill="#ffffff", outline="#303030", width=2)
    d.text((112, 60), "SyndicPro - Architecture Backend JEE", font=F["smallh"], fill="#14213d")

    # Core users
    user = uml_box(d, 220, 120, 610, "Utilisateur",
        ["+ id: Long [1]", "+ nom: String [1]", "+ email: String [1]", "+ motDePasse: String [1]", "+ role: RoleType [1]", "+ statut: StatutCompte [1]"],
        ["+ login(email: String, mdp: String): Token", "+ changerMotPasse()", "+ consulterNotifications()"])
    copro = uml_box(d, 110, 440, 430, "Coproprietaire",
        ["+ telephone: String", "+ premiereConnexion: Boolean"],
        ["+ consulterCharges()", "+ payerCharge(type: TypePaiement)", "+ telechargerRecu(idPaiement: Long)"])
    syndic = uml_box(d, 630, 440, 500, "Syndic / AdminOrganisation",
        ["+ organisation: Organisation [1]"],
        ["+ creerResidence()", "+ creerAppelFonds()", "+ inviterCoproprietaire()", "+ genererRapportPDF()"])
    gestionnaire = uml_box(d, 210, 780, 430, "Gestionnaire",
        ["+ matricule: String", "+ actif: Boolean"],
        ["+ gererLots()", "+ enregistrerPaiement()", "+ gererDepense()"])

    inheritance(d, copro, user)
    inheritance(d, syndic, user)
    inheritance(d, gestionnaire, user)

    # Business entities
    organisation = uml_box(d, 930, 120, 390, "Organisation",
        ["+ id: Long [1]", "+ nom: String [1]", "+ type: OrgType [1]", "+ plan: PlanType [1]"],
        ["+ verifierQuota()", "+ activer()", "+ suspendre()"])
    docu = uml_box(d, 1430, 120, 300, "Document",
        ["+ id: Long [1]", "+ nom: String [1]", "+ type: String [1]", "+ url: String"],
        ["+ archiver()", "+ telecharger()"])
    residence = uml_box(d, 930, 380, 360, "Syndicat",
        ["+ id: Long [1]", "+ nom: String [1]", "+ adresse: String", "+ ville: String"],
        ["+ ajouterLot(lot: Lot)", "+ calculerSolde()"])
    lot = uml_box(d, 1390, 380, 340, "Lot",
        ["+ id: Long [1]", "+ numero: String [1]", "+ type: TypeLot", "+ quotePart: BigDecimal [1]"],
        ["+ calculerPart(montant)", "+ affecter(user)"])
    appel = uml_box(d, 930, 700, 370, "AppelFonds",
        ["+ id: Long [1]", "+ montantTotal: BigDecimal [1]", "+ dateLimite: Date", "+ statut: StatutAppel"],
        ["+ genererDetails()", "+ calculerRecouvrement()"])
    paiement = uml_box(d, 1390, 700, 340, "Paiement",
        ["+ id: Long [1]", "+ montant: BigDecimal [1]", "+ type: TypePaiement", "+ statut: StatutPaiement"],
        ["+ valider()", "+ annuler()", "+ genererRecu()"])

    composition(d, organisation, residence, "1..*")
    composition(d, residence, lot, "1..*")
    composition(d, residence, appel, "1..*")
    line(d, center_right(appel), center_left(paiement), "0..*")
    line(d, center_right(user), center_left(docu), "1..*")
    line(d, center_right(syndic), center_left(organisation), "gère")

    # Internal system package / services JEE
    d.rectangle((720, 1040, 1910, 1335), fill="#ffffff", outline="#303030", width=2)
    d.rectangle((725, 1016, 1045, 1050), fill="#ffffff", outline="#303030", width=2)
    d.text((740, 1024), "<<SystemInterne>> Services JEE", font=F["smallh"], fill="#14213d")
    appel_service = uml_box(d, 760, 1080, 430, "AppelFondsService",
        ["+ transactionActive: Boolean [1]"],
        ["+ creerAppelFonds(dto): AppelFonds", "+ repartirEgalitaire()", "+ repartirQuotePart()"],
        stereotype="<<Service>>")
    paiement_service = uml_box(d, 1240, 1080, 430, "PaiementService",
        ["+ modePaiement: TypePaiement"],
        ["+ validerPaiement(dto): Paiement", "+ mettreAJourStatut()", "+ genererRecuPDF()"],
        stereotype="<<Service>>")
    repo = uml_box(d, 1720, 1080, 160, "DAO",
        ["+ EntityManager em"],
        ["+ save()", "+ find()", "+ query()"],
        stereotype="<<Repository>>")
    line(d, bottom_center(appel), top_center(appel_service), "<<use>>", dashed=True)
    line(d, bottom_center(paiement), top_center(paiement_service), "<<use>>", dashed=True)
    line(d, center_right(appel_service), center_left(paiement_service), "met à jour")
    line(d, center_right(paiement_service), center_left(repo), "JPA")

    # Enumerations like the example
    enum_box(d, 1820, 115, 235, "TypePaiement", ["CMI", "Virement", "Cheque", "Especes"])
    enum_box(d, 2070, 115, 215, "PlanType", ["Trial", "Starter", "Pro", "Business", "Enterprise"])
    enum_box(d, 1820, 350, 235, "RoleType", ["SUPER_ADMIN", "ADMIN_ORG", "GESTIONNAIRE", "SYNDIC", "COPRO"])
    enum_box(d, 2070, 350, 215, "ModeRepartition", ["EGALITAIRE", "QUOTE_PART"])
    enum_box(d, 1820, 610, 235, "StatutPaiement", ["VALIDE", "PARTIEL", "ANNULE"])

    img.save(DIAGRAM_DIR / "diagramme_classes.png")


def build_usecase_diagram():
    img = Image.new("RGB", (2100, 1200), "#ffffff")
    d = ImageDraw.Draw(img)
    draw_grid(d, 2100, 1200)
    d.rectangle((250, 105, 1965, 1105), fill=None, outline="#303030", width=3)
    d.rectangle((262, 86, 475, 122), fill="#ffffff", outline="#303030", width=2)
    d.text((277, 95), "SyndicPro SaaS", font=F["smallh"], fill="#14213d")

    actor(d, 105, 260, "Super Admin")
    actor(d, 105, 555, "Syndic")
    actor(d, 105, 850, "Coproprietaire")
    actor(d, 2030, 570, "Systeme auto")

    login = usecase(d, 470, 250, 250, 82, "Login", "#ffffff")
    auth = usecase(d, 320, 455, 260, 82, "Authentification JWT", "#ffffff")
    sms = usecase(d, 630, 455, 260, 82, "Verification email/SMS", "#ffffff")

    org = usecase(d, 850, 170, 330, 82, "Gerer organisations", "#eef6ff")
    abo = usecase(d, 1240, 170, 330, 82, "Gerer abonnements", "#eef6ff")
    audit = usecase(d, 1620, 170, 260, 82, "Consulter audit logs", "#eef6ff")

    res = usecase(d, 840, 360, 320, 82, "Gerer residences", "#ffffff")
    lots = usecase(d, 1210, 360, 320, 82, "Gerer lots", "#ffffff")
    invite = usecase(d, 1580, 360, 320, 82, "Inviter coproprietaires", "#ffffff")

    cot = usecase(d, 845, 555, 320, 82, "Definir cotisations", "#ffffff")
    appel = usecase(d, 1215, 555, 330, 82, "Creer appels de fonds", "#ffffff")
    suivi = usecase(d, 1590, 555, 320, 82, "Suivre paiements", "#ffffff")

    charges = usecase(d, 850, 765, 330, 82, "Consulter charges", "#fffaf0")
    payer = usecase(d, 1225, 765, 300, 82, "Payer en ligne CMI", "#fffaf0")
    recu = usecase(d, 1580, 765, 310, 82, "Telecharger recu PDF", "#fffaf0")

    notif = usecase(d, 1580, 940, 320, 82, "Notifier impayes", "#f0fdf4")
    maj = usecase(d, 1220, 940, 320, 82, "Mettre a jour statuts", "#f0fdf4")

    # Actor associations
    for target in [login, org, abo, audit]:
        line(d, (140, 325), center_left(target))
    for target in [login, res, lots, invite, cot, appel, suivi]:
        line(d, (140, 620), center_left(target))
    for target in [login, charges, payer, recu]:
        line(d, (140, 915), center_left(target))
    for target in [notif, maj]:
        line(d, (1990, 635), center_right(target))

    # include / extend, dashed like examples
    line(d, center_left(auth), center_left(login), "<<include>>", dashed=True)
    line(d, center_left(sms), bottom_center(login), "<<include>>", dashed=True)
    line(d, center_left(charges), center_right(login), "<<include>>", dashed=True)
    line(d, center_left(payer), center_right(login), "<<include>>", dashed=True)
    line(d, center_left(appel), center_right(login), "<<include>>", dashed=True)
    line(d, center_right(appel), center_left(notif), "<<extend>>", dashed=True)
    line(d, center_right(payer), center_left(maj), "<<extend>>", dashed=True)
    line(d, center_right(payer), center_left(recu), "<<extend>>", dashed=True)

    img.save(DIAGRAM_DIR / "diagramme_use_case.png")


def sequence_frame(draw, xyxy, title, fill="#dbe8ec"):
    x1, y1, x2, y2 = xyxy
    draw.rectangle((x1, y1, x2, y2), fill=fill, outline="#303030", width=2)
    draw.rectangle((x1, y1, x1 + 55, y1 + 24), fill="#ffffff", outline="#303030", width=1)
    draw.text((x1 + 8, y1 + 4), title, font=F["tiny"], fill="#14213d")


def sequence_diagram(filename, title, participants, messages):
    w, h = 2100, 1120
    img = Image.new("RGB", (w, h), "#ffffff")
    d = ImageDraw.Draw(img)
    draw_grid(d, w, h)
    d.rectangle((160, 80, 1940, 1040), fill=None, outline="#303030", width=3)
    d.rectangle((170, 62, 370, 95), fill="#ffffff", outline="#303030", width=2)
    d.text((185, 70), title[:28], font=F["smallh"], fill="#14213d")
    xs = [260, 650, 1020, 1390, 1740]
    top, bottom = 130, 1000
    for x, p in zip(xs, participants):
        d.rectangle((x - 85, top, x + 85, top + 35), fill="#ffffff", outline="#303030", width=2)
        tw = d.textbbox((0, 0), p, font=F["small"])[2]
        d.text((x - tw / 2, top + 9), p, font=F["small"], fill="#14213d")
        d.line((x, top + 35, x, bottom), fill="#303030", width=2)

    if "appel" in filename:
        sequence_frame(d, (250, 250, 1860, 610), "Ref", "#dbe8ec")
        d.text((1020, 405), "Calcul repartition et generation automatique des lignes", font=F["body"], fill="#14213d", anchor="mm")
        sequence_frame(d, (250, 650, 1860, 910), "Ref", "#dbe8ec")
        d.text((1020, 760), "Transaction JEE: sauvegarder appel, details, audit et notifications", font=F["body"], fill="#14213d", anchor="mm")
    else:
        sequence_frame(d, (250, 250, 1860, 565), "Ref", "#dbe8ec")
        d.text((1020, 390), "Verification paiement CMI / virement / caisse", font=F["body"], fill="#14213d", anchor="mm")
        sequence_frame(d, (250, 620, 1860, 930), "Ref", "#dbe8ec")
        d.text((1020, 755), "Mise a jour detail, mouvement financier et recu PDF", font=F["body"], fill="#14213d", anchor="mm")

    y = 205
    for src, dst, label, kind in messages:
        sx, dx = xs[participants.index(src)], xs[participants.index(dst)]
        dashed = kind == "return"
        line(d, (sx, y), (dx, y), label, dashed=dashed)
        y += 85
    img.save(DIAGRAM_DIR / filename)


def build_sequence_diagrams():
    sequence_diagram(
        "sequence_creer_appel.png",
        "Creation appel",
        ["Syndic", "Interface", "Controleur", "EJB Service", "BaseDonnees"],
        [
            ("Syndic", "Interface", "Clique sur Nouvel appel", "call"),
            ("Interface", "Controleur", "POST /appels-fonds", "call"),
            ("Controleur", "EJB Service", "validerDTO()", "call"),
            ("EJB Service", "BaseDonnees", "charger lots + cotisation", "call"),
            ("EJB Service", "BaseDonnees", "persist appel + details", "call"),
            ("BaseDonnees", "EJB Service", "commit transaction", "return"),
            ("EJB Service", "Controleur", "AppelResponseDTO", "return"),
            ("Controleur", "Interface", "201 Created", "return"),
            ("Interface", "Syndic", "Affiche resume generation", "return"),
        ],
    )
    sequence_diagram(
        "sequence_paiement.png",
        "Paiement charge",
        ["Copro", "Portail", "Controleur", "EJB Service", "BaseDonnees"],
        [
            ("Copro", "Portail", "Clique Payer", "call"),
            ("Portail", "Controleur", "POST /paiements/initier", "call"),
            ("Controleur", "EJB Service", "verifierSoldeDetail()", "call"),
            ("EJB Service", "BaseDonnees", "lire detail appel", "call"),
            ("EJB Service", "BaseDonnees", "persist paiement", "call"),
            ("EJB Service", "BaseDonnees", "maj statut + mouvement", "call"),
            ("BaseDonnees", "EJB Service", "commit transaction", "return"),
            ("EJB Service", "Controleur", "RecuResponseDTO", "return"),
            ("Controleur", "Portail", "recu + statut actualise", "return"),
        ],
    )


def build_docx():
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Inches(8.5)
    sec.page_height = Inches(11)
    sec.top_margin = Inches(1)
    sec.bottom_margin = Inches(1)
    sec.left_margin = Inches(1)
    sec.right_margin = Inches(1)

    styles = doc.styles
    styles["Normal"].font.name = "Calibri"
    styles["Normal"].font.size = Pt(11)
    styles["Normal"].paragraph_format.space_after = Pt(6)
    styles["Normal"].paragraph_format.line_spacing = 1.1
    for style_name, size, color in [("Heading 1", 16, "2E74B5"), ("Heading 2", 13, "2E74B5"), ("Heading 3", 12, "1F4D78")]:
        st = styles[style_name]
        st.font.name = "Calibri"
        st.font.size = Pt(size)
        st.font.color.rgb = RGBColor.from_string(color)
        st.font.bold = True

    header = sec.header.paragraphs[0]
    header.text = "EMSI Tanger - Rapport Projet SyndicPro"
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    header.runs[0].font.size = Pt(9)
    header.runs[0].font.color.rgb = RGBColor(93, 107, 123)

    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = title.add_run("Rapport detaille du projet SyndicPro")
    r.font.name = "Calibri"
    r.font.size = Pt(26)
    r.font.bold = True
    r.font.color.rgb = RGBColor(20, 33, 61)
    sub = doc.add_paragraph()
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = sub.add_run("Application SaaS de gestion de copropriete - Frontend React et Backend JEE")
    r.font.size = Pt(14)
    r.font.color.rgb = RGBColor(46, 116, 181)
    meta = doc.add_paragraph()
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta.add_run("Ecole Marocaine des Sciences de l'Ingenieur - EMSI Tanger\n").bold = True
    meta.add_run("Etudiant: Youssef Boughanem\nFiliere: Genie Informatique / Genie Logiciel\nAnnee universitaire: 2025-2026")
    doc.add_paragraph()

    add_table(doc, ["Element", "Description"], [
        ["Projet", "SyndicPro - plateforme web de gestion de syndic et copropriete au Maroc."],
        ["Probleme", "Gestion manuelle par Excel, WhatsApp et papier: erreurs, manque de transparence, impayes difficiles a suivre."],
        ["Objectif", "Digitaliser les residences, lots, appels de fonds, paiements, rapports et portail coproprietaire."],
        ["Frontend", "React.js, Vite, React Router, CSS responsive."],
        ["Backend cible", "JEE/Jakarta EE: Servlets/JAX-RS, EJB ou services CDI, JPA/Hibernate, JWT, PostgreSQL."],
    ], widths=[1.5, 5.0])

    doc.add_page_break()
    add_heading(doc, "1. Introduction generale", 1)
    doc.add_paragraph(
        "SyndicPro est une application web SaaS concue pour repondre aux besoins des syndics professionnels au Maroc. "
        "Le projet vise d'abord Tanger, une ville en forte croissance immobiliere, puis une extension vers d'autres villes marocaines. "
        "L'objectif est de remplacer les fichiers Excel, les discussions WhatsApp et les documents papier par une plateforme centralisee."
    )
    add_heading(doc, "2. Problematique", 1)
    doc.add_paragraph(
        "La gestion de copropriete au Maroc reste souvent manuelle. Les appels de fonds sont prepares dans Excel, les relances sont "
        "envoyees individuellement, les paiements sont notes dans des cahiers ou fichiers separes, et les coproprietaires n'ont pas "
        "toujours une visibilite claire sur leurs charges. Cette situation provoque des retards de paiement, des erreurs de calcul, "
        "des conflits et une faible tracabilite comptable."
    )
    bullet(doc, "Comment automatiser le calcul des charges selon les lots et les quote-parts ?")
    bullet(doc, "Comment suivre les paiements et les impayes de maniere fiable ?")
    bullet(doc, "Comment donner aux coproprietaires un portail simple pour consulter et payer leurs charges ?")
    bullet(doc, "Comment garder un historique auditable des operations du syndic ?")

    add_heading(doc, "3. Pourquoi ce projet au Maroc ?", 1)
    bullet(doc, "Le nombre de residences en copropriete augmente fortement dans les grandes villes marocaines, notamment Tanger, Casablanca, Rabat et Marrakech.")
    bullet(doc, "Les syndics professionnels gerent plusieurs residences et ont besoin d'un outil multi-residences.")
    bullet(doc, "La digitalisation facilite la transparence entre syndic et coproprietaires.")
    bullet(doc, "Le paiement en ligne local, comme CMI, peut ameliorer le recouvrement des charges.")
    bullet(doc, "Le marche marocain a besoin d'une solution adaptee aux pratiques locales: francais, arabe/darija, WhatsApp, virement, cheque, especes et CMI.")

    add_heading(doc, "4. Objectifs du projet", 1)
    numbered(doc, "Concevoir une interface React moderne et responsive pour la gestion de copropriete.")
    numbered(doc, "Preparer une architecture backend JEE claire, separant presentation, services metier, DAO et base de donnees.")
    numbered(doc, "Modeliser les classes, enumerations, relations, cas d'utilisation et sequences.")
    numbered(doc, "Mettre en valeur les choix technologiques et les regles metier principales.")

    add_heading(doc, "5. Choix technologiques", 1)
    add_table(doc, ["Technologie", "Justification"], [
        ["React.js", "Permet de construire une interface dynamique, modulaire et reactive pour les tableaux de bord et formulaires."],
        ["Vite", "Outil rapide pour developpement frontend, hot reload et build optimise."],
        ["React Router", "Gestion des routes: dashboard, residences, appels, paiements, finance, documents et invitations."],
        ["CSS responsive", "Adaptation aux ecrans desktop et mobiles, importante pour les syndics et coproprietaires."],
        ["JEE/Jakarta EE", "Architecture robuste pour application d'entreprise: JAX-RS, CDI/EJB, JPA, transactions et securite."],
        ["JPA/Hibernate", "Mapping objet-relationnel pour PostgreSQL avec entites, relations et transactions."],
        ["PostgreSQL", "Base relationnelle fiable pour donnees comptables, contraintes, index et integrite referentielle."],
        ["JWT", "Authentification stateless adaptee a une SPA React et API REST."],
    ], widths=[1.6, 4.9])

    add_heading(doc, "6. Architecture backend JEE proposee", 1)
    doc.add_paragraph(
        "Le backend est concu avec une architecture JEE/Jakarta EE classique. "
        "La couche REST expose des endpoints JAX-RS. Les services CDI/EJB contiennent la logique metier et les transactions. "
        "Les DAO utilisent JPA/Hibernate pour acceder a PostgreSQL. Cette separation facilite la maintenance et respecte les principes de genie logiciel."
    )
    add_table(doc, ["Couche", "Responsabilite"], [
        ["React UI", "Affichage, navigation, formulaires et consommation de l'API REST."],
        ["JAX-RS Resources", "Endpoints REST, validation des DTO et reponses HTTP."],
        ["Services CDI/EJB", "Logique metier: appels de fonds, paiement, invitations, rapports, audit."],
        ["DAO / Repositories JPA", "Acces aux donnees via EntityManager et requetes typées."],
        ["Entities JPA", "Mapping des tables: Utilisateur, Syndicat, Lot, AppelFonds, Paiement, etc."],
        ["PostgreSQL", "Persistance, contraintes, index, transactions et coherence des donnees."],
    ], widths=[1.7, 4.8])

    add_heading(doc, "7. Captures de l'interface realisee", 1)
    add_figure(doc, SCREEN_DIR / "dashboard.png", "Figure 1 - Tableau de bord portefeuille syndic.", 6.3)
    add_figure(doc, SCREEN_DIR / "residences.png", "Figure 2 - Gestion des residences et lots.", 6.3)
    add_figure(doc, SCREEN_DIR / "appels.png", "Figure 3 - Creation d'un appel de fonds.", 6.3)
    add_figure(doc, SCREEN_DIR / "finance.png", "Figure 4 - Comptabilite banque, caisse et mouvements.", 6.3)

    add_heading(doc, "8. Diagrammes UML", 1)
    add_heading(doc, "8.1 Diagramme de classes", 2)
    doc.add_paragraph(
        "Le diagramme de classes adopte une structure UML academique: classes en compartiments, heritage des utilisateurs, "
        "composition entre organisation, residences et lots, services internes JEE, DAO et enumerations."
    )
    add_figure(doc, DIAGRAM_DIR / "diagramme_classes.png", "Figure 5 - Diagramme de classes UML au style academique.", 6.5)

    add_heading(doc, "8.2 Diagramme de cas d'utilisation", 2)
    doc.add_paragraph(
        "Le diagramme de cas d'utilisation montre les acteurs principaux: Super Admin, Syndic, Coproprietaire et Systeme automatique. "
        "Les relations include/extend representent les dependances comme authentification, notification et mise a jour des statuts."
    )
    add_figure(doc, DIAGRAM_DIR / "diagramme_use_case.png", "Figure 6 - Diagramme de cas d'utilisation.", 6.5)

    add_heading(doc, "8.3 Diagrammes de sequence", 2)
    doc.add_paragraph("Deux scenarios critiques sont detailles: creation d'un appel de fonds et paiement d'une charge coproprietaire.")
    add_figure(doc, DIAGRAM_DIR / "sequence_creer_appel.png", "Figure 7 - Sequence: creation d'un appel de fonds.", 6.5)
    add_figure(doc, DIAGRAM_DIR / "sequence_paiement.png", "Figure 8 - Sequence: paiement d'une charge.", 6.5)

    add_heading(doc, "9. Regles metier principales", 1)
    bullet(doc, "Un appel de fonds cree automatiquement une ligne par lot.")
    bullet(doc, "La repartition peut etre EGALITAIRE ou par QUOTE_PART.")
    bullet(doc, "Un paiement met a jour le statut du detail: EN_ATTENTE, PARTIEL ou PAYE.")
    bullet(doc, "Un mouvement financier est rattache soit a une banque soit a une caisse, jamais les deux.")
    bullet(doc, "Chaque operation sensible doit etre journalisee dans AuditLog.")

    add_heading(doc, "10. Endpoints REST JEE proposes", 1)
    add_table(doc, ["Endpoint", "Role"], [
        ["POST /api/auth/login", "Authentification et generation JWT."],
        ["GET /api/dashboard/portfolio", "Indicateurs multi-residences."],
        ["POST /api/residences", "Creation d'une residence."],
        ["POST /api/lots", "Creation et affectation des lots."],
        ["POST /api/appels-fonds", "Creation d'un appel et generation automatique des details."],
        ["POST /api/paiements", "Validation d'un paiement et mise a jour des statuts."],
        ["POST /api/invitations", "Generation d'un token d'invitation coproprietaire."],
        ["GET /api/reports/exercice/{id}.pdf", "Export PDF du rapport comptable."],
    ], widths=[2.5, 4.0])

    add_heading(doc, "11. Conclusion", 1)
    doc.add_paragraph(
        "SyndicPro propose une solution realiste au probleme de gestion manuelle des coproprietes marocaines. "
        "Le projet combine une interface React moderne avec une architecture backend JEE structuree. "
        "La plateforme peut ameliorer la transparence, le recouvrement, la tracabilite et la qualite de gestion des syndics au Maroc."
    )

    doc.save(OUT_DOCX)


def main():
    build_class_diagram()
    build_usecase_diagram()
    build_sequence_diagrams()
    build_docx()
    print(OUT_DOCX)


if __name__ == "__main__":
    main()
