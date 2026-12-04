/**
 * 转换校对页：左侧汉字分词稿，右侧六点盲文方格，点词两边联动高亮。
 * 支持多音字点选改读、人工标调/省调、分词拆分/合并，所有修正只作用于当前令牌。
 */
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { convert } from '../braille/converter';
import { cellsToUnicode } from '../braille/unicode';
import { parseSyllable } from '../braille/syllable';
import { DotCell } from '../components/DotCell';
import { useStudioStore } from '../store/studio';
import type { BrailleBlock, Token } from '../braille/types';

function PinyinBadge({ pinyin }: { pinyin: string }) {
  if (!pinyin) return <span className="pinyin pinyin--unknown">缺字典</span>;
  return <span className="pinyin">{pinyin}</span>;
}

function TokenEditor({ token }: { token: Token }) {
  const setReading = useStudioStore((s) => s.setReading);
  const setToneForce = useStudioStore((s) => s.setToneForce);
  const splitSelected = useStudioStore((s) => s.splitSelected);
  const mergeSelectedWithNext = useStudioStore((s) => s.mergeSelectedWithNext);
  const overrides = useStudioStore((s) => s.overrides);

  if (token.kind !== 'word') {
    return (
      <div className="editor-panel">
        <p className="hint">
          {token.kind === 'number' ? '数字令牌：已自动加数号。' : token.kind === 'latin' ? '拉丁字母令牌：已自动加字母号。' : '标点令牌。'}
        </p>
      </div>
    );
  }

  return (
    <div className="editor-panel">
      <h4>逐字校对：{token.text}</h4>
      {token.readings.map((r, i) => {
        const override = overrides[token.id];
        const toneForce = override?.tones?.[i];
        return (
          <div key={i} className="char-row">
            <span className="char-row__han">{r.char}</span>
            <PinyinBadge pinyin={r.pinyin} />
            {r.polyphone && r.candidates.length > 1 && (
              <label className="char-row__select">
                多音字改读
                <select
                  value={r.pinyin}
                  onChange={(e) => setReading(token.id, i, e.target.value)}
                >
                  {r.candidates.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {r.pinyin && (
              <div className="tone-btns">
                <button
                  className={`chip ${toneForce === true ? 'chip--on' : ''}`}
                  onClick={() => setToneForce(token.id, i, true)}
                >
                  强制标调
                </button>
                <button
                  className={`chip ${toneForce === false ? 'chip--on' : ''}`}
                  onClick={() => setToneForce(token.id, i, false)}
                >
                  强制省调
                </button>
                {toneForce !== undefined && (
                  <button className="chip chip--ghost" onClick={() => setToneForce(token.id, i, undefined)}>
                    跟随规则
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
      <div className="row editor-actions">
        {token.text.length > 1 && (
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) splitSelected(Number(e.target.value));
            }}
          >
            <option value="">在此处拆词…</option>
              {[...Array(token.text.length - 1)].map((_, i) => (
                <option key={i} value={i + 1}>
                  在「{token.text[i]}｜{token.text[i + 1]}」之间拆开
                </option>
              ))}
          </select>
        )}
        <button className="btn btn--small" onClick={mergeSelectedWithNext}>
          与下一词合并
        </button>
      </div>
    </div>
  );
}

export function ProofreadPage() {
  const navigate = useNavigate();
  const tokens = useStudioStore((s) => s.tokens);
  const overrides = useStudioStore((s) => s.overrides);
  const toneMode = useStudioStore((s) => s.toneMode);
  const setToneMode = useStudioStore((s) => s.setToneMode);
  const emitLowerLetterSign = useStudioStore((s) => s.emitLowerLetterSign);
  const toggleLowerLetterSign = useStudioStore((s) => s.toggleLowerLetterSign);
  const selectedTokenId = useStudioStore((s) => s.selectedTokenId);
  const selectToken = useStudioStore((s) => s.selectToken);
  const retokenize = useStudioStore((s) => s.retokenize);
  const resetOverrides = useStudioStore((s) => s.resetOverrides);

  const options = useMemo(
    () => ({ toneMode, overrides, emitLowerLetterSign }),
    [toneMode, overrides, emitLowerLetterSign],
  );
  const blocks: BrailleBlock[] = useMemo(() => convert(tokens, options), [tokens, options]);
  const selectedToken = tokens.find((t) => t.id === selectedTokenId) ?? null;

  const wordTokenIds = useMemo(() => new Set(tokens.filter((t) => t.kind === 'word').map((t) => t.id)), [tokens]);

  return (
    <div className="page proofread-page">
      <div className="toolbar">
        <div className="toolbar__group">
          <label>
            标调规则
            <select value={toneMode} onChange={(e) => setToneMode(e.target.value as '2018' | 'legacy')}>
              <option value="2018">国家通用盲文 2018（系统化省写）</option>
              <option value="legacy">旧现行盲文（仅易混处标调）</option>
            </select>
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={emitLowerLetterSign} onChange={toggleLowerLetterSign} />
            小写字母前显式写小写号
          </label>
        </div>
        <div className="toolbar__group">
          <button className="btn btn--small" onClick={retokenize}>重新分词</button>
          <button className="btn btn--small" onClick={resetOverrides}>清除人工修正</button>
          <button className="btn btn--primary btn--small" onClick={() => navigate('/preview')}>
            分页预览 →
          </button>
        </div>
      </div>

      <div className="proofread-grid">
        {/* 左：汉字分词稿 */}
        <section className="card han-panel">
          <h3>汉字分词稿（点词选中）</h3>
          <div className="han-flow">
            {tokens.map((t) => {
              if (t.kind === 'paragraph') return <div key={t.id} className="para-break" />;
              const selected = t.id === selectedTokenId;
              return (
                <button
                  key={t.id}
                  className={`han-token han-token--${t.kind} ${selected ? 'han-token--selected' : ''}`}
                  onClick={() => selectToken(selected ? null : t.id)}
                  title={t.kind === 'word' ? t.readings.map((r) => r.pinyin).join(' ') : t.text}
                >
                  <span className="han-token__text">{t.text}</span>
                  {t.kind === 'word' && (
                    <span className="han-token__py">
                      {t.readings.map((r) => r.pinyin || '?').join(' ')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* 右：六点盲文 */}
        <section className="card braille-panel">
          <h3>六点盲文（同词联动高亮）</h3>
          <div className="braille-flow">
            {blocks.map((b, bi) => {
              if (b.type === 'space') return <span key={bi} className="braille-space" />;
              if (b.type === 'paragraph') return <div key={bi} className="para-break" />;
              const selected = b.tokenId === selectedTokenId;
              const clickable = wordTokenIds.has(b.tokenId);
              return (
                <span
                  key={bi}
                  className={`braille-word ${selected ? 'braille-word--selected' : ''}`}
                  onClick={clickable ? () => selectToken(selected ? null : b.tokenId) : undefined}
                >
                  {b.cells.map((c, ci) => (
                    <DotCell
                      key={ci}
                      dots={c.dots}
                      role={c.role}
                      selected={selected}
                      blank={c.dots.length === 0}
                      size={24}
                      title={c.role}
                    />
                  ))}
                </span>
              );
            })}
          </div>
          <p className="hint">
            图例：
            <span className="legend legend--initial">声母</span>
            <span className="legend legend--final">韵母</span>
            <span className="legend legend--tone">声调</span>
            <span className="legend legend--sign">数号/字母号</span>
            <span className="legend legend--punct">标点</span>
          </p>
        </section>
      </div>

      {selectedToken && (
        <section className="card">
          <TokenEditor token={selectedToken} />
          <details className="raw-details">
            <summary>查看该词盲文 Unicode</summary>
            <code>
              {cellsToUnicode(
                blocks
                  .filter((b) => b.type !== 'space' && b.type !== 'paragraph' && b.tokenId === selectedToken.id)
                  .flatMap((b) => (b.type === 'word' || b.type === 'punct' ? b.cells : [])),
              )}
            </code>
          </details>
        </section>
      )}

      {selectedToken?.kind === 'word' && (
        <p className="hint">
          音节结构示例：{selectedToken.readings.filter((r) => r.pinyin).map((r) => {
            const p = parseSyllable(r.pinyin);
            return `${r.char}=${p.initial || '零声母'}+${p.final || '省韵母'}+${p.tone === 0 ? '轻声' : p.tone + '声'}`;
          }).join('；')}
        </p>
      )}
    </div>
  );
}
