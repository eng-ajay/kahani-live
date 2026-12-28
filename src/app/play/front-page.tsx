import type { Language } from "@/lib/sarvam";
import type { Newspaper } from "@/lib/story";

/** Tomorrow's newspaper about this case, written by our Cowork reporter. */
export function FrontPage({
  paper,
  language,
}: {
  paper: Newspaper;
  language: Language;
}) {
  return (
    <article
      lang={language}
      aria-label="Tomorrow's newspaper"
      className="w-full max-w-[62ch] rounded-sm bg-lamp px-5 py-6 text-ink sm:px-8"
    >
      <p
        lang="en"
        className="flex flex-wrap justify-between gap-x-4 border-y-2 border-ink py-1 text-sm"
      >
        <span className="font-semibold">The Virar Local Times</span>
        <span>Morning edition</span>
      </p>
      <h3 className="mt-4 font-board text-3xl leading-tight font-bold text-balance sm:text-4xl">
        {paper.headline}
      </h3>
      <p className="mt-2 text-lg leading-snug">{paper.subhead}</p>
      <div className="mt-4 flex flex-col gap-3 leading-relaxed">
        {paper.story.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <blockquote className="mt-5 border-y border-ink/40 py-3 text-xl leading-snug font-semibold">
        “{paper.quote}”
        <footer className="mt-1 text-sm font-normal">{paper.quote_by}</footer>
      </blockquote>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <section>
          <h4 className="font-semibold">{paper.brief_title}</h4>
          <p className="mt-1 text-sm leading-relaxed">{paper.brief}</p>
        </section>
        <p className="self-start border border-ink p-3 text-sm leading-relaxed">
          {paper.advert}
        </p>
      </div>
    </article>
  );
}
