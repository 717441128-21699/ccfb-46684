# 盲文转换校对工作台（Braille Studio）

面向盲文出版社的网页版汉字稿 → 拼音盲文转换、校对与刻印导出工具。编辑粘贴汉字稿，系统先分词、再按
《国家通用盲文方案》GF 0019-2018 转成六点盲文；屏幕上汉字与盲文方格联动高亮，多音字与分词可点选改正，
改一处只影响该处；最后按盲文纸规格分行分页，并导出刻印机可直接使用的 BRF 点字文件。

## 三个页面

| 页面 | 路径 | 能力 |
| --- | --- | --- |
| 文稿导入 | `/` | 粘贴汉字稿、导入 UTF-8 `.txt`、载入三篇自编示例课文 |
| 转换校对 | `/proofread` | 左汉字 / 右盲文联动高亮；多音字点选改读；强制标调/省调；分词拆分/合并；2018 与旧现行盲文两套标调模式 |
| 分页预览 | `/preview` | 选纸张规格、调行方/页行、段首空两方、页码置首行右端；导出 BRF / Unicode 盲文 / 工程 JSON |

## 已实现的盲文规则

- **分词连写**：本地词表最大正向匹配，词内音节连写、词间空一方；编辑可手工拆词/合词。
- **声调省写**：
  - `2018` 模式实现 GF 0019-2018 系统化省写通则（f 省阴平；p/m/t/n/h/q/ch/r/c 省阳平，tóu 例外；
    b/d/l/g/k/j/x/zh/sh/z/s 省去声，lè/zì 例外；零声母省去声；wǒ/yě/yǒu 省上声、yī 省阴平、ér 省阳平；
    è 保留；轻声不标），并内置易混音节表强制保留标调。
  - `legacy` 模式对应旧《现行盲文》习惯：默认省调，仅易混词/多音字与人工修正处标调。
- **拼音拼写约定**：j/q/x 后 u→ü；y/w 零声母还原；iu/ui/un 复元音标写；zhi/chi/shi/ri/zi/ci/si 省韵母；
  “的、么、你、他、她、它”在词中按方案简写为单个声方。
- **标点**：使用盲文标点而非照搬汉字标点（句号、逗号、顿号、问号、叹号、分号、冒号、引号、括号、书名号、
  破折号、省略号等），弯引号按上下文自动配对，并按“前前后后”规则处理空方。
- **数字**：数字前加数号 `⠼`（3456 点），一个多位数共用一个数号。
- **拉丁字母**：全大写前加两个大写号 `⠠`（6 点）、全小写前加小写号 `⠰`（56 点，不混淆时可省写）、
  首字母大写加一个大写号。
- **排版**：每行方数不超纸宽、词整体下移不拆两行（异常超长令牌才硬拆分并在续行行首加 36 点连接号且告警）、
  段首空两方、页码放在每页第一行右端。
- **导出**：BRF 采用 NABCC / NISO Z39.47 Braille ASCII 编码，页间换页符 `\f`，可直接交刻印机。

## 技术栈

TypeScript + React 19 + Vite + Zustand + React Router，测试用 Vitest。全部逻辑离线运行，
汉字读音来自仓库内的本地小字典（`src/data/dictionary.ts`），多音字在字典中以读音数组列出。

## 目录结构

```
src/
  braille/
    types.ts       领域类型
    tables.ts      声母/韵母/声调/数号/字母号/标点 点位表与空方规则
    syllable.ts    数字式拼音 -> 声母+韵方+声调
    tone.ts        2018 省调通则、易混表、人工修正判定
    segmenter.ts   最大正向匹配分词、多音字词消歧、拆词/合词
    converter.ts   令牌 -> 盲文块流（含简写、数号、字母号、标点配对）
    layout.ts      块流 -> 按纸规格分页的方格矩阵
    unicode.ts     六点盲文 Unicode（U+2800）
    ascii.ts       NABCC/NISO Z39.47 BRF 编码
    exporter.ts    BRF / Unicode / JSON 导出与下载
  data/
    dictionary.ts  本地汉字-拼音小字典（含多音字）
    words.ts       分词词表与多音字词消歧表
    lessons.ts     三篇自编示例课文
  pages/ components/ store/
scripts/gen-answers.ts  生成 docs/标准答案.md 与 public/answers/*.brf
```

## 常用命令

```bash
npm install
npm run dev        # 本地开发
npm test           # 运行全部单元/端到端测试
npm run build      # 类型检查 + 生产构建
npm run preview    # 预览构建产物
npx vite-node scripts/gen-answers.ts   # 重新生成示例标准答案
```

## 扩充词典

- 新增汉字：在 `src/data/dictionary.ts` 的 `ENTRIES` 追加 `['字', ['拼音1', '拼音2']]`，
  多个读音即多音字，第一个为默认读音。
- 新增分词/消歧：在 `src/data/words.ts` 的 `WORD_LIST` 加词、在 `POLYPHONE_WORDS` 加该词逐字读音。
- 新增易混保留标调音节：在 `src/braille/tone.ts` 的 `CONFUSABLE_SYLLABLES` 中追加。

## 规则依据

- 《国家通用盲文方案》GF 0019-2018（教育部、国家语委）
- 《中国盲文》GB/T 15720-1995
- NABCC / NISO Z39.47 Braille ASCII（BRF 刻印文件编码）
