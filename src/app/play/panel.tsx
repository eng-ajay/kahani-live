import { useEffect, useRef } from "react";

/**
 * What the player can do now, below the script. Give each kind its own `key`,
 * so that it slides in. The button that opened it is gone, so it takes the
 * focus, and never its first button: a stray Enter must not arrest anyone.
 */
export function Panel({
  onCancel,
  className = "",
  ...props
}: React.ComponentProps<"div"> & { onCancel?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (document.activeElement === document.body)
      box.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      ref={box}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel?.();
      }}
      className={`arrive outline-none ${className}`}
      {...props}
    />
  );
}
