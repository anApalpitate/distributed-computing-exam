// Exercise every paper offline, or pass the deployed reader URL to verify a release.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../index.html');
const url=process.argv[2]||pathToFileURL(file).href;

async function exercise(browser,width,height){
  const phone=width<1000;
  const ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,offline:url.startsWith('file:')});
  try{
    const p=await ctx.newPage(),errors=[];
    p.setDefaultTimeout(4500);
    p.on('pageerror',e=>errors.push(e.message));
    // Advance only on explicit ticks so slow taps cannot consume a short frame.
    const now=Date.now();
    await p.clock.install({time:new Date(now)});
    await p.clock.pauseAt(new Date(now+60000));
    const click=selector=>phone?p.tap(selector):p.click(selector);
    const tick=ms=>p.clock.fastForward(Math.ceil(ms)+1);
    const mode=state=>p.waitForSelector('#paper .walk[data-playback="'+state+'"]');
    let count=0;
    for(let n=1;n<=22;n++){
      const id=String(n).padStart(2,'0');
      const response=await p.goto(url+'#'+id+'-flow',{timeout:30000});
      if(n===1) assert.ok((await response.body()).equals(fs.readFileSync(file)),'Reader differs from the local build');
      await p.waitForSelector('#paper .walk[data-id="'+id+'"][data-playback=playing]');
      const events=await p.evaluate(()=>playingWalk.data.events.map(e=>e.id));
      for(const view of ['arch','seq']){
        if(view==='seq'){
          await click('#paper [data-view-name=seq]');
          await click('#paper [data-play]');
        }
        const origin=await p.evaluate(()=>reader.scrollTop);
        for(const [i,step] of events.entries()){
          const frame=await p.evaluate(()=>{
            const root=paper.querySelector('.walk'),find=s=>root.querySelector(s);
            const board=find('.board').getBoundingClientRect();
            const controls=find('.walkControls');
            const row=find('.event.on > rect')?.getBoundingClientRect();
            const clipped=Array.from(root.querySelectorAll('.unit rect[stroke]')).some(n=>{
              const r=n.getBoundingClientRect();
              return r.left<board.left-1||r.top<board.top-1||r.right>board.right+1||r.bottom>board.bottom+1;
            });
            return {step:+root.dataset.stepId,mode:root.dataset.playback,view:root.dataset.view,
              elapsed:playingWalk?.elapsedTime,duration:playingWalk?.duration,
              rate:find('[data-walk-rate]').value,track:find('.track').clientWidth,
              overflow:find('.board').scrollHeight-find('.board').clientHeight,
              scroll:reader.scrollTop,controls:controls.getBoundingClientRect().bottom,
              fits:controls.scrollWidth<=controls.clientWidth+1,
              prevDisabled:find('[data-walk-prev]').disabled,nextDisabled:find('[data-walk-next]').disabled,
              points:!!find('[data-revisit]')?.offsetWidth,clipped:clipped||!!row&&
                (row.top<find('.laneNames').getBoundingClientRect().bottom-1||row.bottom>board.bottom+1)};
          });
          assert.ok(frame.rate==='1'&&frame.track>0&&(phone||frame.overflow<=1)&&
            frame.step===step&&frame.mode==='playing'&&frame.view===view&&!frame.points&&
            frame.prevDisabled===(i===0)&&frame.nextDisabled===(i===events.length-1)&&
            !frame.clipped&&frame.fits&&frame.controls<=height+1&&Math.abs(frame.scroll-origin)<2,
            id+' '+view+' '+i+' '+JSON.stringify(frame));
          await tick(frame.duration-frame.elapsed);
          count++;
        }
        await mode('ended');
        assert.equal(await p.locator('#paper [data-revisit]:visible').count(),id==='18'?0:id==='03'?2:1);
      }
    }
    assert.equal(count,428);
    await p.goto(url+'#03-flow');
    await mode('playing');
    // Manual navigation takes over from the timer, including in the enlarged view.
    const step=async(root,direction,index)=>{
      await click(root+' [data-walk-'+direction+']');
      const walk=p.locator(root+' .walk');
      assert.equal(await walk.getAttribute('data-playback'),'paused');
      assert.equal(await walk.getAttribute('data-at'),String(index));
      assert.equal(await walk.locator('.track').getAttribute('aria-valuenow'),String(index+1));
      assert.equal(await walk.locator('[data-play]').innerText(),'继续');
    };
    await step('#paper','next',1);
    await tick(18000);
    assert.equal(await p.getAttribute('#paper .walk','data-at'),'1');
    await click('#paper [data-expand]');
    await click('dialog [data-view-name=seq]');
    await step('dialog','prev',0);
    assert.ok(await p.isDisabled('dialog [data-walk-prev]'));
    await step('dialog','next',1);
    await p.click('#close');
    await p.waitForSelector('#paper .walk[data-view=seq][data-at="1"][data-playback=paused]');
    await click('#paper [data-view-name=arch]');
    await step('#paper','prev',0);
    await click('#paper [data-play]');
    await mode('playing');
    const speed='#paper [data-walk-rate]';
    const normal=await p.evaluate(()=>(2400+playingWalk.data.events[0].detail.length*105)/1.5);
    assert.equal(await p.evaluate(()=>playingWalk.duration),normal);
    assert.equal(await p.getAttribute('#paper .walk animateMotion','dur'),'1s');
    await tick(1300);
    const progress=()=>p.evaluate(()=>playingWalk.elapsedTime/playingWalk.duration);
    const before=await progress();
    await p.selectOption(speed,'2');
    assert.ok(Math.abs(await progress()-before)<0.001);
    assert.equal(await p.evaluate(()=>playingWalk.duration),normal/2);
    assert.equal(await p.getAttribute('#paper .walk animateMotion','dur'),'0.5s');
    await click('#paper [data-play]');
    await p.selectOption(speed,'1');
    await tick(18000);
    assert.equal(await p.getAttribute('#paper .walk','data-at'),'0');
    assert.ok(await p.evaluate(()=>paper.querySelector('.board svg').animationsPaused()));
    await click('#paper [data-play]');
    assert.ok(Math.abs(await progress()-before)<0.001);
    await tick(normal*(1-before)-100);
    assert.equal(await p.getAttribute('#paper .walk','data-at'),'0');
    await tick(200);
    assert.equal(await p.getAttribute('#paper .walk','data-at'),'1');
    await click('#paper [data-play]');
    await click('#paper [data-revisit="9"]');
    await click('#paper [data-play]');
    await tick(1600);
    await click('[data-expand]');
    await click('dialog [data-view-name=seq]');
    assert.equal(await p.inputValue('dialog [data-walk-rate]'),'1');
    if(!phone) assert.ok(await p.locator('dialog .board').evaluate(b=>b.scrollHeight<=b.clientHeight+1));
    const elapsed=await p.evaluate(()=>playingWalk.elapsedTime);
    assert.ok(elapsed>=1600);
    await p.selectOption('dialog [data-walk-rate]','2.5');
    await p.click('#close');
    await p.waitForFunction(()=>playingWalk?.box===playingWalk?.home);
    assert.equal(await p.inputValue(speed),'2.5');
    await tick(await p.evaluate(()=>playingWalk.duration-playingWalk.elapsedTime));
    assert.equal(await p.getAttribute('#paper .walk','data-at'),'10');
    await click('#paper [data-view-name=roles]');
    await mode('paused');
    await click('#paper [data-view-name=arch]');
    await click('#paper [data-restart]');
    await tick(500);
    await click('#paper [data-restart]');
    await tick(await p.evaluate(()=>playingWalk.duration-200));
    assert.equal(await p.getAttribute('#paper .walk','data-at'),'0');
    await tick(300);
    assert.equal(await p.getAttribute('#paper .walk','data-at'),'1');
    await p.evaluate(()=>reader.scrollTop=0);
    await mode('paused');
    await tick(20000);
    assert.equal(await p.getAttribute('#paper .walk','data-at'),'1');
    await p.goto(url+'#18-flow');
    await mode('playing');
    assert.equal(await p.inputValue(speed),'2.5');
    await p.reload({timeout:30000});
    assert.equal(await p.inputValue(speed),'2.5');
    // Simulate an existing reader with the old default saved.
    await p.evaluate(()=>{delete state.walkRateBase; state.walkRate=1.5; save();});
    await p.reload({timeout:30000});
    assert.equal(await p.inputValue(speed),'1');
    await p.selectOption(speed,'1.5');
    await p.reload({timeout:30000});
    assert.equal(await p.inputValue(speed),'1.5');
    assert.deepEqual(errors,[]);
    console.log(width+'×'+height+' · 22 papers × both views, '+count+' frames, manual steps, playback rate, resume, pause, revisit, zoom and replay passed');
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const [width,height] of [[1366,768],[360,780],[844,390]]) await exercise(browser,width,height);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
