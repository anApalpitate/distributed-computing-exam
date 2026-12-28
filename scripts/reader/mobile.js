// Reflow the existing content. Reading mode and all study data stay unchanged.
const mobileLayout=(()=>{
  const root=document.documentElement;
  const bar=$('studyBar');
  const phoneArt=new Map();
  function figure(key){
    if(!phoneArt.has(key)) phoneArt.set(key,layoutFigure(key));
    return phoneArt.get(key);
  }
  function layoutFigure(key){
    // The source contains two figures side by side, or an equation and its far-right number.
    if(key==='10-k02'||key==='12-k02'){
      const kind=key==='10-k02'?'splitPlates':'splitEquation';
      return `<span class="phoneArt ${kind}" aria-hidden="true" style="--plate:url(${images[key]})"><i></i><i></i></span>`;
    }
    // Reuse the labels and caption of each original teaching diagram. The unmodified
    // original is also the desktop, zoom and fallback view.
    const count={'03-k03':12,'10-k03':19,'16-k02':15,'18-k05':9}[key];
    if(!count) return '';
    const bytes=Uint8Array.from(atob(images[key].split(',')[1]),c=>c.charCodeAt(0));
    const source=new DOMParser().parseFromString(new TextDecoder().decode(bytes),'image/svg+xml');
    const t=all('text',source).map(n=>esc(n.textContent));
    if(t.length!==count) return '';
    const block=(i,kind='')=>`<span class="tile ${kind}">${key==='16-k02'?t[i]:t[i].replace(' · ','<br>').replaceAll('　',' ')}</span>`;
    const scale=(labels,points)=>`<span class="artScale">${labels.map((label,i)=>
      `<span style="left:${100*points[i]/11}%">${label}</span>`).join('')}</span>`;
    let body='';
    if(key==='03-k03'){
      body=`<span class="waitBands">${scale(t.slice(1,5),[0,4,8,10])}
        ${[5,7,9].map((i,k)=>`<span class="waitLine"><b>${t[i]}</b>${t[i+1]}</span>
          <span class="timeBand"><i style="grid-column:${['1/9','7/11','10/12'][k]}"></i></span>`).join('')}</span>`;
    }else if(key==='10-k03'){
      body=`<span class="blockGrid">${t.slice(1,4).map(s=>`<b>${s}</b>`).join('')}
        ${[4,5,6].map((i,k)=>`<span class="tileLabel">${t[i]}</span>${block(7+k*3,'green')}${block(8+k*3,'green')}
          ${block(9+k*3,k===1?'purple':'amber')}
          ${k===0?`<span class="keep">${t[16]}</span><span class="clone">${t[17]}</span>`:''}`).join('')}</span>`;
    }else if(key==='16-k02'){
      body=`<span class="bufferGrid"><b>${t[1]}</b>${block(2)}${block(3,'green wideEnd')}
        <b>${t[4]}</b>${block(5)}${block(6,'amber')}${block(7)}
        <b>${t[8]}</b>${block(9,'green wideStart')}</span>${scale(t.slice(10,14),[0,4,7,11])}`;
    }else{
      body=`<span class="reduceGrid">${[1,3,5].map(i=>block(i)).join('')}
        ${[2,4,6].map(i=>block(i,'green')).join('')}${block(7,'purple tileTotal')}</span>`;
    }
    return `<span class="phoneArt" aria-hidden="true">${body}<span class="artCaption">${t.at(-1)}</span></span>`;
  }
  function tables(container){
    if(!compact.matches) return;
    for(const scroll of all('.tableScroll:not([data-layout])',container)){
      const table=scroll.querySelector('table');
      if(!table?.tHead||!table.tBodies.length) continue;
      const cells=[...table.tHead.rows[0].cells];
      const rows=[...table.tBodies[0].rows];
      if(!rows.every(r=>r.cells.length===cells.length)) continue;
      const labels=cells.map(c=>c.textContent.trim());
      const rpc=labels.join('/')==='步骤/执行方/操作';
      const short=rows.every(row=>[...row.cells].every(td=>
        td.textContent.trim().length<=(cells.length>3?5:12)&&!td.querySelector('code')));
      scroll.dataset.layout=rpc?'rpc':short?'grid':'rows';
      cells.forEach(c=>c.scope='col');
      if(short||rpc) continue;
      for(const row of rows) [...row.cells].forEach((cell,i)=>{
        cell.dataset.heading=labels[i];
        const value=document.createElement('span');
        value.append(...cell.childNodes);
        cell.append(value);
      });
    }
  }
  // Reveal tools on an upward gesture. Programmatic jumps stay aligned to the text.
  let previousTop=0,showTools=false,gestureUntil=0;
  for(const event of ['touchmove','wheel']) reader.addEventListener(event,()=>{
    gestureUntil=performance.now()+450;
  },{passive:true});
  function alignBar(){
    if(!compact.matches) return;
    const now=reader.scrollTop,delta=now-previousTop;
    if(delta>0||now<bar.offsetHeight) showTools=false;
    else if(delta<-2&&performance.now()<gestureUntil) showTools=true;
    previousTop=now;
    const shift=showTools?0:Math.max(0,Math.min(bar.offsetHeight,now));
    bar.style.setProperty('--bar-shift',-shift+'px');
    bar.classList.toggle('pastTop',shift>=bar.offsetHeight);
  }
  let width=innerWidth, pinned=null, frame=0, turning=false;
  function capture(){
    frame=0;
    if(!compact.matches||innerWidth!==width||turning||panel.open||drawerOpen) return;
    if(reader.scrollTop<2){pinned=null;return;}
    const top=reader.getBoundingClientRect().top;
    const hit=document.elementFromPoint(innerWidth/2,top+24);
    const el=hit?.closest('p,summary,tr,h1,h2,.choices label,.walk,.question,.topic,.chapter,.finish');
    if(!el||!paper.contains(el)) return;
    const rect=el.getBoundingClientRect();
    const gap=rect.top-top;
    pinned={el,gap,height:rect.height};
  }
  function alignScreen(){
    const viewport=window.visualViewport;
    if(viewport&&Math.abs(viewport.scale-1)>.02&&width===innerWidth) return;
    if(compact.matches){
      const h=Math.floor(viewport?Math.min(viewport.height,innerHeight):innerHeight);
      root.style.setProperty('--screen-height',h+'px');
      const input=document.activeElement;
      if(input?.matches('textarea,input[type=search]')){
        requestAnimationFrame(()=>{
          if(document.activeElement===input) input.scrollIntoView({block:'nearest'});
        });
      }
    }else root.style.removeProperty('--screen-height');
    if(width!==innerWidth){
      width=innerWidth;
      if(compact.matches&&pinned?.el.isConnected&&!document.activeElement?.matches('textarea')){
        turning=true;
        requestAnimationFrame(()=>{
          const {el,gap,height}=pinned;
          const rect=el.getBoundingClientRect();
          if(el.isConnected&&rect.height){
            const offset=gap<0&&height?gap*rect.height/height:gap;
            scrollToPoint(reader.scrollTop+rect.top-reader.getBoundingClientRect().top-offset);
          }
          turning=false;
          capture();
          alignBar();
        });
      }
    }
    alignBar();
  }
  reader.addEventListener('scroll',()=>{
    alignBar();
    if(!frame&&compact.matches) frame=requestAnimationFrame(capture);
  },{passive:true});
  compact.addEventListener('change',()=>{
    tables(reader);
    tables(panel);
    alignScreen();
  });
  window.visualViewport?.addEventListener('resize',alignScreen);
  window.addEventListener('resize',alignScreen);
  alignScreen();
  return {tables,figure};
})();
