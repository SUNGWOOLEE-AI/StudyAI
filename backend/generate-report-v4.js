/**
 * 생기부 분석 리포트 v4 — 2022 개정 학종 공통 평가요소(학업역량·진로역량·공동체역량 3요소 10항목) 기반
 * 사용: node generate-report-v4.js <input.json> <output.pdf>
 */
require('dotenv').config();
const PDFDocument = require('pdfkit');
const fs = require('fs');

const data = require(process.argv[2]);
const info = data.student_basic_info;
const subjects = data.subjects;
const OUTPUT = process.argv[3];

const doc = new PDFDocument({ size: 'A4', margin: 0, autoFirstPage: true, bufferPages: true });
doc.pipe(fs.createWriteStream(OUTPUT));

const FONT_REG = 'C:/Windows/Fonts/malgun.ttf';
const FONT_BOLD = 'C:/Windows/Fonts/malgunbd.ttf';
if (fs.existsSync(FONT_BOLD)) { doc.registerFont('R', FONT_REG); doc.registerFont('B', FONT_BOLD); }
else { doc.registerFont('R', 'Helvetica'); doc.registerFont('B', 'Helvetica-Bold'); }

const PW = doc.page.width, PH = doc.page.height;
const ML = 36, MR = 36, CW = PW - ML - MR;
const BOTTOM = PH - 45;
let curY = 14;

const C = {
  primary: '#0891b2', primaryDark: '#0e7490', primaryLight: '#e0f7fa',
  blue: '#1d4ed8', blueBg: '#dbeafe', red: '#b91c1c', redBg: '#fee2e2',
  green: '#15803d', greenBg: '#ecfdf5', orange: '#b45309', orangeBg: '#fffbeb',
  purple: '#7c3aed', purpleBg: '#f5f3ff',
  gray: '#374151', grayBg: '#f3f4f6', border: '#d1d5db', dimmed: '#9ca3af',
  white: '#ffffff', black: '#111827',
};
// 3대 평가요소 색상
const COMP_COLOR = { '학업역량': '#0891b2', '진로역량': '#7c3aed', '공동체역량': '#15803d' };
const COMP_BG = { '학업역량': '#e0f7fa', '진로역량': '#f5f3ff', '공동체역량': '#ecfdf5' };
const COMP_KEYS = ['학업역량', '진로역량', '공동체역량'];

function fillRect(x, y, w, h, color) { doc.save().rect(x, y, w, h).fill(color).restore(); }
function strokeRect(x, y, w, h, color, lw = 0.5) { doc.save().lineWidth(lw).rect(x, y, w, h).stroke(color).restore(); }
function hLine(x, y, w, color = C.border, lw = 0.5) { doc.save().lineWidth(lw).moveTo(x, y).lineTo(x + w, y).stroke(color).restore(); }
function textH(text, width, fontSize, lineGap = 3, bold = false) { doc.font(bold ? 'B' : 'R').fontSize(fontSize); return doc.heightOfString(text || '', { width, lineGap }); }
function scoreColor(s) { if (s >= 88) return C.green; if (s >= 83) return C.primary; if (s >= 75) return C.orange; return C.red; }

function topBar() { fillRect(0, 0, PW, 5, C.primary); curY = 14; }
function newPage() { doc.addPage(); topBar(); }
function ensureSpace(needed) { if (curY + needed > BOTTOM) { newPage(); return true; } return false; }
function footer(pageNum, total) {
  hLine(ML, PH - 32, CW, C.border);
  doc.font('R').fontSize(7).fill(C.dimmed)
    .text(`${pageNum} / ${total}  |  입시X AI 생기부 분석 리포트 (학종 공통 평가요소 기반)  |  ${info.name} 학생`,
      ML, PH - 26, { width: CW, align: 'right', lineBreak: false });
}
function sectionBar(label, sub) {
  ensureSpace(40);
  fillRect(ML, curY, 4, 16, C.primary);
  doc.font('B').fontSize(11).fill(C.black).text(label, ML + 10, curY + 1, { lineBreak: false });
  if (sub) doc.font('R').fontSize(7.5).fill(C.dimmed).text(`— ${sub}`, ML + 10 + doc.font('B').fontSize(11).widthOfString(label) + 12, curY + 4, { lineBreak: false });
  curY += 22;
}
function textBlock(text, bgColor, textColor, fontSize, padding = 10, borderColor = null, accentColor = null) {
  const h = textH(text, CW - padding * 2, fontSize);
  const boxH = h + padding * 2;
  ensureSpace(boxH + 6);
  fillRect(ML, curY, CW, boxH, bgColor);
  if (borderColor) strokeRect(ML, curY, CW, boxH, borderColor, 0.5);
  if (accentColor) fillRect(ML, curY, 3, boxH, accentColor);
  doc.font('R').fontSize(fontSize).fill(textColor).text(text, ML + padding + (accentColor ? 4 : 0), curY + padding, { width: CW - padding * 2 - (accentColor ? 4 : 0), lineGap: 3 });
  curY += boxH + 6;
}
function bulletBlock(bullets, bgColor, textColor, borderColor, label) {
  if (!bullets || bullets.length === 0) return;
  const PAD = 10, LABEL_H = 18;
  let contentH = LABEL_H;
  bullets.forEach(b => { contentH += textH(`• ${b}`, CW - PAD * 2, 8.5) + 4; });
  const boxH = contentH + PAD;
  ensureSpace(boxH + 8);
  fillRect(ML, curY, CW, boxH, bgColor);
  strokeRect(ML, curY, CW, boxH, borderColor, 0.5);
  fillRect(ML + 8, curY + 8, doc.font('B').fontSize(8).widthOfString(label) + 16, 14, borderColor);
  doc.font('B').fontSize(8).fill(C.white).text(label, ML + 16, curY + 11, { lineBreak: false });
  curY += LABEL_H + PAD;
  bullets.forEach(b => {
    const bH = textH(`• ${b}`, CW - PAD * 2, 8.5);
    doc.font('R').fontSize(8.5).fill(textColor).text(`• ${b}`, ML + PAD, curY, { width: CW - PAD * 2, lineGap: 3 });
    curY += bH + 4;
  });
  curY += 6;
}

// 역량 바(3요소용, 색상 지정)
function competencyBar(label, score, color) {
  const BAR_H = 13, LABEL_W = 64, BAR_W = CW - LABEL_W - 52;
  doc.font('B').fontSize(8.5).fill(C.gray).text(label, ML + 8, curY + 2, { lineBreak: false, width: LABEL_W });
  fillRect(ML + LABEL_W + 8, curY, BAR_W, BAR_H, C.border);
  const filled = Math.round((score / 100) * BAR_W);
  fillRect(ML + LABEL_W + 8, curY, filled, BAR_H, color);
  doc.font('B').fontSize(7.5).fill(C.white).text(`${score}`, ML + LABEL_W + 8 + Math.max(filled - 22, 2), curY + 2.5, { lineBreak: false });
  doc.font('R').fontSize(8).fill(C.dimmed).text(`/ 100`, ML + LABEL_W + 8 + BAR_W + 4, curY + 2.5, { lineBreak: false });
  curY += BAR_H + 5;
}

// ── PAGE 1: 커버 ──
topBar();
fillRect(ML, curY, CW, 52, C.primaryLight);
strokeRect(ML, curY, CW, 52, C.primary, 0.8);
doc.font('B').fontSize(21).fill(C.primary).text('생기부 분석 리포트', ML + 16, curY + 7, { lineBreak: false });
doc.font('R').fontSize(8.5).fill(C.primaryDark).text('학종 공통 평가요소(학업역량·진로역량·공동체역량) 기반  ·  v4.0', ML + 16, curY + 33, { lineBreak: false });
doc.font('R').fontSize(8).fill(C.dimmed).text(new Date().toLocaleDateString('ko-KR'), ML + CW - 85, curY + 35, { lineBreak: false });
curY += 60;

// 기본정보
fillRect(ML, curY, CW, 60, C.grayBg);
strokeRect(ML, curY, CW, 60, C.border);
doc.font('B').fontSize(15).fill(C.black).text(`${info.name} 학생`, ML + 14, curY + 9, { lineBreak: false });
doc.font('R').fontSize(8).fill(C.primaryDark).text(`희망: ${data.aspiration || '-'}`, ML + 14 + doc.font('B').fontSize(15).widthOfString(`${info.name} 학생`) + 12, curY + 14, { lineBreak: false });
const LBL_W = 56;
const rows = [
  ['학교', info.school || '-', ML + 14, curY + 30],
  ['학년/반/번', info.grade_info || '-', ML + 14, curY + 44],
  ['교육과정', info.curriculum || '-', ML + CW / 2, curY + 30],
  ['출결', info.attendance_summary || '-', ML + CW / 2, curY + 44],
];
rows.forEach(([lbl, val, x, y]) => {
  doc.font('R').fontSize(7.5).fill(C.dimmed).text(lbl, x, y, { lineBreak: false, width: LBL_W });
  doc.font('B').fontSize(8).fill(C.black).text(val, x + LBL_W, y, { lineBreak: false, width: CW / 2 - LBL_W - 8 });
});
curY += 68;

// 종합 총평
sectionBar('📋 종합 총평');
textBlock(data.overall_summary || '-', C.white, C.gray, 9, 12, C.border, C.primary);

// ── 3대 평가요소 프레임워크 패널 ──
sectionBar('🎯 학종 공통 평가요소 종합', '2022 개정 · 3요소 10항목');
const cc = data.core_competencies || {};
COMP_KEYS.forEach(reqKey => {
  const req = cc[reqKey] || {};
  const color = COMP_COLOR[reqKey], bg = COMP_BG[reqKey];
  const subEntries = Object.entries(req.sub || {});
  const commentH = req.comment ? textH(req.comment, CW - 24, 8) : 0;
  // 헤더 높이 + 서브항목 바 + 코멘트
  const headH = 22;
  const subH = subEntries.length * 16;
  const blockH = headH + subH + (req.comment ? commentH + 12 : 6) + 6;
  ensureSpace(blockH + 6);
  const y0 = curY;
  fillRect(ML, curY, CW, headH, color);
  doc.font('B').fontSize(11).fill(C.white).text(reqKey, ML + 12, curY + 4, { lineBreak: false });
  doc.font('B').fontSize(13).fill(C.white).text(`${req.score ?? '-'}`, ML + CW - 60, curY + 3, { lineBreak: false });
  doc.font('R').fontSize(8).fill(C.white).text('/ 100', ML + CW - 32, curY + 7, { lineBreak: false });
  curY += headH;
  fillRect(ML, curY, CW, subH + (req.comment ? commentH + 12 : 6), bg);
  strokeRect(ML, curY, CW, subH + (req.comment ? commentH + 12 : 6), color, 0.4);
  curY += 4;
  // 서브항목 미니바
  subEntries.forEach(([k, v]) => {
    const LW = 130, BW = CW - LW - 60;
    doc.font('R').fontSize(8).fill(C.gray).text(k, ML + 10, curY + 1, { lineBreak: false, width: LW });
    fillRect(ML + LW, curY + 1, BW, 9, '#ffffff');
    strokeRect(ML + LW, curY + 1, BW, 9, C.border, 0.3);
    fillRect(ML + LW, curY + 1, Math.round((v / 100) * BW), 9, color);
    doc.font('B').fontSize(7.5).fill(C.gray).text(`${v}`, ML + LW + BW + 6, curY + 1.5, { lineBreak: false });
    curY += 16;
  });
  if (req.comment) {
    curY += 2;
    doc.font('R').fontSize(8).fill(C.gray).text(req.comment, ML + 10, curY, { width: CW - 24, lineGap: 2 });
    curY += commentH + 8;
  } else { curY += 2; }
  curY = y0 + blockH;
  curY += 4;
});

// ── 정량 성적(내신 등급) 분석 ──
if (data.academic_record) {
  const ar = data.academic_record;
  sectionBar('📈 정량 성적(내신) 분석', '학업성취도 근거');
  if (ar.summary) textBlock(ar.summary, C.orangeBg, C.gray, 8.5, 9, '#fcd34d', C.orange);
  if (ar.by_year && ar.by_year.length) {
    const cols = [{ l: '학년', w: 40 }, { l: '주요교과 성취/등급', w: 150 }, { l: '추이', w: 70 }, { l: '비고', w: CW - 40 - 150 - 70 }];
    ensureSpace(20 + ar.by_year.length * 26);
    fillRect(ML, curY, CW, 18, C.gray);
    let tx = ML;
    cols.forEach(c => { doc.font('B').fontSize(7.5).fill(C.white).text(c.l, tx + 5, curY + 5, { lineBreak: false, width: c.w - 8 }); tx += c.w; });
    curY += 18;
    ar.by_year.forEach((r, i) => {
      const cells = [`${r.year}학년`, r.grades || '-', r.trend || '-', r.note || ''];
      const rowH = Math.max(24, textH(cells[3], cols[3].w - 8, 7.5) + 10, textH(cells[1], cols[1].w - 8, 7.5) + 10);
      ensureSpace(rowH);
      fillRect(ML, curY, CW, rowH, i % 2 ? C.grayBg : C.white);
      hLine(ML, curY, CW, C.border, 0.3);
      tx = ML;
      cells.forEach((val, ci) => {
        doc.font(ci === 0 ? 'B' : 'R').fontSize(7.5).fill(ci === 0 ? C.black : C.gray).text(val, tx + 5, curY + 5, { width: cols[ci].w - 8, lineGap: 2 });
        tx += cols[ci].w;
      });
      curY += rowH;
    });
    strokeRect(ML, curY - (ar.by_year.length * 24) , CW, 0, C.border, 0); // no-op keep
    curY += 8;
  }
}

// ── 리스크 신호 ──
if (data.risk_flags && data.risk_flags.length) {
  sectionBar('⚠️ 리스크 신호 · 확인 필요', '면접·서류 대비');
  data.risk_flags.forEach(rf => {
    const sevColor = rf.severity === '높음' ? C.red : rf.severity === '중간' ? C.orange : C.dimmed;
    const t = `[${rf.severity || '참고'}] ${rf.flag} — ${rf.detail}`;
    const h = textH(t, CW - 24, 8.5);
    ensureSpace(h + 16);
    fillRect(ML, curY, CW, h + 12, C.redBg);
    fillRect(ML, curY, 3, h + 12, sevColor);
    doc.font('R').fontSize(8.5).fill(C.gray).text(t, ML + 12, curY + 6, { width: CW - 24, lineGap: 2 });
    curY += h + 16;
  });
}

// ── 항목별 요약표 (3요소 + 반영여부 + 서사) ──
sectionBar('📊 항목별 평가요소 점수 요약');
const COL = [
  { l: '항목', w: 168 }, { l: '반영', w: 32 }, { l: '총점', w: 32 },
  { l: '학업', w: 40 }, { l: '진로', w: 40 }, { l: '공동체', w: 44 }, { l: '세특 서사', w: CW - 168 - 32 - 32 - 40 - 40 - 44 },
];
const HDR_H = 18, ROW_H = 20;
ensureSpace(HDR_H + subjects.length * ROW_H + 8);
fillRect(ML, curY, CW, HDR_H, C.primary);
let tx = ML;
COL.forEach(c => { doc.font('B').fontSize(7.5).fill(C.white).text(c.l, tx + 4, curY + 5, { lineBreak: false, width: c.w - 6 }); tx += c.w; });
curY += HDR_H;
const startTableY = curY;
subjects.forEach((s, i) => {
  ensureSpace(ROW_H);
  fillRect(ML, curY, CW, ROW_H, i % 2 ? C.grayBg : C.white);
  hLine(ML, curY, CW, C.border, 0.3);
  const cs = s.competency_scores || {};
  const refl = s.dae_ip_reflected === false ? '△' : '○';
  const vals = [s.subject_name, refl, String(s.overall_score ?? '-'), String(cs['학업역량'] ?? '-'), String(cs['진로역량'] ?? '-'), String(cs['공동체역량'] ?? '-'), s.narrative_quality || '-'];
  tx = ML;
  vals.forEach((val, ci) => {
    let color = C.gray;
    if (ci === 0) color = C.black;
    else if (ci === 1) color = s.dae_ip_reflected === false ? C.orange : C.green;
    else if (ci === 2) color = scoreColor(Number(val));
    const opt = ci === 0
      ? { lineBreak: false, width: COL[ci].w - 6, height: 11, ellipsis: true }
      : { lineBreak: false, width: COL[ci].w - 6 };
    doc.font(ci <= 2 ? 'B' : 'R').fontSize(ci === 0 ? 7.5 : 8).fill(color).text(val, tx + 4, curY + 6, opt);
    tx += COL[ci].w;
  });
  curY += ROW_H;
});
strokeRect(ML, startTableY - HDR_H, CW, HDR_H + subjects.length * ROW_H, C.border, 0.5);
curY += 6;
doc.font('R').fontSize(7).fill(C.dimmed).text('※ 반영: ○=대입 반영 / △=대입 미반영(맥락 보조). 세특 서사: 동기-과정-심화-성찰 서술의 질.', ML, curY, { lineBreak: false });
curY += 12;

// ── 항목별 상세 ──
subjects.forEach((subj) => {
  newPage();
  const cs = subj.competency_scores || {};
  // 헤더
  fillRect(ML, curY, CW, 40, C.primaryLight);
  strokeRect(ML, curY, CW, 40, C.primary, 1);
  fillRect(ML, curY, 6, 40, C.primary);
  doc.font('B').fontSize(13).fill(C.primaryDark).text(subj.subject_name, ML + 14, curY + 7, { width: CW - 170, lineGap: 1 });
  const sc = scoreColor(subj.overall_score);
  doc.font('B').fontSize(19).fill(sc).text(`${subj.overall_score}`, ML + CW - 78, curY + 6, { lineBreak: false });
  doc.font('R').fontSize(8).fill(C.dimmed).text('/ 100', ML + CW - 40, curY + 20, { lineBreak: false });
  // 반영/서사 배지
  const badge = subj.dae_ip_reflected === false ? '대입 미반영' : '대입 반영';
  const bColor = subj.dae_ip_reflected === false ? C.orange : C.green;
  doc.font('B').fontSize(7).fill(C.white);
  const bw = doc.widthOfString(badge) + 12;
  fillRect(ML + 14, curY + 28, bw, 11, bColor);
  doc.text(badge, ML + 20, curY + 30, { lineBreak: false });
  if (subj.narrative_quality) {
    const nb = `세특 서사: ${subj.narrative_quality}`;
    const nbw = doc.font('B').fontSize(7).widthOfString(nb) + 12;
    fillRect(ML + 14 + bw + 6, curY + 28, nbw, 11, C.purple);
    doc.font('B').fontSize(7).fill(C.white).text(nb, ML + 14 + bw + 12, curY + 30, { lineBreak: false });
  }
  curY += 48;

  sectionBar('📊 평가요소 점수 (학업 · 진로 · 공동체)');
  COMP_KEYS.forEach(k => competencyBar(k, cs[k] ?? 0, COMP_COLOR[k]));
  curY += 4;

  ensureSpace(60);
  sectionBar('📝 항목 총평');
  textBlock(subj.summary_comment || '-', C.white, C.gray, 9, 12, C.border, C.primary);

  if (subj.strength_bullets && subj.strength_bullets.length) { sectionBar('✅ 강점'); bulletBlock(subj.strength_bullets, C.blueBg, '#1e40af', '#93c5fd', '강점'); }
  if (subj.weakness_bullets && subj.weakness_bullets.length) { sectionBar('⚠️ 보완점'); bulletBlock(subj.weakness_bullets, C.redBg, '#991b1b', '#fca5a5', '보완점'); }

  if (subj.sentence_analyses && subj.sentence_analyses.length) {
    sectionBar('🔍 세특 문장 분석');
    subj.sentence_analyses.forEach((sa, i) => {
      const saText = sa.text || '', saRole = sa.role || '', saEval = sa.evaluation || '', saHint = sa.improvement_hint || '';
      const saComps = (sa.competencies || []).join(', ');
      const textHVal = textH(saText, CW - 28, 8.5);
      const hintHVal = saHint ? textH(`💡 ${saHint}`, CW - 28, 8) : 0;
      const blockH = textHVal + hintHVal + 52;
      ensureSpace(blockH + 12);
      const y0 = curY;
      fillRect(ML, curY, CW, blockH, i % 2 ? C.grayBg : C.white);
      strokeRect(ML, curY, CW, blockH, C.border, 0.4);
      fillRect(ML, curY, 3, blockH, C.primary);
      fillRect(ML + 3, curY, CW - 3, 18, C.primaryLight);
      doc.font('B').fontSize(8).fill(C.primaryDark).text(`${i + 1}. ${saRole}`, ML + 10, curY + 4, { lineBreak: false });
      if (saEval) {
        const evColor = saEval === '강점' ? C.green : saEval === '보완필요' ? C.red : C.primary;
        fillRect(ML + CW - 65, curY + 3, 50, 12, evColor);
        doc.font('B').fontSize(7).fill(C.white).text(saEval, ML + CW - 62, curY + 5, { lineBreak: false, width: 44 });
      }
      if (saComps) doc.font('R').fontSize(7).fill(C.dimmed).text(`역량: ${saComps}`, ML + CW - 65 - doc.font('R').fontSize(7).widthOfString(`역량: ${saComps}`) - 8, curY + 5, { lineBreak: false });
      curY += 22;
      doc.font('R').fontSize(8.5).fill(C.black).text(saText, ML + 12, curY, { width: CW - 28, lineGap: 3 });
      curY += textHVal + 8;
      if (saHint) {
        fillRect(ML + 8, curY, CW - 16, hintHVal + 14, C.greenBg);
        strokeRect(ML + 8, curY, CW - 16, hintHVal + 14, '#86efac', 0.4);
        doc.font('R').fontSize(8).fill(C.green).text(`💡 ${saHint}`, ML + 14, curY + 7, { width: CW - 28, lineGap: 3 });
        curY += hintHVal + 18;
      }
      curY = y0 + blockH + 8;
    });
  }

  if (subj.rewrite_suggestions && subj.rewrite_suggestions.length) {
    sectionBar('✏️ 세특 개선 제안');
    subj.rewrite_suggestions.forEach((rw, i) => {
      const srcText = rw.source_sentence || '', impText = rw.improved_sentence || '';
      const srcH = srcText ? textH(srcText, CW - 28, 8.5) : 0;
      const impH = impText ? textH(impText, CW - 28, 9) : 0;
      const blockH = srcH + impH + 60;
      ensureSpace(blockH + 12);
      const y0 = curY;
      fillRect(ML, curY, CW, blockH, C.white);
      strokeRect(ML, curY, CW, blockH, C.border, 0.5);
      fillRect(ML, curY, CW, 16, C.grayBg);
      doc.font('B').fontSize(8).fill(C.gray).text(`개선 제안 ${i + 1}`, ML + 8, curY + 4, { lineBreak: false });
      curY += 20;
      if (srcText) {
        doc.font('B').fontSize(7.5).fill(C.dimmed).text('원문', ML + 10, curY, { lineBreak: false }); curY += 12;
        doc.font('R').fontSize(8.5).fill(C.gray).text(srcText, ML + 12, curY, { width: CW - 28, lineGap: 3 }); curY += srcH + 8;
        hLine(ML + 8, curY, CW - 16, C.border); curY += 6;
      }
      if (impText) {
        doc.font('B').fontSize(7.5).fill(C.primary).text('개선 문장', ML + 10, curY, { lineBreak: false }); curY += 12;
        fillRect(ML + 8, curY, CW - 16, impH + 14, C.primaryLight);
        fillRect(ML + 8, curY, 3, impH + 14, C.primary);
        doc.font('R').fontSize(9).fill(C.primaryDark).text(impText, ML + 16, curY + 7, { width: CW - 32, lineGap: 3 });
        curY += impH + 18;
      }
      curY = y0 + blockH + 10;
    });
  }
});

// 푸터 스탬프
const range = doc.bufferedPageRange();
for (let p = 0; p < range.count; p++) { doc.switchToPage(range.start + p); footer(p + 1, range.count); }
doc.flushPages();
doc.end();
doc.on('end', () => console.log(`✅ 완료: ${OUTPUT}`));
