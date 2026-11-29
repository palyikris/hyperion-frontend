import React from "react";
import { useTranslation } from "react-i18next";
import { LogOut } from "lucide-react";

interface NavLogoutButtonProps {
  isOpen: boolean;
  onLogout: () => void | Promise<void>;
  disabled?: boolean;
}

const NavLogoutButton: React.FC<NavLogoutButtonProps> = ({
  isOpen,
  onLogout,
  disabled = false,
}) => {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={onLogout}
      disabled={disabled}
      className="cursor-pointer flex h-12 shrink-0 items-center gap-2 overflow-hidden p-3 rounded-xl transition-colors w-full group/item text-hyperion-soft-sky/60 hover:text-hyperion-sage-mint hover:bg-hyperion-cream/5 disabled:cursor-wait disabled:opacity-50"
    >
      <LogOut className="min-w-[24px] w-6 h-6 shrink-0" />
      <span
        className={`min-w-0 whitespace-nowrap transition-opacity duration-300 font-medium ${
          isOpen ? "opacity-100" : "opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100"
        }`}
      >
        {t("nav.logout")}
      </span>
    </button>
  );
};

export default NavLogoutButton;
