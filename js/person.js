"use strict";
/* person.html?id=rosalind-franklin&set=bio
   One person's full card, opened from the gallery. Previous and Next step
   through the set the gallery was showing. */
const set = setFromUrl(), list = galList(set);
const at = list.findIndex(p => idOf(p) === new URLSearchParams(location.search).get("id"));

function card(){
  const p = list[at];
  if(!p){
    app.innerHTML = `<p class="lead">That person is not in this part of the gallery.</p>
      <a class="btn" href="gallery.html">Browse the gallery</a>`;
    return;
  }
  document.title = `${fullName(p)} — Name the Crystallographer`;
  const sets = p.s.split(" ").map(k => SETS[k].name).join(", ");
  const step = (q, id, text) => q ? `<a class="btn ghost" id="${id}" href="${cardUrl(q, set)}">${text}</a>` : "";
  app.innerHTML = `
    <div class="row" style="margin-bottom:18px">
      <a class="btn ghost" id="back" href="gallery.html?set=${set}#${idOf(p)}">← Back to gallery</a>
      <span class="spacer"></span>
      ${step(list[at-1], "prev", "← Previous")}${step(list[at+1], "next", "Next →")}
    </div>
    <div class="stage">
      <figure class="plate" id="plate">
        <span class="film"><span class="ph"></span></span>
        <figcaption class="cap-strip"><span class="no">${at+1} of ${list.length}</span><span class="who">${set === "all" ? "" : SETS[set].name}</span></figcaption>
      </figure>
      <div>
        <p class="eyebrow">${esc(p.n)} &nbsp;·&nbsp; ${esc(p.y)} &nbsp;·&nbsp; ${sets}</p>
        <h2 class="surname revealed">${esc(fullName(p))}</h2>
        <p class="reveal-story">${rich(p.b)}</p>
        ${p.nb ? `<p class="nobel"><b>Nobel Prize.</b> ${rich(p.nb)}</p>` : ""}
      </div>
    </div>${impactPanel(p)}`;
  applyPortrait(p, document.getElementById("plate"), {alt:"Portrait of " + fullName(p)});
}

document.addEventListener("keydown", e => {
  if(e.altKey || e.ctrlKey || e.metaKey) return;
  const id = {ArrowLeft:"prev", ArrowRight:"next", Escape:"back"}[e.key];
  const link = id && document.getElementById(id);
  if(link) link.click();
});

card();
