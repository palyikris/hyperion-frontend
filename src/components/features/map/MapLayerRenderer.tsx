import React, { useState } from "react";
import { Marker, Popup, Rectangle, Polyline, useMap, useMapEvents } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import type { DivIcon } from "leaflet";

import HeatmapLayer from "./HeatmapLayer";
import GridPopup from "./GridPopup";
import {
  convertVideoDetectionToMapItem,
  type GridCell,
  type MapItem,
} from "../../../types/map";
import type { VideoDetection } from "../../../types/lab";

type ViewMode = "markers" | "heatmap" | "grid";

const VIDEO_DETECTION_REVEAL_ZOOM = 13;

type Cluster = {
  getChildCount: () => number;
};

type MapLayerRendererProps = {
  viewMode: ViewMode;
  items: MapItem[];
  video_detections: {
    [media_id: string]: VideoDetection[];
  };
  heatmapPoints: [number, number, number][];
  gridCells: GridCell[];
  maxGridCount: number;
  createClusterCustomIcon: (cluster: Cluster) => DivIcon;
  createMapIcon: (status: string, hasTrash: boolean, pulsate?: boolean) => DivIcon;
  mixHexColors: (startHex: string, endHex: string, ratio: number) => string;
  onMarkerClick: (item: MapItem) => void;
};

const MapLayerRenderer: React.FC<MapLayerRendererProps> = ({
  viewMode,
  items,
  video_detections,
  heatmapPoints,
  gridCells,
  maxGridCount,
  createClusterCustomIcon,
  createMapIcon,
  mixHexColors,
  onMarkerClick,
}) => {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());

  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
  });

  if (viewMode === "markers") {
    const videoRoutes = Object.entries(video_detections).map(
      ([mediaId, detections]) => ({
        mediaId,
        detections: [...detections].sort(
          (a, b) => a.timestamp_in_video - b.timestamp_in_video,
        ),
      }),
    );

    return (
      <>
        <MarkerClusterGroup iconCreateFunction={createClusterCustomIcon}>
          {items.map((item) => (
            <Marker
              key={item.id}
              position={[item.lat, item.lng]}
              icon={createMapIcon(item.status, item.has_trash)}
              eventHandlers={{
                click: () => onMarkerClick(item),
              }}
            />
          ))}
        </MarkerClusterGroup>

        {zoom >= VIDEO_DETECTION_REVEAL_ZOOM &&
          videoRoutes.map(({ mediaId, detections }) =>
            detections.length > 1 ? (
              <Polyline
                key={`polyline-${mediaId}`}
                positions={detections.map((det): [number, number] => [
                  Number(det.lat),
                  Number(det.lng),
                ])}
                pathOptions={{ color: "#1A5F54", weight: 2 }}
              />
            ) : null,
          )}

        <MarkerClusterGroup
          iconCreateFunction={createClusterCustomIcon}
          maxClusterRadius={35}
          disableClusteringAtZoom={VIDEO_DETECTION_REVEAL_ZOOM}
          showCoverageOnHover={false}
        >
          {videoRoutes.flatMap(({ detections }) =>
            detections.map((det) => (
              <Marker
                key={det.id}
                position={[Number(det.lat), Number(det.lng)]}
                icon={createMapIcon("READY", true, false)}
                eventHandlers={{
                  click: () =>
                    onMarkerClick(convertVideoDetectionToMapItem(det)),
                }}
              />
            )),
          )}
        </MarkerClusterGroup>
      </>
    );
  }

  if (viewMode === "heatmap") {
    return <HeatmapLayer points={heatmapPoints} />;
  }

  return (
    <>
      {gridCells.map((cell) => {
        const cellIntensity = cell.density;
        const fillColor = mixHexColors("#8FCACA", "#D97B5A", cellIntensity);
        const normalizedCount = cell.count / maxGridCount;
        const fillOpacity = 0.14 + normalizedCount * 0.5;

        return (
          <Rectangle
            key={cell.id}
            bounds={[
              [cell.bounds.south, cell.bounds.west],
              [cell.bounds.north, cell.bounds.east],
            ]}
            pathOptions={{
              color: fillColor,
              fillColor,
              fillOpacity,
              weight: 1,
            }}
          >
            <Popup
              className="grid-popup"
              keepInView
              autoPanPaddingTopLeft={[16, 96]}
              autoPanPaddingBottomRight={[16, 72]}
            >
              <GridPopup cell={cell} />
            </Popup>
          </Rectangle>
        );
      })}
    </>
  );
};

export default MapLayerRenderer;
