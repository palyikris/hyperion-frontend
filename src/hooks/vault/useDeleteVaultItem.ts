import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toastService } from "../../services/toastService";
import { vaultService } from "../../services/vaultService";
import { api } from "../../api/axiosInstance";
import { invalidateMediaQueries } from "../../utils/invalidateMediaQueries";

export const useDeleteVaultItem = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (target: string | { id: string; mediaId: string }): Promise<void> => {
      if (typeof target === "string") await vaultService.deleteVaultItem(target);
      else await api.delete(`/lab/${target.mediaId}/detections/${target.id}`);
    },
    onSuccess: () => {
      void invalidateMediaQueries(queryClient);
      toastService.success(
        t("vault.toast.deleteSuccessTitle"),
        t("vault.toast.deleteSuccessMessage"),
      );
    },
    onError: (error) => {
      console.error("Failed to delete vault item:", error);
      toastService.error(
        t("vault.toast.deleteErrorTitle"),
        t("vault.toast.deleteErrorMessage"),
      );
    },
  });
};
