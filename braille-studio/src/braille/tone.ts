/**
 * 声调省写规则。
 *
 * 两种模式：
 * - 2018：《国家通用盲文方案》GF 0019-2018 的系统化省写通则（按声母类别固定省某一声调），
 *   轻声不标，特殊音节与不省调例外按方案保留，易混音节强制保留。
 * - legacy：旧《现行盲文》习惯——默认省调，仅易混词/多音字等可能引起混淆处标调。
 *
 * 人工修正（override）优先级最高：改一处只影响该音节。
 */
import type { ParsedSyllable } from './syllable';
import type { ToneMode } from './types';

const OMIT_TONE_2 = new Set(['p', 'm', 't', 'n', 'h', 'q', 'ch', 'r', 'c']);
const OMIT_TONE_4 = new Set(['b', 'd', 'l', 'g', 'k', 'j', 'x', 'zh', 'sh', 'z', 's']);
/** 按通则不省调的例外音节（带声调） */
const KEEP_TONE_EXCEPTIONS = new Set(['e4', 'le4', 'zi4', 'tou2']);
/** 自成音节特殊省调：音节基式 -> 实际省写的声调 */
const SPECIAL_OMIT: Record<string, number> = {
  wo: 3,
  ye: 3,
  you: 3,
  yi: 1,
  er: 2,
};

/**
 * 易混音节参考表：这些音节即使按通则可省，也保留声调以区分音义/提供点位参照。
 * （可由出版社按本校词表继续扩充）
 */
export const CONFUSABLE_SYLLABLES: ReadonlySet<string> = new Set([
  'zai4', // 再（方案点名保留）
  'dao4', // 地道（名词）的"道"
  'shi4', // 是/事/世
  'shi2', // 时/十/石
  'li3', // 里/理/礼
  'you2', // 油/由/游
  'hua4', // 话/画
  'jing1', // 经/惊/精
  'xi1', // 西/希/吸
  'feng1', // 风/丰/封
  'sheng1', // 生/声/升
  'yuan2', // 园/圆/原
  'ming2', // 明/名
  'qing1', // 清/轻/青
  'xiang1', // 乡/香/相
]);

export interface ToneDecisionInput {
  parsed: ParsedSyllable;
  mode: ToneMode;
  /** 命中易混词表 */
  confusable: boolean;
  /** 人工强制：true 必标，false 必省，undefined 走规则 */
  manual?: boolean;
}

export function shouldMarkTone(input: ToneDecisionInput): boolean {
  const { parsed, mode, confusable, manual } = input;
  if (manual !== undefined) return manual;
  if (parsed.tone === 0) return false; // 轻声永不标
  if (confusable) return true;

  if (mode === 'legacy') return false;

  // 2018 模式
  const full = `${parsed.base}${parsed.tone}`;
  if (KEEP_TONE_EXCEPTIONS.has(full)) return true;

  // 零声母
  if (parsed.initial === '') {
    // o/ò 等叹词四个声调全省
    if (parsed.base === 'o') return false;
    const special = SPECIAL_OMIT[parsed.base];
    if (special !== undefined) return parsed.tone !== special;
    return parsed.tone !== 4; // 韵母自成音节省第四声
  }

  const special = SPECIAL_OMIT[parsed.base];
  if (special !== undefined) return parsed.tone !== special;

  if (parsed.initial === 'f') return parsed.tone !== 1;
  if (OMIT_TONE_2.has(parsed.initial)) return parsed.tone !== 2;
  if (OMIT_TONE_4.has(parsed.initial)) return parsed.tone !== 4;
  return true;
}
