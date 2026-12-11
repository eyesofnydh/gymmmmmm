"use strict";

const $ = (selector, within = document) => within.querySelector(selector);
const $$ = (selector, within = document) => [...within.querySelectorAll(selector)];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const programs = [
  { name: "Strength Lab", image: "lifting.webp", alt: "A lifter setting up a barbell deadlift", level: "Progressive", bars: 2, duration: 50, format: "Barbell training", intro: "Build your squat, bench, and deadlift with a coach watching your form. Your first session starts with an empty bar and a load that suits you.", session: "Warm-up, technique sets, a main lift, and accessory work.", group: 8 },
  { name: "Engine Room", image: "conditioning.webp", alt: "An athlete driving battle ropes across the training floor", level: "High intensity", bars: 3, duration: 45, format: "Conditioning", intro: "Move between ropes, bikes, and short floor intervals. Your coach scales the work and recovery periods to match your pace.", session: "Movement prep, timed stations, and a guided cooldown.", group: 12 },
  { name: "Move Well", image: "mobility.webp", alt: "A coach guiding a member through a floor stretch", level: "All levels", bars: 1, duration: 40, format: "Mobility & control", intro: "Slow down and work on the ranges you use in training. Explore steady holds and controlled movement with a coach on the mat.", session: "Joint preparation, active mobility, and floor stretches.", group: 10 }
];
const tour = [
  { name: "The barbell floor", image: "weightroom.webp", text: "Racks, free weights, and lifting platforms give each group a dedicated place to work.", alt: "Lifter on the free-weight floor" },
  { name: "The conditioning lane", image: "floor.webp", text: "Air bikes and battle ropes share a lane for intervals, circuits, and coached conditioning.", alt: "A row of air bikes inside the gym" },
  { name: "The movement space", image: "mobility.webp", text: "A quieter stretch of floor for movement prep, guided mobility, and cooling down after a lift.", alt: "A coach working with a member on floor mobility" }
];
const reviews = [
  { name:"Maya R.", image:"mindset.webp", rating:5, color:"#cbd6ad", text:"I came in unsure how to set up the rack. By the end of my first class I could do it myself, and I knew exactly what to practise next." },
  { name:"Arjun K.", image:"floor.webp", rating:5, color:"#d4c9b5", text:"The morning conditioning class fits before work. I like knowing the stations and timings before we start." },
  { name:"Leah M.", image:"mobility.webp", rating:4.5, color:"#b9ced5", text:"Move Well is the class I keep coming back to. The coach remembers where I got stuck last week and gives me time to work on it." },
  { name:"Dev P.", image:"grip.webp", rating:5, color:"#d6bcc8", text:"I joined for the free weights. The small strength group ended up being my favourite part of the week." },
  { name:"Nina S.", image:"weightroom.webp", rating:4.5, color:"#d5d8a4", text:"I can train on my own on Sundays and still get a coach to check my technique during the week." }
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

const tickerItems = ["Strength training","Conditioning","Personal coaching","Mobility & recovery","Open gym"];
const tickerChunk = '<div class="ticker-chunk">' + tickerItems.map(name => '<span>' + name.toUpperCase() + '<b>✳</b></span>').join("") + '</div>';
$(".ticker-track").innerHTML = tickerChunk.repeat(4);
const heroMedia = $(".hero-photos");
const heroImages = $$(".hero-photo", heroMedia);
const slideButtons = $$(".slide-bars button");
let requestedSlide = 0;
let currentSlide = 0;
let menuExit;

// Let the browser handle vertical scrolling and pinch zoom throughout each gallery.
function onPhotoSwipe(surface, turn) {
  let start;
  surface.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.pointerType === "mouse" || event.target.closest("button, a")) {
      start = null;
      return;
    }
    start = {id:event.pointerId, x:event.clientX, y:event.clientY};
  });
  surface.addEventListener("pointercancel", () => { start = null; });
  surface.addEventListener("pointerup", event => {
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) >= 44 && Math.abs(dx) > 1.4 * Math.abs(dy)) turn(dx < 0 ? 1 : -1);
  });
}

function settleHero() {
  document.documentElement.removeAttribute("data-photo-entry");
}

// The animated card and the resting hero share one image and the same final bounds.
heroMedia.addEventListener("animationend", event => {
  if (event.animationName === "open-photo") settleHero();
});
if (reducedMotion.matches) settleHero();
window.addEventListener("pagehide", settleHero, {once:true});
document.addEventListener("keydown", event => {
  if (event.key === "Tab" || event.key === "Escape") settleHero();
});

const lead = heroImages[0];
function recoverLeadPhoto() {
  const fallback = new URL(lead.dataset.fallback, document.baseURI).href;
  if (lead.src !== fallback) lead.src = fallback;
  else lead.style.visibility = "hidden";
}
lead.addEventListener("error", recoverLeadPhoto);
lead.addEventListener("load", () => lead.style.removeProperty("visibility"));
if (lead.complete && !lead.naturalWidth) recoverLeadPhoto();

async function selectHeroSlide(index) {
  settleHero();
  requestedSlide = index;
  if (index === currentSlide) return;
  const photo = heroImages[index];
  if (photo.dataset.src) {
    photo.src = photo.dataset.src;
    delete photo.dataset.src;
  }
  if (index !== 0) {
    try { await photo.decode(); } catch { return; }
  }
  if (index !== requestedSlide) return;
  currentSlide = index;
  heroImages.forEach((image, i) => image.classList.toggle("current", i === index));
  slideButtons.forEach((item, i) => item.setAttribute("aria-pressed", String(i === index)));
  $("#slide-number").textContent = String(index + 1).padStart(2, "0");
  $("#lift-name").textContent = programs[index].name;
  countTo($("#lift-value"), programs[index].duration, Number($("#lift-value").textContent), 350);
}
slideButtons.forEach((button, index) => button.addEventListener("click", () => selectHeroSlide(index)));
onPhotoSwipe($(".hero"), step => {
  if (!document.documentElement.hasAttribute("data-photo-entry")) {
    selectHeroSlide((requestedSlide + step + heroImages.length) % heroImages.length);
  }
});

function closeMenu(immediate = false) {
  const menu = $("#mobile-nav");
  $(".menu-toggle").setAttribute("aria-expanded","false");
  $(".menu-toggle").setAttribute("aria-label","Open navigation");
  menu.inert = true;
  if (menu.hidden) return;
  menuExit?.cancel();
  if (immediate || reducedMotion.matches || !menu.animate) {
    menu.hidden = true;
    return;
  }
  menuExit = menu.animate([{opacity:1,clipPath:"inset(0)"},{opacity:0,clipPath:"inset(0 0 95%)"}],
    {duration:170,easing:"ease-in"});
  menuExit.onfinish = () => { menu.hidden = true; menuExit = null; };
}
$(".menu-toggle").addEventListener("click", () => {
  if ($(".menu-toggle").getAttribute("aria-expanded") === "true") return closeMenu();
  menuExit?.cancel();
  menuExit = null;
  $("#mobile-nav").inert = false;
  $("#mobile-nav").hidden = false;
  $(".menu-toggle").setAttribute("aria-expanded","true");
  $(".menu-toggle").setAttribute("aria-label","Close navigation");
});
$("#mobile-nav").addEventListener("click", () => closeMenu(true));
document.addEventListener("keydown", event => { if (event.key === "Escape" && !$("#mobile-nav").hidden) { closeMenu(); $(".menu-toggle").focus(); } });
matchMedia("(min-width:901px)").addEventListener("change", () => closeMenu(true));

let closeAnimation;
function openDialog(html) {
  closeAnimation?.cancel();
  closeAnimation = null;
  delete dialog.dataset.closing;
  if (!dialog.open) dialogTrigger = document.activeElement;
  dialogBody.innerHTML = html;
  if (!dialog.open) {
    closeMenu(true);
    dialog.showModal();
    document.body.classList.add("modal-open");
    window.addEventListener("wheel", containDialogWheel, {passive:false});
  }
  dialog.scrollTop = 0;
  $(".dialog-close").focus({preventScroll:true});
}
function closeDialog() {
  if (!dialog.open || closeAnimation) return;
  if (reducedMotion.matches || !dialog.animate) { dialog.close(); return; }
  dialog.dataset.closing = "";
  const shift = matchMedia("(max-width:700px)").matches ? "translateY(36px)" : "translateY(8px) scale(.98)";
  closeAnimation = dialog.animate([{opacity:1, transform:"none"}, {opacity:0, transform:shift}],
    {duration:155, easing:"ease-in", fill:"forwards"});
  closeAnimation.onfinish = () => dialog.close();
}
$(".dialog-close").addEventListener("click", closeDialog);
dialog.addEventListener("cancel", event => { event.preventDefault(); closeDialog(); });
function onDialogBackdrop(event) {
  if (event.target !== dialog) return false;
  const box = dialog.getBoundingClientRect();
  return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
}
dialog.addEventListener("click", event => {
  if (onDialogBackdrop(event)) closeDialog();
});
function containDialogWheel(event) {
  if (!dialog.open || event.ctrlKey || event.target.closest?.("select")) return;
  const atTop = dialog.scrollTop <= 0;
  const atBottom = dialog.scrollTop + dialog.clientHeight >= dialog.scrollHeight - 1;
  if (onDialogBackdrop(event) || (event.deltaY < 0 && atTop) || (event.deltaY > 0 && atBottom)) {
    event.preventDefault();
  }
}
dialog.addEventListener("close", () => {
  if (dialog.open) return;
  closeAnimation?.cancel();
  closeAnimation = null;
  delete dialog.dataset.closing;
  document.body.classList.remove("modal-open");
  window.removeEventListener("wheel", containDialogWheel);
  if (dialogTrigger?.isConnected) dialogTrigger.focus({preventScroll:true});
});
function levelBars(level) {
  return '<span aria-hidden="true" class="level-bars">' + [1,2,3].map(i => '<i class="' + (i <= level ? "on" : "") + '"></i>').join("") + '</span>';
}
$("#program-grid").innerHTML = programs.map((p,i) => `
  <button type="button" class="program-card" data-program="${i}" aria-label="Explore ${p.name}">
    <img src="assets/images/${p.image}" alt="${p.alt}" loading="lazy">
    <span class="card-tag">${levelBars(p.bars)} ${p.level}</span>
    <span class="card-base"><span><strong>${p.name}</strong><span class="card-meta">${p.format} · ${p.duration} min</span></span><span class="card-open" aria-hidden="true">↗</span></span>
  </button>`).join("");
function showProgram(index) {
  const p = programs[index];
  const share = new URL("https://wa.me/");
  share.searchParams.set("text", `${p.name} at Repform · ${p.duration} min of ${p.format.toLowerCase()}. ${p.session}`);
  openDialog(`<img class="dialog-image" src="assets/images/${p.image}" alt="${p.alt}"><div class="dialog-content">
    <div class="dialog-eyebrow">${p.format}</div><h2 id="dialog-title">${p.name}</h2><p>${p.intro}</p>
    <dl class="details-list"><div><dt>Training level</dt><dd>${p.level}</dd></div><div><dt>Session</dt><dd>${p.duration} min · Up to ${p.group}</dd></div></dl>
    <h3>Your first session</h3><p>${p.session}</p>
    <div class="dialog-buttons"><button class="button lime" data-program-trial="${index}">Try this program ↗</button>
    <a class="text-link" href="${share.href}" target="_blank" rel="noopener noreferrer">Share on WhatsApp ↗</a></div></div>`);
}
$("#program-grid").addEventListener("click", e => { const card = e.target.closest("[data-program]"); if (card) showProgram(Number(card.dataset.program)); });
$("#compare").addEventListener("click", () => openDialog(`<div class="dialog-content"><div class="dialog-eyebrow">Training programs</div><h2 id="dialog-title">Compare disciplines.</h2><div class="comparison">${programs.map((p,i) => `<article><h3>${p.name}</h3><p>${p.level} · ${p.duration} minutes · Up to ${p.group} people</p><p>${p.session}</p><button class="text-link" data-details="${i}">Program details ↗</button></article>`).join("")}</div></div>`));
function showTour() {
  const first = tour[0];
  openDialog(`<div class="tour-window">${tour.map((photo,i) => `<img class="tour-photo${i === 0 ? " current" : ""}" src="assets/images/${photo.image}" alt="${photo.alt}" aria-hidden="${i !== 0}">`).join("")}</div><div class="dialog-content"><div class="tour-caption" aria-live="polite"><div class="dialog-eyebrow">Club tour · 1 / ${tour.length}</div><h2 id="dialog-title">${first.name}</h2><p>${first.text}</p></div><div class="dialog-buttons"><button class="text-link" data-trial>Plan a visit ↗</button><div class="small-nav"><button aria-label="Previous club photo" data-tour-step="-1">‹</button><button aria-label="Next club photo" data-tour-step="1">›</button></div></div></div>`);
  const windowEl = $(".tour-window", dialog);
  const photos = $$(".tour-photo", windowEl);
  const caption = $(".tour-caption", dialog);
  let requested = 0;
  async function turn(step) {
    requested = (requested + step + tour.length) % tour.length;
    const index = requested;
    try { await photos[index].decode(); } catch { return; }
    if (index !== requested || !dialog.open || !windowEl.isConnected) return;
    windowEl.style.setProperty("--tour-from", step > 0 ? "5%" : "-5%");
    photos.forEach((image,i) => {
      image.classList.toggle("current", i === index);
      image.setAttribute("aria-hidden", String(i !== index));
    });
    $(".dialog-eyebrow", caption).textContent = "Club tour · " + (index + 1) + " / " + tour.length;
    $("h2", caption).textContent = tour[index].name;
    $("p", caption).textContent = tour[index].text;
  }
  $$("[data-tour-step]", dialog).forEach(button => button.onclick = () => turn(Number(button.dataset.tourStep)));
  onPhotoSwipe(windowEl, turn);
}
$$("[data-tour]").forEach(button => button.addEventListener("click", showTour));

const trainers = [
  {name:"Rowan Ellis", specialty:"Strength", image:"trainer-strength.webp", program:0, approach:"Start with the setup. Each session builds from a repeatable stance and grip to a weight you can move with control."},
  {name:"Jules Morgan", specialty:"Conditioning", image:"trainer-conditioning.webp", program:1, approach:"Find a pace you can repeat. Work and rest intervals are adjusted across the ropes, bikes, and floor stations."},
  {name:"Alex Reed", specialty:"Mobility", image:"trainer-mobility.webp", program:2, approach:"Explore one movement at a time. Slow, controlled repetitions help you work on the positions you need for your next lift."}
];
const trainerGrid = $("#trainer-grid");
trainerGrid.innerHTML = trainers.map((coach,i) => `
  <button class="trainer-card" data-coach="${i}" type="button" aria-label="Meet ${coach.name}, ${coach.specialty} coach">
    <img src="assets/images/${coach.image}" width="720" height="900" alt="" loading="lazy">
    <span class="trainer-shade"></span><span class="trainer-light"></span>
    <span class="trainer-caption"><small>${coach.specialty} coach</small><strong>${coach.name}</strong><span class="trainer-program">${programs[coach.program].name}</span></span>
    <span class="profile-plus" aria-hidden="true">+</span>
  </button>`).join("");
trainerGrid.addEventListener("click", event => {
  const card = event.target.closest("[data-coach]");
  if (!card) return;
  const coach = trainers[Number(card.dataset.coach)];
  openDialog(`<img class="dialog-image coach-portrait" src="assets/images/${coach.image}" alt=""><div class="dialog-content"><div class="dialog-eyebrow">${coach.specialty} coach · Sample profile</div><h2 id="dialog-title">${coach.name}</h2><p>${coach.approach}</p><dl class="details-list"><div><dt>Program</dt><dd>${programs[coach.program].name}</dd></div><div><dt>Session length</dt><dd>${programs[coach.program].duration} minutes</dd></div></dl><button type="button" class="button lime" data-program-trial="${coach.program}">Try this session ↗</button></div>`);
});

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
  const sizes = pairs.flatMap(p => Array(p.quantity).fill(p.size));
  $$(".bar-side").forEach(side => {
    const present = new Map([...side.children].map(plate => [plate.dataset.key, plate]));
    const ordered = sizes.map((size,i) => {
      const key = size + "-" + (i - sizes.indexOf(size));
      const plate = present.get(key) || document.createElement("i");
      present.delete(key);
      plate.dataset.key = key;
      plate.style.height = (20 + size * 2) + "px";
      return plate;
    });
    present.forEach(plate => plate.remove());
    ordered.forEach((plate,i) => {
      if (side.children[i] !== plate) side.insertBefore(plate, side.children[i] || null);
    });
  });
  $("#bar-load").textContent = plateLoad + " kg";
  $(".plate-legend").textContent = pairs.length ? "Each side: " + pairs.map(p => p.quantity + " × " + p.size + " kg").join(" + ") + "." : "Empty bar. Add weight to see the plates on each side.";
  $("[data-load='-2.5']").disabled = plateLoad <= 20;
  $("[data-load='2.5']").disabled = plateLoad >= 220;
}
$("#plate-open").addEventListener("click", () => {
  openDialog('<div class="dialog-content"><div class="dialog-eyebrow">Barbell floor</div><h2 id="dialog-title">Load the bar.</h2><p>Choose a total weight to see the plates on each side of a 20 kg barbell.</p><div class="stepper"><button data-load="-2.5" aria-label="Remove 2.5 kilograms">−</button><output id="bar-load"></output><button data-load="2.5" aria-label="Add 2.5 kilograms">+</button></div><div class="bar-preview" aria-hidden="true"><div class="bar-side"></div><div class="bar-side"></div></div><p class="plate-legend" aria-live="polite"></p></div>');
  updateBar();
});

const dayPicker = $(".day-picker");
function positionDayHighlight() {
  const selected = dayPicker.children[activeDay];
  if (!selected) return;
  dayPicker.style.setProperty("--day-left",selected.offsetLeft + "px");
  dayPicker.style.setProperty("--day-width",selected.offsetWidth + "px");
  dayPicker.style.setProperty("--day-height",selected.offsetHeight + "px");
  dayPicker.classList.add("has-highlight");
}
function renderDay() {
  $$(".day-picker button").forEach((button,i) => button.setAttribute("aria-pressed",String(i === activeDay)));
  $("#classes").innerHTML = weeklyClasses.filter(c => c.dayIndex === activeDay).map(c => {
    const p = programs[c.program];
    return `<div class="class-row"><span class="class-time">${c.time}</span><strong class="class-name">${p.name}</strong><span class="class-detail">${p.duration} min · ${p.level}</span><button class="class-book" data-session="${c.id}" aria-label="Plan a trial for ${p.name} on ${c.day} at ${c.time}">Try class</button></div>`;
  }).join("");
  positionDayHighlight();
}
$(".day-picker").innerHTML = days.map((day,i) => '<button type="button" data-day="' + i + '">' + day + '</button>').join("");
dayPicker.addEventListener("click", event => {
  const button = event.target.closest("[data-day]");
  if (!button || Number(button.dataset.day) === activeDay) return;
  const next = Number(button.dataset.day);
  $("#classes").style.setProperty("--row-from", next > activeDay ? "14px" : "-14px");
  activeDay = next;
  renderDay();
});
renderDay();
new ResizeObserver(positionDayHighlight).observe(dayPicker);
document.fonts.ready.then(positionDayHighlight);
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
  if ("load" in d) { plateLoad = Math.min(220,Math.max(20,plateLoad + Number(d.load))); updateBar(); }
  if ("done" in d) closeDialog();
});

function starStrip(value, id) {
  const path = "M10 1.5l2.5 5.2 5.8.9-4.2 4.1 1 5.8-5.1-2.7-5.1 2.7 1-5.8-4.2-4.1 5.8-.9z";
  return `<svg class="stars" width="99" height="18" viewBox="0 0 110 20" role="img" aria-label="${value} out of 5 stars"><defs><linearGradient id="stars-${id}"><stop offset="${value/5*100}%" stop-color="#cefa44"/><stop offset="${value/5*100}%" stop-color="#626855"/></linearGradient><path id="star-${id}" d="${path}"/></defs><g fill="url(#stars-${id})"><path d="${Array.from({length:5},(_,i) => path.replace("M10","M"+(10+22*i))).join(" ")}"/></g></svg>`;
}
$("#review-score").textContent = (reviews.reduce((sum,r) => sum+r.rating,0)/reviews.length).toFixed(1) + " / 5";
$(".review-track").innerHTML = reviews.map((r,i) => `<article class="review-card">
  <img class="review-photo" src="assets/images/${r.image}" width="720" height="460" loading="lazy" alt="">
  <div class="review-quote">${starStrip(r.rating,i)}<p>“${r.text}”</p>
    <div class="review-person"><span aria-hidden="true" class="avatar" style="--avatar:${r.color}">${r.name.split(" ").map(n=>n[0]).join("")}</span><span>${r.name}</span></div>
  </div></article>`).join("");
const viewport = $(".review-viewport");
const dots = $(".review-dots");
let reviewIndex = 0, reviewTarget = null, reviewPages = 1, reviewStride = 1, autoOn = !reducedMotion.matches, autoTimer, inView = false, drag;
let touchingReviews = false;
function paintReviewDots() {
  $$(".review-dots button").forEach((b,i) => b.setAttribute("aria-current",String(i === reviewIndex)));
}
function measureReviews() {
  const w = $(".review-card").getBoundingClientRect().width;
  reviewStride = w + 16;
  const visible = Math.max(1,Math.round((viewport.clientWidth+16)/reviewStride));
  reviewPages = Math.max(1,reviews.length-visible+1);
  reviewTarget = null;
  reviewIndex = Math.min(reviewPages-1,Math.round(viewport.scrollLeft/reviewStride));
  dots.innerHTML = Array.from({length:reviewPages}, (_,i) => '<button aria-label="Show review group ' + (i+1) + '" data-review="' + i + '"></button>').join("");
  paintReviewDots();
}
function moveReview(index) {
  reviewTarget = (index + reviewPages) % reviewPages;
  viewport.scrollTo({left:reviewTarget*reviewStride,behavior:reducedMotion.matches ? "instant" : "smooth"});
}
function scheduleAutoplay() {
  clearInterval(autoTimer);
  if (autoOn && inView && !document.hidden && !drag && !touchingReviews && !$(".reviews-inner").matches(":focus-within") && !viewport.matches(":hover")) autoTimer = setInterval(() => moveReview(reviewIndex+1),5500);
  $("#review-play").textContent = autoOn ? "Ⅱ" : "▶";
  $("#review-play").setAttribute("aria-label",autoOn ? "Pause review autoplay" : "Play review autoplay");
}
new ResizeObserver(measureReviews).observe(viewport);
new IntersectionObserver(entries => { inView = entries[0].isIntersecting; scheduleAutoplay(); },{threshold:.15}).observe(viewport);
$("#review-prev").onclick = () => moveReview((reviewTarget ?? reviewIndex)-1);
$("#review-next").onclick = () => moveReview((reviewTarget ?? reviewIndex)+1);
$("#review-play").onclick = () => { autoOn = !autoOn; scheduleAutoplay(); };
dots.onclick = e => { const b = e.target.closest("[data-review]"); if (b) moveReview(Number(b.dataset.review)); };
viewport.addEventListener("scroll", () => {
  reviewIndex = Math.min(reviewPages-1,Math.max(0,Math.round(viewport.scrollLeft/reviewStride)));
  if (reviewTarget !== null && Math.abs(viewport.scrollLeft-reviewTarget*reviewStride)<2) reviewTarget = null;
  paintReviewDots();
},{passive:true});
viewport.addEventListener("keydown",e => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); moveReview((reviewTarget ?? reviewIndex) + (e.key === "ArrowRight" ? 1 : -1)); }
});
viewport.addEventListener("pointerdown", e => {
  reviewTarget = null;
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
// Leave both axes to the browser while a finger is on the carousel.
for (const type of ["touchstart","touchend","touchcancel"]) {
  viewport.addEventListener(type, event => {
    touchingReviews = event.touches.length > 0;
    scheduleAutoplay();
  }, {passive:true});
}
for (const event of ["pointerenter","pointerleave","focusin","focusout"]) $(".reviews-inner").addEventListener(event, () => setTimeout(scheduleAutoplay,0));
document.addEventListener("visibilitychange",scheduleAutoplay);
reducedMotion.addEventListener("change", () => { autoOn = !reducedMotion.matches; scheduleAutoplay(); if (reducedMotion.matches) settleHero(); });

const statsObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { countTo(entry.target, Number(entry.target.dataset.count)); statsObserver.unobserve(entry.target); }
}),{threshold:.65});
$$("[data-count]").forEach(node => statsObserver.observe(node));
const facilityStage = $(".facility-stage");
new IntersectionObserver(([entry]) => {
  if (entry.rootBounds) {
    facilityStage.classList.toggle("show-lane", entry.boundingClientRect.top <= entry.rootBounds.bottom);
  }
}, {rootMargin:"0px 0px -80px 0px"}).observe($(".facility-view", facilityStage));
const revealObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add("revealed");
    revealObserver.unobserve(entry.target);
  }
},{threshold:.12});
$$(".section-head,.program-card,.trainer-card,.club-copy,#classes,.review-card,.plans article,.footer-wordmark").forEach(el => revealObserver.observe(el));
