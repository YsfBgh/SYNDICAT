from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Cm


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "outputs" / "rapport_profyle_style"
RENDERED = OUT / "rendered"
DOCX = OUT / "Rapport_PFA_SyndicPro_style_PROFYLE.docx"


def main():
    pages = sorted(RENDERED.glob("page-*.png"))
    if not pages:
        raise SystemExit("Aucune page PNG trouvee. Generez d'abord le PDF et le rendu PNG.")

    doc = Document()
    section = doc.sections[0]
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(0)
    section.bottom_margin = Cm(0)
    section.left_margin = Cm(0)
    section.right_margin = Cm(0)
    section.header_distance = Cm(0)
    section.footer_distance = Cm(0)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = None
    normal.paragraph_format.space_before = 0
    normal.paragraph_format.space_after = 0
    normal.paragraph_format.line_spacing = 1

    for page in pages:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = 0
        p.paragraph_format.space_after = 0
        p.paragraph_format.line_spacing = 1
        run = p.add_run()
        run.add_picture(str(page), width=Cm(20.55))

    doc.save(DOCX)
    print(DOCX)
    print(f"pages={len(pages)}")


if __name__ == "__main__":
    main()
