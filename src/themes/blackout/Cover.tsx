import { Figure } from "./figures";

/** Blackout on the shelf: one lantern, one old man, and his shadow. */
export function BlackoutCover() {
  return (
    <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="bkc-wall" gradientUnits="userSpaceOnUse" cx="250" cy="400" r="420">
          <stop offset="0" stopColor="#eaa650" />
          <stop offset=".18" stopColor="#c47a2c" />
          <stop offset=".42" stopColor="#7a4018" />
          <stop offset=".7" stopColor="#2e170a" />
          <stop offset="1" stopColor="#0b0604" />
        </radialGradient>
        <radialGradient id="bkc-halo">
          <stop offset="0" stopColor="#fff6d8" />
          <stop offset=".12" stopColor="#ffd083" stopOpacity=".85" />
          <stop offset=".5" stopColor="#f09a3a" stopOpacity=".24" />
          <stop offset="1" stopColor="#e08a30" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bkc-lit" gradientUnits="userSpaceOnUse" x1="24" y1="0" x2="150" y2="0">
          <stop offset="0" stopColor="#ffc878" />
          <stop offset=".22" stopColor="#c9772c" />
          <stop offset=".6" stopColor="#4a250e" />
          <stop offset="1" stopColor="#0b0604" />
        </linearGradient>
        <filter id="bkc-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <rect width="400" height="410" fill="url(#bkc-wall)" />
      <g fill="#070302" stroke="#070302" opacity=".85" filter="url(#bkc-soft)">
        <g transform="translate(250 404) scale(1.7) translate(-250 -404) translate(196 184) scale(-.5 .5)">
          <Figure id="haripada" />
        </g>
      </g>
      <rect y="410" width="400" height="110" fill="#080504" />
      <ellipse cx="250" cy="438" rx="230" ry="34" fill="url(#bkc-halo)" opacity=".55" />
      <g transform="translate(196 184) scale(-.5 .5)" fill="url(#bkc-lit)" stroke="url(#bkc-lit)">
        <Figure id="haripada" />
      </g>
      <circle cx="250" cy="392" r="150" fill="url(#bkc-halo)" style={{ mixBlendMode: "screen" }} />
      <g transform="translate(250 432) scale(.5)">
        <path d="M-25 -30 C-52 -84 -24 -128 0 -128 C24 -128 52 -84 25 -30" fill="none" stroke="#1c0f07" strokeWidth="3" />
        <path d="M-11 -30 C-27 -42 -25 -74 -11 -90 L11 -90 C25 -74 27 -42 11 -30 Z" fill="#fff3cf" />
        <path d="M-14 -100 H14 L11 -90 H-11 Z M-8 -108 H8 V-100 H-8 Z" fill="#1c0f07" />
        <path d="M-30 0 C-34 -10 -30 -22 -22 -22 H22 C30 -22 34 -10 30 0 Z" fill="#1c0f07" />
      </g>
    </svg>
  );
}
