(() => {
  "use strict";

  const header = document.querySelector(".site-header");
  const programSection = document.querySelector("#programs");
  const rail = programSection.querySelector(".program-viewport");
  const track = programSection.querySelector(".program-grid");
  const cards = [...track.querySelectorAll(".program-card")];
  const previous = programSection.querySelector('[data-rail="-1"]');
  const next = programSection.querySelector('[data-rail="1"]');
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  let smoothScroll;
  let programPin;
  let selectedProgram = 0;

  // One progress model serves the native touch strip and the pinned desktop strip.
  function showProgress(progress) {
    const position = Math.max(0, Math.min(1, progress));
    selectedProgram = Math.round(position * (cards.length - 1));
    const filled = (1 + position * (cards.length - 1)) / cards.length;
    programSection.style.setProperty("--rail-progress", filled.toFixed(4));
    previous.disabled = position < .005;
    next.disabled = position > .995;
  }
  function selectProgram(index, instant = false) {
    const fraction = Math.max(0, Math.min(cards.length - 1, index)) / (cards.length - 1);
    if (programPin) {
      const top = programPin.start + fraction * (programPin.end - programPin.start);
      if (smoothScroll) smoothScroll.scrollTo(top, {immediate:instant});
      else window.scrollTo({top, behavior:instant ? "instant" : "smooth"});
    } else {
      rail.scrollTo({left:fraction * (rail.scrollWidth - rail.clientWidth),
        behavior:instant || motionPreference.matches ? "instant" : "smooth"});
    }
  }
  previous.onclick = () => selectProgram(selectedProgram - 1);
  next.onclick = () => selectProgram(selectedProgram + 1);
  rail.addEventListener("scroll", () => {
    if (!programPin) showProgress(rail.scrollLeft / Math.max(1, rail.scrollWidth - rail.clientWidth));
  }, {passive:true});
  rail.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    selectProgram(selectedProgram + (event.key === "ArrowRight" ? 1 : -1));
  });
  rail.addEventListener("focusin", event => {
    const card = event.target.closest(".program-card");
    if (!card || !programPin || !card.matches(":focus-visible")) return;
    const bounds = card.getBoundingClientRect(), windowBounds = rail.getBoundingClientRect();
    if (bounds.left < windowBounds.left - 2 || bounds.right > windowBounds.right + 2) {
      selectProgram(cards.indexOf(card), true);
    }
  });
  showProgress(0);
  const headerObserver = new IntersectionObserver(([entry]) => {
    header.classList.toggle("scrolled", !entry.isIntersecting);
  });
  headerObserver.observe(document.querySelector(".hero-eyebrow"));

  // Links, booking dialogs and touch scroll all work if an animation library fails.
  const {gsap, ScrollTrigger, Lenis} = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ignoreMobileResize:true});
  const media = gsap.matchMedia();
  const desktopMotion = "(prefers-reduced-motion:no-preference) and (hover:hover) and (pointer:fine) and (not (any-pointer:coarse))";
  const ease = "power3.out";
  const headerOffset = () => header.offsetHeight + 9;

  media.add(desktopMotion, () => {
    if (!Lenis) return;
    const lenis = new Lenis({autoRaf:false, lerp:.16, smoothWheel:true, syncTouch:false,
      prevent:node => node.matches?.("dialog, .mobile-nav, .review-viewport, .day-picker")});
    smoothScroll = lenis;
    const tick = time => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    const modal = document.querySelector("dialog");
    const lock = new MutationObserver(() => modal.open ? lenis.stop() : lenis.start());
    lock.observe(modal,{attributes:true, attributeFilter:["open"]});
    if (modal.open) lenis.stop();
    function navigate(event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href^="#"]');
      const id = link?.getAttribute("href")?.slice(1);
      const target = id && document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
      const position = id === "top" ? 0 : (id === "programs" && programPin ? programPin.start :
        scrollY + target.getBoundingClientRect().top - headerOffset());
      lenis.scrollTo(position,{duration:.75, onComplete:() => {
        if (id !== "top") {
          if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex","-1");
          target.focus({preventScroll:true});
        } else link.blur();
      }});
    }
    document.addEventListener("click", navigate);
    return () => {
      document.removeEventListener("click",navigate);
      lock.disconnect();
      gsap.ticker.remove(tick);
      smoothScroll = null;
      lenis.destroy();
    };
  });

  media.add(desktopMotion + " and (min-width:901px) and (min-height:640px)", () => {
    programSection.classList.add("pinned");
    rail.scrollLeft = 0;
    const distance = () => Math.max(1, track.scrollWidth - rail.clientWidth);
    const glide = gsap.to(track,{x:() => -distance(), ease:"none",
      scrollTrigger:{id:"program-traverse",trigger:programSection, pin:true, anticipatePin:1,
        start:() => "top " + headerOffset() + "px",end:() => "+=" + distance(),
        scrub:.38,invalidateOnRefresh:true, onUpdate:self => showProgress(self.progress)}});
    programPin = glide.scrollTrigger;
    return () => {
      programPin = null;
      programSection.classList.remove("pinned");
      showProgress(0);
    };
  });

  media.add(desktopMotion, () => {
    const restorers = [];
    document.documentElement.classList.add("motion-ready");
    restorers.push(() => document.documentElement.classList.remove("motion-ready"));
    // Keep readable headings in the document and expose a single name to screen readers.
    function splitTitle(element, characters) {
      const original = element.innerHTML;
      const oldLabel = element.getAttribute("aria-label");
      const text = element.textContent.trim();
      element.setAttribute("aria-label",oldLabel || text);
      element.replaceChildren();
      const parts = characters ? [...text] : text.split(/\s+/);
      const fragments = [];
      parts.forEach((part,i) => {
        if (i && !characters) element.append(" ");
        const mask = document.createElement("span");
        mask.className = "word-mask";
        mask.setAttribute("aria-hidden","true");
        const inner = document.createElement("span");
        if (part.endsWith(".")) {
          inner.append(part.slice(0,-1));
          const dot = document.createElement("b");
          dot.className = "title-period";
          dot.textContent = ".";
          inner.append(dot);
        } else inner.textContent = part;
        mask.append(inner); element.append(mask); fragments.push(inner);
      });
      restorers.push(() => {
        element.innerHTML = original;
        if (oldLabel === null) element.removeAttribute("aria-label");
        else element.setAttribute("aria-label",oldLabel);
      });
      return fragments;
    }
    for (const heading of document.querySelectorAll(".section-head h2,.footer-invite h2,.facility-info h2")) {
      gsap.from(splitTitle(heading,false),{yPercent:105,rotate:2.5,opacity:.35,stagger:.055,
        duration:.78,ease,scrollTrigger:{trigger:heading,start:"top 96%",once:true}});
    }
    const wordmark = document.querySelector(".footer-wordmark");
    gsap.from(splitTitle(wordmark,true),{yPercent:102,stagger:.034,duration:.8,ease,
      scrollTrigger:{trigger:wordmark,start:"top 98%",once:true}});

    const floor = document.querySelector(".facilities");
    const gallery = floor.querySelector(".facility-stage");
    floor.classList.add("floor-story");
    restorers.push(() => floor.classList.remove("floor-story"));
    const facility = gsap.timeline({defaults:{ease:"none"},scrollTrigger:{id:"floor-reveal",trigger:floor,
      start:"top 92%",end:"bottom 75%",scrub:.35}});
    facility.fromTo(gallery,{clipPath:"inset(9% 10% 8% round 16px)"},{clipPath:"inset(0% 0% 0% round 0px)",duration:1},0)
      .fromTo(".facility-photo",{scale:1.17,yPercent:-3},{scale:1,yPercent:0,duration:1.4},0)
      .fromTo(".facility-info",{y:32},{y:0,duration:1},0)
      .fromTo(".facility-lane",{opacity:0,scale:1.06},{opacity:1,scale:1,duration:.45},1.2)
      .to(".facility-view span:first-child",{opacity:0,duration:.15},1.22)
      .to(".facility-view span:last-child",{opacity:1,duration:.2},1.4);
    gsap.to(".club-copy .eyebrow i",{scaleX:1.8,transformOrigin:"left",ease:"none",
      scrollTrigger:{trigger:".club-copy",start:"top bottom",end:"center center",scrub:true}});
    gsap.fromTo(".club-copy h2",{y:18},{y:-8,ease:"none",
      scrollTrigger:{trigger:".club-section",start:"top bottom",end:"bottom top",scrub:.4}});
    const club = document.querySelector(".club-section");
    const bend = club.querySelector("#bend-path");
    const originalCurve = bend.getAttribute("d");
    ScrollTrigger.create({trigger:club,start:"top bottom",end:"bottom top",onUpdate:({progress}) => {
      const arc = Math.sin(progress * Math.PI);
      const curve = .012 + .046 * arc;
      club.style.setProperty("--bend", (1 + arc * 8) + "%");
      club.style.setProperty("--photo-drift", ((progress - .5) * 7).toFixed(2) + "%");
      bend.setAttribute("d", `M0 0 Q.5 ${curve} 1 0 L1 1 Q.5 ${1-curve} 0 1 Z`);
    }});
    restorers.push(() => {
      club.style.removeProperty("--bend");
      club.style.removeProperty("--photo-drift");
      bend.setAttribute("d", originalCurve);
    });
    const trainers = document.querySelectorAll(".trainer-card");
    trainers.forEach(card => {
      gsap.fromTo(card.querySelector("img"),{yPercent:-2,scale:1.08},{yPercent:2,scale:1.08,ease:"none",
        scrollTrigger:{trigger:card,start:"top bottom",end:"bottom top",scrub:.35}});
    });
    return () => restorers.forEach(restore=>restore());
  });

  media.add(desktopMotion, () => {
    const events = new AbortController();
    const options = {signal:events.signal};
    for (const card of document.querySelectorAll(".trainer-card")) {
      const setX = gsap.quickTo(card,"rotationX",{duration:.36,ease});
      const setY = gsap.quickTo(card,"rotationY",{duration:.36,ease});
      gsap.set(card,{transformPerspective:1000});
      card.addEventListener("pointermove", event => {
        if (event.pointerType === "touch") return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX-rect.left)/rect.width, y = (event.clientY-rect.top)/rect.height;
        setX((.5-y)*6); setY((x-.5)*7);
        card.style.setProperty("--light-x", x*100+"%");
        card.style.setProperty("--light-y", y*100+"%");
      },options);
      card.addEventListener("pointerleave",()=>{setX(0);setY(0)},options);
    }
    for (const cta of document.querySelectorAll(".header-cta,.hero-actions .button,.footer-invite .button")) {
      const x = gsap.quickTo(cta,"x",{duration:.25,ease}), y = gsap.quickTo(cta,"y",{duration:.25,ease});
      cta.addEventListener("pointermove",event => {
        if (event.pointerType === "touch") return;
        const rect = cta.getBoundingClientRect();
        x(((event.clientX-rect.left)/rect.width-.5)*9);
        y(((event.clientY-rect.top)/rect.height-.5)*6);
      },options);
      cta.addEventListener("pointerleave",()=>{x(0);y(0)},options);
    }
    return () => events.abort();
  });

  const navLinks = [...document.querySelectorAll(".desktop-nav a,.mobile-nav a")];
  for (const id of new Set(navLinks.map(link=>link.hash.slice(1)))) {
    ScrollTrigger.create({trigger:document.getElementById(id),start:"top 35%",end:"bottom 35%",
      onToggle:self => navLinks.filter(link=>link.hash==="#"+id).forEach(link=>{
        if (self.isActive) link.setAttribute("aria-current","location");
        else link.removeAttribute("aria-current");
      })});
  }
  // A new pin adds document height. Resolve an incoming section link against that final layout.
  const incoming = location.hash;
  const arrival = new AbortController();
  for (const event of ["wheel","pointerdown","touchstart","keydown","hashchange"]) {
    window.addEventListener(event,()=>arrival.abort(),{passive:true,once:true,signal:arrival.signal});
  }
  const loaded = document.readyState === "complete" ? Promise.resolve() :
    new Promise(resolve=>window.addEventListener("load",resolve,{once:true}));
  Promise.all([document.fonts.ready,loaded]).then(() => requestAnimationFrame(() => {
    if (!programPin) { arrival.abort(); return; }
    ScrollTrigger.refresh();
    const target = incoming && incoming === location.hash && document.getElementById(incoming.slice(1));
    const direct = performance.getEntriesByType("navigation")[0]?.type === "navigate";
    if (direct && target && !arrival.signal.aborted) {
      const y = target === programSection && programPin ? programPin.start :
        scrollY + target.getBoundingClientRect().top - headerOffset();
      if (smoothScroll) {
        smoothScroll.resize();
        smoothScroll.scrollTo(y,{immediate:true});
      } else window.scrollTo({top:y,behavior:"instant"});
    }
    arrival.abort();
  }));
})();
