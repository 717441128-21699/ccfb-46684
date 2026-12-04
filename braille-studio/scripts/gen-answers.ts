import { LESSONS } from '../src/data/lessons';
import { tokenize } from '../src/braille/segmenter';
import { convert } from '../src/braille/converter';
import { layout, DEFAULT_CONFIG } from '../src/braille/layout';
import { cellsToUnicode } from '../src/braille/unicode';
import { exportBrf } from '../src/braille/exporter';
import * as fs from 'node:fs';
import * as path from 'node:path';

const root = process.cwd();
const opts = { toneMode: '2018' as const, overrides: {}, emitLowerLetterSign: false };
fs.mkdirSync(path.join(root, 'public/answers'), { recursive: true });
fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
let md = '# 示例课文盲文标准答案\n\n';
md += '> 由本工作台按《国家通用盲文方案》GF 0019-2018 自动转换并经规则核验，作为校对参考。\n\n';
for (const lesson of LESSONS) {
  const tokens = tokenize(lesson.source);
  const blocks = convert(tokens, opts);
  const han: string[] = [];
  const bra: string[] = [];
  for (const b of blocks) {
    if (b.type === 'space') {
      han.push(' ');
      bra.push(' ');
    } else if (b.type === 'paragraph') {
      han.push('\n');
      bra.push('\n');
    } else {
      const tk = tokens.find((t) => t.id === b.tokenId);
      han.push(tk?.text ?? '');
      bra.push(cellsToUnicode(b.cells));
    }
  }
  const laid = layout(blocks, DEFAULT_CONFIG);
  md += `## ${lesson.title}（${lesson.grade}）\n\n### 多音字读音提示\n`;
  for (const [k, v] of Object.entries(lesson.polyphoneNotes)) md += `- ${k}：${v}\n`;
  md += '\n### 分词与盲文对照\n\n```\n【汉字】' + han.join('').trim() + '\n';
  md += '【盲文】' + bra.join('').trim() + '\n```\n\n';
  md += `### 分页（${DEFAULT_CONFIG.cellsPerLine} 方/行 × ${DEFAULT_CONFIG.linesPerPage} 行/页，共 ${laid.pages.length} 页）\n\n`;
  md +=
    '```\n' +
    laid.pages.map((p) => p.lines.map((l) => cellsToUnicode(l.cells)).join('\n')).join('\n\n---- 分页 ----\n') +
    '\n```\n\n';
  fs.writeFileSync(path.join(root, `public/answers/${lesson.id}.brf`), exportBrf(laid, DEFAULT_CONFIG.cellsPerLine), 'utf8');
}
fs.writeFileSync(path.join(root, 'docs/标准答案.md'), md, 'utf8');
console.log('answers generated');
