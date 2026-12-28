'use strict';

// node rubric/verify-browser.cjs [extracted-root] [--capture | --rubric]
// Use a fresh local copy. Capture is opt-in and saves images only after all checks pass.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const inputs = process.argv.slice(2).filter(a => !['--capture','--rubric'].includes(a));
assert(inputs.length <= 1 && !inputs[0]?.startsWith('-'), 'Pass the extracted project directory and optionally --capture');
const root = path.resolve(inputs[0] || path.join(__dirname,'..'));
const capture = process.argv.includes('--capture');
const rubric = process.argv.includes('--rubric');
assert(!(rubric && capture), 'Use one mode at a time');
const screens = new Map();
const course = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'course.json'), 'utf8'));
const issues = [];

async function check(browser, url, width, height, jsonFile) {
  const mobile = width === 390;
  const page = await browser.newPage({
    viewport:{width,height}, offline:true, locale:'zh-CN', hasTouch:mobile,
    deviceScaleFactor:1, reducedMotion:'reduce', serviceWorkers:'block'
  });
  page.setDefaultTimeout(6000);
  page.on('console', m => { if (m.type() === 'error') issues.push([width,'console',m.text()]); });
  page.on('pageerror', e => issues.push([width,'pageerror',e.message]));
  page.on('requestfailed', r => issues.push([width,'requestfailed',r.failure()?.errorText]));
  page.on('request', r => { if (!r.url().startsWith('file:')) issues.push([width,'network',r.url()]); });
  const $ = s => page.locator(s);
  const text = async s => (await $(s).textContent()).trim();
  const trigger = async target => {
    const q = typeof target === 'string' ? $(target) : target;
    if (mobile) await q.tap();
    else await q.press('Enter');
  };
  const ready = async () => page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  const seek = $('#seek');
  const position = async () => Number(await seek.inputValue());
  const total = async () => Number(await $('#coverage').getAttribute('aria-valuenow'));
  let counts = {samples:0, layout:0, states:0, playback:0, quiz:0};
  async function shot(name) {
    if (!capture) return;
    await $('#toast').waitFor({state:'hidden',timeout:8000});
    await page.mouse.move(width-1,1);
    await page.evaluate(() => {
      window.scrollTo(0,0);
      document.activeElement?.blur();
    });
    await ready();
    screens.set(name, await page.screenshot({fullPage:true,animations:'disabled',caret:'hide'}));
  }
  async function layout(phase) {
    const bad = await page.evaluate(() => {
      const root = document.documentElement;
      const errors = [];
      if (root.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth)
        errors.push(['page',root.scrollWidth,innerWidth]);
      for (const el of document.querySelectorAll('dialog[open],.controls,.box,.tools,.tip,.options,.lesson,.rule,.fine,#spanList,#best,#next,#stepTitle,.actions,.steps button,.options label')) {
        if (!el.getClientRects().length) continue;
        const box = el.getBoundingClientRect();
        if (box.left < -1 || box.right > innerWidth+1 || el.scrollWidth > el.clientWidth+1)
          errors.push([el.id || el.className,box.left,box.right,el.scrollWidth,el.clientWidth]);
      }
      return errors;
    });
    assert.deepEqual(bad, [], width + ' ' + phase + ' overflow ' + JSON.stringify(bad));
    counts.layout++;
  }
  async function progress(ms, best, spans) {
    const data = await page.evaluate(() => {
      const q = selector => document.querySelector(selector);
      return [
        Number(q('#coverage').getAttribute('aria-valuenow')),
        q('#total').textContent.trim().replace(/\s/g,''),
        q('#percent').textContent.trim(),
        !q('#next').disabled, !q('#chap2').disabled,
        q('#best').textContent.trim(), q('#coverage').children.length,
        q('#timeRule').textContent.trim(), q('#quizRule').textContent.trim()
      ];
    });
    const ok = ms >= 48000 && best >= 2;
    const shown = (Math.round(ms / 6) / 100).toFixed(2)+'%';
    const [exposure, seconds, percent, next, chapter, score, bars, timeRule, quizRule] = data;
    assert.equal(exposure,ms);
    assert.equal(Number.parseFloat(seconds), ms/1000);
    assert.match(seconds,/\/60(?:\.0+)?秒/);
    assert.equal(percent,shown);
    assert.deepEqual([next, chapter],[ok,ok]);
    if (best >= 0) assert.match(score, new RegExp(best + '\\s*/\\s*3'));
    else assert.doesNotMatch(score, /[0-3]\s*\/\s*3/);
    if (spans !== undefined) assert.equal(bars,spans);
    assert(timeRule && quizRule, 'Missing learning requirements');
    counts.states++;
  }
  async function reset() {
    await trigger('#resetAll');
    await $('#confirm').waitFor();
    await trigger('#clear');
    await $('#confirm').waitFor({state:'hidden'});
    await progress(0,-1,0);
    assert.equal(await position(),0);
    assert.equal(await $('#questions input:checked').count(),0);
    assert(await $('#submit').isVisible());
    assert.equal(await text('#stepTitle'),course.lessons[0].steps[0].title);
  }
  async function sample(i) {
    await trigger('#history');
    await $('#records').waitFor();
    assert.equal(await $('#samples button').count(),8);
    if (!counts.samples) await layout('sample dialog');
    await trigger($('#samples button').nth(i));
    await $('#records').waitFor({state:'hidden'});
    counts.samples++;
  }
  async function lesson(n) {
    const info = course.lessons[n-1];
    assert.equal(await seek.getAttribute('max'),String(info.duration));
    assert.equal(await $('.steps button').count(),info.steps.length);
    const which = info.steps.filter(step => step.start <= 0).length-1;
    if (await position() === 0) assert.equal(await text('#stepTitle'),info.steps[which].title);
  }
  async function playPause() {
    const start = await position();
    await trigger('#togglePlay');
    await page.waitForFunction(t => +document.querySelector('#seek').value >= t, start + 300);
    await trigger('#togglePlay');
    const end = await position();
    assert(end > start && end < start+7000, 'Unexpected playback interval');
    await page.waitForTimeout(140);
    assert.equal(await position(),end,'Pause did not hold position');
    counts.playback++;
    return end;
  }
  async function quiz(values, result, best) {
    assert.equal(await $('#questions fieldset').count(),3);
    assert.deepEqual(course.questions.map(q=>q.answer),[1,2,0]);
    for (let i=0; i<values.length; ++i) {
      const choices = $('#questions fieldset').nth(i).locator('input[type=radio]');
      assert.equal(await choices.count(),3);
      const input = choices.nth(values[i]);
      if (mobile) await input.tap();
      else await input.press('Space');
      assert(await input.isChecked());
    }
    await trigger('#submit');
    await $('#again').waitFor();
    assert.match(await text('#result'),new RegExp(result+'\\s*/\\s*3'));
    assert.match(await text('#best'),new RegExp(best+'\\s*/\\s*3'));
    counts.quiz++;
  }
  async function extended() {
    const waitMs = n => page.waitForFunction(v=>+document.querySelector('#seek').value >= v,n,{timeout:35000});
    const scene = () => $('#art').innerHTML();
    const step = async n => trigger($('.steps button').nth(n));
    const drag = async t => {
      await seek.scrollIntoViewIfNeeded();
      const r = await seek.boundingBox();
      const x = ms => r.x+7.5+ms*(r.width-15)/60000, y = r.y+r.height/2;
      await page.mouse.move(x(await position()),y);
      await page.mouse.down();
      await page.mouse.move(x(t),y,{steps:16});
      await page.mouse.up();
      assert(Math.abs(await position()-t)<500);
    };
    const upload = async (raw, valid) => {
      await trigger('#history');
      await $('#load').setInputFiles({name:'input.json',mimeType:'application/json',buffer:Buffer.from(raw)});
      if (!valid) {
        await page.waitForFunction(()=>document.querySelector('#bad').textContent.trim().length>0);
        await trigger('#records .close');
      }
      await $('#records').waitFor({state:'hidden'});
    };
    if (mobile) {
      // F06: touch the film, slider and radio groups. Submit with one answer missing.
      await playPause();
      const before = await total();
      await seek.tap();
      assert(Math.abs(await position()-30000) < 1000);
      assert.equal(await total(),before);
      for (const [q,i] of [[0,0],[0,1],[1,2]])
        await $('#questions fieldset').nth(q).locator('input').nth(i).tap();
      assert.deepEqual(await $('#questions input:checked').evaluateAll(c=>c.map(e=>e.value)),['1','2']);
      await trigger('#submit');
      assert.equal(await text('#result'),'');
      await progress(before,-1,1);
      console.log('390 F06 touch, radio exclusivity and incomplete submit passed');
      return;
    }
    // F02: exercise the unmodified browser clock.
    await page.waitForTimeout(2000);
    assert.equal(await position(),0);
    await trigger('#togglePlay');
    await waitMs(3000);
    await trigger('#togglePlay');
    const paused = await position(), still = await scene();
    await page.waitForTimeout(2000);
    assert.equal(await position(),paused);
    assert(still === await scene());
    await progress(paused,-1,1);
    await playPause();
    assert((await position()) > paused);
    // F03: continue real playback either side of a discontinuity.
    await reset();
    await trigger('#togglePlay');
    await waitMs(2000);
    await drag(40000);
    const first = await total(), origin = await position();
    assert(first >= 2000 && first < 5000);
    await trigger('#togglePlay');
    await waitMs(origin+2000);
    await trigger('#togglePlay');
    const elapsed = first+await position()-origin;
    await progress(elapsed,-1,2);
    await drag(10000);
    await progress(elapsed,-1,2);
    // F04: the current step tracks keyboard moves and the catalog.
    for (const [act,t,i] of [[1,15000,1],['ArrowLeft',14000,0],['ArrowRight',15000,1],[3,45000,3]]) {
      if (typeof act==='number') await step(act);
      else await seek.press(act);
      assert.equal(await position(),t);
      assert.equal(await text('#stepTitle'),course.lessons[0].steps[i].title);
      assert.equal(await text('#tip'),course.lessons[0].steps[i].tip);
      assert.equal(await total(),elapsed);
    }
    // F05: a 30-second actual run, not a mocked animation tick.
    await reset();
    await step(2);
    const old = await scene();
    await trigger('#togglePlay');
    await waitMs(38000);
    assert(old !== await scene());
    await waitMs(46000);
    const second = await scene();
    await waitMs(54000);
    assert(second !== await scene());
    await waitMs(60000);
    assert.equal(await text('#current'),'01:00');
    assert.equal(await text('#stepTitle'),course.lessons[0].steps[3].title);
    assert.equal(await $('#togglePlay').getAttribute('aria-label'),'重播');
    assert.equal(await $('audio,video').count(),0);
    await progress(30000,-1,1);
    await step(2);
    await playPause();
    await progress(30000,-1,1);
    console.log('1440 F02–F05 wall clock, seeking and animated run to end passed');
    // F07, F08: feedback, reset between attempts and locked controls.
    await reset();
    await quiz([1,0,1],1,1);
    assert.deepEqual(await $('.explain').evaluateAll(nodes=>nodes.map(n=>!n.hidden&&n.textContent.length>5&&!n.classList.contains('miss'))),[true,false,false]);
    assert.equal(await $('.explain:visible').count(),3);
    await trigger('#again');
    await progress(0,1,0);
    await reset();
    for (const idx of [-1,0,3]) {
      if (idx!==-1) await sample(idx);
      for (const s of ['#next','#chap2']) {
        assert(await $(s).isDisabled());
        await $(s).scrollIntoViewIfNeeded();
        const rect = await $(s).boundingBox();
        await page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2);
        assert.equal(await $(s).evaluate(b=>{b.focus();return document.activeElement===b}),false);
        await lesson(1);
      }
      assert.deepEqual(await $('.rule').evaluateAll(ns=>ns.map(n=>n.classList.contains('met'))),[idx===3,idx===0]);
    }
    // F09–F11: eligibility can be reached by either route.
    await sample(1);
    await trigger('#next');
    await lesson(2);
    await playPause();
    await step(1);
    await playPause();
    await trigger('#chap1');
    await progress(48000,2,1);
    await trigger('#chap2');
    await lesson(2);
    await sample(0);
    await trigger('#togglePlay');
    await waitMs(48999);
    await trigger('#togglePlay');
    await progress(await position(),2,1);
    await sample(3);
    await quiz([1,2,1],2,2);
    await progress(48000,2,2);
    await sample(7);
    await trigger('#next');
    await upload(JSON.stringify(await page.evaluate(()=>window.FoldRecord.samples[5])),true);
    await progress(0,-1,0);
    await lesson(1);
    assert.equal(await position(),60000);
    // F12: reject semantically invalid and malformed data atomically.
    await sample(4);
    const broken = JSON.stringify({title:'末尾越界',events:[{type:'seek',to:13000},{type:'play',from:13000,to:60001}]});
    for (const raw of [broken,broken.slice(0,-1)]) {
      await upload(raw,false);
      await progress(48000,2,2);
      assert.equal(await position(),24000);
    }
    // F13: cancelling and confirming an in-play reset.
    await sample(1);
    await quiz([1,2,0],3,3);
    await trigger('#next');
    await trigger('#togglePlay');
    await waitMs(400);
    await trigger('#resetAll');
    await trigger('#confirm .close');
    await progress(48000,3,1);
    assert((await position())>=400);
    await trigger('#togglePlay');
    await reset();
    await page.waitForTimeout(2000);
    await progress(0,-1,0);
    assert.equal(await position(),0);
    await sample(1);
    await trigger('#next');
    assert.equal(await position(),0);
    await reset();
    console.log('1440 F07–F13 grades, chapter access, invalid imports and reset passed');
    // Q09, Q10: six score attempts and a one-millisecond gap.
    const scores=['AAB','BAB','ACB','BCB','AAB','BCA'];
    for(const [index,letters] of scores.entries()){
      if(index) await trigger('#again');
      const best=[0,1,1,2,2,3][index];
      await quiz([...letters].map(c=>'ABC'.indexOf(c)),[0,1,1,2,0,3][index],best);
      await progress(0,best,0);
    }
    for(const gap of [0,1]){
      await upload(JSON.stringify({title:'两段拼接',events:[{type:'quiz',score:2},{type:'play',from:0,to:31000},{type:'play',from:31000+gap,to:48000}]}),true);
      await progress(48000-gap,2,1+gap);
      assert.equal(await position(),48000);
    }
    console.log('1440 Q09 and Q10 graded attempts and gap passed');
  }
  try {
    await page.goto(url,{waitUntil:'load'});
    await ready();
    assert.deepEqual(issues,[]);
    assert.deepEqual(await page.evaluate(()=>window.FoldCourse),course);
    assert((await $('#art path').count())>0, 'Expected an actual course illustration');
    await progress(0,-1,0);
    await lesson(1);
    await layout('initial');
    if (rubric) {
      await extended();
      assert.deepEqual(issues,[]);
      return;
    }
    const studio = await $('#studio').boundingBox(), side = await $('aside').boundingBox();
    if (mobile) assert(side.y >= studio.y+studio.height-1);
    else assert(side.x >= studio.x+studio.width-1);
    await shot('screen-'+width);

    // Real elapsed time, native mouse drag and range keyboard navigation.
    const first = await playPause();
    await progress(first,-1,1);
    await seek.scrollIntoViewIfNeeded();
    const r = await seek.boundingBox();
    const x = r.x + 7.5 + (r.width-15)*first/60000, y = r.y+r.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(r.x+r.width-1,y,{steps:14});
    await page.mouse.up();
    assert.equal(await position(),60000);
    await progress(first,-1,1);
    await seek.press('ArrowLeft');
    assert.equal(await position(),59000);
    await seek.press('ArrowRight');
    assert.equal(await position(),60000);
    await progress(first,-1,1);
    await trigger($('.steps button').nth(1));
    assert.equal(await position(),15000);
    assert.equal(await text('#stepTitle'),course.lessons[0].steps[1].title);
    const afterJump = await playPause();
    await progress(first+(afterJump-15000),-1,2);
    await trigger($('#enlarge'));
    assert(await $('#film.big').isVisible());
    await layout('enlarged');
    await trigger('#enlarge');
    assert.equal(await $('#film.big').count(),0);

    // Seeking while playing must stop the clock; the gap must never count as exposure.
    await reset();
    await trigger('#togglePlay');
    await page.waitForFunction(()=>+document.querySelector('#seek').value > 210);
    await seek.press('ArrowRight');
    const frozen = await position(), covered = await total();
    assert.equal(frozen-covered,1000);
    await page.waitForTimeout(150);
    assert.equal(await position(),frozen);
    await progress(covered,-1,1);
    counts.playback++;

    const rows = [
      [47999,2,1,47999],[48000,2,1,48000],[47000,-1,2,60000],[48000,1,2,36000],
      [48000,2,2,24000],[0,-1,0,60000],[0,3,0,0],[60000,3,1,60000]
    ];
    for (const [i,[ms, best, bars, pos]] of rows.entries()) {
      await sample(i);
      await progress(ms,best,bars);
      assert.equal(await position(),pos);
      if (i <= 2) {
        if (!(await $('#spanList').isVisible())) await trigger('#intervalLink');
        assert.equal(await $('#intervalLink').getAttribute('aria-expanded'),'true');
        const intervals = await text('#spanList');
        if (i===0) assert.match(intervals,/47\.999/);
        if (i===1) assert.match(intervals,/48/);
        if (i===2) assert.match(intervals,/35[\s\S]*48[\s\S]*(?:60|01:00)/);
        await layout('intervals '+i);
        if (!mobile && i<2) await shot('edge-'+ms);
        await trigger('#intervalLink');
        assert(!(await $('#spanList').isVisible()));
      }
    }

    // Load an actual file. A malformed replacement must leave the prior state untouched.
    await trigger('#history');
    await $('#load').setInputFiles(jsonFile);
    await $('#records').waitFor({state:'hidden'});
    await progress(47000,-1,2);
    assert.equal(await position(),60000);
    await trigger('#history');
    const malformed = JSON.stringify({title:'不完整记录',events:[
      {type:'quiz',score:3},{type:'play',from:0,to:60001}
    ]});
    await $('#load').setInputFiles({name:'invalid.json', mimeType:'application/json', buffer:Buffer.from(malformed)});
    await page.waitForFunction(()=>document.querySelector('#bad').textContent.trim().length>0);
    await layout('invalid import');
    assert(await $('#records').isVisible());
    await trigger('#records .close');
    await progress(47000,-1,2);
    assert.equal(await position(),60000);
    // Fill exactly one second of the 13-second gap in a fresh local JSON.
    const extra = JSON.parse(fs.readFileSync(jsonFile,'utf8'));
    extra.events.push({type:'play',from:35000,to:36000});
    await trigger('#history');
    await $('#load').setInputFiles({name:'add-one.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(extra))});
    await $('#records').waitFor({state:'hidden'});
    await progress(48000,-1,2);

    await quiz([1,0,1],1,1);
    await progress(48000,1,2);
    await trigger('#again');
    await quiz([1,2,1],2,2);
    await progress(48000,2,2);
    await layout('quiz pass');
    if (!mobile) await shot('quiz');
    await trigger('#again');
    await quiz([1,0,1],1,2);
    await progress(48000,2,2);
    await trigger($('.steps button').nth(0));
    await playPause();
    await progress(48000,2,2);
    await trigger('#next');
    await lesson(2);
    await layout('lesson 2');
    if (!mobile) await shot('lesson2');
    await playPause();
    await progress(48000,2,2);
    await trigger($('.steps button').nth(1));
    assert.equal(await text('#stepTitle'),course.lessons[1].steps[1].title);
    assert.equal(await position(),15000);
    await trigger('#chap1');
    await lesson(1);
    await trigger('#chap2');
    await lesson(2);
    await trigger('#resetAll');
    await trigger('#confirm .close');
    await progress(48000,2,2);
    await reset();
    await layout('reset');
    await sample(0);
    await progress(47999,2,1);
    await playPause();
    assert((await total())>48000);
    await progress(await position(),2,1);
    await page.reload();
    await ready();
    await progress(0,-1,0);
    assert.deepEqual(issues,[]);
    console.log(width+'x'+height, mobile?'touch + mouse + keys':'keyboard + mouse', JSON.stringify(counts), '3 file imports');
  } catch(e) {
    if (issues.length) console.error(issues);
    throw e;
  } finally { await page.close(); }
}

(async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(),'bindery-ui-'));
  const files = [];
  let browser;
  try {
    for (const file of ['index.html','book.css','course.js','record.js','paper.js','classroom.js']) {
      const target = path.join(temp,file);
      fs.copyFileSync(path.join(root,'reference',file),target,fs.constants.COPYFILE_EXCL);
      files.push(target);
    }
    const jsonFile = path.join(temp,'03.json');
    fs.copyFileSync(path.join(root,'assets','records','03.json'),jsonFile,fs.constants.COPYFILE_EXCL);
    files.push(jsonFile);
    browser = await chromium.launch({channel:'msedge',headless:true});
    const url = pathToFileURL(path.join(temp,'index.html')).href;
    for (const [width,height] of [[1440,1000],[390,844]]) {
      await check(browser,url,width,height,jsonFile);
    }
    assert.deepEqual(issues,[]);
    console.log('Edge',browser.version(),'offline, no external requests, console or script errors');
    if (capture) {
      assert.equal(screens.size,6);
      const dir = path.join(root,'rubric','evidence');
      fs.mkdirSync(dir,{recursive:true});
      for (const [name,bytes] of screens) fs.writeFileSync(path.join(dir,name+'.png'),bytes);
      console.log('Saved',screens.size,'screenshots');
    }
  } finally {
    await browser?.close();
    for (const file of files) fs.unlinkSync(file);
    fs.rmdirSync(temp);
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
