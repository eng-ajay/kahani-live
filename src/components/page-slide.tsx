import { ViewTransition } from "react";

const SLIDE = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "none",
};

/** For a link that goes deeper into the app, and for one that returns. */
export const FORWARD = ["nav-forward"];
export const BACK = ["nav-back"];

/** Turns the page in the direction of the link. Goes around every page. */
export function PageSlide({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={SLIDE} exit={SLIDE} default="none">
      {children}
    </ViewTransition>
  );
}
