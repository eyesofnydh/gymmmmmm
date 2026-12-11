"use strict";

const $ = (selector, within = document) => within.querySelector(selector);
const $$ = (selector, within = document) => [...within.querySelectorAll(selector)];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const programs = [
  { name: "Weight training", image: "lifting.webp", alt: "A lifter setting up a barbell deadlift", level: "All levels", bars: 2, duration: 50, format: "Free weights", intro: "Learn to squat, press and lift with dumbbells and barbells. A trainer helps you choose your starting weight and checks your form.", session: "Warm up together, practise one lift, then try a short set with dumbbells.", group: 8 },
  { name: "Cardio", image: "conditioning.webp", alt: "An athlete training with battle ropes", level: "High energy", bars: 3, duration: 45, format: "Group class", intro: "Take turns on the bikes, battle ropes and exercise mats. Work for a short round, catch your breath and start again at your own pace.", session: "Try each station with the trainer before the group begins the circuit.", group: 12 },
  { name: "Stretching", image: "mobility.webp", alt: "A trainer guiding a seated stretch", level: "Gentle", bars: 1, duration: 40, format: "Mat class", intro: "Make time for your hips, shoulders and back. Your trainer guides the group through a series of stretches on the mat.", session: "Start with gentle movement, then work through seated and standing stretches.", group: 10 },
  { name: "Personal training", image: "coaching.webp", alt: "A trainer helping a member use suspension straps", level: "All levels", bars: 2, duration: 60, format: "One-to-one", intro: "Work with a trainer on your own goals. Tell them about the time you have and the exercises you enjoy, then build a routine together.", session: "Meet your trainer, go through a few movements and leave with a plan for your next workout.", group: 1 }
];
const tour = [
  { name: "The gym floor", image: "facility-wide.webp", text: "Step inside and choose an area to explore.", alt: "Wide view across the training floor" },
  { name: "The barbell floor", image: "weightroom.webp", text: "Racks, free weights, and lifting platforms give each group a dedicated place to work.", alt: "Lifter on the free-weight floor" },
  { name: "The cardio area", image: "floor.webp", text: "Use the bikes for a warm-up or join a group circuit on the ropes and mats.", alt: "A row of air bikes inside the gym" },
  { name: "The stretching area", image: "mobility.webp", text: "Roll out a mat for a guided stretch or a few quiet minutes after your workout.", alt: "A trainer working with a member on a seated stretch" }
];
const reviews = [
  { name:"Maya R.", image:"mindset.webp", rating:5, color:"#cbd6ad", text:"I came in unsure how to set up the rack. By the end of my first class I could do it myself, and I knew exactly what to practise next." },
  { name:"Arjun K.", image:"floor.webp", rating:5, color:"#d4c9b5", text:"The morning cardio class fits before work. I like knowing the stations and timings before we start." },
  { name:"Leah M.", image:"mobility.webp", rating:4.5, color:"#b9ced5", text:"I keep coming back for the stretching class. The trainer remembers where I got stuck last week and gives me time to work on it." },
  { name:"Dev P.", image:"grip.webp", rating:5, color:"#d6bcc8", text:"I joined for the free weights. The small strength group ended up being my favourite part of the week." },
  { name:"Nina S.", image:"weightroom.webp", rating:4.5, color:"#d5d8a4", text:"I can train on my own on Sundays and still get a coach to check my technique during the week." }
];
const days = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const dayNames = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const times = [
  ["06:30","12:15","18:00"], ["07:00","12:15","18:30"], ["06:30","12:15","18:00"],
  ["07:00","12:15","18:30"], ["06:30","12:15","17:30"], ["08:00","10:00","12:00"], ["09:00","10:30","12:00"]
];
const groupPrograms = programs.map((_, index) => index).filter(index => programs[index].group > 1);
const personalTraining = programs.findIndex(program => program.group === 1);
const weeklyClasses = days.flatMap((day, dayIndex) => [
  ...times[dayIndex].map((time, slot) => ({
    id: dayIndex + "-" + slot, day, dayIndex, time, program: groupPrograms[(dayIndex + slot) % groupPrograms.length]
  })),
  {id: dayIndex + "-pt", day, dayIndex, time: "16:00", program: personalTraining}
].sort((a, b) => a.time.localeCompare(b.time)));
const dialog = $("#dialog");
const dialogBody = $("#dialog-body");
let dialogTrigger;
const indiaOffset = 330 * 60_000;
const sessionDate = new Intl.DateTimeFormat("en-IN", {timeZone:"Asia/Kolkata",weekday:"short",month:"short",day:"numeric"});
let activeDay = (new Date(Date.now() + indiaOffset).getUTCDay() + 6) % 7;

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
function openDialog(html, trigger = document.activeElement) {
  closeAnimation?.cancel();
  closeAnimation = null;
  delete dialog.dataset.closing;
  if (!dialog.open) dialogTrigger = trigger;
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
  const scroller = event.target.closest?.(".profile-cover + #trial-panel") || dialog;
  const atTop = scroller.scrollTop <= 0;
  const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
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
  <button type="button" class="program-card" data-photo-reveal data-program="${i}" aria-label="Explore ${p.name}">
    <span class="story-frame"><img src="assets/images/${p.image}" alt="${p.alt}" loading="lazy"></span>
    <span class="card-base" data-caption>
      <span><strong>${p.name}</strong><span class="card-meta">${p.format} · ${p.duration} min</span></span>
      <span class="card-open" aria-hidden="true">↗</span>
    </span>
    <span class="card-tag">${levelBars(p.bars)} ${p.level}</span>
  </button>`).join("");
function sessionPicker(index) {
  const sessions = weeklyClasses.filter(c => c.program === index).sort((a,b) => upcoming(a)-upcoming(b)).slice(0,3);
  const rows = sessions.map(c => `<button type="button" data-program-trial="${index}" data-class-id="${c.id}">
    <span>${sessionDate.format(upcoming(c))}</span><strong>${c.time} IST</strong><span aria-hidden="true">↗</span></button>`);
  return `<fieldset class="session-picker"><legend>Choose a free trial session</legend>${rows.join("")}</fieldset>`;
}
function openProfile(image, alt, content, trigger, portrait = false) {
  openDialog(`<div class="trial-cover profile-cover"><img class="${portrait ? "coach-portrait" : ""}" src="assets/images/${image}" alt="${alt}"></div>
    <div id="trial-panel"><div class="trial-step profile-step">${content}</div></div>`, trigger);
}
function showProgram(index, trigger = document.activeElement) {
  const p = programs[index];
  const share = new URL("https://wa.me/");
  share.searchParams.set("text", `${p.name} at Repform · ${p.duration} min of ${p.format.toLowerCase()}. ${p.session}`);
  openProfile(p.image, p.alt, `
    <div class="dialog-eyebrow">${p.format}</div><h2 id="dialog-title">${p.name}</h2><p>${p.intro}</p>
    <dl class="details-list"><div><dt>Training level</dt><dd>${p.level}</dd></div><div><dt>Session</dt><dd>${p.duration} min · ${p.group === 1 ? "One-to-one" : "Up to " + p.group + " people"}</dd></div></dl>
    <h3>Your first session</h3><p>${p.session}</p>
    ${sessionPicker(index)}
    <a class="text-link" href="${share.href}" target="_blank" rel="noopener noreferrer">Share on WhatsApp ↗</a>`, trigger);
}
$("#program-grid").addEventListener("click", e => { const card = e.target.closest("[data-program]"); if (card) showProgram(Number(card.dataset.program), card); });
function showComparison() {
  const rows = programs.map((p,i) => `<button type="button" class="compare-choice" data-compare-program="${i}">
    <span><strong>${p.name}</strong><small>${p.level} · ${p.duration} min · ${p.group === 1 ? "One-to-one" : "Up to " + p.group + " people"}</small></span>
    <span aria-hidden="true">↗</span></button>`).join("");
  openProfile("facility-wide.webp", "", `<div class="dialog-eyebrow">Training programs</div>
    <h2 id="dialog-title" tabindex="-1">Compare programs<span>.</span></h2>
    <p>Choose a program to see its trial times.</p><div class="compare-options">${rows}</div>`, $("#compare"));
  $("#dialog-title").focus({preventScroll:true});
}
$("#compare").addEventListener("click", showComparison);
function chooseComparedProgram(index) {
  const p = programs[index];
  openProfile(p.image, p.alt, `<button class="text-link compare-back" data-back-compare="${index}">← All programs</button>
    <div class="dialog-eyebrow">${p.format} · ${p.duration} min</div>
    <h2 id="dialog-title" tabindex="-1">${p.name}<span>.</span></h2><p>${p.session}</p>${sessionPicker(index)}`, $("#compare"));
  $("#dialog-title").focus({preventScroll:true});
}
function showTour(event) {
  const photos = tour.map((stop,i) => `<img class="tour-photo${i ? "" : " current"}" src="assets/images/${stop.image}" alt="${stop.alt}" aria-hidden="${i !== 0}">`).join("");
  openDialog(`<section class="walkthrough">
    <div class="walk-scene">${photos}</div>
    <div class="walk-header"><button type="button" data-walk-back disabled>← Back</button><span>Club tour</span></div>
    <div class="walk-markers"><button type="button"></button><button type="button"></button></div>
    <div class="walk-caption" aria-live="polite" aria-atomic="true"><div class="eyebrow"></div>
      <h2 id="dialog-title" tabindex="-1"></h2><p></p></div>
    <button class="text-link walk-trial" type="button" data-trial>Plan a visit ↗</button></section>`, event.currentTarget);
  const scene = $(".walkthrough", dialog);
  const markers = $$(".walk-markers button", scene);
  const images = $$(".tour-photo", scene);
  const back = $("[data-walk-back]", scene);
  const visited = [];
  let current = 0, request = 0;
  function paint() {
    const stop = tour[current];
    images.forEach((image,i) => {
      image.classList.toggle("current",i === current);
      image.setAttribute("aria-hidden",String(i !== current));
    });
    markers.forEach((marker,i) => {
      const target = (current + (i ? -1 : 1) + tour.length) % tour.length;
      marker.textContent = tour[target].name;
      marker.setAttribute("aria-label",tour[target].name);
      marker.onclick = () => travel(target,false);
    });
    back.disabled = !visited.length;
    $(".walk-caption .eyebrow",scene).textContent = "Stop " + (current+1) + " / " + tour.length;
    $("#dialog-title",scene).textContent = stop.name;
    $(".walk-caption p",scene).textContent = stop.text;
  }
  async function travel(target, returning) {
    const ticket = ++request;
    try { await images[target].decode(); } catch { return; }
    if (ticket !== request || !scene.isConnected || !dialog.open) return;
    if (returning) visited.pop();
    else visited.push(current);
    current = target;
    paint();
    if (document.activeElement === back && back.disabled) $("#dialog-title",scene).focus({preventScroll:true});
  }
  back.onclick = () => travel(visited[visited.length-1],true);
  paint();
}
$$("[data-tour]").forEach(button => button.addEventListener("click", showTour));

const trainers = [
  {name:"Arjun Nair", specialty:"Strength", image:"trainer-strength.webp", program:0, approach:"Start with the setup. Each session builds from a repeatable stance and grip to a weight you can move with control."},
  {name:"Maya D’Souza", specialty:"Cardio", image:"trainer-conditioning.webp", program:1, approach:"Find a pace you can repeat. Work and rest intervals are adjusted across the ropes, bikes, and floor stations."},
  {name:"Kabir Shah", specialty:"Stretching", image:"trainer-mobility.webp", program:2, approach:"Explore one movement at a time. Slow, controlled repetitions help you work on the positions you need for your next lift."}
];
const trainerGrid = $("#trainer-grid");
trainerGrid.innerHTML = trainers.map((coach,i) => `
  <button class="trainer-card" data-photo-reveal data-coach="${i}" type="button" aria-label="Meet ${coach.name}, ${coach.specialty} coach">
    <span class="story-frame"><img src="assets/images/${coach.image}" width="832" height="1040" alt="" loading="lazy"></span>
    <span class="trainer-caption" data-caption>
      <span><small>${coach.specialty} coach</small><strong>${coach.name}</strong></span>
      <span class="profile-plus" aria-hidden="true">↗</span>
    </span>
  </button>`).join("");
trainerGrid.addEventListener("click", event => {
  const card = event.target.closest("[data-coach]");
  if (!card) return;
  const coach = trainers[Number(card.dataset.coach)];
  openProfile(coach.image, "", `<div class="dialog-eyebrow">${coach.specialty} coach · Sample profile</div><h2 id="dialog-title">${coach.name}</h2><p>${coach.approach}</p><dl class="details-list"><div><dt>Program</dt><dd>${programs[coach.program].name}</dd></div><div><dt>Session length</dt><dd>${programs[coach.program].duration} minutes</dd></div></dl>${sessionPicker(coach.program)}`, card, true);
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
  $("#schedule-day").textContent = dayNames[activeDay];
  $$(".day-picker button").forEach((button,i) => button.setAttribute("aria-pressed",String(i === activeDay)));
  $("#classes").innerHTML = weeklyClasses.filter(c => c.dayIndex === activeDay).map(c => {
    const p = programs[c.program];
    return `<div class="class-row"><span class="class-time">${c.time}</span><strong class="class-name">${p.name}</strong><span class="class-detail">${p.duration} min · ${p.level}</span><button class="class-book" data-session="${c.id}" aria-label="Plan a trial for ${p.name} on ${c.day} at ${c.time}">Try class</button></div>`;
  }).join("");
  positionDayHighlight();
}
dayPicker.innerHTML = days.map((day,i) => '<button type="button" aria-controls="classes" aria-label="' + dayNames[i] + '" data-day="' + i + '">' + day + '</button>').join("");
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
  const now = Date.now();
  const local = new Date(now + indiaOffset);
  const [hours,minutes] = c.time.split(":").map(Number);
  const daysAhead = (c.dayIndex - (local.getUTCDay()+6)%7 + 7)%7;
  local.setUTCDate(local.getUTCDate() + daysAhead);
  local.setUTCHours(hours,minutes,0,0);
  const start = local.getTime() - indiaOffset;
  return new Date(start > now ? start : start + 7 * 86_400_000);
}
function sessionLabel(c) {
  return sessionDate.format(upcoming(c)) + " · " + c.time + " IST · " + programs[c.program].name;
}
function showTrial(plan = "", programIndex = null, sessionId = null, trigger = document.activeElement) {
  const choices = weeklyClasses.filter(c => programIndex === null || c.program === programIndex).sort((a,b) => upcoming(a)-upcoming(b));
  const options = choices.map(c => '<option value="' + c.id + '"' + (sessionId === c.id ? ' selected' : '') + '>' + sessionLabel(c) + '</option>').join("");
  const wasOpen = Boolean(dialog.open && $("#trial-panel"));
  if (!wasOpen) {
    openDialog(`<div class="trial-cover" aria-hidden="true"></div><div id="trial-panel"></div>`, trigger);
  }
  function renderStep(title, content) {
    const panel = $("#trial-panel");
    panel.innerHTML = `<div class="trial-step"><div class="dialog-eyebrow">Free trial · Demo</div>
      <h2 id="dialog-title" tabindex="-1">${title}<span>.</span></h2>${content}</div>`;
    dialog.scrollTop = 0;
    panel.scrollTop = 0;
    $("#dialog-title").focus({preventScroll:true});
  }
  renderStep("Plan your visit", `<form id="trial-form">
    <label class="form-field"><span>Trial session</span><select name="session" required>${options}</select></label>
    <label class="form-field"><span>Membership interest</span><select name="plan"><option${plan === "Coached club" ? " selected" : ""}>Coached club</option><option${plan === "Open gym" ? " selected" : ""}>Open gym</option></select></label>
    <p class="form-note">Save your choices in this tab. This demo does not reserve a place.</p>
    <button class="button lime" type="submit">Save trial plan ↗</button></form>`);
  $("#trial-form").addEventListener("submit", e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const c = weeklyClasses.find(item => item.id === data.get("session"));
    const membership = data.get("plan") === "Open gym" ? "Open gym" : "Coached club";
    const label = sessionLabel(c);
    saveSession("repform-trial",JSON.stringify({classId:c.id, date:upcoming(c).toISOString(), membership}));
    renderStep("Your session plan", `<p class="trial-summary">${label}</p>
      <dl class="details-list"><div><dt>Membership</dt><dd>${membership}</dd></div><div><dt>Session length</dt><dd>${programs[c.program].duration} minutes</dd></div></dl>
      <p class="form-note">Saved in this tab. Bring training shoes and a water bottle for your first visit.</p>
      <div class="dialog-buttons"><button type="button" class="button lime" data-done>Done</button><button type="button" class="text-link" data-edit-trial>Edit plan</button></div>`);
    $("[data-edit-trial]").onclick = () => showTrial(membership,programIndex,c.id);
  });
}
document.addEventListener("click", e => {
  const button = e.target.closest("button");
  if (!button) return;
  const d = button.dataset;
  if ("trial" in d) {
    let prior;
    try { prior = JSON.parse(readSession("repform-trial")); } catch { prior = null; }
    showTrial(d.trial || prior?.membership || "", null, prior?.classId, button);
  }
  if ("session" in d) showTrial("",null,d.session,button);
  if ("programTrial" in d) showTrial("",Number(d.programTrial),d.classId);
  if ("compareProgram" in d) chooseComparedProgram(Number(d.compareProgram));
  if ("backCompare" in d) {
    showComparison();
    $(`[data-compare-program="${d.backCompare}"]`).focus();
  }
  if ("load" in d) { plateLoad = Math.min(220,Math.max(20,plateLoad + Number(d.load))); updateBar(); }
  if ("done" in d) closeDialog();
});

function starStrip(value, id) {
  const path = "M10 1.5l2.5 5.2 5.8.9-4.2 4.1 1 5.8-5.1-2.7-5.1 2.7 1-5.8-4.2-4.1 5.8-.9z";
  return `<svg class="stars" width="99" height="18" viewBox="0 0 110 20" role="img" aria-label="${value} out of 5 stars"><defs><linearGradient id="stars-${id}"><stop offset="${value/5*100}%" stop-color="#cefa44"/><stop offset="${value/5*100}%" stop-color="#626855"/></linearGradient><path id="star-${id}" d="${path}"/></defs><g fill="url(#stars-${id})"><path d="${Array.from({length:5},(_,i) => path.replace("M10","M"+(10+22*i))).join(" ")}"/></g></svg>`;
}
$("#review-score").textContent = (reviews.reduce((sum,r) => sum+r.rating,0)/reviews.length).toFixed(1) + " / 5";
$(".review-track").innerHTML = reviews.map((r,i) => `<article class="review-card" data-photo-reveal>
  <div class="story-frame"><img class="review-photo" src="assets/images/${r.image}" width="720" height="460" loading="lazy" alt=""></div>
  <div class="review-quote" data-caption>${starStrip(r.rating,i)}<blockquote>“${r.text}”</blockquote>
    <div class="review-person"><span aria-hidden="true" class="avatar" style="--avatar:${r.color}">${r.name.split(" ").map(n=>n[0]).join("")}</span><span>${r.name}</span></div>
  </div></article>`).join("");
const viewport = $(".review-viewport");
const dots = $(".review-dots");
const reviewPages = reviews.length;
let reviewIndex = 0, reviewTarget = null, reviewStride = 1, autoOn = !reducedMotion.matches, autoTimer, inView = false, drag;
let touchingReviews = false;
dots.innerHTML = reviews.map((r,i) => '<button type="button" aria-label="Read the story from ' + r.name + '" data-review="' + i + '"></button>').join("");
function paintReviewDots() {
  $$(".review-dots button").forEach((b,i) => b.setAttribute("aria-current",String(i === reviewIndex)));
}
function measureReviews() {
  const cards = viewport.querySelectorAll(".review-card");
  reviewStride = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : viewport.clientWidth;
  reviewTarget = null;
  viewport.scrollTo({left:reviewIndex * reviewStride,behavior:"instant"});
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
  drag = {x:e.clientX, start:viewport.scrollLeft, index:reviewIndex};
  viewport.setPointerCapture(e.pointerId);
  viewport.classList.add("dragging");
  scheduleAutoplay();
});
viewport.addEventListener("pointermove", e => { if (drag) viewport.scrollLeft = drag.start + drag.x - e.clientX; });
function endDrag() {
  if (!drag) return;
  const distance = viewport.scrollLeft - drag.start;
  const nearest = Math.round(viewport.scrollLeft / reviewStride);
  const destination = nearest === drag.index && Math.abs(distance) > 48 ? drag.index + Math.sign(distance) : nearest;
  drag = null; viewport.classList.remove("dragging");
  moveReview(Math.min(reviewPages-1,Math.max(0,destination)));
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
const revealObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add("revealed");
    revealObserver.unobserve(entry.target);
  }
},{threshold:.12});
$$(".section-head,[data-photo-reveal],#classes,.plans article").forEach(el => revealObserver.observe(el));
