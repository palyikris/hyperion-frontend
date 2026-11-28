import { Trash2 } from "lucide-react";
import { Button } from "../../shared/Button";
import { useTranslation } from "react-i18next";

type DeleteButtonProps = {
  onDelete?: (e: React.MouseEvent) => void;
};

const DeleteButton = ({ onDelete }: DeleteButtonProps) => {
  const { t } = useTranslation();
  return (
    <div className="absolute bottom-3 left-3 gallery-card-action transition-opacity">
      <Button
        text=""
        theme="danger"
        size="sm"
        onClick={(event) => {
          event.stopPropagation();
          onDelete?.(event);
        }}
        aria-label={t("upload.card.delete", "Delete item")}
        title={t("upload.card.delete", "Delete item")}
        icon={<Trash2 size={20} />}
      />
    </div>
  );
};

export default DeleteButton;
