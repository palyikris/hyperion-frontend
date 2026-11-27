import type { CSSProperties } from "react";

export const chartTooltipWrapperStyle: CSSProperties = {
  maxWidth: "min(16rem, calc(100% - 5rem))",
  whiteSpace: "normal",
  zIndex: 50,
};

export const chartTooltipContentStyle: CSSProperties = {
  minWidth: 0,
  maxWidth: "100%",
  overflowWrap: "anywhere",
};
