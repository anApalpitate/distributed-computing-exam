// The map, timeline and component list share the same selected event.
const drawIcons={
  cpu:'M6 6h20v20H6z M11 11h10v10H11z M10 2v4m6-4v4m6-4v4M10 26v4m6-4v4m6-4v4M2 10h4m-4 6h4m-4 6h4m20-12h4m-4 6h4m-4 6h4',
  disk:'M4 8a12 5 0 1 0 24 0 12 5 0 1 0-24 0v16a12 5 0 0 0 24 0V8M4 16a12 5 0 0 0 24 0',
  file:'M6 3h13l7 7v19H6z M19 3v8h7M11 16h10m-10 5h8',
  hub:'M11 3h10v8H11zM2 21h10v8H2zM20 21h10v8H20zM16 11v5H7v5m9-5h9v5',
  user:'M4 5h24v17H4zM11 28h10m-5-6v6M9 11l4 3-4 3m7 0h5',
  queue:'M2 8h28M2 24h28M4 12h5v8H4zM13 12h5v8h-5zM22 12h5v8h-5z',
  cache:'M3 10l13-7 13 7-13 7zM3 16l13 7 13-7M3 22l13 7 13-7',
  clock:'M16 3a13 13 0 1 1 0 26 13 13 0 1 1 0-26M16 8v9l6 3',
  matrix:'M4 4h24v24H4zM12 4v24m8-24v24M4 12h24M4 20h24',
  key:'M5 7h22v18H5zM5 13h22M13 13v12M5 19h22',
  net:'M2 8h28v16H2zM7 13h18l-3-3M25 19H7l3 3',
  code:'M11 8l-8 8 8 8M21 8l8 8-8 8M19 4l-6 24',
  chart:'M4 4v24h25M10 23v-7m7 7V7m7 16V12',
  model:'M6 9l10 7L6 23m10-7 10-7m-10 7 10 7M6 6a3 3 0 1 0 .1 0M6 20a3 3 0 1 0 .1 0M26 6a3 3 0 1 0 .1 0M26 20a3 3 0 1 0 .1 0',
  sum:'M26 9V4H6l11 12L6 28h20v-5',
  memory:'M2 7h28v17H2zM7 12h3v7H7zM15 12h3v7h-3zM23 12h3v7h-3zM6 24v3m5-3v3m10-3v3m5-3v3'
};
const pigments=['#345cc5','#00786e','#7547b7','#ad570e'];
const measure=document.createElement('canvas').getContext('2d');
function ink(x,y,value,width,size=16,color='#203353',weight=600,anchor='middle'){
  measure.font=weight+' '+size+'px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  const font=Math.min(size,size*width/Math.max(1,measure.measureText(value).width));
  return `<text text-anchor="${anchor}" x="${x}" y="${y}" font-size="${font.toFixed(2)}" font-weight="${weight}" fill="${color}">${esc(value)}</text>`;
}
function pathMark(d,angle,x,y,color,active,dash,animate=false){
  return `<path d="${d}" stroke="${color}" stroke-width="${active?3:2}" fill="none" stroke-linejoin="round" ${dash?'stroke-dasharray="6 4"':''}/>
  <path transform="translate(${x} ${y}) rotate(${angle})" d="M0 0l-9-5v10Z" fill="${color}"/>
  ${animate&&active&&!matchMedia('(prefers-reduced-motion: reduce)').matches?`<circle r="5" fill="${color}" stroke="white" stroke-width="1.5" opacity="0"><animateMotion path="${d}" repeatCount="2"/><animate attributeName="opacity" values="0;1;1;0" repeatCount="2"/></circle>`:''}`;
}
// Only draw this event. The compiler checks adjacency and crossings in each map.
function connection(from,to,reverse,control,layout){
  const [x,y]=from,[u,v]=to;
  const dx=Math.sign(u-x),dy=Math.sign(v-y);
  const {w,h}=layout;
  const shift=reverse?9:0;
  // Separate the ports of opposite arrows. Leave the rounded corners clear.
  const rx=dx*(w/2+(dy?-11:3)),ry=dy*(h/2+3);
  const sx=x+rx-dy*shift,sy=y+ry+(dy?0:dx*shift);
  const tx=u-rx-dy*shift,ty=v-ry+(dy?0:dx*shift);
  const angle=Math.atan2(ty-sy,tx-sx)*180/Math.PI;
  const color=control?'#ae510b':'#235ed6';
  return `<circle cx="${sx}" cy="${sy}" r="3.7" fill="${color}"/>`+
    pathMark(`M${sx} ${sy}L${tx} ${ty}`,angle,tx,ty,color,true,control,true);
}
function architecture(d,at,small,focusOnly,view){
  const transpose=small && view.rows[0].length>view.rows.length;
  const rows=transpose?[...view.rows[0]].map((_,i)=>view.rows.map(r=>r[i]).join('')):view.rows;
  const layout=small?{col:166,row:rows.length===4?105:118,w:130,h:rows.length===4?84:90}:{col:188,row:142,w:144,h:96};
  const {col,row,w,h}=layout;
  const s=d.events[at],edges=new Map(),focus=new Set();
  for(const path of s.paths){
    const route=path.replace('!','');
    for(const k of route) focus.add(k);
    for(let j=1;j<route.length;j++) edges.set(route.slice(j-1,j+1),path.startsWith('!'));
  }
  const pos=new Map();
  rows.forEach((line,y)=>[...line].forEach((key,x)=>{
    if(key!=='.'&&(!focusOnly||focus.has(key))) pos.set(key,[col*(x+.5),row*(y+.5)]);
  }));
  const xs=[...pos.values()].map(p=>p[0]),ys=[...pos.values()].map(p=>p[1]);
  const width=Math.max(...xs)-Math.min(...xs)+col,height=Math.max(...ys)-Math.min(...ys)+row;
  const left=Math.min(...xs)-col/2,top=Math.min(...ys)-row/2;
  const links=[...edges].map(([[a,b],control])=>
    connection(pos.get(a),pos.get(b),edges.has(b+a),control,layout)).join('');
  const nodes=[...pos].map(([key,[x,y]])=>{
    const n=d.graph[key],color=pigments[n.color],on=focus.has(key);
    const label=n.category,room=w-10,primary=s.primary.includes(key);
    return `<g transform="translate(${x} ${y})" data-node="${key}" class="unit${on?' on':''}${primary?' keyNode':''}"
        role="img" aria-label="${esc(label+'，'+n.name+'，'+n.value+(primary?'，本步重点':on?'，参与本步':''))}">
      <title>${esc(n.name)} · ${esc(n.role)}</title>
      <rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="11" stroke="${on?'#285bd3':'#ccd7e5'}"
        stroke-width="${on?2.4:1.3}" fill="${primary?'#254db3':on?'#f1f6ff':'white'}"/>
      <g transform="translate(0 ${small?-(h/2-17):-29})" color="${color}">
        <rect x="-51" y="-12" width="102" height="24" rx="7" fill="${primary?'white':'currentColor'}" opacity="${primary?1:.09}"/>
        <path transform="translate(-43 -9) scale(.56)" d="${drawIcons[n.kind]}" stroke="currentColor"
          stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        ${ink(10,5,label,72,15,color)}
      </g>
      ${ink(0,h===84?7:9,n.name,room,h===84?17:small?18:19,primary?'white':on?'#133e9c':'#354863',650)}
      ${ink(0,small?h/2-10:34,n.value,room,16,primary?'#eff5ff':on?'#234575':'#546780',500)}
    </g>`;
  }).join('');
  const paths=s.paths.map(p=>[...p.replace('!','')].map(k=>d.graph[k].name).join(' → '));
  return `<svg class="drawing componentMap" style="--map-width:${width}px" viewBox="${left} ${top} ${width} ${height}"
    role="group" aria-label="${esc(view.title+'，'+s.action+'。'+paths.join('，'))}">${links}${nodes}</svg>`;
}
function sequence(d,at,small,board){
  // A separate action column lets wide screens show the whole timeline.
  const wide=desktopDiagram.matches;
  const available=wide&&!board.closest('.magnified')?board.clientWidth:0;
  const width=small?360:Math.max(824,available);
  let pitch=small?60:55;
  if(available){
    // Reserve the lane headings, then distribute the remaining room across rows.
    // On unusually short screens, scroll instead of shrinking the text.
    const room=parseFloat(getComputedStyle(board).maxHeight);
    const fit=Math.floor(((room-2)*width/available-60)/d.events.length);
    pitch=Math.max(28,Math.min(46,fit));
  }
  const height=10+pitch*d.events.length;
  const laneWidth=(width-218)/4;
  const x=i=>wide?218+(i-.5)*laneWidth:(small?62:140)+(i-1)*(small?84:198);
  const lanes=d.actors.map((name,i)=>{
    const cx=x(i+1),color=pigments[i],w=wide?laneWidth-16:small?80:158;
    return `<rect x="${cx-w/2}" y="9" width="${w}" height="35" rx="9" fill="${color}"/>
      ${ink(cx,32,name,w-8,16,'white')}`;
  }).join('');
  const lines=d.actors.map((_,i)=>`<path stroke="#c2cee0" d="M${x(i+1)} 0V${height-6}" stroke-dasharray="4 4"/>`).join('');
  const steps=d.events.map((s,i)=>{
    const [a,b]=[...s.lane].map(Number),from=x(a),to=x(b),on=i===at;
    const y=4+pitch*i,control=s.paths[0][0]==='!';
    const color=control?(on?'#b95207':'#986239'):(on?'#225eef':'#526f9e');
    const dir=a===4?-1:1, same=a===b;
    const py=y+(wide?pitch/2+(same?8:0):pitch-9);
    const path=same?`M${from} ${py-16}h${dir*34}v16H${to}`:`M${from} ${py}H${to}`;
    const angle=same?(dir>0?180:0):(a>b?180:0);
    const labelWidth=Math.min(small?235:290,24+s.action.length*(small?17:15));
    const cx=Math.max(labelWidth/2+36,Math.min(width-labelWidth/2-6,(from+to)/2+(same?dir*45:0)));
    const cy=y+(wide?pitch/2:15);
    const numberY=wide?cy:cy+7;
    return `<g data-event="${i}" class="event ${on?'on':''}">
      <rect y="${y}" width="${width}" height="${pitch-2}" rx="8" fill="${on?'#e9f1ff':'transparent'}"/>
      <circle cx="16" cy="${numberY}" r="12" fill="${on?color:'#dce6f2'}"/>
      ${ink(16,numberY+5,String(i+1),21,14,on?'white':color)}
      ${pathMark(path,angle,to,py,color,on,control,true)}
      <circle cx="${from}" cy="${same?py-16:py}" r="4.5" fill="${color}"/>
      ${wide?ink(40,cy+6,s.action,176,17,color,on?700:500,'start'):`
      <rect x="${cx-labelWidth/2}" y="${cy-12}" width="${labelWidth}" height="23" rx="6" fill="${on?'#e9f1ff':'#f8faff'}"/>
      ${ink(cx,cy+5,s.action,labelWidth-6,small?17:16,color)}`}
    </g>`;
  }).join('');
  return `<svg class="drawing laneNames" viewBox="0 0 ${width} 50">${wide?ink(40,32,'执行步骤',176,16,'#506687',600,'start'):''}${lanes}</svg>
    <svg class="drawing timeline" viewBox="0 0 ${width} ${height}" role="img" aria-label="执行流程图，从上往下阅读">${lines}${steps}</svg>`;
}
function componentList(d,at){
  const categories=[...new Set(Object.values(d.graph).map(n=>n.category))];
  return Object.entries(d.graph).sort(([,a],[,b])=>categories.indexOf(a.category)-categories.indexOf(b.category)).map(([key,n])=>{
    const active=d.events[at].paths.some(path=>path.includes(key));
    return `<div class="componentRow${active?' on':''}" data-component="${key}">
      <div><strong style="color:${pigments[n.color]}">${esc(n.category)} · ${esc(n.name)}</strong> ${esc(n.value)}</div>
      <div>${esc(n.role)}</div></div>`;
  }).join('');
}

const narrowDiagram=matchMedia('(max-width:1000px) and (min-height:501px), (max-width:539px)');
const desktopDiagram=matchMedia('(min-width:1001px) and (min-height:501px)');
const walkRates=[0.5,1,1.25,1.5,1.75,2,2.5,3];
// The previous default was saved as 1.5 even without a user selection.
// Migrate once so a later explicit 1.5× choice survives a reload.
if(state.walkRateBase!==1.5){
  if(state.walkRate===1.5) state.walkRate=1;
  state.walkRateBase=1.5;
}
if(!walkRates.includes(state.walkRate)) state.walkRate=1;
function walkthrough(c,large=false){
  const experiment=['14','21'].includes(c.id);
  const {views}=c.diagrams;
  const links=views.filter(v=>v.replay).map(v=>
    `<button data-revisit="${v.start}">${esc(v.title)}</button>`).join('');
  const rows=Math.max(...views.map(v=>v.rows[0].length));
  return `<div class="walk" data-id="${c.id}" data-rows="${rows}">
    <div class="walkTabs">
      <button data-view-name="arch">${experiment?'实验图':'组件图'}</button>
      <button data-view-name="seq">流程图</button>
      <button data-view-name="roles">组件说明</button>
      ${large?'<button data-magnify>原尺寸</button>':`<button data-expand>${icon('zoom')}放大</button>`}
    </div>
    <div class="walkTitle"><span class="phase"></span><strong></strong><span class="laneHint"></span></div>
    <div class="board" tabindex="0"></div>
    <div class="legend"><span>${experiment?'测试 / 观测':'数据 / 处理'}</span><span>${experiment?'条件 / 对照':'控制 / 反馈'}</span><button data-focus-links aria-pressed="false">只看本步</button></div>
    <div class="walkControls">
      <div class="walkTransport">
        <button data-walk-prev>上一步</button>
        <button data-play><svg viewBox="0 0 20 20" aria-hidden="true"><path/></svg><span></span></button>
        <button data-walk-next>下一步</button>
      </div>
      <div class="track" role="progressbar" aria-label="图解播放进度" aria-valuemin="0"><div></div></div>
      <span class="walkCount"></span>
      <select data-walk-rate aria-label="图解播放倍速" title="播放倍速">
        ${walkRates.map(rate=>`<option value="${rate}">${rate}×</option>`).join('')}
      </select>
      <button data-restart aria-label="重播" title="重播"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3v5h5M3 8a7 7 0 1 1 1 6"/></svg>重播</button>
    </div>
    ${links?`<div class="reviewPoints">回看${links}</div>`:''}
    <div class="stepText"><p aria-live="polite" aria-atomic="true"></p>
      <div class="walkSources"><button data-to-text></button><span class="walkPages"></span></div>
      <div class="mapNote"></div>
    </div>
  </div>`;
}

// Scroll only inside the drawing. The surrounding article stays still.
function alignBoard(board,view){
  const rect=board.getBoundingClientRect();
  if(!rect.height) return;
  if(view==='roles'){
    board.scrollTop+=board.querySelector('.on').getBoundingClientRect().top-rect.top;
  }else if(view==='arch'){
    const selected=all('.unit.on rect[stroke]',board).map(el=>el.getBoundingClientRect());
    const x=(Math.min(...selected.map(r=>r.left))+Math.max(...selected.map(r=>r.right)))/2;
    const y=(Math.min(...selected.map(r=>r.top))+Math.max(...selected.map(r=>r.bottom)))/2;
    board.scrollLeft+=x-rect.left-board.clientWidth/2;
    board.scrollTop+=y-rect.top-board.clientHeight/2;
  }else{
    const row=board.querySelector('.event.on > rect').getBoundingClientRect();
    const header=board.querySelector('.laneNames').getBoundingClientRect().height;
    if(row.top<rect.top+header || row.bottom>rect.bottom)
      board.scrollTop+=row.top-rect.top+(row.height-board.clientHeight-header)/2;
    if(board.scrollWidth>board.clientWidth){
      const line=board.querySelector('.event.on path[stroke]').getBoundingClientRect();
      board.scrollLeft+=line.left-rect.left+(line.width-board.clientWidth)/2;
    }
  }
}

const walkPlayers=new WeakMap();
let playingWalk=null;
class WalkPlayer {
  constructor(home){
    this.home=this.box=home;
    this.chapter=chapters.find(ch=>ch.id===home.dataset.id);
    this.data=this.chapter.diagrams;
    this.view='arch';
    this.at=0;
    this.rate=state.walkRate;
    this.elapsed=0;
    this.mode='ready';
    this.focusOnly=false;
    walkPlayers.set(home,this);
    this.paint();
  }
  get duration(){
    const step=this.data.events[this.at];
    // Allow extra time for the TrueTime lower bound to pass the commit timestamp.
    return (1600+step.detail.length*70+(this.chapter.id==='03'&&step.id===6?1200:0))/this.rate;
  }
  get elapsedTime(){
    return this.mode==='playing'?Math.min(this.duration,performance.now()-this.start):this.elapsed;
  }
  setRate(rate){
    // Preserve the fraction of this action already shown, even when paused.
    this.elapsed=this.elapsedTime*this.rate/rate;
    this.rate=rate;
    if(this.mode==='playing'){
      clearTimeout(this.timer);
      this.start=performance.now()-this.elapsed;
      this.schedule();
    }
    this.controls();
  }
  play(){
    if(this.mode==='playing'||this.view==='roles'||document.hidden) return;
    playingWalk?.pause();
    playingWalk=this;
    this.mode='playing';
    this.start=performance.now()-this.elapsed;
    this.controls();
    this.schedule();
  }
  schedule(){
    this.timer=setTimeout(()=>{
      if(!this.box.isConnected||document.hidden){this.pause();return;}
      if(this.at===this.data.events.length-1){
        this.pause('ended');
        return;
      }
      this.at++;
      this.start=performance.now();
      this.elapsed=0;
      this.paint();
      this.schedule();
    },this.duration-this.elapsedTime);
  }
  pause(mode='paused'){
    if(this.mode!=='playing') return;
    clearTimeout(this.timer);
    this.elapsed=mode==='ended'?this.duration:this.elapsedTime;
    this.mode=mode;
    playingWalk=null;
    this.controls();
  }
  seek(index,view=this.view){
    this.pause();
    this.mode='paused';
    this.at=index;
    this.view=view;
    this.elapsed=0;
    this.paint();
  }
  controls(){
    const {box,mode,at}=this,total=this.data.events.length;
    const playing=mode==='playing',ended=mode==='ended';
    box.dataset.playback=mode;
    box.querySelector('[data-walk-prev]').disabled=at===0;
    box.querySelector('[data-walk-next]').disabled=at===total-1;
    const rateMenu=box.querySelector('[data-walk-rate]');
    if(Number(rateMenu.value)!==this.rate) rateMenu.value=this.rate;
    const play=box.querySelector('[data-play]');
    play.querySelector('span').textContent=playing?'暂停':ended?'重播':'继续';
    play.querySelector('path').setAttribute('d',playing?'M4 3h4v14H4zM12 3h4v14h-4z':'M5 2l13 8-13 8z');
    const track=box.querySelector('.track'),bar=track.firstElementChild;
    const elapsed=this.elapsedTime,remaining=this.duration-elapsed;
    const scale=f=>`scaleX(${(at+f)/total})`;
    bar.getAnimations().forEach(a=>a.cancel());
    bar.style.transform=scale(elapsed/this.duration);
    if(playing) bar.animate([{transform:bar.style.transform},{transform:scale(1)}],{duration:remaining,fill:'forwards'});
    track.setAttribute('aria-valuemax',total);
    track.setAttribute('aria-valuenow',at+1);
    box.querySelector('.walkCount').textContent=`${at+1} / ${total}`;
    for(const svg of all('.board svg',box)){
      for(const motion of all('animateMotion,animate',svg)) motion.setAttribute('dur',1/this.rate+'s');
      svg.setCurrentTime(elapsed/1000);
      if(playing) svg.unpauseAnimations();
      else svg.pauseAnimations();
    }
  }
  paint(){
    const {box,chapter:c,data:d,at,view,focusOnly}=this;
    const s=d.events[at],stage=d.views.findLast(v=>v.start<=at);
    const small=narrowDiagram.matches&&!box.classList.contains('magnified');
    const snapshot={at,view,stepId:s.id};
    Object.assign(this.home.dataset,snapshot);
    Object.assign(box.dataset,snapshot);
    const board=box.querySelector('.board');
    board.innerHTML=view==='roles'?componentList(d,at):view==='arch'?architecture(d,at,small,focusOnly,stage):sequence(d,at,small,board);
    for(const btn of all('[data-view-name]',box)) btn.setAttribute('aria-pressed',btn.dataset.viewName===view);
    box.querySelector('[data-focus-links]').setAttribute('aria-pressed',focusOnly);
    const [sender,receiver]=[...s.lane].map(i=>d.actors[+i-1]);
    const lane=sender===receiver?sender+' · 内部处理':sender+' → '+receiver;
    const keyNames=[...s.primary].map(k=>d.graph[k].name).join('、');
    box.querySelector('.phase').textContent=stage.title;
    box.querySelector('.walkTitle strong').textContent=s.action;
    box.querySelector('.laneHint').textContent=view==='seq'?lane:'重点 · '+keyNames;
    box.querySelector('.mapNote').textContent=stage.note;
    const topic=c.topics.find(t=>t.id===s.key);
    const {page,end}=s;
    const citation=`本步依据 · 第 ${page}${page===end?'':'–'+end} 页`;
    const text=box.querySelector('.stepText p');
    if(text.textContent!==s.detail) text.textContent=s.detail;
    const link=box.querySelector('[data-to-text]');
    link.dataset.toText=s.key;
    link.innerHTML=`查看讲解 · ${esc(topic.story.title)} ${icon('arrow')}`;
    box.querySelector('.walkPages').innerHTML=local&&c.pdf
      ? `<a class="pageLink" href="${esc(c.pdf)}#page=${page}" target="_blank" rel="noopener">${citation}</a>`
      : citation;
    this.controls();
    alignBoard(board,view);
  }
  expand(){
    dialog('walkPanel',this.chapter.name+' · 案例图解',walkthrough(this.chapter,true));
    this.home.querySelector('.track>div').getAnimations().forEach(a=>a.pause());
    for(const svg of all('.board svg',this.home)) svg.pauseAnimations();
    this.box=panel.querySelector('.walk');
    walkPlayers.set(this.box,this);
    this.paint();
    panel.addEventListener('close',()=>{
      this.box=this.home;
      if(this.home.isConnected) this.paint();
      else this.pause();
    },{once:true});
  }
}

function traceTopic(id,index){
  const box=paper.querySelector(`.walk[data-id="${owner.get(id)}"]`);
  const player=walkPlayers.get(box),events=player.data.events;
  box.closest('details').open=true;
  player.seek(index??(events[player.at].key===id?player.at:events.findIndex(s=>s.key===id)),
    player.view==='roles'?'arch':player.view);
  box.scrollIntoView({block:'start'});
}
function handleWalk(e){
  const box=e.target.closest('.walk'),hit=e.target.closest('button');
  if(!box||!hit) return;
  const p=walkPlayers.get(box),el=hit.dataset;
  if(hit.disabled) return;
  if('walkPrev' in el) return p.seek(p.at-1);
  if('walkNext' in el) return p.seek(p.at+1);
  if('expand' in el) return p.expand();
  if(el.toText){
    p.pause();
    if(panel.open) panel.close();
    jump(el.toText);
    return;
  }
  if('restart' in el||('play' in el&&p.mode==='ended')){
    p.seek(0);
    p.play();
    box.querySelector('[data-play]').focus({preventScroll:true});
  }else if('play' in el){
    if(p.mode==='playing') p.pause();
    else p.play();
  }else if('revisit' in el){
    p.seek(Number(el.revisit));
  }else if(el.viewName){
    if(el.viewName==='roles') p.pause();
    p.view=el.viewName;
    p.paint();
    if(desktopDiagram.matches&&p.view!=='roles'&&box===p.home&&
       box.querySelector('.walkControls').getBoundingClientRect().bottom>reader.getBoundingClientRect().bottom)
      box.scrollIntoView({block:'start'});
  }else if('focusLinks' in el){
    p.focusOnly=!p.focusOnly;
    p.paint();
  }else if('magnify' in el){
    hit.textContent=box.classList.toggle('magnified')?'适应窗口':'原尺寸';
    p.paint();
  }
}
for(const root of [paper,panel]){
  root.addEventListener('click',handleWalk);
  root.addEventListener('change',e=>{
    if(!e.target.matches('[data-walk-rate]')) return;
    const rate=Number(e.target.value);
    if(!walkRates.includes(rate)||rate===state.walkRate) return;
    state.walkRate=rate;
    for(const home of all('.walk',paper)) walkPlayers.get(home).setRate(rate);
    save();
  });
}
const visibleWalks=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const p=walkPlayers.get(entry.target);
    if(!p||p.box!==p.home||!p.home.isConnected) continue;
    if(!entry.isIntersecting) p.pause();
    else if(p.mode==='ready'&&!panel.open&&p.home.closest('details').open) p.play();
  }
},{root:reader});
paper.addEventListener('toggle',e=>{
  const box=e.target.querySelector(':scope > .copy > .walk');
  if(!box||!box.isConnected) return;
  const p=walkPlayers.get(box);
  if(e.target.open){
    p.paint();
    // Bring the controls into view once on entry, never on a timer tick.
    const top=e.target.getBoundingClientRect().top,frame=reader.getBoundingClientRect();
    if(p.mode==='ready'&&top>=frame.top-1&&top<frame.bottom&&
       box.querySelector('.stepText p').getBoundingClientRect().bottom>frame.bottom)
      box.scrollIntoView({block:'start'});
    visibleWalks.observe(box);
  }else{
    visibleWalks.unobserve(box);
    p.pause();
  }
},true);
function resetWalks(){
  visibleWalks.disconnect();
  playingWalk?.pause();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden) playingWalk?.pause();});
window.addEventListener('pagehide',()=>playingWalk?.pause());
window.addEventListener('resize',()=>{
  for(const home of all('details[open] .walk',paper)) walkPlayers.get(home).paint();
});
