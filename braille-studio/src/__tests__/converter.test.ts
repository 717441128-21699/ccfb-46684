import { describe, expect, it } from 'vitest';
import { tokenize } from '../braille/segmenter';
import { convert } from '../braille/converter';
import { layout, DEFAULT_CONFIG } from '../braille/layout';
import { cellsToUnicode } from '../braille/unicode';
import { dotsToAscii } from '../braille/ascii';
import { exportBrf } from '../braille/exporter';
import type { BrailleBlock, ConvertOptions } from '../braille/types';

const opts = (over: ConvertOptions['overrides'] = {}): ConvertOptions => ({
  toneMode: '2018',
  overrides: over,
  emitLowerLetterSign: true,
});

function render(source: string, options?: ConvertOptions): { blocks: BrailleBlock[]; text: string } {
  const blocks = convert(tokenize(source), options ?? opts());
  const text = blocks
    .map((b) => {
      if (b.type === 'space') return ' ';
      if (b.type === 'paragraph') return '\n';
      return cellsToUnicode(b.cells);
    })
    .join('');
  return { blocks, text };
}

describe('数字与字母规则', () => {
  it('数字前加数号，多位数共用一个数号', () => {
    const { text } = render('32');
    expect(text.startsWith('⠼')).toBe(true); // 数号 3456
    expect(text).toHaveLength(3); // 数号 + 两个数字
  });

  it('全大写英文前加两个大写号，全小写前加一个小写号', () => {
    expect(render('ABC').text.startsWith('⠠⠠')).toBe(true);
    expect(render('abc').text.startsWith('⠰')).toBe(true);
  });

  it('首字母大写的混合词只加一个大写号', () => {
    const { text } = render('Teacher');
    expect(text.startsWith('⠠')).toBe(true);
    expect(text.startsWith('⠠⠠')).toBe(false);
  });
});

describe('标点规则', () => {
  it('使用盲文标点而非照搬汉字标点', () => {
    const { text } = render('好。');
    expect(text).toContain('⠐⠆'); // 句号 5,23
    expect(text).not.toContain('。');
  });

  it('直引号按开闭配对，前引号与后引号点位不同', () => {
    const { text } = render('"你好"');
    expect(text).toContain('⠰⠄'); // 开双引号 56,3
    expect(text).toContain('⠠⠆'); // 闭双引号 6,23
  });

  it('顿号后空一方', () => {
    const { blocks } = render('A、B');
    const punct = blocks.find((b) => b.type === 'punct') as Extract<BrailleBlock, { type: 'punct' }>;
    expect(punct.spaceAfter).toBe(true);
  });
});

describe('分词连写与高频字简写', () => {
  it('词内音节连写、词间空一方', () => {
    const { text } = render('秋天 天气');
    // "秋天"两音节之间无空格，两个词之间有一个空方
    expect(text).toContain('⠅⠳⠁⠞⠩⠁ ⠞⠩⠁');
  });

  it('"的"在词中简写为 ⠙（省略韵母 e）', () => {
    const { text } = render('我的书');
    expect(text).toContain('⠙'); // 的 -> d 声母单方
  });
});

describe('人工修正只影响本令牌', () => {
  it('多音字改读只改当前令牌，同字他词不变', () => {
    const tokens = tokenize('音乐 快乐');
    const music = tokens.find((t) => t.text === '音乐')!;
    const blocksBefore = convert(tokens, opts());
    const before = cellsToUnicode(
      blocksBefore.flatMap((b) => (b.type === 'word' && b.tokenId === music.id ? b.cells : [])),
    );
    // 把"乐"强行改成 le4（错误读音），仅作用于"音乐"这个令牌
    const blocksAfter = convert(tokens, opts({ [music.id]: { readings: { 1: 'le4' } } }));
    const afterMusic = cellsToUnicode(
      blocksAfter.flatMap((b) => (b.type === 'word' && b.tokenId === music.id ? b.cells : [])),
    );
    const happy = tokens.find((t) => t.text === '快乐')!;
    const afterHappy = cellsToUnicode(
      blocksAfter.flatMap((b) => (b.type === 'word' && b.tokenId === happy.id ? b.cells : [])),
    );
    expect(afterMusic).not.toBe(before);
    // "快乐"的"乐"仍读 le4，不受影响
    expect(afterHappy).toContain(cellsToUnicode(
      blocksBefore.flatMap((b) => (b.type === 'word' && b.tokenId === happy.id ? b.cells : [])),
    ));
  });

  it('人工强制标调/省调只作用于指定音节', () => {
    // fei1：f 声母按通则省第一声，且不在易混表 -> 默认无声调符
    const tokens = tokenize('飞');
    const id = tokens[0].id;
    const without = convert(tokens, opts());
    const forced = convert(tokens, opts({ [id]: { tones: { 0: true } } }));
    expect(cellsToUnicode((forced[0] as Extract<BrailleBlock, { type: 'word' }>).cells)).not.toBe(
      cellsToUnicode((without[0] as Extract<BrailleBlock, { type: 'word' }>).cells),
    );
    // 强制后的最后一方是第一声符 dot1
    const forcedCells = (forced[0] as Extract<BrailleBlock, { type: 'word' }>).cells;
    expect(forcedCells[forcedCells.length - 1].dots).toEqual([1]);
  });
});

describe('排版规则', () => {
  const big = '秋天天气凉爽风吹过树叶黄了一片一片落下来像一只只美丽的蝴蝶在草地上飞来飞去阳光暖暖地照在身上真舒服孩子们放着风筝笑声飘得很远很远';

  it('每行不超纸宽，且词不被拆到两行', () => {
    const blocks = convert(tokenize(big), opts());
    const result = layout(blocks, DEFAULT_CONFIG);
    const words = blocks.filter((b): b is Extract<BrailleBlock, { type: 'word' }> => b.type === 'word');
    for (const line of result.pages.flatMap((p) => p.lines)) {
      expect(line.cells.length).toBeLessThanOrEqual(DEFAULT_CONFIG.cellsPerLine);
      // 每个词的全部方格必须完整出现在同一行
      for (const w of words) {
        const hitLines = new Set(
          result.pages.flatMap((p) =>
            p.lines
              .map((ln, idx) => (ln.cells.some((c) => c.tokenId === w.tokenId) ? idx : -1))
              .filter((x) => x >= 0),
          ),
        );
        const totalOnGrid = result.pages.flatMap((p) => p.lines).flatMap((ln) => ln.cells)
          .filter((c) => c.tokenId === w.tokenId).length;
        if (totalOnGrid > 0) expect(hitLines.size).toBe(1);
      }
    }
  });

  it('段首空两方（换行后的新段落）', () => {
    const blocks = convert(tokenize('第一段。\n第二段。'), opts());
    const result = layout(blocks, { ...DEFAULT_CONFIG, showPageNumber: false });
    // 第二段落是第二个逻辑行，行首两空方
    const secondParaLine = result.pages[0].lines.find((ln) =>
      ln.cells.slice(0, 2).every((c) => c.blank) && ln.cells.some((c) => !c.blank),
    );
    expect(secondParaLine).toBeDefined();
    expect(secondParaLine!.cells[0].blank).toBe(true);
    expect(secondParaLine!.cells[1].blank).toBe(true);
  });

  it('页码在每页第一行右端，含数号', () => {
    const blocks = convert(tokenize(big), opts());
    const result = layout(blocks, { ...DEFAULT_CONFIG, linesPerPage: 3 });
    expect(result.pages.length).toBeGreaterThan(1);
    const firstLine = result.pages[0].lines[0];
    const tail = firstLine.cells.slice(-2);
    expect(tail[0].dots).toEqual([3, 4, 5, 6]); // 数号
    expect(tail[1].role).toBe('digit');
    expect(firstLine.hasPageNumber).toBe(true);
  });
});

describe('BRF 导出（NABCC）', () => {
  it('数号编码为 #，空方编码为空格，行宽补齐', () => {
    expect(dotsToAscii([3, 4, 5, 6])).toBe('#');
    expect(dotsToAscii([])).toBe(' ');
    expect(dotsToAscii([1, 2])).toBe('b');
    const blocks = convert(tokenize('32'), opts());
    const config = { ...DEFAULT_CONFIG, showPageNumber: false };
    const brf = exportBrf(layout(blocks, config), config.cellsPerLine);
    // 数号# + 3->c + 2->b，共 3 方左对齐，右侧补空到整行宽
    expect(brf.split('\r\n')[0]).toBe('#cb' + ' '.repeat(config.cellsPerLine - 3));
  });
});
