import type { QueryClient } from "@tanstack/react-query";

export const invalidateMediaQueries = (client: QueryClient) => Promise.all(
  [["vault"], ["upload", "recent-gallery"], ["map-data"], ["map-logs"], ["stats"], ["media"], ["video"]]
    .map((queryKey) => client.invalidateQueries({ queryKey })),
);
