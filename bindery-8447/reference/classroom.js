// 课件时钟、答题与回放。所有状态均留在当前页面内。
(() => {
'use strict';
const $ = id => document.getElementById(id);
const {lessons, questions}=window.FoldCourse;
const {merge, summary, replay, samples}=window.FoldRecord;
const svg=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const pad=n=>String(n).padStart(2,'0');
const seconds=ms=>(ms/1000).toFixed(3);
const stamp=ms=>pad(Math.floor(ms/60000))+':'+pad(Math.floor(ms/1000)%60);
let lesson=0, pos=[0,0], ranges=[], best=-1, attempts=[], lastStep=-1;
let playing=false, tick=0, anchor=0, origin=0, countFrame=0, notified=false;
let activeLoad=0, toastTimer=0;
const current=()=>lessons[lesson];
const progress=()=>summary(ranges,best);
function toast(s){
  clearTimeout(toastTimer);
  $('toast').textContent=s;
  toastTimer=setTimeout(()=>$('toast').textContent='',1900);
}
function setPlay(){
  const b=$('togglePlay'), label=playing?'暂停':pos[lesson]===current().duration?'重播':'播放';
  b.innerHTML=svg(playing?'pause':label==='重播'?'reset':'play');
  b.setAttribute('aria-label',label);
  b.title=label;
  $('canvasButton').setAttribute('aria-label',label+'课件');
}
function showMenu(){
  $('chapters').replaceChildren();
  lessons.forEach((l,i)=>{
    const button=document.createElement('button');
    button.className='lesson'+(i===lesson?' active':'');
    button.id='chap'+(i+1);
    if(i===lesson)button.setAttribute('aria-current','true');
    button.innerHTML='<span class="n">'+pad(i+1)+'</span><strong>'+l.title+'</strong><time>'+stamp(l.duration)+'</time><span class="flag"></span>';
    button.onclick=()=>go(i);
    $('chapters').append(button);
    if(i!==lesson)return;
    const group=document.createElement('div');
    group.className='steps';
    l.steps.forEach(s=>{
      const node=document.createElement('button');
      node.innerHTML=s.title+'<time>'+stamp(s.start)+'</time>';
      node.onclick=()=>{seek(s.start);bringFilm()};
      group.append(node);
    });
    $('chapters').append(group);
  });
  $('marks').innerHTML=current().steps.slice(1).map(s=>'<i style="left:'+100*s.start/current().duration+'%"></i>').join('');
  $('length').textContent=stamp(current().duration);
  $('seek').max=current().duration;
  delete $('next').dataset.state;
  lastStep=-1;
  draw(); update(); setPlay();
}
function draw(){
  const l=current(), t=pos[lesson];
  const ix=l.steps.reduce((k,s,i)=>t>=s.start?i:k,0);
  if(lastStep!==ix){
    lastStep=ix;
    const s=l.steps[ix];
    $('stepNo').textContent=pad(ix+1);
    $('stepTitle').textContent=s.title;
    $('tip').textContent=s.tip;
    $('frameTag').textContent=l.title;
    $('frameNum').textContent=pad(ix+1)+' / '+pad(l.steps.length);
    $('art').setAttribute('aria-label',l.title+'，'+s.title+'。'+s.tip);
    document.querySelectorAll('.steps button').forEach((b,i)=>{
      b.classList.toggle('here',i===ix);
      if(i===ix)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
    });
  }
  $('current').textContent=stamp(t);
  $('seek').value=t;
  $('seek').setAttribute('aria-valuetext',seconds(t)+' 秒');
  $('played').style.width=t/l.duration*100+'%';
  window.drawPaper($('art'),lesson+1,t);
}
function rule(id,ok,label){
  const p=$(id);
  p.classList.toggle('met',ok);
  if(p.textContent!==label)p.innerHTML=(ok?svg('yes'):'')+label;
}
function update(){
  const {ms,pct,passed,unlocked}=progress();
  $('coverage').setAttribute('aria-valuenow',ms);
  $('coverage').setAttribute('aria-valuetext',seconds(ms)+' 秒，'+pct+'%');
  $('coverage').innerHTML=ranges.map(([a,b])=>'<i style="left:'+a/600+'%;width:'+(b-a)/600+'%"></i>').join('');
  $('percent').textContent=pct+'%';
  $('total').textContent=seconds(ms)+' / 60 秒';
  if(!$('spanList').hidden){
    $('spanList').innerHTML=ranges.map(([a,b])=>'<div>['+seconds(a)+', '+seconds(b)+') 秒</div>').join('')||'尚无已学区间';
  }
  const missing=48000-ms;
  rule('timeRule',ms>=48000,ms>=48000?'已学满 48 秒':missing<1000?'还需学习 '+missing+' 毫秒':'还需学习 '+Number(seconds(missing))+' 秒');
  rule('quizRule',passed,passed?'小测已通过 · '+best+' / 3':best<0?'小测至少答对 2 题':'小测最高 '+best+' / 3，需答对 2 题');
  $('best').textContent='最高分 '+(best<0?'—':best+' / 3');
  $('chap2').disabled=!unlocked;
  const target=lesson===1?'返回第一课':'进入第二课';
  $('next').disabled=!unlocked;
  if($('next').dataset.state!==target+unlocked){
    $('next').dataset.state=target+unlocked;
    $('next').innerHTML=svg(unlocked?'turn':'lock')+target;
    $('chap1').querySelector('.flag').innerHTML=lesson===0?svg('live'):svg('yes');
    $('chap2').querySelector('.flag').innerHTML=svg(lesson===1?'live':unlocked?'turn':'lock');
  }
  if(notified!==unlocked){
    notified=unlocked;
    $('status').textContent=unlocked?'第二课已解锁':'第二课已锁定';
  }
}
// 同一轮连续播放只用一个起始时间，禁止用拖动后的目标值作为上一段的终点。
function advance(now){
  const t=Math.min(current().duration,origin+Math.floor(Math.max(0,now-anchor)));
  if(t<=pos[lesson])return;
  if(lesson===0)ranges=merge(ranges,pos[0],t);
  pos[lesson]=t;
  draw();
  if(lesson===0)update();
}
function frame(){
  if(!playing)return;
  const now=performance.now();
  if(now-countFrame>=1000/30||origin+now-anchor>=current().duration){
    countFrame=now;
    advance(now);
  }
  if(pos[lesson]>=current().duration){pause(false);return}
  tick=requestAnimationFrame(frame);
}
function pause(flush=true){
  if(!playing)return;
  playing=false;
  cancelAnimationFrame(tick);
  if(flush)advance(performance.now());
  setPlay();
}
function toggle(){
  if(playing){pause();return}
  if(pos[lesson]===current().duration)seek(0);
  origin=pos[lesson];
  anchor=countFrame=performance.now();
  playing=true;
  setPlay();
  tick=requestAnimationFrame(frame);
}
function seek(t){
  pause();
  pos[lesson]=Math.max(0,Math.min(Math.round(t),current().duration));
  draw();setPlay();
}
function bringFilm(){
  const r=$('film').getBoundingClientRect();
  if(r.top<0||r.bottom>innerHeight)$('film').scrollIntoView({block:'start'});
}
function go(index){
  if(index===1&&!progress().unlocked)return;
  pause();
  if(index!==lesson){lesson=index;showMenu()}
  bringFilm();
}
$('canvasButton').onclick=$('togglePlay').onclick=toggle;
$('next').onclick=()=>go(1-lesson);
$('seek').addEventListener('pointerdown',()=>pause());
$('seek').addEventListener('input',e=>seek(Number(e.target.value)));
$('seek').addEventListener('keydown',e=>{
  const dt={ArrowRight:1000,ArrowLeft:-1000,ArrowUp:1000,ArrowDown:-1000,PageUp:5000,PageDown:-5000};
  if(Object.hasOwn(dt,e.key)||e.key==='Home'||e.key==='End'){
    e.preventDefault();pause();
    seek(e.key==='Home'?0:e.key==='End'?current().duration:pos[lesson]+dt[e.key]);
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',()=>pause());
$('enlarge').onclick=()=>{
  const big=$('film').classList.toggle('big');
  $('enlarge').innerHTML=svg(big?'small':'expand');
  $('enlarge').title=big?'收起课件':'放大课件';
  $('enlarge').setAttribute('aria-label',$('enlarge').title);
  document.querySelectorAll('header,.heading,.tip,aside,.test,footer').forEach(n=>n.inert=big);
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('film').classList.contains('big'))$('enlarge').click()});
$('intervalLink').onclick=()=>{
  $('spanList').hidden=!$('spanList').hidden;
  $('intervalLink').setAttribute('aria-expanded',String(!$('spanList').hidden));
  update();
};
function buildQuiz(){
  $('questions').innerHTML=questions.map((q,i)=>
    '<fieldset><legend>'+pad(i+1)+'　'+q.text+'</legend><div class="options">'+
    q.options.map((x,j)=>'<label><input type="radio" required name="q'+i+'" value="'+j+'">'+x+'</label>').join('')+
    '</div><p class="explain" hidden></p></fieldset>').join('');
  $('again').hidden=true;
  $('submit').hidden=false;
  $('result').textContent='';
}
$('quiz').onsubmit=e=>{
  e.preventDefault();
  if($('submit').hidden||!$('quiz').reportValidity())return;
  pause();
  let score=0;
  document.querySelectorAll('#questions fieldset').forEach((fs,i)=>{
    const q=questions[i], answer=Number(fs.querySelector(':checked').value);
    const hit=answer===q.answer;
    if(hit)score++;
    const labels=fs.querySelectorAll('label');
    labels[q.answer].classList.add('correct');
    if(!hit)labels[answer].classList.add('wrong');
    const text=fs.querySelector('.explain');
    text.hidden=false;
    text.classList.toggle('miss',!hit);
    text.textContent=(hit?'答对了。':'正确答案是「'+q.options[q.answer]+'」。')+q.why;
    fs.disabled=true;
  });
  attempts.push(score);
  best=Math.max(best,score);
  $('result').textContent='本次 '+score+' / 3　'+(score>=2?'通过小测':'再试一次吧')+'，最高分 '+best+' / 3。';
  $('submit').hidden=true;
  $('again').hidden=false;
  update();
};
$('again').onclick=()=>{buildQuiz();$('test').scrollIntoView({block:'start'});$('questions').querySelector('input').focus({preventScroll:true})};
$('returnToFilm').onclick=bringFilm;
function replaceState(state){
  pause(false);
  activeLoad++;
  lesson=0;pos=[state.position,0];
  ({ranges,best,attempts}=state);
  $('spanList').hidden=true;
  $('intervalLink').setAttribute('aria-expanded','false');
  $('spanList').replaceChildren();
  buildQuiz();showMenu();
  if(attempts.length)$('result').textContent='记录中最近一次小测 '+attempts.at(-1)+' / 3，已作答 '+attempts.length+' 次。';
  window.scrollTo(0,0);
}
function loadRecord(data){
  const state=replay(data);
  $('records').close();
  replaceState(state);
  toast('已回放学习记录');
}
$('history').onclick=()=>{
  pause();$('bad').textContent='';$('load').value='';
  $('records').showModal();
};
$('records').onclose=()=>{activeLoad++};
samples.forEach((ex,i)=>{
  const btn=document.createElement('button');
  btn.innerHTML='<b>'+pad(i+1)+'</b>'+ex.title;
  btn.onclick=()=>loadRecord(ex);
  $('samples').append(btn);
});
$('load').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  const token=++activeLoad;
  e.target.value='';
  try{
    if(file.size>4*1024*1024)throw new TypeError('记录文件请控制在 4 MiB 以内');
    const text=await file.text();
    if(token!==activeLoad||!$('records').open)return;
    loadRecord(text);
  }catch(err){
    if(token===activeLoad)$('bad').textContent=(err instanceof TypeError?err.message:'文件读取失败')+'。原记录已保留。';
  }
};
$('resetAll').onclick=()=>{pause();$('confirm').showModal()};
$('clear').onclick=()=>{
  $('confirm').close();
  replaceState({ranges:[],best:-1,attempts:[],position:0});
  toast('已复位');
};
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
showMenu();buildQuiz();
})();
