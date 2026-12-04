import { describe, expect, it } from 'vitest';
import { LESSONS } from '../data/lessons';
import { isKnownChar } from '../data/dictionary';
import { tokenize } from '../braille/segmenter';
import { convert } from '../braille/converter';
import { cellsToUnicode } from '../braille/unicode';
import { layout, DEFAULT_CONFIG } from '../braille/layout';
import { exportBrf } from '../braille/exporter';
import { isEncodable } from '../braille/ascii';
import type { ConvertOptions } from '../braille/types';

const options: ConvertOptions = {
  toneMode: '2018',
  overrides: {},
  emitLowerLetterSign: false,
};

describe('示例课文端到端', () => {
  it('三册课文的汉字全部被字典收录', () => {
    const missing: string[] = [];
    for (const lesson of LESSONS) {
      for (const ch of lesson.source) {
        if (/[一-鿿]/.test(ch) && !isKnownChar(ch)) missing.push(`${lesson.id}: ${ch}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it.each(LESSONS.map((l) => [l.title, l] as const))('转换+排版+导出可跑通：%s', (_title, lesson) => {
    const tokens = tokenize(lesson.source);
    expect(tokens.length).toBeGreaterThan(0);
    const blocks = convert(tokens, options);
    const rendered = blocks.flatMap((b) =>
      b.type === 'word' || b.type === 'punct'
        ? b.cells
        : b.type === 'space'
          ? [{ dots: [] as number[] }]
          : [],
    );
    const unicode = cellsToUnicode(rendered);
    expect(unicode.length).toBeGreaterThan(10);
    const result = layout(blocks, DEFAULT_CONFIG);
    expect(result.pages.length).toBeGreaterThan(0);
    for (const line of result.pages.flatMap((p) => p.lines)) {
      expect(line.cells.length).toBeLessThanOrEqual(DEFAULT_CONFIG.cellsPerLine);
    }
    // 所有非空盲符都必须能编码进 NABCC（BRF），不允许出现未收录点位
    for (const line of result.pages.flatMap((p) => p.lines)) {
      for (const c of line.cells) {
        expect(isEncodable(c.dots)).toBe(true);
      }
    }
    const brf = exportBrf(result, DEFAULT_CONFIG.cellsPerLine);
    expect(brf).toContain('#'); // 数号（页码或数字）
  });
});
