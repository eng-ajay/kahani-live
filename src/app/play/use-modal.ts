import { useEffect, useLayoutEffect, useRef } from "react";

/** Opens and closes a dialog that covers the page. */
export function useModal(open: boolean) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open) dialog.current?.close();
  }, [open]);
  // Next.js only hides a page the player leaves. A dialog still open in there
  // would block every tap on the next page.
  useLayoutEffect(() => {
    const box = dialog.current;
    return () => box?.close();
  }, []);
  return dialog;
}
