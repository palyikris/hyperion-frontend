import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpDown, Filter, Search, X } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "../../shared/Button";
import { InputField } from "../../shared/InputField";
import { SelectField } from "../../shared/SelectField";
import {
  createVaultFiltersSchema,
  type VaultFiltersFormData,
} from "../../../schemas/vault/filters";
import type { CardStatus } from "../../../types/upload";

interface VaultFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: CardStatus | "";
  onStatusChange: (status: CardStatus | "") => void;
  orderBy: string;
  onOrderByChange: (field: string) => void;
  direction: "asc" | "desc";
  onToggleDirection: () => void;
  pageSize: number;
  onPageSizeChange: (pageSize: number) => void;
}

const VaultFilters = ({
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  orderBy,
  onOrderByChange,
  direction,
  onToggleDirection,
  pageSize,
  onPageSizeChange,
}: VaultFiltersProps) => {
  const { t } = useTranslation();
  const filtersSchema = useMemo(
    () => createVaultFiltersSchema(t),
    [t],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VaultFiltersFormData>({
    resolver: zodResolver(filtersSchema),
    mode: "onBlur",
    defaultValues: {
      search,
      status: statusFilter,
      order_by: orderBy,
      page_size: pageSize,
    },
  });

  useEffect(() => {
    reset({
      search,
      status: statusFilter,
      order_by: orderBy,
      page_size: pageSize,
    });
  }, [reset, search, statusFilter, orderBy, pageSize]);

  const onSubmit = (data: VaultFiltersFormData) => {
    onSearchChange(data.search.trim());
    onStatusChange(data.status as CardStatus | "");
    onOrderByChange(data.order_by);
    onPageSizeChange(data.page_size);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="relative isolate flex flex-wrap items-end w-full gap-4 overflow-hidden border border-hyperion-deep-sea/35 bg-white/80 p-4 shadow-[rgba(26,95,84,0.2)_0px_22px_60px]"
      style={{ borderRadius: "36px 64px 40px 72px / 52px 34px 60px 44px" }}
      aria-busy={isSubmitting}
    >
      <div
        className="pointer-events-none absolute -z-10 -top-16 right-10 h-24 w-40 bg-hyperion-soft-sky/70"
        style={{ borderRadius: "62% 38% 70% 30% / 44% 56% 44% 56%" }}
      />
      <div
        className="pointer-events-none absolute -z-10 -bottom-20 left-1/2 h-32 w-32 bg-hyperion-sage-mint/60"
        style={{ borderRadius: "50% 50% 62% 38% / 46% 54% 46% 54%" }}
      />
      <div className="w-full min-w-0 sm:w-64 sm:flex-1">
        <InputField
          label={t("vault.filters.searchLabel", "Search")}
          icon={Search}
          type="text"
          id="vault-search"
          placeholder={t("vault.filters.searchPlaceholder", "Search files...")}
          inputProps={register("search")}
          error={errors.search?.message}
          isCancellable={Boolean(search)}
          onClear={() => onSearchChange("")}
        />
      </div>

      <div className="w-full min-w-0 sm:w-56">
        <SelectField
          label={t("vault.filters.statusLabel", "Status")}
          icon={Filter}
          id="vault-status"
          options={[
            { label: t("vault.filters.statusAll", "All statuses"), value: "" },
            {
              label: t("vault.filters.statusPending", "Pending"),
              value: "PENDING",
            },
            {
              label: t("vault.filters.statusUploaded", "Uploaded"),
              value: "UPLOADED",
            },
            {
              label: t("vault.filters.statusExtracting", "Extracting"),
              value: "EXTRACTING",
            },
            {
              label: t("vault.filters.statusProcessing", "Processing"),
              value: "PROCESSING",
            },
            { label: t("vault.filters.statusReady", "Ready"), value: "READY" },
            {
              label: t("vault.filters.statusFailed", "Failed"),
              value: "FAILED",
            },
          ]}
          selectProps={register("status")}
          error={errors.status?.message}
          isCancellable={Boolean(statusFilter)}
          onClear={() => onStatusChange("")}
        />
      </div>

      <div className="w-full min-w-0 sm:w-56">
        <SelectField
          label={t("vault.filters.sortByLabel", "Sort By")}
          icon={Filter}
          id="vault-order-by"
          options={[
            {
              label: t("vault.filters.sortByCreated", "Created Date"),
              value: "created_at",
            },
            {
              label: t("vault.filters.sortByFilename", "Filename"),
              value: "filename",
            },
            {
              label: t("vault.filters.sortByStatus", "Status"),
              value: "status",
            },
          ]}
          selectProps={register("order_by")}
          error={errors.order_by?.message}
        />
      </div>

      <Button
        onClick={onToggleDirection}
        className="self-end shadow-sm"
        size="lg"
        aria-label={t("vault.filters.toggleDirection", "Reverse sort direction")}
        title={t(direction === "asc" ? "vault.filters.ascending" : "vault.filters.descending", direction === "asc" ? "Ascending" : "Descending")}
        text={""}
        type="button"
        icon={
          <ArrowUpDown
            size={20}
            className={`text-hyperion-cream transition-transform duration-300 ${direction === "asc" ? "rotate-180" : ""}`}
          />
        }
        animateIcon={false}
      ></Button>

      <div className="w-full min-w-0 sm:w-40">
        <SelectField
          label={t("vault.filters.pageSizeLabel", "Items Per Page")}
          icon={Filter}
          id="vault-page-size"
          options={[
            { label: "10", value: "10" },
            { label: "20", value: "20" },
            { label: "50", value: "50" },
            { label: "100", value: "100" },
          ]}
          selectProps={{
            ...register("page_size", { valueAsNumber: true }),
          }}
          error={errors.page_size?.message}
        />
      </div>

      <div className="relative flex w-full flex-col gap-3 sm:flex-row sm:justify-end">
        <Button
          type="submit"
          text={t("vault.filters.apply", "Apply filters")}
          icon={<Search className="w-4 h-4 text-white" />}
          className="px-6 sm:w-auto"
          size="sm"
          disabled={isSubmitting}
          id="apply-filters-button"
        />
        <Button
          type="button"
          text={t("vault.filters.reset", "Reset")}
          onClick={() => {
            reset();
            onSearchChange("");
            onStatusChange("");
            onOrderByChange("created_at");
            onPageSizeChange(20);
          }}
          disabled={isSubmitting}
          theme="danger"
          className="px-6 sm:w-auto"
          size="sm"
          icon={<X className="w-4 h-4 text-white" />}
          id="reset-filters-button"
        ></Button>
      </div>
    </form>
  );
};

export default VaultFilters;
