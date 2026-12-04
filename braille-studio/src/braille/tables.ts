/**
 * 盲文点位表（六点制：左列 1/2/3，右列 4/5/6）。
 * 依据《中国盲文》GB/T 15720-1995 与《国家通用盲文方案》GF 0019-2018。
 *
 * 约定：j/q/x 与 g/k/h 共用声方，由后面的韵方区分（j q x 只接 i/ü 系韵母）。
 */

/** 声母 -> 点位 */
export const INITIAL_DOTS: Readonly<Record<string, number[]>> = {
  b: [1, 2],
  p: [1, 2, 3, 4],
  m: [1, 3, 4],
  f: [1, 2, 4],
  d: [1, 4, 5],
  t: [2, 3, 4, 5],
  n: [1, 3, 4, 5],
  l: [1, 2, 3],
  g: [1, 2, 4, 5], // g/j 同形
  j: [1, 2, 4, 5],
  k: [1, 3], // k/q 同形
  q: [1, 3],
  h: [1, 2, 5], // h/x 同形
  x: [1, 2, 5],
  zh: [3, 4],
  ch: [1, 2, 3, 4, 5],
  sh: [1, 5, 6],
  r: [2, 4, 5],
  z: [1, 3, 5, 6],
  c: [1, 4],
  s: [2, 3, 4],
};

/**
 * 韵母 -> 点位（以"实际韵方"为键，零声母 y/w 形式与介音形式同形）。
 */
export const FINAL_DOTS: Readonly<Record<string, number[]>> = {
  a: [3, 5],
  o: [2, 6],
  e: [2, 6], // e/o/ê 同符
  ai: [2, 4, 6],
  ei: [2, 3, 4, 6],
  ao: [2, 3, 5],
  ou: [1, 2, 3, 5, 6],
  an: [1, 2, 3, 6],
  en: [3, 5, 6],
  ang: [2, 3, 6],
  eng: [3, 4, 5, 6],
  ong: [2, 5, 6], // weng/-ong 同符
  i: [2, 4], // yi/-i
  ia: [1, 2, 4, 6],
  ie: [1, 5],
  iao: [3, 4, 5],
  iou: [1, 2, 5, 6], // you/-iu
  ian: [1, 4, 6],
  in: [1, 2, 6],
  iang: [1, 3, 4, 6],
  ing: [1, 6],
  iong: [1, 4, 5, 6],
  u: [1, 3, 6], // wu/-u
  ua: [1, 2, 3, 4, 5, 6],
  uo: [1, 3, 5],
  uai: [1, 3, 4, 5, 6],
  uei: [2, 4, 5, 6], // wei/-ui
  uan: [1, 2, 4, 5, 6],
  uen: [2, 5], // wen/-un
  uang: [2, 3, 5, 6],
  ueng: [2, 5, 6],
  v: [3, 4, 6], // yu/-ü
  ve: [2, 3, 4, 5, 6], // yue/-üe
  van: [1, 2, 3, 4, 6], // yuan/-üan
  vn: [4, 5, 6], // yun/-ün
  er: [1, 2, 3, 5],
};

/** 声调符（写在韵方之后；轻声不标） */
export const TONE_DOTS: Readonly<Record<number, number[]>> = {
  1: [1],
  2: [2],
  3: [3],
  4: [2, 3],
};

/** 数号 ⠼ */
export const NUMBER_SIGN: number[] = [3, 4, 5, 6];
/** 大写字母号 ⠠ */
export const CAPITAL_SIGN: number[] = [6];
/** 小写字母号 ⠰ */
export const LOWER_LETTER_SIGN: number[] = [5, 6];
/** 换行连接号 ⠤ */
export const CONNECTOR_DOTS: number[] = [3, 6];

/** 数字 0-9 的点位（国际通用 a-j 点位） */
export const DIGIT_DOTS: Readonly<Record<string, number[]>> = {
  '1': [1],
  '2': [1, 2],
  '3': [1, 4],
  '4': [1, 4, 5],
  '5': [1, 5],
  '6': [1, 2, 4],
  '7': [1, 2, 4, 5],
  '8': [1, 2, 5],
  '9': [2, 4],
  '0': [2, 4, 5],
};

/** 拉丁字母（小写形式）点位，与国际盲文一致 */
export const LATIN_DOTS: Readonly<Record<string, number[]>> = {
  a: [1],
  b: [1, 2],
  c: [1, 4],
  d: [1, 4, 5],
  e: [1, 5],
  f: [1, 2, 4],
  g: [1, 2, 4, 5],
  h: [1, 2, 5],
  i: [2, 4],
  j: [2, 4, 5],
  k: [1, 3],
  l: [1, 2, 3],
  m: [1, 3, 4],
  n: [1, 3, 4, 5],
  o: [1, 3, 5],
  p: [1, 2, 3, 4],
  q: [1, 2, 3, 4, 5],
  r: [1, 2, 3, 5],
  s: [2, 3, 4],
  t: [2, 3, 4, 5],
  u: [1, 3, 6],
  v: [1, 2, 3, 6],
  w: [2, 4, 5, 6],
  x: [1, 3, 4, 6],
  y: [1, 3, 4, 5, 6],
  z: [1, 3, 5, 6],
};

/**
 * 盲文标点（部分为两方）。键为常见印刷标点。
 * 每一项是若干"方"，每方一个点位数组。
 */
export const PUNCT_DOTS: Readonly<Record<string, number[][]>> = {
  '。': [[5], [2, 3]],
  '，': [[5], []],
  '、': [[6], []],
  '？': [[5], [3]],
  '！': [[5, 6], [2]],
  '；': [[5, 6], []],
  '：': [[6], [3]],
  '…': [[5], [5], [5]],
  '·': [[5], [2]],
  '-': [[3, 6]], // 连接号 / 半字线
  '—': [[6], [3, 6]], // 破折号
  '（': [[5, 6], [3, 6]],
  '）': [[3, 6], [2, 3]],
  '《': [[5], [3, 6]],
  '》': [[3, 6], [2]],
  '"': [[5, 6], [3]], // 开双引号（运行时区分开闭）
  '“': [[5, 6], [3]],
  '”': [[6], [2, 3]],
  "'": [[5, 6], [2, 6]],
  '‘': [[5, 6], [2, 6]],
  '’': [[3, 5], [2, 3]],
  '【': [[5, 6], [2, 3]],
  '】': [[5, 6], [2, 3]],
};

/** 西文/ASCII 标点自动折算到盲文标点 */
export const ASCII_PUNCT_MAP: Readonly<Record<string, string>> = {
  '.': '。',
  ',': '，',
  '?': '？',
  '!': '！',
  ';': '；',
  ':': '：',
  '(': '（',
  ')': '）',
  // 直引号 " ' 不在此映射，交给转换器的 quotePunct 做开闭配对
  '-': '-',
  '—': '—',
};

/** 汉字标点前后空方规则（盲文分词连写约定） */
export interface PunctSpacing {
  spaceBefore: boolean;
  spaceAfter: boolean;
}

export function getPunctSpacing(ch: string, isClosing: boolean): PunctSpacing {
  switch (ch) {
    // 句中/句末停顿：前不空，后空
    case '，':
    case '。':
    case '？':
    case '！':
    case '；':
    case '：':
    case '、':
    case '…':
      return { spaceBefore: false, spaceAfter: true };
    // 引号/括号/书名号："前前后后"——前引号前空后不空，后引号前不空后空
    case '“':
    case '‘':
    case '（':
    case '《':
    case '【':
      return { spaceBefore: true, spaceAfter: false };
    case '”':
    case '’':
    case '）':
    case '》':
    case '】':
      return { spaceBefore: false, spaceAfter: true };
    default:
      void isClosing;
      return { spaceBefore: false, spaceAfter: false };
  }
}
