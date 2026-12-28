# 需求、实现与验收证据

[工作室委托](../brief/01-工作室委托.md)涵盖 R01 至 R05，[教务补充](../brief/02-教务补充.md)涵盖 R06 至 R12。两轮合并为同一题。下表从需求找到输入、页面入口、源文件与[验收项](checklist.md)。V 为视觉，F 为交互和运行，Q 为定量。证据列中的操作用于复查，执行环境和结果见[验证记录](verification.md)。

## 文件索引

- [index.html](../reference/index.html) 包含页面结构与控件。[book.css](../reference/book.css) 管理布局和视觉状态。[classroom.js](../reference/classroom.js) 连接时钟、课表、测验、回放与页面状态。
- [course.js](../reference/course.js) 提供与 [course.json](../assets/course.json) 一致的本地课程和题库。[paper.js](../reference/paper.js) 根据课次和播放毫秒绘制折页。
- [record.js](../reference/record.js) 中的 `merge` 合并实播区间，`summary` 计算学时、百分比和权限，`replay` 校验并还原事件。[verify-records.cjs](verify-records.cjs) 复算记录与边界。

## 第一轮 · 学习页

| 编号与目标 | 输入 | 实现位置 | 验收项 | 证据与复查动作 |
| --- | --- | --- | --- | --- |
| R01 双课目录 | [课名与课时](../assets/course.json) | index.html 的 `#chapters`、`#next`，course.js、classroom.js | V01，F08、F09 | 对照[初始课表](evidence/screen-1440.png)和[第二课](evidence/lesson2.png)，两种入口分别试用 |
| R02 两档布局 | [桌面稿](../assets/layout/desktop.svg)、[手机稿](../assets/layout/mobile.svg) | index.html 的 `.layout`、`#studio`、`aside` 和 `#test`，book.css | V01–V03，F06 | 对照 [1440](evidence/screen-1440.png) 和 [390](evidence/screen-390.png) 全页，另用触控播放与选题 |
| R03 播放与定位 | [两课时间表](../assets/course.json) | index.html 的 `#togglePlay`、`#seek`、`#current`、`#length`，classroom.js | F02–F05、F13 | 实播后暂停并向两侧拖动，在 15 秒处按左、右方向键，另查片尾停住和复位停表 |
| R04 步骤与纸艺演示 | [六步分镜](../assets/分镜.md)、[定帧目录](../assets/steps/)、[文字提示](../assets/course.json) | index.html 的 `#art`、`#stepTitle`、`#tip`，paper.js、course.js、classroom.js | V04，F04、F05、F09 | 同一课内多次回看步骤，观察纸页连续变化与提示同步，再查[封面课](evidence/lesson2.png) |
| R05 离线启动 | [交付要求](../brief/01-工作室委托.md) | [启动说明](../README.md)、[参考目录](../reference/)，入口为 index.html | F01 | 在干净目录断网打开，实际播放、作答和回放，检查网络请求 |

## 第二轮 · 学习规则

| 编号与目标 | 输入 | 实现位置 | 验收项 | 证据与复查动作 |
| --- | --- | --- | --- | --- |
| R06 实播区间去重 | [回看](../assets/records/03.json)、[补看](../assets/records/04.json)、[重复观看](../assets/records/05.json)、[只定位](../assets/records/06.json) | classroom.js 掌管起停和定位，record.js 的 `merge`、`replay` 合并区间 | F02–F04、F09、F10，Q03–Q06、Q08、Q10 | 手拖产生空缺，再用 03 至 06 核对重叠、相接、包含与纯定位 |
| R07 时长、百分比和区间 | [记录字段](../assets/数据说明.md)、[全部样本](../assets/records/) | record.js 的 `summary`，classroom.js 更新 `#percent`、`#total`、`#coverage`、`#spanList` | V05，F11，Q01–Q04、Q06、Q08、Q10 | 展开明细，比较 [47,999](evidence/edge-47999.png) 与 [48,000](evidence/edge-48000.png) 毫秒，另查不连续区间 |
| R08 三题单选与反馈 | [提问、选项与讲解](../assets/course.json)、[先做小测](../assets/records/07.json) | course.js、classroom.js，index.html 的 `#quiz`、`#questions`、`#result` | F06、F07，Q07、Q09 | [答卷结果](evidence/quiz.png)，另查未看先答、漏选和三题计分 |
| R09 重测取最高 | [三次作答](../assets/records/05.json) | classroom.js 的作答与重做，record.js 的 `replay`、`summary`，`#again`、`#best` | F07、F11，Q05、Q09 | 先后提交两次各对不同一题的答卷，再提交两题正确与零分答卷，逐次对读当次分和最高分 |
| R10 双门槛解锁 | [少 1 毫秒](../assets/records/01.json)、[正好达标](../assets/records/02.json)、[小测不足](../assets/records/04.json) | record.js 的 `summary`，classroom.js 更新 `#timeRule`、`#quizRule`、`#chapters`、`#next` | V05，F08–F11，Q01、Q02、Q04、Q05、Q07–Q10 | 比较[锁定](evidence/edge-47999.png)和[开放](evidence/edge-48000.png)，分别尝试课表与按钮，核实两种达标顺序 |
| R11 记录回放与错误保护 | [字段约定](../assets/数据说明.md)、[八份 JSON](../assets/records/) | index.html 的 `#history`、`#records`、`#samples`、`#load`、`#bad`，classroom.js、record.js 的 `replay` | F10–F12，Q01–Q08、Q10 | 内嵌样本与文件逐一比对，另查 F12 坏记录和 Q10 自制变体 |
| R12 两课复位 | [完整学习记录](../assets/records/08.json)或[达标记录](../assets/records/02.json) | index.html 的 `#resetAll`、`#confirm`、`#clear`，classroom.js | F13 | 播放中分别取消与确认，确认后等候并再次达标，查看两课起点及最高分 |

## 证据的适用范围

初始图用于版面和空状态。两幅临界图用于核对相同显示值下的权限差异。答卷图和第二课图用于核对反馈与课件内容。只有在浏览器中实际操作，才能检验起停计时、二次作答、导入失败后保持原状等连续行为。复查时若截图与实际运行不符，记下复现步骤、输入及观察到的差异。
