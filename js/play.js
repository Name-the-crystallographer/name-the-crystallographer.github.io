"use strict";
/* play.html?game=first|face|work&set=found|bio|chem|soft|all&mode=streak|round
   Anything missing from the address falls back to the player's last choice. */
/* ============================ GAME ============================
   Three question types share one engine:
     first  photograph + surname  ->  choose the first name
     face   photograph alone      ->  choose who it is
     work   a discovery, names blacked out -> choose whose it is
================================================================ */
let G = null;

const asked = new URLSearchParams(location.search);
if(Object.hasOwn(GAMES, asked.get("game") || "")) sel.game = asked.get("game");
if(Object.hasOwn(SETS,  asked.get("set")  || "")) sel.set  = asked.get("set");
if(["streak","round"].includes(asked.get("mode"))) sel.mode = asked.get("mode");

const story = p => p.b;
const shuffle = a => { a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];} return a; };
const born = p => { const m = (p.y||"").match(/\d{4}/); return m ? +m[0] : 1900; };

/* Distractors that share the target's world: same name-origin and sex for a
   first name, same generation for a whole person. */
function decoys(target, game, n){
  const picked = [], seen = new Set();
  const label = game === "first" ? (p => p.f) : fullName;
  seen.add(label(target));
  /* Lawrence Bragg was formally William, like his father. Never offer a
     name that is part of the sitter's own full name as a wrong answer. */
  if(game === "first") fullName(target).split(" ").forEach(part => { if(part !== target.f) seen.add(part); });
  let tiers;
  if(game === "first"){
    const sex = p => (p.g === "f" ? "f" : "m"), want = sex(target);
    tiers = [ P.filter(p => sex(p) === want && p.o === target.o),
              P.filter(p => sex(p) === want),
              P ];
  } else {
    const by = born(target), others = P.filter(p => p !== target);
    tiers = [ others.filter(p => Math.abs(born(p) - by) <= 25),
              others.filter(p => Math.abs(born(p) - by) <= 50),
              others ];
  }
  for(const tier of tiers){
    for(const p of shuffle(tier)){
      if(picked.length >= n) break;
      const nm = label(p);
      if(seen.has(nm)) continue;
      seen.add(nm); picked.push(nm);
    }
    if(picked.length >= n) break;
  }
  return picked.slice(0, n);
}

function ask(person, game){
  const answer = game === "first" ? person.f : fullName(person);
  return { answer, options: shuffle([answer, ...decoys(person, game, 3)]) };
}

/* Black out the sitter's own name wherever it appears in their one-line story,
   so "The Ewald sphere" doesn't hand the answer over. Only while the question
   stands — once answered, the sentence is shown whole. */
function blackout(html, person){
  /* html is already sanitised by rich(); names are matched in the text only, never inside a tag */
  /* whole names only: Ton Spek's PLATON must keep its last three letters */
  const names = [person.l, person.f].filter(Boolean)
    .map(part => esc(part).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${names})(?![\\p{L}\\p{N}])`, "gu");
  return html.split(/(<[^>]*>)/).map(seg => seg.startsWith("<") ? seg :
    seg.replace(re, m =>
    `<span class="redacted" aria-hidden="true">${"x".repeat(m.length)}</span><span class="sr">(name hidden)</span>`)).join("");
}

/* Screen readers: a line that outlives each redraw of the page, spoken when it changes. */
const live = document.createElement("p");
live.className = "sr"; live.setAttribute("aria-live", "polite");
document.body.appendChild(live);
function say(text){ live.textContent = ""; setTimeout(() => { live.textContent = text; }, 150); }

/* Every redraw replaces the buttons, so the keyboard focus is placed by hand. If the
   player had scrolled down, bring the top of the question back into view. */
function focusOn(el){
  if(el) el.focus({preventScroll:true});
  if(app.getBoundingClientRect().top < 0) app.scrollIntoView();
}

function start(){
  const q = shuffle(pool(sel.set, sel.game));
  G = { len:Math.min(ROUND, q.length), game:sel.game, mode:sel.mode, setKey:sel.set, queue:q, i:0, right:0,
        streak:0, bestRun:0, missed:[], locked:false, done:false };
  next();
}

function next(){
  if(!G.queue.length){ end(); return; }
  if(G.i >= G.queue.length) G.queue = G.queue.concat(shuffle(pool(G.setKey, G.game)));
  const person = G.queue[G.i];
  G.cur = Object.assign({ person }, ask(person, G.game));
  G.locked = false;
  render();
  if(G.asked) focusOn(app.querySelector(".q"));
  G.asked = true;
  /* fetch the next portrait now, so it is ready when the player gets there */
  const after = G.queue[G.i + 1];
  if(after && G.game !== "work") new Image().src = photoOf(after);
}

function answer(choice){
  if(G.locked) return;
  G.locked = true;
  const ok = choice === G.cur.answer;
  G.chosen = choice; G.ok = ok; G.lost = false;
  if(ok){ G.right++; G.streak++; }
  else { G.lost = G.streak > 0; G.streak = 0; G.missed.push(G.cur.person); }
  if(G.streak > G.bestRun) G.bestRun = G.streak;
  if(G.mode === "streak" && G.streak >= TARGET) G.done = "won";
  if(G.mode === "round" && G.i + 1 >= G.len) G.done = "round";
  const best = +(store.get("cg_best") || 0);
  if(G.streak > best) store.set("cg_best", G.streak);
  render();
  focusOn(document.getElementById("nx"));
  say(`${ok ? "Correct." : "Not quite."} ${ok ? "" : "The answer is " + G.cur.answer + ". "}${
    G.cur.answer === fullName(G.cur.person) ? (ok ? G.cur.answer + "." : "") : fullName(G.cur.person) + "."}${G.lost && G.mode === "streak" ? " Streak reset." : ""}`);
}

function advance(){ if(G.done){ end(); return; } G.i++; next(); }

/* ---------- question ---------- */
function render(){
  const { person, options } = G.cur;
  const shown = G.mode === "round" ? G.i + (G.locked ? 1 : 0) : G.streak;
  const hud = G.mode === "streak"
    ? `<span>Streak ${G.streak} / ${TARGET}</span>
       <span class="spots${G.locked&&G.lost?" reset":""}">${Array.from({length:TARGET},(_,i)=>`<i class="${i<G.streak?"on":""}"></i>`).join("")}</span>
       <span class="dim">Best this run ${G.bestRun}</span>`
    : `<span>${String(Math.min(G.i+1,G.len)).padStart(2,"0")} / ${G.len}</span>
       <span class="bar"><i style="width:${shown/G.len*100}%"></i></span>
       <span>${G.right} correct</span>`;

  /* always available while a game is running: leave without finishing */
  const quitBtn = `<button class="quit" id="toMenu" type="button"
    title="Leave this run and go back to the front page">Quit to front page</button>`;

  const buttons = options.map((o,i) => {
    let cls = "opt";
    if(G.locked){
      if(o === G.cur.answer) cls += " right";
      else if(o === G.chosen) cls += " wrong";
      else cls += " dim";
    }
    return `<button class="${cls}" data-name="${esc(o)}" aria-keyshortcuts="${i+1}" ${G.locked?"disabled":""}>
      <kbd aria-hidden="true">${i+1}</kbd> ${esc(o)}${!G.locked ? "" : o === G.cur.answer ? `<span class="sr"> (correct answer)</span>` : o === G.chosen ? `<span class="sr"> (your answer, incorrect)</span>` : ""}</button>`;
  }).join("");

  const plate = `<figure class="plate" id="plate" data-key="${esc(wkey(person))}">
      <span class="film"><span class="ph"></span></span>
      <figcaption class="cap-strip"><span class="who">${G.locked ? esc(fullName(person)) : "Unidentified"}</span></figcaption>
    </figure>`;
  /* Nationality and dates would give the answer away in the two identify
     rounds — Steno is the only 17th-century Dane — so they wait for the reveal. */
  const era = (G.game === "first" || G.locked)
    ? `<p class="eyebrow">${esc(person.n)} &nbsp;·&nbsp; ${esc(person.y)}</p>`
    : `<p class="eyebrow">${G.game === "face" ? "Unidentified sitter" : "From the record"}</p>`;
  const credit = "";

  let stage;
  if(G.locked){
    /* Every round reveals the same way: the answer takes the place of the
       question, right beside the photograph. */
    const tag = G.ok ? "✓ Correct" : (G.lost ? "✗ Not quite — streak reset" : "✗ Not quite");
    stage = `<div class="stage">${plate}<div>
      <p class="reveal-tag ${G.ok?"ok":"no"}">${tag}</p>${era}
      <h2 class="surname revealed">${esc(fullName(person))}</h2>
      ${G.game === "first" && !fullName(person).startsWith(person.f) ? `<p class="known">Known as ${esc(person.f)}</p>` : ""}
      <p class="reveal-story">${rich(story(person))}</p>
      ${credit}</div></div>`;
  } else if(G.game === "first"){
    stage = `<div class="stage">${plate}<div>${era}
      <h2 class="surname q" tabindex="-1">${esc(person.l)}</h2>
      <p class="ask">${GAMES.first.ask}</p>${credit}</div></div>`;
  } else if(G.game === "face"){
    stage = `<div class="stage">${plate}<div>${era}
      <h2 class="surname prompt q" tabindex="-1">${GAMES.face.ask}</h2>
      <p class="ask extra">Four crystallographers of the same generation. One of them sat for this plate.</p>
      ${credit}</div></div>`;
  } else {
    stage = `<div class="stage solo"><div>${era}
      <blockquote class="claim q" tabindex="-1">${blackout(rich(story(person)), person)}</blockquote>
      <p class="ask">${GAMES.work.ask}</p>${credit}</div></div>`;
  }

  /* while the choices are showing, the run can be ended straight away */
  const verdict = !G.locked ? `
    <div class="row" style="margin-top:14px">
      <button class="btn ghost" id="quit">End run</button>
    </div>` : `
    <div class="row actions">
      <button class="btn ghost" id="quit">End run</button>
      <button class="btn" id="nx">${G.done ? "See results" : "Next"} <span aria-hidden="true">→</span></button>
    </div>`;

  /* the long account of the work, opened out below the answer buttons */
  const impact = G.locked ? impactPanel(person) : "";

  app.innerHTML = `<div class="hud">${hud}${quitBtn}</div>${stage}<div class="opts" role="group" aria-label="Answers">${buttons}</div>${impact}${verdict}`;

  const host = document.getElementById("plate");
  if(host) applyPortrait(person, host, {alt: G.locked ? "Portrait of " + fullName(person) : "Portrait of the person in question"});

  app.querySelectorAll(".opt").forEach(b => b.onclick = () => answer(b.dataset.name));
  const nx = document.getElementById("nx"); if(nx) nx.onclick = advance;
  const q = document.getElementById("quit"); if(q) q.onclick = () => { G.early = !G.locked; G.done = G.done || "quit"; end(); };

  /* Quit to menu throws the run away, so it asks once before it does. */
  const tm = document.getElementById("toMenu");
  if(tm) tm.onclick = () => {
    if(tm.classList.contains("arm")){ location.href = "index.html"; return; }
    tm.classList.add("arm");
    tm.textContent = "Sure? Progress is lost";
    setTimeout(() => {
      if(!tm.isConnected) return;
      tm.classList.remove("arm");
      tm.textContent = "Quit to front page";
    }, 4000);
  };
}

/* ---------- results ---------- */
function end(){
  const best = +(store.get("cg_best") || 0);
  /* questions actually answered: an unanswered question on screen does not count */
  const n = G.i + (G.early ? 0 : 1);
  let head, sub;
  if(G.mode === "streak"){
    head = G.done === "won" ? TARGET : G.bestRun;
    sub = G.done === "won"
      ? `Ten in a row. ${G.right} correct out of ${n} along the way.`
      : `Longest streak this run: ${G.bestRun}. ${G.right} correct out of ${n}. All-time best: ${Math.max(best,G.bestRun)}.`;
  } else {
    head = `${G.right}<span style="font-size:29px;color:var(--ink2)"> / ${n}</span>`;
    const pc = Math.round(G.right / Math.max(n,1) * 100);
    sub = pc>=90 ? "Near perfect." : pc>=70 ? "Solidly good." : pc>=45 ? "Respectable." : "Plenty left to learn.";
  }
  const missed = G.missed.length ? `
    <div class="missed"><p class="seclabel">Worth another look</p><ul>${
      G.missed.map(p => `<li><b>${esc(fullName(p))}</b><span>${esc(p.n)} · ${esc(p.y)}</span></li>`).join("")
    }</ul></div>` : "";

  app.innerHTML = `<div class="result" tabindex="-1">
      <p class="bignum">${head}</p><p>${sub}</p>
      <div class="row" style="justify-content:center">
        <a class="btn ghost" href="index.html">Back to front page</a>
        <button class="btn" id="again">Play again</button>
      </div>${missed}
    </div>`;
  document.getElementById("again").onclick = () => { start(); focusOn(app.querySelector(".q")); };
  focusOn(app.querySelector(".result"));
}

/* ---------- keyboard ---------- */
document.addEventListener("keydown", ev=>{
  if(!G || !G.cur) return;
  if(ev.key>="1" && ev.key<="4"){
    const b = app.querySelectorAll(".opt")[+ev.key-1];
    if(b && !b.disabled) b.click();
  } else if(ev.key==="Enter"){
    /* a focused button, link or panel heading keeps its own Enter */
    if(ev.target instanceof Element &&
       ev.target.closest("button, a, summary, input, select, textarea, [contenteditable]")) return;
    const n = document.getElementById("nx"); if(n){ ev.preventDefault(); n.click(); }
  } else if(ev.key==="Escape"){
    const t = document.getElementById("toMenu"); if(t) t.click();
  }
});

start();
