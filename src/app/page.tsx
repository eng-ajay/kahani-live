import Link from "next/link";
import { ViewTransition } from "react";
import { listStoryCards } from "@/lib/stories.server";
import { COVERS } from "@/themes/covers";

export default function Home() {
  const stories = listStoryCards().filter((story) => COVERS[story.id]);

  return (
    <div className="kl">
      <div className="kl-dial kl-label" aria-hidden="true">
        <span>Calcutta</span>
        <span>Medium wave</span>
        <span>Kahani Live</span>
        <i className="kl-needle" />
      </div>

      <header className="kl-mast">
        <p className="kl-air kl-label">
          <i aria-hidden="true" /> On air
        </p>
        <h1>
          <span lang="hi">कहानी</span>
          <em>Live</em>
        </h1>
        <p className="kl-pitch" lang="hi">
          सिर्फ़ सुनिए मत। <b>बोलिए।</b>
        </p>
        <p className="kl-what">
          Audio dramas you talk to. You speak, the characters answer in their own voices, and the
          story turns on what you say.
        </p>
      </header>

      <main className="kl-shelf">
        <h2 className="kl-label">Tonight&rsquo;s story</h2>
        <ul>
          {stories.map((story) => {
            const Cover = COVERS[story.id];
            return (
              <li key={story.id}>
                <Link href={`/story/${story.id}`} className="kl-story" prefetch>
                  <ViewTransition name={`world-${story.id}`} share="world" default="none">
                    <div className="kl-cover">
                      <Cover />
                    </div>
                  </ViewTransition>
                  <div className="kl-story-text">
                    <p className="kl-label">Hindi · Mystery</p>
                    <h3 lang="hi">{story.titleHindi}</h3>
                    <p className="kl-label">{story.title}</p>
                    <p className="kl-tagline">{story.tagline}</p>
                    <p className="kl-synopsis">{story.synopsis}</p>
                    <p className="kl-go">
                      <span lang="hi">कहानी में जाइए</span>
                      <span aria-hidden="true">→</span>
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
          <li className="kl-soon">
            <p lang="hi">और कहानियाँ लिखी जा रही हैं।</p>
            <p>More stories are being written.</p>
          </li>
        </ul>
      </main>

      <footer className="kl-how">
        <p>
          <b lang="hi">बोलिए</b>
          <span>Ask anyone anything, in Hindi, out loud.</span>
        </p>
        <p>
          <b lang="hi">सुनिए</b>
          <span>Every character answers in a voice of their own, with feeling.</span>
        </p>
        <p>
          <b lang="hi">चुनिए</b>
          <span>What you say decides how the night ends.</span>
        </p>
        <p className="kl-credit kl-label">
          Voices by Sarvam Bulbul
          <br />A hackathon build
        </p>
      </footer>
    </div>
  );
}
