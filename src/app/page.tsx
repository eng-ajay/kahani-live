import Image from "next/image";
import Link from "next/link";
import { HeroCoach } from "@/components/coach/hero-coach";
import { DemoVideo } from "@/components/demo-video";
import { Icon } from "@/components/icons";
import { FORWARD, PageSlide } from "@/components/page-slide";
import { PoweredBy } from "@/components/powered-by";
import { LedSign } from "@/components/sign";
import { REPO } from "@/lib/links";
import { LANGUAGE_NAMES } from "@/lib/story";
import { ScriptLine, type Entry } from "./play/script";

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

const WIDE = "mx-auto w-full max-w-[96rem] px-4 sm:px-8";
const TITLE =
  "font-display text-[clamp(2.4rem,4.6vw,4.6rem)] leading-[1.06] text-balance";

function PlayLink() {
  return (
    <Link
      href="/play"
      transitionTypes={FORWARD}
      className="main-button min-h-14 px-8 text-xl font-semibold"
    >
      Play the story
    </Link>
  );
}

export default function Home() {
  return (
    <PageSlide>
      <div className="overflow-x-clip">
        <div aria-hidden className="page-line" />
        <div className="relative flex min-h-dvh flex-col">
          <HeroCoach className="absolute! inset-0" />
          <div
            aria-hidden
            className="hero-shade pointer-events-none absolute inset-0"
          />
          <nav
            aria-label="Main"
            className={`${WIDE} hud relative flex flex-wrap items-center gap-x-7 gap-y-3 pt-4 lg:pt-6`}
          >
            <div className="flex w-full max-w-md flex-1 max-sm:hidden">
              <LedSign
                words={[
                  "शेवटची लोकल: विरार",
                  "Last local: Virar",
                  "फलाट क्रमांक ४",
                  "Platform 4",
                ]}
              />
            </div>
            <ul className="flex items-center gap-x-6 text-lg font-medium sm:ml-auto">
              {[
                ["#demo", "Demo"],
                ["/lab", "Voice Lab"],
              ].map(([href, label]) => (
                <li key={href} className="last:max-sm:hidden">
                  <Link
                    href={href}
                    transitionTypes={href.startsWith("/") ? FORWARD : undefined}
                    className="flex min-h-11 items-center decoration-board underline-offset-6 hover:underline"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <PoweredBy className="ml-auto sm:hidden" />
          </nav>

          <main
            className={`${WIDE} hud relative flex flex-1 flex-col justify-end pt-[36dvh] pb-10 lg:justify-center lg:py-10`}
          >
            <h1>
              <span
                lang="hi"
                className="block pt-[0.12em] font-display text-[clamp(5rem,12vw,12rem)] leading-[0.92]"
              >
                कहानी
              </span>
              <span className="ml-1 block font-press text-[clamp(2.4rem,4.6vw,4.6rem)] leading-none text-flame italic">
                Live
              </span>
            </h1>
            <p
              lang="hi"
              className="mt-5 text-3xl leading-snug lg:mt-7 xl:text-4xl"
            >
              सिर्फ़ सुनिए मत। <span className="text-board">बोलिए।</span>
            </p>
            <p className="mt-3 max-w-[40ch] text-lg leading-relaxed text-ink/85 lg:text-xl">
              A mystery you solve by talking. Question the suspects out loud, in
              any of 11 languages, and they answer you.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <PlayLink />
              <a
                href="#demo"
                className="hud-button min-h-14 pr-6 pl-4 text-xl font-semibold"
              >
                <Icon name="play" className="size-7" />
                Watch the demo
              </a>
            </div>
            <p className="mt-4 text-soft">Free, in your browser. No sign-up.</p>
          </main>
          <div
            className={`${WIDE} pointer-events-none absolute inset-x-0 bottom-6 flex justify-end max-sm:hidden lg:bottom-8`}
          >
            <PoweredBy large className="pointer-events-auto" />
          </div>
        </div>

        <section className="py-20 lg:py-32">
          <div
            className={`${WIDE} grid items-end gap-8 lg:grid-cols-[7fr_5fr] lg:gap-20`}
          >
            <h2 className="rise font-display text-[clamp(2.8rem,6.4vw,6.5rem)] leading-[1.02] text-balance">
              The last local to Virar
            </h2>
            <p className="rise max-w-[46ch] text-xl leading-relaxed text-soft lg:pb-3">
              A red bag has vanished on the last train of the night. Somebody in
              this coach took it, and you have twelve stops to find out who.
            </p>
          </div>
        </section>

        <section id="demo" className="scroll-mt-6 pb-20 lg:pb-32">
          <div className="mx-auto max-w-[min(92rem,140vh)] px-4 sm:px-8">
            <div className="rise">
              <DemoVideo />
            </div>
            <div className="mt-9 grid gap-x-16 gap-y-4 lg:grid-cols-2">
              <h2 className={TITLE}>
                A radio drama talks at you. This one listens.
              </h2>
              <div className="max-w-[56ch] text-xl leading-relaxed text-soft lg:pt-3">
                <p>
                  Stories in our own languages are something we only hear. Here
                  you are in the story, and it turns on what you say. Watch a
                  case from the first question to the arrest, recorded in the
                  real app.
                </p>
                <p className="mt-4 text-lg">
                  <Link
                    href="/watch"
                    transitionTypes={FORWARD}
                    className="text-ink underline decoration-line underline-offset-4 hover:decoration-board"
                  >
                    Open the demo on its own page
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-white/8 bg-sheet py-20 lg:py-32">
          <div
            className={`${WIDE} grid items-start gap-12 lg:grid-cols-2 lg:gap-20`}
          >
            <div className="lg:sticky lg:top-24">
              <h2 className={TITLE}>Start in English. Go on in Hindi.</h2>
              <p className="mt-4 max-w-[50ch] text-xl leading-relaxed text-soft">
                Just talk in another language, in the middle of the story. The
                characters hear it and answer in the same one.
              </p>
              <ul className="names mt-8 flex flex-wrap gap-x-6 gap-y-2 text-3xl leading-snug font-semibold text-board xl:text-4xl">
                {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
                  <li key={code} lang={code.replace("od-", "or-")}>
                    {name}
                  </li>
                ))}
              </ul>
            </div>
            <ol
              aria-label="A scene from the game"
              className="tile flex flex-col gap-6 bg-paper p-5 sm:p-8 [&>li]:animate-none"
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

        <section className="py-20 lg:py-32">
          <div className={WIDE}>
            <h2 className={`${TITLE} max-w-[18ch]`}>
              Do what a detective would do
            </h2>
            <div className="mt-10 grid gap-5 lg:grid-cols-12">
              <div className="tile rise grid min-h-96 sm:grid-cols-2 lg:col-span-7">
                <div className="order-2 self-end p-6 sm:order-1 sm:p-9">
                  <h3 className="font-display text-3xl leading-tight sm:text-4xl">
                    Cut in when they lie
                  </h3>
                  <p className="mt-2 max-w-[34ch] text-xl leading-snug text-soft">
                    Start talking while they talk. They stop, and answer what
                    you just said.
                  </p>
                </div>
                <div className="relative order-1 min-h-72 overflow-hidden sm:order-2">
                  <Image
                    src="/scene/meera.webp"
                    alt="Meera, with a red thread on her dupatta"
                    width={760}
                    height={844}
                    unoptimized
                    className="tile-picture absolute inset-0 size-full object-cover object-[50%_20%]"
                  />
                </div>
              </div>
              <div className="tile rise flex min-h-96 flex-col justify-between gap-8 bg-[#1d2a4d] p-6 sm:p-9 lg:col-span-5">
                <div
                  aria-hidden
                  className="flex items-center gap-5 rounded-xl bg-paper/45 p-5"
                >
                  <span className="grid size-16 shrink-0 place-items-center rounded-full bg-savita text-paper">
                    <Icon name="phone" className="size-8" />
                  </span>
                  <span className="text-xl leading-tight font-semibold">
                    Savita
                    <span className="block text-base font-normal text-ink/75">
                      Control room
                    </span>
                  </span>
                  <span className="call-waves ml-auto h-8! text-savita">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-3xl leading-tight sm:text-4xl">
                    Phone Savita
                  </h3>
                  <p className="mt-2 text-xl leading-snug text-ink/80">
                    Stuck? The control room gives you a hint.
                  </p>
                </div>
              </div>
              <div className="tile rise p-6 sm:p-9 lg:col-span-12">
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
                        className="tile-picture h-48 w-full object-contain sm:h-44 lg:h-52"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden bg-stall py-20 lg:py-36">
          <div
            className={`${WIDE} grid items-center gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20`}
          >
            <div>
              <h2 className={TITLE}>By morning, your case is in the paper</h2>
              <p className="mt-4 max-w-[46ch] text-xl leading-relaxed text-ink/85">
                Catch the thief, arrest the wrong person or run out of stops. A
                reporter writes how your story ended, and you can read it in any
                of the 11 languages.
              </p>
            </div>
            <div className="relative pt-[17%] pl-[11%]">
              <Image
                src="/demo/front-page-hi.jpg"
                alt="The front page in Hindi"
                width={1282}
                height={850}
                unoptimized
                className="paper drift absolute top-0 left-0 w-[92%] -rotate-4"
              />
              <Image
                src="/demo/front-page-en.jpg"
                alt="The front page in English: Detective Out Of Stations, Red Bag Rides To Virar"
                width={1282}
                height={850}
                unoptimized
                className="paper relative w-full rotate-1"
              />
            </div>
          </div>
        </section>

        <section className="py-20 lg:py-32">
          <div className={WIDE}>
            <h2 className={`${TITLE} max-w-[22ch]`}>
              All 11 Sarvam products are on this train
            </h2>
            <div className="rise mt-10 rounded-xl border-2 border-[#2c3542] bg-[#06080c] px-5 py-3 sm:px-9 sm:py-5">
              <dl>
                {PRODUCTS.map(([name, job]) => (
                  <div
                    key={name}
                    className="board-row grid gap-x-8 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]"
                  >
                    <dt className="text-2xl font-bold text-[#ffb21f]">
                      {name}
                    </dt>
                    <dd className="text-xl leading-snug text-[#f4e3bd] sm:self-center">
                      {job}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden border-t border-white/8">
          <Image
            src="/scene/clue.webp"
            alt=""
            width={760}
            height={570}
            unoptimized
            className="absolute inset-y-0 right-0 h-full w-full object-cover opacity-40 lg:w-[62%] lg:opacity-80"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-linear-to-r from-paper from-38% via-paper/70 via-55% to-transparent"
          />
          <div
            className={`${WIDE} relative flex flex-col items-start gap-8 py-24 lg:py-40`}
          >
            <h2 className="max-w-[16ch] font-display text-[clamp(2.8rem,6vw,6rem)] leading-[1.03] text-balance">
              Twelve stops, one thief. Ask away.
            </h2>
            <PlayLink />
          </div>
        </section>

        <footer className="border-t border-white/8 py-8 text-soft">
          <div
            className={`${WIDE} flex flex-wrap justify-between gap-x-10 gap-y-4`}
          >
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
                    transitionTypes={href.startsWith("/") ? FORWARD : undefined}
                    className="flex min-h-11 items-center underline decoration-line underline-offset-4 hover:text-ink hover:decoration-board"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </footer>
      </div>
    </PageSlide>
  );
}
