import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { DemoVideo } from "@/components/demo-video";
import { Figure } from "@/components/figures";
import { Icon } from "@/components/icons";
import { LedSign } from "@/components/sign";
import { NameStrip, OPENING_MOODS, Stage } from "@/components/stage";
import { REPO } from "@/lib/links";
import { LANGUAGE_NAMES } from "@/lib/story";
import { Faces, ScriptLine, type Entry } from "./play/script";

/** From the game in the demo video, word for word. */
const SCENE: Entry[] = [
  { id: 1, you: "Chotu, what did you find where the bag was?" },
  {
    id: 2,
    language: "en-IN",
    character: "chotu",
    emotion: "calm",
    text: "I found half of a torn first class ticket near the seat, detective.",
    english:
      "I found half of a torn first class ticket near the seat, detective.",
  },
  { id: 3, now: "hi-IN" },
  { id: 4, you: "छोटू, मीरा के दुपट्टे पर वो क्या है?" },
  {
    id: 5,
    language: "hi-IN",
    character: "chotu",
    emotion: "calm",
    text: "उस पर एक लाल धागा लगा है, detective।",
    english: "There is a red thread stuck to it, detective.",
  },
  { id: 6, now: "ta-IN" },
  { id: 7, you: "மீரா, நீங்க எந்த station-ல ஏறினீங்க?" },
  {
    id: 8,
    language: "ta-IN",
    character: "meera",
    emotion: "calm",
    text: "நான் Andheri-ல தான் ஏறினேன், detective.",
    english: "I boarded at Andheri, detective.",
  },
];

const PRODUCTS = [
  ["Saaras", "Hears you, and knows which language you speak"],
  ["Sarvam 105B", "Plays Rao, Meera and Chotu"],
  ["Bulbul", "Gives each of them a voice and feelings"],
  ["Sarvam Prism", "Tells a question from an accusation"],
  ["Sarvam Translate", "Writes the subtitles"],
  ["Dictate", "Writes down your spoken notes"],
  ["Document AI", "Reads the paper you hold up"],
  ["Voice Agents", "Puts Savita on the phone"],
  ["Cowork", "Reports your case in the newspaper"],
  ["Content Studio", "Dubs the trailer"],
  ["Token Factory", "Runs the models, with a second one ready"],
];

const PLAY =
  "flex min-h-13 items-center rounded-md bg-red px-7 text-xl font-semibold text-sheet transition-colors hover:bg-red-deep";
const WIDE = "mx-auto w-full max-w-[96rem] px-4 sm:px-8";
const TITLE =
  "font-display text-[clamp(2.4rem,4.4vw,4.2rem)] leading-[1.08] text-balance";

export default function Home() {
  return (
    <>
      <Faces />
      <div className="mx-auto flex w-full max-w-[96rem] flex-col px-4 sm:px-8 lg:min-h-dvh">
        <div className="flex pt-5">
          <LedSign
            words={[
              "शेवटची लोकल: विरार",
              "Last local: Virar",
              "फलाट क्रमांक ४",
              "Platform 4",
            ]}
          />
        </div>

        <main className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <header>
            <h1>
              <span
                lang="hi"
                className="block pt-[0.12em] font-display text-[clamp(5rem,11.5vw,11rem)] leading-[0.95]"
              >
                कहानी
              </span>
              <span className="ml-1 block font-press text-[clamp(2.4rem,4.6vw,4.4rem)] leading-none text-red italic">
                Live
              </span>
            </h1>
            <p lang="hi" className="mt-7 text-3xl leading-snug xl:text-4xl">
              सिर्फ़ सुनिए मत। <span className="text-red">बोलिए।</span>
            </p>
            <p className="mt-4 max-w-[44ch] text-xl leading-relaxed text-soft">
              A mystery you solve by talking. Question the suspects out loud, in
              any of 11 languages, and they answer you.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/play" className={PLAY}>
                Play the story
              </Link>
              <a
                href="#demo"
                className="flex min-h-13 items-center gap-2 rounded-md border border-ink pr-6 pl-4 text-xl font-semibold transition-colors hover:bg-fold"
              >
                <Icon name="play" className="size-7" />
                Watch the demo
              </a>
            </div>
            <p className="mt-4 text-soft">Free, in your browser. No sign-up.</p>
          </header>

          <Link
            href="/play"
            className="block overflow-hidden rounded-md border border-ink bg-sheet"
          >
            <div className="stage-box aspect-[16/9] w-full overflow-hidden bg-leaf lg:max-h-[calc(100dvh-19rem)]">
              <ViewTransition name="carriage" share="carriage" default="none">
                <Stage
                  moods={OPENING_MOODS}
                  label="Inspector Rao, Meera and Chotu in the last coach of a night train"
                />
              </ViewTransition>
            </div>
            <NameStrip />
            <div className="p-5 sm:px-7">
              <h2 className="font-display text-4xl leading-tight">
                The last local to Virar
              </h2>
              <p className="mt-1 max-w-[62ch] text-lg leading-snug text-soft">
                A red bag has vanished on the last train of the night. Somebody
                in this coach took it, and you have twelve stops to find out
                who.
              </p>
            </div>
          </Link>
        </main>
      </div>

      <section
        id="demo"
        className="bg-ink px-4 py-16 text-paper sm:px-8 lg:py-20"
      >
        <div className="mx-auto max-w-[min(92rem,140vh)]">
          <h2 className={`${TITLE} max-w-[20ch]`}>
            A radio drama talks at you. This one listens.
          </h2>
          <p className="mt-4 mb-9 max-w-[60ch] text-xl leading-relaxed text-fold">
            Stories in our own languages are something we only hear. Here you
            are in the story, and it turns on what you say. Watch a case from
            the first question to the arrest, recorded in the real app.
          </p>
          <DemoVideo />
          <p className="mt-4 text-lg">
            <Link
              href="/watch"
              className="underline decoration-soft underline-offset-4 hover:decoration-board"
            >
              Open the demo on its own page
            </Link>
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div
          className={`${WIDE} grid items-center gap-12 lg:grid-cols-2 lg:gap-20`}
        >
          <div>
            <h2 className={TITLE}>Start in English. Go on in Hindi.</h2>
            <p className="mt-4 max-w-[50ch] text-xl leading-relaxed text-soft">
              Just talk in another language, in the middle of the story. The
              characters hear it and answer in the same one.
            </p>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-3xl leading-snug font-semibold xl:text-4xl">
              {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
                <li key={code} lang={code.replace("od-", "or-")}>
                  {name}
                </li>
              ))}
            </ul>
          </div>
          <ol
            aria-label="A scene from the game"
            className="flex flex-col gap-5 rounded-md border border-ink bg-sheet p-5 sm:p-8"
          >
            {SCENE.map((entry) => (
              <ScriptLine
                key={entry.id}
                entry={entry}
                subtitles="en-IN"
                current={false}
              />
            ))}
          </ol>
        </div>
      </section>

      <section className="pb-16 lg:pb-24">
        <div className={WIDE}>
          <h2 className={`${TITLE} max-w-[18ch]`}>
            Do what a detective would do
          </h2>
          <div className="mt-9 grid gap-5 lg:grid-cols-[7fr_5fr]">
            <div className="grid min-h-80 grid-cols-[minmax(0,1fr)_38%] overflow-hidden rounded-md bg-red text-sheet">
              <div className="self-center p-6 sm:p-9">
                <h3 className="font-display text-3xl leading-tight sm:text-4xl">
                  Cut in when they lie
                </h3>
                <p className="mt-2 max-w-[34ch] text-xl leading-snug">
                  Start talking while they talk. They stop, and answer what you
                  just said.
                </p>
              </div>
              <svg
                role="img"
                aria-label="Meera, caught in a lie"
                viewBox="30 0 260 330"
                preserveAspectRatio="xMidYMin slice"
                className="chatter size-full bg-leaf"
              >
                <Figure id="meera" mood="fear" speaking />
              </svg>
            </div>
            <div className="grid min-h-80 grid-cols-[minmax(0,1fr)_38%] overflow-hidden rounded-md bg-savita text-sheet">
              <div className="self-center p-6 sm:p-9">
                <h3 className="font-display text-3xl leading-tight sm:text-4xl">
                  Phone Savita
                </h3>
                <p className="mt-2 text-xl leading-snug">
                  Stuck? The control room gives you a hint.
                </p>
              </div>
              <svg
                role="img"
                aria-label="Savita in the control room, with a headset"
                viewBox="30 0 260 330"
                preserveAspectRatio="xMidYMin slice"
                className="size-full bg-leaf"
              >
                <Figure id="savita" />
              </svg>
            </div>
            <div className="overflow-hidden rounded-md border border-ink bg-sheet p-6 sm:p-9 lg:col-span-2">
              <div className="grid items-center gap-8 lg:grid-cols-[4fr_8fr]">
                <div>
                  <h3 className="font-display text-3xl leading-tight sm:text-4xl">
                    Show them a paper
                  </h3>
                  <p className="mt-2 max-w-[36ch] text-xl leading-snug text-soft">
                    A torn ticket, the chai book, or a photo of your own. They
                    read it, and it can go badly for them.
                  </p>
                </div>
                <div className="grid gap-5 sm:grid-cols-3 sm:gap-4">
                  {[
                    ["torn-ticket", "A torn first class ticket"],
                    ["chai-book", "A page from Chotu's chai book"],
                    ["lost-bag", "The report about the lost bag"],
                  ].map(([file, label]) => (
                    <Image
                      key={file}
                      src={`/papers/${file}.png`}
                      alt={label}
                      width={720}
                      height={480}
                      unoptimized
                      className="h-48 w-full object-contain sm:h-44 lg:h-52"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden bg-stall py-16 text-news lg:py-24">
        <div
          className={`${WIDE} grid items-center gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20`}
        >
          <div>
            <h2 className={TITLE}>By morning, your case is in the paper</h2>
            <p className="mt-4 max-w-[46ch] text-xl leading-relaxed">
              Catch the thief, arrest the wrong person or run out of stops. A
              reporter writes how your story ended, and you can read it in any
              of the 11 languages.
            </p>
          </div>
          <div className="relative pt-[17%] pl-[11%]">
            <Image
              src="/demo/front-page-hi.jpg"
              alt="The front page in Hindi"
              width={1283}
              height={795}
              unoptimized
              className="paper absolute top-0 left-0 w-[92%] -rotate-4"
            />
            <Image
              src="/demo/front-page-en.jpg"
              alt="The front page in English: Six Stops, One Red Bag: Meera Confesses"
              width={1283}
              height={795}
              unoptimized
              className="paper relative w-full rotate-1"
            />
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className={WIDE}>
          <h2 className={`${TITLE} max-w-[22ch]`}>
            All 11 Sarvam products are on this train
          </h2>
          <div className="mt-9 rounded-md border-[3px] border-[#2d3557] bg-[#0c1020] px-5 py-3 sm:px-9 sm:py-5">
            <dl>
              {PRODUCTS.map(([name, job]) => (
                <div
                  key={name}
                  className="grid gap-x-8 border-b border-[#2d3557] py-3 last:border-0 sm:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]"
                >
                  <dt className="text-2xl font-bold text-[#ffb21f]">{name}</dt>
                  <dd className="text-xl leading-snug text-[#f4e3bd] sm:self-center">
                    {job}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="bg-board py-16 lg:py-20">
        <div
          className={`${WIDE} flex flex-wrap items-center justify-between gap-8`}
        >
          <h2 className={`${TITLE} max-w-[18ch]`}>
            Twelve stops, one thief. Ask away.
          </h2>
          <Link href="/play" className={PLAY}>
            Play the story
          </Link>
        </div>
      </section>

      <footer className={`${WIDE} py-8 text-soft`}>
        <div className="flex flex-wrap justify-between gap-x-10 gap-y-4">
          <p>
            Rao, Meera and Chotu are AI voices, made with Sarvam Bulbul.
            <br />
            Made for the Sarvam Year-End Hackathon.
          </p>
          <ul className="flex flex-wrap gap-x-7 gap-y-2">
            {[
              ["/watch", "Demo"],
              ["/lab", "Voice Lab"],
              [REPO, "The code on GitHub"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  className="underline decoration-line underline-offset-4 hover:text-ink hover:decoration-red"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </>
  );
}
