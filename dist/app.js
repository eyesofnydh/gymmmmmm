"use strict";

const $ = (selector, within = document) => within.querySelector(selector);
const $$ = (selector, within = document) => [...within.querySelectorAll(selector)];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const assets = "assets/";
const programs = [
  { name: "Strength Lab", image: "lifting.webp", alt: "A lifter setting their hands on a loaded barbell", level: "Progressive", bars: 2, duration: 50, format: "Barbell training", intro: "Build your squat, bench, and deadlift with a coach watching your form. Your first session starts with an empty bar and a load that suits you.", session: "Warm-up, technique sets, a main lift, and accessory work.", group: 8 },
  { name: "Engine Room", image: "conditioning.webp", alt: "An athlete driving battle ropes across the training floor", level: "High intensity", bars: 3, duration: 45, format: "Conditioning", intro: "Move between ropes, bikes, and short floor intervals. Your coach scales the work and recovery periods to match your pace.", session: "Movement prep, timed stations, and a guided cooldown.", group: 12 },
  { name: "Move Well", image: "mobility.webp", alt: "A coach guiding a member through a floor stretch", level: "All levels", bars: 1, duration: 40, format: "Mobility & control", intro: "Slow down and work on the ranges you use in training. Explore steady holds and controlled movement with a coach on the mat.", session: "Joint preparation, active mobility, and floor stretches.", group: 10 }
];
const slides = [
  { name: "Barbell deadlift", amount: 120, unit: "KG" },
  { name: "Rope intervals", amount: 30, unit: "SEC" },
  { name: "Mobility flow", amount: 40, unit: "MIN" }
];
const tour = [
  { name: "The barbell floor", image: "weightroom.webp", text: "Racks, free weights, and lifting platforms give each group a dedicated place to work.", alt: "Lifter on the free-weight floor" },
  { name: "The conditioning lane", image: "floor.webp", text: "Air bikes and battle ropes share a lane for intervals, circuits, and coached conditioning.", alt: "A row of air bikes inside the gym" },
  { name: "The movement space", image: "mobility.webp", text: "A quieter stretch of floor for movement prep, guided mobility, and cooling down after a lift.", alt: "A coach working with a member on floor mobility" }
];
const reviews = [
  { name:"Maya R.", rating:5, color:"#cbd6ad", text:"I came in unsure how to set up the rack. By the end of my first class I could do it myself, and I knew exactly what to practise next." },
  { name:"Arjun K.", rating:5, color:"#d4c9b5", text:"The morning conditioning class fits before work. I like knowing the stations and timings before we start." },
  { name:"Leah M.", rating:4.5, color:"#b9ced5", text:"Move Well is the class I keep coming back to. The coach remembers where I got stuck last week and gives me time to work on it." },
  { name:"Dev P.", rating:5, color:"#d6bcc8", text:"I joined for the free weights. The small strength group ended up being my favourite part of the week." },
  { name:"Nina S.", rating:4.5, color:"#d5d8a4", text:"I can train on my own on Sundays and still get a coach to check my technique during the week." }
];
const days = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const times = [
  ["06:30","12:15","18:00"], ["07:00","12:15","18:30"], ["06:30","12:15","18:00"],
  ["07:00","12:15","18:30"], ["06:30","12:15","17:30"], ["08:00","10:00","12:00"], ["09:00","10:30","12:00"]
];
const weeklyClasses = days.flatMap((day, dayIndex) => times[dayIndex].map((time, slot) => ({
  id: dayIndex + "-" + slot, day, dayIndex, time, program: (dayIndex + slot) % programs.length
})));
const dialog = $("#dialog");
const dialogBody = $("#dialog-body");
let dialogTrigger;
let activeDay = (new Date().getDay() + 6) % 7;

function readSession(key) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
function saveSession(key, value) {
  try { sessionStorage.setItem(key, value); } catch { /* Restricted browser storage is optional. */ }
}
function countTo(node, end, start = 0, duration = 700) {
  if (node._frame) cancelAnimationFrame(node._frame);
  if (reducedMotion.matches || start === end) { node.textContent = end; return; }
  const began = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - began) / duration);
    node.textContent = Math.round(start + (end - start) * (1 - Math.pow(1 - t, 3)));
    if (t < 1) node._frame = requestAnimationFrame(frame);
  }
  node._frame = requestAnimationFrame(frame);
}

function playEntrance(replay = false) {
  if (reducedMotion.matches || (!replay && (readSession("repform-entered") || location.hash))) return;
  const intro = $("#entrance");
  const ring = $("#ring");
  let frameId, ended = false;
  const filled = new Image();
  filled.src = assets + "deadlift.webp";
  ring.innerHTML = Array.from({length:18}, (_, i) => '<div class="ring-tile" style="--angle:' + (i * 20) + 'deg;--delay:' + (Math.min(i, 18 - i) * 17) + 'ms"><img alt="" src="assets/ring/' + String(i + 1).padStart(2,"0") + '.webp"></div>').join("");
  intro.classList.remove("leaving","flying");
  intro.hidden = false;
  document.body.style.overflow = "hidden";
  const outside = [$(".site-header"), $("main"), $("footer"), $(".skip-link")];
  outside.forEach(el => el.inert = true);
  const finish = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(frameId);
    clearTimeout(deadline);
    intro.classList.add("leaving");
    $(".hero").classList.remove("hero-arriving");
    requestAnimationFrame(() => $(".hero").classList.add("hero-arriving"));
    document.removeEventListener("keydown", onKey);
    setTimeout(() => {
      intro.hidden = true;
      document.body.style.overflow = "";
      outside.forEach(el => el.inert = false);
      if (intro.contains(document.activeElement)) $(".brand").focus({preventScroll:true});
      saveSession("repform-entered","1");
      countTo($("#lift-value"), slides[currentSlide].amount);
    }, reducedMotion.matches ? 0 : 420);
  };
  const onKey = event => { if (event.key === "Escape") finish(); };
  document.addEventListener("keydown", onKey);
  $("#skip-intro").onclick = finish;
  const deadline = setTimeout(finish, 3800);
  const began = performance.now();
  function frame(now) {
    const elapsed = now - began;
    const ready = filled.complete && (document.readyState === "complete" || elapsed > 2100);
    const t = Math.min(ready ? 1 : .94, elapsed / 1850);
    const value = Math.min(100, Math.floor(t * 100));
    $("#intro-count").textContent = value;
    $(".intro-track i").style.transform = "scaleX(" + t + ")";
    ring.style.transform = "rotateY(" + (-110 + 110 * (1 - Math.pow(1-t,1.45))) + "deg)";
    $("#intro-status").textContent = value < 55 ? "Warming up the floor" : "Opening the club";
    if (t >= 1) {
      intro.classList.add("flying");
      setTimeout(finish, 320);
    } else frameId = requestAnimationFrame(frame);
  }
  frameId = requestAnimationFrame(frame);
}

const tickerItems = ["Strength training","Conditioning","Personal coaching","Mobility & recovery","Open gym"];
const tickerChunk = '<div class="ticker-chunk">' + tickerItems.map(name => '<span>' + name.toUpperCase() + '<b>✳</b></span>').join("") + '</div>';
$(".ticker-track").innerHTML = tickerChunk.repeat(4);
let currentSlide = 0;
const slideButtons = $$(".slide-bars button");
slideButtons.forEach((btn, index) => btn.addEventListener("click", () => {
  if (index === currentSlide) return;
  currentSlide = index;
  $$(".hero-photo").forEach((image, i) => image.classList.toggle("current", i === index));
  slideButtons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  $("#slide-number").textContent = String(index + 1).padStart(2, "0");
  $("#lift-name").textContent = slides[index].name;
  $("#lift-unit").textContent = slides[index].unit;
  countTo($("#lift-value"), slides[index].amount, Number($("#lift-value").textContent), 520);
}));

function closeMenu() {
  $(".menu-toggle").setAttribute("aria-expanded","false");
  $(".menu-toggle").setAttribute("aria-label","Open navigation");
  $("#mobile-nav").hidden = true;
}
$(".menu-toggle").addEventListener("click", () => {
  if (!$("#mobile-nav").hidden) return closeMenu();
  $("#mobile-nav").hidden = false;
  $(".menu-toggle").setAttribute("aria-expanded","true");
  $(".menu-toggle").setAttribute("aria-label","Close navigation");
});
$("#mobile-nav").addEventListener("click", closeMenu);
document.addEventListener("keydown", event => { if (event.key === "Escape" && !$("#mobile-nav").hidden) { closeMenu(); $(".menu-toggle").focus(); } });
matchMedia("(min-width:701px)").addEventListener("change", closeMenu);

function openDialog(html) {
  if (!dialog.open) dialogTrigger = document.activeElement;
  dialogBody.innerHTML = html;
  if (!dialog.open) {
    closeMenu();
    dialog.showModal();
    document.body.classList.add("modal-open");
  }
  dialog.scrollTop = 0;
  $(".dialog-close").focus({preventScroll:true});
}
$(".dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  const box = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
});
dialog.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  if (dialogTrigger?.isConnected) dialogTrigger.focus({preventScroll:true});
});
function levelBars(level) {
  return '<span aria-hidden="true" class="level-bars">' + [1,2,3].map(i => '<i class="' + (i <= level ? "on" : "") + '"></i>').join("") + '</span>';
}
$("#program-grid").innerHTML = programs.map((p,i) => `
  <button type="button" class="program-card" data-program="${i}" aria-label="Explore ${p.name}">
    <img src="assets/${p.image}" alt="${p.alt}" loading="lazy">
    <span class="card-tag">${levelBars(p.bars)} ${p.level}</span>
    <span class="card-base"><span><strong>${p.name}</strong><span class="card-meta">${p.format} · ${p.duration} min</span></span><span class="card-open" aria-hidden="true">↗</span></span>
  </button>`).join("");
function showProgram(index) {
  const p = programs[index];
  openDialog(`<img class="dialog-image" src="assets/${p.image}" alt="${p.alt}"><div class="dialog-content"><div class="dialog-eyebrow">${p.format}</div><h2 id="dialog-title">${p.name}</h2><p>${p.intro}</p><dl class="details-list"><div><dt>Training level</dt><dd>${p.level}</dd></div><div><dt>Session</dt><dd>${p.duration} min · Up to ${p.group}</dd></div></dl><h3>Your first session</h3><p>${p.session}</p><button class="button lime" data-program-trial="${index}">Try this program ↗</button></div>`);
}
$("#program-grid").addEventListener("click", e => { const card = e.target.closest("[data-program]"); if (card) showProgram(Number(card.dataset.program)); });
$("#compare").addEventListener("click", () => openDialog(`<div class="dialog-content"><div class="dialog-eyebrow">Training programs</div><h2 id="dialog-title">Compare disciplines.</h2><div class="comparison">${programs.map((p,i) => `<article><h3>${p.name}</h3><p>${p.level} · ${p.duration} minutes · Up to ${p.group} people</p><p>${p.session}</p><button class="text-link" data-details="${i}">Program details ↗</button></article>`).join("")}</div></div>`));
let tourIndex = 0;
function showTour(index = 0) {
  tourIndex = (index + tour.length) % tour.length;
  const photo = tour[tourIndex];
  openDialog(`<img class="tour-photo" src="assets/${photo.image}" alt="${photo.alt}"><div class="dialog-content"><div class="dialog-eyebrow">Club tour · ${tourIndex + 1} / ${tour.length}</div><h2 id="dialog-title">${photo.name}</h2><p>${photo.text}</p><div class="dialog-buttons"><button class="text-link" data-trial>Plan a visit ↗</button><div class="small-nav"><button aria-label="Previous club photo" data-tour-step="-1">‹</button><button aria-label="Next club photo" data-tour-step="1">›</button></div></div></div>`);
}
$("#tour-open").addEventListener("click", () => showTour());
$("[data-tour]").addEventListener("click", () => showTour());

let plateLoad = 60;
const plateSizes = [25,20,15,10,5,2.5,1.25];
function updateBar() {
  let perSide = (plateLoad - 20) / 2;
  const pairs = [];
  for (const size of plateSizes) {
    const quantity = Math.floor(perSide / size);
    if (quantity) pairs.push({size, quantity});
    perSide -= quantity * size;
  }
  const discs = pairs.map(p => ('<i style="height:' + (20+p.size*2) + 'px"></i>').repeat(p.quantity)).join("");
  $$(".bar-side").forEach(side => side.innerHTML = discs);
  $("#bar-load").textContent = plateLoad + " kg";
  $(".plate-legend").textContent = pairs.length ? "Each side: " + pairs.map(p => p.quantity + " × " + p.size + " kg").join(" + ") + "." : "Empty bar. Add weight to see the plates on each side.";
  $("[data-load='-2.5']").disabled = plateLoad <= 20;
  $("[data-load='2.5']").disabled = plateLoad >= 220;
}
$("#plate-open").addEventListener("click", () => {
  openDialog('<div class="dialog-content"><div class="dialog-eyebrow">Barbell floor</div><h2 id="dialog-title">Load the bar.</h2><p>Choose a total weight to see the plates on each side of a 20 kg barbell.</p><div class="stepper"><button data-load="-2.5" aria-label="Remove 2.5 kilograms">−</button><output id="bar-load"></output><button data-load="2.5" aria-label="Add 2.5 kilograms">+</button></div><div class="bar-preview" aria-hidden="true"><div class="bar-side"></div><div class="bar-side"></div></div><p class="plate-legend" aria-live="polite"></p></div>');
  updateBar();
});

function renderDay() {
  $$(".day-picker button").forEach((button,i) => button.setAttribute("aria-pressed",String(i === activeDay)));
  $("#classes").innerHTML = weeklyClasses.filter(c => c.dayIndex === activeDay).map(c => {
    const p = programs[c.program];
    return `<div class="class-row"><span class="class-time">${c.time}</span><strong class="class-name">${p.name}</strong><span class="class-detail">${p.duration} min · ${p.level}</span><button class="class-book" data-session="${c.id}" aria-label="Plan a trial for ${p.name} on ${c.day} at ${c.time}">Try class</button></div>`;
  }).join("");
}
$(".day-picker").innerHTML = days.map((day,i) => '<button type="button" data-day="' + i + '">' + day + '</button>').join("");
$(".day-picker").addEventListener("click", e => { const b = e.target.closest("[data-day]"); if (b) { activeDay = Number(b.dataset.day); renderDay(); } });
renderDay();
function upcoming(c) {
  const now = new Date();
  const date = new Date(now);
  const [hours,minutes] = c.time.split(":").map(Number);
  date.setHours(hours,minutes,0,0);
  date.setDate(date.getDate() + (c.dayIndex - (now.getDay()+6)%7 + 7)%7);
  if (date <= now) date.setDate(date.getDate()+7);
  return date;
}
function sessionLabel(c) {
  return upcoming(c).toLocaleDateString("en-GB",{weekday:"short",month:"short",day:"numeric"}) + " · " + c.time + " · " + programs[c.program].name;
}
function showTrial(plan = "", programIndex = null, sessionId = null) {
  const choices = weeklyClasses.filter(c => programIndex === null || c.program === programIndex).sort((a,b) => upcoming(a)-upcoming(b));
  const options = choices.map(c => '<option value="' + c.id + '"' + (sessionId === c.id ? ' selected' : '') + '>' + sessionLabel(c) + '</option>').join("");
  openDialog(`<div class="dialog-content"><div class="dialog-eyebrow">Free trial · Demo booking</div><h2 id="dialog-title">Plan your visit.</h2><p>Pick a session for your first visit to Repform.</p><form id="trial-form"><label class="form-field"><span>Membership interest</span><select name="plan"><option${plan === "Coached club" ? " selected" : ""}>Coached club</option><option${plan === "Open gym" ? " selected" : ""}>Open gym</option></select></label><label class="form-field"><span>Trial session</span><select name="session" required>${options}</select></label><p class="form-note">This demo saves a trial plan in this browser tab. No reservation or payment is taken.</p><button class="button lime" type="submit">Save trial plan ↗</button></form></div>`);
  $("#trial-form").addEventListener("submit", e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const c = weeklyClasses.find(item => item.id === data.get("session"));
    const membership = data.get("plan") === "Open gym" ? "Open gym" : "Coached club";
    const label = sessionLabel(c);
    saveSession("repform-trial",JSON.stringify({classId:c.id, date:upcoming(c).toISOString(), membership}));
    openDialog(`<div class="dialog-content"><div class="dialog-eyebrow">Trial plan · Demo</div><h2 id="dialog-title">Your session plan.</h2><p>${label}</p><dl class="details-list"><div><dt>Membership</dt><dd>${membership}</dd></div><div><dt>Session length</dt><dd>${programs[c.program].duration} minutes</dd></div></dl><p>Bring a water bottle and training shoes. Allow ten minutes to see the space before class.</p><div class="dialog-buttons"><button type="button" class="button lime" data-done>Done</button><button type="button" class="text-link" data-edit-trial>Edit plan</button></div></div>`);
    $("[data-edit-trial]").onclick = () => showTrial(membership,null,c.id);
  });
}
document.addEventListener("click", e => {
  const button = e.target.closest("button");
  if (!button) return;
  const d = button.dataset;
  if ("trial" in d) {
    let prior;
    try { prior = JSON.parse(readSession("repform-trial")); } catch { prior = null; }
    showTrial(d.trial || prior?.membership || "", null, prior?.classId);
  }
  if ("session" in d) showTrial("",null,d.session);
  if ("programTrial" in d) showTrial("",Number(d.programTrial));
  if ("details" in d) showProgram(Number(d.details));
  if ("tourStep" in d) { showTour(tourIndex + Number(d.tourStep)); $('[data-tour-step="'+d.tourStep+'"]').focus({preventScroll:true}); }
  if ("load" in d) { plateLoad = Math.min(220,Math.max(20,plateLoad + Number(d.load))); updateBar(); }
  if ("done" in d) dialog.close();
});

function starStrip(value, id) {
  const path = "M10 1.5l2.5 5.2 5.8.9-4.2 4.1 1 5.8-5.1-2.7-5.1 2.7 1-5.8-4.2-4.1 5.8-.9z";
  return `<svg class="stars" width="99" height="18" viewBox="0 0 110 20" role="img" aria-label="${value} out of 5 stars"><defs><linearGradient id="stars-${id}"><stop offset="${value/5*100}%" stop-color="#cefa44"/><stop offset="${value/5*100}%" stop-color="#626855"/></linearGradient><path id="star-${id}" d="${path}"/></defs><g fill="url(#stars-${id})"><path d="${Array.from({length:5},(_,i) => path.replace("M10","M"+(10+22*i))).join(" ")}"/></g></svg>`;
}
$("#review-score").textContent = (reviews.reduce((sum,r) => sum+r.rating,0)/reviews.length).toFixed(1) + " / 5";
$(".review-track").innerHTML = reviews.map((r,i) => `<article class="review-card">${starStrip(r.rating,i)}<p>“${r.text}”</p><div class="review-person"><span aria-hidden="true" class="avatar" style="--avatar:${r.color}">${r.name.split(" ").map(n=>n[0]).join("")}</span><span>${r.name}</span></div></article>`).join("");
const viewport = $(".review-viewport");
const dots = $(".review-dots");
let reviewIndex = 0, reviewPages = 1, reviewStride = 1, autoOn = !reducedMotion.matches, autoTimer, inView = false, drag;
function paintReviewDots() {
  $$(".review-dots button").forEach((b,i) => b.setAttribute("aria-current",String(i === reviewIndex)));
}
function measureReviews() {
  const w = $(".review-card").getBoundingClientRect().width;
  reviewStride = w + 16;
  const visible = Math.max(1,Math.round((viewport.clientWidth+16)/reviewStride));
  reviewPages = Math.max(1,reviews.length-visible+1);
  reviewIndex = Math.min(reviewPages-1,Math.round(viewport.scrollLeft/reviewStride));
  dots.innerHTML = Array.from({length:reviewPages}, (_,i) => '<button aria-label="Show review group ' + (i+1) + '" data-review="' + i + '"></button>').join("");
  paintReviewDots();
}
function moveReview(index) {
  reviewIndex = (index + reviewPages) % reviewPages;
  viewport.scrollTo({left:reviewIndex*reviewStride,behavior:reducedMotion.matches ? "instant" : "smooth"});
  paintReviewDots();
}
function scheduleAutoplay() {
  clearInterval(autoTimer);
  if (autoOn && inView && !document.hidden && !drag && !$(".reviews-inner").matches(":focus-within") && !viewport.matches(":hover")) autoTimer = setInterval(() => moveReview(reviewIndex+1),5500);
  $("#review-play").textContent = autoOn ? "Ⅱ" : "▶";
  $("#review-play").setAttribute("aria-label",autoOn ? "Pause review autoplay" : "Play review autoplay");
}
new ResizeObserver(measureReviews).observe(viewport);
new IntersectionObserver(entries => { inView = entries[0].isIntersecting; scheduleAutoplay(); },{threshold:.15}).observe(viewport);
$("#review-prev").onclick = () => moveReview(reviewIndex-1);
$("#review-next").onclick = () => moveReview(reviewIndex+1);
$("#review-play").onclick = () => { autoOn = !autoOn; scheduleAutoplay(); };
dots.onclick = e => { const b = e.target.closest("[data-review]"); if (b) moveReview(Number(b.dataset.review)); };
viewport.addEventListener("scroll", () => { reviewIndex = Math.min(reviewPages-1,Math.max(0,Math.round(viewport.scrollLeft/reviewStride))); paintReviewDots(); },{passive:true});
viewport.addEventListener("keydown",e => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); moveReview(reviewIndex + (e.key === "ArrowRight" ? 1 : -1)); }
});
viewport.addEventListener("pointerdown", e => {
  if (e.pointerType !== "mouse" || e.button !== 0) return;
  drag = {x:e.clientX, start:viewport.scrollLeft};
  viewport.setPointerCapture(e.pointerId);
  viewport.classList.add("dragging");
  scheduleAutoplay();
});
viewport.addEventListener("pointermove", e => { if (drag) viewport.scrollLeft = drag.start + drag.x - e.clientX; });
function endDrag() {
  if (!drag) return;
  drag = null; viewport.classList.remove("dragging");
  moveReview(Math.min(reviewPages-1,Math.max(0,Math.round(viewport.scrollLeft/reviewStride))));
  scheduleAutoplay();
}
viewport.addEventListener("pointerup",endDrag);
viewport.addEventListener("lostpointercapture",endDrag);
for (const event of ["pointerenter","pointerleave","focusin","focusout"]) $(".reviews-inner").addEventListener(event, () => setTimeout(scheduleAutoplay,0));
document.addEventListener("visibilitychange",scheduleAutoplay);
reducedMotion.addEventListener("change", () => { autoOn = !reducedMotion.matches; scheduleAutoplay(); if (reducedMotion.matches && !$("#entrance").hidden) $("#skip-intro").click(); });

const statsObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { countTo(entry.target, Number(entry.target.dataset.count)); statsObserver.unobserve(entry.target); }
}),{threshold:.65});
$$("[data-count]").forEach(node => statsObserver.observe(node));
const club = $(".club-section");
let bendFrame = 0;
function updateBend() {
  bendFrame = 0;
  if (reducedMotion.matches) return;
  const box = club.getBoundingClientRect();
  if (box.bottom >= 0 && box.top <= innerHeight) {
    const progress = (innerHeight - box.top) / (innerHeight + box.height);
    club.style.setProperty("--bend",(1 + Math.sin(progress*Math.PI)*8) + "%");
    const curve = .02 + .12 * Math.sin(progress*Math.PI);
    $("#bend-path").setAttribute("d","M0 0 Q.5 " + curve + " 1 0 L1 1 Q.5 " + (1-curve) + " 0 1 Z");
  }
}
window.addEventListener("scroll", () => { if (!bendFrame) bendFrame = requestAnimationFrame(updateBend); },{passive:true});
$("#replay-intro").addEventListener("click", () => { window.scrollTo({top:0,behavior:"instant"}); playEntrance(true); });
const revealObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add("revealed");
    revealObserver.unobserve(entry.target);
  }
},{threshold:.12});
$$(".program-card,.club-copy,.schedule .section-head,.reviews-inner .section-head,.plans article").forEach(el => revealObserver.observe(el));
playEntrance();
