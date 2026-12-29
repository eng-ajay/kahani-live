"use client";

import { useRef, useState } from "react";
import { Icon } from "./icons";

/** The recorded demo. Nothing is loaded before the visitor presses play. */
export function DemoVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-paper outline-1 outline-white/15">
      <video
        ref={video}
        src="/demo/kahani-live-demo.mp4"
        poster="/demo/poster.jpg"
        width={1440}
        height={810}
        preload="none"
        playsInline
        controls={started}
        onPlay={(event) => {
          setStarted(true);
          event.currentTarget.focus();
        }}
        aria-label="Demo of Kahani Live"
        className="size-full"
      >
        <track
          kind="captions"
          src="/demo/narration.vtt"
          srcLang="en"
          label="Narrator"
        />
      </video>
      {!started && (
        <button
          type="button"
          onClick={() => {
            setStarted(true);
            video.current?.play();
          }}
          className="group absolute inset-0 flex cursor-pointer items-center justify-center bg-paper/35 transition-colors hover:bg-paper/15 focus-visible:-outline-offset-4 focus-visible:outline-board"
        >
          <span className="flex items-center gap-3 rounded-md bg-board py-3 pr-6 pl-4 text-lg font-semibold text-paper sm:text-2xl">
            <Icon name="play" className="size-8 sm:size-10" />
            Watch the demo, 2:49
          </span>
        </button>
      )}
    </div>
  );
}
