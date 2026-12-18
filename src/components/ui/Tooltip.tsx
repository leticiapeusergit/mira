"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import styles from "./Tooltip.module.css";

type TooltipProps = {
  /** Hoverable / focusable trigger. */
  children: React.ReactNode;
  /** Short text shown in the tooltip. */
  content: string;
  /** Element the arrow points at (e.g. an info icon). Defaults to the trigger itself. */
  anchorRef?: RefObject<Element | null>;
  className?: string;
};

const GAP = 10;
const MARGIN = 8;

/**
 * Dark tooltip anchored above an element, with an arrow pointing at it.
 * Rendered in a portal so cards with overflow hidden never clip it.
 */
export function Tooltip({ children, content, anchorRef, className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [place, setPlace] = useState<{ left: number; top: number; arrow: number; below: boolean } | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const id = useId();

  useEffect(() => setMounted(true), []);

  useLayoutEffect(() => {
    if (!open) return;
    const anchor = (anchorRef?.current ?? triggerRef.current)?.getBoundingClientRect();
    const tip = tipRef.current?.getBoundingClientRect();
    if (!anchor || !tip) return;
    const centre = anchor.left + anchor.width / 2;
    const left = Math.min(Math.max(centre - tip.width / 2, MARGIN), window.innerWidth - tip.width - MARGIN);
    // Below the anchor when there is no room above it.
    const above = anchor.top - tip.height - GAP >= MARGIN;
    setPlace({ left, top: above ? anchor.top - tip.height - GAP : anchor.bottom + GAP, arrow: centre - left, below: !above });
  }, [open, anchorRef]);

  const show = () => setOpen(true);
  const hide = () => {
    setOpen(false);
    setPlace(null);
  };

  return (
    <>
      <span
        ref={triggerRef}
        className={className}
        aria-describedby={open ? id : undefined}
        tabIndex={0}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onKeyDown={(e) => e.key === "Escape" && hide()}
      >
        {children}
      </span>
      {mounted &&
        open &&
        createPortal(
          <span
            ref={tipRef}
            id={id}
            role="tooltip"
            className={styles.tooltip}
            data-below={place?.below || undefined}
            style={{ left: place?.left ?? 0, top: place?.top ?? 0, visibility: place ? "visible" : "hidden", ["--arrow" as string]: `${place?.arrow ?? 0}px` }}
          >
            {content}
          </span>,
          document.body,
        )}
    </>
  );
}
