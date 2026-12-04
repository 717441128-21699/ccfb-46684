/**
 * 数字式拼音音节解析：拆成声母、韵方键、声调。
 * 输入形如 "zhang3"、"lv4"、"de"（无声调数字时 tone=-1）。
 * 处理：j/q/x 后 u→ü、y/w 零声母还原、iu/ui/un 复元音标写、zh..s 前 i 省韵母。
 */
import { FINAL_DOTS, INITIAL_DOTS } from './tables';
import type { ToneType } from './types';

export interface ParsedSyllable {
  initial: string;
  /** FINAL_DOTS 的键；空串表示该音节无韵方（zi ci si zhi chi shi ri） */
  final: string;
  tone: ToneType;
  /** 不带声调的音节，如 "zhang"、"lv" */
  base: string;
}

const INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's'];

/** 复元音/省写形式还原到韵方键 */
function normalizeFinal(initial: string, rest: string): string {
  let r = rest;
  // j q x 后的 u 实为 ü
  if ((initial === 'j' || initial === 'q' || initial === 'x') && r.startsWith('u')) {
    r = 'v' + r.slice(1);
  }
  if (r === 'iu') return 'iou';
  if (r === 'ui') return 'uei';
  if (r === 'un') return 'uen';
  return r;
}

/** 零声母（y/w/a/o/e 起头）还原为韵方键 */
function zeroInitialFinal(letters: string): string {
  const yMap: Record<string, string> = {
    yi: 'i',
    ya: 'ia',
    ye: 'ie',
    yao: 'iao',
    you: 'iou',
    yan: 'ian',
    yin: 'in',
    yang: 'iang',
    ying: 'ing',
    yong: 'iong',
    yu: 'v',
    yue: 've',
    yuan: 'van',
    yun: 'vn',
  };
  const wMap: Record<string, string> = {
    wu: 'u',
    wa: 'ua',
    wo: 'uo',
    wai: 'uai',
    wei: 'uei',
    wan: 'uan',
    wen: 'uen',
    wang: 'uang',
    weng: 'ueng',
  };
  if (yMap[letters]) return yMap[letters];
  if (wMap[letters]) return wMap[letters];
  // a/o/e 自成音节
  return letters;
}

export function parseSyllable(input: string): ParsedSyllable {
  const m = /^([a-z]+)([0-4])?$/.exec(input.toLowerCase());
  if (!m) throw new Error(`无法解析的拼音音节: ${input}`);
  const letters = m[1];
  const tone = (m[2] ? Number(m[2]) : -1) as ToneType;

  const initial = INITIALS.find((ini) => letters.startsWith(ini)) ?? '';

  if (initial === '') {
    return { initial: '', final: zeroInitialFinal(letters), tone, base: letters };
  }

  const rest = letters.slice(initial.length);
  // zh ch sh r z c s + i：i 省写，声母自成音节
  if (rest === 'i' && ['zh', 'ch', 'sh', 'r', 'z', 'c', 's'].includes(initial)) {
    return { initial, final: '', tone, base: letters };
  }
  return { initial, final: normalizeFinal(initial, rest), tone, base: letters };
}

/** 校验：声韵母点位在表中都查得到（供测试与转换期防御） */
export function assertDotsKnown(p: ParsedSyllable): void {
  if (p.initial && !(p.initial in INITIAL_DOTS)) {
    throw new Error(`声母点位缺失: ${p.initial}`);
  }
  if (p.final && !(p.final in FINAL_DOTS)) {
    throw new Error(`韵母点位缺失: ${p.final}（音节 ${p.base}）`);
  }
}
