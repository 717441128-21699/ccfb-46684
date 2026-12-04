/** 文稿导入页：粘贴汉字稿、导入 .txt 文件、或载入本社示例课文 */
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LESSONS } from '../data/lessons';
import { useStudioStore } from '../store/studio';

export function ImportPage() {
  const navigate = useNavigate();
  const setSource = useStudioStore((s) => s.setSource);
  const [title, setTitle] = useState('未命名文稿');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const start = () => {
    if (!text.trim()) {
      setError('请先粘贴或导入汉字稿内容');
      return;
    }
    setSource(title.trim() || '未命名文稿', text);
    navigate('/proofread');
  };

  const loadFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
      setText(String(reader.result ?? ''));
      setError('');
    };
    reader.onerror = () => setError('文件读取失败，请改用粘贴方式');
    reader.readAsText(file, 'utf-8');
  };

  const loadLesson = (lessonId: string) => {
    const lesson = LESSONS.find((l) => l.id === lessonId);
    if (!lesson) return;
    setTitle(lesson.title);
    setText(lesson.source);
    setError('');
  };

  return (
    <div className="page import-page">
      <section className="card">
        <h2>文稿导入</h2>
        <p className="hint">编辑把汉字稿粘贴到下方文本框，或导入 UTF-8 文本文件，然后进入转换校对。</p>

        <label className="field">
          <span>文稿标题</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例如：秋天" />
        </label>

        <label className="field">
          <span>汉字稿正文</span>
          <textarea
            rows={12}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'在此粘贴汉字稿……\n支持换行分段、中文标点、阿拉伯数字与英文字母。'}
          />
        </label>

        <div className="row">
          <input
            ref={fileRef}
            type="file"
            accept=".txt,text/plain"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadFile(f);
            }}
          />
          <button className="btn" onClick={() => fileRef.current?.click()}>
            导入 .txt 文件
          </button>
          <button className="btn btn--primary" onClick={start}>
            开始转换校对 →
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <h3>示例课文（含标准答案提示）</h3>
        <p className="hint">下面三篇是本社自编的示范稿件，覆盖数字、英文字母、标点配对、多音字与换行场景。</p>
        <div className="lesson-grid">
          {LESSONS.map((lesson) => (
            <button key={lesson.id} className="lesson-card" onClick={() => loadLesson(lesson.id)}>
              <strong>{lesson.title}</strong>
              <span>{lesson.grade}</span>
              <em>{lesson.source.length} 字 · 点击载入</em>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
