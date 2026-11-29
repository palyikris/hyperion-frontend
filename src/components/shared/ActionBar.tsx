import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Ellipsis } from "lucide-react";
import { Button } from "./Button";

type ActionBarProps = {
  label: string;
  moreLabel: string;
  leading?: ReactNode;
  primary: ReactNode;
  children: ReactNode;
  className?: string;
};

export const ActionBar = ({ label, moreLabel, leading, primary, children, className = "" }: ActionBarProps) => {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelLayout, setPanelLayout] = useState({ above: true, maxHeight: 384 });
  const updatePanelLayout = useCallback(() => {
    const bounds = containerRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const above = Math.max(0, bounds.top - 8);
    const below = Math.max(0, window.innerHeight - bounds.bottom - 8);
    const next = { above: above >= below, maxHeight: Math.floor(Math.min(384, Math.max(above, below))) };
    setPanelLayout(current => current.above === next.above && current.maxHeight === next.maxHeight ? current : next);
  }, []);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();

    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target) && !triggerRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("scroll", updatePanelLayout, { capture: true, passive: true });
    window.addEventListener("resize", updatePanelLayout);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("scroll", updatePanelLayout, true);
      window.removeEventListener("resize", updatePanelLayout);
    };
  }, [open, updatePanelLayout]);

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={label}
      className={`relative flex min-w-0 flex-wrap items-center gap-2 sm:gap-3 ${className}`}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      {leading && <div className="flex min-w-0 flex-wrap items-center gap-2">{leading}</div>}
      <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
        <Button
          ref={triggerRef}
          text=""
          aria-label={moreLabel}
          title={moreLabel}
          icon={<Ellipsis size={20} />}
          theme="surface"
          size="sm"
          fullWidth={false}
          animateIcon={false}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => {
            if (!open) updatePanelLayout();
            setOpen(previous => !previous);
          }}
        />
        {primary}
      </div>
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="group"
          aria-label={moreLabel}
          className={`absolute inset-x-0 z-50 flex flex-col gap-2 overflow-y-auto overscroll-contain rounded-2xl border border-hyperion-sage-mint/50 bg-white p-2 shadow-xl shadow-hyperion-deep-sea/15 sm:left-auto sm:w-64 sm:max-w-full ${panelLayout.above ? "bottom-full mb-2" : "top-full mt-2"}`}
          style={{ maxHeight: panelLayout.maxHeight }}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("button:not(:disabled)")) {
              setOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
};
