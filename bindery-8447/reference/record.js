/* 《一张纸的装帧课》第一课的学习记录。时间以整数毫秒表示，区间含起点、不含终点。 */
(function () {
  'use strict';

  const DURATION = 60000;
  const REQUIRED = 48000;
  const MAX_EVENTS = 10000;

  function check(ok, reason) {
    if (!ok) throw new TypeError(reason);
  }

  function isTime(ms) {
    return Number.isInteger(ms) && ms >= 0 && ms <= DURATION;
  }

  // 只排序新建的二元组。相接、交叠和包含三种情况都由同一条规则处理。
  function union(parts) {
    check(Array.isArray(parts), '已学区间应为数组');
    const sorted = [];
    for (const part of parts) {
      check(Array.isArray(part) && part.length === 2, '每个区间必须有起点和终点');
      const [from, to] = part;
      check(isTime(from) && isTime(to) && from <= to, '学习区间无效');
      if (from !== to) sorted.push([from, to]);
    }
    sorted.sort((a, b) => a[0] - b[0]);
    const result = [];
    for (const part of sorted) {
      const last = result[result.length - 1];
      if (last && part[0] <= last[1]) last[1] = Math.max(last[1], part[1]);
      else result.push(part);
    }
    return result;
  }

  function merge(ranges, start, end) {
    check(Array.isArray(ranges), '已学区间应为数组');
    return union([...ranges, [start, end]]);
  }

  function summary(ranges, best = -1) {
    check(Number.isInteger(best) && best >= -1 && best <= 3, '最高答对题数无效');
    const ms = union(ranges).reduce((sum, [a, b]) => sum + b - a, 0);
    // 先用整数四舍五入到百分比小数点后两位。资格判断独立使用原始时长。
    const units = Math.floor((ms * 10000 + DURATION / 2) / DURATION);
    const pct = Math.floor(units / 100) + '.' + String(units % 100).padStart(2, '0');
    const passed = best >= 2;
    return {ms, pct, passed, unlocked: ms >= REQUIRED && passed};
  }

  // 文件只接受 JSON 数据。读取传入对象时也不调用访问器或继承的方法。
  function field(object, key, label) {
    const descriptor = Object.getOwnPropertyDescriptor(object, key);
    check(descriptor && descriptor.enumerable && 'value' in descriptor,
          label + '缺少有效字段 ' + key);
    return descriptor.value;
  }

  function objectLike(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function replay(json) {
    let input = json;
    if (typeof input === 'string') {
      try { input = JSON.parse(input); }
      catch { throw new TypeError('文件不是有效的 JSON'); }
    }
    check(objectLike(input) && Reflect.ownKeys(input).length === 2, '记录须包含 title 和 events 两项');
    const title = field(input, 'title', '记录');
    check(typeof title === 'string' && title.trim() && !/[\u0000-\u001f\u007f]/.test(title) &&
          Array.from(title).length <= 60, '请使用 1 至 60 个字符的单行标题');
    const events = field(input, 'events', '记录');
    check(Array.isArray(events) && events.length <= MAX_EVENTS &&
          Reflect.ownKeys(events).length === events.length + 1, 'events 应为最多 10000 条事件的数组');

    // 只在全部事件校验完成后返回新状态，坏记录不会覆盖调用者的当前进度。
    const parts = [];
    const attempts = [];
    let best = -1;
    let position = 0;
    for (let i = 0; i < events.length; i++) {
      const at = '第 ' + (i + 1) + ' 条事件';
      const event = field(events, i, at);
      check(objectLike(event), at + '应为对象');
      const type = field(event, 'type', at);
      const read = name => field(event, name, at);
      check(Reflect.ownKeys(event).length === (type === 'play' ? 3 : 2), at + '字段数不符');
      if (type === 'play') {
        const from = read('from');
        const to = read('to');
        check(isTime(from) && isTime(to) && from < to, at + '播放区间须满足 0 ≤ from < to ≤ 60000，单位为整数毫秒');
        parts.push([from, to]);
        position = to;
      } else if (type === 'seek') {
        const to = read('to');
        check(isTime(to), at + '定位点须为 0 至 60000 之间的整数毫秒');
        position = to;
      } else if (type === 'quiz') {
        const score = read('score');
        check(Number.isInteger(score) && score >= 0 && score <= 3, at + '答对题数须为 0 至 3 之间的整数');
        attempts.push(score);
        best = Math.max(best, score);
      } else {
        throw new TypeError(at + '类型须为 play、seek 或 quiz');
      }
    }
    return {ranges: union(parts), best, attempts, position};
  }

  // 嵌入与 assets/records 中相同的事件，双击打开网页时无需读取其他本地文件。
  const samples = [
    {
      "title": "差 1 毫秒",
      "events": [
        {"type": "quiz", "score": 2},
        {"type": "play", "from": 0, "to": 47999}
      ]
    },
    {
      "title": "刚好 48 秒",
      "events": [
        {"type": "quiz", "score": 2},
        {"type": "play", "from": 0, "to": 48000}
      ]
    },
    {
      "title": "回看与跳看",
      "events": [
        {"type": "play", "from": 0, "to": 24000},
        {"type": "seek", "to": 18000},
        {"type": "play", "from": 18000, "to": 35000},
        {"type": "seek", "to": 48000},
        {"type": "play", "from": 48000, "to": 60000}
      ]
    },
    {
      "title": "补看后答对一题",
      "events": [
        {"type": "play", "from": 0, "to": 24000},
        {"type": "seek", "to": 18000},
        {"type": "play", "from": 18000, "to": 35000},
        {"type": "seek", "to": 48000},
        {"type": "play", "from": 48000, "to": 60000},
        {"type": "seek", "to": 35000},
        {"type": "play", "from": 35000, "to": 36000},
        {"type": "quiz", "score": 1}
      ]
    },
    {
      "title": "通过后再次作答",
      "events": [
        {"type": "play", "from": 0, "to": 24000},
        {"type": "seek", "to": 18000},
        {"type": "play", "from": 18000, "to": 35000},
        {"type": "seek", "to": 48000},
        {"type": "play", "from": 48000, "to": 60000},
        {"type": "seek", "to": 35000},
        {"type": "play", "from": 35000, "to": 36000},
        {"type": "quiz", "score": 1},
        {"type": "quiz", "score": 2},
        {"type": "seek", "to": 0},
        {"type": "play", "from": 0, "to": 24000},
        {"type": "quiz", "score": 1}
      ]
    },
    {
      "title": "只拖到结尾",
      "events": [
        {"type": "seek", "to": 60000}
      ]
    },
    {
      "title": "先做小测",
      "events": [
        {"type": "quiz", "score": 3}
      ]
    },
    {
      "title": "完整看完",
      "events": [
        {"type": "play", "from": 0, "to": 60000},
        {"type": "quiz", "score": 3}
      ]
    }
  ];
  for (const sample of samples) {
    for (const event of sample.events) Object.freeze(event);
    Object.freeze(sample.events);
    Object.freeze(sample);
  }
  const api = Object.freeze({merge, summary, replay, samples: Object.freeze(samples)});
  if (typeof window !== 'undefined') window.FoldRecord = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
