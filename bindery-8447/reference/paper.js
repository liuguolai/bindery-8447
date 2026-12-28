/* 一张纸的装帧课 · 课件画面，所有路径均由本题绘制。
 * drawPaper(svg, 1 | 2, ms) 只依赖课号与时间。拖动定位、倒放、暂停复看共用同一投影。
 */
(() => {
  'use strict';
  const W=150, H=264, HALF=Math.PI/2;
  const {sin,cos,min,max,abs}=Math;
  const clamp=t=>min(1,max(0,t));
  const smooth=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
  const round=n=>Math.round(n*1000)/1000;
  const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const pt=([x,y])=>round(x)+' '+round(y);
  const rect=(x,y,w,h,color,attr='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" ${attr}/>`;
  const path=(d,color,attr='')=>`<path d="${d}" fill="${color}" ${attr}/>`;
  const line=(d,color,width=1,attr='')=>path(d,'none',`stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${attr}`);
  const circ=(x,y,r,color,attr='')=>`<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" fill="${color}" ${attr}/>`;
  const ring=(x,y,r,c,w,attr='')=>circ(x,y,r,'none',`stroke="${c}" stroke-width="${w}" ${attr}`);
  const group=(transform,html,extra='')=>`<g transform="${transform}" ${extra}>${html}</g>`;
  const jade='#164c46', vermilion='#bb4325', brass='#ad7136', cream='#fdf5dd';
  let seq=0;
  const mount=new WeakMap();

  function illustration(id) {
    const link=(k)=>'url(#'+id+k+')';
    const use=(k,x=0,y=0)=>`<use href="#${id+k}" x="${x}" y="${y}"/>`;
    const asset=(k,d)=>`<g id="${id+k}">${d}</g>`;
    const gradient=(k,stops,angle='')=>`<linearGradient id="${id+k}" ${angle}>${stops.map(([at,c,op=1])=>`<stop offset="${at}" stop-color="${c}" stop-opacity="${op}"/>`).join('')}</linearGradient>`;
    const vertical='x2="0" y2="1"';
    const paint=[
      gradient('desk',[[0,'#fcf7eb'],[.55,'#f5ecdb'],[1,'#e9dbc1']],'x2=".82" y2="1"'),
      gradient('sheet',[[0,'#fdf6e3'],[.58,'#fff9ec'],[1,'#f0e0bf']],vertical),
      gradient('cloth',[[0,'#d9512b'],[.6,'#c33b1f'],[1,'#a4361d']],'x2=".38" y2="1"'),
      gradient('shade',[[0,'#3e2e1b',.03],[.66,'#3e2e1b',.18],[.91,'#3e2e1b',.26],[1,'#3e2e1b',.46]]),
      gradient('light',[[0,'#845d27',.24],[.06,'#8e6b45',.12],[.3,'#976b38',.025],[.72,'#ffedcf',.06],[1,'#fff9e4',.26]]),
      gradient('wood',[[0,'#ebcc8e'],[.2,'#f6dfb1'],[.8,'#e9cb8c'],[1,'#d6aa62']],vertical),
      gradient('ivory',[[0,'#fffcf0'],[.66,'#f6e7c3'],[1,'#d4ae71']],vertical),
      gradient('ground',[[0,'#965f23',0],[.48,'#965f23',.34],[1,'#965f23',0]]),
      `<filter id="${id}soft" x="-35%" y="-80%" width="170%" height="260%"><feGaussianBlur stdDeviation="8"/></filter>`,
      `<clipPath id="${id}cut">${rect(0,0,W,H,'white')}</clipPath>`
    ].join('');
    // 固定纸纤维，定位时不会产生随机闪动。
    let seed=13209;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const flecks=[['#642f0b',.15],['#fffce6',.35],['#a27c4f',.17]].map(([c,a])=>
      line(list(76,i=>`M${round(rand()*74)} ${round(rand()*74)}l${round(.3+rand()*(i%7?1.3:6))} ${round(rand()*2-1)}`),c,.68,`opacity="${a}"`)).join('');
    const grain=`<pattern id="${id}grain" width="76" height="76" patternUnits="userSpaceOnUse">${flecks}</pattern>`;
    const mark=asset('mark',line('M-7 0H7M0 -7V7',brass,.9)+ring(0,0,3.3,brass,.7));
    const sky=rect(0,0,800,440,link('desk'))+rect(0,0,800,440,link('grain'))+
      group('translate(0 0)',list(4,i=>use('mark',i%2?770:30,i<2?30:410))
        +line(list(45,i=>`M${246+7*i} 20v${i%11===0?7:i%2===0?4:2}`),brass,.9)
        +line(list(17,i=>`M20 ${148+i*9}h${i%4===0?6:3}M780 ${148+i*9}h-${i%4===0?6:3}`),brass,.85),'opacity=".5"');
    // 一幅连续的六联山水，先在展开的整张纸上绘制，再以面板裁切。
    const gull=asset('gull',path('M-15 -6Q-7 -6 0 -1Q6 -7 14 -5Q6 -4 0 3Q-6 -4 -15 -6Z',jade));
    const cloud=asset('cloud',line('M0 0h77c17 0 17 -13 7 -13c-8 0 -8 8 -1 8h35M54 6h37M98 6h7',brass,1.3));
    const pine=asset('pine',line('M0 0l-2 -31L0 -50M-1 -21l10 -11M-1 -33l-7 -7',jade,1.9)+
      path('M0 -60l-7 14 5 -1 -11 10 7 -1 -11 12 12 -3 -13 12Q-6 -20 0 -18Q8 -21 16 -16L5 -28 15 -26 5 -37 11 -35 3 -48 6 -46Z',jade));
    const top=path('M0 159Q70 129 108 146C187 169 236 85 285 86Q341 90 389 129T504 130C569 92 580 109 630 93S705 83 737 90T900 108V264H0Z','#e0c699');
    const far=path('M0 93C96 82 139 131 209 140S297 127 335 112C376 93 384 105 411 114S466 152 499 157C568 173 647 96 699 112Q777 135 826 102L900 90V264H0Z','#8ba9a0');
    let mid=path('M0 161L70 151Q138 153 203 120C235 97 267 114 337 160Q373 181 418 189Q467 205 563 156Q608 127 680 159T790 153T900 125V264H0Z','#417a70');
    mid+=path('M0 171C181 169 274 175 369 182C446 189 505 171 571 170Q689 167 900 177V264H0Z','#f9ecc9');
    const lake=list(24,i=>{
      const x=183+rand()*440,y=177+rand()*37;
      return line(`M${round(x)} ${round(y)}h${round(rand()*93+21)}`,i%3? '#b2ac87':'#efa652',i%3?1:1.7);
    });
    const near=path('M0 140C88 134 110 150 157 175C217 210 284 179 337 202Q387 221 433 215L542 220C487 222 482 234 368 237Q263 238 216 264H0Z','#225e55')+
      path('M900 141L810 156Q751 130 690 157Q659 180 612 183L544 193Q642 196 702 217Q668 218 591 240Q518 256 393 264H900Z',jade)+
      path('M0 208C104 179 173 211 219 212Q293 216 352 240L473 253Q417 257 398 264H0Z',jade);
    const woods=list(18,i=>{
      const x=149+rand()*122,s=.18+rand()*.77;
      return group(`translate(${round(x)} ${round(173+(x-146)*.21)}) scale(${round(s)})`,use('pine'));
    })+list(15,i=>{
      const x=656+rand()*96,s=.22+rand()*1.04;
      return group(`translate(${round(x)} ${round(178-(x-656)*.28)}) scale(${round(s)})`,use('pine'));
    });
    const boat=group('translate(469 194)',path('M-21 0L25 -2Q19 6 4 6H-9Z',jade)+line('M0 0V-32',jade,1.8)+path('M-2 -30L-18 -4L-2 -4Z',vermilion)+path('M3 -26L15 -6L3 -6Z',brass));
    const art=asset('art',rect(0,0,900,H,link('sheet'))+circ(518,81,39,'#de582f')+ring(518,81,45,brass,1.25)+
      group('translate(174 70) scale(.8)',use('cloud'))+group('translate(543 110) scale(.75)',use('cloud'))+
      group('translate(601 64) scale(.9)',use('cloud'))+top+far+mid+lake+near+woods+boat+
      group('translate(345 64) rotate(-7)',use('gull'))+group('translate(381 51) scale(.65)',use('gull'))+group('translate(408 75) scale(.5)',use('gull'))+
      list(6,i=>rect(i*W+10,10,130,244,'none',`stroke="#ad8548" stroke-width=".7" opacity=".4"`))+
      rect(0,0,900,H,link('grain')));
    // 封板：朱红布纹、金边和阴刻山脊。
    const foil='#ffdfa0';
    const ridges=list(10,i=>line(`M10 ${143+i*6}q19 -2 30 -20q19 -30 44 2q27 34 55 20`,foil,i===0?1.8:1.1));
    const board=asset('board',
      rect(-2,-3,154,270,link('cloth'),'rx="2"')+
      rect(7,7,136,250,'none',`stroke="${foil}" stroke-width="1.1"`)+
      rect(10,10,130,244,'none',`stroke="${foil}" stroke-width=".65"`)+
      line('M16 19H134M16 245H134',foil,1)+
      list(4,i=>group(`translate(${i%2?140:10} ${i<2?10:254}) scale(${i%2?-1:1} ${i<2?1:-1})`,line('M0 17H5V5H17V0',foil,1.1)))+
      ring(75,86,34,foil,1)+ring(75,86,31,foil,.7)+circ(75,86,16,foil)+
      list(20,i=>group(`rotate(${18*i} 75 86)`,line('M75 65V60',foil,1)))+
      group('translate(75 86)',line('M-54 -2H-29M-42 3H-11M26 3H55M4 -3H40',foil,1.9))+
      path('M10 180L10 143q19 -2 30 -20q19 -30 44 2q27 34 55 20V193H10Z','#b5391c')+
      ridges+line('M12 155C55 161 101 90 139 122M12 161C55 167 101 96 139 128M12 167C55 173 101 102 139 134',foil,1.4)+
      line('M35 207H66L75 198L84 207H115M35 213H66L75 222L84 213H115',foil,1.2)+
      path('M69 210L75 204L81 210L75 216Z',foil)+rect(-2,-3,154,270,link('grain')));
    const ruler=asset('ruler',rect(0,4,940,32,'#6e471b','opacity=".14" rx="3"')+
      rect(0,0,940,32,link('wood'),'stroke="#a57537" stroke-width="1.5" rx="3"')+
      line(list(121,i=>`M${20+7.5*i} 32v-${i%20===0?26:i%5===0?18:10}`),'#77491e',1.5)+
      rect(0,0,940,32,link('grain')));
    const bone=asset('bone',path('M0 0C10 -12 129 -21 189 -12A13 13 0 0 1 188 14C105 20 19 13 0 0Z','#684411','opacity=".2" transform="translate(2 5)"')+
      path('M0 0C10 -12 129 -21 189 -12A13 13 0 0 1 188 14C105 20 19 13 0 0Z',link('ivory'),'stroke="#b18e5c" stroke-width="1.5"')+
      line('M9 0Q97 -10 177 -8','#fffdf8',2)+circ(187,0,4.8,'#91704d')+ring(187,0,5.8,'#fff9dd',1.7));
    return {link,use,html:`<defs>${paint+grain+mark+gull+pine+cloud+art+board+ruler+bone}</defs>${sky}`};
  }

  // 将六块等宽面板沿五道铰链折叠。每块取同一纸宽与高度，视线来自左上方。
  function camera(lesson,s) {
    const enter=(a,b)=>smooth(s,a,b);
    if(lesson===2) {
      const f=enter(7,12)-enter(13,16), g=enter(20,24);
      const tilt=.58-.18*f+.04*g, yaw=-.165+.13*f+.045*sin(s*.46);
      const offset=1-.76*f-g;
      return {tilt,yaw,theta:.88+.13*f-.11*g,scale:.91+.045*f+.125*g,offset,boards:1,cy:220};
    }
    const flat=enter(2,7), folded=enter(16,29), pressed=enter(30,38), open=enter(46,54);
    const squeeze=pressed-open;
    return {
      theta:.79*(1-flat)+.805*folded+.73*squeeze+.052*sin(s*1.2)*(enter(17,19)-enter(27,29))-.15*(enter(54,57)-enter(57,60)),
      tilt:.62-.47*flat+.46*folded-.02*squeeze,
      yaw:-.16*(1-flat)-.14*folded-.94*squeeze+.085*sin((s-54)*.9)*enter(52,55),
      scale:1.035-.295*flat+.26*folded+.28*squeeze,
      offset:enter(1,4.3),boards:1-enter(1,3.3),cy:214+8*(flat-folded)
    };
  }
  function project({tilt,yaw,theta,scale,cy}) {
    const x=W*cos(theta), z=W*sin(theta);
    const raw=Array.from({length:7},(_,i)=>{
      const a=i*x,b=(i%2)*z;
      return [(a*cos(yaw)-b*sin(yaw))*scale,(a*sin(yaw)+b*cos(yaw))*sin(tilt)*scale];
    });
    const middle=axis=>{
      const v=raw.map(p=>p[axis]);
      return (min(...v)+max(...v))/2;
    };
    const height=cos(tilt)*H*scale, mx=400-middle(0), my=cy-middle(1)-height/2;
    const pts=raw.map(([x,y])=>[mx+x,my+y]);
    const matrix=(i,dx=0,dy=0)=>{
      const [x,y]=pts[i], [a,b]=pts[i+1];
      return 'matrix('+[(a-x)/W,(b-y)/W,0,height/H,x+dx,y+dy].map(v=>Math.round(v*100000)/100000).join(' ')+')';
    };
    return {pts,height,matrix};
  }
  function arrow(x,y,x1,y1,bend,color,t=1) {
    if(t<=.005)return '';
    const cx=(x+x1)/2+bend, cy=(y+y1)/2;
    const q=clamp(t), k=1-q;
    const mx=k*k*x+2*q*k*cx+q*q*x1, my=k*k*y+2*q*k*cy+q*q*y1;
    const angle=Math.atan2(k*(cy-y)+q*(y1-cy),k*(cx-x)+q*(x1-cx))*180/Math.PI;
    const d=`M${pt([x,y])}Q${pt([x+q*(cx-x),y+q*(cy-y)])} ${pt([mx,my])}`;
    return line(d,cream,6)+line(d,color,3)+group(`translate(${pt([mx,my])}) rotate(${round(angle)})`,path('M5 0L-10 -7L-7 0L-10 7Z',color));
  }
  function foldFrame(ctx,lesson,ms){
    const {use,link}=ctx,s=ms/1000;
    const after=(a,b)=>smooth(s,a,b);
    const view=camera(lesson,s);
    // 推拉镜头保留折起纸边、离开纸面的封板和压痕工具的安全边距。
    const unit=project({...view,scale:1});
    const span=axis=>max(...unit.pts.map(p=>p[axis]))-min(...unit.pts.map(p=>p[axis]));
    const side=lesson===2?view.offset*87:0;
    view.scale=min(view.scale,(744-2*side)/span(0),384/(span(1)+unit.height));
    if(lesson===1)view.offset=min(view.offset,(752-span(0)*view.scale)/174);
    const {pts:p,height:h,matrix}=project(view);
    const step=lesson===1?min(3,Math.floor(s/15)):4+min(1,Math.floor(s/15));
    const layer=(a,html)=>a<.002?'':`<g opacity="${round(a)}">${html}</g>`;
    const u=p.map(([x,y])=>[x,y+h]);
    const bottom=u.map(pt).join('L');
    const width=max(...p.map(a=>a[0]))-min(...p.map(a=>a[0]));
    // 柔影随每个折点移动。远边阴影轻，接触线较深。
    let frame=rect(round(400-width*.63),round(max(...u.map(a=>a[1]))-10),round(width*1.28),19,link('ground'),'opacity=".46" filter="'+link('soft')+'"');
    frame+=group('translate(6 8)',line('M'+bottom,'#533115',18,'opacity=".29"'),`filter="${link('soft')}"`);
    frame+=group('translate(2 4)',line('M'+bottom,'#5f3c1f',5,'opacity=".24"'));
    const guides=lesson===2?(1-after(21,24)):0;
    const glue=lesson===2?after(15.4,19.8)*(1-after(22,24)):0;
    let boards='',over='';
    for(let i=5;i>=0;i--){
      const k=i%2?-1:1;
      let face=`<g clip-path="${link('cut')}">${use('art',-W*i)}</g>`;
      face+=rect(0,0,W,H,link(k===1?'light':'shade'),`opacity="${round(sin(view.theta))}"`);
      face+=line('M0 2H150',cream,2,'opacity=".9"')+line('M0 263H150','#997041',1.2);
      face+=line('M0 0H150V264H0Z','#86673d',.88,'opacity=".72"');
      if(guides>0&&(i===0||i===5)){
        face+=layer(guides,rect(2,2,146,260,'#fdf2d6','opacity=".76"')+
          rect(6,6,138,252,'none',`stroke="${vermilion}" stroke-width="2.6" stroke-dasharray="7 5"`)+
          line('M17 42V18H39M111 18H133V42M17 222V246H39M111 246H133V222',jade,4));
        if(glue>.001){
          const d='M29 32H121L29 65H121L29 98H121L29 131H121L29 164H121L29 197H121L29 230H121';
          const mask=`pathLength="1000" stroke-dasharray="${round(1000*glue)} 1001"`;
          face+=line(d,'#92734f',9,mask+' opacity=".22"')+line(d,'#fffef2',6,mask);
        }
      }
      frame+=group(matrix(i),face);
      if(i<5&&k===1)frame+=group(matrix(i),line('M149 0V264','#fffbe7',1.85,'opacity=".85"'));
      if(view.boards>0&&(i===0||i===5)){
        const sign=i===0?-1:1;
        const dx=sign*view.offset*87,dy=-view.offset*29;
        const shift=sign*3.2;
        boards+=group(matrix(i,dx+2,dy+6),rect(-3,-3,156,270,'#583412','opacity=".24" rx="3"'));
        boards+=group(matrix(i,dx-shift,dy+2),rect(-2,-3,154,270,'#7b2919','rx="2"'));
        boards+=group(matrix(i,dx,dy),use('board')+rect(-2,-3,154,270,link(k===1?'light':'shade'),'opacity=".46"'));
        if(guides>.01&&view.offset>.24){
          const pos=i===0?0:6;
          const [x,y]=p[pos];
          const ax=x+sign*6;
          over+=layer(guides*clamp((view.offset-.24)*2),line('M'+pt([x,y])+'l'+pt([dx,dy])+'M'+pt([x,y+h])+'l'+pt([dx,dy]),brass,1.5,'stroke-dasharray="4 5"')+
            arrow(ax+dx,y+h+dy+54,ax,y+h+12,sign*12,jade));
        }
      }
    }
    frame+=layer(view.boards,boards)+over;
    if(lesson===1) {
      const measure=after(5.2,7.9)*(1-after(14.3,16.5));
      if(measure>.001) {
        const y=p[0][1]-35-(1-measure)*26;
        frame+=layer(measure,group(`translate(${pt([p[0][0]-20*view.scale,y])}) scale(${round(view.scale)} 1)`,use('ruler')));
      }
      const marks=1-after(25.5,30);
      for(let i=1;i<6;i++){
        const [x,y]=p[i], [a,b]=u[i], mountain=i%2===1;
        const len=after(7+i*1.15,8.2+i*1.15);
        if(len<.002||!marks)continue;
        const c=mountain?vermilion:jade;
        const attr=mountain?'stroke-dasharray="9 5"':'stroke-dasharray="12 4 2 4"';
        const d='M'+pt([x,y-7])+'V'+round(y-7+(h+14)*len);
        frame+=layer(marks,line(d,cream,4)+line(d,c,2.3,attr)+circ(a,y-7+(h+14)*len,4.7,c,`stroke="${cream}" stroke-width="1.5"`));
        if(step===1) {
          const reveal=after(15.2+i*.89,16.75+i*.89);
          const pulse=sin((s-i*.89)*3)*3.5;
          const sy=mountain?b+8:y-8;
          const end=min(425,max(15,sy+(mountain?1:-1)*(39+pulse)));
          frame+=layer(reveal*(1-after(27,29.5)),arrow(x+(mountain?-19:19),sy,x,end,mountain?-10:10,c,reveal));
        }
      }
      if(step===2) {
        const show=after(30,31.3)*(1-after(36.5,38.5));
        const start=min(...p.map(q=>q[0]))-18;
        frame+=layer(show,arrow(max(12,start-51),214,start,214,0,vermilion)+arrow(min(788,800-start+51),214,800-start,214,0,vermilion));
        // 从中间向上压，再抬起骨刀回到中点，向下压到另一端。
        const lift=after(40.55,41.05)-after(41.05,41.8);
        const contact=after(37,38.6)*(1-after(43.95,45))*(1-.65*lift);
        const [x,y]=p[1];
        const r=.5-.44*after(38.6,40.55)+.44*after(40.55,41.8)+.44*after(41.8,43.95);
        const bx=x+(1-contact)*55-5,by=y+h*r;
        frame+=layer(contact,group(`translate(${pt([bx,by])}) rotate(${round(-21+12*r)})`,use('bone'))+
          ring(bx,by,8+4*sin(s*5),vermilion,1.7));
      }
      if(step===3) {
        const hold=after(45.5,47)*(1-after(52.6,54));
        const start=min(...p.map(q=>q[0]))-20;
        frame+=layer(hold,arrow(start,219,max(12,start-48),219,0,jade)+arrow(800-start,219,min(788,800-start+48),219,0,jade));
        for(let i=1;i<6;i++) {
          const a=after(52+.89*i,52.45+.89*i)*(1-after(57.5,59));
          const q=i%2?u[i]:p[i], color=i%2?vermilion:jade;
          frame+=layer(a,ring(...q,8+4*sin(s*3-i),color,1.5)+circ(...q,3.3,color));
        }
      }
    } else if(step===5&&s>23.7) {
      for(let i=0;i<2;i++) {
        const a=after(23.8+i,24.7+i)*(1-after(26.5+i,27.8+i));
        const [x,y]=p[i?6:0];
        frame+=layer(a,arrow(max(11,min(789,x+(i?64:-64))),y+h*.54,x+(i?11:-11),y+h*.54,0,vermilion));
      }
    }
    return frame;
  }
  window.drawPaper=(svg,lessonNumber,milliseconds)=>{
    let ctx=mount.get(svg);
    if(!ctx||ctx.layer.parentNode!==svg) {
      svg.setAttribute('viewBox','0 0 800 440');
      ctx=illustration('fold'+(++seq)+'-');
      svg.innerHTML=ctx.html+'<g></g>';
      ctx.layer=svg.lastElementChild;
      mount.set(svg,ctx);
    }
    const lesson=Number(lessonNumber)===2?2:1;
    const ms=min(lesson===2?30000:60000,max(0,Number(milliseconds)||0));
    if(ctx.last===ms&&ctx.lesson===lesson)return;
    ctx.layer.innerHTML=foldFrame(ctx,lesson,ms);
    ctx.last=ms;
    ctx.lesson=lesson;
  };
})();
