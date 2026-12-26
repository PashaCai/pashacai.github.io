// A movable contact sheet. The atlas order matches the cells on the three WebP sheets.
window.workAtlas = (() => {
  const cells = ["dusk","rain","tower","corridor","house","belief","weaving","disorder","abnormal","concept","web-installation","ue5-game","documentary","working-demo","pdf-00","ocean-oasis","order-and-irrationality","sacrifice","facepuzzle","mushroom-dreamland","soybean-growth-guide","after-scent","cheers","westwood-nana","simone-rocha","design-alchemy","n-01","play-with-biosignals","pdf-01","pdf-02","pdf-03","pdf-04","pdf-05","pdf-06","pdf-07","pdf-08","pdf-09","pdf-10","pdf-11","pdf-12","pdf-13","pdf-14","pdf-15","pdf-16","pdf-17","pdf-18","pdf-19","pdf-20","pdf-21","pdf-22","green-wonderland"];
  const sequence = [3,18,15,24,34,32,19,7,17,1,38,5,21,4,11,23,26,6,12,42,20,27,29,44,30,49,39,10,46,50,41,9,28,2,25,40,8,13,37,36,47,14,45,31,43,22,48,35,33,16,0];
  const state = {kind:'all', x:0, y:0, entered:false};
  function returnLink(page,hash) {
    if(!page || !state.last) return "";
    if(page!=="project" && !(page==="code" && hash.startsWith("#/code/"))){
      state.last=state.resume=null;
      return "";
    }
    state.last=hash;
    return '<nav class="atlas-back" aria-label="漫游导航"><a href="#/">← 返回作品漫游</a></nav>';
  }
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  const mod = (v,n) => ((v%n)+n)%n;

  // Project the four corners of a 1x1 square onto the curved grid.
  function quadrilateral(a,b,c,d) {
    const ax=b.x-c.x, ay=b.y-c.y, bx=d.x-c.x, by=d.y-c.y;
    const cx=a.x-b.x+c.x-d.x, cy=a.y-b.y+c.y-d.y;
    const inv=1/(ax*by-bx*ay);
    const g=(cx*by-bx*cy)*inv, h=(ax*cy-cx*ay)*inv;
    return 'matrix3d('+[
      (b.x-a.x+g*b.x)/576,(b.y-a.y+g*b.y)/576,0,g/576,
      (d.x-a.x+h*d.x)/336,(d.y-a.y+h*d.y)/336,0,h/336,
      0,0,1,0,a.x,a.y,0,1
    ].join(',')+')';
  }

  function mount(root, {exhibits,interactive,playKey,titlePlate,esc,poolName}, motionOff) {
    if (!root) return;
    const byId = new Map(exhibits.map(p=>[p.id,p]));
    const items = sequence.map(i=>byId.get(cells[i])).filter(Boolean);
    const field=root.querySelector('.atlas-field'), tiles=root.querySelector('.atlas-tiles');
    const canvas=root.querySelector('canvas'), ctx=canvas.getContext('2d');
    if (!ctx || !items.length) return;
    // The line layer can extend under the masthead. Keep tiles and hit testing in the field.
    root.prepend(canvas);
    const masthead=document.querySelector('header');
    const label=root.querySelector('.atlas-label'), count=root.querySelector('.atlas-index span');
    const index=root.querySelector('.atlas-index select');
    const expand=root.querySelector('[data-atlas="expand"]');
    const hint=root.querySelector('#atlas-help span');
    const ac=new AbortController();
    const on=(obj,event,cb,opts={})=>obj.addEventListener(event,cb,{...opts,signal:ac.signal});
    let width,height,rise,dx,dy,cols,rows,stride, pool=[],visible=true;
    let x=state.x,y=state.y, goal=null,drag=null,selected=null,previous=null;
    let last=0, raf=0, vx=0,vy=0, suppress=false, pointer=null, pulse=0;
    const actions=root.querySelector('.atlas-actions');
    const preview=root.querySelector('.atlas-hover');
    const touch=matchMedia('(pointer:coarse)');
    let scrollTimer;
    const sheet=cell=>'media/atlas/folio-'+Math.floor(cell/18)+'.webp';
    const picture=p=>{
      const cell=cells.indexOf(p.id);
      if(entering && growth===0){
        const src=cell<0?p.image:sheet(cell);
        if(src && !covers.has(src)){
          const image=new Image();
          if(p===pool[0])image.fetchPriority='high';
          image.src=src;
          covers.set(src,image.decode().catch(()=>{}));
        }
      }
      if(cell!==-1) return '<span style="background-image:url('+sheet(cell)+');background-position:'+
        (cell%6)*20+'% '+(Math.floor(cell/6)%3)*50+'%"></span>';
      if(p.image) return '<span class="cover" style="background-image:url(&quot;'+esc(p.image)+'&quot;)"></span>';
      // The two text-only experiments have no cover image. Use typographic title plates.
      return titlePlate(p.demo);
    };
    const glyph=d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
    const cube=glyph('M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10');
    const play=glyph('M7 4 20 12 7 20Z');
    const arrow='<i class="jump" aria-hidden="true"></i>';
    function setCurrent(p,pos,el){
      previous=p;
      label.href=p.href;
      label.querySelector('small').textContent=p.caption;
      label.querySelector('b').textContent=p.title;
      index.selectedIndex=pos;
      count.textContent=String(pos+1).padStart(2,'0')+' / '+pool.length;
      const link=actions.querySelector('a'), button=actions.querySelector('button.atlas-visit');
      link.hidden=!!p.demo;
      button.hidden=!p.demo;
      if(p.demo){
        button.dataset.experiment=playKey(p.demo);
        button.innerHTML=play+(p.id==='n-01'?'进入游戏':'立即体验');
        button.setAttribute('aria-label','体验 '+p.title);
      }else{
        link.href=p.model?.href||el.href;
        link.innerHTML=p.model?cube+'旋转模型':arrow+'查看作品';
        link.title=p.model?'加载模型 · '+p.model.size+' MB':p.title;
        link.setAttribute('aria-label',link.textContent+' · '+p.title+(p.model?' · '+p.model.size+' MB':''));
      }
    }
    function updateHint(){
      hint.textContent=state.kind==='play' ? '5 个模型 · 12 个网页体验' : (touch.matches||width<=760)?(full()?'四向滑动，轻点查看':'左右滑动，轻点查看'):
        (full()?'拖动或滚动浏览，点击查看':'拖动浏览，点击查看作品');
    }
    function clearPreview(){
      delete preview.dataset.current;
      preview.textContent='';
    }
    const trail=[];
    const mounted=new Map();
    const full=()=>root.classList.contains('atlas-full');
    function showPool(kind,reset=true) {
      state.kind=kind;
      if(reset)history.replaceState(null,'','#/'+(kind==='all'?'':'?pool='+kind));
      pool=kind==='play'?interactive:items.filter(p=>kind==='all'||p.kind===kind);
      stride=pool.length<=17 ? 5 : 7;
      clearTimeout(scrollTimer);clearPreview();
      root.dataset.pool=kind;
      index.replaceChildren(...pool.map((p,i)=>new Option(String(i+1).padStart(2,'0')+'　'+p.title,String(i))));
      updateHint();
      root.classList.remove('travelling');
      if(reset){x=0;y=0;}
      goal=previous=pointer=null;
      vx=vy=0;
      root.querySelectorAll('[data-pool]').forEach(b=>b.setAttribute('aria-pressed',String(kind===b.dataset.pool)));
      mounted.forEach(el=>el.remove());mounted.clear();
      request();
    }
    on(index,'change',()=>{
      const i=index.selectedIndex;
      // Move to the closest copy on the wrapped sheet rather than flying past every work.
      const col=Math.round(x),row=Math.round(y);
      let best;
      for(let j=row-4;j<=row+4;j++){
        const d=mod(i-stride*j-col+Math.floor(pool.length/2),pool.length)-Math.floor(pool.length/2);
        const score=(d*dx)**2+((j-y)*dy)**2;
        if(!best||score<best.score)best={score,i:col+d,j};
      }
      go(best.i,best.j);
    });
    function request(){
      if (!raf && visible) raf=requestAnimationFrame(draw);
    }
    function shadeHeader(){
      const paper=clamp(window.scrollY/36,0,1);
      masthead.classList.toggle('atlas-top',paper<1 && !full());
      if(paper<1) masthead.style.setProperty('--paper-cover',(paper*100)+'%');
    }
    on(window,'scroll',shadeHeader,{passive:true});
    function resize() {
      width=field.clientWidth; height=field.clientHeight;
      growthPaths=null;
      if (!width||!height) return;
      const ratio=Math.min(window.devicePixelRatio||1,2);
      rise=canvas.clientHeight-height;
      canvas.width=Math.round(width*ratio); canvas.height=Math.round((height+rise)*ratio);
      const scaleY=canvas.height/(height+rise);
      ctx.setTransform(canvas.width/width,0,0,scaleY,0,rise*scaleY);
      shadeHeader();
      dx=Math.max(Math.min(285,width*.82),Math.min(width/3.16,height*.69),width/4.2);
      dy=dx*(width<700 ? .68 : .63);
      cols=Math.ceil(width*.82/dx+.55);
      rows=Math.ceil(height*.85/dy+.6);
      const narrow=width<700;
      const mid=project(0,0).y;
      // The resting grid leaves room for the header. Start at the viewport center.
      originOffset=document.documentElement.clientHeight/2-field.getBoundingClientRect().top-mid;
      if(entering)aimMark();
      const zoom=narrow?Math.min(1.47,width*.82/(dx*5/7)):1.22;
      const bottom=project(0,.3).y-mid;
      const next=project(0,.7).y-mid;
      const scale=Math.max(1,Math.min(zoom,(next-62)/bottom));
      root.style.setProperty('--zoom',scale);
      actions.style.top=Math.round(mid+bottom*scale+clamp((next-bottom*scale-44)/2,2,12))+'px';
      updateHint();
      clearPreview();
      request();
    }
    function project(u,v) {
      const rx=u*dx*2/width, ry=v*dy*2/height;
      const z=(1+.14*Math.tanh(ry))/Math.sqrt(1+.29*rx*rx+.255*ry*ry);
      const t=height>width ? .99 : .91;
      const ky=(1+.066*Math.tanh(ry))/Math.sqrt(1+.185*rx*rx+.44*ry*ry);
      // Ease past the original horizon so the top rows stay separated behind the logo.
      const beyond=rise>0 ? Math.max(0,-ry-1.05) : 0;
      const lift=height*.23*beyond*beyond/(1+beyond);
      // Leave room for the current action without stretching the covers.
      const gap=width<1080 ? 28 : 0;
      const f=clamp((v-.30)/.40,0,1);
      return { x:width*.5+u*dx*z,
        y:height*.47+v*dy*ky*t-lift+gap*(f*f*(3-2*f)-.5) };
    }
    // Branch from the four grid crossings behind the mark. Both directions
    // use the same arrival time at each crossing, including on portrait screens.
    function prepareGrowth(horizontal,from,end,at){
      const origin=project(0,0);
      const reachX=u=>Math.min(1,Math.abs(project(u,0).x-origin.x)/origin.x);
      const reachY=v=>Math.min(1,Math.abs(project(0,v).y-origin.y)/
        (v<0?origin.y+rise:height-origin.y));
      const fixed=horizontal ? at-y : at-x;
      const across=horizontal ? reachY(fixed) : reachX(fixed);
      const point=i=>horizontal?project(i,fixed):project(fixed,i);
      const along=horizontal?reachX:reachY;
      const center=point(0);
      for(const sign of [-1,1]){
        const limit=sign<0?-from:end;
        const joint=horizontal?1/14:1/10;
        const points=[];
        // Start at the innermost perpendicular line. Keep the remaining
        // samples aligned with the resting grid to avoid a snap at the end.
        for(let sample=0;sample<=limit*8;sample++){
          const i=sample===0?joint:sample/8;
          const p=point(sign*i);
          const arrival=.5*(across+along(sign*i));
          points.push({...p,at:arrival});
          if(horizontal ? p.x<0||p.x>width : p.y<-rise||p.y>height)break;
        }
        growthPaths.push({points,center});
      }
    }
    function extendGrid(t){
      for(const {points,center} of growthPaths){
        let a=points[0];
        if(a.at>=t)continue;
        const inward=clamp((t-a.at)/.045,0,1);
        ctx.moveTo(a.x+(center.x-a.x)*inward,a.y+(center.y-a.y)*inward);
        ctx.lineTo(a.x,a.y);
        for(let i=1;i<points.length;i++){
          const b=points[i];
          if(b.at>t){
            const part=(t-a.at)/(b.at-a.at);
            ctx.lineTo(a.x+(b.x-a.x)*part,a.y+(b.y-a.y)*part);
            break;
          }
          ctx.lineTo(b.x,b.y);
          a=b;
        }
      }
    }
    function grid() {
      ctx.clearRect(0,-rise,width,height+rise);
      if(entering && growth===0)return;
      ctx.beginPath();
      const halfSpan=rise ? Math.ceil(width*1.25/dx+.6) : cols;
      const above=rise ? Math.ceil((height+2.4*rise)/dy) : rows;
      const sx=Math.floor(x)-halfSpan,ex=Math.floor(x)+halfSpan+1;
      const sy=Math.floor(y)-above,ey=Math.floor(y)+rows+1;
      function line(horizontal,from,end,at) {
        for(let i=from;i<=end+.01;i+=.125){
          const p=horizontal?project(i-x,at-y):project(at-x,i-y);
          if(i===from)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
        }
      }
      if(growth===1 || !growthPaths){
        const plot=growth===1?line:prepareGrowth;
        if(growth<1)growthPaths=[];
        for(let i=sx*7;i<=ex*7;i++)plot(false,sy,ey,(i+.5)/7);
        for(let j=sy*5;j<=ey*5;j++)plot(true,sx,ex,(j+.5)/5);
      }
      if(growth<1){
        const t=clamp((growth-.24)/.76,0,1);
        ctx.save();
        ctx.translate(0,originOffset*(1-t*t*(3-2*t)));
        extendGrid(growth);
        ctx.restore();
      }
      ctx.lineWidth=.9;
      ctx.strokeStyle='rgba(26,27,25,.24)'; // Former charcoal background, #1a1b19
      ctx.stroke();
      if(entering)return;
      if(trail.length && !motionOff()){
        ctx.lineWidth=1.7;
        for(const dot of trail){
          const glow=ctx.createRadialGradient(dot.u,dot.v,0,dot.u,dot.v,90);
          glow.addColorStop(0,'rgba(202,76,31,'+dot.strength+')');
          glow.addColorStop(1,'rgba(202,76,31,0)');
          ctx.strokeStyle=glow;ctx.stroke();
        }
      }
      if(pointer && pulse>.01 && !motionOff()){
        const {u,v}=pointer;
        const glow=ctx.createRadialGradient(u,v,0,u,v,Math.min(204,width*.32));
        glow.addColorStop(0,'rgba(191,67,21,'+.93*pulse+')');
        glow.addColorStop(1,'rgba(191,67,21,0)');
        ctx.strokeStyle=glow;ctx.lineWidth=1.4;ctx.stroke();
      }
    }

    function paint(){
      const live=new Set();
      let added=false;
      const row=Math.round(y),col=Math.round(x);
      const focus=col+','+row;
      // The grid wraps. Only the nearest occurrence of a project should appear.
      const best=new Map();
      for(let j=row-rows;j<=row+rows;j++) for(let i=col-cols;i<=col+cols;i++){
        const u=i-x,v=j-y;
        const a=project(u-2.5/7,v-.3), b=project(u+2.5/7,v-.3);
        const c=project(u+2.5/7,v+.3), d=project(u-2.5/7,v+.3);
        if(Math.max(b.x,c.x)<-5 || Math.min(a.x,d.x)>width+5 ||
           Math.max(c.y,d.y)<height*.055 || Math.min(a.y,b.y)>height*.93) continue;
        const key=i+','+j;
        const pos=mod(i+stride*j,pool.length);
        const score=(u*dx/width)**2+(v*dy/height)**2;
        if(!best.has(pos) || score<best.get(pos).score) best.set(pos,{score,key,a,b,c,d});
      }
      for(const [pos,{key,a,b,c,d}] of best){
        const p=pool[pos];
        live.add(key);
        let el=mounted.get(key);
        if(!el){
          el=document.createElement('a');
          el.className='atlas-tile';
          el.href=p.href;
          el.dataset.id=p.id;
          el.dataset.name=p.title;
          el.draggable=false; el.tabIndex=-1;
          el.setAttribute('aria-label',p.title);
          el.dataset.key=key;
          el.innerHTML=picture(p)+(p.model||p.demo?'<i aria-hidden="true">'+(p.model?cube:play)+'</i>':'');
          added=true;
          mounted.set(key,el);tiles.appendChild(el);
        }
        el.style.transform=quadrilateral(a,b,c,d);
        el.classList.toggle('lit',key===focus);
        if(key===focus){
          selected=key;
          if(previous!==p)setCurrent(p,pos,el);
        }
      }
      mounted.forEach((el,key)=>{if(!live.has(key)){el.remove();mounted.delete(key);}});
      if(root.dataset.entry==='travel'||root.dataset.entry==='works')aimFrame();
      if(added&&root.dataset.entry==='works')preparePrints(performance.now()-printStart);
      root.classList.toggle('travelling',!!(goal||drag?.moved));
    }
    function draw(now){
      raf=0;
      const dt=Math.min(36,now-last||16);last=now;
      if(gridStart!==null){
        const p=clamp((now-gridStart)/gridTime,0,1);
        growth=p*(.36+.64*p*(3-2*p));
        if(p<1)request();
      }
      if(!drag && goal){
        const step=motionOff()?1:1-Math.exp(-dt/90);
        x+=(goal.x-x)*step;y+=(goal.y-y)*step;
        if(Math.hypot(goal.x-x,goal.y-y)<.001){x=goal.x;y=goal.y;goal=null;}
        else request();
      }
      if(pulse>.01){pulse*=Math.exp(-dt/280);request();}
      if(trail.length) {
        for (const dot of trail)dot.strength*=Math.exp(-dt/240);
        while(trail.length&&trail[0].strength<.02)trail.shift();
        if(trail.length)request();
      }
      grid();paint();
      if(gridStart!==null && growth===1)showWorks();
    }

    function go(i,j){
      clearPreview();vx=vy=0;
      goal={x:i,y:j};request();
    }
    function step(i,j){
      go(Math.round(goal?.x??x)+i,Math.round(goal?.y??y)+j);
    }
    function toggle(){
      root.classList.toggle('atlas-full');
      expand.title=full()?'退出全屏':'全屏漫游';
      expand.setAttribute('aria-label',expand.title);
      expand.setAttribute('aria-pressed',String(full()));
      expand.querySelector('path').setAttribute('d',full()
        ?'M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4'
        :'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6');
      updateHint();
      document.querySelectorAll('body > header, body > footer, main > :not(.atlas)').forEach(el=>el.inert=full());
      resize();
    }
    function wheel(e){
      if(e.ctrlKey||e.metaKey||(!full()&&!e.shiftKey&&Math.abs(e.deltaX)<=Math.abs(e.deltaY)))return;
      e.preventDefault();
      const factor=e.deltaMode===1?18:e.deltaMode===2?height:1;
      const horizontal=(e.shiftKey?e.deltaY||e.deltaX:e.deltaX)*factor/dx;
      const vertical=e.shiftKey?0:e.deltaY*factor/dy;
      go((goal?.x??x)+horizontal,(goal?.y??y)+(full()?vertical:0));
      clearTimeout(scrollTimer);
      scrollTimer=setTimeout(()=>step(0,0),120);
    }
    on(field,'wheel',wheel,{passive:false});
    on(field,'pointerdown',e=>{
      if(e.button!==0||!e.isPrimary)return;
      clearTimeout(scrollTimer);clearPreview();
      suppress=false;goal=null;vx=vy=0;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,moved:false};
    });
    on(field,'pointermove',e=>{
      if(entering || !e.isPrimary)return;
      const rect=field.getBoundingClientRect();
      pointer={u:e.clientX-rect.left,v:e.clientY-rect.top};
      pulse=motionOff()?0:1;
      const tail=trail[trail.length-1];
      if(pulse && (!tail || Math.hypot(pointer.u-tail.u,pointer.v-tail.v)>50)){
        trail.push({...pointer,strength:.65});
        if(trail.length>4)trail.shift();
      }
      if(!drag){
        const tile=e.target.closest('.atlas-tile:not(.lit)');
        if(tile&&!goal&&e.pointerType!=='touch'){
          if(preview.dataset.current!==tile.dataset.id){
            preview.dataset.current=tile.dataset.id;
            preview.innerHTML=esc(tile.dataset.name)+arrow;
          }
          preview.style.left=clamp(pointer.u+14,8,width-preview.offsetWidth-8)+'px';
          preview.style.top=clamp(pointer.v+17,50,height-115)+'px';
        }else clearPreview();
        request();return;
      }
      if(drag.id!==e.pointerId)return;
      const mx=e.clientX-drag.x,my=e.clientY-drag.y;
      if(!drag.moved){
        if(Math.hypot(mx,my)<6)return;
        if(e.pointerType==='touch'&&!full()&&Math.abs(my)>Math.abs(mx)){
          drag=null;step(0,0);return;
        }
        root.classList.add('explored');
        drag.moved=true;
        suppress=true;
        field.setPointerCapture(e.pointerId);
        field.classList.add('moving');
      }
      const dt=Math.max(8,e.timeStamp-drag.time);
      const sx=-mx/dx,sy=e.pointerType==='touch'&&!full()?0:-my/dy;
      x+=sx;y+=sy;
      vx=clamp(.46*vx+.54*sx/dt,-.008,.008);vy=clamp(.46*vy+.54*sy/dt,-.008,.008);
      drag.x=e.clientX;drag.y=e.clientY;drag.time=e.timeStamp;
      request();
    });
    function release(e) {
      if(!drag||drag.id!==e.pointerId)return;
      if(e.type==='pointercancel'||e.timeStamp-drag.time>75||motionOff())vx=vy=0;
      drag=null;field.classList.remove('moving');
      // Resolve the projected coast to a single cell so the selected cover never sits halfway.
      go(Math.round(x+vx*138),Math.round(y+vy*138));
    }
    on(window,'pointerup',release);on(window,'pointercancel',release);
    on(field,'pointerleave',()=>{if(!drag){clearPreview();pointer=null;request();}});
    on(document.querySelector('.experience-note a'),'click',e=>{
      const link=e.currentTarget;
      if(e.ctrlKey||e.metaKey||e.shiftKey||!selected)return;
      [state.x,state.y]=selected.split(',').map(Number);
      state.last=link.hash;
      state.resume=full();
    });
    on(root,'click',e=>{
      const link=e.target.closest('a');
      if(link){
        if(suppress&&e.detail&&link.matches('.atlas-tile')){e.preventDefault();suppress=false;return;}
        if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
          const key = link.dataset.key||selected;
          state.resume=full();
          if(key)[state.x,state.y]=key.split(',').map(Number);
          state.last=link.hash;
        }
        return;
      }
      const button=e.target.closest('button');
      if(!button)return;
      if(button.dataset.pool){showPool(button.dataset.pool);return;}
      switch(button.dataset.atlas) {
        case 'reset':showPool(state.kind);break;
        case 'expand':toggle();break;
      }
    });
    on(field,'keydown',e=>{
      const delta={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1]}[e.key];
      if(delta){e.preventDefault();step(...delta);}
      if(e.key==='Enter'&&selected){e.preventDefault();label.click();}
    });
    on(document,'keydown',e=>{if(full()&&e.key==='Escape'&&!document.querySelector('dialog[open]')){toggle();expand.focus({preventScroll:true});}});
    const observer=new ResizeObserver(resize);
    const visibility=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible)request();else{cancelAnimationFrame(raf);raf=0;}
    });
    // Begin the hold once the logo has decoded. All artwork is fetched in
    // parallel, so warm image caches cannot shorten the time the mark is visible.
    const markTime=1650, gridTime=1050, settleTime=240, galleryPause=400;
    const ringTimes=[0,800,1320,1840];
    let printStart;
    const page=document.documentElement, covers=new Map();
    const mark=masthead.querySelector('.logomark');
    const frame=masthead.querySelector('.entry-frame');
    function aimFrame(){
      const tile=mounted.get(selected);
      if(!tile)return;
      // Use the same projection, scale and inset as the selected cover. On the
      // curved grid its upper and lower edges have different widths.
      const fieldBox=tiles.getBoundingClientRect(), start=frame.getBoundingClientRect();
      const hw=tile.offsetWidth/2, hh=tile.offsetHeight/2;
      const gap=-parseFloat(getComputedStyle(tile.firstElementChild,'::after').left);
      const zoom=parseFloat(root.style.getPropertyValue('--zoom'));
      const plane=new DOMMatrix().translate(fieldBox.left,fieldBox.top)
        .multiply(new DOMMatrix(tile.style.transform)).translate(hw,hh).scale(zoom);
      // Each bracket pivots around its own outside corner, clockwise from top left.
      [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([sx,sy],i)=>{
        const x=sx<0?start.left:start.right, y=sy<0?start.top:start.bottom;
        const target=new DOMMatrix().translate(-x,-y).multiply(plane)
          .translate(sx*(hw+gap),sy*(hh+gap));
        frame.children[i].style.setProperty('--corner-target',target.toString());
      });
    }
    function aimMark(){
      // Measure the stationary slot, never the animated mark's transformed bounds.
      const slot=mark.parentElement.getBoundingClientRect();
      const size=parseFloat(getComputedStyle(mark).width);
      mark.style.setProperty('--dock-x',slot.left+slot.width/2-page.clientWidth/2+'px');
      mark.style.setProperty('--dock-y',slot.top+slot.height/2-page.clientHeight/2+'px');
      mark.style.setProperty('--dock-scale',slot.width/size);
    }
    let entering=false, growth=1, growthPaths=null, gridStart=null, entryTimer, originOffset=0;
    function setPhase(phase){
      root.dataset.entry=page.dataset.intro=phase;
    }
    function finishEntry(){
      if(!entering)return;
      entering=false;
      clearTimeout(entryTimer);
      gridStart=growthPaths=null;
      growth=1;
      covers.clear();
      for(const key of ['--dock-x','--dock-y','--dock-scale'])mark.style.removeProperty(key);
      for(const corner of frame.children)corner.style.removeProperty('--corner-target');
      delete root.dataset.entry;
      delete page.dataset.intro;
      request();
    }
    function preparePrints(elapsed=0){
      const center=project(0,0), rings=ringTimes.map(()=>[]);
      // Approximate the half-opacity edges of the field's gradient mask.
      const view=field.getBoundingClientRect(), mobile=width<=760;
      const top=view.top+height*(mobile ? .16 : .125);
      const bottom=Math.min(innerHeight,view.top+height*(mobile ? .76 : .82));
      function exposure(el){
        const box=el.getBoundingClientRect();
        const w=Math.max(0,Math.min(view.right,box.right)-Math.max(view.left,box.left));
        const h=Math.max(0,Math.min(bottom,box.bottom)-Math.max(top,box.top));
        return Math.min(1,w*h/Math.max(1,box.width*box.height*.35));
      }
      // Fold clipped fragments into the last visible ring on narrow screens.
      const outer=width<2*dx && height<4*dy ? 2 : 3;
      for(const el of mounted.values()){
        const [i,j]=el.dataset.key.split(',').map(Number);
        const u=i-Math.round(x), v=j-Math.round(y);
        const ring=Math.min(outer,Math.ceil(Math.hypot(u,v)));
        const point=project(u,v);
        const rx=point.x-center.x, ry=point.y-center.y;
        // Slivers at the edge shouldn't crowd the clearly visible prints.
        const weight=ring<2?1:.12+.88*exposure(el);
        rings[ring].push({el,rx,ry,weight,distance:Math.hypot(rx,ry)});
      }
      const reach=Math.hypot(width,height)/2;
      rings.forEach((items,ring)=>{
        if(!items.length)return;
        items.sort((a,b)=>a.distance-b.distance || a.rx-b.rx || a.ry-b.ry);
        const last=items.length-1;
        const depth=items[last].distance-items[0].distance;
        // Keep the center's lead and the last cover's finish. Let the outer
        // rings start a little earlier to make room for a wider stagger.
        const span=ring<2?last*94:Math.min(last*110,ring===3?480:440);
        const advance=ring<2?0:span-Math.min(last*56,240);
        const first=ringTimes[ring]-advance;
        // Split each interval between its neighbors, preserving both endpoints.
        let total=0;
        items.forEach((item,index)=>{
          if(index)total+=(items[index-1].weight+item.weight)/2;
          item.offset=total;
        });
        items.forEach(({el,rx,ry,distance,offset})=>{
          // A resize only adds newcomers to the running timeline.
          if(el.style.getPropertyValue('--delay'))return;
          // Let wider gaps in the projected grid take longer to cross,
          // but still separate mirrored covers at the same radius.
          const order=total?offset/total:0;
          const radius=depth?(distance-items[0].distance)/depth:order;
          const start=first+Math.round(span*(.82*order+.18*radius));
          el.style.setProperty('--delay',(start-elapsed)+'ms');
          if(distance){
            const travel=14+8*Math.min(1,distance/reach);
            el.style.setProperty('--from-x',(-travel*rx/distance).toFixed(2)+'px');
            el.style.setProperty('--from-y',(-travel*ry/distance).toFixed(2)+'px');
          }
        });
      });
    }
    async function showWorks(){
      gridStart=growthPaths=null;
      // Keep the entire sheet hidden until the actual logo animation finishes.
      aimMark();
      aimFrame();
      setPhase('travel');
      const flight=mark.getAnimations().find(a=>a.animationName==='mark-home');
      if(flight)await flight.finished.catch(()=>{});
      if(!entering||ac.signal.aborted)return;
      // Hold the final frame for a beat. A slow cover can only extend this pause.
      const settled=new Promise(resolve=>setTimeout(resolve,settleTime));
      await Promise.race([
        Promise.all([settled,...covers.values()]),
        new Promise(resolve=>{entryTimer=setTimeout(resolve,1250);})
      ]);
      if(!entering||ac.signal.aborted)return;
      clearTimeout(entryTimer);
      printStart=performance.now();
      preparePrints();
      setPhase('works');
      // A resize can bring new prints into view while the first group is entering.
      while(entering&&!ac.signal.aborted){
        const prints=root.getAnimations({subtree:true}).filter(a=>
          (a.animationName==='print-in'||a.animationName==='print-drift') && a.playState!=='finished');
        if(!prints.length)break;
        await Promise.allSettled(prints.map(a=>a.finished));
      }
      if(!entering||ac.signal.aborted)return;
      setPhase('rest');
      await new Promise(resolve=>{entryTimer=setTimeout(resolve,galleryPause);});
      if(!entering||ac.signal.aborted)return;
      setPhase('header');
      // The ticker track loops indefinitely. Wait for the bar's entrance only.
      const reveal=masthead.querySelector('.ticker').getAnimations().find(a=>a.animationName==='masthead-in');
      if(reveal)await reveal.finished.catch(()=>{});
      if(!ac.signal.aborted)finishEntry();
    }
    function startEntry(){
      entering=true;
      growth=0;
      setPhase('logo');
      on(window,'resize',()=>{if(entering)aimMark();});
      const logo=new Image();
      logo.src='media/logo.webp';
      const hold=()=>{
        if(!entering||ac.signal.aborted||root.dataset.entry!=='logo')return;
        clearTimeout(entryTimer);
        setPhase('hold');
        entryTimer=setTimeout(()=>{
          if(!entering||ac.signal.aborted)return;
          if(motionOff()){finishEntry();return;}
          setPhase('grid');
          gridStart=performance.now();
          request();
        },markTime);
      };
      entryTimer=setTimeout(hold,650);
      logo.decode().then(hold,hold);
      for(const type of ['pointerdown','keydown','wheel','touchstart'])
        on(window,type,finishEntry,{capture:true,passive:true,once:true});
      on(window,'scroll',finishEntry,{passive:true,once:true});
      on(matchMedia('(prefers-reduced-motion: reduce)'),'change',finishEntry,{once:true});
    }
    root.hidden=false;
    if(['all','work','student','play'].includes(poolName) && state.kind!==poolName){
      state.kind=poolName;x=y=0;
    }
    showPool(state.kind,false);resize();
    if(state.resume)toggle();
    if(state.last)field.focus({preventScroll:true});
    if(!state.entered && !motionOff())startEntry();
    state.entered=true;
    state.last=state.resume=null;
    observer.observe(field);observer.observe(masthead);visibility.observe(root);
    return ()=>{
      finishEntry();
      clearTimeout(scrollTimer);
      if(!state.last){state.x=Math.round(x);state.y=Math.round(y);}
      if(full())toggle();
      masthead.classList.remove('atlas-top');
      masthead.style.removeProperty('--paper-cover');
      ac.abort();observer.disconnect();visibility.disconnect();cancelAnimationFrame(raf);
    };
  }
  return {mount,returnLink};
})();
