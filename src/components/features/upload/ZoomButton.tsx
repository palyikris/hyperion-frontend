import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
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
    <div className="gallery-card-action absolute bottom-3 right-3 transition-opacity">
      <Button
        text=""
        theme="surface"
        size="sm"
        className="image-card-zoom-button"
        aria-label={label}
        title={label}
        onClick={(event) => {
          event.stopPropagation();
          if (onSearchIconClick) onSearchIconClick(event);
          else onZoom?.();
        }}
        icon={<Search size={20} />}
      />
    </div>
  );
};

export default ZoomButton;
