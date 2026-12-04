/**
 * 全局校对状态：文稿 -> 分词令牌 -> 人工修正 -> 转换/排版参数。
 * 人工修正按令牌 id 隔离存储，改一处只影响该令牌；重新分词会重置修正。
 */
import { create } from 'zustand';
import { mergeTokens, splitToken, tokenize } from '../braille/segmenter';
import { DEFAULT_CONFIG } from '../braille/layout';
import type { CharReading, LayoutConfig, Token, TokenOverride, ToneMode } from '../braille/types';

interface StudioState {
  sourceText: string;
  docTitle: string;
  tokens: Token[];
  overrides: Record<string, TokenOverride>;
  toneMode: ToneMode;
  emitLowerLetterSign: boolean;
  layoutConfig: LayoutConfig;
  selectedTokenId: string | null;

  setSource: (title: string, text: string) => void;
  retokenize: () => void;
  selectToken: (id: string | null) => void;
  setReading: (tokenId: string, charIndex: number, pinyin: string) => void;
  setToneForce: (tokenId: string, charIndex: number, force: boolean | undefined) => void;
  splitSelected: (atCharIndex: number) => void;
  mergeSelectedWithNext: () => void;
  setToneMode: (mode: ToneMode) => void;
  toggleLowerLetterSign: () => void;
  setLayoutConfig: (cfg: Partial<LayoutConfig>) => void;
  resetOverrides: () => void;
}

export const useStudioStore = create<StudioState>((set, get) => ({
  sourceText: '',
  docTitle: '未命名文稿',
  tokens: [],
  overrides: {},
  toneMode: '2018',
  emitLowerLetterSign: false,
  layoutConfig: DEFAULT_CONFIG,
  selectedTokenId: null,

  setSource: (title, text) =>
    set({
      docTitle: title,
      sourceText: text,
      tokens: tokenize(text),
      overrides: {},
      selectedTokenId: null,
    }),

  retokenize: () => set({ tokens: tokenize(get().sourceText), overrides: {}, selectedTokenId: null }),

  selectToken: (id) => set({ selectedTokenId: id }),

  setReading: (tokenId, charIndex, pinyin) =>
    set((s) => {
      const next: Record<string, TokenOverride> = {
        ...s.overrides,
        [tokenId]: {
          ...s.overrides[tokenId],
          readings: { ...(s.overrides[tokenId]?.readings ?? {}), [charIndex]: pinyin },
        },
      };
      // 同步令牌读音（供左侧汉字栏显示新拼音）
      const tokens = s.tokens.map((t) =>
        t.id === tokenId
          ? {
              ...t,
              readings: t.readings.map((r, i) =>
                i === charIndex
                  ? { ...r, pinyin, tone: Number(pinyin.slice(-1)) as CharReading['tone'], polyphone: r.candidates.length > 1 }
                  : r,
              ),
            }
          : t,
      );
      return { overrides: next, tokens };
    }),

  setToneForce: (tokenId, charIndex, force) =>
    set((s) => {
      const tones = { ...(s.overrides[tokenId]?.tones ?? {}) };
      if (force === undefined) delete tones[charIndex];
      else tones[charIndex] = force;
      return {
        overrides: {
          ...s.overrides,
          [tokenId]: { ...s.overrides[tokenId], tones },
        },
      };
    }),

  splitSelected: (atCharIndex) =>
    set((s) => {
      const idx = s.tokens.findIndex((t) => t.id === s.selectedTokenId);
      if (idx < 0) return {};
      const parts = splitToken(s.tokens[idx], atCharIndex);
      if (parts.length !== 2) return {};
      const tokens = [...s.tokens.slice(0, idx), ...parts, ...s.tokens.slice(idx + 1)];
      const overrides = { ...s.overrides };
      delete overrides[s.tokens[idx].id];
      return { tokens, overrides, selectedTokenId: parts[0].id };
    }),

  mergeSelectedWithNext: () =>
    set((s) => {
      const idx = s.tokens.findIndex((t) => t.id === s.selectedTokenId);
      if (idx < 0 || idx + 1 >= s.tokens.length) return {};
      const a = s.tokens[idx];
      const b = s.tokens[idx + 1];
      if (a.kind !== 'word' || b.kind !== 'word') return {};
      const merged = mergeTokens(a, b);
      const tokens = [...s.tokens.slice(0, idx), merged, ...s.tokens.slice(idx + 2)];
      const overrides = { ...s.overrides };
      delete overrides[a.id];
      delete overrides[b.id];
      return { tokens, overrides, selectedTokenId: merged.id };
    }),

  setToneMode: (mode) => set({ toneMode: mode }),
  toggleLowerLetterSign: () => set((s) => ({ emitLowerLetterSign: !s.emitLowerLetterSign })),

  setLayoutConfig: (cfg) => set((s) => ({ layoutConfig: { ...s.layoutConfig, ...cfg } })),

  resetOverrides: () => set({ overrides: {} }),
}));
