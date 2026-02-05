/* Main runtime: binds SITE_INPUTS into the HTML.
   Scale workflow:
   1) Edit only assets/js/site-inputs.js
   2) Deploy the folder (static hosting / Netlify)
*/
(function () {
  "use strict";

	  const DEFAULTS = {
	    identity: {},
	    location: { address: "", lat: "", lng: "", serviceRadiusMiles: "" },
	    ui: { nav: {}, cta: {}, pricingToggle: {}, footer: {}, a11y: {}, serviceDetail: {}, projectDetail: {} },
	    pages: {},
	    services: [],
	    projects: [],
	    pricing: { labels: {}, tiers: [], fallbackWhenOff: { bullets: [] } },
	    testimonials: [],
	    faqs: [],
	    globalReplace: []
	  };


  
  // Defaults removed: all copy + bind config lives in assets/js/site-inputs.js

function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function isObject(v) { return v && typeof v === "object" && !Array.isArray(v); }

  function deepMerge(base, over) {
    const out = Array.isArray(base) ? base.slice() : { ...base };
    if (!over) return out;
    for (const k of Object.keys(over)) {
      const bv = out[k];
      const ov = over[k];
      if (Array.isArray(ov)) out[k] = ov.slice();
      else if (isObject(bv) && isObject(ov)) out[k] = deepMerge(bv, ov);
      else out[k] = ov;
    }
    return out;
  }

  // Optional: override CSS theme variables from the switchboard.
  // Example in switchboard.js:
  //   layout: { theme: { brandPrimary: '#760f0f', buttonText: '#ffffff', heroText: '#ffffff' } }
  function applyThemeVars(theme){
    if (!theme || typeof theme !== 'object') return;
    const map = {
      brandPrimary: '--brand-primary',
      brandPrimaryAlt: '--brand-primary-alt',
      brandSecondary: '--brand-secondary',
      brandHighlight: '--brand-highlight',
      danger: '--danger',
      paper: '--paper',
      paperAlt: '--paper-alt',
      mint: '--mint',
      white: '--white',
      text: '--text',
      ink: '--ink',
      buttonText: '--button-text',
      heroText: '--hero-text',
    };
    Object.keys(map).forEach((k) => {
      if (theme[k] == null || theme[k] === '') return;
      document.documentElement.style.setProperty(map[k], String(theme[k]));
    });
  }


  function getPageKey(){
    const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const base = file.replace('.html','');
    return base || 'index';
  }

  function getDetailHeroSlot(){
    const key = getPageKey();
    const svcMatch = key.match(/^services(\d+)$/);
    if (svcMatch) return { kind: "service", num: svcMatch[1] };

    const projMatch = key.match(/^project(\d+)$/);
    if (projMatch) return { kind: "project", num: projMatch[1] };

    return null;
  }

  // Allows uploading per-page hero images using a naming convention:
  // - assets/img/service-hero-1.jpg (services1.html)
  // - assets/img/project-hero-1.jpg (project1.html)
  // Back-compat:
  // - assets/img/service-1-hero.jpg
  // - assets/img/project-1-hero.jpg
  // If the file doesn't exist, the page keeps its existing hero image.
  function applyDetailHeroImageSlots(){
    const slot = getDetailHeroSlot();
    if (!slot) return;

    const heroTarget = qs(".hero__wrap") || qs(".page-hero");
    if (!heroTarget) return;

    const heroPath = `assets/img/${slot.kind}-hero-${slot.num}.jpg`;
    const heroPathAlt = `assets/img/${slot.kind}-${slot.num}-hero.jpg`;

    heroTarget.style.setProperty("--hero-image-override", `url('${heroPath}')`);
    heroTarget.style.setProperty("--hero-image-override-alt", `url('${heroPathAlt}')`);
    heroTarget.setAttribute("data-hero-override", `${heroPath} | ${heroPathAlt}`);
    if (heroTarget.classList.contains("page-hero")) heroTarget.setAttribute("data-hero-image", "on");
  }

  // Project detail pages can optionally include:
  // - assets/img/project-a-N.jpg
  // - assets/img/project-b-N.jpg
  // If either image is missing, hide that card (and hide the grid if both are missing).
  function initProjectMediaSlots(){
    const grid = qs(".project-media-grid");
    if (!grid) return;

    const cards = qsa(".project-media", grid);
    if (!cards.length) return;

    const sync = () => {
      const visibleCount = cards.reduce((n, card) => n + (card.classList.contains("hidden") ? 0 : 1), 0);
      grid.setAttribute("data-media-count", String(visibleCount));
      grid.classList.toggle("hidden", visibleCount === 0);
    };

    const hideCard = (card) => {
      if (!card || card.classList.contains("hidden")) return;
      card.classList.add("hidden");
      sync();
    };

    cards.forEach((card) => {
      const img = qs("img", card);
      if (!img) return;

      img.addEventListener("error", () => hideCard(card));

      // If the image was already evaluated by the browser, handle it immediately.
      if (img.complete && img.naturalWidth === 0) hideCard(card);
      img.addEventListener("load", () => {
        if (img.naturalWidth === 0) hideCard(card);
        else sync();
      });
    });

    sync();
  }

  // Merge ui.layout with optional ui.pageLayouts overrides.
  // Priority: base ui.layout -> group override (_serviceDetail / _projectDetail) -> page override (e.g. "index", "services1")
  function getEffectiveLayout(inputs){
    const base = (inputs && inputs.ui && inputs.ui.layout) ? inputs.ui.layout : {};
    const overrides = (inputs && inputs.ui && inputs.ui.pageLayouts) ? inputs.ui.pageLayouts : {};
    const key = getPageKey();

    let out = deepMerge({}, base);

    // Group overrides (optional)
    if (key.startsWith('services') && key !== 'services' && overrides && overrides._serviceDetail) {
      out = deepMerge(out, overrides._serviceDetail);
    }
    if (key.startsWith('project') && key !== 'projects' && overrides && overrides._projectDetail) {
      out = deepMerge(out, overrides._projectDetail);
    }

    // Page-specific override
    if (overrides && overrides[key]) {
      out = deepMerge(out, overrides[key]);
    }

    return out;
  }

  // Optional: override CSS theme variables from the switchboard.
  // Example in switchboard.js:
  //   layout: { theme: { brandPrimary: '#760f0f', buttonText: '#ffffff', heroText: '#ffffff' } }
  
  function getByPath(obj, path) {
    if (!obj || !path) return "";
    const parts = String(path).split(".");
    let cur = obj;
    for (const p of parts) {
      if (cur == null) return "";
      cur = cur[p];
    }
    return cur == null ? "" : cur;
  }

  function getIntAttr(el, name){
    const raw = el && el.getAttribute(name);
    if (raw == null || raw === "") return null;
    const n = parseInt(String(raw), 10);
    return Number.isFinite(n) ? n : null;
  }

  // Tiny template helper for SEO strings in site-inputs.js.
  // Supports tokens like {{brandName}} or {{identity.brandName}}.
  function renderTemplate(str, inputs){
    const s = String(str ?? "");
    if (!s.includes("{{")) return s;
    return s.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, key) => {
      const k = String(key || "").trim();
      if (!k) return "";
      if (k === "brandName") return String(inputs?.identity?.brandName || "");
      if (k === "brandShort") return String(inputs?.identity?.brandShort || "");
      if (k === "nicheLine") return String(inputs?.identity?.nicheLine || "");
      if (k === "serviceArea") return String(inputs?.identity?.serviceArea || "");
      if (k === "phoneDisplay") return String(inputs?.identity?.phoneDisplay || "");
      if (k === "emailDisplay") return String(inputs?.identity?.emailDisplay || "");
      if (k === "year") return String(new Date().getFullYear());
      return String(getByPath(inputs, k) || "");
    });
  }

  function computeSeo(inputs){
    const key = getPageKey();
    const brandName = inputs.identity?.brandName || "";
    const area = inputs.identity?.serviceArea || "";

    // Default: page-level config (pages.index / pages.services / etc)
    let page = inputs.pages && inputs.pages[key] ? inputs.pages[key] : null;
    // 404.html maps to pages.notFound in site-inputs.js
    if (!page && key === "404" && inputs.pages && inputs.pages.notFound) page = inputs.pages.notFound;
    let title = page?.title || "";
    let description = page?.metaDescription || "";

    // Detail pages: derive from the service/project arrays.
    const root = document.documentElement;
    const svcN = getIntAttr(root, "data-service-page");
    const projN = getIntAttr(root, "data-project-page");

    if (svcN && Array.isArray(inputs.services)) {
      const svc = inputs.services[svcN - 1];
      if (svc) {
        title = svc.seoTitle || (svc.header ? `${svc.header} | ${brandName}` : title);
        description = svc.seoDescription || (svc.subheading ? `${svc.subheading} ${area}` : description);
      }
    } else if (projN && Array.isArray(inputs.projects)) {
      const proj = inputs.projects[projN - 1];
      if (proj) {
        title = proj.seoTitle || (proj.title ? `${proj.title} | ${brandName}` : title);
        description = proj.seoDescription || (proj.tagline ? `${proj.tagline} ${area}` : description);
      }
    }

    title = renderTemplate(title || brandName || "", inputs).trim();
    description = renderTemplate(description || inputs.pages?.index?.metaDescription || "", inputs).trim();

    inputs.computed = inputs.computed || {};
    inputs.computed.pageTitle = title;
    inputs.computed.pageMetaDescription = description;

    return { key, title, description };
  }

  function normalize(inputs) {
    // (intentionally empty) derived values are computed in assets/js/site-inputs.js

    // Best-effort page title/meta refresh (some pages bind via data-bind, but meta tags are set via attrs)
    const seo = computeSeo(inputs);
    if (seo.title) document.title = seo.title;

    const md = qs('meta[name="description"]');
    if (md && seo.description) md.setAttribute("content", seo.description);

    const ogt = qs('meta[property="og:title"]');
    if (ogt && seo.title) ogt.setAttribute("content", seo.title);

    const ogd = qs('meta[property="og:description"]');
    if (ogd && seo.description) ogd.setAttribute("content", seo.description);
  }

  function bindAll(inputs) {
    // text bindings
    qsa("[data-bind]").forEach((el) => {
      const path = el.getAttribute("data-bind");
      const val = getByPath(inputs, path);
      el.textContent = Array.isArray(val) ? val.join(" ") : String(val ?? "");
    });

    // attribute bindings
    qsa("[data-bind-attr]").forEach((el) => {
      const spec = (el.getAttribute("data-bind-attr") || "").split(";").map(s => s.trim()).filter(Boolean);
      spec.forEach((pair) => {
        const parts = pair.split(":");
        if (parts.length < 2) return;
        const attr = parts[0].trim();
        const path = parts.slice(1).join(":").trim();
        const val = getByPath(inputs, path);
        if (val === "" || val == null) return;
        el.setAttribute(attr, String(val));
      });
    });

    
    // select options bindings (for <select> lists)
    qsa("[data-options-bind]").forEach((sel) => {
      const path = sel.getAttribute("data-options-bind");
      const arr = getByPath(inputs, path);
      if (!Array.isArray(arr)) return;

      const placeholder = sel.querySelector('option[value=""]') || sel.querySelector("option[disabled]") || null;
      // remove existing non-placeholder options
      Array.from(sel.querySelectorAll("option")).forEach((opt) => {
        if (placeholder && opt === placeholder) return;
        opt.remove();
      });

      arr.forEach((item) => {
        if (!item) return;
        const opt = document.createElement("option");
        if (typeof item === "string") {
          opt.value = item;
          opt.textContent = item;
        } else if (typeof item === "object") {
          opt.value = String(item.value ?? item.label ?? "");
          opt.textContent = String(item.label ?? item.value ?? "");
        } else {
          opt.value = String(item);
          opt.textContent = String(item);
        }
        if (!opt.textContent.trim()) return;
        sel.appendChild(opt);
      });
    });

// hide empties
    qsa('[data-hide-if-empty="1"]').forEach((el) => {
      if (!el.textContent || !el.textContent.trim()) el.style.display = "none";
    });

    // hide service cards with no data
    qsa("[data-service-idx]").forEach((card) => {
      const idx = parseInt(card.getAttribute("data-service-idx") || "-1", 10);
      if (!inputs.services || !inputs.services[idx]) card.style.display = "none";
    });

    // hide project cards with no data
    qsa("[data-project-idx]").forEach((card) => {
      const idx = parseInt(card.getAttribute("data-project-idx") || "-1", 10);
      if (!inputs.projects || !inputs.projects[idx]) card.style.display = "none";
    });

    // hide pricing tiers with no data
    qsa("[data-pricing-tier-idx]").forEach((card) => {
      const idx = parseInt(card.getAttribute("data-pricing-tier-idx") || "-1", 10);
      if (!inputs.pricing || !inputs.pricing.tiers || !inputs.pricing.tiers[idx]) card.style.display = "none";
    });

    // hide empty FAQ items (if the question is empty)
    qsa("details[data-faq-idx]").forEach((d) => {
      const s = d.querySelector("summary");
      if (!s || !s.textContent.trim()) d.style.display = "none";
    });

    // FAQ style: if ui.layout.faqStyle === "cards", open everything and remove accordion behavior
    const layout = getEffectiveLayout(inputs);

    const faqMode = String(layout.faqStyle || "accordion").trim().toLowerCase();
    if (faqMode === "cards") {
      qsa("#faq details").forEach((d) => { d.open = true; });
    }

    // Pricing toggle: when OFF, hide pricing-only blocks and re-point pricing links
    const enabled = inputs.ui?.pricingToggle?.enabled !== false;
    if (!enabled) {
      qsa("[data-pricing-only]").forEach((el) => { el.style.display = "none"; });
      qsa('a[href="pricing.html"]').forEach((a) => a.setAttribute("href", inputs.computed.pricingHref));
    } else {
      qsa("[data-pricing-off-only]").forEach((el) => { el.style.display = "none"; });
    }

    // Optional global find/replace sweep (only if you provide rules)
    if (Array.isArray(inputs.globalReplace) && inputs.globalReplace.length) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        let t = node.nodeValue;
        if (!t || !t.trim()) continue;
        for (const rule of inputs.globalReplace) {
          if (!rule || !rule.find) continue;
          t = t.split(String(rule.find)).join(String(rule.replace ?? ""));
        }
        node.nodeValue = t;
      }
    }
  }

  function bindLdJson(inputs) {
    const el = qs('script[type="application/ld+json"][data-ldjson="localBusiness"]');
    if (!el) return;
    const obj = {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      "@id": `${location.origin}/#localbusiness`,
      name: inputs.identity?.brandName || "",
      description: inputs.identity?.nicheLine || "",
      url: location.origin + location.pathname,
      telephone: inputs.identity?.phoneTel || inputs.identity?.phoneDisplay || "",
      email: inputs.identity?.emailDisplay || "",
      areaServed: inputs.identity?.serviceArea || "",
      image: new URL("assets/img/hero.jpg", location.href).href,
      logo: new URL("assets/img/logo.svg", location.href).href
    };
    el.textContent = JSON.stringify(obj);
  }

  function ensureMeta({ selector, create, setAttrs }){
    let el = qs(selector);
    if (!el) {
      el = document.createElement(create.tag);
      Object.entries(create.attrs || {}).forEach(([k, v]) => el.setAttribute(k, v));
      document.head.appendChild(el);
    }
    Object.entries(setAttrs || {}).forEach(([k, v]) => {
      if (v == null) return;
      el.setAttribute(k, String(v));
    });
    return el;
  }

  function applySeoMeta(inputs){
    const title = inputs?.computed?.pageTitle || document.title || "";
    const description = inputs?.computed?.pageMetaDescription || qs('meta[name="description"]')?.getAttribute("content") || "";

    const canonical = location.origin + location.pathname;

    // Canonical + OpenGraph URL
    ensureMeta({
      selector: 'link[rel="canonical"]',
      create: { tag: "link", attrs: { rel: "canonical" } },
      setAttrs: { href: canonical }
    });
    ensureMeta({
      selector: 'meta[property="og:url"]',
      create: { tag: "meta", attrs: { property: "og:url" } },
      setAttrs: { content: canonical }
    });
    ensureMeta({
      selector: 'meta[property="og:site_name"]',
      create: { tag: "meta", attrs: { property: "og:site_name" } },
      setAttrs: { content: inputs?.identity?.brandName || "" }
    });

    // Ensure OG image is absolute (better for scrapers)
    const ogImg = qs('meta[property="og:image"]');
    const ogImgAbs = ogImg ? new URL(ogImg.getAttribute("content") || "", location.href).href : "";
    if (ogImg && ogImgAbs) ogImg.setAttribute("content", ogImgAbs);

    ensureMeta({
      selector: 'meta[property="og:image:alt"]',
      create: { tag: "meta", attrs: { property: "og:image:alt" } },
      setAttrs: { content: title }
    });

    // Twitter (falls back to OG in many cases, but we set explicitly)
    ensureMeta({
      selector: 'meta[name="twitter:card"]',
      create: { tag: "meta", attrs: { name: "twitter:card" } },
      setAttrs: { content: "summary_large_image" }
    });
    ensureMeta({
      selector: 'meta[name="twitter:title"]',
      create: { tag: "meta", attrs: { name: "twitter:title" } },
      setAttrs: { content: title }
    });
    ensureMeta({
      selector: 'meta[name="twitter:description"]',
      create: { tag: "meta", attrs: { name: "twitter:description" } },
      setAttrs: { content: description }
    });
    ensureMeta({
      selector: 'meta[name="twitter:image"]',
      create: { tag: "meta", attrs: { name: "twitter:image" } },
      setAttrs: { content: ogImgAbs || "" }
    });
  }

  // -----------------------------------------------------
  // Layout + style toggles (set in assets/js/site-inputs.js under ui.layout)
  // -----------------------------------------------------
  function applyTheme(layout){
    if (!layout) return;
    const theme = layout.theme || {};
    const root = document.documentElement;

    const map = {
      brandPrimary: '--brand-primary',
      brandPrimaryAlt: '--brand-primary-alt',
      brandSecondary: '--brand-secondary',
      brandHighlight: '--brand-highlight',
      danger: '--danger',
      paper: '--paper',
      paperAlt: '--paper-alt',
      mint: '--mint',
      white: '--white',
      text: '--text',
      ink: '--ink',
      buttonText: '--button-text',
      heroText: '--hero-text',
    };

    Object.keys(map).forEach((k) => {
      const v = theme[k];
      if (!v) return;
      const s = String(v).trim();
      if (!s) return;
      root.style.setProperty(map[k], s);
    });

    // Gradients / intensity
    const gradients = String(layout.gradients || '').trim().toLowerCase();
    if (gradients) root.setAttribute('data-gradients', gradients);

    const gi = layout.gradientIntensity;
    if (gi != null && gi !== '') {
      const n = Number(gi);
      if (!Number.isNaN(n)) root.style.setProperty('--gradIntensity', String(Math.max(0, Math.min(1, n))));
    }
  }


  function applyLayout(inputs){
    const layout = getEffectiveLayout(inputs);
    applyTheme(layout);
    const root = document.documentElement;
    root.setAttribute("data-page", getPageKey());

    // Style preset (e.g., "builder")
    const preset = String(layout.stylePreset || "").trim().toLowerCase();
    if (preset) root.setAttribute("data-style", preset);
    else root.removeAttribute("data-style");

    // Hero content placement: left | center | right
    const heroSide = String(layout.heroContentSide || "left").trim().toLowerCase();
    const heroSideNorm = (heroSide === "right" || heroSide === "center") ? heroSide : "left";
    root.setAttribute("data-hero-copy", heroSideNorm);

    // Hero overlay: on | off
    const heroOverlay = String(layout.heroOverlay || "on").trim().toLowerCase();
    root.setAttribute("data-hero-overlay", heroOverlay === "off" ? "off" : "on");

    // Hero image focus: center | top | bottom | left | right
    const focus = String(layout.heroImageFocus || "center").trim().toLowerCase();
    const focusMap = {
      center: "center",
      top: "top",
      bottom: "bottom",
      left: "left",
      right: "right"
    };
    root.style.setProperty("--hero-bg-pos", focusMap[focus] || "center");

    // Services layout: squares | rows
    const servicesLayout = String(layout.servicesLayout || "squares").trim().toLowerCase();
    root.setAttribute("data-services-layout", servicesLayout === "rows" ? "rows" : "squares");

    // Hero layout: overlay | split-left | split-right | stacked
    const heroLayout = String(layout.heroLayout || "overlay").trim().toLowerCase();
    let heroLayoutNorm = (["overlay","split-left","split-right","stacked"].includes(heroLayout)) ? heroLayout : "overlay";
    // Alias: "stacked-invert" = stacked layout with text on top, image on bottom
    const stackedInvert = heroLayout === "stacked-invert";
    if (stackedInvert) heroLayoutNorm = "stacked";
    root.setAttribute("data-hero-layout", heroLayoutNorm);

    // Hero text card treatment: glass | solid | none
    const heroCard = String(layout.heroTextCard || "glass").trim().toLowerCase();
    const heroCardNorm = (["glass","solid","none"].includes(heroCard)) ? heroCard : "glass";
    root.setAttribute("data-hero-card", heroCardNorm);

    // Global card corners: rounded | square
    const cardCorners = String(layout.cardCorners || "rounded").trim().toLowerCase();
    root.setAttribute("data-card-corners", cardCorners === "square" ? "square" : "rounded");

    // Service card shapes: square | rounded | circle | oval | star
    const svcShape = String(layout.serviceCardsShape || "square").trim().toLowerCase();
    const svcShapeNorm = (["square","rounded","circle","oval","star"].includes(svcShape)) ? svcShape : "square";
    root.setAttribute("data-service-shape", svcShapeNorm);

    // Project card shapes: match | square | rounded | circle | oval | star
    let projShape = String(layout.projectCardsShape || 'match').trim().toLowerCase();
    if (projShape === 'match' || projShape === 'matchservices' || projShape === 'match-services') projShape = svcShapeNorm;
    const projShapeNorm = (["square","rounded","circle","oval","star"].includes(projShape)) ? projShape : svcShapeNorm;
    root.setAttribute("data-project-shape", projShapeNorm);


    // Hero stacked order: image-top | text-top (only when heroLayout=stacked)
    const stackOrder = String(layout.heroStackedOrder || "image-top").trim().toLowerCase();
    const stackOrderNorm = (["image-top","text-top","imagefirst","textfirst","image","text"].includes(stackOrder))
      ? (stackOrder.includes("text") ? "text-top" : "image-top")
      : "image-top";
    root.setAttribute("data-hero-stack", stackOrderNorm);
    if (stackedInvert) root.setAttribute("data-hero-stack", "text-top");

    // Section card shapes (default "match" = use service card shape)
    function normShape(val, fallback){
      let v = String(val || "match").trim().toLowerCase();
      if (v === "match" || v === "same" || v === "global") v = fallback;
      return (["square","rounded","circle","oval","star"].includes(v)) ? v : fallback;
    }
    const howShapeNorm = normShape(layout.howCardsShape, svcShapeNorm);
    const tShapeNorm = normShape(layout.testimonialCardsShape, svcShapeNorm);
    const pricingShapeNorm = normShape(layout.pricingCardsShape, svcShapeNorm);
    const faqShapeNorm = normShape(layout.faqShape, svcShapeNorm);
    const aboutShapeNorm = normShape(layout.aboutShape, svcShapeNorm);
    const contactShapeNorm = normShape(layout.contactShape, svcShapeNorm);

    root.setAttribute("data-how-shape", howShapeNorm);
    root.setAttribute("data-testimonial-shape", tShapeNorm);
    root.setAttribute("data-pricing-shape", pricingShapeNorm);
    root.setAttribute("data-faq-shape", faqShapeNorm);
    root.setAttribute("data-about-shape", aboutShapeNorm);
    root.setAttribute("data-contact-shape", contactShapeNorm);

    // FAQ style: accordion | cards
    // If faqVariant is set (accordion/cards/two-column), it wins so the switchboard feels consistent.
    const faqVariant = String(layout.faqVariant || "").trim().toLowerCase();
    const faqStyleFromVariant = (faqVariant === "cards") ? "cards" : (faqVariant === "accordion" ? "accordion" : "");
    const faqStyle = String(layout.faqStyle || "accordion").trim().toLowerCase();
    root.setAttribute("data-faq-style", (faqStyleFromVariant || (faqStyle === "cards" ? "cards" : "accordion")));

    // About + Contact layouts (simple)
    const aboutLayout = String(layout.aboutLayout || "split-right").trim().toLowerCase();
    root.setAttribute("data-about-layout", (["split-left","split-right","stacked","stacked-invert"].includes(aboutLayout)) ? aboutLayout : "split-right");
    const contactLayout = String(layout.contactLayout || "split").trim().toLowerCase();
    root.setAttribute("data-contact-layout", (["split","stacked","stacked-invert"].includes(contactLayout)) ? contactLayout : "split");

    // Carousel toggles per section (on | off)
    function normOnOff(v){ return (String(v || "off").trim().toLowerCase() === "on") ? "on" : "off"; }
    root.setAttribute("data-services-carousel", normOnOff(layout.servicesCarousel));
    root.setAttribute("data-projects-carousel", normOnOff(layout.projectsCarousel));
    root.setAttribute("data-trust-carousel", normOnOff(layout.trustCarousel));
    root.setAttribute("data-testimonials-carousel", normOnOff(layout.testimonialsCarousel));
    root.setAttribute("data-how-carousel", normOnOff(layout.howCarousel));
    root.setAttribute("data-pricing-carousel", normOnOff(layout.pricingCarousel));
    // Trust bar style + shape
    // Note: trustVariant is an easy alias for trustStyle (so the switchboard stays intuitive).
    const trustVariant = String(layout.trustVariant || "auto").trim().toLowerCase();
    const trustChoice = (trustVariant && trustVariant !== "auto")
      ? trustVariant
      : String(layout.trustStyle || "buttons").trim().toLowerCase();
    const trustStyleNorm = (["buttons","cards","blocks","chips"].includes(trustChoice)) ? trustChoice : "buttons";
    root.setAttribute("data-trust-style", trustStyleNorm);

    const trustShape = String(layout.trustItemShape || "pill").trim().toLowerCase();
    const trustShapeNorm = (["pill","rounded","square"].includes(trustShape)) ? trustShape : "pill";
    root.setAttribute("data-trust-shape", trustShapeNorm);

    // Buttons shape + alignment
    const btnShape = String(layout.buttonsShape || "pill").trim().toLowerCase();
    const btnShapeNorm = (["pill","rounded","square","sharp"].includes(btnShape)) ? btnShape : "pill";
    root.setAttribute("data-btn-shape", btnShapeNorm);

    const heroBtnAlign = String(layout.heroButtonsAlign || "left").trim().toLowerCase();
    const heroBtnAlignNorm = (["left","center","right"].includes(heroBtnAlign)) ? heroBtnAlign : "left";
    root.setAttribute("data-hero-btn-align", heroBtnAlignNorm);
    // -----------------------------------------------------
    // Global switchboard (human-friendly)
    // -----------------------------------------------------
    function setVar(name, val){ if (val == null) return; root.style.setProperty(name, String(val)); }
    function setAttr(name, val){ if (!val) root.removeAttribute(name); else root.setAttribute(name, String(val)); }

    // Animations: on | off
    const anim = String(layout.animations || "on").trim().toLowerCase();
    setAttr("data-anim", anim === "off" ? "off" : "on");

    // Container width
    const cwMap = { narrow: "980px", normal: "1120px", wide: "1280px" };

    // Optional override (sitewide): ui.layout.containerSitewide
    // - "auto" => use containerWidth presets
    // - number => px (e.g. 1440)
    // - string => CSS length (e.g. "1440px", "min(1440px, 96vw)")
    const csRaw = layout.containerSitewide;
    const cs = (csRaw == null) ? "" : String(csRaw).trim();
    const csLower = cs.toLowerCase();
    if (cs && csLower !== "auto") {
      if (cwMap[csLower]) setVar("--containerMax", cwMap[csLower]);
      else if (/^\d+(\.\d+)?$/.test(cs)) setVar("--containerMax", `${cs}px`);
      else setVar("--containerMax", cs);
    } else {
      const cw = String(layout.containerWidth || "normal").trim().toLowerCase();
      setVar("--containerMax", cwMap[cw] || cwMap.normal);
    }

    // Section padding density
    const pad = String(layout.sectionPadding || "normal").trim().toLowerCase();
    const padMap = { tight: "56px", normal: "76px", spacious: "104px" };
    setVar("--sectionPadY", padMap[pad] || padMap.normal);

    // Dividers: line | space | none
    // Alias: layout.dividers (simpler name to edit during calls)
    const divRaw = (layout.dividers != null) ? layout.dividers : layout.sectionDividers;
    const div = String(divRaw || "line").trim().toLowerCase();
    setAttr("data-dividers", (div === "none" ? "none" : (div === "space" ? "space" : "line")));

    // Headings + kicker style
    const ha = String(layout.headingsAlign || "left").trim().toLowerCase();
    setAttr("data-headings", (ha === "center" ? "center" : "left"));
    const ks = String(layout.kickerStyle || "caps").trim().toLowerCase();
    setAttr("data-kicker", (ks === "normal" ? "normal" : "caps"));

    // Density: tight | normal | airy (controls gaps)
    const den = String(layout.density || "normal").trim().toLowerCase();
    setAttr("data-density", (den === "tight" ? "tight" : (den === "airy" ? "airy" : "normal")));

    // Card style + borders + shadow
    const cardStyle = String(layout.cardStyle || "solid").trim().toLowerCase();
    setAttr("data-card-style", (["solid","outline","glass"].includes(cardStyle) ? cardStyle : "solid"));
    const cardBorder = String(layout.cardBorder || "on").trim().toLowerCase();
    setAttr("data-card-border", cardBorder === "off" ? "off" : "on");
    const cardShadow = String(layout.cardShadow || "soft").trim().toLowerCase();
    setAttr("data-card-shadow", (["none","soft","medium","strong"].includes(cardShadow) ? cardShadow : "soft"));

    // Button style + size + align
    const bStyle = String(layout.buttonStyle || "solid").trim().toLowerCase();
    setAttr("data-btn-style", (["solid","outline","ghost"].includes(bStyle) ? bStyle : "solid"));
    const bSize = String(layout.buttonSize || "md").trim().toLowerCase();
    setAttr("data-btn-size", (["sm","md","lg"].includes(bSize) ? bSize : "md"));
    const bAlign = String(layout.buttonAlign || "left").trim().toLowerCase();
    setAttr("data-btn-align", (["left","center","right"].includes(bAlign) ? bAlign : "left"));

    // -----------------------------------------------------
    // Per-section layout knobs (columns, backgrounds, variants, arrows)
    // -----------------------------------------------------
    function normBgToken(v){
      const s = String(v || "").trim().toLowerCase();
      if (s === "paperalt" || s === "paper_alt") return "paper-alt";
      if (s === "a" || s === "b") return s;
      return (["paper","paper-alt","white","mint"].includes(s)) ? s : "";
    }
    function parseBgPair(v){
      // Supported:
      // - "auto" => default A<->B section gradient
      // - "paper" => A->B, "paper-alt" => B->A
      // - "white" / "mint" => solid
      // - ["paper","mint"] => custom gradient; ["paper","paper"] => solid
      if (Array.isArray(v)) {
        const from = normBgToken(v[0]);
        const to = normBgToken(v.length > 1 ? v[1] : v[0]);
        if (!from) return null;
        return { from, to: to || from };
      }

      const s = String(v || "auto").trim().toLowerCase();
      if (!s || s === "auto") return null;
      if (s === "paper" || s === "a") return { from: "a", to: "b" };
      if (s === "paper-alt" || s === "b") return { from: "b", to: "a" };

      const t = normBgToken(s);
      if (!t) return null;
      return { from: t, to: t };
    }
    function tokenToCssVar(token){
      const t = normBgToken(token);
      switch (t) {
        case "a": return "var(--sectionA)";
        case "b": return "var(--sectionB)";
        case "paper": return "var(--bg-paper)";
        case "paper-alt": return "var(--bg-paper-alt)";
        case "white": return "var(--bg-white)";
        case "mint": return "var(--bg-mint)";
        default: return "";
      }
    }
    function setSectionBgVars(sectionKey, value){
      const pair = parseBgPair(value);
      const fromName = `--${sectionKey}-bg-from`;
      const toName = `--${sectionKey}-bg-to`;
      if (!pair) {
        root.style.removeProperty(fromName);
        root.style.removeProperty(toName);
        return;
      }
      const fromCss = tokenToCssVar(pair.from);
      const toCss = tokenToCssVar(pair.to);
      if (!fromCss || !toCss) {
        root.style.removeProperty(fromName);
        root.style.removeProperty(toName);
        return;
      }
      root.style.setProperty(fromName, fromCss);
      root.style.setProperty(toName, toCss);
    }
    function normVariant(v, allowed, fallback){
      const s = String(v || fallback).trim().toLowerCase();
      return allowed.includes(s) ? s : fallback;
    }
    function normCols(v, fallback){
      const n = parseInt(v, 10);
      if ([1,2,3,4].includes(n)) return n;
      return fallback;
    }
    function normOnOff(v){ return (String(v || "off").trim().toLowerCase() === "on") ? "on" : "off"; }

    // Columns (override existing grid-* classes)
    setVar("--servicesCols", normCols(layout.servicesColumns, 2));
    setVar("--projectsCols", normCols(layout.projectsColumns, 3));
    setVar("--howCols", normCols(layout.howColumns, 3));
    setVar("--testimonialsCols", normCols(layout.testimonialsColumns, 2));
    setVar("--aboutCols", normCols(layout.aboutColumns, 2));
    setVar("--pricingCols", normCols(layout.pricingColumns, 3));
    setVar("--faqCols", ([1,2].includes(parseInt(layout.faqColumns,10)) ? parseInt(layout.faqColumns,10) : 1));

    // Backgrounds (gradient endpoints)
    setSectionBgVars("services", layout.servicesBg);
    setSectionBgVars("projects", layout.projectsBg);
    setSectionBgVars("trust", layout.trustBg);
    setSectionBgVars("how", layout.howBg);
    setSectionBgVars("testimonials", layout.testimonialsBg);
    setSectionBgVars("about", layout.aboutBg);
    setSectionBgVars("pricing", layout.pricingBg);
    setSectionBgVars("faq", layout.faqBg);
    setSectionBgVars("contact", layout.contactBg);

    // Variants
    setAttr("data-services-variant", normVariant(layout.servicesVariant, ["cards","minimal","icon","image"], "cards"));
    setAttr("data-projects-variant", normVariant(layout.projectsVariant, ["gallery","cards","minimal"], "gallery"));
    setAttr("data-trust-variant", normVariant(layout.trustVariant, ["auto","buttons","cards","blocks","chips"], "auto"));
    setAttr("data-how-variant", normVariant(layout.howVariant, ["cards","steps","minimal"], "cards"));
    setAttr("data-testimonials-variant", normVariant(layout.testimonialsVariant, ["cards","quotes","minimal"], "cards"));
    setAttr("data-about-variant", normVariant(layout.aboutVariant, ["cards","minimal"], "cards"));
    setAttr("data-pricing-variant", normVariant(layout.pricingVariant, ["cards","simple","compare"], "cards"));
    setAttr("data-faq-variant", normVariant(layout.faqVariant, ["accordion","cards","two-column"], "accordion"));
    setAttr("data-contact-variant", normVariant(layout.contactVariant, ["split","stacked","minimal"], "split"));

    // Carousel arrow toggles
    setAttr("data-services-arrows", normOnOff(layout.servicesCarouselArrows));
    setAttr("data-projects-arrows", normOnOff(layout.projectsCarouselArrows));
    setAttr("data-trust-arrows", normOnOff(layout.trustCarouselArrows));
    setAttr("data-how-arrows", normOnOff(layout.howCarouselArrows));
    setAttr("data-testimonials-arrows", normOnOff(layout.testimonialsCarouselArrows));
    setAttr("data-pricing-arrows", normOnOff(layout.pricingCarouselArrows));

  }

  // Home page section ordering + visibility (index.html only)
  function applyHomeOrder(inputs){
    const layout = getEffectiveLayout(inputs);
    applyTheme(layout);
    const path = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (path !== "index.html" && path !== "") return;
    const main = document.getElementById('main');
    if (!main) return;

    const blocks = Array.from(main.querySelectorAll('[data-home-block]'));
    if (!blocks.length) return;

    const map = {};
    blocks.forEach(b => { map[String(b.getAttribute('data-home-block') || '').toLowerCase()] = b; });

    const hide = Array.isArray(layout.homeHide) ? layout.homeHide.map(x => String(x).toLowerCase()) : [];
    hide.forEach((k) => {
      const el = map[k];
      if (el) el.style.display = 'none';
    });

    const requested = Array.isArray(layout.homeOrder) ? layout.homeOrder.map(x => String(x).toLowerCase()) : [];
    const ordered = requested.filter(k => map[k] && !hide.includes(k));
    const remaining = blocks
      .map(b => String(b.getAttribute('data-home-block') || '').toLowerCase())
      .filter(k => k && !ordered.includes(k) && !hide.includes(k));

    [...ordered, ...remaining].forEach((k) => {
      const el = map[k];
      if (el) main.appendChild(el);
    });
  }

// Hide sections anywhere (ui.layout.sectionsHide)
// Example: ["trust","testimonials"] will hide those sections on any page they appear.
function applyGlobalSectionVisibility(inputs){
  const layout = getEffectiveLayout(inputs);
  const hide = Array.isArray(layout.sectionsHide) ? layout.sectionsHide.map(x => String(x).toLowerCase()) : [];
  if (!hide.length) return;

  // Index uses [data-home-block] wrappers — hide the wrapper if present
  hide.forEach((id) => {
    const block = document.querySelector('[data-home-block="' + id + '"]');
    if (block) block.style.display = 'none';

    const section = document.getElementById(id);
    if (section) section.style.display = 'none';
  });
}


  // Client hub / nav toggles (ui.navControls)
  // ui.navControls.clientHub: "on" | "off" | "contact"
  function applyNavControls(inputs){
    const mode = String(inputs?.ui?.navControls?.clientHub || 'on').trim().toLowerCase();

    const pageToggles = (inputs && inputs.ui && inputs.ui.navControls && inputs.ui.navControls.pages) ? inputs.ui.navControls.pages : {};
    function isPageOn(key){
      const v = String(pageToggles && pageToggles[key] != null ? pageToggles[key] : "on").trim().toLowerCase();
      return v !== "off";
    }

    // Hide/show nav + footer links for pages (single switchboard)
    const navLinks = [
      { key:"services", sel: '.nav a[data-bind="ui.nav.services"], .footer a[data-bind="ui.nav.services"], #mobileMenu a[data-bind="ui.nav.services"]' },
      { key:"projects", sel: '.nav a[data-bind="ui.nav.projects"], #mobileMenu a[data-bind="ui.nav.projects"]' },
      { key:"about", sel: '.nav a[data-bind="ui.nav.about"], #mobileMenu a[data-bind="ui.nav.about"]' },
      { key:"pricing", sel: '.nav a[data-bind="computed.navPricingLabel"], #mobileMenu a[data-bind="computed.navPricingLabel"]' },
      { key:"client", sel: '.nav a[data-bind="ui.nav.client"]' },
      { key:"contact", sel: '.nav a[data-bind="ui.nav.contact"], .footer a[data-bind="ui.nav.contact"], #mobileMenu a[data-bind="ui.nav.contact"]' }
    ];
    navLinks.forEach(({key, sel}) => {
      const on = isPageOn(key);
      qsa(sel).forEach((el) => { el.style.display = on ? "" : "none"; });
    });

    const headerNavClient = qs('.nav a[data-bind="ui.nav.client"]');
    const headerNavContact = qs('.nav a[data-bind="ui.nav.contact"]');
    const headerCta = qs('.header__right a[data-bind="ui.cta.clientHubLabel"]');

    const mobileClient = qs('#mobileMenu a[data-bind="ui.cta.clientHubLabel"]');
    const mobileContact = qs('#mobileMenu a[data-bind="ui.nav.contact"]');

    const contactLabel = String(inputs?.ui?.nav?.contact || 'Contact');
    const clientLabel = String(inputs?.ui?.nav?.client || 'Client Hub');
    const clientCtaLabel = String(inputs?.ui?.cta?.clientHubLabel || 'Client hub');

    const setVisible = (el, show) => { if (!el) return; el.style.display = show ? '' : 'none'; };

    if (mode === 'off') {
      setVisible(headerNavClient, false);
      setVisible(headerCta, false);
      setVisible(mobileClient, false);
      setVisible(headerNavContact, true);
      setVisible(mobileContact, true);
      return;
    }

    if (mode === 'contact') {
      // Desktop: keep ONE contact control in the top bar (the right-side primary button)
      if (headerCta) {
        headerCta.textContent = contactLabel;
        headerCta.setAttribute('href', 'contact.html');
      }
      setVisible(headerCta, true);

      // Hide BOTH nav links to prevent duplicates
      setVisible(headerNavClient, false);
      setVisible(headerNavContact, false);

      // Mobile: keep exactly ONE contact link (reuse the client slot)
      if (mobileClient) {
        mobileClient.textContent = contactLabel;
        mobileClient.setAttribute('href', 'contact.html');
        setVisible(mobileClient, true);
      }
      setVisible(mobileContact, false);
      return;
    }
	
	    // Default: "on" (client hub visible)
	    // If the right-side CTA is the Client Hub button, avoid duplicating it in the nav.
	    setVisible(headerNavClient, false);
	    if (headerCta) {
	      headerCta.textContent = clientCtaLabel;
	      headerCta.setAttribute('href', 'client.html');
	      setVisible(headerCta, true);
	    }
	    if (mobileClient) {
	      mobileClient.textContent = clientCtaLabel;
	      mobileClient.setAttribute('href', 'client.html');
	      // Avoid duplicates in the mobile menu too (CTA already present in the header).
	      setVisible(mobileClient, false);
	    }

    // Contact nav stays normal
    setVisible(headerNavContact, true);
    setVisible(mobileContact, true);
  }


  function initMobileMenu() {
    const btn = qs("#menuBtn");
    const panel = qs("#mobileMenu");
    if (!btn || !panel) return;

    const focusableSel = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const getFocusable = () =>
      qsa(focusableSel, panel).filter((el) => {
        if (el.getAttribute("aria-hidden") === "true") return false;
        const style = window.getComputedStyle(el);
        return style.display !== "none" && style.visibility !== "hidden";
      });

    let lastFocus = null;

    const onKeyDown = (e) => {
      if (panel.getAttribute("data-open") !== "true") return;
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== "Tab") return;

      const items = getFocusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    const setOpen = (open) => {
      panel.setAttribute("data-open", open ? "true" : "false");
      panel.classList.toggle("hidden", !open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      panel.setAttribute("aria-hidden", open ? "false" : "true");

      // A11y + UX: lock scroll + trap focus while menu is open.
      document.body.style.overflow = open ? "hidden" : "";
      if (open) {
        lastFocus = document.activeElement;
        document.addEventListener("keydown", onKeyDown);
        const first = getFocusable()[0];
        if (first) first.focus();
      } else {
        document.removeEventListener("keydown", onKeyDown);
        (lastFocus && typeof lastFocus.focus === "function" ? lastFocus : btn).focus();
        lastFocus = null;
      }
    };

    setOpen(false);

    btn.addEventListener("click", () => {
      const isOpen = panel.getAttribute("data-open") === "true";
      setOpen(!isOpen);
    });

    qsa("#mobileMenu a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  }

  function applyAriaCurrent(){
    const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const hrefMatches = (href) => {
      const base = String(href || "").split("#", 1)[0].split("?", 1)[0].toLowerCase();
      return base === file;
    };

    qsa('a[href]').forEach((a) => {
      if (!hrefMatches(a.getAttribute("href"))) return;
      a.setAttribute("aria-current", "page");
      a.classList.add("active");
    });
  }

  function initSmoothAnchors() {
    qsa('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const href = a.getAttribute("href") || "";
        const id = href.slice(1);
        const target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  // Adds lightweight captions for gallery variants (no extra copy needed).
  // We read the <img alt=""> and attach it to the <a> so CSS can use attr(data-cap).
  function initGalleryCaptions(){
    qsa(".gallery__item").forEach((a) => {
      const img = a.querySelector("img");
      if (!img) return;
      const alt = String(img.getAttribute("alt") || "").trim();
      if (!alt) return;
      a.setAttribute("data-cap", alt);
    });
  }

  // Forms: keep browser validation, but allow "email OR phone".
  // Default behavior is email-required (works even without JS).
  function initFormLogic(){
    qsa("form.form").forEach((form) => {
      const email = form.querySelector('input[name="email"]');
      const phone = form.querySelector('input[name="phone"]');
      if (!email || !phone) return;

      const sync = () => {
        const hasPhone = String(phone.value || "").trim().length > 0;
        // If they provided a phone number, email becomes optional.
        // If phone is blank, require email so we always have a reply path.
        email.required = !hasPhone;
      };

      sync();
      phone.addEventListener("input", sync);
      email.addEventListener("input", sync);
    });
  }

  function initMobileCta(inputs){
    const key = getPageKey();
    if (key === "thanks") return;
    if (qs(".mobile-cta")) return;

    const telHref = inputs?.computed?.telHref || "";
    const callLabel = inputs?.ui?.cta?.callPrefix || "Call";
    const proposalLabel = inputs?.ui?.cta?.submit || inputs?.pages?.index?.hero?.primaryCta || "Get a proposal";

    const bar = document.createElement("div");
    bar.className = "mobile-cta";
    bar.innerHTML = [
      `<a class=\"btn btn--ghost\" href=\"${telHref}\" aria-label=\"${inputs?.computed?.callLabel || callLabel}\">${callLabel}</a>`,
      `<a class=\"btn btn--primary\" href=\"contact.html#contact\">${proposalLabel}</a>`
    ].join('');

    document.documentElement.classList.add("has-mobile-cta");
    document.body.appendChild(bar);
  }

  // Turns the services grid into a horizontal slider with arrows.
  // No text is injected (keeps ALL copy bound to site-inputs.js).
  
// -----------------------------------------------------
// Optional scroll controls (arrows + edge fades) for any carousel section
// Controlled by ui.layout.*Carousel + ui.layout.*CarouselArrows
// -----------------------------------------------------
function initScrollControls(){
  const root = document.documentElement;

  const sections = [
    { key: "services", id: "services", track: "#services .grid", enabledAttr: "data-services-carousel", arrowsAttr: "data-services-arrows", label: "Services" },
    { key: "projects", id: "projects", track: "#projects .gallery, .gallery", enabledAttr: "data-projects-carousel", arrowsAttr: "data-projects-arrows", label: "Projects" },
    { key: "trust", id: "trust", track: "#trust .trustbar", enabledAttr: "data-trust-carousel", arrowsAttr: "data-trust-arrows", label: "Trust items" },
    { key: "how", id: "how", track: "#how .grid", enabledAttr: "data-how-carousel", arrowsAttr: "data-how-arrows", label: "How it works" },
    { key: "testimonials", id: "testimonials", track: "#testimonials .grid", enabledAttr: "data-testimonials-carousel", arrowsAttr: "data-testimonials-arrows", label: "Testimonials" },
    { key: "pricing", id: "pricing", track: "#pricing .grid", enabledAttr: "data-pricing-carousel", arrowsAttr: "data-pricing-arrows", label: "Pricing" },
  ];

  const mkBtn = (dir, label) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "scrollbtn scrollbtn--" + dir;
    b.setAttribute("aria-label", (dir === "prev" ? "Previous " : "Next ") + label);
    b.innerHTML = dir === "prev"
      ? '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 18l-6-6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return b;
  };

  sections.forEach((s) => {
    if (root.getAttribute(s.enabledAttr) !== "on") return;
    if (root.getAttribute(s.arrowsAttr) !== "on") return;

    const track = document.querySelector(s.track);
    if (!track) return;

    // Don't double-wrap
    if (track.closest(".scrollwrap")) return;

    // Wrap track
    const wrap = document.createElement("div");
    wrap.className = "scrollwrap";
    track.parentNode.insertBefore(wrap, track);
    wrap.appendChild(track);

    // Fades
    const fadeL = document.createElement("div");
    fadeL.className = "scrollfade scrollfade--left";
    const fadeR = document.createElement("div");
    fadeR.className = "scrollfade scrollfade--right";
    wrap.appendChild(fadeL);
    wrap.appendChild(fadeR);

    // Buttons
    const prev = mkBtn("prev", s.label);
    const next = mkBtn("next", s.label);
    wrap.appendChild(prev);
    wrap.appendChild(next);

    const step = () => {
      // scroll by ~one card width
      const first = track.querySelector(".card, .gallery__item, .trustbar__item, a, img");
      if (!first) return 360;
      const rect = first.getBoundingClientRect();
      return Math.max(260, Math.min(560, rect.width + 16));
    };

    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const atStart = track.scrollLeft <= 2;
      const atEnd = track.scrollLeft >= (max - 2);
      prev.disabled = atStart;
      next.disabled = atEnd;
      fadeL.style.opacity = atStart ? "0" : "1";
      fadeR.style.opacity = atEnd ? "0" : "1";
    };

    prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
    next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });
}

// Carousel center highlight: marks the card closest to the center as `.is-center`.
// Works with the existing markup (no copy injection).
function initCarouselCenter(){
  const root = document.documentElement;

  const tracks = [
    { key: "services", enabledAttr: "data-services-carousel", sel: "#services .grid", itemSel: ".service-card, .card" },
    { key: "projects", enabledAttr: "data-projects-carousel", sel: "#projects .gallery, .gallery", itemSel: ".gallery__item" },
    { key: "trust", enabledAttr: "data-trust-carousel", sel: "#trust .trustbar", itemSel: ".trustbar__item" },
    { key: "how", enabledAttr: "data-how-carousel", sel: "#how .grid", itemSel: ".card" },
    { key: "testimonials", enabledAttr: "data-testimonials-carousel", sel: "#testimonials .grid", itemSel: ".card" },
    { key: "pricing", enabledAttr: "data-pricing-carousel", sel: "#pricing .grid", itemSel: ".card" },
  ];

  const isHidden = (el) => {
    if (!el) return true;
    // offsetParent is null for display:none (and for some fixed elements), good enough here.
    if (el.offsetParent === null && getComputedStyle(el).position !== "fixed") return true;
    return false;
  };

  tracks.forEach((t) => {
    if (root.getAttribute(t.enabledAttr) !== "on") return;
    const track = document.querySelector(t.sel);
    if (!track) return;

    const items = Array.from(track.querySelectorAll(t.itemSel)).filter((el) => {
      // Prefer direct children when possible (keeps it predictable)
      if (el.parentElement !== track) return false;
      return !isHidden(el);
    });
    if (items.length < 2) return;

    track.setAttribute("data-carousel-track", t.key);
    items.forEach((el) => el.classList.add("carousel-item"));

    let active = null;
    let raf = 0;

    const update = () => {
      raf = 0;
      if (isHidden(track)) return;

      const max = track.scrollWidth - track.clientWidth;
      if (max <= 2) {
        if (active) active.classList.remove("is-center");
        active = null;
        return;
      }

      const tr = track.getBoundingClientRect();
      const centerX = tr.left + (tr.width / 2);

      let best = null;
      let bestDist = Infinity;
      for (const el of items) {
        if (isHidden(el)) continue;
        const r = el.getBoundingClientRect();
        const cx = r.left + (r.width / 2);
        const d = Math.abs(cx - centerX);
        if (d < bestDist) {
          bestDist = d;
          best = el;
        }
      }

      if (best === active) return;
      if (active) active.classList.remove("is-center");
      if (best) best.classList.add("is-center");
      active = best;
    };

    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(update);
    };

    track.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
  });
}


  // Subtle reveal animation (respects prefers-reduced-motion)
	  function initReveal(){
	    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	    if (document.documentElement.getAttribute('data-anim') === 'off') return;
	    const els = Array.from(document.querySelectorAll('.card, .trustbar__item, .gallery__item, .faq details, .plan'));
	    els.forEach(el => el.classList.add('reveal'));
	    const io = new IntersectionObserver((entries) => {
	      entries.forEach((e) => {
	        if (e.isIntersecting) {
	          e.target.classList.add('is-visible');
	          io.unobserve(e.target);
	        }
	      });
	    }, { threshold: 0.12 });
	    els.forEach(el => io.observe(el));
	  }

	  // Footer map: business location + service radius (configured in assets/js/site-inputs.js under location)
	  let leafletPromise = null;
	  function loadLeaflet(){
	    if (window.L && window.L.map) return Promise.resolve(window.L);
	    if (leafletPromise) return leafletPromise;
	
	    leafletPromise = new Promise((resolve, reject) => {
	      if (!document.querySelector('link[data-leaflet="1"]')) {
	        const link = document.createElement('link');
	        link.rel = 'stylesheet';
	        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
	        link.crossOrigin = '';
	        link.setAttribute('data-leaflet', '1');
	        document.head.appendChild(link);
	      }
	
	      const existing = document.querySelector('script[data-leaflet="1"]');
	      if (existing && window.L && window.L.map) {
	        resolve(window.L);
	        return;
	      }
	
	      const script = document.createElement('script');
	      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
	      script.async = true;
	      script.setAttribute('data-leaflet', '1');
	      script.onload = () => resolve(window.L);
	      script.onerror = () => reject(new Error('Leaflet failed to load'));
	      document.head.appendChild(script);
	    });
	
	    return leafletPromise;
	  }
	
	  function parseMiles(raw){
	    if (raw == null || raw === "") return null;
	    const direct = Number(raw);
	    if (Number.isFinite(direct)) return direct;
	    const m = String(raw).match(/[-+]?\d*\.?\d+/);
	    if (!m) return null;
	    const parsed = Number(m[0]);
	    return Number.isFinite(parsed) ? parsed : null;
	  }
	
	  async function geocodeAddress(address){
	    const addr = String(address || '').trim();
	    if (!addr) return null;
	
	    const key = `webup_geo:${addr}`;
	    try {
	      const cached = JSON.parse(localStorage.getItem(key) || 'null');
	      if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
	        return { lat: Number(cached.lat), lng: Number(cached.lng) };
	      }
	    } catch (_) {}
	
	    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(addr)}`;
	    const res = await fetch(url, { headers: { "Accept": "application/json" } });
	    if (!res.ok) return null;
	    const json = await res.json();
	    if (!Array.isArray(json) || !json[0]) return null;
	    const lat = Number(json[0].lat);
	    const lng = Number(json[0].lon);
	    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
	
	    try { localStorage.setItem(key, JSON.stringify({ lat, lng })); } catch (_) {}
	    return { lat, lng };
	  }

	  function buildGoogleEmbedSrc({ address, lat, lng, zoom }){
	    const z = Number(zoom);
	    const zNorm = Number.isFinite(z) ? Math.max(2, Math.min(18, z)) : 11;
	    const q = String(address || '').trim() || ((Number.isFinite(lat) && Number.isFinite(lng)) ? `${lat},${lng}` : '');
	    if (!q) return '';
	    return `https://www.google.com/maps?q=${encodeURIComponent(q)}&z=${zNorm}&output=embed`;
	  }

	  function initFooterServiceMap(inputs){
	    const mapEls = qsa('[data-footer-service-map]');
	    if (!mapEls.length) return;

	    mapEls.forEach((mapEl) => {
	      if (mapEl.getAttribute('data-map-ready') === '1') return;
	      mapEl.setAttribute('data-map-ready', '1');
	      mapEl.setAttribute('data-map-state', 'loading');

	      const card = mapEl.closest('.footer__mapCard') || mapEl.parentElement;

	      const setError = (why) => {
	        mapEl.setAttribute('data-map-state', 'error');
	        mapEl.setAttribute('data-map-error', why ? String(why) : 'Map unavailable');
	      };

	      const start = async () => {
	      const loc = inputs.location || {};
	      const addr = String(loc.address || '').trim();
	      let lat = Number(loc.lat);
	      let lng = Number(loc.lng);
	
	      if (!(Number.isFinite(lat) && Number.isFinite(lng))) {
	        const geo = await geocodeAddress(addr);
	        if (!geo) {
	          setError('Missing/invalid location');
	          return;
	        }
	        lat = geo.lat;
	        lng = geo.lng;
	      }
	
	      const miles = parseMiles(loc.serviceRadiusMiles);
	      const radiusMeters = (miles != null && miles > 0) ? miles * 1609.344 : null;
	
	      let L;
	      try { L = await loadLeaflet(); } catch (_) {
	        setError('Leaflet failed to load');
	        return;
	      }
	      if (!L || !L.map) {
	        setError('Leaflet failed to load');
	        return;
	      }
	
	      const point = [lat, lng];
	      const brand = getComputedStyle(document.documentElement).getPropertyValue('--brand-primary').trim() || '#2563eb';
	
	      const map = L.map(mapEl, {
	        zoomControl: false,
	        scrollWheelZoom: false,
	        dragging: false,
	        doubleClickZoom: false,
	        boxZoom: false,
	        keyboard: false,
	        tap: false,
	        touchZoom: false
	      });
	
	      let tilesLoaded = false;
	      let tileErrors = 0;
	      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
	        maxZoom: 19,
	        attribution: '© OpenStreetMap contributors'
	      });
	      tiles.on('tileload', () => {
	        if (tilesLoaded) return;
	        tilesLoaded = true;
	        mapEl.setAttribute('data-map-state', 'ready');
	        mapEl.removeAttribute('data-map-error');
	      });
	      tiles.on('tileerror', () => {
	        tileErrors += 1;
	        if (tilesLoaded) return;
	        if (tileErrors < 2) return;
	        tilesLoaded = true;
	        try { map.remove(); } catch (_) {}
	        // If tiles are blocked (adblock/firewall), fall back to a simple embed.
	        const src = buildGoogleEmbedSrc({ address: addr, lat, lng, zoom: radiusMeters ? 9 : 11 });
	        if (src) {
	          mapEl.innerHTML = `<iframe title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen="" src="${src}"></iframe>`;
	          mapEl.setAttribute('data-map-state', 'ready');
	          mapEl.removeAttribute('data-map-error');
	        } else {
	          setError('Tiles blocked');
	        }
	      });
	      tiles.addTo(map);
	      map.attributionControl && map.attributionControl.setPrefix && map.attributionControl.setPrefix(false);
	
	      L.circleMarker(point, {
	        radius: 6,
	        color: brand,
	        weight: 2,
	        fillColor: brand,
	        fillOpacity: 1
	      }).addTo(map);
	
	      if (radiusMeters) {
	        const circle = L.circle(point, {
	          radius: radiusMeters,
	          color: brand,
	          weight: 2,
	          opacity: 0.9,
	          fillColor: brand,
	          fillOpacity: 0.15
	        }).addTo(map);
	        map.fitBounds(circle.getBounds(), { padding: [12, 12] });
	      } else {
	        map.setView(point, 12);
	      }
	
	      // If the footer is revealed after initial layout, keep Leaflet happy.
	      setTimeout(() => {
	        try { map.invalidateSize(); } catch (_) {}
	      }, 50);
	    };

	      // Start eagerly (prevents "grey box" before the user scrolls to the footer).
	      // Still defer one tick so layout is settled.
	      setTimeout(start, 0);
	    });
	  }
	
		  document.addEventListener("DOMContentLoaded", () => {
		    const inputs = deepMerge(DEFAULTS, window.SITE_INPUTS || {});
		    normalize(inputs);
		    applyLayout(inputs);
		    applyDetailHeroImageSlots();
		    applyHomeOrder(inputs);
		    applyGlobalSectionVisibility(inputs);
		    bindAll(inputs);
		    initProjectMediaSlots();
		    initGalleryCaptions();
		    applyNavControls(inputs);
		    applyAriaCurrent();
		    applySeoMeta(inputs);
		    bindLdJson(inputs);
		    initMobileMenu();
		    initSmoothAnchors();
		    initFormLogic();
		    initScrollControls();
		    initCarouselCenter();
		    initReveal();
		    initFooterServiceMap(inputs);

	    // reveal after binding (prevents "old text" flash)
	    document.documentElement.classList.remove("hydrating");
	    document.documentElement.setAttribute("data-ready","1");
	  });
})();
