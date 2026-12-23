"use strict";
/* gallery.html?set=... : portraits load as they scroll into view. Each portrait is a link to person.html. */
/* ---------- gallery ---------- */
/* which slice of the roster the gallery is showing */
let galSet = setFromUrl();
const GAL_TABS = [
  ["all",  "Everyone"],
  ["found","Foundations"],
  ["chem", "Materials"],
  ["bio",  "Biology"],
  ["soft", "Software"]
];

function gallery(){
  const list = galList(galSet);
  const tabs = GAL_TABS.map(([k,name]) =>
    `<button data-gal="${k}" aria-pressed="${k===galSet}">${name} <i>${galList(k).length}</i></button>`).join("");
  const label = galSet === "all"
    ? `${list.length} people, by surname`
    : `${SETS[galSet].name} &nbsp;·&nbsp; ${list.length}, by surname`;
  app.innerHTML = `
    <div class="row" style="margin-bottom:16px">
      <a class="btn ghost" href="index.html">← Back</a>
      <span class="eyebrow" style="margin:0">${label}</span>
    </div>
    <div class="filters">${tabs}</div>
    <p class="hint" style="margin:-4px 0 14px"><span class="for-mouse">Hover over a photograph to read what they discovered. Click it to open their full card.</span><span class="for-touch">Tap a photograph to read what they discovered.</span></p>
    <div class="grid">${list.map((p,i) => `<a class="gcard plate" id="${idOf(p)}" href="${esc(cardUrl(p, galSet))}" data-key="${esc(wkey(p))}" data-idx="${i}">
      <span class="film"><span class="ph"></span></span>
      <span class="cap-strip"><b>${esc(fullName(p))}</b><span class="who">${esc(p.y)}</span></span></a>`).join("")}</div>`;
  app.querySelectorAll("[data-gal]").forEach(b => b.onclick = () => {
    hideGalleryPop(); galSet = b.dataset.gal;
    /* keep the choice in the address, so the Back button returns to it */
    try{ history.replaceState(null, "", "?set=" + galSet); }catch(_){}
    gallery(); window.scrollTo(0,0);
    app.querySelector(`[data-gal="${galSet}"]`).focus({preventScroll:true});
  });
  app.querySelectorAll(".gcard").forEach(el => applyPortrait(list[+el.dataset.idx], el, {lazy:true}));

  /* Hover is handled once for the whole grid with plain mouse events, which
     every browser and every mouse, trackpad or pen fires. */
  const grid = app.querySelector(".grid");
  const cardOf = t => t && t.closest ? t.closest(".gcard") : null;
  const show = el => galleryPop(list[+el.dataset.idx], el);
  let lastTouch = 0;
  grid.addEventListener("touchstart", () => { lastTouch = Date.now(); }, {passive:true});
  const touchy = () => Date.now() - lastTouch < 800;
  grid.addEventListener("mouseover", e => {
    if(touchy()) return;
    const el = cardOf(e.target);
    if(el && el !== popFor) show(el);
  });
  grid.addEventListener("mouseout", e => {
    if(touchy()) return;
    const from = cardOf(e.target), to = cardOf(e.relatedTarget);
    if(from && from !== to) hideGalleryPop();
  });
  grid.addEventListener("focusin", e => { const el = cardOf(e.target); if(el && el.matches(":focus-visible")) show(el); });
  grid.addEventListener("focusout", () => hideGalleryPop());
}

/* The discovery pop-up. One element, placed beside the hovered card: to the
   right if there is room, else to the left, else below or above it. It is
   never allowed to overlap the card, so the photograph stays in view. */
let popEl = null, popFor = null;
function galleryPop(p, card){
  if(!popEl){ popEl = document.createElement("div"); popEl.className = "gpop"; popEl.setAttribute("role","tooltip"); document.body.appendChild(popEl); }
  app.querySelectorAll(".gcard.on").forEach(c => c.classList.remove("on"));
  card.classList.add("on"); popFor = card;
  const meta = [p.y, p.n, (p.s.split(" ").filter(k => k !== "nobel").map(k => SETS[k].name)[0] || "")].filter(Boolean).join(" · ");
  popEl.innerHTML = `<p class="gp-name">${esc(fullName(p))}</p><p class="gp-meta">${esc(meta)}</p>
    <p class="gp-b">${rich(p.b)}</p>${p.nb ? `<p class="gp-nb"><b>Nobel Prize.</b> ${rich(p.nb)}</p>` : ""}`;
  placeGalleryPop();
  popEl.classList.add("show");
}
function placeGalleryPop(){
  if(!popEl || !popFor) return;
  const card = popFor;
  const r = card.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const gap = 10, m = 8, w = popEl.offsetWidth, h = popEl.offsetHeight;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  let left, top;
  if(r.right + gap + w <= vw - m){ left = r.right + gap; top = clamp(r.top, m, vh - h - m); }
  else if(r.left - gap - w >= m){ left = r.left - gap - w; top = clamp(r.top, m, vh - h - m); }
  else {
    left = clamp(r.left + r.width/2 - w/2, m, vw - w - m);
    top = (r.bottom + gap + h <= vh - m || r.top - gap - h < m) ? r.bottom + gap : r.top - gap - h;
  }
  popEl.style.left = left + "px"; popEl.style.top = top + "px";
}
function hideGalleryPop(){
  if(popEl) popEl.classList.remove("show");
  if(popFor) popFor.classList.remove("on");
  popFor = null;
}
/* keep it beside its card while the page scrolls */
window.addEventListener("scroll", placeGalleryPop, {passive:true});
window.addEventListener("resize", placeGalleryPop);
document.addEventListener("pointerdown", e => { if(popFor && !popFor.contains(e.target)) hideGalleryPop(); });
document.addEventListener("keydown", e => { if(e.key === "Escape") hideGalleryPop(); });

gallery();
/* coming back from a card: return to that person in the grid */
const cameFrom = document.getElementById(location.hash.slice(1));
if(cameFrom && cameFrom.classList.contains("gcard")){
  cameFrom.scrollIntoView({block:"center"}); cameFrom.focus({preventScroll:true}); hideGalleryPop();
  cameFrom.classList.add("on");
}
