// Exports: Markdown -> Word (Track 3 layout), slide JSON -> PowerPoint.
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType,
  ShadingType, BorderStyle, Header, Footer, PageNumber, AlignmentType, ImageRun, PageBreak,
} from 'docx';
import pptxgen from 'pptxgenjs';
import { marked } from 'marked';

const LABELS = {
  en: { safety: '⚠ SAFETY  ', tip: 'TIP  ', asset: '📷 Real photo or screenshot needed: ', illu: '🖉 Illustration: ', aiCap: 'Schematic illustration (AI)', teacher: 'TEACHER SECTION: do not hand out to students', page: 'Page', of: 'of', week: 'Week', photo: '📷 Real photo needed:\n', illuSlide: '🖉 Illustration:\n' },
  nl: { safety: '⚠ VEILIGHEID  ', tip: 'TIP  ', asset: '📷 Echte foto of screenshot nodig: ', illu: '🖉 Illustratie: ', aiCap: 'Schematische illustratie (AI)', teacher: 'DOCENTENDEEL: niet uitdelen aan studenten', page: 'Pagina', of: 'van', week: 'Week', photo: '📷 Echte foto nodig:\n', illuSlide: '🖉 Illustratie:\n' },
};
const FULL = { size: 100, type: WidthType.PERCENTAGE };
const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = { top: NONE, bottom: NONE, left: NONE, right: NONE };

function decode(s) {
  return String(s).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

// Inline Markdown: **bold**, `code`, [REVIEW: ...] highlighted, links reduced to text.
function runs(text, base = {}) {
  const t = decode(text).replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, '$1');
  const parts = t.split(/(\*\*[^*]+\*\*|`[^`]+`|\[REVIEW:[^\]]*\])/g).filter(Boolean);
  return parts.map((p) => {
    if (p.startsWith('**')) return new TextRun({ ...base, text: p.slice(2, -2), bold: true });
    if (p.startsWith('`')) return new TextRun({ ...base, text: p.slice(1, -1), font: 'Consolas' });
    if (p.startsWith('[REVIEW:')) return new TextRun({ ...base, text: `⚠ ${p.slice(1, -1)}`, highlight: 'yellow', bold: true });
    return new TextRun({ ...base, text: p });
  });
}

function box(children, { fill, borderColor, borderSize = 0 }) {
  const b = borderSize ? { style: BorderStyle.SINGLE, size: borderSize, color: borderColor } : NONE;
  return new Table({
    width: FULL,
    rows: [new TableRow({ children: [new TableCell({
      children,
      shading: fill ? { type: ShadingType.CLEAR, color: 'auto', fill } : undefined,
      borders: { top: b, bottom: b, left: b, right: b },
      margins: { top: 120, bottom: 120, left: 160, right: 160 },
    })] })],
  });
}

function spacer() { return new Paragraph({ text: '', spacing: { after: 80 } }); }

function blocksFromMarkdown(md, ctx) {
  const out = [];
  const c = ctx.identity.colors;
  for (const tok of marked.lexer(md)) {
    if (tok.type === 'heading') {
      out.push(new Paragraph({ heading: tok.depth === 1 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2, children: runs(tok.text) }));
    } else if (tok.type === 'paragraph') {
      const txt = decode(tok.text).trim();
      const asset = txt.match(/^\[VERIFIED_ASSET:\s*([^|\]]+)\|?\s*(?:Bijschrift:|Caption:)?\s*([^\]]*)\]$/);
      const ai = txt.match(/^\[AI_IMAGE:\s*([^\]]+)\]$/);
      if (asset) {
        out.push(box([
          new Paragraph({ children: [new TextRun({ text: `${ctx.L.asset}${asset[1].trim()}`, bold: true, color: c.primary })] }),
          new Paragraph({ children: [new TextRun({ text: asset[2].trim(), italics: true, size: 20 })] }),
        ], { fill: c.base, borderColor: c.secondary, borderSize: 6 }), spacer());
      } else if (ai) {
        const img = ctx.images[`img-${ctx.aiIndex++}`];
        if (img?.base64) {
          out.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ type: img.mime.includes('jpeg') ? 'jpg' : 'png', data: Buffer.from(img.base64, 'base64'), transformation: { width: 480, height: 270 } })] }));
          out.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: ctx.L.aiCap, size: 18, color: c.secondary })] }));
        } else {
          out.push(box([new Paragraph({ children: [new TextRun({ text: `${ctx.L.illu}${ai[1].trim()}`, color: c.secondary, size: 20 })] })], { fill: c.surface }), spacer());
        }
      } else {
        out.push(new Paragraph({ children: runs(tok.text), spacing: { after: 120 } }));
      }
    } else if (tok.type === 'list') {
      tok.items.forEach((it, i) => {
        const prefix = tok.ordered ? `${(Number(tok.start) || 1) + i}. ` : '• ';
        out.push(new Paragraph({ indent: { left: 360, hanging: 260 }, spacing: { after: 60 }, children: [new TextRun({ text: prefix }), ...runs(it.text)] }));
      });
    } else if (tok.type === 'blockquote') {
      const txt = decode(tok.text).trim();
      const isSafety = /^\[!SAFETY\]/i.test(txt);
      const isTip = /^\[!TIP\]/i.test(txt);
      const body = txt.replace(/^\[!(SAFETY|TIP)\]\s*/i, '');
      if (isSafety) {
        out.push(box([new Paragraph({ children: [new TextRun({ text: ctx.L.safety, bold: true, color: c.safety }), ...runs(body)] })], { fill: c.base, borderColor: c.safety, borderSize: 18 }), spacer());
      } else {
        out.push(box([new Paragraph({ children: [new TextRun({ text: isTip ? ctx.L.tip : '', bold: true, color: c.primary }), ...runs(body)] })], { fill: c.surface }), spacer());
      }
    } else if (tok.type === 'table') {
      const head = new TableRow({ tableHeader: true, children: tok.header.map((h) => new TableCell({ shading: { type: ShadingType.CLEAR, color: 'auto', fill: c.primary }, children: [new Paragraph({ children: runs(h.text, { color: 'FFFFFF', bold: true }) })] })) });
      const rows = tok.rows.map((r) => new TableRow({ children: r.map((cell) => new TableCell({ children: [new Paragraph({ children: runs(cell.text) })] })) }));
      out.push(new Table({ width: FULL, rows: [head, ...rows] }), spacer());
    } else if (tok.type === 'code') {
      out.push(box([new Paragraph({ children: [new TextRun({ text: tok.text, font: 'Consolas', size: 18 })] })], { fill: c.surface }));
    }
  }
  return out;
}

export async function toDocx({ doc, images = {}, identity, docType, week, title, language = 'en' }) {
  const L = LABELS[language] || LABELS.en;
  const c = identity.colors;
  const [student, docent] = String(doc).split(/^---DOCENT---\s*$/m);
  const ctx = { identity, images, aiIndex: 0, L };
  const children = blocksFromMarkdown(student, ctx);
  if (docent) {
    children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(box([new Paragraph({ children: [new TextRun({ text: L.teacher, bold: true, color: 'FFFFFF' })] })], { fill: c.secondary }), spacer());
    children.push(...blocksFromMarkdown(docent, ctx));
  }
  const headerBar = new Table({
    width: FULL,
    rows: [new TableRow({ children: [new TableCell({
      shading: { type: ShadingType.CLEAR, color: 'auto', fill: c.primary },
      borders: NO_BORDERS,
      margins: { top: 80, bottom: 80, left: 160, right: 160 },
      children: [new Paragraph({ children: [new TextRun({ text: `${identity.institution}  |  ${identity.module}  |  ${docType}  |  ${L.week} ${week}`, color: 'FFFFFF', bold: true, size: 18 })] })],
    })] })],
  });
  const date = new Date().toLocaleDateString(language === 'nl' ? 'nl-NL' : 'en-GB');
  const document = new Document({
    creator: 'Courseware Studio',
    title: title || docType,
    styles: {
      default: { document: { run: { font: identity.font, size: identity.sizes.body * 2 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: identity.sizes.title * 2, bold: true, color: c.primary, font: identity.font }, paragraph: { spacing: { before: 120, after: 160 } } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: identity.sizes.subheading * 2, bold: true, color: c.primary, font: identity.font }, paragraph: { spacing: { before: 240, after: 100 } } },
      ],
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134, header: 400, footer: 400 } } },
      headers: { default: new Header({ children: [headerBar] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ size: identity.sizes.headerFooter * 2, color: c.secondary, children: [`${docType}  ·  v0.1  ·  ${date}  ·  ${L.page} `, PageNumber.CURRENT, ` ${L.of} `, PageNumber.TOTAL_PAGES] })] })] }) },
      children,
    }],
  });
  return Packer.toBuffer(document);
}

export async function toPptx({ doc, images = {}, identity, week, language = 'en' }) {
  const L = LABELS[language] || LABELS.en;
  const c = identity.colors;
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.defineSlideMaster({
    title: 'MASTER',
    background: { color: c.base },
    objects: [
      { rect: { x: 0, y: 0, w: '100%', h: 0.55, fill: { color: c.primary } } },
      { text: { text: `${identity.institution}  |  ${identity.module}  |  Week ${week}`, options: { x: 0.4, y: 0.08, w: 9, h: 0.4, color: 'FFFFFF', fontSize: 12, fontFace: identity.font, bold: true } } },
    ],
    slideNumber: { x: 12.5, y: 7.0, color: c.secondary, fontSize: 10 },
  });

  const t = pptx.addSlide({ masterName: 'MASTER' });
  t.addText(doc.title || 'Presentation', { x: 0.8, y: 2.4, w: 11.7, h: 1.2, fontSize: 36, bold: true, color: c.primary, fontFace: identity.font });
  t.addText(doc.subtitle || `Week ${week}`, { x: 0.8, y: 3.6, w: 11.7, h: 0.6, fontSize: 18, color: c.secondary, fontFace: identity.font });

  (doc.slides || []).forEach((s, i) => {
    const sl = pptx.addSlide({ masterName: 'MASTER' });
    sl.addText(s.title || '', { x: 0.6, y: 0.8, w: 12, h: 0.8, fontSize: 28, bold: true, color: c.primary, fontFace: identity.font });
    const hasVisual = !!s.visual;
    const bw = hasVisual ? 6.4 : 12;
    const bullets = (s.bullets || []).map((b) => ({ text: b, options: { bullet: true, breakLine: true } }));
    if (bullets.length) sl.addText(bullets, { x: 0.6, y: 1.8, w: bw, h: 4.2, fontSize: 20, color: '222222', fontFace: identity.font, valign: 'top', paraSpaceAfter: 8 });
    if (hasVisual) {
      const img = images[`slide-${i}`];
      if (img?.base64) {
        sl.addImage({ data: `data:${img.mime};base64,${img.base64}`, x: 7.3, y: 1.8, w: 5.5, h: 3.1 });
      } else {
        const label = s.visual.startsWith('VERIFIED_ASSET:') ? `${L.photo}${s.visual.slice(15).trim()}` : `${L.illuSlide}${s.visual.replace(/^AI_IMAGE:\s*/, '')}`;
        sl.addText(label, { x: 7.3, y: 1.8, w: 5.5, h: 3.1, fontSize: 13, color: c.secondary, fill: { color: c.surface }, align: 'center', valign: 'middle', fontFace: identity.font, line: { color: c.secondary, dashType: 'dash', width: 1 } });
      }
    }
    if (s.safety) {
      sl.addText(`⚠ ${s.safety}`, { x: 0.6, y: 6.2, w: 12, h: 0.6, fontSize: 16, bold: true, color: c.safety, fontFace: identity.font, line: { color: c.safety, width: 2 } });
    }
    if (s.notes) sl.addNotes(s.notes);
  });
  return pptx.write({ outputType: 'nodebuffer' });
}
