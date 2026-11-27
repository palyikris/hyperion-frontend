import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  text: string;
  icon?: ReactNode;
  animateIcon?: boolean;
  theme?: "primary" | "info" | "danger" | "surface";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

export const Button = ({
  text,
  className = "",
  icon,
  type = "button",
  disabled = false,
  animateIcon = true,
  theme = "primary",
  size = "lg",
  fullWidth = true,
  ...props
}: ButtonProps) => {
  const iconOnly = text.trim().length === 0;
  const themeClasses = {
    primary: "bg-hyperion-deep-sea text-white hover:bg-hyperion-forest",
    info: "bg-hyperion-cool-aqua text-hyperion-deep-sea hover:bg-hyperion-sage-mint",
    danger: "bg-hyperion-burnt-orange text-white hover:bg-hyperion-burnt-orange/90",
    surface: "border border-hyperion-fog-grey bg-white text-hyperion-forest hover:bg-hyperion-soft-sky",
  };

  return (
    <button
      {...props}
      type={type}
      disabled={disabled}
      className={`hyperion-button hyperion-button--${size} ${iconOnly ? "hyperion-icon-button" : fullWidth ? "w-full" : "w-auto"} ${themeClasses[theme]} ${className}`}
    >
      {!iconOnly && <span>{text}</span>}
      {icon && (
        <span
          aria-hidden="true"
          className={`hyperion-button__icon ${animateIcon && !iconOnly ? "hyperion-button__icon--animated" : ""}`}
        >
          {icon}
        </span>
      )}
    </button>
  );
};
