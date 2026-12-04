/**
 * BRF 点字文件编码：NABCC / NISO Z39.47 Braille ASCII。
 * 一方盲符映射为一个 ASCII 字符，空方映射为空格，供刻印机直接消费。
 * 表来自 liblouis text_nabcc.dis（北美计算机盲文码，与国标 BRF 通行做法一致）。
 */

const NABCC: ReadonlyArray<readonly [string, number[]]> = [
  [' ', []],
  ['!', [2, 3, 4, 6]],
  ['"', [5]],
  ['#', [3, 4, 5, 6]],
  ['$', [1, 2, 4, 6]],
  ['%', [1, 4, 6]],
  ['&', [1, 2, 3, 4, 6]],
  ["'", [3]],
  ['(', [1, 2, 3, 5, 6]],
  [')', [2, 3, 4, 5, 6]],
  ['*', [1, 6]],
  ['+', [3, 4, 6]],
  [',', [6]],
  ['-', [3, 6]],
  ['.', [4, 6]],
  ['/', [3, 4]],
  ['0', [3, 5, 6]],
  ['1', [2]],
  ['2', [2, 3]],
  ['3', [2, 5]],
  ['4', [2, 5, 6]],
  ['5', [2, 6]],
  ['6', [2, 3, 5]],
  ['7', [2, 3, 5, 6]],
  ['8', [2, 3, 6]],
  ['9', [3, 5]],
  [':', [1, 5, 6]],
  [';', [5, 6]],
  ['<', [1, 2, 6]],
  ['=', [1, 2, 3, 4, 5, 6]],
  ['>', [3, 4, 5]],
  ['?', [1, 4, 5, 6]],
  ['@', [4, 7]],
  ['a', [1]],
  ['b', [1, 2]],
  ['c', [1, 4]],
  ['d', [1, 4, 5]],
  ['e', [1, 5]],
  ['f', [1, 2, 4]],
  ['g', [1, 2, 4, 5]],
  ['h', [1, 2, 5]],
  ['i', [2, 4]],
  ['j', [2, 4, 5]],
  ['k', [1, 3]],
  ['l', [1, 2, 3]],
  ['m', [1, 3, 4]],
  ['n', [1, 3, 4, 5]],
  ['o', [1, 3, 5]],
  ['p', [1, 2, 3, 4]],
  ['q', [1, 2, 3, 4, 5]],
  ['r', [1, 2, 3, 5]],
  ['s', [2, 3, 4]],
  ['t', [2, 3, 4, 5]],
  ['u', [1, 3, 6]],
  ['v', [1, 2, 3, 6]],
  ['w', [2, 4, 5, 6]],
  ['x', [1, 3, 4, 6]],
  ['y', [1, 3, 4, 5, 6]],
  ['z', [1, 3, 5, 6]],
  ['{', [2, 4, 6]],
  ['|', [1, 2, 5, 6]],
  ['}', [1, 2, 4, 5, 6]],
  ['~', [4, 5]],
];

const DOTS_TO_ASCII: ReadonlyMap<string, string> = new Map(
  NABCC.map(([ch, dots]) => [[...dots].sort((a, b) => a - b).join(','), ch] as const),
);

function keyOf(dots: number[]): string {
  return [...dots].sort((a, b) => a - b).join(',');
}

/** 单点位数组 -> BRF ASCII 字符；未收录点位降级为问号（注意 NABCC 中 1456 点本身也是问号） */
export function dotsToAscii(dots: number[]): string {
  if (dots.length === 0) return ' ';
  return DOTS_TO_ASCII.get(keyOf(dots)) ?? '?';
}

/** 该点位是否在 NABCC 表中有合法编码（用于导出前校验，避免把合法问号误判为缺失） */
export function isEncodable(dots: number[]): boolean {
  if (dots.length === 0) return true;
  return DOTS_TO_ASCII.has(keyOf(dots));
}

/** 一行盲方 -> BRF 文本行（空方即空格） */
export function cellsToBrfLine(cells: { dots: number[] }[]): string {
  return cells.map((c) => dotsToAscii(c.dots)).join('');
}
