# 一张纸的装帧课 · 折间手作教室

**[下载完整题目与源码包](./bindery-8447.zip)**　打开 ZIP 页面后选择 Download raw file。解压后双击 `bindery-8447/reference/index.html` 即可离线使用。

一道中等难度的在线教育平台网站开发题。两位学员的小测都答对两题，页面都显示已学 80.00%，为什么只有一人能进入第二课？

![经折装课程初始画面](./bindery-8447/rubric/evidence/screen-1440.png)

## 先看参考实现

[完整题目目录](./bindery-8447/) 下的 [index.html](./bindery-8447/reference/index.html)、[book.css](./bindery-8447/reference/book.css)、[paper.js](./bindery-8447/reference/paper.js)、[classroom.js](./bindery-8447/reference/classroom.js)、[course.js](./bindery-8447/reference/course.js)、[record.js](./bindery-8447/reference/record.js) 是完整参考网站的可浏览源码。把六个文件放在同一目录即可运行。网页使用原生 JavaScript 与内联 SVG，无需安装、构建、服务器或网络。桌面宽屏并排，手机单列。记录只保存在当前页面，刷新清空。

1. 在「记录回放」中依次试「差 1 毫秒」「刚好 48 秒」。展开「已学区间」。两份记录的原始学时为 47,999 和 48,000 毫秒。后者允许进入第二课。
2. 用「复位」清空本次练习。点击播放，用时间轴或步骤定位，确认拖到片尾不会增加学时。小测可先答，重做保留最高分。
3. 切换到第二课，播放封板对齐与粘合的动画。完成后也可以回看第一课。

## 完整交付目录

请使用 [bindery-8447.zip](./bindery-8447.zip) 取得带目录结构的 42 个文件。向答题者提供前两部分即可。参考答案和判定依据可独立留给评测方。

| 目录 | 内容 |
| --- | --- |
| `brief/` | 工作室与教务两轮模拟委托，R01–R12 |
| `assets/` | 2 幅可编辑布局稿、6 张原创 SVG 定帧、无声分镜、课件题库、8 份虚构学习记录、字段说明 |
| `reference/` | 可运行的完整双课时网站及源文件 |
| `rubric/` | 5 项视觉、13 项运行及交互、10 项定量判定，需求追溯表、浏览器实测、6 张截图、复测脚本 |
| 根目录 | 启动说明、来源与独立性说明、[使用授权](./LICENSE.md)和文件摘要清单 |

解压后在 `bindery-8447` 中可选运行 `node rubric/verify-records.cjs`。八个输入逐个核对，覆盖全部整数毫秒与五种成绩，共 300,005 组，并用逐段位图对照交叠情形。浏览器复测见包内 `rubric/verification.md`。

ZIP 为 2,854,657 字节，SHA-256 为 `c93de140205b6075f365ef8c87c9450f48a8b39bc83789d0c2e48d27c0fd497f`。
