import React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { mainNavLinks } from "./navLinks";
import { toastService } from "../../services/toastService";

interface NavMenuLinksProps {
  isOpen: boolean;
  pathData: string;
  onClose: () => void;
}

const NavMenuLinks: React.FC<NavMenuLinksProps> = ({
  isOpen,
  pathData,
  onClose,
}) => {
  const { t } = useTranslation();
  const navLinksWithActive = mainNavLinks.map((link) => ({
    ...link,
    isActive: pathData.startsWith(link.href),
  }));

  return (
    <nav
      className="sidenav-inset flex min-h-0 shrink flex-col gap-2 w-full pl-6 overflow-x-hidden overflow-y-auto"
    >
      {navLinksWithActive.map((link) => (
        <Link
          key={link.labelKey}
          to={link.href}
          aria-label={t(link.labelKey)}
          aria-current={link.isActive ? "page" : undefined}
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            onClose();

            if (link.labelKey === "nav.main.lab") {
              setTimeout(() => {
                toastService.info(
                  t("nav.toast.labRedirectTitle"),
                  t("nav.toast.labRedirectMessage"),
                  5000,
                );
              }, 500);
            }
          }}
          className={`relative flex h-12 shrink-0 items-center gap-2 overflow-hidden p-3 rounded-xl transition-colors duration-200 w-full group/item
          ${
            link.isActive
              ? "bg-hyperion-forest text-hyperion-sage-mint"
              : "text-hyperion-soft-sky/60 hover:bg-hyperion-cream/10 hover:text-hyperion-sage-mint focus-visible:bg-hyperion-cream/10 focus-visible:text-hyperion-sage-mint"
          }`}
        >
          <link.icon className="min-w-[24px] w-6 h-6 shrink-0" />
          <span
            className={`min-w-0 whitespace-nowrap transition-opacity duration-300 font-medium ${
              isOpen
                ? "opacity-100"
                : "opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100"
            }`}
          >
            {t(link.labelKey)}
          </span>
        </Link>
      ))}
    </nav>
  );
};

export default NavMenuLinks;
