import { useEffect, useState } from "react";
import { Button } from "../components/shared/Button";
import { Trash2 } from "lucide-react";
import Gallery from "../components/features/upload/Gallery";
import ImageModal from "../components/shared/ImageModal";
import LoadingScreen from "../components/shared/LoadingScreen";
import VaultHeader from "../components/features/vault/VaultHeader";
import VaultFilters from "../components/features/vault/VaultFilters";
import VaultPagination from "../components/features/vault/VaultPagination";
import VaultEmptyState from "../components/features/vault/VaultEmptyState";
import ConfirmModal from "../components/shared/ConfirmModal";
import { useVault } from "../hooks/vault/useVault";
import { useDeleteAllVault } from "../hooks/vault/useDeleteAllVault";
import type { CardStatus } from "../types/upload";
import Divider from "../components/shared/Divider";
import { useTranslation } from "react-i18next";
import { PageAtmosphere } from "../components/shared/decoration";

const VaultPage = () => {
  // Filter State
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CardStatus | "">("");
  const [orderBy, setOrderBy] = useState("created_at");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);

  // Wrapper functions to reset page when filters change
  const handleSearchChange = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  const handleStatusChange = (status: CardStatus | "") => {
    setStatusFilter(status);
    setPage(1);
  };

  const handleOrderByChange = (field: string) => {
    setOrderBy(field);
    setPage(1);
  };

  const handleToggleDirection = () => {
    setDirection((d) => (d === "asc" ? "desc" : "asc"));
    setPage(1);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const {
    data = {
      image_items: [],
      video_items: [],
      total: 0,
      page: 1,
      page_size: 20,
      total_pages: 0,
    },
    isLoading,
    isError,
    refetch,
  } = useVault({
    search: search || undefined,
    status: (statusFilter as CardStatus) || undefined,
    order_by: orderBy,
    direction: direction,
    page_size: pageSize,
    page,
  });

  const deleteAllMutation = useDeleteAllVault();
  const { t } = useTranslation();
  const hasItems = data.image_items.length > 0 || data.video_items.length > 0;

  useEffect(() => {
    if (!isLoading && !isError && page > Math.max(1, data.total_pages)) {
      const frame = requestAnimationFrame(() => setPage(Math.max(1, data.total_pages)));
      return () => cancelAnimationFrame(frame);
    }
  }, [data.total_pages, isLoading, isError, page]);

  const handleDeleteAll = () => {
    setShowDeleteAllModal(true);
  };

  const handleConfirmDeleteAll = () => {
    setShowDeleteAllModal(false);
    deleteAllMutation.mutate();
  };

  const [zoomedImage, setZoomedImage] = useState<{
    id: string;
    url: string;
  } | null>(null);

  const handleCardZoom = (itemId: string, imageUrl: string) => {
    setZoomedImage({ id: itemId, url: imageUrl });
  };
  const handleCloseModal = () => setZoomedImage(null);

  if ((isLoading && !hasItems) || deleteAllMutation.isPending) {
    return <LoadingScreen />;
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-hyperion-cream">
      <PageAtmosphere variant="vault" />
      <div className="relative mx-auto w-full max-w-7xl px-6 pb-20 pt-12 sm:px-10">
        <header className="flex flex-col items-start gap-4">
          <div className="w-full flex justify-between items-start">
            <VaultHeader />
            {data.total > 0 && (
              <button
                onClick={handleDeleteAll}
                disabled={deleteAllMutation.isPending || isLoading}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-hyperion-burnt-orange/20 text-hyperion-burnt-orange hover:bg-hyperion-burnt-orange/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title={t("vault.button.deleteAllTooltip", "Delete all media")}
                id="delete-all-button"
              >
                <Trash2 size={18} />
                <span className="text-sm font-semibold whitespace-nowrap">
                  {t("vault.button.deleteAll", "Delete All")}
                </span>
              </button>
            )}
          </div>
          <VaultFilters
            search={search}
            onSearchChange={handleSearchChange}
            statusFilter={statusFilter}
            onStatusChange={handleStatusChange}
            orderBy={orderBy}
            onOrderByChange={handleOrderByChange}
            direction={direction}
            onToggleDirection={handleToggleDirection}
            pageSize={pageSize}
            onPageSizeChange={handlePageSizeChange}
          />
        </header>

        <Divider
          label={t("vault.divider.label", "Your Media Vault")}
          leftDotClassName="bg-hyperion-burnt-orange"
          rightDotClassName="bg-hyperion-cool-aqua"
          textClassName="text-hyperion-forest/70"
          className="py-6"
        />

        {isError ? (
          <div role="alert" className="py-8 text-center text-hyperion-deep-sea">
            <p>{t("vault.loadError", "Your vault could not be loaded. Please try again.")}</p>
            <Button text={t("common.retry", "Try again")} onClick={() => void refetch()} fullWidth={false} className="mt-4" />
          </div>
        ) : hasItems ? (
          <Gallery
            items={data.image_items}
            video_items={data.video_items}
            onCardZoom={handleCardZoom}
          />
        ) : (
          <VaultEmptyState />
        )}
        <ImageModal
          open={!!zoomedImage}
          imageUrl={zoomedImage?.url || ""}
          alt={zoomedImage?.id}
          onClose={handleCloseModal}
        />

        {data.total_pages > 1 && (
          <VaultPagination
            currentPage={data.page}
            totalPages={data.total_pages}
            onPageChange={setPage}
            isLoading={isLoading}
          />
        )}
      </div>

      <ConfirmModal
        isOpen={showDeleteAllModal}
        title={t("vault.modal.deleteAllTitle", "Delete All Media?")}
        description={t(
          "vault.modal.deleteAllDescription",
          "This will permanently delete all items from your vault. This action cannot be undone.",
        )}
        icon={<Trash2 size={32} />}
        onConfirm={handleConfirmDeleteAll}
        onClose={() => setShowDeleteAllModal(false)}
        confirmText={t("common.delete", "Delete")}
        cancelText={t("common.cancel", "Cancel")}
        isDangerous
      />
    </div>
  );
};

export default VaultPage;
