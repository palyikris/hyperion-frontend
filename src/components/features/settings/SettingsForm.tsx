import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, Languages, User, Download } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "../../shared/Button";
import { InputField } from "../../shared/InputField";
import { SelectField } from "../../shared/SelectField";
import {
  createSettingsSchema,
  type SettingsFormData,
} from "../../../schemas/settings/settings";
import { useMeAuth } from "../../../hooks/auth/useMeAuth";
import { useUpdateMe } from "../../../hooks/auth/useUpdateMe";
import { useImagePreviewEffects } from "../../../hooks/useImagePreviewEffects";

export const SettingsForm = () => {
  const { t } = useTranslation();
  const imageEffects = useImagePreviewEffects();

  const settingsSchema = useMemo(
    () => createSettingsSchema(t),
    [t],
  );

  const { data: user } = useMeAuth();

  const update = useUpdateMe();
  const isSubmitting = update.isPending;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    mode: "onBlur",
    defaultValues: {
      full_name: "",
      language: "en",
    },
  });

  useEffect(() => {
    reset({
      full_name: user?.full_name?.toString() ?? "",
      language: user?.language?.toString() ?? "en",
    });
  }, [reset, user?.full_name, user?.language]);

  const onSubmit = (data: SettingsFormData) => {
    update.mutate(data);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="min-w-0 flex-1 space-y-8"
      aria-busy={isSubmitting}
    >
      <InputField
        label={t("settings.form.fullNameLabel")}
        icon={User}
        type="text"
        id="full-name"
        placeholder={t("settings.form.fullNamePlaceholder")}
        inputProps={register("full_name")}
        error={errors.full_name?.message}
      />

      <SelectField
        label={t("settings.form.languageLabel")}
        icon={Languages}
        id="app-language"
        rightIcon={<ChevronDown className="w-5 h-5" />}
        options={[
          { label: t("settings.form.languageOptionEnglish"), value: "en" },
          { label: t("settings.form.languageOptionHungarian"), value: "hu" },
        ]}
        selectProps={register("language")}
        error={errors.language?.message}
      />

      <div className="flex items-center justify-between gap-4 rounded-2xl border border-hyperion-fog-grey p-4">
        <div className="min-w-0">
          <p id="image-effects-label" className="text-sm font-semibold text-hyperion-deep-sea">
            {t("settings.form.imageEffectsLabel", "Image preview effects")}
          </p>
          <p id="image-effects-description" className="mt-1 text-xs text-hyperion-slate-grey">
            {t("settings.form.imageEffectsDescription", "Drone overlays and animations in full-screen previews. Saved on this browser.")}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={imageEffects.enabled}
          aria-labelledby="image-effects-label"
          aria-describedby="image-effects-description"
          onClick={() => imageEffects.setEnabled(!imageEffects.enabled)}
          className={`relative h-7 w-12 shrink-0 rounded-full p-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hyperion-deep-sea ${imageEffects.enabled ? "bg-hyperion-deep-sea" : "bg-hyperion-slate-grey/40"}`}
        >
          <span aria-hidden="true" className={`block h-5 w-5 rounded-full bg-white transition-transform ${imageEffects.enabled ? "translate-x-5" : "translate-x-0"}`} />
        </button>
      </div>

      <div className="pt-4 space-y-4">
        <Button
          type="submit"
          text={
            isSubmitting
              ? `${t("settings.form.submit")}...`
              : t("settings.form.submit")
          }
          icon={<Download size={15} />}
          disabled={isSubmitting}
        />
      </div>
    </form>
  );
};

export default SettingsForm;
