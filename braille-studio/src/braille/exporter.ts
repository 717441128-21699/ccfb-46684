/**
 * 导出器：把排版结果导出为刻印机/校对可消费的文件。
 * - BRF：NABCC/NISO Z39.47 Braille ASCII，页间换页符 \f，刻印机通用。
 * - BRL：Unicode 六点盲文文本，便于屏幕审阅与存档。
 * - JSON：保留令牌、人工修正与版面信息的工程交换格式。
 */
import { dotsToAscii } from './ascii';
import { dotsToUnicode } from './unicode';
import type { ConvertOptions, LayoutCell, LayoutResult } from './types';

function toAsciiLine(cells: LayoutCell[], width: number): string {
  const raw = cells.map((c) => dotsToAscii(c.dots)).join('');
  return raw.padEnd(width, ' ');
}

function toUnicodeLine(cells: LayoutCell[], width: number): string {
  const raw = cells.map((c) => dotsToUnicode(c.dots)).join('');
  return raw.padEnd(width, '⠀');
}

export function exportBrf(result: LayoutResult, width: number): string {
  return result.pages
    .map((page) => page.lines.map((line) => toAsciiLine(line.cells, width)).join('\r\n'))
    .join('\f');
}

export function exportUnicodeBraille(result: LayoutResult, width: number): string {
  return result.pages
    .map((page) => page.lines.map((line) => toUnicodeLine(line.cells, width)).join('\n'))
    .join('\n\f\n');
}

export interface ProjectExport {
  format: 'braille-studio-project';
  version: 1;
  exportedAt: string;
  options: ConvertOptions;
  layout: {
    pageCount: number;
    warnings: string[];
    pages: {
      pageNumber: number;
      lines: { unicode: string; ascii: string }[];
    }[];
  };
}

export function exportProject(result: LayoutResult, width: number, options: ConvertOptions, source: string): ProjectExport {
  return {
    format: 'braille-studio-project',
    version: 1,
    exportedAt: new Date().toISOString(),
    options,
    layout: {
      pageCount: result.pages.length,
      warnings: result.warnings,
      pages: result.pages.map((page) => ({
        pageNumber: page.pageNumber,
        lines: page.lines.map((line) => ({
          unicode: toUnicodeLine(line.cells, width),
          ascii: toAsciiLine(line.cells, width),
        })),
      })),
    },
    source,
  } as ProjectExport;
}

/** 浏览器端触发下载 */
export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
