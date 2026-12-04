/** 六点盲文 <-> Unicode 盲文符号（U+2800 起，第 n 点对应位 2^(n-1)） */

export function dotsToUnicode(dots: number[] | undefined): string {
  if (!dots || dots.length === 0) return '⠀'; // U+2800 空方
  let code = 0x2800;
  for (const d of dots) code += 1 << (d - 1);
  return String.fromCodePoint(code);
}

export function cellsToUnicode(cells: { dots: number[] }[]): string {
  return cells.map((c) => dotsToUnicode(c.dots)).join('');
}
