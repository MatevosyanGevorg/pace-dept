(() => {
  "use strict";
  const hero = document.querySelector(".hero");
  const canvas = hero.querySelector(".cover-light");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const portrait = matchMedia("(max-aspect-ratio: 4/5)");
  const pointer = {x: 0, y: 0, clientX: 0, clientY: 0};
  const glow = {x: 0, y: 0, radius: 0};
  let gain = 0, aim = 0;
  let width = 0, height = 0, last = 0, elapsed = 0, frame = 0, visible = true;

  // Only the Air Studio backdrop uses directional light.
  const studioBeam = document.createElement("canvas");
  studioBeam.width = 96; studioBeam.height = 240;
  const brush = studioBeam.getContext("2d");
  const pixels = brush.createImageData(studioBeam.width, studioBeam.height);
  for (let row = 0; row < studioBeam.height; row++) {
    const along = row / (studioBeam.height - 1);
    const spread = .08 + .29 * along;
    for (let col = 0; col < studioBeam.width; col++) {
      const across = (col / (studioBeam.width - 1) - .5) / spread;
      const k = 4 * (row * studioBeam.width + col);
      pixels.data[k] = 203; pixels.data[k+1] = 223; pixels.data[k+2] = 233;
      pixels.data[k+3] = Math.round(255 * Math.exp(-across*across*2.7) * Math.pow(1-along, 1.25));
    }
  }
  brush.putImageData(pixels, 0, 0);

  const atmosphere = document.querySelector(".studio-atmosphere");
  const atmosphereCtx = atmosphere.getContext("2d");
  function exposeStudio() {
    if (!atmosphereCtx) return;
    const w=atmosphere.clientWidth, h=atmosphere.clientHeight;
    if (!w || !h) return;
    const d=Math.min(1,1180/w);
    atmosphere.width=Math.round(w*d); atmosphere.height=Math.round(h*d);
    atmosphereCtx.setTransform(atmosphere.width/w,0,0,atmosphere.height/h,0,0);
    const mobile=w/h<.8, start=w*(mobile ? .98 : .89);
    const angle=mobile ? .35 : .60;
    const shafts=[
      [-.01,-.24,.47,.26], [.03,-.115,.22,.31], [0,-.05,.34,.40],
      [.015,.08,.22,.20], [-.018,.19,.66,.27], [-.014,.27,.19,.12]
    ];
    for (const [offset,slope,size,power] of shafts) {
      atmosphereCtx.save(); atmosphereCtx.translate(start+w*offset,-.23*h);
      atmosphereCtx.rotate(angle+slope); atmosphereCtx.globalAlpha=power;
      atmosphereCtx.drawImage(studioBeam,-w*size/2,0,w*size,h*1.55);
      atmosphereCtx.restore();
    }
  }
  new ResizeObserver(exposeStudio).observe(atmosphere);

  const spot = document.createElement("canvas");
  spot.width = spot.height = 256;
  const spotBrush = spot.getContext("2d");
  const spill = spotBrush.createRadialGradient(128,128,0,128,128,128);
  spill.addColorStop(0,"rgba(250,247,238,.43)");
  spill.addColorStop(.18,"rgba(243,244,238,.35)");
  spill.addColorStop(.45,"rgba(223,237,242,.18)");
  spill.addColorStop(.76,"rgba(204,224,235,.05)");
  spill.addColorStop(1,"rgba(204,224,235,0)");
  spotBrush.fillStyle = spill;
  spotBrush.fillRect(0,0,spot.width,spot.height);

  const speck = document.createElement("canvas");
  speck.width = speck.height = 24;
  const grainBrush = speck.getContext("2d");
  const falloff = grainBrush.createRadialGradient(12,12,0,12,12,12);
  falloff.addColorStop(0,"#fff");
  falloff.addColorStop(.27,"rgba(254,254,250,.97)");
  falloff.addColorStop(.50,"rgba(236,243,245,.64)");
  falloff.addColorStop(.74,"rgba(226,235,240,.14)");
  falloff.addColorStop(1,"rgba(226,235,240,0)");
  grainBrush.fillStyle = falloff;
  grainBrush.fillRect(0,0,24,24);

  const motes = [];
  let columns = 0, rows = 0, airHeight = 0;
  function distributeDust() {
    airHeight = height * (portrait.matches ? .64 : .81);
    const small = width <= 720;
    const spacing = small ? 47 : 69;
    const nextColumns = Math.min(34,Math.ceil(width/spacing));
    const nextRows = Math.min(15,Math.ceil(airHeight/spacing));
    if (columns === nextColumns && rows === nextRows) return;
    columns = nextColumns;
    rows = nextRows;
    motes.length = 0;
    // Jitter within cells keeps the air open and avoids clusters at small viewport sizes.
    for (let i=0; i<columns*rows; i++) {
      const sample = salt => {
        const seed = Math.sin((i+1)*37.719+salt*78.233)*43758.5453;
        return seed-Math.floor(seed);
      };
      const depth = sample(3);
      const speed = (15+22*depth)*(small ? .78 : 1);
      motes.push({
        x: (i%columns+.1+.8*sample(1))/columns,
        y: (Math.floor(i/columns)+.12+.76*sample(2))/rows,
        depth,
        phase: sample(4)*Math.PI*2,
        rate: .31+.30*sample(5),
        vx: speed*(.39+.52*sample(6)),
        vy: -speed*(.54+.34*sample(7)),
        radius: 1.6+2.65*depth*depth,
        offsetX: 0, offsetY: 0
      });
    }
  }

  function wrap(value,span) {
    return value - span*Math.floor(value/span);
  }

  function drawDust(dt) {
    const reach = Math.min(184,Math.max(96,width*.14));
    const reachSquared = reach*reach;
    const glowRadiusSquared = glow.radius*glow.radius;
    const approach = 1-Math.exp(-dt/.13), release = 1-Math.exp(-dt/.58);
    const margin = 32, spanX = width+2*margin, spanY = airHeight+2*margin;
    for (const mote of motes) {
      const wave = elapsed*mote.rate+mote.phase;
      const drift = 5+10*mote.depth;
      const baseX = wrap(mote.x*spanX + elapsed*mote.vx + drift*Math.sin(wave),spanX)-margin;
      const baseY = wrap(mote.y*spanY + elapsed*mote.vy + drift*.8*Math.cos(.73*wave+mote.phase),spanY)-margin;
      const edge = Math.min(1,(baseX+margin)/margin,(width+margin-baseX)/margin,
        (baseY+margin)/margin,(airHeight+margin-baseY)/(margin*1.65));
      const dx = baseX-pointer.x, dy = baseY-pointer.y;
      const squared = dx*dx+dy*dy;
      let pushX = 0, pushY = 0, strength = 0;
      if (aim && squared < reachSquared) {
        strength = (1-squared/reachSquared)**2;
        const distance = Math.sqrt(squared);
        const force = (24+35*mote.depth)*strength/(distance+9);
        // A little cross-current bends the path as the pointer passes through.
        pushX = (dx-.22*dy+8*Math.cos(mote.phase))*force;
        pushY = (dy+.22*dx+8*Math.sin(mote.phase))*force;
      }
      const damping = strength ? approach : release;
      mote.offsetX += (pushX-mote.offsetX)*damping;
      mote.offsetY += (pushY-mote.offsetY)*damping;
      const px = baseX+mote.offsetX, py = baseY+mote.offsetY;
      const gx = px-glow.x, gy = py-glow.y;
      const proximity = Math.max(0,1-(gx*gx+gy*gy)/glowRadiusSquared);
      const glint = gain*proximity*proximity;
      const intensity = .35+.37*mote.depth+.31*glint+.13*strength;
      ctx.globalAlpha = Math.min(.96,intensity)*edge*(.89+.11*Math.sin(.82*wave+mote.phase));
      const radius = mote.radius*(1+.11*strength+.13*glint);
      ctx.drawImage(speck,px-radius,py-radius,radius*2,radius*2);
    }
    ctx.globalAlpha = 1;
  }
  function resize() {
    const r = hero.getBoundingClientRect();
    width = r.width; height = r.height;
    if (!width || !height) return;
    const density = Math.min(1.35, window.devicePixelRatio || 1, 1500/Math.max(width,1));
    canvas.width = Math.max(1, Math.round(width*density));
    canvas.height = Math.max(1, Math.round(height*density));
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    glow.radius = Math.min(178,Math.max(74,Math.min(width,height)*.19));
    distributeDust();
    if (aim) locatePointer(r,true);
    start();
  }
  function drawGlow(dt) {
    if (aim) {
      const dx = pointer.x-glow.x, dy = pointer.y-glow.y;
      // Ease small movements and keep the pointer inside the glow after a fast sweep.
      const lag = Math.min(Math.exp(-dt/.045),glow.radius*.18/Math.max(1,Math.hypot(dx,dy)));
      glow.x = pointer.x-dx*lag;
      glow.y = pointer.y-dy*lag;
    }
    const radius = glow.radius;
    ctx.globalAlpha = gain;
    ctx.drawImage(spot,glow.x-radius,glow.y-radius,radius*2,radius*2);
    ctx.globalAlpha = 1;
  }

  function paint(now) {
    frame = 0;
    if (document.hidden || !visible) {last = 0; return}
    const still = reduced.matches;
    const dt = still ? 0 : Math.min(.065,(now-(last || now-16))/1000);
    last = still ? 0 : now;
    elapsed += dt;
    if (still) {
      aim=0; gain=0;
      for (const mote of motes) {mote.offsetX=0; mote.offsetY=0}
    } else {
      gain += (aim-gain)*(1-Math.exp(-dt/(aim ? .10 : .25)));
    }
    ctx.clearRect(0,0,width,height);
    if (gain>.002) drawGlow(dt);
    drawDust(dt);
    if (!still) frame = requestAnimationFrame(paint);
  }
  function start() {
    if (!frame && visible && !document.hidden && width && height) frame = requestAnimationFrame(paint);
  }
  function stop() {cancelAnimationFrame(frame); frame=0; last=0}
  function locatePointer(r,snapToPointer=false) {
    if (!r.width || !r.height || pointer.clientX<r.left || pointer.clientX>r.right ||
        pointer.clientY<r.top || pointer.clientY>r.bottom) {settle(); return}
    pointer.x = pointer.clientX-r.left;
    pointer.y = pointer.clientY-r.top;
    if (snapToPointer) {glow.x=pointer.x; glow.y=pointer.y}
  }
  function steer(e) {
    if (reduced.matches || !e.isPrimary) return;
    const entering = !aim;
    pointer.clientX=e.clientX; pointer.clientY=e.clientY;
    aim=1; locatePointer(hero.getBoundingClientRect(),entering);
    if (entering) gain=0;
    if (e.type==="pointerdown") gain=Math.max(gain,.22);
    start();
  }
  function settle() {aim=0}
  hero.addEventListener("pointerenter",steer,{passive:true});
  hero.addEventListener("pointermove",steer,{passive:true});
  hero.addEventListener("pointerdown",steer,{passive:true});
  hero.addEventListener("pointerleave",settle,{passive:true});
  hero.addEventListener("pointerup",e => {if(e.pointerType!=="mouse") settle()},{passive:true});
  hero.addEventListener("pointercancel",settle,{passive:true});
  window.addEventListener("blur",settle);
  window.addEventListener("scroll",()=>{if (aim) locatePointer(hero.getBoundingClientRect(),true)},{passive:true});
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => {visible=entry.isIntersecting; if(visible) start(); else stop()}).observe(hero);
  document.addEventListener("visibilitychange",() => document.hidden ? stop() : start());
  reduced.addEventListener("change",()=>{stop(); start()});
  resize();
})();
