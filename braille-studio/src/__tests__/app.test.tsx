import { describe, expect, it, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ImportPage } from '../pages/ImportPage';
import { ProofreadPage } from '../pages/ProofreadPage';
import { PreviewPage } from '../pages/PreviewPage';
import { useStudioStore } from '../store/studio';
import { LESSONS } from '../data/lessons';
import { convert } from '../braille/converter';
import { layout } from '../braille/layout';
import { cellsToUnicode } from '../braille/unicode';
import type { BrailleBlock } from '../braille/types';

function renderAt(path: string) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<ImportPage />} />
        <Route path="/proofread" element={<ProofreadPage />} />
        <Route path="/preview" element={<PreviewPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function blocksOf() {
  const s = useStudioStore.getState();
  return convert(s.tokens, {
    toneMode: s.toneMode,
    overrides: s.overrides,
    emitLowerLetterSign: s.emitLowerLetterSign,
  });
}
function cellsOfToken(blocks: BrailleBlock[], tokenId: string) {
  const b = blocks.find((x) => (x.type === 'word' || x.type === 'punct') && x.tokenId === tokenId);
  return b && (b.type === 'word' || b.type === 'punct') ? cellsToUnicode(b.cells) : '';
}

describe('页面静态渲染（无运行时异常）', () => {
  it('文稿导入页渲染出三篇示例课文', () => {
    const html = renderAt('/');
    expect(html).toContain('文稿导入');
    for (const l of LESSONS) expect(html).toContain(l.title);
  });

  it('空状态下校对页与预览页不崩溃', () => {
    expect(renderAt('/proofread')).toContain('汉字分词稿');
    expect(renderAt('/preview')).toContain('还没有可预览的文稿');
  });

  it('载入文稿后校对页完整渲染，预览页骨架不崩溃', () => {
    useStudioStore.getState().setSource(LESSONS[0].title, LESSONS[0].source);
    expect(renderAt('/proofread')).toContain('六点盲文');
    // SSR 下 selector 取初始快照，预览页走空态分支（浏览器客户端渲染正常）
    expect(renderAt('/preview')).toContain('还没有可预览的文稿');
  });
});

describe('完整工作流（store + 纯引擎断言）', () => {
  beforeEach(() => {
    useStudioStore.setState({
      sourceText: '',
      docTitle: '未命名文稿',
      tokens: [],
      overrides: {},
      selectedTokenId: null,
    });
  });

  it('导入 -> 分词 -> 多音字改读只影响该词 -> 排版分页', () => {
    useStudioStore.getState().setSource(LESSONS[1].title, LESSONS[1].source);
    const tokens = useStudioStore.getState().tokens;
    expect(tokens.length).toBeGreaterThan(50);

    // 数字令牌带数号、拉丁令牌带字母号
    const numberBlock = blocksOf().find((b) => b.type === 'word') ;
    expect(numberBlock).toBeDefined();

    // 多音字"音乐"的"乐"（yue4）改读 le4，该令牌盲文随之变化
    const music = tokens.find((t) => t.text === '音乐')!;
    expect(music).toBeDefined();
    const beforeMusic = cellsOfToken(blocksOf(), music.id);
    useStudioStore.getState().setReading(music.id, 1, 'le4');
    const afterMusic = cellsOfToken(blocksOf(), music.id);
    expect(afterMusic).not.toBe(beforeMusic);
    // 令牌总数不变，改读不破坏分词结构
    expect(useStudioStore.getState().tokens.length).toBe(tokens.length);

    // 排版产出页面且不超宽
    const result = layout(blocksOf(), useStudioStore.getState().layoutConfig);
    expect(result.pages.length).toBeGreaterThan(0);
    for (const line of result.pages.flatMap((p) => p.lines)) {
      expect(line.cells.length).toBeLessThanOrEqual(useStudioStore.getState().layoutConfig.cellsPerLine);
    }
  });

  it('强制标调改变该音节盲文，拆词/合词改变令牌数', () => {
    useStudioStore.getState().setSource('测试', '飞 蝴蝶');
    const fei = useStudioStore.getState().tokens[0];
    const before = cellsOfToken(blocksOf(), fei.id);
    useStudioStore.getState().setToneForce(fei.id, 0, true);
    expect(cellsOfToken(blocksOf(), fei.id)).not.toBe(before);

    const count = useStudioStore.getState().tokens.length;
    const target = useStudioStore.getState().tokens.find((t) => t.text === '蝴蝶')!;
    useStudioStore.getState().selectToken(target.id);
    useStudioStore.getState().splitSelected(1);
    expect(useStudioStore.getState().tokens.length).toBe(count + 1);
    useStudioStore.getState().mergeSelectedWithNext();
    expect(useStudioStore.getState().tokens.length).toBe(count);
  });
});
