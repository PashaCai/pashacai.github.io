// A movable contact sheet. The atlas order matches the cells on the three WebP sheets.
window.workAtlas = (() => {
  const cells = ["dusk","rain","tower","corridor","house","belief","weaving","disorder","abnormal","concept","web-installation","ue5-game","documentary","working-demo","pdf-00","ocean-oasis","order-and-irrationality","sacrifice","facepuzzle","mushroom-dreamland","soybean-growth-guide","after-scent","cheers","westwood-nana","simone-rocha","design-alchemy","n-01","play-with-biosignals","pdf-01","pdf-02","pdf-03","pdf-04","pdf-05","pdf-06","pdf-07","pdf-08","pdf-09","pdf-10","pdf-11","pdf-12","pdf-13","pdf-14","pdf-15","pdf-16","pdf-17","pdf-18","pdf-19","pdf-20","pdf-21","pdf-22","green-wonderland"];
  const sequence = [3,18,15,24,34,32,19,7,17,1,38,5,21,4,11,23,26,6,12,42,20,27,29,44,30,49,39,10,46,50,41,9,28,2,25,40,8,13,37,36,47,14,45,31,43,22,48,35,33,16,0];
  const state = {kind:'all', x:0, y:0};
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

  function mount(root, catalog, motionOff) {
    if (!root) return;
    const byId = new Map(catalog.map(p=>[p.id,p]));
    const items = sequence.map(i=>({cell:i,project:byId.get(cells[i])})).filter(r=>r.project);
    const field=root.querySelector('.atlas-field'), tiles=root.querySelector('.atlas-tiles');
    const canvas=root.querySelector('canvas'), ctx=canvas.getContext('2d');
    if (!ctx || !items.length) return;
    // The line layer can extend under the masthead. Keep tiles and hit testing in the field.
    root.prepend(canvas);
    const masthead=document.querySelector('header');
    const label=root.querySelector('.atlas-label'), count=root.querySelector('output');
    const expand=root.querySelector('[data-atlas="expand"]');
    const hint=root.querySelector('#atlas-help span');
    const ac=new AbortController();
    const on=(obj,event,cb,opts={})=>obj.addEventListener(event,cb,{...opts,signal:ac.signal});
    let width,height,rise,dx,dy,cols,rows,stride, pool=[],visible=true;
    let x=state.x,y=state.y, goal=null,drag=null,hover=null,selected=null,previous=null;
    let last=0, raf=0, vx=0,vy=0, suppress=false, pointer=null, pulse=0;
    const trail=[];
    const mounted=new Map();
    const full=()=>root.classList.contains('atlas-full');
    function showPool(kind,reset=true) {
      state.kind=kind;
      pool=items.filter(r=>kind==='all'||r.project.kind===kind);
      stride=pool.length===15 ? 5 : 7;
      if(reset){x=0;y=0;}
      goal=hover=previous=pointer=null;
      vx=vy=0;
      root.querySelectorAll('[data-pool]').forEach(b=>b.setAttribute('aria-pressed',String(kind===b.dataset.pool)));
      mounted.forEach(el=>el.remove());mounted.clear();
      request();
    }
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
      hover=null;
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
      return { x:width*.5+u*dx*z, y:height*.47+v*dy*ky*t-lift };
    }
    function grid() {
      ctx.clearRect(0,-rise,width,height+rise);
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
      for(let i=sx*7;i<=ex*7;i++)line(false,sy,ey,(i+.5)/7);
      for(let j=sy*5;j<=ey*5;j++)line(true,sx,ex,(j+.5)/5);
      ctx.lineWidth=.9;
      ctx.strokeStyle='rgba(26,27,25,.24)'; // Former charcoal background, #1a1b19
      ctx.stroke();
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
      const row=Math.round(y),col=Math.round(x);
      const focus=hover || col+','+row;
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
        const {cell,project:p}=pool[pos];
        live.add(key);
        let el=mounted.get(key);
        if(!el){
          el=document.createElement('a');
          el.className='atlas-tile';
          el.href='#/project/'+p.id;
          el.draggable=false; el.tabIndex=-1;
          el.setAttribute('aria-label',p.title);
          el.dataset.key=key;
          const sheet=document.createElement('span');
          sheet.style.backgroundImage='url("media/atlas/folio-'+Math.floor(cell/18)+'.webp")';
          sheet.style.backgroundPosition=(cell%6)*20+'% '+(Math.floor(cell/6)%3)*50+'%';
          el.appendChild(sheet);
          mounted.set(key,el);tiles.appendChild(el);
        }
        el.style.transform=quadrilateral(a,b,c,d);
        el.classList.toggle('lit',key===focus);
        if(key===focus){
          selected=key;
          if(previous!==p){
            previous=p;
            label.href=el.href;
            label.querySelector('small').textContent=(p.kind==='student'?'学生案例':'个人作品')+'  /  '+p.category;
            label.querySelector('b').textContent=p.title;
            count.textContent=String(pos+1).padStart(2,'0')+' / '+pool.length;
          }
        }
      }
      mounted.forEach((el,key)=>{if(!live.has(key)){el.remove();mounted.delete(key);}});
      if(hover&&!live.has(hover)){hover=null;request();}
    }
    function draw(now){
      raf=0;
      const dt=Math.min(36,now-last||16);last=now;
      if(!drag && goal){
        const step=motionOff()?1:1-Math.exp(-dt/90);
        x+=(goal.x-x)*step;y+=(goal.y-y)*step;
        if(Math.hypot(goal.x-x,goal.y-y)<.001){x=goal.x;y=goal.y;goal=null;}
        else request();
      } else if(!drag && vx*vx+vy*vy>1e-9 && !motionOff()){
        x+=vx*dt;y+=vy*dt;vx*=Math.exp(-dt/175);vy*=Math.exp(-dt/175);
        request();
      }
      if(pulse>.01){pulse*=Math.exp(-dt/280);request();}
      if(trail.length) {
        for (const dot of trail)dot.strength*=Math.exp(-dt/240);
        while(trail.length&&trail[0].strength<.02)trail.shift();
        if(trail.length)request();
      }
      grid();paint();
    }

    function go(i,j){
      hover=null;vx=vy=0;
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
      hint.textContent=full()?'拖动或滚动探索，点击查看':'拖动探索，点击查看';
      document.querySelectorAll('body > header, body > footer, main > :not(.atlas)').forEach(el=>el.inert=full());
      resize();
    }
    function wheel(e){
      if(e.ctrlKey||e.metaKey||(!full()&&!e.shiftKey&&Math.abs(e.deltaX)<=Math.abs(e.deltaY)))return;
      e.preventDefault();
      const factor=e.deltaMode===1?18:e.deltaMode===2?height:1;
      const horizontal=(e.shiftKey?e.deltaY||e.deltaX:e.deltaX)*factor/dx;
      const vertical=e.shiftKey?0:e.deltaY*factor/dy;
      go((goal?.x??x)+horizontal,(goal?.y??y)+vertical);
    }
    on(field,'wheel',wheel,{passive:false});
    on(field,'pointerdown',e=>{
      if(e.button!==0||!e.isPrimary)return;
      suppress=false;goal=null;vx=vy=0;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,moved:false};
    });
    on(field,'pointermove',e=>{
      if(!e.isPrimary)return;
      const rect=field.getBoundingClientRect();
      pointer={u:e.clientX-rect.left,v:e.clientY-rect.top};
      pulse=motionOff()?0:1;
      const tail=trail[trail.length-1];
      if(pulse && (!tail || Math.hypot(pointer.u-tail.u,pointer.v-tail.v)>50)){
        trail.push({...pointer,strength:.65});
        if(trail.length>4)trail.shift();
      }
      if(!drag){
        hover=e.pointerType==='touch'?null:e.target.closest('.atlas-tile')?.dataset.key||null;
        request();return;
      }
      if(drag.id!==e.pointerId)return;
      const mx=e.clientX-drag.x,my=e.clientY-drag.y;
      if(!drag.moved){
        if(Math.hypot(mx,my)<6)return;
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
      hover=null;request();
    });
    function release(e) {
      if(!drag||drag.id!==e.pointerId)return;
      if(e.type==='pointercancel'||e.timeStamp-drag.time>75||motionOff())vx=vy=0;
      drag=null;field.classList.remove('moving');request();
    }
    on(window,'pointerup',release);on(window,'pointercancel',release);
    on(field,'pointerleave',()=>{if(!drag){hover=pointer=null;request();}});
    on(root,'click',e=>{
      const link=e.target.closest('a');
      if(link){
        if(suppress&&e.detail&&link.matches('.atlas-tile')){e.preventDefault();suppress=false;return;}
        if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
          const key=link.dataset.key||selected;
          if(key)[state.x,state.y]=key.split(',').map(Number);
          state.last=link.hash;
        }
        return;
      }
      const button=e.target.closest('button');
      if(!button)return;
      if(button.dataset.pool){showPool(button.dataset.pool);return;}
      switch(button.dataset.atlas) {
        case 'prev':step(-1,0);break;
        case 'next':step(1,0);break;
        case 'reset':showPool(state.kind);break;
        case 'expand':toggle();break;
      }
    });
    on(field,'keydown',e=>{
      const delta={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1]}[e.key];
      if(delta){e.preventDefault();step(...delta);}
      if(e.key==='Enter'&&selected){e.preventDefault();label.click();}
    });
    on(document,'keydown',e=>{if(full()&&e.key==='Escape'){toggle();expand.focus({preventScroll:true});}});
    const observer=new ResizeObserver(resize);
    const visibility=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible)request();else{cancelAnimationFrame(raf);raf=0;}
    });
    root.hidden=false;state.last=null;
    showPool(state.kind,false);resize();
    observer.observe(field);observer.observe(masthead);visibility.observe(root);
    return ()=>{
      if(!state.last){state.x=x;state.y=y;}
      if(full())toggle();
      masthead.classList.remove('atlas-top');
      masthead.style.removeProperty('--paper-cover');
      ac.abort();observer.disconnect();visibility.disconnect();cancelAnimationFrame(raf);
    };
  }
  return {mount,fromAtlas:hash=>state.last===hash};
})();
