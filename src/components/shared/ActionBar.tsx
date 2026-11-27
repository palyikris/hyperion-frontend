import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Ellipsis } from "lucide-react";
import { Button } from "./Button";

type ActionBarProps = {
  label: string;
  moreLabel: string;
  leading: ReactNode;
  primary: ReactNode;
  children: ReactNode;
};

export const ActionBar = ({ label, moreLabel, leading, primary, children }: ActionBarProps) => {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();

    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) setOpen(false);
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
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div role="group" aria-label={label} className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3">
      <div className="flex flex-wrap items-center gap-2">{leading}</div>
      <div className="ml-auto flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
        <div
          ref={containerRef}
          className="relative"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
          }}
        >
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
            onClick={() => setOpen((previous) => !previous)}
          />
          {open && (
            <div
              ref={panelRef}
              id={panelId}
              role="group"
              aria-label={moreLabel}
              className="absolute bottom-full left-0 z-50 sm:left-auto sm:right-0 mb-2 flex w-60 max-w-[calc(100vw-3rem)] flex-col gap-2 rounded-2xl border border-hyperion-sage-mint/50 bg-white p-2 shadow-xl shadow-hyperion-deep-sea/15"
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
        {primary}
      </div>
    </div>
  );
};
