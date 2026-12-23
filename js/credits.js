"use strict";
/* credits.html */
const CREDITS = window.CG_CREDITS || {};

/* Every photograph carries its photographer and licence. Wikimedia files are
   reused under the licence named here; anything supplied locally says so. */
function creditLine(p){
  const c = CREDITS[wkey(p)];
  if(!c) return null;
  /* a credit whose exact wording matters (a licence condition) is shown as written */
  if(c.credit) return esc(c.credit) + (safeUrl(c.page) ? ` <a href="${safeUrl(c.page)}" target="_blank" rel="noopener">Source</a>` : "");
  if(c.src === "local") return `Photograph supplied with this project${c.artist ? " &middot; " + esc(c.artist) : ""}${c.lic ? " &middot; " + esc(c.lic) : ""}${safeUrl(c.page) ? ` &middot; <a href="${safeUrl(c.page)}" target="_blank" rel="noopener">Source</a>` : ""}`;
  const who = c.artist ? esc(c.artist) : "Unknown photographer";
  const lic = c.lic ? (safeUrl(c.licurl) ? `<a href="${safeUrl(c.licurl)}" target="_blank" rel="noopener">${esc(c.lic)}</a>` : esc(c.lic)) : "";
  const file = safeUrl(c.page) ? `<a href="${safeUrl(c.page)}" target="_blank" rel="noopener">Wikimedia</a>` : "";
  return [who, lic, file].filter(Boolean).join(" &middot; ");
}

/* ---------- credits ---------- */
function credits(){
  const rows = P.filter(photoOf).sort((a,b)=>a.l.localeCompare(b.l,"en"));
  const wiki = rows.filter(p => (CREDITS[wkey(p)]||{}).src === "wikimedia");
  const mine = rows.filter(p => (CREDITS[wkey(p)]||{}).src !== "wikimedia");
  const fair = mine.filter(p => { const l = (CREDITS[wkey(p)]||{}).lic; return !l || /fair use/i.test(l); });
  const line = p => `<li><b>${esc(fullName(p))}</b><span>${creditLine(p) || "—"}</span></li>`;
  app.innerHTML = `
    <div class="row" style="margin-bottom:18px">
      <a class="btn ghost" href="index.html">← Back</a>
      <span class="eyebrow" style="margin:0">Picture credits</span>
    </div>
    <p class="lead credlead">${wiki.length} photographs come from Wikimedia Commons under Creative Commons or
    public-domain terms and are credited to their photographers below; the plates are cropped and
    rescaled, so each is a derivative of the original and carries the same licence.
    ${mine.length} were supplied with the project and are credited to their sources.</p>
    ${fair.length ? `<p class="lead credlead">Every other photograph is used under the licence or the
    permission named beside it. ${fair.length} carry no licence of their own &mdash; they are
    institutional or archival portraits, reproduced here for education and not for profit, and the
    claim made for them is fair use: ${fair.map(p => esc(fullName(p))).join(", ")}. If you hold
    rights in one of those and would like it removed, please
    <a href="mailto:iguzei@chem.wisc.edu?subject=Name%20the%20Crystallographer%20picture">contact us</a>.</p>` : ""}
    <p class="seclabel">From Wikimedia Commons</p>
    <ul class="credlist">${wiki.map(line).join("")}</ul>
    <p class="seclabel" style="margin-top:26px">Supplied with the project</p>
    <ul class="credlist">${mine.map(line).join("")}</ul>
    ${P.length > rows.length ? `<p class="hint" style="margin-top:24px">${P.length - rows.length} of the ${P.length} have no
    portrait that is public domain or otherwise free to reproduce here, so their plate is left
    empty. A portrait of them may well exist &mdash; in a family album, a university archive, a
    photographer's estate &mdash; but not one this project can lawfully show.</p>` : ""}`;
}

credits();
