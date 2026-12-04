/** 分页预览页：按盲文纸规格分行分页，页码置首行右端，导出 BRF/Unicode/JSON */
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { convert } from '../braille/converter';
import { DEFAULT_CONFIG, PAPER_PRESETS, layout } from '../braille/layout';
import { cellsToUnicode } from '../braille/unicode';
import { downloadTextFile, exportBrf, exportProject, exportUnicodeBraille } from '../braille/exporter';
import { DotCell } from '../components/DotCell';
import { useStudioStore } from '../store/studio';

export function PreviewPage() {
  const navigate = useNavigate();
  const tokens = useStudioStore((s) => s.tokens);
  const overrides = useStudioStore((s) => s.overrides);
  const toneMode = useStudioStore((s) => s.toneMode);
  const emitLowerLetterSign = useStudioStore((s) => s.emitLowerLetterSign);
  const layoutConfig = useStudioStore((s) => s.layoutConfig);
  const setLayoutConfig = useStudioStore((s) => s.setLayoutConfig);
  const docTitle = useStudioStore((s) => s.docTitle);
  const sourceText = useStudioStore((s) => s.sourceText);

  const options = useMemo(
    () => ({ toneMode, overrides, emitLowerLetterSign }),
    [toneMode, overrides, emitLowerLetterSign],
  );
  const result = useMemo(() => layout(convert(tokens, options), layoutConfig), [tokens, options, layoutConfig]);

  if (tokens.length === 0) {
    return (
      <div className="page">
        <section className="card">
          <h2>还没有可预览的文稿</h2>
          <p className="hint">请先在导入页粘贴汉字稿并完成转换。</p>
          <button className="btn btn--primary" onClick={() => navigate('/')}>
            去导入文稿
          </button>
        </section>
      </div>
    );
  }

  const applyPreset = (name: string) => {
    const preset = PAPER_PRESETS[name];
    if (preset) setLayoutConfig({ ...preset, presetName: name });
  };

  const safeName = docTitle.replace(/[\\/:*?"<>|]/g, '_');

  return (
    <div className="page preview-page">
      <div className="toolbar">
        <div className="toolbar__group">
          <label>
            纸张规格
            <select value={layoutConfig.presetName} onChange={(e) => applyPreset(e.target.value)}>
              {Object.keys(PAPER_PRESETS).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
              {!(layoutConfig.presetName in PAPER_PRESETS) && <option value={layoutConfig.presetName}>自定义</option>}
            </select>
          </label>
          <label>
            每行方数
            <input
              type="number"
              min={10}
              max={60}
              value={layoutConfig.cellsPerLine}
              onChange={(e) =>
                setLayoutConfig({
                  cellsPerLine: Number(e.target.value),
                  presetName: '自定义',
                })
              }
            />
          </label>
          <label>
            每页行数
            <input
              type="number"
              min={5}
              max={50}
              value={layoutConfig.linesPerPage}
              onChange={(e) =>
                setLayoutConfig({
                  linesPerPage: Number(e.target.value),
                  presetName: '自定义',
                })
              }
            />
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={layoutConfig.showPageNumber}
              onChange={(e) => setLayoutConfig({ showPageNumber: e.target.checked })}
            />
            首行右端页码
          </label>
        </div>
        <div className="toolbar__group">
          <button className="btn btn--small" onClick={() => navigate('/proofread')}>
            ← 回校对
          </button>
          <button
            className="btn btn--small"
            onClick={() =>
              downloadTextFile(`${safeName}.brf`, exportBrf(result, layoutConfig.cellsPerLine), 'application/octet-stream')
            }
          >
            导出 BRF 点字文件
          </button>
          <button
            className="btn btn--small"
            onClick={() =>
              downloadTextFile(`${safeName}.brl.txt`, exportUnicodeBraille(result, layoutConfig.cellsPerLine))
            }
          >
            导出 Unicode 盲文
          </button>
          <button
            className="btn btn--primary btn--small"
            onClick={() =>
              downloadTextFile(
                `${safeName}.braille.json`,
                JSON.stringify(exportProject(result, layoutConfig.cellsPerLine, options, sourceText), null, 2),
                'application/json',
              )
            }
          >
            导出工程 JSON
          </button>
        </div>
      </div>

      <div className="preview-meta">
        <span>共 {result.pages.length} 页</span>
        <span>
          规格 {layoutConfig.cellsPerLine} 方/行 × {layoutConfig.linesPerPage} 行/页
        </span>
        <span>段首空 {layoutConfig.paragraphIndent} 方</span>
        {result.warnings.length > 0 && <span className="error">告警 {result.warnings.length} 条</span>}
      </div>

      {result.warnings.length > 0 && (
        <section className="card warnings">
          <h4>排版告警</h4>
          <ul>
            {result.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="pages">
        {result.pages.map((page) => (
          <section key={page.pageNumber} className="paper">
            <header className="paper__header">第 {page.pageNumber} 页</header>
            <div
              className="paper__grid"
              style={{ gridTemplateColumns: `repeat(${layoutConfig.cellsPerLine}, minmax(0, 1fr))` }}
            >
              {page.lines.flatMap((line, li) =>
                line.cells.map((c, ci) => (
                  <DotCell
                    key={`${li}-${ci}`}
                    dots={c.dots}
                    role={c.role}
                    blank={c.blank}
                    size={18}
                    title={c.tokenId ? `令牌 ${c.tokenId} · ${c.role ?? ''}` : '空方'}
                  />
                )),
              )}
            </div>
            <details className="raw-details">
              <summary>本页 Unicode 盲文</summary>
              <pre>
                {page.lines.map((ln) => cellsToUnicode(ln.cells)).join('\n')}
              </pre>
            </details>
          </section>
        ))}
      </div>
    </div>
  );
}

void DEFAULT_CONFIG;
