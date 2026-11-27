import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadService } from "../../services/uploadService";
import { invalidateMediaQueries } from "../../utils/invalidateMediaQueries";

export const useUploadFiles = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      files,
      onProgress,
      signal,
    }: {
      files: File[];
      onProgress?: (progress: number) => void;
      signal?: AbortSignal;
    }) => uploadService.uploadFiles(files, onProgress, signal),
    onSuccess: () => {
      void invalidateMediaQueries(queryClient);
    },
  });
};
