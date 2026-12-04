/**
 * 转换器：分词令牌 -> 盲文块流（不含排版）。
 * 职责：音节拼写、声调省写、数号/字母号、盲文标点、六个高频字简写、应用人工修正。
 * 纯函数：同一份令牌 + 同一组选项永远得到同一结果，改一处只影响对应令牌。
 */
import { getReadings } from '../data/dictionary';
import {
  ASCII_PUNCT_MAP,
  CAPITAL_SIGN,
  CONNECTOR_DOTS,
  DIGIT_DOTS,
  FINAL_DOTS,
  getPunctSpacing,
  INITIAL_DOTS,
  LATIN_DOTS,
  LOWER_LETTER_SIGN,
  NUMBER_SIGN,
  PUNCT_DOTS,
  TONE_DOTS,
} from './tables';
import { parseSyllable } from './syllable';
import { resolveReadings } from './segmenter';
import { CONFUSABLE_SYLLABLES, shouldMarkTone } from './tone';
import type {
  BrailleBlock,
  BrailleCell,
  ConvertOptions,
  Token,
  TokenOverride,
  Token as Tk,
} from './types';

/** 六个高频字简写（方案规定；后接韵母自成音节时不得简写） */
const SHORTHAND: Readonly<Record<string, number[]>> = {
  的: INITIAL_DOTS.d, // ⠙
  么: INITIAL_DOTS.m,
  你: INITIAL_DOTS.n,
  他: INITIAL_DOTS.t,
  她: INITIAL_DOTS.t,
  它: INITIAL_DOTS.t,
};

function cell(dots: number[], role: BrailleCell['role'], tokenId: string, charIndex?: number): BrailleCell {
  return { dots, role, tokenId, charIndex };
}

function effectivePinyin(token: Tk, charIndex: number, override: TokenOverride | undefined): string {
  const overridePy = override?.readings?.[charIndex];
  if (overridePy) return overridePy;
  return token.readings[charIndex]?.pinyin ?? '';
}

function renderWord(token: Tk, options: ConvertOptions): BrailleBlock {
  const override = options.overrides[token.id];
  const cells: BrailleCell[] = [];
  const chars = [...token.text];
  const lastIndex = chars.length - 1;

  chars.forEach((char, idx) => {
    // 高频字简写：当前字在简写表且不是末字（后接的音节在同词内）
    const canShorthand = char in SHORTHAND && idx !== lastIndex;
    const pinyin = effectivePinyin(token, idx, override);
    if (!pinyin) {
      // 字典未收录：空方占位 + 未知标记
      cells.push({ dots: [], role: 'unknown', tokenId: token.id, charIndex: idx });
      return;
    }
    if (canShorthand) {
      cells.push(cell(SHORTHAND[char], 'initial', token.id, idx));
      return;
    }

    const parsed = parseSyllable(pinyin);
    if (parsed.initial) {
      cells.push(cell(INITIAL_DOTS[parsed.initial], 'initial', token.id, idx));
    }
    if (parsed.final) {
      cells.push(cell(FINAL_DOTS[parsed.final], 'final', token.id, idx));
    }
    const full = `${parsed.base}${parsed.tone}`;
    const manual = override?.tones?.[idx];
    const marked = shouldMarkTone({
      parsed,
      mode: options.toneMode,
      confusable: CONFUSABLE_SYLLABLES.has(full),
      manual,
    });
    if (marked && parsed.tone > 0 && TONE_DOTS[parsed.tone]) {
      cells.push(cell(TONE_DOTS[parsed.tone], 'tone', token.id, idx));
    }
  });

  return { type: 'word', tokenId: token.id, cells };
}

function renderNumber(token: Tk): BrailleBlock {
  const cells: BrailleCell[] = [cell(NUMBER_SIGN, 'number-sign', token.id)];
  for (const ch of token.text) {
    if (DIGIT_DOTS[ch]) cells.push(cell(DIGIT_DOTS[ch], 'digit', token.id));
  }
  return { type: 'word', tokenId: token.id, cells };
}

function renderLatin(token: Tk, options: ConvertOptions): BrailleBlock {
  const cells: BrailleCell[] = [];
  const letters = token.text;
  const allUpper = /^[A-Z]+$/.test(letters);
  const allLower = /^[a-z]+$/.test(letters);

  if (allUpper) {
    // 两个大写号 = 全大写
    cells.push(cell(CAPITAL_SIGN, 'letter-sign', token.id));
    cells.push(cell(CAPITAL_SIGN, 'letter-sign', token.id));
  } else if (allLower) {
    if (options.emitLowerLetterSign) {
      cells.push(cell(LOWER_LETTER_SIGN, 'letter-sign', token.id));
    }
  } else {
    // 混合大小写：首字母大写加一个大写号，其余按小写处理
    if (/^[A-Z]/.test(letters)) {
      cells.push(cell(CAPITAL_SIGN, 'letter-sign', token.id));
    } else if (options.emitLowerLetterSign) {
      cells.push(cell(LOWER_LETTER_SIGN, 'letter-sign', token.id));
    }
  }

  for (const ch of letters) {
    const lower = ch.toLowerCase();
    if (LATIN_DOTS[lower]) cells.push(cell(LATIN_DOTS[lower], 'letter', token.id));
  }
  return { type: 'word', tokenId: token.id, cells };
}

/** 处理弯引号配对：运行时根据开闭状态选择点位（ASCII 直引号也走配对） */
function quotePunct(ch: string, quoteOpen: { double: boolean; single: boolean }): string {
  if (ch === '"' || ch === '“' || ch === '”') {
    const mapped = quoteOpen.double ? '”' : '“';
    quoteOpen.double = !quoteOpen.double;
    return mapped;
  }
  if (ch === "'" || ch === '‘' || ch === '’') {
    const mapped = quoteOpen.single ? '’' : '‘';
    quoteOpen.single = !quoteOpen.single;
    return mapped;
  }
  return ch;
}

function renderPunct(token: Tk, quoteOpen: { double: boolean; single: boolean }): BrailleBlock {
  let ch = ASCII_PUNCT_MAP[token.text] ?? token.text;
  ch = quotePunct(ch, quoteOpen);
  const pattern = PUNCT_DOTS[ch];
  const isClosing = ['”', '’', '）', '》', '】'].includes(ch);
  const spacing = getPunctSpacing(ch, isClosing);
  const cells: BrailleCell[] = pattern
    ? pattern.map((dots) => cell(dots ?? [], 'punct', token.id))
    : [cell([], 'unknown', token.id)];
  return { type: 'punct', tokenId: token.id, cells, spaceBefore: spacing.spaceBefore, spaceAfter: spacing.spaceAfter };
}

/** 令牌流 -> 块流（段落用 paragraph 块标记，词间空方用 space 块） */
export function convert(tokens: Token[], options: ConvertOptions): BrailleBlock[] {
  const blocks: BrailleBlock[] = [];
  const quoteOpen = { double: false, single: false };
  let prevWordLike = false;

  for (const token of tokens) {
    if (token.kind === 'paragraph') {
      blocks.push({ type: 'paragraph' });
      prevWordLike = false;
      continue;
    }
    if (token.kind === 'punct') {
      const block = renderPunct(token, quoteOpen);
      if (block.type === 'punct' && block.spaceBefore && blocks.length && blocks[blocks.length - 1].type === 'word') {
        blocks.push({ type: 'space' });
      }
      blocks.push(block);
      prevWordLike = false;
      continue;
    }

    const block =
      token.kind === 'number' ? renderNumber(token) : token.kind === 'latin' ? renderLatin(token, options) : renderWord(token, options);

    if (prevWordLike) blocks.push({ type: 'space' });
    blocks.push(block);
    prevWordLike = true;
  }
  return blocks;
}

/** 转换器自检：确保读音候选与字典一致（供测试） */
export function recomputeReadings(text: string) {
  return resolveReadings(text);
}

export { CONNECTOR_DOTS, getReadings };
