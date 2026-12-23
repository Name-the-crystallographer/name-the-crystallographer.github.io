"use strict";
/* Shared by every page: the roster, the sets, text helpers, saved settings,
   portraits and the light/dark button. Needs data/people.js first. */
const P = window.CG_PEOPLE;
const SETS = {
  found:{name:"Foundations",desc:"Symmetry, the first X-rays, and the methods everyone still runs"},
  bio  :{name:"Biology",    desc:"Proteins, DNA, viruses and ribosomes"},
  chem :{name:"Materials",  desc:"Chemistry, neutrons, quasicrystals, frameworks"},
  soft :{name:"Software",   desc:"The programs that solve, refine and draw structures"},
  all  :{name:"Everyone",   desc:"All " + P.length + " of them, shuffled"}
};

function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
/* Clue and impact text may use a little formatting (<i>, <sup> ...). Everything is
   escaped first, then only these bare tags are let back in, so the text can never
   carry attributes, scripts or links, wherever it is loaded from. */
const RICH_TAGS = /&lt;(\/?)(i|em|b|strong|sup|sub|br)&gt;/g;
function rich(s){ return esc(s == null ? "" : s).replace(RICH_TAGS, "<$1$2>"); }
/* Only plain web links are ever written into an href. */
function safeUrl(u){ return /^https?:\/\//i.test(u || "") ? esc(u) : ""; }

/* ============================ STORE ============================ */
const mem = {};
const store = {
  get(k){ try{ const v = localStorage.getItem(k); return v===null?mem[k]:v; }catch(_){ return mem[k]; } },
  set(k,v){ mem[k]=v; try{ localStorage.setItem(k,v); }catch(_){} }
};

/* ====================== PORTRAITS ==============================
   Each portrait is its own file in portraits/, fetched only when a page
   shows it.
============================================================== */
const wkey = p => p.w || (p.f + " " + p.l);
const photoOf = p => p.img ? "portraits/" + p.img : null;

/* alt: what a screen reader says for the picture; empty where a caption already names it */
function applyPortrait(p, host, {lazy = false, alt = ""} = {}){
  if(!host) return;
  const src = photoOf(p), slot = host.querySelector(".ph");
  if(!src || !slot){ host.classList.add("noportrait"); return; }
  const im = new Image();
  if(p.keep) im.className = "keep";
  im.alt = alt; if(lazy) im.loading = "lazy"; im.src = src;
  slot.replaceChildren(im);
  host.classList.add("hasphoto");
}

/* the Scientific impact panel; only pages that load data/impact.js have the text */
const IMPACT = window.CG_IMPACT || {};
function impactPanel(p){
  const text = rich(IMPACT[wkey(p)] || "");
  return text ? `
    <details class="impact" open>
      <summary>Scientific impact &mdash; ${esc(fullName(p))}<span class="chev">\u25BE</span></summary>
      <p>${text}</p>
    </details>` : "";
}

const app = document.getElementById("app");
const TARGET = 10, ROUND = 15;

const GAMES = {
  first: { name:"Given name",
           desc:"You get the photograph and the surname. Pick the given name they are known by, which may be a familiar or middle name.",
           ask:"Which given name are they known by?" },
  face:  { name:"The face",
           desc:"A photograph and nothing else. Pick the person looking back at you.",
           ask:"Who is this?" },
  work:  { name:"The work",
           desc:"Identify the person based on their accomplishments.",
           ask:"Whose work is this?" }
};

let sel = {
  set:  SETS[store.get("cg_set")] ? store.get("cg_set") : "all",
  game: GAMES[store.get("cg_game")] ? store.get("cg_game") : "first",
  mode: store.get("cg_mode") === "round" ? "round" : "streak"
};

/* the name as it is written out in full; fn where that is longer than first + last */
const fullName = p => p.fn || (p.f + " " + p.l);

/* The face round can only ask about people whose photograph we hold. */
const inSet = (p, k) => p.s.split(" ").includes(k);
function pool(setKey, game){
  /* "Everyone" is the crystallography roster; the laureates are their own set. */
  let ps = setKey === "all" ? P.filter(p => p.s !== "nobel") : P.filter(p => inSet(p, setKey));
  if(game === "face") ps = ps.filter(photoOf);
  return ps;
}

/* the gallery's order, which the cards' Previous and Next buttons follow */
const galList = k => P.filter(p => k === "all" ? true : inSet(p, k))
                      .sort((a,b) => a.l.localeCompare(b.l,"en"));
/* a person's name in web addresses: their portrait's file name without .jpg */
const idOf = p => p.img.replace(/\.jpg$/, "");
const cardUrl = (p, set) => `person.html?id=${idOf(p)}&set=${set}`;
/* the set named in the page's address, or everyone */
function setFromUrl(){
  const k = new URLSearchParams(location.search).get("set") || "";
  return Object.hasOwn(SETS, k) ? k : "all";
}

/* ---------- theme ---------- */
const tbtn = document.getElementById("theme");
const savedTheme = store.get("cg_theme");
if(savedTheme) document.documentElement.setAttribute("data-theme", savedTheme);
const showTheme = () => tbtn.setAttribute("aria-pressed", document.documentElement.getAttribute("data-theme") === "dark");
showTheme();
new MutationObserver(showTheme).observe(document.documentElement, {attributes:true, attributeFilter:["data-theme"]});
tbtn.onclick = ()=>{
  const cur = document.documentElement.getAttribute("data-theme");
  const isDark = cur ? cur==="dark" : matchMedia("(prefers-color-scheme:dark)").matches;
  const nextT = isDark ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", nextT);
  document.documentElement.setAttribute("data-user-theme", "");
  store.set("cg_theme", nextT);
};

/* ---------- report a problem ----------
   The e-mail opens with the page, the version and the browser filled in, and the
   person on screen, but never the answer to a question still open. */
document.getElementById("report").addEventListener("click", ev => {
  const shown = document.querySelector(".surname.revealed");
  const body = ["What went wrong:", "", "", "---",
    "Page: " + location.href,
    shown ? "Person: " + shown.textContent : "",
    document.getElementById("version").textContent,
    "Browser: " + navigator.userAgent].filter((x, i) => i < 4 || x).join("\r\n");
  ev.currentTarget.href = "mailto:iguzei@chem.wisc.edu?subject=" +
    encodeURIComponent("Name the Crystallographer problem") + "&body=" + encodeURIComponent(body);
});

document.getElementById("count").textContent = " " + P.length + " people in the roster.";
