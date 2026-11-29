import React from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/auth/useAuth";
import NavLogo from "./NavLogo";
import NavMenuLinks from "./NavMenuLinks";
import NavLogoutButton from "./NavLogoutButton";
import NavProfile from "./NavProfile";

const SideNav = () => {
  const { t } = useTranslation();
  const { logout, isLoggingOut } = useAuth();
  const pathData = useLocation().pathname;
  const [isOpen, setIsOpen] = React.useState(false);
  const navigationRef = React.useRef<HTMLElement>(null);
  const toggleRef = React.useRef<HTMLButtonElement>(null);

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  React.useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    const toggle = toggleRef.current;
    document.body.style.overflow = "hidden";
    navigationRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
      if (event.key !== "Tab") return;
      const controls = navigationRef.current?.querySelectorAll<HTMLElement>("a[href],button:not([disabled])");
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 48rem)");
    const closeOnDesktop = () => { if (desktop.matches) setIsOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeOnDesktop);
      toggle?.focus();
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={toggleRef}
        type="button"
        onClick={handleToggle}
        aria-label={t("nav.openMenu")}
        aria-expanded={isOpen}
        aria-controls="main-navigation"
        className="sidenav-mobile-toggle md:hidden fixed left-4 top-4 z-1500 flex h-11 w-11 items-center justify-center rounded-full bg-hyperion-deep-sea text-hyperion-cream shadow-xl"
      >
        <span className="sr-only">{t("nav.openMenu")}</span>
        <div className="flex flex-col gap-1">
          <span className="h-0.5 w-5 bg-current" />
          <span className="h-0.5 w-5 bg-current" />
          <span className="h-0.5 w-5 bg-current" />
        </div>
      </button>

      {isOpen && (
        <button
          type="button"
          onClick={handleClose}
          aria-label={t("nav.closeMenu")}
          className="md:hidden fixed inset-0 z-1500 bg-black/40"
        />
      )}

      {/* Visibility changes immediately so the opening drawer can receive focus. */}
      <aside
        ref={navigationRef}
        className={`sidenav group/sidebar fixed left-0 top-0 h-dvh z-2000 transition-[width,translate,transform] duration-300 ease-in-out
          w-[min(18rem,calc(100%-2rem))] md:w-24 md:hover:w-72 md:focus-within:w-72
          ${isOpen ? "visible translate-x-0" : "invisible -translate-x-full md:visible md:translate-x-0"}`}
        id="main-navigation"
        aria-label={t("nav.openMenu")}
      >
        {/* The decorative edge stays fixed while the controls scroll independently. */}
        <div className="sidenav-surface" aria-hidden="true">
          <svg className="sidenav-wave" viewBox="0 0 40 100" preserveAspectRatio="none" focusable="false">
            <path fill="currentColor" d="M0 0 H8 C44 6 44 18 24 26 C0 34 48 44 26 52 C4 60 48 70 26 78 C4 86 44 96 12 100 H0 Z" />
          </svg>
        </div>

        <div className="sidenav-scroll relative flex h-full min-h-0 w-full flex-col items-start overflow-x-hidden overflow-y-auto overscroll-contain py-6">
          <button type="button" onClick={handleClose} aria-label={t("nav.closeMenu")}
            className="absolute right-8 top-3 flex min-h-11 min-w-11 items-center justify-center rounded-full text-hyperion-cream hover:bg-white/10 md:hidden">
            <X size={20} />
          </button>
          {/* Logo Section */}
          <NavLogo isOpen={isOpen} />

          {/* Main Navigation */}
          <NavMenuLinks
            isOpen={isOpen}
            pathData={pathData}
            onClose={handleClose}
          />

          {/* Bottom Actions */}
          <div className="sidenav-inset mt-auto flex shrink-0 flex-col gap-3 w-full pl-6 pt-6">
            <NavLogoutButton
              isOpen={isOpen}
              onLogout={() => logout()}
              disabled={isLoggingOut}
            />

            {/* Profile Section */}
            <NavProfile isOpen={isOpen} onClose={handleClose} />
          </div>
        </div>
      </aside>
    </>
  );
};

export default SideNav;
