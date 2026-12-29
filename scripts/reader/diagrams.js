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
function tint(kind){
  return pigments[['disk cache memory key','code matrix model sum','hub net queue clock'].findIndex(x=>x.split(' ').includes(kind))+1];
}
const measure=document.createElement('canvas').getContext('2d');
function ink(x,y,value,width,size=16,color='#203353',weight=600){
  measure.font=weight+' '+size+'px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  const font=Math.min(size,size*width/Math.max(1,measure.measureText(value).width));
  return `<text text-anchor="middle" x="${x}" y="${y}" font-size="${font.toFixed(2)}" font-weight="${weight}" fill="${color}">${esc(value)}</text>`;
}
function pathMark(d,angle,x,y,color,active,dash){
  return `<path d="${d}" stroke="${color}" stroke-width="${active?3:2}" fill="none" stroke-linejoin="round" ${dash?'stroke-dasharray="6 4"':''}/>
  <path transform="translate(${x} ${y}) rotate(${angle})" d="M0 0l-9-5v10Z" fill="${color}"/>
  ${active&&!matchMedia('(prefers-reduced-motion: reduce)').matches?`<circle r="5" fill="${color}" stroke="white" stroke-width="1.5" opacity="0"><animateMotion path="${d}" dur="1.5s" repeatCount="2"/><animate attributeName="opacity" values="0;1;1;0" dur="1.5s" repeatCount="2"/></circle>`:''}`;
}
function connection(a,b,reverse,lit,control,layout){
  const [x,y]=a, [u,v]=b, dx=u-x, dy=v-y;
  const {col,row,columns}=layout, w=layout.width/2+1,h=layout.height/2+1;
  let points;
  if(Math.abs(dx)>1.5*col && Math.abs(dy)>1.5*row){
    // Cross two or more rows AND columns using the gaps next to both endpoints.
    const sx=Math.sign(dx),sy=Math.sign(dy);
    const mx=u-sx*col/2,my=y+sy*row/2;
    points=[[x,y+sy*h],[x,my],[mx,my],[mx,v],[u-sx*w,v]];
  }else if(!dy && Math.abs(dx)>1.5*col){
    const sign=y>1.8*row?-1:1,mid=y+sign*(row/2-Math.sign(dx)*6);
    const inset=Math.sign(dx)*w*.47;
    points=[[x+inset,y+sign*h],[x+inset,mid],[u-inset,mid],[u-inset,v+sign*h]];
  }else if(!dx && Math.abs(dy)>1.5*row){
    const sign=x>(columns-1)*col?-1:1,mid=x+sign*(col/2-Math.sign(dy)*5);
    const inset=Math.sign(dy)*h*.53;
    points=[[x+sign*w,y+inset],[mid,y+inset],[mid,v-inset],[u+sign*w,v-inset]];
  }else if(Math.abs(dx)>1.5*col && dy){
    const mid=(y+v)/2+(reverse?Math.sign(dx)*4:0);
    points=[[x,y+Math.sign(dy)*h],[x,mid],[u,mid],[u,v-Math.sign(dy)*h]];
  }else if(Math.abs(dy)>1.5*row && dx){
    const mid=(x+u)/2+(reverse?Math.sign(dy)*4:0);
    points=[[x+Math.sign(dx)*w,y],[mid,y],[mid,v],[u-Math.sign(dx)*w,v]];
  }else{
    const side=Math.abs(dx)*h>Math.abs(dy)*w;
    const px=reverse&&!side?-Math.sign(dy)*9:0,py=reverse&&side?Math.sign(dx)*9:0;
    const length=Math.max(Math.abs(dx)/w,Math.abs(dy)/h);
    points=[[x+dx/length+px,y+dy/length+py],[u-dx/length+px,v-dy/length+py]];
  }
  const [tx,ty]=points.at(-1), [sx,sy]=points.at(-2);
  const angle=Math.atan2(ty-sy,tx-sx)*180/Math.PI;
  return pathMark('M'+points.map(p=>p.join(' ')).join(' L'),angle,tx,ty,
    lit?(control?'#b95207':'#225eef'):(control?'#d0aa80':'#acbfd7'),lit,control);
}
function nodeLabels(node,color,w,small){
  if(!small) return ink(20,-4,node.name,110,17)+ink(20,17,node.value,110,15.5,color,500);
  const text=node.value,room=w-8;
  measure.font='500 16px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  if(measure.measureText(text).width<=room+4)
    return ink(0,8,node.name,room,17)+ink(0,29,text,room,16,color,500);
  // Split a long caption at the most balanced break, avoiding partial words/numbers.
  const split=[...text].map((_,i)=>i).slice(1).sort((a,b)=>cost(a)-cost(b))[0];
  function cost(i){
    const left=text.slice(0,i),right=text.slice(i);
    const penalty=/[a-z0-9]$/i.test(left)&&/^[a-z0-9]/i.test(right)||/^[、·・，]/.test(right)?80:0;
    return Math.abs(measure.measureText(left).width-measure.measureText(right).width)+penalty;
  }
  return ink(0,-2,node.name,room,17)+ink(0,17,text.slice(0,split).trim(),room,16,color,500)
    +ink(0,35,text.slice(split).trim(),room,16,color,500);
}
function architecture(d,at,small,focusOnly){
  // Transpose the original four-column grid for phones. IDs and paths never change.
  const bands=Object.keys(d.graph).some(k=>k>='i')?3:2;
  const layout=small?{col:354/bands,row:112,columns:bands,width:354/bands-24,height:88}:
    {col:206,row:132,columns:4,width:166,height:74};
  const {col,row,width:w,height:h}=layout;
  const pos=k=>{
    const i=k.charCodeAt(0)-97,x=i%4+.5,y=Math.floor(i/4)+.5;
    return small?[col*y,row*x]:[col*x,row*y];
  };
  const edges=new Map(),focus=new Set();
  d.events.forEach((s,i)=>s.paths.forEach(path=>{
    const control=path[0]==='!',route=path.replace('!','');
    if(at===i) for(const k of route) focus.add(k);
    for(let j=1;j<route.length;j++){
      const key=route.slice(j-1,j+1);
      if(!edges.has(key)||at===i) edges.set(key,{control,lit:at===i});
    }
  }));
  const links=[...edges].filter(([,s])=>!focusOnly||s.lit)
    .sort((a,b)=>Number(a[1].lit)-Number(b[1].lit)).map(([[a,b],s])=>
    connection(pos(a),pos(b),edges.has(b+a),s.lit,s.control,layout)).join('');
  const nodes=Object.entries(d.graph).map(([key,n])=>{
    const [x,y]=pos(key),color=tint(n.kind),on=focus.has(key);
    return `<g transform="translate(${x} ${y})" data-node="${key}" class="unit ${on?'on':''}" color="${color}">
      <title>${esc(n.name)} · ${esc(n.role)}</title>
      ${on?`<rect x="${-w/2-4}" y="${-h/2-4}" width="${w+8}" height="${h+8}" rx="15" fill="currentColor" opacity=".16"/>`:''}
      <rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="11" stroke="${on?color:'#c9d7e9'}" stroke-width="${on?2.5:1.3}" fill="${on?'#f0f6ff':'white'}"/>
      <g transform="translate(${small?-9:-73} ${small?-38:-16}) scale(${small ? .56 : 1})">
        <rect x="-4" y="-4" width="40" height="40" rx="9" fill="currentColor" opacity=".09"/>
        <path d="${drawIcons[n.kind]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      ${nodeLabels(n,color,w,small)}
    </g>`;
  }).join('');
  const height=small?row*4:row*bands+(bands===2?24:0);
  return `<svg class="drawing" viewBox="0 0 ${col*layout.columns} ${height}" role="img" aria-label="组件关系图，${esc(d.events[at].action)}">${links}${nodes}</svg>`;
}
function sequence(d,at,small){
  const width=small?360:824,pitch=small?60:55,height=10+pitch*d.events.length;
  const x=i=> (small?62:140)+(i-1)*(small?84:198);
  const lanes=d.actors.map((name,i)=>{
    const cx=x(i+1),color=pigments[i],w=small?80:158;
    return `<rect x="${cx-w/2}" y="9" width="${w}" height="35" rx="9" fill="${color}"/>
      ${ink(cx,32,name,w-8,16,'white')}`;
  }).join('');
  const lines=d.actors.map((_,i)=>`<path stroke="#c2cee0" d="M${x(i+1)} 0V${height-6}" stroke-dasharray="4 4"/>`).join('');
  const steps=d.events.map((s,i)=>{
    const [a,b]=[...s.lane].map(Number),from=x(a),to=x(b),on=i===at;
    const y=4+pitch*i,py=y+pitch-9,control=s.paths[0][0]==='!';
    const color=control?(on?'#b95207':'#986239'):(on?'#225eef':'#526f9e');
    const dir=a===4?-1:1, same=a===b;
    const path=same?`M${from} ${py-16}h${dir*34}v16H${to}`:`M${from} ${py}H${to}`;
    const angle=same?(dir>0?180:0):(a>b?180:0);
    const labelWidth=Math.min(small?235:290,24+s.action.length*(small?17:15));
    const cx=Math.max(labelWidth/2+36,Math.min(width-labelWidth/2-6,(from+to)/2+(same?dir*45:0)));
    const cy=y+15;
    return `<g data-event="${i}" class="event ${on?'on':''}">
      <rect y="${y}" width="${width}" height="${pitch-2}" rx="8" fill="${on?'#e9f1ff':'transparent'}"/>
      <circle cx="16" cy="${cy+7}" r="12" fill="${on?color:'#dce6f2'}"/>
      ${ink(16,cy+12,String(i+1),21,14,on?'white':color)}
      ${pathMark(path,angle,to,py,color,on,control)}
      <circle cx="${from}" cy="${same?py-16:py}" r="4.5" fill="${color}"/>
      <rect x="${cx-labelWidth/2}" y="${cy-12}" width="${labelWidth}" height="23" rx="6" fill="${on?'#e9f1ff':'#f8faff'}"/>
      ${ink(cx,cy+5,s.action,labelWidth-6,small?17:16,color)}
    </g>`;
  }).join('');
  return `<svg class="drawing laneNames" viewBox="0 0 ${width} 50">${lanes}</svg>
    <svg class="drawing timeline" viewBox="0 0 ${width} ${height}" role="img" aria-label="执行流程图，从上往下阅读">${lines}${steps}</svg>`;
}
function componentList(d,at){
  return Object.entries(d.graph).map(([key,n])=>{
    const related=d.events.flatMap((s,i)=>s.paths.some(path=>path.includes(key))?[i]:[]);
    const buttons=related.map(i=>`<button data-show-step="${i}" aria-current="${i===at?'step':'false'}" aria-label="${esc(n.name)}，第 ${i+1} 步 ${esc(d.events[i].action)}" title="${esc(d.events[i].action)}">${i+1}</button>`).join('');
    return `<div class="componentRow${related.includes(at)?' on':''}" data-component="${key}">
      <div><strong style="color:${tint(n.kind)}">${esc(n.name)}</strong> ${esc(n.value)}</div>
      <div>${esc(n.role)}</div><div class="relatedSteps">图中步骤 ${buttons}</div></div>`;
  }).join('');
}

const narrowDiagram=matchMedia('(max-width:680px)');
function walkthrough(c,at=0,view='arch',large=false){
  const experiment=['14','21'].includes(c.id);
  const buttons=c.diagrams.events.map((s,i)=>`<button data-pick-step="${i}" title="${esc(s.action)}" aria-label="第 ${i+1} 步 ${esc(s.action)}">${i+1}</button>`).join('');
  return `<div class="walk" data-id="${c.id}" data-view="${view}" data-at="${at}">
    <div class="walkTabs">
      <button data-view-name="arch">${experiment?'实验图':'组件图'}</button>
      <button data-view-name="seq">流程图</button>
      <button data-view-name="roles">组件说明</button>
      ${large?'<button data-magnify>原尺寸</button>':`<button data-expand>${icon('zoom')}放大</button>`}
    </div>
    <div class="walkTitle" aria-live="polite"></div>
    <div class="board" tabindex="0"></div>
    <div class="legend"><span>${experiment?'测试 / 观测':'数据 / 处理'}</span><span>${experiment?'条件 / 对照':'控制 / 反馈'}</span><button data-focus-links aria-pressed="false">只看本步</button><small></small></div>
    <div class="walkControls"><button data-delta="-1" aria-label="上一步">‹<span>上一步</span></button>
      <div class="steps" style="--steps:${Math.min(5,Math.ceil(c.diagrams.events.length/2))}">${buttons}</div><button data-delta="1" aria-label="下一步"><span>下一步</span>›</button></div>
    <div class="stepText" aria-live="polite"></div>
  </div>`;
}
function paintWalk(box){
  const c=chapters.find(ch=>ch.id===box.dataset.id), d=c.diagrams;
  const at=+box.dataset.at,s=d.events[at],isArch=box.dataset.view==='arch';
  const roles=box.dataset.view==='roles',focusOnly=box.classList.contains('focusOnly');
  box.dataset.stepId=s.id;
  const small=narrowDiagram.matches && !box.classList.contains('magnified');
  const board=box.querySelector('.board');
  board.innerHTML=roles?componentList(d,at):isArch?architecture(d,at,small,focusOnly):sequence(d,at,small);
  if(roles){
    const row=board.querySelector('.on');
    board.scrollTop+=row.getBoundingClientRect().top-board.getBoundingClientRect().top;
  }else if(isArch && (board.scrollHeight>board.clientHeight||board.scrollWidth>board.clientWidth)){
    const selected=all('.unit.on rect[stroke]',board).map(el=>el.getBoundingClientRect());
    if(selected.length){
      const rect=board.getBoundingClientRect();
      const x=(Math.min(...selected.map(r=>r.left))+Math.max(...selected.map(r=>r.right)))/2;
      const y=(Math.min(...selected.map(r=>r.top))+Math.max(...selected.map(r=>r.bottom)))/2;
      board.scrollLeft+=x-rect.left-board.clientWidth/2;
      board.scrollTop+=y-rect.top-board.clientHeight/2;
    }
  }else if(!isArch){
    // An animated dot's untranslated origin can extend the SVG group's bounds.
    const activeRow=board.querySelector('.event.on > rect').getBoundingClientRect();
    const windowBox=board.getBoundingClientRect();
    const header=board.querySelector('.laneNames').getBoundingClientRect().height;
    if(activeRow.top<windowBox.top+header || activeRow.bottom>windowBox.bottom)
      board.scrollTop+=activeRow.top-windowBox.top+(activeRow.height-board.clientHeight-header)/2;
    if(board.scrollWidth>board.clientWidth){
      const line=board.querySelector('.event.on path[stroke]').getBoundingClientRect();
      board.scrollLeft+=line.left-windowBox.left+(line.width-board.clientWidth)/2;
    }
  }else{
    board.scrollTop=0;
  }
  for(const btn of all('[data-view-name]',box)) btn.setAttribute('aria-pressed',btn.dataset.viewName===box.dataset.view);
  for(const btn of all('[data-pick-step]',box)) btn.setAttribute('aria-pressed',+btn.dataset.pickStep===at);
  for(const btn of all('[data-delta]',box)) btn.disabled=!d.events[at+(+btn.dataset.delta)];
  box.querySelector('[data-focus-links]').setAttribute('aria-pressed',focusOnly);
  box.querySelector('small').textContent=roles?'点编号在图中定位组件':isArch?'点组件切换相关步骤':'点箭头选步骤';
  const topic=c.topics.find(t=>t.id===s.key);
  const [sender,receiver]=[...s.lane].map(i=>d.actors[+i-1]);
  const direction=sender===receiver?sender+' · 内部处理':sender+' → '+receiver;
  box.querySelector('.walkTitle').innerHTML=`<strong>${at+1} / ${d.events.length}　${esc(s.action)}</strong><span class="laneHint">${esc(direction)}</span>`;
  const {title}=topic.story;
  const {page,end}=s;
  const citation=`本步依据 · 第 ${page}${page===end?'':'–'+end} 页`;
  box.querySelector('.stepText').innerHTML=`<p>${esc(s.detail)}</p>
    <button data-to-text="${s.key}">查看讲解 · ${esc(title)} ${icon('arrow')}</button>
    <span class="walkPages">${local && c.pdf
      ? `<a class="pageLink" href="${esc(c.pdf)}#page=${page}" target="_blank" rel="noopener">${citation}</a>`
      : citation}</span>`;
}
function traceTopic(id){
  const box=paper.querySelector(`.walk[data-id="${owner.get(id)}"]`);
  const d=chapters.find(c=>c.id===box.dataset.id).diagrams;
  if(d.events[+box.dataset.at].key!==id) box.dataset.at=d.events.findIndex(s=>s.key===id);
  box.closest('details').open=true;
  paintWalk(box);
  box.scrollIntoView({block:'start'});
}
function handleWalk(e){
  const box=e.target.closest('.walk');
  if(!box) return;
  const hit=e.target.closest('button,[data-node],[data-event]');
  if(!hit) return;
  const el=hit.dataset, c=chapters.find(ch=>ch.id===box.dataset.id), at=+box.dataset.at;
  if('expand' in el){
    dialog('walkPanel',c.name+' · 案例图解',walkthrough(c,at,box.dataset.view,true));
    const expanded=panel.querySelector('.walk');
    expanded.classList.toggle('focusOnly',box.classList.contains('focusOnly'));
    paintWalk(expanded);
    return;
  }
  if(el.toText){
    if(panel.open) panel.close();
    jump(el.toText);
    return;
  }
  if('focusLinks' in el){
    box.classList.toggle('focusOnly');
  }else if(el.showStep!==undefined){
    box.dataset.at=el.showStep;
    box.dataset.view='arch';
    box.querySelector('[data-view-name="arch"]').focus({preventScroll:true});
  }else if('magnify' in el){
    hit.textContent=box.classList.toggle('magnified')?'适应窗口':'原尺寸';
  }else if(el.viewName) box.dataset.view=el.viewName;
  else if(el.delta) box.dataset.at=at+Number(el.delta);
  else if(el.pickStep!==undefined) box.dataset.at=el.pickStep;
  else if(el.event!==undefined) box.dataset.at=el.event;
  else if(el.node){
    const ids=c.diagrams.events.flatMap((s,i)=>s.paths.some(p=>p.includes(el.node))?[i]:[]);
    box.dataset.at=ids.find(i=>i>at)??ids[0];
  }else return;
  paintWalk(box);
  if(!panel.contains(box) && (el.viewName || el.node || el.event!==undefined || el.showStep!==undefined)){
    const area=box.getBoundingClientRect();
    if(area.bottom>reader.getBoundingClientRect().bottom) box.scrollIntoView({block:'start'});
  }
  if(panel.contains(box)){
    const other=paper.querySelector(`.walk[data-id="${c.id}"]`);
    other.dataset.at=box.dataset.at;
    other.dataset.view=box.dataset.view;
    other.classList.toggle('focusOnly',box.classList.contains('focusOnly'));
    paintWalk(other);
  }
}
for(const root of [paper,panel]) root.addEventListener('click',handleWalk);
narrowDiagram.addEventListener('change',()=>all('.walk').forEach(paintWalk));
