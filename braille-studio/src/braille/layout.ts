/**
 * 排版引擎：盲文块流 -> 按盲文纸规格分页的方格矩阵。
 * 规则：
 * - 每行方数不超 cellsPerLine；词整体下移，词不拆在两行（默认）。
 * - 段首空 paragraphIndent 方；词间空一方；标点空方规则由块携带。
 * - 页码放每页第一行右端（数号+页码数字，右对齐），首行内容区相应缩短。
 * - 单个令牌超过整行可用宽度时，硬拆分并在下一行行首补连接号（36 点），同时告警。
 *
 * 在线分页：排版过程中直接跟踪"第几页/第几行"，页码预留与实际分页永远同步。
 */
import { CONNECTOR_DOTS, DIGIT_DOTS, NUMBER_SIGN } from './tables';
import type {
  BrailleBlock,
  LayoutCell,
  LayoutConfig,
  LayoutPage,
  LayoutResult,
} from './types';

export const PAPER_PRESETS: Readonly<Record<string, Omit<LayoutConfig, 'presetName'>>> = {
  '32×25 标准盲文纸': {
    cellsPerLine: 32,
    linesPerPage: 25,
    paragraphIndent: 2,
    showPageNumber: true,
  },
  '30×28 八开盲文纸': {
    cellsPerLine: 30,
    linesPerPage: 28,
    paragraphIndent: 2,
    showPageNumber: true,
  },
  '40×30 宽幅刻印': {
    cellsPerLine: 40,
    linesPerPage: 30,
    paragraphIndent: 2,
    showPageNumber: true,
  },
};

export const DEFAULT_CONFIG: LayoutConfig = {
  ...PAPER_PRESETS['32×25 标准盲文纸'],
  presetName: '32×25 标准盲文纸',
};

interface RenderCell {
  dots: number[];
  role?: LayoutCell['role'];
  tokenId?: string;
  charIndex?: number;
  blank?: boolean;
  connector?: boolean;
}

const blankCell = (): RenderCell => ({ dots: [], blank: true });

function pageNumberCells(pageNumber: number): RenderCell[] {
  const cells: RenderCell[] = [{ dots: NUMBER_SIGN, role: 'number-sign' }];
  for (const d of String(pageNumber)) cells.push({ dots: DIGIT_DOTS[d], role: 'digit' });
  return cells;
}

function toLayoutCell(c: RenderCell): LayoutCell {
  return {
    dots: c.dots,
    role: c.role,
    tokenId: c.tokenId,
    charIndex: c.charIndex,
    blank: Boolean(c.blank) || c.dots.length === 0,
  };
}

export function layout(blocks: BrailleBlock[], config: LayoutConfig): LayoutResult {
  const warnings: string[] = [];
  const width = config.cellsPerLine;
  const perPage = config.linesPerPage;
  // 页码最大占位：数号 1 方 + 3 位数字 + 前导空方 1 方
  const maxPageReserve = config.showPageNumber ? 5 : 0;

  const pages: LayoutPage[] = [];
  let pageNo = 1;
  let rowOnPage = 0;
  let line: RenderCell[] = [];
  let connector = false;
  let paragraphPending = false;

  const startNewPage = () => {
    pages.push({ pageNumber: pageNo, lines: [] });
    rowOnPage = 0;
  };
  startNewPage();

  const currentCapacity = () =>
    width - (config.showPageNumber && rowOnPage === 0 ? maxPageReserve : 0);

  const pushLine = () => {
    const cells = line.map(toLayoutCell);
    if (config.showPageNumber && rowOnPage === 0) {
      const pn = pageNumberCells(pageNo);
      const contentWidth = width - pn.length;
      while (cells.length < contentWidth) cells.push({ dots: [], blank: true });
      for (const c of pn) cells.push(toLayoutCell(c));
    }
    pages[pages.length - 1].lines.push({
      cells,
      hasPageNumber: config.showPageNumber && rowOnPage === 0,
      startsWithConnector: connector,
    });
    line = [];
    connector = false;
    rowOnPage += 1;
    if (rowOnPage >= perPage) {
      pageNo += 1;
      startNewPage();
    }
  };

  const ensureSpace = () => {
    // 行尾补空方不得超过当前行可用容量（标点后的空方尤其需要约束）
    if (line.length >= currentCapacity()) return;
    if (line.length > 0 && !line[line.length - 1].blank) line.push(blankCell());
  };
  const beginParagraph = () => {
    if (line.length > 0) pushLine();
    for (let k = 0; k < config.paragraphIndent; k += 1) line.push(blankCell());
  };

  for (const block of blocks) {
    if (block.type === 'paragraph') {
      paragraphPending = true;
      continue;
    }
    if (paragraphPending) {
      beginParagraph();
      paragraphPending = false;
    }

    if (block.type === 'space') {
      ensureSpace();
      continue;
    }

    if (block.type === 'punct') {
      if (block.spaceBefore) ensureSpace();
      const cells: RenderCell[] = block.cells.map((c) => ({ ...c }));
      if (cells.length > currentCapacity() - line.length) pushLine();
      line.push(...cells);
      if (block.spaceAfter) ensureSpace();
      continue;
    }

    const wordCells: RenderCell[] = block.cells.map((c) => ({ ...c }));
    const needsLeadingSpace = line.length > 0 && !line[line.length - 1].blank;
    const required = wordCells.length + (needsLeadingSpace ? 1 : 0);

    if (required <= currentCapacity() - line.length) {
      if (needsLeadingSpace) line.push(blankCell());
      line.push(...wordCells);
      continue;
    }

    pushLine(); // 整词下移，保证词不拆行
    if (wordCells.length <= currentCapacity()) {
      line.push(...wordCells);
      continue;
    }

    // 超长宽词（异常长数字/字母串）：硬拆分，续行行首加连接号
    warnings.push(`令牌 ${block.tokenId} 超过整行方数（${wordCells.length} 方），已硬拆分并加连接号`);
    let rest = wordCells;
    while (rest.length > 0) {
      const room = currentCapacity() - line.length;
      const take = rest.slice(0, Math.max(0, room));
      line.push(...take);
      rest = rest.slice(take.length);
      if (rest.length > 0) {
        pushLine();
        line.push({ dots: CONNECTOR_DOTS, role: 'connector', connector: true });
        connector = true;
      }
    }
  }
  if (line.length > 0) pushLine();

  return { pages, warnings };
}
