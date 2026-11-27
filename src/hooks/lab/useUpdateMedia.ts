import { useMutation, useQueryClient } from "@tanstack/react-query";
import { mediaService } from "../../services/mediaService";
import type { MediaPatchRequest } from "../../types/lab";
import { toastService } from "../../services/toastService";
import i18n from "i18next";
import { invalidateMediaQueries } from "../../utils/invalidateMediaQueries";
import { useNavigate } from "react-router-dom";

export const useUpdateMedia = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: ({
      mediaId,
      patchData,
    }: {
      mediaId: string;
      patchData: MediaPatchRequest;
    }) => mediaService.patchMedia(mediaId, patchData),
    onSuccess: (data, { patchData }) => {
      toastService.success(i18n.t("media.toast.updateSuccess"));
      if (!data && patchData.item_type === "video" && patchData.detections?.length === 0) {
        navigate("/vault", { replace: true });
      }
      return invalidateMediaQueries(queryClient);
    },
    onError: () => {
      toastService.error(i18n.t("media.toast.updateError"));
    },
  });
};
