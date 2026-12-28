/* 在任意目录运行 node <解压路径>/rubric/verify-records.cjs，仅打印结果，不改写文件。 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {merge, replay, summary, samples} = require('../reference/record.js');

const records = path.join(__dirname, '..', 'assets', 'records');
const expected = [
  // 已学区间、历次答对数、最后位置、总毫秒、显示值、是否能进入第二课
  [[[0, 47999]],             [2],       47999, 47999, '80.00',  false],
  [[[0, 48000]],             [2],       48000, 48000, '80.00',  true],
  [[[0, 35000],[48000,60000]], [],      60000, 47000, '78.33',  false],
  [[[0, 36000],[48000,60000]], [1],     36000, 48000, '80.00',  false],
  [[[0, 36000],[48000,60000]], [1,2,1], 24000, 48000, '80.00',  true],
  [[],                       [],        60000,     0, '0.00',   false],
  [[],                       [3],           0,     0, '0.00',   false],
  [[[0, 60000]],             [3],       60000, 60000, '100.00', true]
];
const names = fs.readdirSync(records).filter(n => n.endsWith('.json')).sort();
assert.deepEqual(names, expected.map((_, i) => String(i + 1).padStart(2,'0') + '.json'));
assert.equal(samples.length, names.length);
for (const [i, filename] of names.entries()) {
  const text = fs.readFileSync(path.join(records, filename), 'utf8');
  assert.deepEqual(JSON.parse(text), samples[i], filename + ' 与内嵌事件不一致');
  const [ranges, attempts, position, ms, pct, unlocked] = expected[i];
  const best = Math.max(-1, ...attempts);
  const state = {ranges, attempts, best, position};
  assert.deepEqual(replay(text), state);
  assert.deepEqual(replay(samples[i]), state);
  assert.deepEqual(summary(ranges, best), {ms, pct, passed: best >= 2, unlocked});
  console.log(filename, samples[i].title, ms + ' ms', pct + '%',
    best < 0 ? '未测' : '最高答对 ' + best + ' 题', unlocked ? '解锁' : '锁定');
}

// 独立口径。一毫秒对应百分数末位的 1/6，余数 3 起向上舍入。
let checks = 0;
for (let t = 0; t <= 60000; t++) {
  const rounded = Math.trunc(t / 6) + (t % 6 >= 3 ? 1 : 0);
  const pct = (rounded / 100).toFixed(2);
  for (const best of [-1,0,1,2,3]) {
    const {ms, pct: shown, passed, unlocked} = summary([[0,t]], best);
    assert.equal(ms,t);
    assert.equal(shown,pct);
    assert.equal(passed,best >= 2);
    assert.equal(unlocked,t >= 48000 && best >= 2);
    checks++;
  }
}
console.log('逐毫秒 × 五档成绩通过', checks, '组');

// 位图按毫秒存放是否播放过，逐段与归并结果对照，含回放、乱序、间隙、跨段和定位。
const bits = new Uint8Array(60000);
function readBits() {
  let start = -1;
  const spans = [];
  for (let t = 0; t <= bits.length; t++) {
    if (bits[t] && start < 0) start = t;
    if (!bits[t] && start >= 0) {
      spans.push([start, t]);
      start = -1;
    }
  }
  return spans;
}

let seed = 8447;
function pick(limit) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed % limit;
}
let transitions = 0;
for (let trial = 0; trial < 48; trial++) {
  bits.fill(0);
  const data = {title:'复算', events:[]};
  let incremental = [];
  for (let j = 0; j < 36; j++) {
    const from = pick(60000);
    const to = Math.min(60000, from + 1 + pick(4000));
    const marker = pick(60001);
    data.events.push({type:'play', from, to}, {type:'seek', to:marker});
    bits.fill(1, from, to);
    incremental = merge(incremental, from, to);
    const spans = readBits();
    assert.deepEqual(incremental, spans);
    assert.deepEqual(replay(data), {ranges:spans, best:-1, attempts:[], position:marker});
    transitions++;
  }
}
console.log('逐段位图对照通过', transitions, '次');

const fixed = Object.freeze([[5,10],[1,3],[2,3],[10,11],[9,10],[5,5]].map(pair => Object.freeze(pair)));
assert.deepEqual(merge(fixed,3,5), [[1,11]]);
assert.deepEqual(merge(fixed,0,0), [[1,3],[5,11]]);
assert.equal(summary(fixed).ms,8);
assert.deepEqual(replay({title:'空白', events:[]}), {ranges:[], best:-1, attempts:[], position:0});
const validMax = {
  title:'册'.repeat(60),
  events:Array.from({length:10000}, (_, i) => ({type:'play', from:i * 6, to:(i + 1) * 6}))
};
assert.deepEqual(replay(validMax).ranges, [[0,60000]]);

const record = (...events) => ({title:'检查', events});
const good = {type:'play', from:0, to:1};
const badEvents = [
  null, {}, [], 'seek', {type:'other', to:0}, {type:'seek'}, {type:'seek', to:3, score:1},
  {type:'seek', to:'3'}, {type:'seek', to:-1}, {type:'seek', to:1.5}, {type:'seek', to:60001},
  {type:'play', from:4, to:4}, {type:'play', from:3, to:1}, {type:'play', from:-1, to:1},
  {type:'play', from:'0', to:1}, {type:'play', from:1.5, to:7}, {type:'play', from:1, to:60001},
  {type:'play', from:1, to:Infinity}, {type:'play', from:1, to:NaN},
  {type:'quiz', score:'2'}, {type:'quiz', score:2.5}, {type:'quiz', score:4},
  {type:'quiz', score:-1}, {type:'quiz', score:null},
  {type:'seek', get to() {throw new Error('验证器调用了读取器');}}
];
const invalid = [
  'not json', '[]', null, {}, {events:[]}, {title:' ' ,events:[]},
  {title:'a\nb', events:[]}, {title:'册'.repeat(61), events:[]}, {title:42, events:[]},
  {title:'检查', events:{}}, {title:'检查', events:Array(1)}, {...record(), extra:0},
  {...validMax, events:[...validMax.events, good]}, ...badEvents.map(event => record(good, event))
];
for (const input of invalid) assert.throws(() => replay(input), TypeError);
for (const [a,b] of [[0,60001],[-1,1],[1,0],[0,1.5],['0',1]]) {
  assert.throws(() => merge([],a,b), TypeError);
}
for (const value of [-2, 4, 0.5, '2']) assert.throws(() => summary([],value), TypeError);
console.log('记录边界通过，拒绝', invalid.length, '份无效记录及 9 组无效参数');
