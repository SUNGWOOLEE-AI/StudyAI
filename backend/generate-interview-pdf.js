/**
 * 생기부 면접 예상 문항 (취약점 대비) PDF 생성
 * 사용: node generate-interview-pdf.js <input.json> <output.pdf>
 */
require('dotenv').config();
const PDFDocument = require('pdfkit');
const fs = require('fs');

const data = require(process.argv[2]);
const info = data.student_basic_info;
const sections = data.sections;
const OUTPUT = process.argv[3];

const doc = new PDFDocument({ size: 'A4', margin: 0, autoFirstPage: true, bufferPages: true });
doc.pipe(fs.createWriteStream(OUTPUT));

// ── 폰트 ──
const FONT_REG = 'C:/Windows/Fonts/malgun.ttf';
const FONT_BOLD = 'C:/Windows/Fonts/malgunbd.ttf';
if (fs.existsSync(FONT_BOLD)) { doc.registerFont('R', FONT_REG); doc.registerFont('B', FONT_BOLD); }
else { doc.registerFont('R', 'Helvetica'); doc.registerFont('B', 'Helvetica-Bold'); }

// ── 레이아웃 ──
const PW = doc.page.width, PH = doc.page.height;
const ML = 36, MR = 36, CW = PW - ML - MR;
const BOTTOM = PH - 45;
let curY = 14;

const C = {
  primary: '#0891b2', primaryDark: '#0e7490', primaryLight: '#e0f7fa',
  red: '#b91c1c', redBg: '#fef2f2', green: '#15803d', greenBg: '#f0fdf4',
  gray: '#374151', grayBg: '#f3f4f6', border: '#d1d5db', dimmed: '#9ca3af',
  white: '#ffffff', black: '#111827', amber: '#b45309', amberBg: '#fffbeb',
};

function fillRect(x, y, w, h, color) { doc.save().rect(x, y, w, h).fill(color).restore(); }
function strokeRect(x, y, w, h, color, lw = 0.5) { doc.save().lineWidth(lw).rect(x, y, w, h).stroke(color).restore(); }
function hLine(x, y, w, color = C.border, lw = 0.5) { doc.save().lineWidth(lw).moveTo(x, y).lineTo(x + w, y).stroke(color).restore(); }
function textH(text, width, fontSize, lineGap = 3, bold = false) { doc.font(bold ? 'B' : 'R').fontSize(fontSize); return doc.heightOfString(text || '', { width, lineGap }); }

function topBar() { fillRect(0, 0, PW, 5, C.primary); curY = 14; }
function newPage() { doc.addPage(); topBar(); }
function ensureSpace(needed) { if (curY + needed > BOTTOM) { newPage(); return true; } return false; }

function footer(pageNum, total) {
  hLine(ML, PH - 32, CW, C.border);
  doc.font('R').fontSize(7).fill(C.dimmed)
    .text(`${pageNum} / ${total}  |  입시X AI 면접 예상 문항  |  ${info.name} 학생  |  ${info.school}`,
      ML, PH - 26, { width: CW, align: 'right', lineBreak: false });
}

function sectionBar(label) {
  ensureSpace(40);
  fillRect(ML, curY, CW, 24, C.primary);
  doc.font('B').fontSize(11).fill(C.white).text(label, ML + 12, curY + 5, { lineBreak: false, width: CW - 24 });
  curY += 32;
}

// 문항 카드
function questionCard(n, item) {
  const q = item.question || '';
  const wl = item.weakness_link || '';
  const hint = item.prep_hint || '';
  const tag = item.category_tag || '';

  const PAD = 10;
  const QW = CW - PAD * 2 - 26; // 번호 배지 폭 고려
  const qH = textH(q, QW, 10, 3, true);
  const wlH = wl ? textH(`취약 연계  ${wl}`, CW - PAD * 2 - 12, 8.5) : 0;
  const hintH = hint ? textH(`답변 포인트  ${hint}`, CW - PAD * 2 - 12, 8.5) : 0;
  const cardH = PAD + qH + 8 + (wl ? wlH + 10 : 0) + (hint ? hintH + 10 : 0) + PAD - 4;

  ensureSpace(cardH + 8);

  const y0 = curY;
  fillRect(ML, curY, CW, cardH, C.white);
  strokeRect(ML, curY, CW, cardH, C.border, 0.5);
  fillRect(ML, curY, 3, cardH, C.primary);

  // 번호 배지
  const bx = ML + PAD, by = curY + PAD;
  fillRect(bx, by, 22, 16, C.primary);
  doc.font('B').fontSize(9).fill(C.white).text(String(n), bx, by + 3, { width: 22, align: 'center', lineBreak: false });
  // 카테고리 태그
  if (tag) {
    doc.font('B').fontSize(7).fill(C.primaryDark).text(tag, bx + 28, by - 8, { lineBreak: false });
  }

  // 질문
  doc.font('B').fontSize(10).fill(C.black).text(q, bx + 28, by, { width: QW, lineGap: 3 });
  curY = by + qH + 8;

  // 취약 연계
  if (wl) {
    fillRect(ML + PAD, curY, CW - PAD * 2, wlH + 8, C.redBg);
    fillRect(ML + PAD, curY, 2.5, wlH + 8, C.red);
    doc.font('B').fontSize(8.5).fill(C.red).text('취약 연계  ', ML + PAD + 6, curY + 4, { continued: true, lineBreak: false })
      .font('R').fill(C.gray).text(wl, { width: CW - PAD * 2 - 12, lineGap: 2 });
    curY += wlH + 12;
  }
  // 답변 포인트
  if (hint) {
    fillRect(ML + PAD, curY, CW - PAD * 2, hintH + 8, C.greenBg);
    fillRect(ML + PAD, curY, 2.5, hintH + 8, C.green);
    doc.font('B').fontSize(8.5).fill(C.green).text('답변 포인트  ', ML + PAD + 6, curY + 4, { continued: true, lineBreak: false })
      .font('R').fill(C.gray).text(hint, { width: CW - PAD * 2 - 12, lineGap: 2 });
    curY += hintH + 12;
  }

  curY = y0 + cardH + 8;
}

// ════════════════════════════════════════════════════════
// PAGE 1: 커버 + 안내
// ════════════════════════════════════════════════════════
topBar();

fillRect(ML, curY, CW, 50, C.primaryLight);
strokeRect(ML, curY, CW, 50, C.primary, 0.8);
doc.font('B').fontSize(20).fill(C.primary).text('생기부 면접 예상 문항', ML + 16, curY + 8, { lineBreak: false });
doc.font('R').fontSize(9).fill(C.primaryDark).text('취약점 대비 50문항  ·  입시X AI 분석 시스템 v3.0', ML + 16, curY + 34, { lineBreak: false });
doc.font('R').fontSize(8).fill(C.dimmed).text(new Date().toLocaleDateString('ko-KR'), ML + CW - 85, curY + 36, { lineBreak: false });
curY += 58;

// 학생 정보
fillRect(ML, curY, CW, 40, C.grayBg);
strokeRect(ML, curY, CW, 40, C.border);
doc.font('B').fontSize(14).fill(C.black).text(`${info.name} 학생`, ML + 14, curY + 8, { lineBreak: false });
doc.font('R').fontSize(8).fill(C.dimmed).text(`${info.school}  ·  ${info.grade_info}  ·  희망: ${info.aspiration || '-'}`, ML + 14, curY + 26, { lineBreak: false });
curY += 48;

// 안내문
if (data.intro) {
  const introH = textH(data.intro, CW - 24, 9);
  fillRect(ML, curY, CW, introH + 20, C.amberBg);
  strokeRect(ML, curY, CW, introH + 20, '#fcd34d', 0.5);
  fillRect(ML, curY, 3, introH + 20, C.amber);
  doc.font('R').fontSize(9).fill(C.gray).text(data.intro, ML + 14, curY + 10, { width: CW - 24, lineGap: 3 });
  curY += introH + 28;
}

// ── 섹션 + 문항 ──
let qno = 0;
sections.forEach(sec => {
  sectionBar(sec.title);
  sec.questions.forEach(item => { qno += 1; questionCard(qno, item); });
});

// ── 푸터 스탬프 ──
const range = doc.bufferedPageRange();
for (let p = 0; p < range.count; p++) { doc.switchToPage(range.start + p); footer(p + 1, range.count); }
doc.flushPages();
doc.end();
doc.on('end', () => console.log(`✅ 완료: ${OUTPUT} (총 ${qno}문항)`));
