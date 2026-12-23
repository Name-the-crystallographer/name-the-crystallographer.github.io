"use strict";
/* index.html: choose the question, the set and the scoring, then link to play.html. */
/* ---------- menu ---------- */
/* one thumbnail per set, chosen once per visit so that clicking around the menu
   does not fetch new portraits each time */
const thumbs = {};
/* redraw the menu, then put the keyboard focus back on the button just pressed */
function redraw(selector){ menu(); document.querySelector(selector).focus({preventScroll:true}); }
function menu(){
  const best = +(store.get("cg_best") || 0);

  const games = Object.entries(GAMES).map(([k,v]) =>
    `<button class="style" data-game="${k}" aria-pressed="${sel.game===k}">
       <b>${v.name}</b><span>${v.desc}</span></button>`).join("");

  const sets = Object.entries(SETS).map(([k,v]) => {
    const ps = pool(k, sel.game), shot = ps.filter(photoOf);
    const sample = thumbs[k] || (thumbs[k] = shot[Math.floor(Math.random()*shot.length)]);
    return `<button class="setcard" data-set="${k}" aria-pressed="${sel.set===k}">
      <span class="thumb"><img${sample.keep ? ' class="keep"' : ""} src="${photoOf(sample)}" alt=""></span>
      <span class="txt"><span class="name"><b>${v.name}</b><span class="tag">${String(ps.length).padStart(2,"0")}</span></span>
      <span class="d">${k==="all" ? `All ${ps.length} crystallographers, shuffled` : v.desc}</span></span></button>`;
  }).join("");

  /* a round never asks about the same person twice */
  const round = Math.min(ROUND, pool(sel.set, sel.game).length);
  const missing = P.length - P.filter(photoOf).length;

  app.innerHTML = `
  <p class="lead">Three centuries of crystallographers.
  ${best ? `Your best streak so far is <b>${best}</b>.` : ""}</p>

  <p class="seclabel">Question</p>
  <div class="styles">${games}</div>
  <p class="hint">${sel.game==="face"
      ? `Only the ${P.filter(photoOf).length} people with a portrait can be asked.`
      : `${pool(sel.set,sel.game).length} in the chosen set.${missing ? ` ${missing} people across the roster have no portrait yet.` : ""}`}</p>

  <p class="seclabel">Set</p>
  <div class="sets">${sets}</div>

  <p class="seclabel">Scoring</p>
  <div class="modes">
    <button class="mode" data-mode="streak" aria-pressed="${sel.mode==="streak"}">
      <b>Streak</b><span>Keep going as long as you like. A miss drops the counter back to zero; ${TARGET} in a row wins.</span></button>
    <button class="mode" data-mode="round" aria-pressed="${sel.mode==="round"}">
      <b>Round of ${round}</b><span>Play all ${round} questions whatever happens, then see your score.</span></button>
  </div>

  <div class="row start">
    <a class="btn ghost" href="gallery.html">Browse the gallery</a>
    <a class="btn ghost" href="credits.html">Picture credits</a>
    <a class="btn" id="go" href="play.html?game=${sel.game}&amp;set=${sel.set}&amp;mode=${sel.mode}">Start</a>
  </div>`;

  app.querySelectorAll(".style").forEach(b => b.onclick = () => {
    sel.game = b.dataset.game; store.set("cg_game", sel.game);
    if(!pool(sel.set, sel.game).length) sel.set = "all";
    redraw(`[data-game="${sel.game}"]`);
  });
  app.querySelectorAll(".setcard").forEach(b => b.onclick = () => {
    sel.set = b.dataset.set; store.set("cg_set", sel.set); redraw(`[data-set="${sel.set}"]`);
  });
  app.querySelectorAll(".mode").forEach(b => b.onclick = () => {
    sel.mode = b.dataset.mode; store.set("cg_mode", sel.mode); redraw(`[data-mode="${sel.mode}"]`);
  });
}

menu();
/* coming back with the browser's Back button: show the latest best streak */
window.addEventListener("pageshow", e => { if(e.persisted) menu(); });
