/**
 * 문지환 생기부 분석 리포트 PDF 생성
 */
require('dotenv').config();
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const data = require(process.argv[2]);
const info  = data.student_basic_info;
const subjects = data.subjects;

const OUTPUT = process.argv[3];
const doc = new PDFDocument({ size: 'A4', margin: 0, autoFirstPage: true, bufferPages: true });
doc.pipe(fs.createWriteStream(OUTPUT));

// ── 폰트 ──────────────────────────────────────────────
const FONT_REG  = 'C:/Windows/Fonts/malgun.ttf';
const FONT_BOLD = 'C:/Windows/Fonts/malgunbd.ttf';
if (fs.existsSync(FONT_BOLD)) {
    doc.registerFont('R', FONT_REG);
    doc.registerFont('B', FONT_BOLD);
} else {
    doc.registerFont('R', 'Helvetica');
    doc.registerFont('B', 'Helvetica-Bold');
}

// ── 레이아웃 ──────────────────────────────────────────
const PW = doc.page.width;   // 595
const PH = doc.page.height;  // 842
const ML = 36, MR = 36;
const CW = PW - ML - MR;     // 523
const BOTTOM = PH - 45;      // 푸터 여백

let curY = 14;

// ── 색상 ──────────────────────────────────────────────
const C = {
    primary:      '#0891b2',
    primaryDark:  '#0e7490',
    primaryLight: '#e0f7fa',
    blue:         '#1d4ed8',
    blueBg:       '#dbeafe',
    red:          '#b91c1c',
    redBg:        '#fee2e2',
    green:        '#15803d',
    orange:       '#b45309',
    gray:         '#374151',
    grayBg:       '#f3f4f6',
    border:       '#d1d5db',
    dimmed:       '#9ca3af',
    white:        '#ffffff',
    black:        '#111827',
};

// ════════════════════════════════════════════════════════
// 헬퍼 함수
// ════════════════════════════════════════════════════════

function fillRect(x, y, w, h, color) {
    doc.save().rect(x, y, w, h).fill(color).restore();
}
function strokeRect(x, y, w, h, color, lw = 0.5) {
    doc.save().lineWidth(lw).rect(x, y, w, h).stroke(color).restore();
}
function hLine(x, y, w, color = C.border, lw = 0.5) {
    doc.save().lineWidth(lw).moveTo(x, y).lineTo(x + w, y).stroke(color).restore();
}

// 텍스트 높이 사전 계산 (렌더링 없음)
function textH(text, width, fontSize, lineGap = 3, bold = false) {
    doc.font(bold ? 'B' : 'R').fontSize(fontSize);
    return doc.heightOfString(text || '', { width, lineGap });
}

// ── 점수에 따른 색상 ──────────────────────────────────
function scoreColor(score) {
    if (score >= 88) return C.green;
    if (score >= 83) return C.primary;
    if (score >= 78) return C.orange;
    return C.red;
}

// ── 역량 점수 정규화 ──────────────────────────────────
function normalize(val) {
    const n = Number(val || 0);
    return n <= 10 ? n * 10 : n;
}

// ════════════════════════════════════════════════════════
// 페이지 관리
// ════════════════════════════════════════════════════════

function topBar() {
    fillRect(0, 0, PW, 5, C.primary);
    curY = 14;
}

function footer(pageNum, total) {
    hLine(ML, PH - 32, CW, C.border);
    doc.font('R').fontSize(7).fill(C.dimmed)
        .text(
            `${pageNum} / ${total}  |  입시X AI 생기부 분석 리포트  |  ${info.name} 학생  |  ${info.school}`,
            ML, PH - 26, { width: CW, align: 'right', lineBreak: false }
        );
}

function newPage() {
    doc.addPage();
    topBar();
}

// 공간 부족 시 새 페이지. 현재 페이지 번호/전체 페이지 번호 필요시 인자로 전달
function ensureSpace(needed, pageNum, total) {
    if (curY + needed > BOTTOM) {
        newPage();
        return true;
    }
    return false;
}

// ── 섹션 바 ──────────────────────────────────────────
function sectionBar(label) {
    fillRect(ML, curY, 4, 16, C.primary);
    doc.font('B').fontSize(10).fill(C.black)
        .text(label, ML + 10, curY + 2, { lineBreak: false });
    curY += 22;
}

// ── 역량 점수 바 ─────────────────────────────────────
function competencyBar(label, score) {
    const BAR_H = 12;
    const LABEL_W = 62;
    const BAR_W = CW - LABEL_W - 50;
    doc.font('B').fontSize(8).fill(C.gray)
        .text(label, ML + 8, curY + 2, { lineBreak: false, width: LABEL_W });
    fillRect(ML + LABEL_W + 8, curY, BAR_W, BAR_H, C.border);
    const filled = Math.round((score / 100) * BAR_W);
    fillRect(ML + LABEL_W + 8, curY, filled, BAR_H, C.primary);
    doc.font('B').fontSize(7.5).fill(C.white)
        .text(`${score}`, ML + LABEL_W + 8 + Math.max(filled - 22, 2), curY + 2, { lineBreak: false });
    doc.font('R').fontSize(8).fill(C.dimmed)
        .text(`/ 100`, ML + LABEL_W + 8 + BAR_W + 4, curY + 2, { lineBreak: false });
    curY += BAR_H + 5;
}

// ── 텍스트 블록 (박스 배경) ──────────────────────────
// 사전 계산된 높이로 박스 그린 후 텍스트 채움
function textBlock(text, bgColor, textColor, fontSize, padding = 10, borderColor = null, accentColor = null) {
    const h = textH(text, CW - padding * 2, fontSize);
    const boxH = h + padding * 2;
    fillRect(ML, curY, CW, boxH, bgColor);
    if (borderColor) strokeRect(ML, curY, CW, boxH, borderColor, 0.5);
    if (accentColor) fillRect(ML, curY, 3, boxH, accentColor);
    doc.font('R').fontSize(fontSize).fill(textColor)
        .text(text, ML + padding + (accentColor ? 4 : 0), curY + padding, { width: CW - padding * 2 - (accentColor ? 4 : 0), lineGap: 3 });
    curY += boxH + 6;
}

// ── 불릿 리스트 블록 ─────────────────────────────────
function bulletBlock(bullets, bgColor, textColor, borderColor, label) {
    if (!bullets || bullets.length === 0) return;

    // 전체 높이 사전 계산
    const PAD = 10;
    const LABEL_H = 18;
    let contentH = LABEL_H;
    bullets.forEach(b => {
        contentH += textH(`• ${b}`, CW - PAD * 2, 8.5) + 4;
    });
    const boxH = contentH + PAD;

    fillRect(ML, curY, CW, boxH, bgColor);
    strokeRect(ML, curY, CW, boxH, borderColor, 0.5);

    // 레이블 배지
    fillRect(ML + 8, curY + 8, doc.font('B').fontSize(8).widthOfString(label) + 16, 14, borderColor);
    doc.font('B').fontSize(8).fill(C.white)
        .text(label, ML + 16, curY + 11, { lineBreak: false });
    curY += LABEL_H + PAD;

    bullets.forEach(b => {
        const bH = textH(`• ${b}`, CW - PAD * 2, 8.5);
        doc.font('R').fontSize(8.5).fill(textColor)
            .text(`• ${b}`, ML + PAD, curY, { width: CW - PAD * 2, lineGap: 3 });
        curY += bH + 4;
    });
    curY += 6;
}

// ════════════════════════════════════════════════════════
// PAGE 1: 커버 + 기본정보 + 종합총평 + 요약표
// ════════════════════════════════════════════════════════

topBar();

// 타이틀 박스
fillRect(ML, curY, CW, 50, C.primaryLight);
strokeRect(ML, curY, CW, 50, C.primary, 0.8);
doc.font('B').fontSize(22).fill(C.primary)
    .text('생기부 분석 리포트', ML + 16, curY + 8, { lineBreak: false });
doc.font('R').fontSize(9).fill(C.primaryDark)
    .text('입시X AI 세특 분석 시스템 v3.0', ML + 16, curY + 34, { lineBreak: false });
doc.font('R').fontSize(8).fill(C.dimmed)
    .text(new Date().toLocaleDateString('ko-KR'), ML + CW - 85, curY + 36, { lineBreak: false });
curY += 58;

// 기본정보 박스
fillRect(ML, curY, CW, 68, C.grayBg);
strokeRect(ML, curY, CW, 68, C.border);
doc.font('B').fontSize(15).fill(C.black)
    .text(`${info.name} 학생`, ML + 14, curY + 10, { lineBreak: false });

const LBL_W = 52;
const rows = [
    ['학교',      info.school || '-',              ML + 14,       curY + 30],
    ['학년/반/번',  info.grade_info || '-',          ML + 14,       curY + 44],
    ['입학일',    info.enrollment_date || '-',      ML + CW/2,     curY + 30],
    ['출결',      info.attendance_summary || '-',  ML + CW/2,     curY + 44],
];
rows.forEach(([lbl, val, x, y]) => {
    doc.font('R').fontSize(7.5).fill(C.dimmed).text(lbl, x, y, { lineBreak: false, width: LBL_W });
    doc.font('B').fontSize(8).fill(C.black).text(val, x + LBL_W, y, { lineBreak: false, width: CW / 2 - LBL_W - 8 });
});
curY += 76;

// 종합총평
sectionBar('📋 종합 총평');
textBlock(data.overall_summary || '-', C.white, C.gray, 9, 12, C.border, C.primary);

// 과목 점수 요약표
sectionBar('📊 과목별 역량 점수 요약');
const COL = [
    { lbl: '과목',     w: 78 },
    { lbl: '총점',     w: 40 },
    { lbl: '탐구역량',  w: 61 },
    { lbl: '학업역량',  w: 61 },
    { lbl: '공동체역량', w: 61 },
    { lbl: '자기주도성', w: 61 },
    { lbl: '전공적합성', w: 61 },
];
const ROW_H = 17;
const HDR_H = 18;

// 헤더
fillRect(ML, curY, CW, HDR_H, C.primary);
let tx = ML;
COL.forEach(col => {
    doc.font('B').fontSize(7.5).fill(C.white)
        .text(col.lbl, tx + 4, curY + 5, { lineBreak: false, width: col.w - 6 });
    tx += col.w;
});
curY += HDR_H;

// 데이터 행
subjects.forEach((s, i) => {
    fillRect(ML, curY, CW, ROW_H, i % 2 === 0 ? C.white : C.grayBg);
    hLine(ML, curY, CW, C.border, 0.3);
    const cs = s.competency_scores || {};
    const vals = [
        s.subject_name,
        String(s.overall_score),
        String(normalize(cs['탐구역량'])),
        String(normalize(cs['학업역량'])),
        String(normalize(cs['공동체역량'])),
        String(normalize(cs['자기주도성'])),
        String(normalize(cs['전공적합성'])),
    ];
    tx = ML;
    vals.forEach((val, ci) => {
        const color = ci === 1 ? scoreColor(Number(val)) : ci === 0 ? C.black : C.gray;
        doc.font(ci <= 1 ? 'B' : 'R').fontSize(8).fill(color)
            .text(val, tx + 4, curY + 5, { lineBreak: false, width: COL[ci].w - 6 });
        tx += COL[ci].w;
    });
    curY += ROW_H;
});
strokeRect(ML, curY - subjects.length * ROW_H - HDR_H, CW, HDR_H + subjects.length * ROW_H, C.border, 0.5);
curY += 8;

// ════════════════════════════════════════════════════════
// PAGE 2~: 과목별 상세
// ════════════════════════════════════════════════════════

const TOTAL = subjects.length + 1;

subjects.forEach((subj, sIdx) => {
    const pageNum = sIdx + 2;
    newPage();

    const cs = subj.competency_scores || {};
    const COMP_KEYS = ['탐구역량', '학업역량', '공동체역량', '자기주도성', '전공적합성'];

    // ── 과목 헤더 ──────────────────────────────────────
    fillRect(ML, curY, CW, 38, C.primaryLight);
    strokeRect(ML, curY, CW, 38, C.primary, 1);
    fillRect(ML, curY, 6, 38, C.primary);
    doc.font('B').fontSize(15).fill(C.primaryDark)
        .text(subj.subject_name, ML + 14, curY + 11, { lineBreak: false });
    const sc = scoreColor(subj.overall_score);
    doc.font('B').fontSize(20).fill(sc)
        .text(`${subj.overall_score}점`, ML + CW - 74, curY + 7, { lineBreak: false });
    doc.font('R').fontSize(8).fill(C.dimmed)
        .text('/ 100', ML + CW - 34, curY + 22, { lineBreak: false });
    curY += 46;

    // ── 5대 역량 점수 ──────────────────────────────────
    sectionBar('📊 5대 역량 점수');
    COMP_KEYS.forEach(key => competencyBar(key, normalize(cs[key])));
    curY += 6;

    // ── 항목 총평 ──────────────────────────────────────
    ensureSpace(60, pageNum, TOTAL);
    sectionBar('📝 항목 총평');
    textBlock(subj.summary_comment || '-', C.white, C.gray, 9, 12, C.border, C.primary);

    // ── 강점 ──────────────────────────────────────────
    if (subj.strength_bullets && subj.strength_bullets.length > 0) {
        const neededH = subj.strength_bullets.reduce((acc, b) => acc + textH(`• ${b}`, CW - 20, 8.5) + 4, 0) + 46;
        ensureSpace(neededH, pageNum, TOTAL);
        sectionBar('✅ 강점');
        bulletBlock(subj.strength_bullets, C.blueBg, '#1e40af', '#93c5fd', '강점');
    }

    // ── 보완점 ────────────────────────────────────────
    if (subj.weakness_bullets && subj.weakness_bullets.length > 0) {
        const neededH = subj.weakness_bullets.reduce((acc, b) => acc + textH(`• ${b}`, CW - 20, 8.5) + 4, 0) + 46;
        ensureSpace(neededH, pageNum, TOTAL);
        sectionBar('⚠️ 보완점');
        bulletBlock(subj.weakness_bullets, C.redBg, '#991b1b', '#fca5a5', '보완점');
    }

    // ── 세특 문장 분석 ─────────────────────────────────
    // 필드: role, text, evaluation, competencies, improvement_hint
    if (subj.sentence_analyses && subj.sentence_analyses.length > 0) {
        ensureSpace(40, pageNum, TOTAL);
        sectionBar('🔍 세특 문장 분석');

        subj.sentence_analyses.forEach((sa, i) => {
            const saText      = sa.text || '';
            const saRole      = sa.role || '';
            const saEval      = sa.evaluation || '';
            const saHint      = sa.improvement_hint || '';
            const saComps     = (sa.competencies || []).join(', ');

            // 블록 전체 높이 계산
            const textHVal  = textH(saText, CW - 28, 8.5);
            const hintHVal  = saHint ? textH(`💡 ${saHint}`, CW - 28, 8) : 0;
            const blockH    = textHVal + hintHVal + 52; // 여백 포함

            ensureSpace(blockH + 12, pageNum, TOTAL);

            const blockStartY = curY;

            // 좌측 배경
            fillRect(ML, curY, CW, blockH, i % 2 === 0 ? C.white : C.grayBg);
            strokeRect(ML, curY, CW, blockH, C.border, 0.4);
            fillRect(ML, curY, 3, blockH, C.primary);

            // 번호 + 역할 + 평가 배지 헤더
            fillRect(ML + 3, curY, CW - 3, 18, C.primaryLight);
            doc.font('B').fontSize(8).fill(C.primaryDark)
                .text(`${i + 1}. ${saRole}`, ML + 10, curY + 4, { lineBreak: false });
            // 평가 배지
            if (saEval) {
                const evColor = saEval === '강점' ? C.green : saEval === '보완' ? C.red : C.primary;
                fillRect(ML + CW - 65, curY + 3, 50, 12, evColor);
                doc.font('B').fontSize(7).fill(C.white)
                    .text(saEval, ML + CW - 62, curY + 5, { lineBreak: false, width: 44 });
            }
            // 역량 태그
            if (saComps) {
                doc.font('R').fontSize(7).fill(C.dimmed)
                    .text(`역량: ${saComps}`, ML + CW - 65 - doc.font('R').fontSize(7).widthOfString(`역량: ${saComps}`) - 8, curY + 5, { lineBreak: false });
            }
            curY += 22;

            // 본문 텍스트
            doc.font('R').fontSize(8.5).fill(C.black)
                .text(saText, ML + 12, curY, { width: CW - 28, lineGap: 3 });
            curY += textHVal + 8;

            // 개선 힌트
            if (saHint) {
                fillRect(ML + 8, curY, CW - 16, hintHVal + 14, '#f0fdf4');
                strokeRect(ML + 8, curY, CW - 16, hintHVal + 14, '#86efac', 0.4);
                doc.font('R').fontSize(8).fill(C.green)
                    .text(`💡 ${saHint}`, ML + 14, curY + 7, { width: CW - 28, lineGap: 3 });
                curY += hintHVal + 18;
            }

            curY = blockStartY + blockH + 8;
        });
    }

    // ── 세특 개선 제안 ─────────────────────────────────
    // 필드: source_sentence, improved_sentence
    if (subj.rewrite_suggestions && subj.rewrite_suggestions.length > 0) {
        const neededForTitle = 36;
        ensureSpace(neededForTitle, pageNum, TOTAL);
        sectionBar('✏️ 세특 개선 제안');

        subj.rewrite_suggestions.forEach((rw, i) => {
            const srcText = rw.source_sentence || rw.source || '';
            const impText = rw.improved_sentence || rw.improved_text || '';

            const srcH = srcText ? textH(srcText, CW - 28, 8.5) : 0;
            const impH = impText ? textH(impText, CW - 28, 9)   : 0;
            const blockH = srcH + impH + 60;

            ensureSpace(blockH + 12, pageNum, TOTAL);

            const blockStartY = curY;
            fillRect(ML, curY, CW, blockH, C.white);
            strokeRect(ML, curY, CW, blockH, C.border, 0.5);

            // 헤더 행
            fillRect(ML, curY, CW, 16, C.grayBg);
            doc.font('B').fontSize(8).fill(C.gray)
                .text(`개선 제안 ${i + 1}`, ML + 8, curY + 4, { lineBreak: false });
            curY += 20;

            // 원문
            if (srcText) {
                doc.font('B').fontSize(7.5).fill(C.dimmed)
                    .text('원문', ML + 10, curY, { lineBreak: false });
                curY += 12;
                doc.font('R').fontSize(8.5).fill(C.gray)
                    .text(srcText, ML + 12, curY, { width: CW - 28, lineGap: 3 });
                curY += srcH + 8;
                hLine(ML + 8, curY, CW - 16, C.border);
                curY += 6;
            }

            // 개선 문장
            if (impText) {
                doc.font('B').fontSize(7.5).fill(C.primary)
                    .text('개선 문장', ML + 10, curY, { lineBreak: false });
                curY += 12;
                fillRect(ML + 8, curY, CW - 16, impH + 14, C.primaryLight);
                fillRect(ML + 8, curY, 3, impH + 14, C.primary);
                doc.font('R').fontSize(9).fill(C.primaryDark)
                    .text(impText, ML + 16, curY + 7, { width: CW - 32, lineGap: 3 });
                curY += impH + 18;
            }

            curY = blockStartY + blockH + 10;
        });
    }

});

// 모든 페이지에 정확한 페이지 번호로 푸터 스탬프 (버퍼 페이지 방식)
const range = doc.bufferedPageRange();
for (let p = 0; p < range.count; p++) {
    doc.switchToPage(range.start + p);
    footer(p + 1, range.count);
}

doc.flushPages();
doc.end();
doc.on('end', () => console.log(`✅ 완료: ${OUTPUT}`));
