(() => {
  "use strict";
  const products = window.CATALOG || [];
  const byId = new Map(products.map(item => [item.id,item]));
  const categoryNames = { all:"Все модели",running:"Бег",lifestyle:"На каждый день",basketball:"Баскетбол",skate:"Скейт" };
  const categoryOrder = ["all","running","lifestyle","basketball","skate"];
  const tones = ["#e9e8e3","#e3e5e3","#e6e7e6","#e8e5df","#e6e6e4","#e4e5e1"];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const dialog = document.querySelector("#shop-dialog");
  const panel = document.querySelector("#panel");
  const filters = document.querySelector("#filters");
  const grid = document.querySelector("#products");
  const search = document.querySelector("#product-search");
  const cartKey = "pace-dept.cart.v1", savedKey = "pace-dept.saved.v1";
  const cardChoices = new Map();
  let category = "all", cart = [], saved = [], pairState = null, receipt = null, opener = null;
  const money = new Intl.NumberFormat("ru-RU",{style:"currency",currency:"USD",minimumFractionDigits:0,maximumFractionDigits:0});
  const price = value => money.format(value);
  const plural = (n,one,few,many) => n%10===1 && n%100!==11 ? one : n%10>=2 && n%10<=4 && (n%100<12 || n%100>14) ? few : many;
  const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}-icon"></use></svg>`;
  const currency = product => `<span class="price">${price(product.price)}</span>`;
  const thumb = window.productThumbnail;
  function responsiveCardPhoto(src,alt,className = "") {
    return `<img class="${className}" src="${thumb(src)}" srcset="${thumb(src)} 480w, ${src} 1170w" sizes="(max-width:720px) 46vw, 31vw" alt="${alt}" loading="lazy" width="1170" height="840">`;
  }
  const skuKey = (id,v) => id + "/" + v;
  const lineKey = item => skuKey(item.id,item.v) + "/" + item.size;
  const urlFor = (product,variant) => "#pair/" + product.id + "/" + variant.id;
  const altText = (p,v,i) => esc(p.name + ", " + v.name + " — " + (v.imageLabels?.[i] || "ракурс " + (i+1)));
  function variantFor(id,v) { return byId.get(id)?.variants.find(variant => variant.id === v); }
  function getStored(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if(raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch { return fallback; }
  }
  function writeStored(key,data) { try { localStorage.setItem(key,JSON.stringify(data)); } catch { /* Session state is still usable. */ } }
  function loadCart() {
    const clean = new Map();
    for (const item of getStored(cartKey,cart)) {
      if (!item || !variantFor(item.id,item.v)?.sizes.includes(item.size) || !Number.isSafeInteger(item.qty) || item.qty < 1) continue;
      const key = lineKey(item), existing = clean.get(key);
      if (existing) existing.qty = Math.min(99, existing.qty + item.qty);
      else clean.set(key,{ id:item.id, v:item.v, size:item.size, qty:Math.min(item.qty,99) });
    }
    cart = [...clean.values()];
  }
  function loadSaved() {
    saved = [...new Set(getStored(savedKey,saved).filter(key => typeof key === "string" && variantFor(...key.split("/"))))];
  }
  function cartTotal() { return cart.reduce((sum,line) => sum + byId.get(line.id).price * line.qty,0); }
  function cartCount() { return cart.reduce((sum,line) => sum + line.qty,0); }
  function announce(message) { document.querySelector("#announcement").textContent = message; }
  const cartBadge = document.querySelector("[data-cart-count]");
  const savedBadge = document.querySelector("[data-saved-count]");
  function updateBadge(badge, count, label) {
    badge.textContent = String(count);
    badge.hidden = count === 0;
    const description = count ? label + ", " + count + " " + plural(count,"пара","пары","пар") : label;
    badge.parentElement.setAttribute("aria-label",description);
  }
  function syncHeader() {
    updateBadge(cartBadge,cartCount(),"Корзина");
    updateBadge(savedBadge,saved.length,"Избранное");
  }
  function syncHearts() {
    document.querySelectorAll("[data-save]").forEach(button => {
      const on = saved.includes(button.dataset.save);
      button.setAttribute("aria-pressed",String(on));
      button.classList.toggle("is-saved",on);
      button.setAttribute("aria-label",(on ? "Убрать из избранного — " : "В избранное — ") + button.dataset.saveName);
      const label = button.querySelector("[data-save-label]");
      if(label) label.textContent = on ? "В избранном" : "В избранное";
    });
    syncHeader();
  }
  function toggleSaved(key) {
    const [id,v] = key.split("/");
    if (!variantFor(id,v)) return;
    loadSaved();
    const wasSaved = saved.includes(key);
    saved = wasSaved ? saved.filter(item => item !== key) : [...saved,key];
    writeStored(savedKey,saved); syncHearts();
    announce(wasSaved ? "Пара удалена из избранного." : "Пара сохранена в избранном.");
  }
  function renderFilters() {
    filters.innerHTML = categoryOrder.filter(key => key === "all" || products.some(p => p.category === key)).map(key =>
      `<button type="button" data-filter="${key}" aria-pressed="${key === category}">${categoryNames[key]}</button>`).join("");
  }
  function setCategory(key,clearSearch = false) {
    category = key in categoryNames ? key : "all";
    if (clearSearch) search.value = "";
    filters.querySelectorAll("[data-filter]").forEach(b => b.setAttribute("aria-pressed",String(b.dataset.filter === category)));
    renderGrid();
  }
  function heartButton(p,v,full = false) {
    const label = p.name + " " + v.name;
    return `<button type="button" class="${full ? "action action-outline full-save" : "card-fav"}" data-save="${skuKey(p.id,v.id)}" data-save-name="${esc(label)}" aria-label="В избранное — ${esc(label)}" aria-pressed="false">${icon("heart")}${full ? '<span data-save-label>В избранное</span>' : ""}</button>`;
  }
  function card(p) {
    const v = variantFor(p.id,cardChoices.get(p.id)) || p.variants[0];
    const url = urlFor(p,v);
    const dots = p.variants.map(other => `<button class="color-dot" type="button" data-card-color="${skuKey(p.id,other.id)}" aria-label="${esc(p.name + " — " + other.name)}" aria-pressed="${other === v}" title="${esc(other.name)}"><span style="--swatch:${esc(other.color)}"></span></button>`).join("");
    return `<article class="product-card" data-card="${p.id}" style="--card-bg:${tones[products.indexOf(p) % tones.length]}">
      <a href="${url}" class="card-image ${v.images[1] ? "has-alternate" : ""}" aria-label="${esc(p.name + " — " + v.name)}">${responsiveCardPhoto(v.images[0],altText(p,v,0))}${v.images[1] ? responsiveCardPhoto(v.images[1],"","alternate") : ""}</a>
      ${heartButton(p,v)}
      <div class="card-info"><h3><a href="${url}">${esc(p.name)}</a></h3>${currency(p)}</div>
      <p class="card-category">${categoryNames[p.category]}</p>
      <div class="card-colors">${dots}<span class="card-color">${esc(v.name)}</span></div>
    </article>`;
  }
  function emptyState(title,text,label,action) {
    return `<div class="empty"><h3>${title}</h3><p>${text}</p><button class="action action-ink" type="button" data-action="${action}">${label}</button></div>`;
  }
  function renderGrid() {
    const before = new Map();
    if (!reducedMotion.matches) {
      grid.querySelectorAll("[data-card]").forEach(tile => before.set(tile.dataset.card,tile.getBoundingClientRect()));
    }
    const terms = search.value.toLocaleLowerCase("ru").trim().split(/\s+/).filter(Boolean);
    const matches = products.filter(p => {
      const words = (p.name + " " + categoryNames[p.category]).toLocaleLowerCase("ru");
      return (category === "all" || p.category === category) && terms.every(t => words.includes(t));
    });
    document.querySelector("#result-count").textContent = matches.length + " " + plural(matches.length,"модель","модели","моделей");
    grid.innerHTML = matches.length ? matches.map(card).join("") : emptyState("Пары не нашлись","Попробуйте другую модель или снимите фильтры.","Сбросить поиск","reset");
    syncHearts();
    if (before.size) {
      grid.querySelectorAll("[data-card]").forEach(tile => {
        const from = before.get(tile.dataset.card);
        const to = tile.getBoundingClientRect();
        const x = from ? from.left - to.left : 0, y = from ? from.top - to.top : 10;
        if (x || y || !from) tile.animate([
          {transform: "translate("+x+"px,"+y+"px)",opacity: from ? 1 : 0},
          {transform: "none",opacity: 1}
        ],{duration: 270,easing: "cubic-bezier(.2,.72,.25,1)"});
      });
    }
  }
  filters.addEventListener("click",event => { const b = event.target.closest("[data-filter]"); if (b) setCategory(b.dataset.filter); });
  search.addEventListener("input",renderGrid);
  const sectionIds = ["campaign","catalog","studio","details"];
  const panelIds = ["pair","saved","bag","checkout","receipt"];
  const route = () => location.hash.slice(1).split("/");
  function navigate(hash,replace = false) {
    if (hash === location.hash && dialog.open) return;
    if (!dialog.open && !opener) opener = document.activeElement;
    history[replace ? "replaceState" : "pushState"]({pacePanel:true}, "", hash);
    renderRoute();
  }
  function returnFromPanel() {
    if (history.state?.pacePanel) history.back();
    else goToSection("catalog");
  }
  function goToSection(id) {
    const section = document.getElementById(id);
    if (!section) return;
    history.replaceState(null,"","#"+id);
    renderRoute();
    section.scrollIntoView({block:"start"});
  }
  function closeButton() {
    return `<button type="button" class="round panel-close" data-action="close" aria-label="Закрыть">${icon("close")}</button>`;
  }
  function panelHeading(label,title) {
    return `<header class="panel-header"><div><p class="eyeline"><span class="rule"></span>${label}</p><h2 id="panel-title">${title}</h2></div>${closeButton()}</header>`;
  }
  function sizeString(n) { return String(n).replace(".",","); }
  function productPanel(p,v) {
    const key = skuKey(p.id,v.id);
    if (pairState?.key !== key) pairState = {key,angle:0,size:null};
    const allSizes = [...new Set(p.variants.flatMap(variant => variant.sizes))].sort((a,b) => a-b);
    const sizeButtons = allSizes.map(size =>
      `<button type="button" class="size-option" data-size="${size}" aria-pressed="${pairState.size === size}" ${v.sizes.includes(size) ? "" : "disabled"}>${sizeString(size)}</button>`).join("");
    const variants = p.variants.map(other =>
      `<button type="button" class="variant-option" data-variant="${other.id}" title="${esc(other.name)}" aria-label="Расцветка ${esc(other.name)}" aria-pressed="${other === v}"><img src="${thumb(other.images[0])}" width="117" height="84" alt=""></button>`).join("");
    const thumbnails = v.images.map((src,i) =>
      `<button type="button" data-angle="${i}" aria-label="${esc(v.imageLabels?.[i] || ("Ракурс " + (i+1)))}" aria-pressed="${pairState.angle === i}"><img src="${thumb(src)}" alt="" width="117" height="84"></button>`).join("");
    return `<div class="product-panel">
      <div class="pdp-toolbar"><span>PACE DEPT. <i>/</i> ${categoryNames[p.category]}</span>${closeButton()}</div>
      <div class="product-layout"><div class="product-gallery">
        <div class="gallery-main"><img id="main-photo" src="${v.images[pairState.angle]}" alt="${altText(p,v,pairState.angle)}" width="1170" height="840">
          <span class="photo-count" id="photo-count"></span><div class="gallery-arrows"><button type="button" class="round" data-angle-step="-1" aria-label="Предыдущее фото">${icon("prev")}</button><button type="button" class="round" data-angle-step="1" aria-label="Следующее фото">${icon("next")}</button></div>
        </div><div class="thumbnails" role="group" aria-label="Фотографии расцветки">${thumbnails}</div>
      </div><div class="product-details">
        <p class="eyeline"><span class="rule"></span>${categoryNames[p.category].toLocaleUpperCase("ru")}</p>
        <h2 id="panel-title">${esc(p.name)}</h2>${currency(p)}
        <div class="choice-group"><p class="choice-title">Расцветка <span>${esc(v.name)}</span></p><div class="variant-options" role="group" aria-label="Расцветка">${variants}</div></div>
        <div class="choice-group"><div class="choice-heading"><p class="choice-title">Размер EU</p><button class="text-btn" type="button" data-action="size-guide">Как выбрать размер</button></div>
          <div class="size-grid" role="group" aria-label="Размер EU">${sizeButtons}</div><p class="size-error" id="size-error" role="status" hidden>Сначала выберите размер EU.</p>
        </div>
        <div class="purchase-row"><button class="action action-ink" type="button" data-action="add">${icon("bag")}В корзину</button>${heartButton(p,v,true)}</div>
        <details class="pdp-detail" open><summary>О модели</summary><p>${esc(p.description)}</p><p class="sku">Артикул Nike · ${esc(v.sku)}</p></details>
        <details class="pdp-detail" id="size-guide"><summary>Как выбрать размер</summary><p>Используйте размер EU с ярлыка своей подходящей пары. Для сравнения можно измерить обе стопы от пятки до самого длинного пальца и свериться с таблицей производителя.</p><div class="sizing-links"><a class="text-btn" href="https://www.nike.com/size-fit/mens-footwear" target="_blank" rel="noopener">Мужская таблица Nike</a><a class="text-btn" href="https://www.nike.com/size-fit/womens-footwear" target="_blank" rel="noopener">Женская таблица Nike</a></div></details>
      </div></div></div>`;
  }
  function currentPair() {
    const [,id,vid] = route();
    const p = byId.get(id);
    return [p,p && (variantFor(id,vid) || p.variants[0])];
  }
  function showAngle(index) {
    const [p,v] = currentPair();
    if (!p || !pairState) return;
    const i = ((index % v.images.length) + v.images.length) % v.images.length;
    pairState.angle = i;
    const img = panel.querySelector("#main-photo");
    if (img.getAttribute("src") !== v.images[i]) {
      const gallery = img.parentElement;
      let previous = gallery.querySelector(".gallery-previous");
      if (!reducedMotion.matches && img.complete && img.naturalWidth) {
        previous?.remove();
        previous = img.cloneNode(false);
        previous.removeAttribute("id"); previous.alt = ""; previous.setAttribute("aria-hidden","true");
        previous.className = "gallery-previous";
        img.after(previous);
      }
      img.src = v.images[i];
      const nextSrc = img.src;
      if (previous) img.decode().catch(() => {}).then(() => {
        if (!previous.isConnected || !img.isConnected || img.src !== nextSrc) return;
        if (reducedMotion.matches) { previous.remove(); return; }
        const fading = previous.animate([{opacity:1},{opacity:0}],{duration:240,fill:"forwards"});
        fading.onfinish = () => previous.remove();
      });
    }
    img.alt = p.name + ", " + v.name + " — " + (v.imageLabels?.[i] || "ракурс " + (i+1));
    panel.querySelector("#photo-count").textContent = String(i+1).padStart(2,"0") + " / " + String(v.images.length).padStart(2,"0");
    panel.querySelectorAll("[data-angle]").forEach(b => {
      const active = Number(b.dataset.angle) === i;
      b.setAttribute("aria-pressed",String(active));
      if (!active) return;
      const strip = b.parentElement;
      const itemRect = b.getBoundingClientRect(), stripRect = strip.getBoundingClientRect();
      const delta = Math.min(0,itemRect.left-stripRect.left) + Math.max(0,itemRect.right-stripRect.right);
      if (delta) strip.scrollBy({left:delta,behavior:reducedMotion.matches ? "instant" : "smooth"});
    });
  }
  function lineRow(line,editable) {
    const p = byId.get(line.id), v = variantFor(line.id,line.v);
    const key = lineKey(line);
    const controls = editable ? `<div class="item-controls"><div class="stepper"><button type="button" data-quantity="-1" data-line="${key}" aria-label="Уменьшить количество ${esc(p.name)}" ${line.qty === 1 ? "disabled" : ""}>${icon("minus")}</button><span>${line.qty}</span><button type="button" data-quantity="1" data-line="${key}" aria-label="Увеличить количество ${esc(p.name)}" ${line.qty === 99 ? "disabled" : ""}>${icon("plus")}</button></div><button class="remove-btn" type="button" data-remove="${key}" aria-label="Удалить ${esc(p.name)} из корзины">${icon("trash")}</button></div>` : `<span class="order-qty">${line.qty} × ${price(p.price)}</span>`;
    return `<article class="line-item"><a class="line-image" href="${urlFor(p,v)}"><img src="${thumb(v.images[0])}" width="117" height="84" alt="${altText(p,v,0)}"></a><div class="line-info"><a href="${urlFor(p,v)}" class="line-name">${esc(p.name)}</a><p>${esc(v.name)} · EU ${sizeString(line.size)}</p>${controls}</div><strong class="line-total">${price(line.qty*p.price)}</strong></article>`;
  }
  function bagPanel() {
    const heading = panelHeading("ВАШ ВЫБОР","Корзина");
    if (!cart.length) return heading + emptyState("Корзина пуста","Выберите модель и размер из подборки.","Перейти в каталог","catalog");
    return heading + `<div class="cart-lines">${cart.map(line => lineRow(line,true)).join("")}</div><div class="panel-bottom"><div class="totals"><span>Итого</span><strong>${price(cartTotal())}</strong></div><a class="action action-ink wide" href="#checkout">Оформить демо-заказ</a><button class="text-btn continues" type="button" data-action="catalog">Продолжить покупки</button></div>`;
  }
  function savedPanel() {
    const heading = panelHeading("СОХРАНЁННЫЕ ПАРЫ","Избранное");
    if (!saved.length) return heading + emptyState("Пока пусто","Сохраните понравившуюся расцветку с помощью сердца на карточке.","Перейти в каталог","catalog");
    return heading + `<div class="saved-list">${saved.map(key => {
      const [id,vid] = key.split("/"), p = byId.get(id), v = variantFor(id,vid);
      return `<article class="saved-row"><a class="line-image" href="${urlFor(p,v)}"><img src="${thumb(v.images[0])}" width="117" height="84" alt="${altText(p,v,0)}"></a><div><a class="line-name" href="${urlFor(p,v)}">${esc(p.name)}</a><p>${esc(v.name)}</p>${currency(p)}</div>${heartButton(p,v)}</article>`;
    }).join("")}</div>`;
  }
  function checkoutPanel() {
    return panelHeading("ДЕМОНСТРАЦИОННЫЙ ЗАКАЗ","Оформление") +
      `<p class="checkout-note">Проверьте выбранные пары. Подтверждение работает в этом браузере. Оплата и доставка отключены.</p><div class="cart-lines">${cart.map(line => lineRow(line,false)).join("")}</div><div class="panel-bottom"><div class="totals"><span>Итого</span><strong>${price(cartTotal())}</strong></div><button class="action action-ink wide" data-action="confirm" type="button">Подтвердить демо-заказ</button><a class="text-btn continues" href="#bag" data-replace>Вернуться в корзину</a></div>`;
  }
  function receiptPanel() {
    return panelHeading("PACE DEPT.","Демо-заказ оформлен") +
      `<div class="receipt-mark">${icon("tick")}</div><p class="checkout-note">Вы прошли весь путь покупки. Платёж не проводился.</p><div class="totals receipt-total"><span>${receipt.count} ${plural(receipt.count,"пара","пары","пар")}</span><strong>${price(receipt.total)}</strong></div><button class="action action-ink wide" type="button" data-action="catalog">Вернуться в каталог</button>`;
  }
  function renderRoute(options = {}) {
    const [type] = route();
    if (!panelIds.includes(type)) {
      if (dialog.open) {
        dialog.close(); document.body.classList.remove("modal-open");
        if (opener?.isConnected) opener.focus({preventScroll:true});
        opener = null;
      }
      return;
    }
    if (type === "checkout" && !cart.length || type === "receipt" && !receipt) {
      history.replaceState(history.state,"","#bag"); renderRoute(); return;
    }
    const previousScroll = dialog.scrollTop;
    dialog.className = type === "pair" ? "product-dialog" : "drawer";
    if (type === "pair") {
      const [p,v] = currentPair();
      if (!p) { goToSection("catalog"); return; }
      if (urlFor(p,v) !== location.hash) history.replaceState(history.state,"",urlFor(p,v));
      panel.innerHTML = productPanel(p,v); showAngle(pairState.angle);
    } else if (type === "bag") panel.innerHTML = bagPanel();
    else if (type === "saved") panel.innerHTML = savedPanel();
    else if (type === "checkout") panel.innerHTML = checkoutPanel();
    else panel.innerHTML = receiptPanel();
    syncHearts();
    if (!dialog.open) { document.body.classList.add("modal-open"); dialog.showModal(); }
    dialog.scrollTop = options.keepScroll ? previousScroll : 0;
    const target = options.focus ? panel.querySelector(options.focus) : panel.querySelector(".panel-close");
    if (target) target.focus({preventScroll:true});
  }
  function editCart(button) {
    loadCart();
    const key = button.dataset.line || button.dataset.remove;
    const match = cart.find(line => lineKey(line) === key);
    if (match) {
      if (button.hasAttribute("data-remove")) cart = cart.filter(line => line !== match);
      else match.qty = Math.max(1,Math.min(99,match.qty + Number(button.dataset.quantity)));
      writeStored(cartKey,cart);
    }
    const focus = button.dataset.quantity ? `[data-line="${key}"][data-quantity="${button.dataset.quantity}"]:not(:disabled)` : "[data-remove]";
    renderRoute({keepScroll:true,focus});
    if (!panel.contains(document.activeElement)) panel.querySelector("button")?.focus({preventScroll:true});
  }
  function addPair() {
    const [p,v] = currentPair();
    if (!v?.sizes.includes(pairState?.size)) {
      panel.querySelector("#size-error").hidden = false;
      panel.querySelector("[data-size]:not(:disabled)")?.focus();
      return;
    }
    loadCart();
    const line = { id:p.id,v:v.id,size:pairState.size,qty:1 };
    const existing = cart.find(item => lineKey(item) === lineKey(line));
    if (existing) existing.qty = Math.min(99, existing.qty + 1);
    else cart.push(line);
    writeStored(cartKey,cart); syncHeader();
    announce("Пара добавлена в корзину."); navigate("#bag");
  }
  function handleAction(action) {
    if (action === "close") returnFromPanel();
    else if (action === "catalog") { setCategory("all",true); goToSection("catalog"); }
    else if (action === "reset") { setCategory("all",true); search.focus(); }
    else if (action === "add") addPair();
    else if (action === "size-guide") {
      const guide = panel.querySelector("#size-guide"); guide.open = true; guide.querySelector("summary").focus(); guide.scrollIntoView({block:"nearest"});
    } else if (action === "confirm" && route()[0] === "checkout") {
      loadCart();
      if (!cart.length) { renderRoute(); return; }
      receipt = {total:cartTotal(),count:cartCount()};
      cart = []; writeStored(cartKey,cart); syncHeader(); navigate("#receipt",true);
    }
  }
  document.addEventListener("click",event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target.closest("a,button");
    if (!target || target.disabled) return;
    const d = target.dataset;
    if (d.save) {
      toggleSaved(d.save);
      if (route()[0] === "saved") renderRoute({keepScroll:true,focus:"[data-save],.empty .action"});
    } else if (d.cardColor) {
      const [id,v] = d.cardColor.split("/");
      cardChoices.set(id,v);
      target.closest(".product-card").outerHTML = card(byId.get(id)); syncHearts();
      grid.querySelector(`[data-card-color="${d.cardColor}"]`)?.focus({preventScroll:true});
    } else if (d.variant) {
      const [p,v] = currentPair();
      if (d.variant !== v.id) {
        history.replaceState(history.state,"",urlFor(p,variantFor(p.id,d.variant)));
        renderRoute({keepScroll:true,focus:`[data-variant="${d.variant}"]`});
      }
    } else if (d.angle !== undefined) showAngle(Number(d.angle));
    else if (d.angleStep) showAngle(pairState.angle + Number(d.angleStep));
    else if (d.size) {
      pairState.size = Number(d.size); panel.querySelector("#size-error").hidden = true;
      panel.querySelectorAll("[data-size]").forEach(b => b.setAttribute("aria-pressed",String(b === target)));
    } else if (d.quantity || d.remove) editCart(target);
    else if (d.action) handleAction(d.action);
    else if (target instanceof HTMLAnchorElement && target.getAttribute("href")?.startsWith("#")) {
      const hash = target.getAttribute("href");
      if (panelIds.includes(hash.slice(1).split("/")[0])) {
        event.preventDefault(); navigate(hash,target.hasAttribute("data-replace"));
      } else if (sectionIds.includes(hash.slice(1))) {
        if (hash === "#catalog") setCategory(d.filterLink || "all",true);
        if (dialog.open) { event.preventDefault(); goToSection(hash.slice(1)); }
      }
    }
  });
  dialog.addEventListener("cancel",event => { event.preventDefault(); returnFromPanel(); });
  let pressedBackdrop = false;
  const outsideDialog = e => { const r=dialog.getBoundingClientRect(); return e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom; };
  dialog.addEventListener("pointerdown",e => { pressedBackdrop = e.target === dialog && outsideDialog(e); });
  dialog.addEventListener("click",e => { if (pressedBackdrop && e.target === dialog && outsideDialog(e)) returnFromPanel(); pressedBackdrop = false; });
  dialog.addEventListener("keydown",e => {
    if (route()[0] !== "pair" || !e.target.closest(".product-gallery")) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); showAngle(pairState.angle + (e.key === "ArrowRight" ? 1 : -1)); }
  });
  window.addEventListener("hashchange",() => renderRoute());
  window.addEventListener("storage",e => {
    if (e.key === cartKey || e.key === savedKey || e.key === null) {
      loadCart(); loadSaved(); syncHearts();
      if (["saved","bag","checkout"].includes(route()[0])) renderRoute({keepScroll:true});
    }
  });
  loadCart(); loadSaved(); renderFilters(); renderGrid(); renderRoute();
})();
