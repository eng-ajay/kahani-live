"use client";

import { useEffect } from "react";
import { LostPage } from "@/components/lost-page";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => console.error(error), [error]);
  return (
    <LostPage
      sign={["गाडी थांबली आहे", "The train has stopped"]}
      title="Something broke on the line"
      text="This page did not load as it should. Try once more, or start again from the front page."
    >
      <button
        type="button"
        onClick={() => retry()}
        className="min-h-12 rounded-md bg-red px-6 text-lg font-semibold text-sheet transition-colors hover:bg-red-deep"
      >
        Try again
      </button>
    </LostPage>
  );
}
