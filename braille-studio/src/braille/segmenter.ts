/**
 * 分词器：汉字稿 -> 令牌流。
 * - 汉字：基于本地词表做最大正向匹配，词表未命中逐字成词（编辑页可手工拆/合）。
 * - 多音字：命中消歧词按词取读，否则取字典默认读音，候选读音全部带入供点选。
 * - 数字、拉丁字母、标点、段落各自归类成独立令牌。
 */
import { getReadings, isKnownChar } from '../data/dictionary';
import { POLYPHONE_WORDS, WORD_LIST } from '../data/words';
import { parseSyllable } from './syllable';
import type { CharReading, Token, TokenKind, ToneType } from './types';

let idCounter = 0;
export function nextTokenId(): string {
  idCounter += 1;
  return `tk${idCounter.toString(36)}`;
}

export function resetTokenIdCounter(): void {
  idCounter = 0;
}

const MAX_WORD_LEN = Math.max(...WORD_LIST.map((w) => [...w].length));

function isHan(ch: string): boolean {
  return /[一-鿿]/.test(ch);
}
function isDigit(ch: string): boolean {
  return /[0-9]/.test(ch);
}
function isLatin(ch: string): boolean {
  return /[A-Za-z]/.test(ch);
}
function isPunct(ch: string): boolean {
  return /[　-〿＀-￯]/.test(ch) || /[!-/:-@[-`{-~]/.test(ch);
}

function buildReading(char: string, pinyin: string): CharReading {
  const candidates = getReadings(char);
  const m = /^([a-z]+)([0-4])$/.exec(pinyin);
  const tone = (m ? Number(m[2]) : -1) as ToneType;
  let initial = '';
  let final = '';
  if (m) {
    const parsed = parseSyllable(pinyin);
    initial = parsed.initial;
    final = parsed.final;
  }
  return {
    char,
    pinyin,
    initial,
    final,
    tone,
    polyphone: candidates.length > 1,
    candidates: candidates.length ? candidates : [],
  };
}

/** 为一段汉字（词或单字）解析逐字读音 */
export function resolveReadings(text: string): CharReading[] {
  const chars = [...text];
  const disambig = POLYPHONE_WORDS[text];
  return chars.map((char, i) => {
    const candidates = getReadings(char);
    if (!isKnownChar(char)) {
      return { char, pinyin: '', initial: '', final: '', tone: -1, polyphone: false, candidates: [] };
    }
    const pinyin = disambig?.[i] ?? candidates[0];
    return buildReading(char, pinyin);
  });
}

function makeToken(kind: TokenKind, text: string): Token {
  return {
    id: nextTokenId(),
    kind,
    text,
    readings: kind === 'word' ? resolveReadings(text) : [],
  };
}

function segmentHan(text: string, start: number): [string, number] {
  const chars = [...text.slice(start)];
  for (let len = Math.min(MAX_WORD_LEN, chars.length); len > 1; len -= 1) {
    const candidate = chars.slice(0, len).join('');
    if (WORD_LIST.includes(candidate)) {
      return [candidate, start + len];
    }
  }
  return [chars[0], start + 1];
}

/** 主入口：整篇文稿 -> 令牌（含段落标记） */
export function tokenize(source: string): Token[] {
  resetTokenIdCounter();
  const tokens: Token[] = [];
  const text = source.replace(/\r\n/g, '\n');
  let i = 0;
  const n = text.length;

  while (i < n) {
    const ch = text[i];
    if (ch === '\n') {
      tokens.push(makeToken('paragraph', '\n'));
      i += 1;
      continue;
    }
    if (ch === ' ' || ch === '　' || ch === '\t') {
      i += 1; // 空白不产生令牌（词间空方由盲文规则决定）
      continue;
    }
    if (isHan(ch)) {
      const [word, next] = segmentHan(text, i);
      tokens.push(makeToken('word', word));
      i = next;
      continue;
    }
    if (isDigit(ch)) {
      let j = i;
      while (j < n && (isDigit(text[j]) || text[j] === '.')) j += 1;
      tokens.push(makeToken('number', text.slice(i, j)));
      i = j;
      continue;
    }
    if (isLatin(ch)) {
      let j = i;
      while (j < n && isLatin(text[j])) j += 1;
      tokens.push(makeToken('latin', text.slice(i, j)));
      i = j;
      continue;
    }
    if (isPunct(ch)) {
      tokens.push(makeToken('punct', ch));
      i += 1;
      continue;
    }
    // 未识别字符：单独成词并标记缺字典
    tokens.push(makeToken('word', ch));
    i += 1;
  }
  return tokens;
}

/** 手工拆分：把一个 word 令牌在指定字界拆成两个 */
export function splitToken(token: Token, atCharIndex: number): Token[] {
  if (token.kind !== 'word' || atCharIndex <= 0 || atCharIndex >= token.text.length) {
    return [token];
  }
  const left = token.text.slice(0, atCharIndex);
  const right = token.text.slice(atCharIndex);
  return [
    { id: nextTokenId(), kind: 'word', text: left, readings: resolveReadings(left) },
    { id: nextTokenId(), kind: 'word', text: right, readings: resolveReadings(right) },
  ];
}

/** 手工合并：相邻两个 word 令牌连成一个词 */
export function mergeTokens(a: Token, b: Token): Token {
  const text = a.text + b.text;
  return { id: nextTokenId(), kind: 'word', text, readings: resolveReadings(text) };
}
