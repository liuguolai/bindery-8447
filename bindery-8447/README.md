# 折间 · 一张纸的装帧课

在线教育平台 · Visual Coding 网站开发 · 中等难度 · 1 题

![折间手作教室的两节装帧课](rubric/evidence/screen-1440.png)

## 先试两次只有一毫秒之差的练习

1. 把 ZIP 完整解压到空目录，进入 `bindery-8447`。用近期桌面版 Edge、Chrome 或 Firefox 打开 [reference/index.html](reference/index.html)。成品是静态网页，不用安装依赖或编译。断网也能播放和作答。请保留同目录的样式表、脚本及数据。
2. 点页首「记录回放」，选「差 1 毫秒」，再展开「已学区间」。学员已经答对 2 题，页面显示 80.00%，仍需学习 1 毫秒。
3. 再选「刚好 48 秒」。百分比相同，这次「装上封面」可进入。点击进入，播放第二节的无声演示。点「返回第一课」可回到第一节之前的位置。
4. 试过后按「复位」并确认。也可以直接从第一课开始看，做完三道小测，逐项核对条件。每次回放都会替换当前练习。导入失败会保留原记录。

## 给答题者的材料

仅分发 [brief](brief/) 和 [assets](assets/) 两个目录，并保留它们的相对位置。

| 阅读顺序 | 内容 |
| --- | --- |
| [工作室委托](brief/01-工作室委托.md) 与 [教务补充](brief/02-教务补充.md) | 两轮需求，共 R01 至 R12 |
| [宽屏稿](assets/layout/desktop.svg) 与 [手机稿](assets/layout/mobile.svg) | 可编辑的 SVG 初始界面 |
| [分镜](assets/分镜.md) 和 [六张定帧](assets/steps/) | 量纸、折叠、合拢、核对、对齐与粘合 |
| [课件和题目](assets/course.json)、[数据说明](assets/数据说明.md) 及 [回放输入](assets/records/) | 2 节课、6 步、3 道题、8 份独立事件记录 |

## 给评测者的材料

- [完整网页](reference/) 中的 `index.html` 与 `book.css` 负责结构与排版。`course.js` 含可离线使用的课件，`paper.js` 按时间绘制折页。`classroom.js` 将播放、答题和回放连接起来，`record.js` 负责区间合并、评分及导入校验。
- 播放时点击纸面或播放键暂停。点步骤或拖动定位时会暂停，方向键每次移动 1 秒，Home、End 定位首尾。点击右侧放大图标进入专注模式，按 Esc 或再点该图标返回。无声音或自动播放。
- 手机上向下滚动可见课表、第一课进度和小测。学习记录仅留在本页内存中，切走标签时暂停，刷新清空。随附的八份输入均可直接在「记录回放」里选择，也可从本地重新导入 JSON。
- [28 项是非验收表](rubric/checklist.md) · [逐项追溯](rubric/trace.md) · [实测与复算](rubric/verification.md) · [截图](rubric/evidence/)
- 可选复算需 Node.js 18 或更新版本。从解压后的本目录运行 `node rubric/verify-records.cjs`，不需第三方包。网页本身不依赖 Node.js。浏览器复测流程见实测记录。

## 来源与许可

[来源及独立性记录](SOURCES.md) · [使用授权](LICENSE.md) · [文件摘要](SHA256SUMS.txt)

折间是为这道题虚构的纸艺工作室。课件中的纸张、印纹和学习事件均为本题新制。
