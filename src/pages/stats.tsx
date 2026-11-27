/** src/pages/stats.tsx **/
import EnvironmentalFootprintChart from "../components/features/stats/EnvironmentalFootprintChart";
import TemporalTrendsChart from "../components/features/stats/TemporalTrendsChart";
import AIFleetEfficiencyChart from "../components/features/stats/AIFleetEfficiencyChart";
import MeanTimeToProcessChart from "../components/features/stats/MeanTimeToProcessChart";
import HotspotDensityChart from "../components/features/stats/HotspotDensityChart";
import TrashCompositionChart from "../components/features/stats/TrashCompositionChart";
import StatsBentoCard from "../components/features/stats/StatsBentoCard";
import { Button } from "../components/shared/Button";
import LoadingScreen from "../components/shared/LoadingScreen";
import { Title } from "../components/shared/Title";
import { useEnvironmentalFootprint } from "../hooks/stats/useEnvironmentalFootprint";
import { useStatsSummary } from "../hooks/stats/useStatsSummary";
import { useTranslation } from "react-i18next";
import { useFunFacts } from "../hooks/stats/useFunFacts";
import FunFactBox from "../components/features/stats/FunFactBox";
import { useExportCleanupManifest } from "../hooks/stats/useExportCleanupManifest";
import { useExportCleanupManifestPdf } from "../hooks/stats/useExportCleanupManifestPdf";
import { useQueryClient } from "@tanstack/react-query";

const StatsPage = () => {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const dateRangeDays = 7;
  const environmentalFootprintQuery = useEnvironmentalFootprint();
  const summaryQuery = useStatsSummary(dateRangeDays);
  const funFactsQuery = useFunFacts(
    i18n.language as "en" | "hu" | undefined,
    4,
  );
  const exportCleanupManifestMutation = useExportCleanupManifest();
  const exportPdfMutation = useExportCleanupManifestPdf();

  const onExportManifest = () => {
    exportCleanupManifestMutation.mutate({
      days: dateRangeDays,
      language: i18n.language as "hu" | "en",
    });
  };

  const onExportPdf = () => {
    exportPdfMutation.mutate({
      days: dateRangeDays,
      language: i18n.language as "hu" | "en",
    });
  };

  const onRefreshData = () => {
    void queryClient.invalidateQueries({ queryKey: ["stats"] });
  };

  if (
    environmentalFootprintQuery.isLoading ||
    summaryQuery.isLoading ||
    funFactsQuery.isLoading
  ) {
    return <LoadingScreen />;
  }

  if (!environmentalFootprintQuery.data || !summaryQuery.data) {
    return (
      <div role="alert" className="min-h-screen bg-hyperion-cream px-6 pt-24 text-center text-hyperion-deep-sea">
        <p>{t("stats.page.loadError", "Statistics could not be loaded. Please try again.")}</p>
        <Button text={t("common.retry", "Try again")} onClick={onRefreshData} className="mt-4" fullWidth={false} />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-[#FDFCF8] via-[#FDFCF8] to-[#F5F3ED] selection:bg-hyperion-soft-sky/30">
      <div className="relative z-10 mx-auto w-full max-w-400 px-6 pb-40 pt-10 sm:px-10">
        {/* Header Section */}
        <header className="mb-12 space-y-8">
          <div className="space-y-3">
            <Title text={t("stats.page.title")} size="5xl" />
            <p className="text-sm font-medium text-hyperion-slate-grey/70 max-w-3xl">
              {t("stats.page.subtitle")}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              fullWidth={false}
              size="sm"
              text={
                summaryQuery.isFetching ||
                environmentalFootprintQuery.isFetching
                  ? `${t("stats.command.refresh", "Refresh Data")}...`
                  : t("stats.command.refresh", "Refresh Data")
              }
              onClick={onRefreshData}
              theme="info"
              className="px-4! py-2.5! text-[12px]! uppercase! tracking-wider! font-semibold! shadow-none!"
            />

            <Button
              fullWidth={false}
              size="sm"
              text={
                exportCleanupManifestMutation.isPending
                  ? `${t("stats.command.exportManifest", "Export Manifest")}...`
                  : t("stats.command.exportManifest", "Export Manifest")
              }
              onClick={onExportManifest}
              disabled={
                !summaryQuery.data || exportCleanupManifestMutation.isPending
              }
              theme="info"
              className="px-4! py-2.5! text-[12px]! uppercase! tracking-wider! font-semibold! shadow-none!"
            />
            <Button
              fullWidth={false}
              size="sm"
              text={
                exportPdfMutation.isPending
                  ? `${t("stats.command.exportPdf", "Export PDF")}...`
                  : t("stats.command.exportPdf", "Export PDF")
              }
              onClick={onExportPdf}
              disabled={!summaryQuery.data || exportPdfMutation.isPending}
              theme="primary"
              className="px-4! py-2.5! text-[12px]! uppercase! tracking-wider! font-semibold! shadow-none!"
            />
          </div>
        </header>

        {/* Main Grid Layout */}
        <section className="space-y-12">
          {/* Environmental Footprint - Hero Section */}
          <StatsBentoCard
            id="chart-environmental"
            title={t("stats.environmental.title", "Environmental Footprint")}
            description={t(
              "stats.info.environmental",
              "Combines mapped impact area and detected waste events to show mission-level ecological load.",
            )}
            className="min-w-0"
          >
            <EnvironmentalFootprintChart
              data={environmentalFootprintQuery.data}
            />
          </StatsBentoCard>

          {/* Fun Facts */}
          {(funFactsQuery.data?.facts.length ?? 0) > 0 && (
            <div className="grid grid-cols-12 gap-6">
              {funFactsQuery.data?.facts.slice(0, 2).map((fact, index) => (
                <StatsBentoCard
                  key={`${fact.title}-${index}`}
                  id={`chart-funfact-${index + 1}`}
                  className="col-span-12 lg:col-span-6"
                >
                  <FunFactBox funFact={fact} index={index} />
                </StatsBentoCard>
              ))}
            </div>
          )}

          {/* Hotspot & Mean Time to Process */}
          <div className="grid grid-cols-1 items-start gap-12 xl:grid-cols-2 xl:gap-6">
            <StatsBentoCard
              id="chart-hotspot"
              title={t("stats.hotspot.title", "Hotspot Density")}
              description={t(
                "stats.info.hotspot",
                "Measures concentration of high-confidence detections and spatial intensity of activity zones.",
              )}
              className="min-w-0"
            >
              <HotspotDensityChart />
            </StatsBentoCard>

            <StatsBentoCard
              id="chart-mttp"
              title={t("stats.meanTime.title", "Mean Time to Process")}
              description={t(
                "stats.info.mttp",
                "Shows median operational latency from input to completed processing for worker optimization.",
              )}
              className="min-w-0"
            >
              <MeanTimeToProcessChart />
            </StatsBentoCard>
          </div>

          {/* Temporal Trends */}
          <StatsBentoCard
            id="chart-temporal"
            title={t("stats.temporal.title", "Temporal Trends")}
            description={t(
              "stats.info.temporal",
              "Tracks detection volume over time to reveal acceleration, seasonality, and intervention effect.",
            )}
            className="min-w-0"
          >
            <TemporalTrendsChart />
          </StatsBentoCard>

          {/* Fun Facts */}
          {(funFactsQuery.data?.facts.length ?? 0) > 2 && (
            <div className="grid grid-cols-12 gap-6">
              {funFactsQuery.data?.facts.slice(2, 4).map((fact, index) => (
                <StatsBentoCard
                  key={`${fact.title}-${index}`}
                  id={`chart-funfact-${index + 3}`}
                  className="col-span-12 lg:col-span-6"
                >
                  <FunFactBox funFact={fact} index={index} />
                </StatsBentoCard>
              ))}
            </div>
          )}

          {/* Trash Composition & Fleet Efficiency */}
          <div className="grid grid-cols-1 items-start gap-12 xl:grid-cols-2 xl:gap-6">
            <StatsBentoCard
              id="chart-trash"
              title={t("stats.trash.title", "Trash Composition")}
              description={t(
                "stats.info.trash",
                "Distribution of classified waste categories to reveal dominant pollutant patterns.",
              )}
              className="min-w-0"
            >
              <TrashCompositionChart />
            </StatsBentoCard>

            <StatsBentoCard
              id="chart-fleet"
              title={t("stats.aiFleet.title", "AI Fleet Efficiency")}
              description={t(
                "stats.info.fleet",
                "Aggregates worker reliability, throughput, and success-failure balance across autonomous agents.",
              )}
              className="min-w-0"
            >
              <AIFleetEfficiencyChart />
            </StatsBentoCard>
          </div>
        </section>
      </div>
    </div>
  );
};

export default StatsPage;
