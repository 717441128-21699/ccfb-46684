/**
 * 核心领域类型：分词令牌、拼音读音、盲文渲染块、排版结果。
 */

/** 声调：1-4 为四声，0 为轻声，-1 表示未知（生僻字缺字典） */
export type ToneType = 0 | 1 | 2 | 3 | 4 | -1;

export type TokenKind = 'word' | 'number' | 'latin' | 'punct' | 'paragraph';

/** 单字读音 */
export interface CharReading {
  char: string;
  /** 数字式拼音，如 "zhang3"、"lv4"；空串表示字典未收录 */
  pinyin: string;
  initial: string;
  final: string;
  tone: ToneType;
  /** 字典中该字是否有多个读音 */
  polyphone: boolean;
  /** 全部候选读音（数字式拼音） */
  candidates: string[];
}

export interface Token {
  id: string;
  kind: TokenKind;
  /** 原始表面文本 */
  text: string;
  /** word 令牌的逐字读音，其余类型为空数组 */
  readings: CharReading[];
}

/** 校对员对单个令牌的人工修正（改一处只影响这一处） */
export interface TokenOverride {
  /** charIndex -> 选定的数字式拼音（多音字改读） */
  readings?: Record<number, string>;
  /** charIndex -> true 强制标调 / false 强制省调 */
  tones?: Record<number, boolean>;
}

export type CellRole =
  | 'initial'
  | 'final'
  | 'tone'
  | 'number-sign'
  | 'digit'
  | 'letter-sign'
  | 'letter'
  | 'punct'
  | 'connector'
  | 'unknown';

export interface BrailleCell {
  dots: number[];
  role: CellRole;
  /** 来源令牌 id（空格/缩进方没有） */
  tokenId?: string;
  /** word 令牌内的音节序号 */
  charIndex?: number;
}

/** 转换器输出的块流，交给排版引擎消费 */
export type BrailleBlock =
  | { type: 'word'; tokenId: string; cells: BrailleCell[] }
  | { type: 'punct'; tokenId: string; cells: BrailleCell[]; spaceBefore: boolean; spaceAfter: boolean }
  | { type: 'space' }
  | { type: 'paragraph' };

export interface LayoutConfig {
  /** 每行方数 */
  cellsPerLine: number;
  /** 每页行数 */
  linesPerPage: number;
  /** 段首空两方 */
  paragraphIndent: number;
  /** 页码放第一行右端 */
  showPageNumber: boolean;
  presetName: string;
}

export interface LayoutCell {
  dots: number[];
  role?: CellRole;
  tokenId?: string;
  charIndex?: number;
  /** 空方（缩进、分词空格） */
  blank: boolean;
}

export interface LayoutLine {
  cells: LayoutCell[];
  /** 本行是否承载页码（每页第一行） */
  hasPageNumber: boolean;
  /** 行首连接号（超长令牌硬拆分时） */
  startsWithConnector: boolean;
}

export interface LayoutPage {
  pageNumber: number;
  lines: LayoutLine[];
}

export interface LayoutResult {
  pages: LayoutPage[];
  /** 排版告警（硬拆分、未识别字符等） */
  warnings: string[];
}

export type ToneMode = '2018' | 'legacy';

export interface ConvertOptions {
  toneMode: ToneMode;
  overrides: Record<string, TokenOverride>;
  /** 小写字母前是否显式写小写字母号（不混淆时可省写） */
  emitLowerLetterSign: boolean;
}
