import { useTranslation } from "react-i18next";
import { Slider } from "../../shared/Slider";

type ConfidenceFilterProps = {
  confidenceThreshold: number;
  filteredCount: number;
  totalCount: number;
  onChange: (value: number) => void;
};

const ConfidenceFilter = ({
  confidenceThreshold,
  filteredCount,
  totalCount,
  onChange,
}: ConfidenceFilterProps) => {
  const { t } = useTranslation();

  return (
    <div className="lab-confidence border-t border-hyperion-fog-grey bg-white/70 px-3 py-3 sm:px-4">
      <div className="flex items-center justify-between gap-4">
        <label
          htmlFor="confidence-slider"
          className="text-xs font-semibold uppercase tracking-[0.2em] text-hyperion-deep-sea/80"
        >
          {t("lab.detections.confidence.min", "Min confidence")}
        </label>
        <span className="text-sm font-medium text-hyperion-deep-sea">
          {confidenceThreshold}%
        </span>
      </div>
      <Slider
        id="confidence-slider"
        min={0}
        max={100}
        step={5}
        value={confidenceThreshold}
        aria-valuetext={`${confidenceThreshold}%`}
        onValueChange={onChange}
        className="mt-2"
      />
      <div className="mt-1 flex justify-between text-xs text-hyperion-slate-grey/60">
        <span>0%</span>
        <span className="text-hyperion-deep-sea/70">
          {t("lab.detections.confidence.count", {
            filtered: filteredCount,
            total: totalCount,
            defaultValue: "{{filtered}} / {{total}} detections",
          })}
        </span>
        <span>100%</span>
      </div>
    </div>
  );
};

export default ConfidenceFilter;
