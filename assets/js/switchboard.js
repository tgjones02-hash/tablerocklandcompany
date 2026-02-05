// ======================================================
// SWITCHBOARD — Layout + Style Toggles (Human-friendly)
// Edit this file during client calls.
// - Business copy + data-binds live in: assets/js/site-inputs.js
// - This file controls: layout, page overrides, nav controls
//
// -----------------------
// PRESETS (how to use)
// -----------------------
// 1) Pick the active preset (single line):
//      ACTIVE_PRESET: "builder"
// 2) Each preset is just a bundle of toggle values.
//    You can make your own preset by copying one of the blocks
//    under PRESETS and changing values.
//
// Example: create a new preset called "my-client":
//   - Copy PRESETS.builder
//   - Paste it as PRESETS["my-client"]
//   - Change a few toggles (shapes, spacing, carousels, etc.)
//   - Set ACTIVE_PRESET: "my-client"
//
// -----------------------
// PAGE OVERRIDES (power move)
// -----------------------
// You can override anything per page by filename WITHOUT .html.
// This is how you do:
//   - index = stars
//   - services1 subpage = squares
//
// Example:
//   pageLayouts: {
//     index: { serviceCardsShape: "star", projectCardsShape: "star" },
//     services1: { serviceCardsShape: "square" },
//     _serviceDetail: { heroLayout: "split-left" },  // applies to services1..N
//     _projectDetail: { heroLayout: "stacked" }      // applies to project1..N
//   }
//
// ======================================================

window.SWITCHBOARD = {
  // PICK YOUR ACTIVE PRESET (single line)
  ACTIVE_PRESET: "builder",

  // --------------------------------------------------
  // BASE (fallback defaults if a preset doesn't set it)
  // --------------------------------------------------
  BASE: {
    layout: {
      "stylePreset": "builder",

            // Home page order examples:
            // ["hero","trust","services","projects","faq","contact"]
            // ["hero","trust","projects","faq","services","contact"]
            "homeOrder": ["hero","how","trust","about","testimonials","projects","services","pricing","faq","contact"],
            "homeHide": [],
            "sectionsHide": [], /* hide any section anywhere by id, e.g. ["trust","faq","pricing"] */
            // Tip: To hide only on the home page, use homeHide instead.

            // Options: "overlay" | "split-left" | "split-right" | "stacked" | "stacked-invert"

            "heroLayout": "stacked-invert",
            // Options: "image-top" | "text-top" (used only when heroLayout is stacked)
            "heroStackedOrder": "image-top",
            // Options: "left" | "center" | "right" (overlay only)
            "heroContentSide": "center",
            // Options: "on" | "off"
            "heroOverlay": "on",
            // Options: "center" | "top" | "bottom" | "left" | "right"
            "heroImageFocus": "center",
            // Options: "glass" | "solid" | "none"
            "heroTextCard": "none",
            "heroButtonsAlign": "center",
            // Options: "rounded" | "square"

            "cardCorners": "square",
            // Options: "square" | "rounded" | "circle" | "oval" | "star"
            "serviceCardsShape": "square",
            // Options: "match" | "square" | "rounded" | "circle" | "oval" | "star"
            "projectCardsShape": "match",
            // Options: "buttons" | "cards" | "blocks" | "chips"
            "trustStyle": "buttons",
            // Options: "pill" | "rounded" | "square"
            "trustItemShape": "pill",
            // Options: "pill" | "rounded" | "square" | "sharp"
            "buttonsShape": "pill",

            

            // Options: "squares" | "rows"

            "servicesLayout": "squares",
            // Options: "on" | "off"
            "servicesCarousel": "off",
            "servicesCarouselArrows": "off",
            // Options: "on" | "off"
            "projectsCarousel": "off",
            "projectsCarouselArrows": "off",
            // Options: "on" | "off"
            "trustCarousel": "on",
            "trustCarouselArrows": "off",
            // Options: "on" | "off"
            "testimonialsCarousel": "on",
            "testimonialsCarouselArrows": "on",
            // Options: "on" | "off"
            "howCarousel": "off",
            "howCarouselArrows": "off",
            // Options: "on" | "off"
            "pricingCarousel": "off",
            "pricingCarouselArrows": "off",

            "howCardsShape": "match",
            "testimonialCardsShape": "match",
            "pricingCardsShape": "match",
            "faqShape": "match",
            "aboutShape": "match",
            "contactShape": "match",

            "faqStyle": "accordion",
            "aboutLayout": "split-right",
            "contactLayout": "split",

            /* ======================================================
               GLOBAL LOOK + FEEL (applies everywhere unless a page override changes it)
               ====================================================== */
            "animations": "on",                 /* "on" | "off" */
            // Options: "narrow" | "normal" | "wide"
            "containerWidth": "normal",         /* "narrow" | "normal" | "wide" */
            // Container max width override (sitewide). Set to:
            // - "auto" (use containerWidth presets above)
            // - a number (px) like 1440
            // - a CSS length like "1440px" or "min(1440px, 96vw)"
            "containerSitewide": "spacious",
            // Options: "tight" | "normal" | "spacious"
            "sectionPadding": "normal",         /* "tight" | "normal" | "spacious" */
            // Section dividers (also hides the between-section <div class="hr"> lines on home + detail pages)
            // Options: "line" | "space" | "none"
            // Alias supported: dividers (same options)
            "sectionDividers": "space",          /* "line" | "space" | "none" */
            // Options: "left" | "center"
            "headingsAlign": "center",            /* "left" | "center" */
            "kickerStyle": "caps",              /* "caps" | "normal" */
            // Options: "tight" | "normal" | "airy"
            "density": "normal",                /* "tight" | "normal" | "airy" */

            // Options: "solid" | "outline" | "glass"

            "cardStyle": "solid",               /* "solid" | "outline" | "glass" */
            // Options: "none" | "soft" | "medium" | "strong"
            "cardShadow": "soft",               /* "none" | "soft" | "medium" | "strong" */
            "cardBorder": "on",                 /* "on" | "off" */

            // Options: "solid" | "outline" | "ghost"

            "buttonStyle": "solid",             /* "solid" | "outline" | "ghost" */
            // Options: "sm" | "md" | "lg"
            "buttonSize": "md",                 /* "sm" | "md" | "lg" */
            // Options: "left" | "center" | "right"
            "buttonAlign": "left",              /* "left" | "center" | "right" */

            /* ======================================================
               COLOR OVERRIDES (optional)
               If you leave this blank, the colors come from assets/css/styles.css
               If you set any of these, they override CSS variables instantly.
               ====================================================== */
            "theme": {
              // brandPrimary: "#760f0f",
              // brandPrimaryAlt: "#c52222",
              // brandSecondary: "#0f766e",
              // brandHighlight: "#dc2626",
              // paper: "#fbf8f2",
              // text: "#0b1020",
              // buttonText: "#ffffff",
              // heroText: "#ffffff"
            },

            /* ======================================================
               GRADIENTS + LAYERING
               - gradients: "on" | "off"
               - gradientIntensity: 0 to 1 (0.2 = subtle, 1 = normal)
               ====================================================== */
            "gradients": "on",
            "gradientIntensity": 1,

            /* ======================================================
               SECTION CONTROLS — each section can be styled independently
               (all are optional; if omitted they inherit the global settings)
               ====================================================== */
            // Options: "cards" | "minimal" | "icon" | "image"
            "servicesVariant": "cards",          /* "cards" | "minimal" | "icon" | "image" */
            "servicesColumns": 2,               /* 1 | 2 | 3 | 4 */
            /* SECTION BACKGROUNDS (GRADIENTS)
               Each *Bg can be:
               - "auto"       = default alternating A<->B section gradient
               - "paper" (or "a") = A->B, "paper-alt" (or "b") = B->A
               - "white"|"mint" = solid backgrounds
               - ["paper","mint"] = custom gradient
               - ["paper","paper"] = solid (same start/end)

               NOTE: A/B come from assets/css/styles.css:
                 --sectionA (paper) and --sectionB (paper-alt)
            */
            "servicesBg": "auto",
            // Options: "on" | "off" (only matters if carousel is on)

            // Options: "gallery" | "cards" | "minimal"

            "projectsVariant": "gallery",       /* "gallery" | "cards" | "minimal" */
            "projectsColumns": 3,               /* 1 | 2 | 3 | 4 */
            "projectsBg": "auto",
            // Options: "on" | "off"

            // Options: "auto" | "buttons" | "cards" | "blocks" | "chips"

            "trustVariant": "auto",             /* "auto" | "buttons" | "cards" | "blocks" */
            "trustBg": "auto",
            // Options: "on" | "off"

            // Options: "cards" | "steps" | "minimal"

            "howVariant": "cards",              /* "cards" | "steps" | "minimal" */
            "howColumns": 3,                    /* 1 | 2 | 3 | 4 */
            "howBg": "auto",
            // Options: "on" | "off"

            // Options: "cards" | "quotes" | "minimal"

            "testimonialsVariant": "cards",     /* "cards" | "quotes" | "minimal" */
            "testimonialsColumns": 2,           /* 1 | 2 | 3 | 4 */
            "testimonialsBg": "auto",
            // Options: "on" | "off"

            "aboutVariant": "cards",            /* "cards" | "minimal" */
            "aboutColumns": 2,
            "aboutBg": "auto",

            // Options: "cards" | "simple" | "compare"

            "pricingVariant": "cards",          /* "cards" | "simple" | "compare" */
            "pricingColumns": 3,
            "pricingBg": "auto",
            // Options: "on" | "off"

            // Options: "accordion" | "cards" | "two-column"

            "faqVariant": "accordion",          /* "accordion" | "cards" | "two-column" */
            "faqColumns": 1,                    /* 1 | 2 */
            "faqBg": "auto",

            // Options: "split" | "stacked" | "minimal"

            "contactVariant": "split",          /* "split" | "stacked" | "minimal" */
            "contactBg": "auto"
    },
    navControls: {
      /* Client hub button + nav behavior
               clientHub: 
                 - "on"      (show Client Hub)
                 - "off"     (hide Client Hub)
                 - "contact" (turn Client Hub into Contact and avoid duplicates)
            */
            "clientHub": "off", // "on" | "off" | "contact"  (contact = turns Client Hub button into Contact and avoids duplicates)
            "pages": {
              
              // Example: hide Pricing from the nav
              // "pricing": "off",
              "services": "on",
              "projects": "on",
              "about": "on",
              "pricing": "on",
              "client": "on",
              "contact": "on"
            }
    },
    pageLayouts: {
      // Per-page overrides (keys are filenames WITHOUT .html)
      // Examples:
      // index: { serviceCardsShape: "star", projectCardsShape: "star" },
      // services1: { serviceCardsShape: "square" },
      // projects: { projectCardsShape: "circle" },
      //
      // Group defaults (apply to ALL detail pages):
      // _serviceDetail: { heroLayout: "split-left" }, // services1.html, services2.html, ...
      // _projectDetail: { heroLayout: "stacked" }     // project1.html, project2.html, ...
    }
  },

  // -----------------------
  // PRESETS (starter set)
  // -----------------------
  PRESETS: {
    // Clean, modern, square-card look (your current vibe)
    "builder": {
      layout: {
        stylePreset: "builder",
        cardStyle: "solid",
        cardShadow: "medium",
        cardCorners: "rounded",
        buttonStyle: "solid",
        buttonsShape: "pill",
        sectionPadding: "normal",
        containerWidth: "normal"
      }
    },

    // Very flat + minimal (good for "serious" industries)
    "minimal": {
      layout: {
        stylePreset: "builder",
        cardStyle: "outline",
        cardShadow: "none",
        cardBorder: "on",
        sectionDividers: "none",
        sectionPadding: "tight",
        density: "tight",
        buttonsShape: "square",
        buttonStyle: "outline",
        heroTextCard: "none",
        heroOverlay: "off"
      }
    },

    // Fun + playful (great for brands that want personality)
    "playful": {
      layout: {
        stylePreset: "builder",
        serviceCardsShape: "star",
        projectCardsShape: "match",
        buttonsShape: "pill",
        cardShadow: "strong",
        kickerStyle: "caps",
        heroTextCard: "glass",
        heroOverlay: "on",
        trustVariant: "buttons"
      }
    }
  }
};

(function(){
  function isObj(v){ return v && typeof v === "object" && !Array.isArray(v); }
  function deepMerge(a,b){
    const out = Object.assign({}, a || {});
    for (const k in (b || {})){
      const v = b[k];
      out[k] = isObj(v) ? deepMerge(out[k], v) : v;
    }
    return out;
  }

  const S = window.SWITCHBOARD || {};
  const base = S.BASE || {};
  const presetName = String(S.ACTIVE_PRESET || "").trim().toLowerCase();
  const preset = (S.PRESETS && S.PRESETS[presetName]) ? S.PRESETS[presetName] : {};

  const merged = deepMerge(base, preset);

  // Final resolved config consumed by site-inputs.js → main.js
  window.SWITCHBOARD_CONFIG = {
    layout: merged.layout || {},
    navControls: merged.navControls || {},
    pageLayouts: merged.pageLayouts || {}
  };
})();
