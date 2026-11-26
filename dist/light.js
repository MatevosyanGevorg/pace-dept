(() => {
  "use strict";
  const hero = document.querySelector(".hero");
  const canvas = hero.querySelector(".cover-light");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const portrait = matchMedia("(max-aspect-ratio: 4/5)");
  const pointer = {x: .63, y: .45};
  let x = pointer.x, y = pointer.y, gain = 0, aim = 0;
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
  const motes = Array.from({length: 39}, (_, i) => ({
    along: ((i * .618034 + .07) % 1),
    across: Math.sin(i * 13.7) * .35,
    rate: .35 + ((i * 17) % 11)/18,
    size: .38 + ((i * 7) % 9)/12
  }));
  function resize() {
    const r = hero.getBoundingClientRect();
    width = r.width; height = r.height;
    if (!width || !height) return;
    const density = Math.min(1.35, window.devicePixelRatio || 1, 1500/Math.max(width,1));
    canvas.width = Math.max(1, Math.round(width*density));
    canvas.height = Math.max(1, Math.round(height*density));
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    start();
  }
  function shaft(origin, tilt, breadth, alpha) {
    ctx.save();
    ctx.translate(origin, -.12 * height);
    ctx.rotate(tilt);
    ctx.globalAlpha = alpha;
    ctx.drawImage(beam, -breadth / 2, 0, breadth, height*1.47);
    ctx.restore();
  }
  function paint(now) {
    frame = 0;
    if (document.hidden || !visible || reduced.matches) {last = 0; return}
    const dt = Math.min(.065, (now-(last || now-16))/1000);
    last = now; elapsed += dt;
    const blend = 1-Math.exp(-dt/.19);
    x += (pointer.x-x)*blend; y += (pointer.y-y)*blend;
    gain += (aim-gain)*(1-Math.exp(-dt/.34));
    const vertical = portrait.matches;
    const origin = width*(vertical ? .96 : .988);
    const tilt = (vertical ? .35 : .69) + (x-.63)*.40 + (y-.45)*.12;
    const breath = .011*Math.sin(elapsed*.30);
    ctx.clearRect(0,0,width,height);
    shaft(origin + width*.014, tilt-.115+breath, width*.153, .19+gain*.16);
    shaft(origin, tilt+breath, width*.36, .32+gain*.24);
    shaft(origin - width*.033, tilt+.16+breath, width*.20, .17+gain*.18);
    shaft(origin + width*.021, tilt+.28+(y-.45)*.24, width*.49, .04+gain*.23);
    ctx.fillStyle = "#edf3f4";
    const length = height*1.09;
    for (const m of motes) {
      const v = .09 + ((m.along + elapsed*.016*m.rate)%1)*.86;
      const path = v*length;
      const cross = m.across*(.07+v*.50)*width;
      const mx = origin-Math.sin(tilt)*path+Math.cos(tilt)*cross;
      const my = -.12*height+Math.cos(tilt)*path+Math.sin(tilt)*cross;
      ctx.globalAlpha = (.12+.38*gain)*(1-Math.abs(2*v-1))*(.58+.38*Math.sin(elapsed*m.rate+m.along*17));
      ctx.beginPath(); ctx.arc(mx,my,m.size,0,Math.PI*2); ctx.fill();
    }
    // Skimming highlights are confined to the wet floor beneath the shoe.
    if (gain>.015) {
      ctx.save();
      ctx.translate(width*((vertical ? .52 : .73)+(x-.6)*.085),height*(vertical ? .51 : .825));
      ctx.scale(width*.17,height*.013);
      const glow=ctx.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,"rgba(205,219,225,.42)"); glow.addColorStop(.36,"rgba(180,204,216,.19)"); glow.addColorStop(1,"rgba(172,194,205,0)");
      ctx.globalAlpha = gain*.7; ctx.fillStyle=glow; ctx.fillRect(-1,-1,2,2); ctx.restore();
    }
    ctx.globalAlpha = 1;
    frame = requestAnimationFrame(paint);
  }
  function start() {
    if (!frame && visible && !document.hidden && !reduced.matches && width && height) frame = requestAnimationFrame(paint);
  }
  function stop() {cancelAnimationFrame(frame); frame=0; last=0}
  function steer(e) {
    const r=hero.getBoundingClientRect();
    pointer.x = Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
    pointer.y = Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
    aim = 1; start();
  }
  function settle() {pointer.x=.63; pointer.y=.45; aim=0}
  hero.addEventListener("pointermove",steer,{passive:true});
  hero.addEventListener("pointerdown",steer,{passive:true});
  hero.addEventListener("pointerleave",settle,{passive:true});
  hero.addEventListener("pointerup",e => {if(e.pointerType!=="mouse") settle()},{passive:true});
  hero.addEventListener("pointercancel",settle,{passive:true});
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => {visible=entry.isIntersecting; if(visible) start(); else stop()}).observe(hero);
  document.addEventListener("visibilitychange",() => document.hidden ? stop() : start());
  reduced.addEventListener("change",()=>{stop(); ctx.clearRect(0,0,width,height); start()});
  resize();
})();
