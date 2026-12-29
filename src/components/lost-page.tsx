import Link from "next/link";
import { BACK } from "@/components/page-slide";
import { LedSign } from "@/components/sign";

/** For a wrong address, and for a page that broke. */
export function LostPage({
  sign,
  title,
  text,
  children,
}: {
  sign: string[];
  title: string;
  text: string;
  /** What else the player can do here. */
  children?: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center gap-6 px-4 py-10 sm:px-8">
      <div className="flex">
        <LedSign words={sign} />
      </div>
      <h1 className="font-display text-5xl leading-tight text-balance">
        {title}
      </h1>
      <p className="max-w-[52ch] text-lg leading-relaxed text-soft">{text}</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {children}
        <Link
          href="/"
          transitionTypes={BACK}
          className="flex min-h-12 items-center underline decoration-line underline-offset-4 hover:decoration-red"
        >
          Back to all stories
        </Link>
      </div>
    </main>
  );
}
