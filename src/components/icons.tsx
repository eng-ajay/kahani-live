/** One set of line icons, drawn on a 24 x 24 grid. */
const PATHS = {
  note: "M5 4h11l3 3v13H5zM8 10h8M8 14h8M8 17h5",
  paper: "M4 6h16v13H4zM4 16l5-5 4 4 2-2 5 4M15.5 9.5h.01",
  phone:
    "M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z",
  subtitles: "M4 5h16v14H4zM7 12h4M14 12h3M7 15.5h7M17 15.5h0",
  mic: "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21",
  micOff:
    "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M4 3l16 18",
  play: "M8 5l11 7-11 7z",
  stop: "M7 7h10v10H7z",
  // A pair of handcuffs
  arrest:
    "M7.5 9.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9zM16.5 9.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9zM8 9.5V7l3-2h2l3 2v2.5",
  sound: "M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11",
  soundOff: "M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4",
};

export function Icon({
  name,
  className = "size-5",
}: {
  name: keyof typeof PATHS;
  className?: string;
}) {
  const solid = name === "play" || name === "stop";
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill={solid ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
