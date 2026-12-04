import { NavLink, Route, Routes } from 'react-router-dom';
import { ImportPage } from './pages/ImportPage';
import { ProofreadPage } from './pages/ProofreadPage';
import { PreviewPage } from './pages/PreviewPage';
import './App.css';

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="brand__mark">⠿</span>
          <div>
            <h1>盲文转换校对工作台</h1>
            <p>汉字稿 → 拼音盲文 → 分词校对 → 分页刻印</p>
          </div>
        </div>
        <nav className="steps">
          <NavLink to="/" end>
            1 文稿导入
          </NavLink>
          <NavLink to="/proofread">2 转换校对</NavLink>
          <NavLink to="/preview">3 分页预览</NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<ImportPage />} />
          <Route path="/proofread" element={<ProofreadPage />} />
          <Route path="/preview" element={<PreviewPage />} />
        </Routes>
      </main>
      <footer className="app-footer">
        依据《国家通用盲文方案》GF 0019-2018 与《中国盲文》GB/T 15720-1995 · 本地字典，离线可用
      </footer>
    </div>
  );
}
