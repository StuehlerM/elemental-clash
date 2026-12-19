/* Elemental Clash — Inline SVG Icon Library (Zero External Assets) */
(function () {
  const EB = (window.ElementalClash = window.ElementalClash || {});
  const INK = "#272c36";

  // Every icon shares a crisp 24x24 viewBox, bold warm-ink outlines, and the game's storybook palette.
  const ICONS = {
    // ==================== ELEMENTAL & WARRIOR CRESTS ====================
    water: `
      <path d="M12 2.4C12 2.4 5.5 9.8 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 9.8 12 2.4 12 2.4Z" fill="#2a9ce6" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M8.8 15.2c.4 1.9 2.1 3.1 4.1 2.8 1.5-.2 2.7-1.4 2.7-2.8 0-1.1-.8-1.9-1.8-1.9-.8 0-1.3.6-1.2 1.2" fill="none" stroke="#eefaff" stroke-width="1.65" stroke-linecap="round"/>
      <ellipse cx="9.6" cy="11.2" rx="1.15" ry="2.1" transform="rotate(-18 9.6 11.2)" fill="#a8e4ff"/>
    `,
    earth: `
      <path d="M3.2 18.8 8.3 6.8l3.5 4.4 3.4-6.4 5.6 14Z" fill="#8f8370" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M8.3 6.8 6.4 11.2l2.7 1.1 2.7-1.1-3.5-4.4Zm6.9-2-2.4 4.6 2.6 1.5 2.5-1.1-2.7-5Z" fill="#5e9658" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M5.2 18.8h13.6" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    `,
    fire: `
      <path d="M12.3 2.3c.7 3.5-2 5.4-1.5 7.9.3 1.4 1.8 1.5 2.4.4.8-1.3.7-3 .7-3 2.9 1.7 4.9 4.7 4.9 7.8a6.8 6.8 0 0 1-13.6 0c0-3.7 2.5-6.9 4.5-9.2 1-1.2 1.9-2.4 2.6-3.9Z" fill="#f25a29" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M12 11.4c1.6 1.4 2.7 3.1 2.7 4.7a2.8 2.8 0 0 1-5.6 0c0-1.9 1.2-3.4 2.9-4.7Z" fill="#ffd862"/>
    `,
    bluefire: `
      <path d="M12.4 2.2c.6 3.2-1.8 5.1-1.4 7.4.3 1.3 1.7 1.4 2.3.3.7-1.2.7-2.8.7-2.8 2.8 1.6 4.7 4.6 4.7 7.8a6.7 6.7 0 0 1-13.4 0c0-3.6 2.3-6.7 4.4-9.1 1-1.1 1.9-2.3 2.7-3.6Z" fill="#1e88ff" stroke="#14294f" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M12.7 9.8 9.8 14.6h2.2l-.7 3.9 3.6-5.2h-2.3l.1-3.5Z" fill="#e8fbff" stroke="#0d47a1" stroke-width="0.9" stroke-linejoin="round"/>
    `,
    air: `
      <circle cx="12" cy="12" r="8.8" fill="#dcf6ef" stroke="${INK}" stroke-width="1.75"/>
      <path d="M5.6 10.6h8.2a2.4 2.4 0 1 0-2.4-2.4" fill="none" stroke="#2d9d8b" stroke-width="1.95" stroke-linecap="round"/>
      <path d="M6.8 14h10a2.3 2.3 0 1 1-2.3 2.3" fill="none" stroke="#3bb5a0" stroke-width="1.95" stroke-linecap="round"/>
      <path d="M5.4 13.8h3.4" fill="none" stroke="#2d9d8b" stroke-width="1.65" stroke-linecap="round"/>
    `,
    fan: `
      <path d="M12 19.5 3.6 10.4a11.2 11.2 0 0 1 16.8 0L12 19.5Z" fill="#2e8b57" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M5.1 11.4a9.6 9.6 0 0 1 13.8 0" fill="none" stroke="#f0c84b" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M12 19.5V6.6m0 12.9-4.5-10.7m4.5 10.7 4.5-10.7" stroke="#f0c84b" stroke-width="1.25" stroke-linecap="round"/>
      <circle cx="12" cy="18.8" r="2.1" fill="#d63b3b" stroke="${INK}" stroke-width="1.4"/>
    `,
    boomerang: `
      <path d="M5.2 6.8c2.4-2.2 6.7-2.3 10.4.7 3.5 2.8 4.4 7.4 2.6 10.8-.6 1.1-2.1 1.3-2.9.4-.7-.8-.7-2-.2-3 .8-1.6.4-4-1.6-5.5-2-1.5-4.4-1.5-5.8-.5-1 .7-2.2.5-2.8-.4-.6-.9-.5-1.8.3-2.5Z" fill="#2b6eb5" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M6.3 7.5c1.2-.8 2.8-1 4.4-.6M16.2 13.4c.5 1.3.4 2.6-.1 3.7" stroke="#c8e8ff" stroke-width="1.7" stroke-linecap="round"/>
    `,
    dagger: `
      <path d="M19.6 4.4 13.7 13l-2.7-2.7 8.6-5.9Z" fill="#d5e0ec" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M10.1 9.5 14.5 13.9" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <path d="M11.6 12.4 7.5 16.5" stroke="#962844" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="6.2" cy="17.8" r="2" fill="none" stroke="${INK}" stroke-width="1.75"/>
      <path d="M4.6 5.2 9.4 10" stroke="#962844" stroke-width="1.6" stroke-linecap="round" opacity="0.65"/>
      <path d="M14.2 14.8 18.8 19.4" stroke="#962844" stroke-width="1.6" stroke-linecap="round" opacity="0.65"/>
    `,
    chi: `
      <circle cx="12" cy="12" r="8.6" fill="#fce0ea" stroke="${INK}" stroke-width="1.75"/>
      <path d="M12 5.4 13.8 10l4.8 2-4.8 2-1.8 4.6-1.8-4.6-4.8-2 4.8-2L12 5.4Z" fill="#de5d87" stroke="${INK}" stroke-width="1.45" stroke-linejoin="round"/>
      <circle cx="12" cy="12" r="2.2" fill="#ffd97d" stroke="${INK}" stroke-width="1.2"/>
    `,

    // ==================== GAME MODE EMBLEMS ====================
    "mode-1v1": `
      <path d="M4.2 5.2 14.5 15.5l-1.8 1.8L2.8 7.4l1.4-2.2Z" fill="#3ba4e6" stroke="${INK}" stroke-width="1.65" stroke-linejoin="round"/>
      <path d="M19.8 5.2 9.5 15.5l1.8 1.8 9.9-9.9-1.4-2.2Z" fill="#f25a29" stroke="${INK}" stroke-width="1.65" stroke-linejoin="round"/>
      <path d="M6.4 19.8 9.8 16.4m7.8 3.4-3.4-3.4" stroke="#e6a82e" stroke-width="2.3" stroke-linecap="round"/>
      <path d="M12 3.2 13.1 6l2.8 1.1-2.8 1.1L12 11l-1.1-2.8L8.1 7.1 10.9 6 12 3.2Z" fill="#ffd862" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
    `,
    "mode-ai": `
      <path d="M5.2 9.2C5.2 5.8 8.2 3.6 12 3.6s6.8 2.2 6.8 5.6v5.2c0 3.3-3 5.8-6.8 5.8s-6.8-2.5-6.8-5.8V9.2Z" fill="#dce8df" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M6.8 7.8 12 5.4l5.2 2.4" fill="none" stroke="#3f8f66" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M8.1 11.4h3v2.3h-3zM12.9 11.4h3v2.3h-3z" fill="#2a9ce6" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M9.4 16.6h5.2" stroke="#d99a26" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M3.2 11.8h2m13.6 0h2" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    `,
    "mode-sandbox": `
      <circle cx="12" cy="12" r="9.2" fill="#fbf5e4" stroke="${INK}" stroke-width="1.75"/>
      <circle cx="12" cy="6.6" r="2.7" fill="#2a9ce6" stroke="${INK}" stroke-width="1.35"/>
      <circle cx="17.4" cy="12" r="2.7" fill="#f25a29" stroke="${INK}" stroke-width="1.35"/>
      <circle cx="12" cy="17.4" r="2.7" fill="#5b8e57" stroke="${INK}" stroke-width="1.35"/>
      <circle cx="6.6" cy="12" r="2.7" fill="#3aa896" stroke="${INK}" stroke-width="1.35"/>
      <path d="M12 9.8 14.2 12 12 14.2 9.8 12 12 9.8Z" fill="#ffd862" stroke="${INK}" stroke-width="1.25"/>
    `,
    "mode-adventure": `
      <path d="M3 19.4h18" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="3.5" y="15.4" width="5.2" height="4" rx="1.2" fill="#6ca667" stroke="${INK}" stroke-width="1.5"/>
      <rect x="9.6" y="12" width="5.2" height="7.4" rx="1.2" fill="#b8a280" stroke="${INK}" stroke-width="1.5"/>
      <rect x="15.4" y="14.2" width="5" height="5.2" rx="1.2" fill="#6ca667" stroke="${INK}" stroke-width="1.5"/>
      <path d="M12.2 12V3.8" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M12.2 4.2 19 6.6l-6.8 2.5V4.2Z" fill="#f25a29" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="12.2" cy="3.6" r="1.4" fill="#ffd862" stroke="${INK}" stroke-width="1.2"/>
    `,
    "mode-dojo": `
      <path d="M3.2 9.4 12 4l8.8 5.4H3.2Z" fill="#c85038" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M5.4 9.4h13.2v9.6H5.4z" fill="#f7ebd2" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M3.6 19.2h16.8" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>
      <circle cx="12" cy="14.2" r="3.4" fill="#fffdf7" stroke="#c85038" stroke-width="1.7"/>
      <circle cx="12" cy="14.2" r="1.35" fill="#e6a82e" stroke="${INK}" stroke-width="1.05"/>
    `,

    // ==================== CONTROLS, HUD & MODAL ICONS ====================
    "sound-on": `
      <path d="M4.2 9.4h3.4l4.6-3.8v12.8l-4.6-3.8H4.2a1 1 0 0 1-1-1v-3.2a1 1 0 0 1 1-1Z" fill="#4f5a6e" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M15.4 9.2a4.1 4.1 0 0 1 0 5.6m2.5-8.1a7.4 7.4 0 0 1 0 10.6" fill="none" stroke="${INK}" stroke-width="1.85" stroke-linecap="round"/>
    `,
    "sound-off": `
      <path d="M4.2 9.4h3.4l4.6-3.8v12.8l-4.6-3.8H4.2a1 1 0 0 1-1-1v-3.2a1 1 0 0 1 1-1Z" fill="#9ca4b3" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="m15.3 9.2 5.4 5.6m0-5.6-5.4 5.6" stroke="#d94a38" stroke-width="2.1" stroke-linecap="round"/>
    `,
    pause: `
      <rect x="6" y="4.8" width="4.4" height="14.4" rx="1.6" fill="${INK}"/>
      <rect x="13.6" y="4.8" width="4.4" height="14.4" rx="1.6" fill="${INK}"/>
    `,
    play: `
      <path d="M7.2 4.8 19.2 12 7.2 19.2V4.8Z" fill="${INK}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
    `,
    back: `
      <path d="M10.4 6.2 4.6 12l5.8 5.8M5.4 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    guide: `
      <path d="M4.5 5.4A2.2 2.2 0 0 1 6.7 3.2h10.6a2.2 2.2 0 0 1 2.2 2.2v13.2a2.2 2.2 0 0 1-2.2 2.2H6.7a2.2 2.2 0 0 1-2.2-2.2V5.4Z" fill="#f7e6bd" stroke="${INK}" stroke-width="1.75"/>
      <path d="M8.2 8h7.6M8.2 11.8h7.6M8.2 15.6h5" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
      <circle cx="16.4" cy="15.8" r="1.5" fill="#e6a82e"/>
    `,
    "heart-full": `
      <path d="M12 20.4s-7.4-4.7-8.8-9.1C2.3 8.3 4.3 5 7.4 5c1.9 0 3.5 1 4.6 2.5C13.1 6 14.7 5 16.6 5c3.1 0 5.1 3.3 4.2 6.3-1.4 4.4-8.8 9.1-8.8 9.1Z" fill="#e5484d" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M6.8 8.3c.6-1 1.6-1.4 2.6-1.2" fill="none" stroke="#ffc6c9" stroke-width="1.7" stroke-linecap="round"/>
    `,
    "heart-empty": `
      <path d="M12 20.4s-7.4-4.7-8.8-9.1C2.3 8.3 4.3 5 7.4 5c1.9 0 3.5 1 4.6 2.5C13.1 6 14.7 5 16.6 5c3.1 0 5.1 3.3 4.2 6.3-1.4 4.4-8.8 9.1-8.8 9.1Z" fill="rgba(39,44,54,0.08)" stroke="rgba(39,44,54,0.34)" stroke-width="1.7" stroke-linejoin="round"/>
    `,
    coin: `
      <circle cx="12" cy="12" r="8.8" fill="#f5bd38" stroke="${INK}" stroke-width="1.75"/>
      <circle cx="12" cy="12" r="6.2" fill="#ffe27a" stroke="#c98916" stroke-width="1.2"/>
      <rect x="9.6" y="9.6" width="4.8" height="4.8" rx="0.8" fill="#fbf7ef" stroke="${INK}" stroke-width="1.35"/>
    `,
    flag: `
      <path d="M6.5 20.6V4.2" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M6.5 4.8 18.8 8.4 6.5 12.6V4.8Z" fill="#e5523b" stroke="${INK}" stroke-width="1.65" stroke-linejoin="round"/>
      <circle cx="6.5" cy="3.8" r="1.7" fill="#ffd862" stroke="${INK}" stroke-width="1.3"/>
    `,
    clock: `
      <circle cx="12" cy="12.8" r="7.8" fill="#fffdf7" stroke="${INK}" stroke-width="1.75"/>
      <path d="M9.6 3.4h4.8M12 8.4v4.4l3 1.8" fill="none" stroke="${INK}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    trophy: `
      <path d="M7.2 4.6h9.6v5.2a4.8 4.8 0 0 1-9.6 0V4.6Z" fill="#f7c43c" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M7.2 6.4H4.5a2.6 2.6 0 0 0 2.7 4.4m9.6-4.4h2.7a2.6 2.6 0 0 1-2.7 4.4" fill="none" stroke="${INK}" stroke-width="1.65" stroke-linecap="round"/>
      <path d="M12 14.6v3.6m-3.6 1.4h7.2" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <path d="M12 6.7l.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2.7-1.5Z" fill="#fff8d6"/>
    `,
    "star-full": `
      <path d="m12 2.8 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.4 6.3-.9L12 2.8Z" fill="#f5bd38" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="m12 5.4 1.3 2.8 3 .4" fill="none" stroke="#fff6c7" stroke-width="1.2" stroke-linecap="round"/>
    `,
    "star-empty": `
      <path d="m12 2.8 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.4 6.3-.9L12 2.8Z" fill="rgba(39,44,54,0.08)" stroke="rgba(39,44,54,0.34)" stroke-width="1.6" stroke-linejoin="round"/>
    `,
    sparkle: `
      <path d="M12 2.8 14.3 9.7 21.2 12l-6.9 2.3L12 21.2l-2.3-6.9L2.8 12l6.9-2.3L12 2.8Z" fill="#ffd862" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="18.6" cy="5.4" r="1.4" fill="#70d6ff"/>
    `,
    steam: `
      <path d="M7 18.2h10.2a3.8 3.8 0 0 0 .4-7.6 5.2 5.2 0 0 0-10-1.1A3.6 3.6 0 0 0 7 18.2Z" fill="#eef6fc" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M9.6 13.8h4.8" stroke="#9ec4dc" stroke-width="1.6" stroke-linecap="round"/>
    `,
    lava: `
      <path d="M3.6 18.8 9 7.8h6l5.4 11H3.6Z" fill="#73342a" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M9.4 7.8c0-2.1 1.2-3.6 2.6-4.4 1.4.8 2.6 2.3 2.6 4.4l-1.3 4.2-1.3-1.7-1.3 1.7-1.3-4.2Z" fill="#ff661f" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="12" cy="7.4" r="1.4" fill="#ffe45e"/>
    `,
    freeze: `
      <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" stroke="#2c92c9" stroke-width="2" stroke-linecap="round"/>
      <path d="m9.6 5.2 2.4 2 2.4-2M9.6 18.8l2.4-2 2.4 2M6.2 11.2l1.8-2.4-2.8-.6M17.8 12.8l-1.8 2.4 2.8.6" fill="none" stroke="#7cd8f7" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="12" cy="12" r="2.2" fill="#eefcff" stroke="#2c92c9" stroke-width="1.4"/>
    `,
    melt: `
      <path d="M12 3.2 17.6 12a5.8 5.8 0 0 1-11.2 0L12 3.2Z" fill="#7cd8f7" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M7.2 13.8a4.9 4.9 0 0 0 9.6 0c-1.8 1.2-3.2.2-4.8.2s-3 1-4.8-.2Z" fill="#2a9ce6"/>
    `,
    stone: `
      <path d="M5.5 7.8 12 4.2l6.5 3.6v8.4L12 19.8l-6.5-3.6V7.8Z" fill="#9a9080" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M5.5 7.8 12 11.4l6.5-3.6M12 11.4v8.4" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M12 4.2 18.5 7.8 12 11.4 5.5 7.8 12 4.2Z" fill="#c7bfb1"/>
    `,
    deflect: `
      <path d="M19.2 16.8A8 8 0 0 1 6.4 9.5L4.8 11" fill="none" stroke="#3aa896" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M4.8 7.2A8 8 0 0 1 17.6 14.5l1.6-1.5" fill="none" stroke="#2b8be0" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M5.4 6.5 8.8 6.8 6.5 9.8Z" fill="#2b8be0"/>
      <path d="M18.6 17.5 15.2 17.2 17.5 14.2Z" fill="#3aa896"/>
    `,
    "chi-blocked": `
      <circle cx="12" cy="12" r="8" fill="#fde3ec" stroke="#c93b6b" stroke-width="2"/>
      <path d="m7.2 7.2 9.6 9.6" stroke="#c93b6b" stroke-width="2.2" stroke-linecap="round"/>
    `,
    pinned: `
      <circle cx="12" cy="12" r="7.2" fill="#f9e2e7" stroke="#8f2740" stroke-width="1.8"/>
      <path d="m17.8 6.2-6.4 6.4m0 0-3 3m3-3-2-2m2 2 2 2" stroke="#8f2740" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    meditate: `
      <path d="M12 5.4c2.4 2.6 3.4 5.3 3.4 8.2 0 2.5-1.5 4.2-3.4 4.2s-3.4-1.7-3.4-4.2c0-2.9 1-5.6 3.4-8.2Z" fill="#8ee3f5" stroke="${INK}" stroke-width="1.6"/>
      <path d="M8.8 16.4c-3.1-.1-5.1-2-5.4-4.6 2.8.2 4.8 1.4 5.8 3.3m6 .3c3.1-.1 5.1-2 5.4-4.6-2.8.2-4.8 1.4-5.8 3.3" fill="#c7f6ff" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
    `,
    trance: `
      <circle cx="12" cy="12" r="8.6" fill="#d8faff" stroke="#158ca3" stroke-width="1.8"/>
      <path d="M12 5.6v9m0 0-3.8-3.8M12 14.6l3.8-3.8" fill="none" stroke="#158ca3" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    lightning: `
      <path d="M13.6 2.4 5.8 13h5.4l-1.2 8.6L18.2 11h-5.4l.8-8.6Z" fill="#5ed8ff" stroke="${INK}" stroke-width="1.65" stroke-linejoin="round"/>
      <path d="M12.6 6.2 9 11.4h3l-.4 4.8 3.4-4.6h-2.8l.4-5.4Z" fill="#f2feff"/>
    `,
    shield: `
      <path d="M12 3.2 5.2 6v5.4c0 4.6 3 7.9 6.8 9.4 3.8-1.5 6.8-4.8 6.8-9.4V6L12 3.2Z" fill="#82c4f8" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M12 5.6v12.4" stroke="#eef8ff" stroke-width="1.6" stroke-linecap="round"/>
    `,
    sword: `
      <path d="M19.4 4.6 9.8 14.2 8 12.4 17.6 2.8l1.8 1.8Z" fill="#566185" stroke="${INK}" stroke-width="1.65" stroke-linejoin="round"/>
      <path d="m7.2 11.6 5.2 5.2m-3.6-1.6-3.4 3.4" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
      <circle cx="4.8" cy="19.2" r="1.4" fill="#a9c4ff" stroke="${INK}" stroke-width="1.3"/>
    `,
    "water-jet": `
      <path d="M12 3.5c2.2 3.6 3.5 6.6 3.5 9.2a3.5 3.5 0 0 1-7 0c0-2.6 1.3-5.6 3.5-9.2Z" fill="#2a9ce6" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M8.4 18.8c1.2 1 2.4 1.5 3.6 1.5s2.4-.5 3.6-1.5M6.2 16c1 .8 2 1.2 3 1.2m5.6 0c1 0 2-.4 3-1.2" fill="none" stroke="#2a9ce6" stroke-width="1.8" stroke-linecap="round"/>
    `,
    check: `
      <path d="m5.2 12.6 4.4 4.4 9.2-9.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    "chevron-left": `
      <path d="M14.8 6.2 9 12l5.8 5.8" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    "chevron-right": `
      <path d="M9.2 6.2 15 12l-5.8 5.8" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    keyboard: `
      <rect x="3" y="6.2" width="18" height="11.6" rx="2.4" fill="#fbf7ef" stroke="${INK}" stroke-width="1.7"/>
      <path d="M6.4 10h1.6m2.4 0H12m2.4 0H16m1.6 0h.1M7 14h10" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
    `,
  };

  EB.ICONS = ICONS;

  EB.icon = function (name, className = "") {
    const inner = ICONS[name] || ICONS.sparkle;
    const cls = className ? `eb-ico ${className}` : "eb-ico";
    return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`;
  };
})();
