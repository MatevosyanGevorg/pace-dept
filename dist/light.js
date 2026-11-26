(() => {
  "use strict";
  const hero = document.querySelector(".hero");
  const canvas = hero.querySelector(".cover-light");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const portrait = matchMedia("(max-aspect-ratio: 4/5)");
  const pointer = {x: .63, y: .45, clientX: 0, clientY: 0};
  let gain = 0, aim = 0;
  let width = 0, height = 0, last = 0, elapsed = 0, frame = 0, visible = true;

  // The cross-section widens and loses energy along the length of a single shaft.
  const beam = document.createElement("canvas");
  beam.width = 96; beam.height = 240;
  const brush = beam.getContext("2d");
  const pixels = brush.createImageData(beam.width, beam.height);
  for (let row = 0; row < beam.height; row++) {
    const along = row / (beam.height - 1);
    const spread = .08 + .29 * along;
    for (let col = 0; col < beam.width; col++) {
      const across = (col / (beam.width - 1) - .5) / spread;
      const k = 4 * (row * beam.width + col);
      pixels.data[k] = 203; pixels.data[k+1] = 223; pixels.data[k+2] = 233;
      pixels.data[k+3] = Math.round(255 * Math.exp(-across*across*2.7) * Math.pow(1-along, 1.25));
    }
  }
  brush.putImageData(pixels, 0, 0);

  // Keep light through the length of the aimed shaft, then taper it at the hit.
  const aimedBeam = document.createElement("canvas");
  aimedBeam.width = beam.width;
  aimedBeam.height = beam.height;
  const aimedBrush = aimedBeam.getContext("2d");
  aimedBrush.drawImage(beam,0,0,beam.width,beam.height*.58,0,0,aimedBeam.width,aimedBeam.height);
  const tip = aimedBrush.createLinearGradient(0,0,0,aimedBeam.height);
  tip.addColorStop(0,"#fff"); tip.addColorStop(.76,"#fff"); tip.addColorStop(1,"transparent");
  aimedBrush.globalCompositeOperation = "destination-in";
  aimedBrush.fillStyle = tip;
  aimedBrush.fillRect(0,0,aimedBeam.width,aimedBeam.height);

  const spot = document.createElement("canvas");
  spot.width = spot.height = 256;
  const spotBrush = spot.getContext("2d");
  const spill = spotBrush.createRadialGradient(128,128,0,128,128,128);
  spill.addColorStop(0,"rgba(255,249,236,.54)");
  spill.addColorStop(.16,"rgba(246,246,238,.40)");
  spill.addColorStop(.43,"rgba(223,237,242,.22)");
  spill.addColorStop(.76,"rgba(204,224,235,.06)");
  spill.addColorStop(1,"rgba(204,224,235,0)");
  spotBrush.fillStyle = spill;
  spotBrush.fillRect(0,0,spot.width,spot.height);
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
      atmosphereCtx.drawImage(beam,-w*size/2,0,w*size,h*1.55);
      atmosphereCtx.restore();
    }
  }
  new ResizeObserver(exposeStudio).observe(atmosphere);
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

  function drawDust(dt,origin,tilt,ray) {
    const reach = Math.min(184,Math.max(96,width*.14));
    const reachSquared = reach*reach;
    const cursorX = pointer.x*width, cursorY = pointer.y*height;
    const approach = 1-Math.exp(-dt/.13), release = 1-Math.exp(-dt/.58);
    const slope = Math.tan(tilt);
    const margin = 32, spanX = width+2*margin, spanY = airHeight+2*margin;
    for (const mote of motes) {
      const wave = elapsed*mote.rate+mote.phase;
      const drift = 5+10*mote.depth;
      const baseX = wrap(mote.x*spanX + elapsed*mote.vx + drift*Math.sin(wave),spanX)-margin;
      const baseY = wrap(mote.y*spanY + elapsed*mote.vy + drift*.8*Math.cos(.73*wave+mote.phase),spanY)-margin;
      const edge = Math.min(1,(baseX+margin)/margin,(width+margin-baseX)/margin,
        (baseY+margin)/margin,(airHeight+margin-baseY)/(margin*1.65));
      const dx = baseX-cursorX, dy = baseY-cursorY;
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
      const beamX = origin-slope*(py+.12*height);
      const beamDistance = (px-beamX)/(width*.15+32);
      const light = 1/(1+beamDistance*beamDistance);
      let glint = 0;
      if (ray) {
        const rx = px-ray.fromX, ry = py-ray.fromY;
        const along = Math.max(0,Math.min(1,(rx*ray.dx+ry*ray.dy)*ray.invLengthSquared));
        const acrossX = rx-along*ray.dx, acrossY = ry-along*ray.dy;
        const spread = 14+along*ray.radius*.56;
        glint = gain/(1+(acrossX*acrossX+acrossY*acrossY)/(spread*spread))**2;
      }
      const intensity = .27+.36*mote.depth+.21*light+.31*glint+.13*strength;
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
    distributeDust();
    if (aim) locatePointer(r);
    start();
  }
  function shaft(origin, tilt, breadth, alpha, length=height*1.47, texture=beam) {
    ctx.save();
    ctx.translate(origin, -.12 * height);
    ctx.rotate(tilt);
    ctx.globalAlpha = alpha;
    ctx.drawImage(texture,-breadth/2,0,breadth,length);
    ctx.restore();
  }

  function aimLight(fromX) {
    const fromY = -.12*height;
    const hitX = pointer.x*width, hitY = pointer.y*height;
    const dx = hitX-fromX, dy = hitY-fromY;
    const distance = Math.hypot(dx,dy);
    const radius = Math.min(178,Math.max(74,Math.min(width,height)*.19));
    const tilt = Math.atan2(-dx,dy);
    const breadth = Math.min(radius*3.5,Math.max(98,distance*.58));
    const length = distance+Math.min(radius*.57,distance*.24);
    shaft(fromX,tilt,breadth,.56*gain,length,aimedBeam);
    shaft(fromX,tilt,breadth*.38,.18*gain,length,aimedBeam);

    // The diffuse reflection gets flatter on the floor. Its centre is always the pointer.
    const floorLine = portrait.matches ? .52 : .76;
    const floor = Math.max(0,Math.min(1,(pointer.y-floorLine)/.21));
    const halfHeight = radius*(.86-.4*floor);
    ctx.globalAlpha = gain;
    ctx.drawImage(spot,hitX-radius,hitY-halfHeight,radius*2,halfHeight*2);
    ctx.globalAlpha = 1;
    return {fromX,fromY,dx,dy,radius,invLengthSquared:1/(distance*distance)};
  }

  function paint(now) {
    frame = 0;
    if (document.hidden || !visible) {last = 0; return}
    const still = reduced.matches;
    const dt = still ? 0 : Math.min(.065,(now-(last || now-16))/1000);
    last = still ? 0 : now;
    elapsed += dt;
    gain += (aim-gain)*(1-Math.exp(-dt/(aim ? .10 : .25)));
    const vertical = portrait.matches;
    const origin = width*(vertical ? .96 : .988);
    const tilt = (vertical ? .35 : .69) + .011*Math.sin(elapsed*.30);
    const ambient = 1-.52*gain;
    ctx.clearRect(0,0,width,height);
    shaft(origin+width*.014,tilt-.115,width*.153,.19*ambient);
    shaft(origin,tilt,width*.36,.32*ambient);
    shaft(origin-width*.033,tilt+.16,width*.20,.17*ambient);
    const ray = gain>.002 ? aimLight(origin) : null;
    drawDust(dt,origin,tilt,ray);
    if (!still) frame = requestAnimationFrame(paint);
  }
  function start() {
    if (!frame && visible && !document.hidden && width && height) frame = requestAnimationFrame(paint);
  }
  function stop() {cancelAnimationFrame(frame); frame=0; last=0}
  function locatePointer(r) {
    if (!r.width || !r.height || pointer.clientX<r.left || pointer.clientX>r.right ||
        pointer.clientY<r.top || pointer.clientY>r.bottom) {settle(); return}
    pointer.x = (pointer.clientX-r.left)/r.width;
    pointer.y = (pointer.clientY-r.top)/r.height;
  }
  function steer(e) {
    if (reduced.matches || !e.isPrimary) return;
    pointer.clientX=e.clientX; pointer.clientY=e.clientY;
    aim=1; locatePointer(hero.getBoundingClientRect());
    if (e.type==="pointerdown") gain=Math.max(gain,.45);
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
  window.addEventListener("scroll",()=>{if (aim) locatePointer(hero.getBoundingClientRect())},{passive:true});
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => {visible=entry.isIntersecting; if(visible) start(); else stop()}).observe(hero);
  document.addEventListener("visibilitychange",() => document.hidden ? stop() : start());
  reduced.addEventListener("change",()=>{
    stop(); settle(); gain=0;
    for (const mote of motes) {mote.offsetX=0; mote.offsetY=0}
    start();
  });
  resize();
})();
