(() => {
  "use strict";
  const hero = document.querySelector(".hero");
  const frames = [...hero.querySelectorAll(".hero-frame")];
  const tabs = [...hero.querySelectorAll("[data-chapter]")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const catalog = window.CATALOG || [];
  const chapters = [
    { title: ["AFTER", "HOURS"], line: "NIKE RUNNING", category: "running", text: "Ночной трек и беговые силуэты Nike в свете стадионных прожекторов.", file: "after-hours" },
    { title: ["HARD", "COURT"], line: "NIKE BASKETBALL", category: "basketball", text: "Синяя краска, жёсткие тени и баскетбольные пары для открытой площадки.", file: "hard-court" },
    { title: ["STREET", "LEVEL"], line: "NIKE SKATEBOARDING", category: "skate", text: "Шершавый бетон под эстакадой и низкие скейтовые силуэты Nike SB.", file: "street-level" }
  ];
  let chapter = 0;
  const number = value => String(value).padStart(2, "0");
  const wrap = (value, length) => ((value % length) + length) % length;
  const title = document.querySelector("#hero-title");
  function chooseChapter(index) {
    if (index === chapter) return;
    chapter = index;
    const scene = chapters[index];
    hero.dataset.scene = String(index);
    frames.forEach((frame, i) => frame.classList.toggle("current", i === index));
    tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", String(i === index)));
    title.innerHTML = "<span>" + scene.title[0] + "</span><span>" + scene.title[1] + "<i>.</i></span>";
    document.querySelector("#hero-discipline").textContent = scene.line;
    document.querySelector("#hero-description").textContent = scene.text;
    document.querySelector("#hero-no").textContent = number(index + 1);
    document.querySelector("#chapter-current").textContent = number(index + 1);
    document.querySelector("#hero-shop").dataset.filterLink = scene.category;
    trail.replaceChildren();
    if (!reduced.matches) title.animate([{ opacity:.3, transform:"translateY(8px) skewX(-7deg)" }, { opacity:1, transform:"skewX(-7deg)" }], { duration:390, easing:"ease-out" });
  }
  tabs.forEach((tab,i) => {
    tab.addEventListener("click", () => chooseChapter(i));
    tab.addEventListener("keydown", event => {
      if (!["ArrowLeft","ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const next = wrap(chapter + (event.key === "ArrowRight" ? 1 : -1), tabs.length);
      chooseChapter(next);
      tabs[next].focus();
    });
  });

  const trail = hero.querySelector(".contact-trail");
  let sequence = 0;
  let lastPrint = null;
  let lastPointer = null;
  let frameRequest = 0;
  let touchStart = null;
  function printAt(x, y) {
    const scene = chapters[chapter];
    const pair = catalog.find(product => product.category === scene.category);
    const images = pair?.variants[0].images || [];
    const print = document.createElement("div");
    const img = new Image();
    const photograph = sequence % 5 === 0 || !images.length;
    if (photograph) img.src = "assets/campaign/" + scene.file + ".webp";
    else if (sequence % 5 === 2) img.src = "assets/campaign/crew-detail.webp";
    else img.src = window.productThumbnail(images[sequence % images.length]);
    img.alt = "";
    print.className = "print" + (photograph ? " photograph" : "");
    print.style.left = x + "px";
    print.style.top = y + "px";
    print.append(img);
    if (trail.childElementCount >= 5) trail.firstElementChild.remove();
    trail.append(print);
    const tilt = [-11,8,-5,12,-8,5][sequence++ % 6];
    const angle = " rotate(" + tilt + "deg)";
    if (reduced.matches) {
      print.style.transform = "translate(-50%,-55%)" + angle;
      setTimeout(() => print.remove(), 700);
    } else {
      print.animate([
        { transform: "translate(-50%,-40%) scale(.68)" + angle, opacity:0 },
        { transform: "translate(-50%,-62%) scale(1)" + angle, opacity:1, offset:.2 },
        { transform: "translate(-50%,-69%) scale(1)" + angle, opacity:1, offset:.62 },
        { transform: "translate(-50%,-82%) scale(.94)" + angle, opacity:0 }
      ], { duration:880, easing:"cubic-bezier(.22,.61,.35,1)", fill:"forwards" }).finished.then(() => print.remove()).catch(() => print.remove());
    }
  }
  const onControl = target => target.closest("a,button,.hero-rail");
  hero.addEventListener("pointermove", event => {
    if (!fine.matches || reduced.matches || event.pointerType === "touch" || onControl(event.target)) return;
    const rect = hero.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    lastPointer = { x, y, width:rect.width, height:rect.height };
    if (!frameRequest) frameRequest = requestAnimationFrame(() => {
      frameRequest = 0;
      if (!lastPointer) return;
      const p = lastPointer;
      hero.style.setProperty("--media-x", ((p.x / p.width - .5) * 8).toFixed(1) + "px");
      hero.style.setProperty("--media-y", ((p.y / p.height - .5) * 6).toFixed(1) + "px");
      hero.style.setProperty("--light-x", p.x + "px");
      hero.style.setProperty("--light-y", p.y + "px");
      hero.classList.add("tracking");
    });
    const now = performance.now();
    if (!lastPrint || (Math.hypot(x - lastPrint.x, y - lastPrint.y) > 78 && now - lastPrint.time > 82)) {
      printAt(x,y);
      lastPrint = { x,y,time:now };
    }
  });
  hero.addEventListener("pointerleave", () => {
    lastPrint = lastPointer = null;
    hero.classList.remove("tracking");
    hero.style.setProperty("--media-x","0px");
    hero.style.setProperty("--media-y","0px");
  });
  hero.addEventListener("pointerdown", event => {
    if ((!fine.matches || reduced.matches || event.pointerType === "touch") && !onControl(event.target)) touchStart = [event.clientX,event.clientY];
  });
  hero.addEventListener("pointercancel", () => { touchStart = null; });
  hero.addEventListener("pointerup", event => {
    if (touchStart && Math.hypot(event.clientX - touchStart[0],event.clientY - touchStart[1]) < 12) {
      const rect = hero.getBoundingClientRect();
      printAt(event.clientX - rect.left,event.clientY - rect.top);
    }
    touchStart = null;
  });

  const track = document.querySelector(".studio-track");
  const stage = document.querySelector(".orbit-stage");
  const product = catalog.find(item => item.id === "air-max-90");
  const variant = product?.variants.find(item => item.id === "bright-crimson") || product?.variants[0];
  const shoe = stage.querySelector(".orbit-shoe");
  const gallery = variant ? [0,1,2,3,6,5].map(i => variant.images[i]).filter(Boolean) : [shoe.getAttribute("src")];
  const scenePictures = [gallery[1] || gallery[0],"assets/campaign/after-hours.webp",gallery[2] || gallery[0],"assets/campaign/street-level.webp",variant?.images[4] || gallery[0]];
  const tones = ["#ee6d4b","#e6e6dc","#b9c69e","#babdb1","#d0d6c7"];
  const cards = scenePictures.map((src,i) => {
    const card = document.createElement("div");
    card.className = "orbit-card" + (src.includes("campaign") ? " photo" : "");
    card.style.setProperty("--card-tone",tones[i]);
    const image = new Image();
    image.src = src.includes("/products/") ? window.productThumbnail(src) : src; image.alt = ""; image.loading = "lazy"; image.draggable = false;
    card.append(image);
    stage.querySelector(".orbit-cards").append(card);
    return card;
  });
  const meter = track.querySelector(".orbit-count");
  const prev = track.querySelector("[data-orbit-prev]"), next = track.querySelector("[data-orbit-next]");
  prev.disabled = next.disabled = gallery.length < 2;
  let stageWidth = 0, stageHeight = 0, rendered = 0, target = 0, adjustment = 0, scrollUnits = 0, tick = 0, activeAngle = -1;
  const compactStage = matchMedia("(max-width: 720px), (max-height: 540px)");
  const floatingShoe = document.querySelector(".transfer-shoe");
  const mini = document.querySelector(".transfer-mini img");
  function handOff(trackTop, pinTop) {
    const start = innerHeight * .79;
    const p = (start - trackTop) / Math.max(1,start - pinTop);
    if (compactStage.matches || reduced.matches || p <= 0 || p >= 1) {
      if (!floatingShoe.hidden) {
        floatingShoe.hidden = true; shoe.style.visibility = ""; mini.style.visibility = "";
      }
      return;
    }
    const source = mini.getBoundingClientRect(), destination = stage.getBoundingClientRect();
    if (!source.width || !destination.height) return;
    const ease = p*p*(3-2*p), mix = (a,b) => a + (b-a)*ease;
    const ratio = 1170 / 840;
    const width = mix(Math.min(source.width,source.height*ratio),Math.min(shoe.clientWidth,shoe.clientHeight*ratio));
    const x = mix(source.left + source.width/2,destination.left + destination.width/2);
    const y = mix(source.top + source.height/2,destination.top + destination.height*.51) - Math.sin(p*Math.PI)*innerHeight*.075;
    floatingShoe.hidden = false; mini.style.visibility = "hidden"; shoe.style.visibility = "hidden";
    floatingShoe.style.width = width.toFixed(1) + "px";
    floatingShoe.style.height = (width/ratio).toFixed(1) + "px";
    floatingShoe.style.left = x.toFixed(1) + "px";
    floatingShoe.style.top = y.toFixed(1) + "px";
    floatingShoe.style.transform = "translate(-50%,-50%) rotate(" + mix(-4,-8).toFixed(1) + "deg)";
  }
  function paintStudio() {
    tick = 0;
    const distance = target - rendered;
    rendered = reduced.matches || Math.abs(distance) < .003 ? target : rendered + distance * .14;
    const ringAngle = rendered / gallery.length * Math.PI * 2;
    const radiusX = stageWidth * (compactStage.matches ? .36 : .35);
    const radiusY = Math.min(stageHeight * .33,stageWidth * .13);
    cards.forEach((card,i) => {
      const theta = ringAngle + i * (Math.PI * 2 / cards.length) - .38;
      const x = Math.cos(theta) * radiusX;
      const y = Math.sin(theta) * radiusY - Math.cos(theta) * radiusY * .29;
      const depth = Math.sin(theta);
      const scale = (compactStage.matches ? .81 : .91) + depth * .15;
      card.style.transform = "translate(-50%,-50%) translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + (Math.cos(theta) * 12 + depth * 4).toFixed(1) + "deg) scale(" + scale.toFixed(3) + ")";
      card.style.zIndex = depth > .84 ? "3" : depth < 0 ? "0" : "1";
    });
    const index = wrap(Math.round(rendered),gallery.length);
    if (activeAngle !== index) {
      activeAngle = index;
      shoe.src = gallery[index];
      shoe.alt = "Nike Air Max 90 White / Bright Crimson, ракурс " + (index + 1);
      meter.textContent = number(index + 1) + " / " + number(gallery.length);
      if (!reduced.matches) shoe.animate([{ opacity:.47 },{ opacity:1 }],{ duration:215 });
    }
    shoe.style.transform = "translate(-50%,-50%) rotate(" + (-8 + Math.sin(ringAngle) * 4).toFixed(2) + "deg)";
    if (Math.abs(target-rendered) >= .003) tick = requestAnimationFrame(paintStudio);
  }
  function requestPaint() {
    target = scrollUnits + adjustment;
    if (!tick) tick = requestAnimationFrame(paintStudio);
  }
  function updateScroll() {
    const rect = track.getBoundingClientRect();
    const panel = track.firstElementChild;
    const top = parseFloat(getComputedStyle(panel).top) || 0;
    handOff(rect.top,top);
    const travel = Math.max(1, track.offsetHeight - panel.offsetHeight);
    const progress = Math.min(1, Math.max(0, (top - rect.top) / travel));
    const nextUnits = reduced.matches || compactStage.matches ? 0 : progress * (gallery.length - 1);
    if (nextUnits !== scrollUnits) { scrollUnits = nextUnits; requestPaint(); }
  }
  function step(direction) {
    adjustment = Math.round(target) + direction - scrollUnits;
    requestPaint();
  }
  prev.addEventListener("click",() => step(-1));
  next.addEventListener("click",() => step(1));
  stage.addEventListener("keydown",event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault(); step(event.key === "ArrowRight" ? 1 : -1);
  });
  let drag = null;
  stage.addEventListener("pointerdown",event => {
    if (event.button !== 0) return;
    drag = { id:event.pointerId, start:event.clientX, value:adjustment };
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("dragging");
  });
  stage.addEventListener("pointermove",event => {
    if (!drag || drag.id !== event.pointerId) return;
    adjustment = drag.value + (event.clientX - drag.start) / Math.max(60,stageWidth * .12);
    requestPaint();
  });
  function release(event) {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null; stage.classList.remove("dragging");
    adjustment = Math.round(target) - scrollUnits; requestPaint();
  }
  stage.addEventListener("pointerup",release);
  stage.addEventListener("pointercancel",release);
  const resize = new ResizeObserver(() => {
    stageWidth = stage.clientWidth; stageHeight = stage.clientHeight;
    updateScroll(); requestPaint();
  });
  resize.observe(stage);
  reduced.addEventListener("change",()=>{ updateScroll(); requestPaint(); });
  let scrollFrame = 0;
  const nav = [...document.querySelectorAll(".primary-nav a")];
  const sections = nav.map(a => document.querySelector(a.hash));
  function onScroll() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0; updateScroll();
      let active = 0;
      sections.forEach((section,i) => { if (section.getBoundingClientRect().top < innerHeight * .4) active = i; });
      nav.forEach((a,i) => { if(i === active) a.setAttribute("aria-current","location"); else a.removeAttribute("aria-current"); });
    });
  }
  window.addEventListener("scroll",onScroll,{passive:true}); onScroll(); requestPaint();
  const menu = document.querySelector("#mobile-nav"), toggle = document.querySelector(".menu-button");
  function setMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded",String(open));
    toggle.setAttribute("aria-label",open ? "Закрыть меню" : "Открыть меню");
    toggle.querySelector("use").setAttribute("href",open ? "#close-icon" : "#menu-icon");
  }
  toggle.addEventListener("click",()=>setMenu(menu.hidden));
  menu.addEventListener("click",()=>setMenu(false));
  document.addEventListener("click",event=>{if(!menu.hidden && !event.target.closest(".topbar")) setMenu(false);});
  document.addEventListener("keydown",event=>{if(event.key==="Escape" && !menu.hidden){setMenu(false);toggle.focus();}});
  matchMedia("(min-width: 721px)").addEventListener("change",event=>{if(event.matches) setMenu(false);});
})();
