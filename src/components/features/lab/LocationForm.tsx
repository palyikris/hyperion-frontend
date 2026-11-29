import { MapPinned, RotateCcw, Ruler, Save } from "lucide-react";
import type { SubmitHandler, UseFormHandleSubmit, UseFormRegister } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { InputField } from "../../shared/InputField";
import { Button } from "../../shared/Button";
import { ActionBar } from "../../shared/ActionBar";
import type { LabMetadataFormData } from "../../../schemas/lab/media";

type LocationFormProps = {
  id?: string;
  register: UseFormRegister<LabMetadataFormData>;
  handleSubmit: UseFormHandleSubmit<LabMetadataFormData>;
  onSubmit: SubmitHandler<LabMetadataFormData>;
  errors: {
    lat?: { message?: string };
    lng?: { message?: string };
    altitude?: { message?: string };
  };
  isDirty: boolean;
  isSubmitting: boolean;
  isUpdatePending: boolean;
  onReset: () => void;
};

const toOptionalNumber = (value: unknown) => {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  const parsedValue = Number(value);
  return Number.isNaN(parsedValue) ? undefined : parsedValue;
};

const LocationForm = ({
  id,
  register,
  handleSubmit,
  onSubmit,
  errors,
  isDirty,
  isSubmitting,
  isUpdatePending,
  onReset,
}: LocationFormProps) => {
  const { t } = useTranslation();

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="lab-location-form space-y-4"
      aria-busy={isSubmitting || isUpdatePending}
    >
      <fieldset disabled={isSubmitting || isUpdatePending} className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <InputField
          label={t("lab.form.latitudeLabel", "Latitude")}
          type="number"
          placeholder={t("lab.form.latitudePlaceholder", "Enter latitude...")}
          id="latitude"
          icon={MapPinned}
          inputProps={{
            step: "any",
            ...register("lat", { setValueAs: toOptionalNumber }),
          }}
          error={errors.lat?.message}
          className="min-w-0"
        />
        <InputField
          label={t("lab.form.longitudeLabel", "Longitude")}
          type="number"
          placeholder={t("lab.form.longitudePlaceholder", "Enter longitude...")}
          id="longitude"
          icon={MapPinned}
          inputProps={{
            step: "any",
            ...register("lng", { setValueAs: toOptionalNumber }),
          }}
          error={errors.lng?.message}
          className="min-w-0"
        />
        <InputField
          label={t("lab.form.altitudeLabel", "Altitude")}
          type="number"
          placeholder={t("lab.form.altitudePlaceholder", "Enter altitude...")}
          id="altitude"
          icon={Ruler}
          inputProps={{
            step: "any",
            ...register("altitude", { setValueAs: toOptionalNumber }),
          }}
          error={errors.altitude?.message}
          className="min-w-0"
        />
      </fieldset>

      <ActionBar
        className="lab-actions"
        label={t("lab.page.location", "Location")}
        moreLabel={t("lab.form.more_actions", "More actions")}
        primary={<Button
          type="submit"
          text={
            t("lab.form.save", "Save metadata") + (isUpdatePending ? "..." : "")
          }
          icon={<Save className="h-4 w-4 text-white" />}
          size="sm"
          fullWidth={false}
          disabled={!id || !isDirty || isSubmitting || isUpdatePending}
          id="save-minimap-location-btn"
        />}
      >
        <Button
          type="button"
          theme="info"
          text={t("lab.form.reset", "Reset")}
          icon={<RotateCcw className="h-4 w-4" />}
          onClick={onReset}
          size="sm"
          disabled={isSubmitting || isUpdatePending}
          id="reset-minimap-location-btn"
        />
      </ActionBar>
    </form>
  );
};

export default LocationForm;
