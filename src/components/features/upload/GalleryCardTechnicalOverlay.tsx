import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Camera, Cpu, Calendar, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import GalleryCardInfoRow from "./GalleryCardInfoRow";
import type { GalleryItemTechnicalMetadata } from "../../../types/upload";

interface GalleryCardTechnicalOverlayProps {
  showInfo: boolean;
  setShowInfo: (show: boolean) => void;
  technical_metadata?: GalleryItemTechnicalMetadata;
  address?: string;
  borderRadius?: string;
}

const GalleryCardTechnicalOverlay: React.FC<
  GalleryCardTechnicalOverlayProps
> = ({ showInfo, setShowInfo, technical_metadata, address, borderRadius }) => {
  const { t } = useTranslation();
  const device = [technical_metadata?.make, technical_metadata?.model]
    .map(value => value?.trim()).filter(Boolean).join(" ");

  return (
    <AnimatePresence>
      {showInfo && technical_metadata && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 0.2 } }}
          className="absolute inset-0 z-30 p-6 bg-hyperion-forest text-white flex flex-col"
          style={{
            backgroundClip: "padding-box",
            borderRadius: borderRadius || "0px",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex shrink-0 justify-between items-center gap-3 mb-4 border-b border-white/20 pb-2">
            <h5 className="font-bold tracking-widest uppercase text-[10px]">
              {t("upload.card.technical.heading", "Technical Specs")}
            </h5>
            <button
              type="button"
              onClick={() => setShowInfo(false)}
              aria-label={t("common.close", "Close")}
              className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X size={20} />
            </button>
          </div>

          <div className="min-h-0 space-y-4 overflow-y-auto pr-2 [overflow-wrap:anywhere] custom-scrollbar">
            <GalleryCardInfoRow
              icon={<Camera size={16} />}
              label={t("upload.card.technical.device", "Device")}
              value={device || t("upload.card.technical.unknown", "Unknown")}
            />
            <GalleryCardInfoRow
              icon={<Cpu size={16} />}
              label={t("upload.card.technical.software", "Software")}
              value={
                technical_metadata.software?.trim() ||
                t("upload.card.technical.unknown", "Unknown")
              }
            />
            <GalleryCardInfoRow
              icon={<Calendar size={16} />}
              label={t("upload.card.technical.dateTaken", "Date Taken")}
              value={
                technical_metadata.date_taken?.trim() ||
                t("upload.card.technical.unknown", "Unknown")
              }
            />

            {technical_metadata.gps && (
              <div className="pt-4 mt-2 border-t border-white/10">
                <div className="flex items-center gap-2 mb-3 text-hyperion-cool-aqua">
                  <MapPin size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">
                    {t("upload.card.technical.location", "Location")}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <div>
                    <span className="opacity-60 block">
                      {t("upload.card.technical.lat", "Lat")}
                    </span>
                    {technical_metadata.gps.lat}
                  </div>
                  <div>
                    <span className="opacity-60 block">
                      {t("upload.card.technical.lng", "Lng")}
                    </span>
                    {technical_metadata.gps.lng}
                  </div>
                  <div className="col-span-2 mt-1 italic text-hyperion-cool-aqua/90 text-xs leading-snug">
                    {address || technical_metadata.gps.address?.trim() ||
                      t(
                        "upload.card.technical.addressPending",
                        "Address retrieval in progress...",
                      )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GalleryCardTechnicalOverlay;
