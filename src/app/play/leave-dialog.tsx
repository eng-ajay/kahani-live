import Link from "next/link";
import { BACK } from "@/components/page-slide";
import { useModal } from "./use-modal";

/** Leaving ends the story, so a tap on the logo asks first. */
export function LeaveDialog({
  open,
  onStay,
}: {
  open: boolean;
  onStay: () => void;
}) {
  const dialog = useModal(open);

  return (
    <dialog
      ref={dialog}
      onClose={onStay}
      aria-labelledby="leave-title"
      className="leave"
    >
      <h2 id="leave-title" className="font-display text-3xl leading-tight">
        Get off the train?
      </h2>
      <p className="mt-2 text-lg leading-snug text-soft">
        The story ends here, and your clues are lost.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onStay}
          className="min-h-12 main-button px-6 text-lg font-semibold"
        >
          Stay on
        </button>
        <Link
          href="/"
          transitionTypes={BACK}
          className="hud-button min-h-12 px-5 font-medium"
        >
          Get off
        </Link>
      </div>
    </dialog>
  );
}
