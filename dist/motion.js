(() => {
  "use strict";
  const track = document.querySelector("#studio");
  const sticky = track.querySelector(".studio-sticky");
  const stage = track.querySelector(".orbit-stage");
  const world = stage.querySelector(".orbit-world");
  const rig = world.querySelector(".shoe-rig");
  const shoe = rig.querySelector("img");
  const caption = track.querySelector(".orbit-caption");
  const atmosphere = track.querySelector(".studio-atmosphere");
  const grain = document.querySelector(".arrival-grain");
  const ctx = grain.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 720px)");
  const portrait = matchMedia("(max-aspect-ratio: 4/5)");
  const bar = document.querySelector(".topbar");
  const menu = bar.querySelector(".menu-button");
  const menuPanel = bar.querySelector(".mobile-nav");
  const navLinks = [...bar.querySelectorAll("nav a")];
  const hero = document.querySelector(".hero");
  const catalog = document.querySelector("#catalog");
  const footer = document.querySelector(".page-footer");
  const clamp = (n, a=0, b=1) => Math.min(b, Math.max(a,n));
  const mix = (a,b,p) => a + (b-a)*p;
  const ease = (a,b,n) => {const p=clamp((n-a)/(b-a)); return p*p*(3-2*p)};
  const mod1 = n => n-Math.floor(n);
  const shots = [
    ["upper","Шнуровка"], ["on-foot","На ноге"], ["air","Окно Air"],
    ["sole","Протектор"], ["sock","Посадка"], ["heel","Пятка"], ["pair","Силуэт"]
  ];
  const planes = shots.map(([file,label]) => {
    const plane = document.createElement("div");
    plane.className="helix-plane"; plane.setAttribute("aria-hidden","true");
    const holder=document.createElement("div"); holder.className="film-frame";
    const photo=document.createElement("img");
    photo.src="assets/studio/"+file+".webp"; photo.alt=""; photo.draggable=false; photo.loading="lazy";
    holder.append(photo); plane.append(holder); world.append(plane);
    return {plane,label};
  });
  const sample = atob(window.airMaxGrain || "");
  const points = [];
  for (let i=0; i<sample.length; i+=4) {
    const seed=i/4+1;
    const noise = n => mod1(Math.sin(seed*n)*43758.5453);
    points.push({
      x:sample.charCodeAt(i)/255-.5, y:sample.charCodeAt(i+1)/255-.5,
      angle:noise(14.22)*Math.PI*2, spread:Math.sqrt(noise(71.43)), z:noise(6.29)-.5,
      lum:sample.charCodeAt(i+2), red:sample.charCodeAt(i+3)>0,
      radius:.65+Math.pow(noise(25.77),1.4)*2.1
    });
  }
  const colors = ["#9aa7ae","#bac6cb","#dde4e5","#faf7ed","#e97c68"];
  let dims, frame=0, lastTime=0, position=0, target=0, manual=0, manualTarget=0;
  let entry=0, manualGallery=false, previousCaption="", drag=null, lastY=scrollY, navOrigin=scrollY;
  let navDirection=0, geometryDirty=true, measuredScroll=true, shownSection="";
  const count = () => narrow.matches ? 5 : 7;

  function measure() {
    const h=sticky.clientHeight || innerHeight, w=stage.clientWidth;
    const y=scrollY;
    dims={
      w,h, top:track.getBoundingClientRect().top+y, length:track.offsetHeight,
      catalogTop:catalog.getBoundingClientRect().top+y, footerTop:footer.getBoundingClientRect().top+y,
      shoeW:shoe.offsetWidth, heroH:hero.offsetHeight, bar:bar.offsetHeight
    };
    stage.style.perspective=Math.round(clamp(w*1.02,610,1550))+"px";
    const density=Math.min(window.devicePixelRatio || 1,1.4,1900/Math.max(1,w));
    grain.width=Math.max(1,Math.round(w*density));
    grain.height=Math.max(1,Math.round(innerHeight*density));
    if(ctx) ctx.setTransform(grain.width/w,0,0,grain.height/innerHeight,0,0);
    geometryDirty=false;
  }
  function setMenu(open,restore=false) {
    menu.setAttribute("aria-expanded",String(open)); menu.setAttribute("aria-label",open ? "Закрыть меню" : "Открыть меню");
    menuPanel.hidden=!open;
    menu.querySelector("use").setAttribute("href",open ? "#close-icon" : "#menu-icon");
    if(open) bar.classList.remove("is-away");
    if(restore) menu.focus({preventScroll:true});
  }
  function updateNav(y) {
    const line=y+dims.bar*.48;
    const lightSurface=line>=dims.catalogTop && line<dims.footerTop;
    bar.dataset.tone=lightSurface ? "ink" : "light";
    const current=y+dims.h*.4>=dims.catalogTop ? "catalog" : y+dims.h*.4>=dims.top ? "studio" : "campaign";
    if(current!==shownSection){
      navLinks.forEach(link=>{
        if(link.hash==="#"+current) link.setAttribute("aria-current","location");
        else link.removeAttribute("aria-current");
      });
      shownSection=current;
    }
    const change=y-lastY, direction=Math.sign(change);
    if(direction && direction!==navDirection) {navDirection=direction; navOrigin=lastY}
    const crossingHero = !reduced.matches && y>dims.heroH*.16 && y<dims.top-dims.bar*.85;
    if(crossingHero && menuPanel.hidden) bar.classList.add("is-away");
    else if(!lightSurface || !menuPanel.hidden || direction<0 && navOrigin-y>8) bar.classList.remove("is-away");
    else if(direction>0 && y-navOrigin>54 && y>dims.catalogTop+dims.bar) bar.classList.add("is-away");
    lastY=y;
  }
  menu.addEventListener("click",()=>setMenu(menuPanel.hidden));
  menuPanel.addEventListener("click",e=>{if(e.target.closest("a")) setMenu(false,true)});
  document.addEventListener("pointerdown",e=>{if(!menuPanel.hidden && !bar.contains(e.target)) setMenu(false)});
  document.addEventListener("keydown",e=>{if(e.key==="Escape" && !menuPanel.hidden) setMenu(false,true)});
  bar.addEventListener("focusin",()=>bar.classList.remove("is-away"));

  function drawArrival(t, angle, scale, solid) {
    const active=ctx && points.length && !reduced.matches && t>.24 && t<1.16;
    if(!active) {if(!grain.hidden) grain.hidden=true; return}
    grain.hidden=false;
    const {w,h,top,length,shoeW,heroH}=dims;
    const landing=ease(.33,1.10,t);
    // Departure follows the photographed shoe. Arrival is relative to the actual sticky viewport.
    const anchorX=w*(portrait.matches ? .59 : .76);
    const anchorY=heroH*(portrait.matches ? .39 : .70)-scrollY;
    const mountTop=Math.min(Math.max(0,top-scrollY),top+length-h-scrollY);
    const cx=mix(anchorX,w*.5,landing), cy=mix(anchorY,mountTop+h*.52,landing);
    const arrivalAngle=angle*Math.PI/180;
    const spin=(1-landing)*2.64+arrivalAngle;
    const bank=(-5+(1-landing)*16)*Math.PI/180;
    const disperse=Math.sin(Math.PI*ease(.24,1.11,t));
    const cloud=Math.min(w*.19,h*.315)*disperse;
    const size=shoeW*mix(.18,scale,landing);
    ctx.clearRect(0,0,w,innerHeight);
    const alpha=ease(.24,.47,t)*(1-solid);
    ctx.globalAlpha=alpha*.98;
    const stride=narrow.matches ? 2 : 1;
    for(let j=0;j<points.length;j+=stride) {
      const p=points[j];
      const sx=p.x*size*Math.cos(spin)+p.z*size*.28*Math.sin(spin);
      const sy=p.y*size*840/1170;
      const angleInCloud=p.angle+spin*.85+p.z*disperse;
      const px=cx+sx*Math.cos(bank)-sy*Math.sin(bank)+Math.cos(angleInCloud)*cloud*p.spread;
      const py=cy+sx*Math.sin(bank)+sy*Math.cos(bank)+Math.sin(angleInCloud)*cloud*p.spread*.88;
      const dot=p.radius*(narrow.matches ? 1 : 1.16)*(1+.34*disperse);
      ctx.fillStyle=colors[p.red ? 4 : Math.min(3,Math.floor(p.lum/66))];
      if(dot>2.5) {ctx.beginPath(); ctx.arc(px,py,dot*.56,0,Math.PI*2); ctx.fill()}
      else ctx.fillRect(px,py,dot,dot);
    }
    ctx.globalAlpha=1;
  }
  function renderScene(t) {
    const {w,h,length}=dims;
    const total=count();
    const scrollPart=(t-1)/Math.max(.55,length/h-1);
    const motion=reduced.matches ? .49 : scrollPart;
    atmosphere.style.transform="rotate("+((clamp(motion,0,1)-.5)*2.6).toFixed(2)+"deg) scale(1.05)";
    const landed=reduced.matches ? 1 : ease(.88,1.15,t);
    const yaw=reduced.matches ? 3 : mix(-2,24,clamp(motion*.82));
    const scale=reduced.matches ? 1 : mix(1.04,.91,ease(0,1.12,motion));
    rig.style.transform="rotateY("+yaw.toFixed(2)+"deg) rotateZ(-5deg) scale("+scale.toFixed(4)+")";
    rig.style.opacity=landed.toFixed(3);
    drawArrival(t,yaw,scale,landed);

    const flow=motion*.74+manual+.20;
    const radius=Math.min(w*(narrow.matches ? .407 : .32),h*(narrow.matches ? .58 : .56));
    const rise=Math.min(h*.78,w*(narrow.matches ? 1.11 : .68));
    let front=-Infinity, description="Детали модели";
    planes.forEach(({plane,label},i)=>{
      if(i>=total) {plane.hidden=true; return}
      const u=mod1(i/total+flow);
      const turn=-Math.PI/4-3*Math.PI*u;
      const r=radius*(1-.1*u);
      const x=Math.cos(turn)*r, y=(.5-u)*rise, z=Math.sin(turn)*r*.49;
      const tangent=Math.atan2(.49*Math.cos(turn),Math.sin(turn))*180/Math.PI;
      let reveal=ease(.04+i/total*.20,.17+i/total*.20,motion);
      if(manualGallery) reveal=Math.max(reveal,ease(.97,1.17,t));
      if(reduced.matches) reveal=1;
      const life=ease(0,.12,u)*(1-ease(.845,1,u));
      const visibility=reveal*life;
      plane.hidden=visibility<.001;
      if(plane.hidden) return;
      plane.style.opacity=visibility.toFixed(3);
      plane.style.setProperty("--shade",((1-Math.sin(turn))*.14).toFixed(3));
      plane.style.transform="translate3d("+x.toFixed(2)+"px,"+y.toFixed(2)+"px,"+z.toFixed(2)+"px) rotateY("+tangent.toFixed(2)+"deg) scale("+(visibility*.24+.76).toFixed(4)+")";
      if(visibility>.56 && z>front) {front=z; description=label}
    });
    if(previousCaption!==description){caption.textContent=description;previousCaption=description}
  }
  function tick(now) {
    frame=0;
    if(document.hidden) {lastTime=0;return}
    if(geometryDirty) {measure(); measuredScroll=true}
    if(measuredScroll) {
      const y=scrollY;
      target=clamp(1+(y-dims.top)/dims.h,-.3,2.8);
      updateNav(y);
      if(target<.4) manualGallery=false;
      measuredScroll=false;
    }
    const dt=Math.min(.08,(now-(lastTime || now-16))/1000); lastTime=now;
    const blend=reduced.matches ? 1 : 1-Math.exp(-dt/.142);
    position+= (target-position)*blend; manual+=(manualTarget-manual)*blend;
    const settled=Math.abs(target-position)<.00025 && Math.abs(manualTarget-manual)<.00025;
    if(settled) {position=target; manual=manualTarget}
    const inRange=target>.12 && target<2.7;
    if(inRange || entry || reduced.matches) renderScene(position);
    else if(!grain.hidden) grain.hidden=true;
    entry=inRange;
    if(!settled) frame=requestAnimationFrame(tick); else lastTime=0;
  }
  function queue() {if(!frame && !document.hidden) frame=requestAnimationFrame(tick)}
  function resize() {geometryDirty=true; queue()}
  function scroll() {measuredScroll=true; queue()}
  function nudge(sign) {manualGallery=true; manualTarget+=sign/count(); queue()}
  track.querySelector("[data-orbit-prev]").addEventListener("click",()=>nudge(-1));
  track.querySelector("[data-orbit-next]").addEventListener("click",()=>nudge(1));
  stage.addEventListener("keydown",e=>{
    if(e.key!=="ArrowRight" && e.key!=="ArrowLeft") return;
    e.preventDefault(); nudge(e.key==="ArrowRight" ? 1 : -1);
  });
  stage.addEventListener("pointerdown",e=>{
    if(!e.isPrimary || e.button!==0) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,base:manualTarget,active:false};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove",e=>{
    if(!drag || e.pointerId!==drag.id) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(!drag.active && Math.abs(dy)>Math.abs(dx) && Math.abs(dy)>8) {drag=null; return}
    if(!drag.active && Math.abs(dx)<5) return;
    drag.active=true; manualGallery=true; stage.classList.add("dragging");
    manualTarget=drag.base-dx/(dims.w*.95); queue();
  });
  function endDrag(){drag=null; stage.classList.remove("dragging")}
  stage.addEventListener("lostpointercapture",endDrag);
  stage.addEventListener("pointercancel",endDrag);
  window.addEventListener("scroll",scroll,{passive:true});
  window.addEventListener("resize",resize,{passive:true});
  new ResizeObserver(resize).observe(document.body);
  narrow.addEventListener("change",()=>{if(!narrow.matches) setMenu(false); resize()});
  reduced.addEventListener("change",resize);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;lastTime=0}else resize()});
  measure(); position=clamp(1+(scrollY-dims.top)/dims.h,-.3,2.8); renderScene(position); queue();

  const detailTabs=[...document.querySelectorAll("[data-detail]")];
  const panel=document.querySelector("#detail-view");
  const plate=document.querySelector(".anatomy-plate");
  const detailText=[
    [panel.textContent.trim(),plate.getAttribute("aria-label")],
    ["В прозрачном окне под пяткой видна камера Max Air. Её окружает тёмная рельефная рама подошвы.","Прозрачное окно Max Air в боковой части пятки Air Max 90"],
    ["Резиновые выступы вафельной подошвы расходятся от пятки к носку. На крупном плане видны глубина и шаг рисунка.","Резиновый вафельный протектор Air Max 90 со стороны подошвы"]
  ];
  function selectDetail(i,focus=false){
    detailTabs.forEach((tab,k)=>{
      tab.setAttribute("aria-selected",String(k===i)); tab.tabIndex=k===i ? 0 : -1;
      plate.children[k].classList.toggle("selected",k===i);
    });
    panel.setAttribute("aria-labelledby",detailTabs[i].id); panel.firstElementChild.textContent=detailText[i][0];
    plate.setAttribute("aria-label",detailText[i][1]); if(focus) detailTabs[i].focus();
  }
  detailTabs.forEach((tab,i)=>{
    tab.addEventListener("click",()=>selectDetail(i));
    tab.addEventListener("keydown",e=>{
      const next={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key];
      if(next!==undefined){e.preventDefault();selectDetail(next,true)}
    });
  });
})();
