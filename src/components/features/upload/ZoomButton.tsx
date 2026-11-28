import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { Button } from "../../shared/Button";

type ZoomButtonProps = {
  onZoom?: () => void;
  onSearchIconClick?: (e: React.MouseEvent) => void;
};

const ZoomButton = ({ onZoom, onSearchIconClick }: ZoomButtonProps) => {
  const { t } = useTranslation();
  const label = onSearchIconClick
    ? t("upload.card.open_lab", "Open image lab")
    : t("upload.card.zoom", "Zoom image");
  return (
    <div className="absolute bottom-3 right-3 gallery-card-action transition-opacity">
      <Button
        text=""
        theme="surface"
        size="sm"
        aria-label={label}
        title={label}
        onClick={(e) => {
          e.stopPropagation();
          if (onSearchIconClick) onSearchIconClick(e);
          else if (onZoom) onZoom();
        }}
        className="image-card-zoom-button"
        icon={<Search size={20} />}
      />
    </div>
  );
};

export default ZoomButton;
