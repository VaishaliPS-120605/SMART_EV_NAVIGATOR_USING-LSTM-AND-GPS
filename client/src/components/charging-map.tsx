import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Minus, Navigation } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { getGeolocationErrorMessage, requestUserLocation } from "@/lib/location";
import { type ChargingStation } from "@shared/types";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";

interface ChargingMapProps {
  stations: ChargingStation[];
  userLocation: { latitude: number; longitude: number };
  vehicleLocation?: { latitude: number; longitude: number };
  onStationSelect: (station: ChargingStation) => void;
  selectedStation?: ChargingStation;
  onRecenter?: (location: { latitude: number; longitude: number }) => void;
}

const stationStatusColor: Record<string, string> = {
  available: "#22c55e",
  busy: "#f59e0b",
  full: "#ef4444",
  offline: "#6b7280",
};

const createStationIcon = (status: string, selected = false) => {
  const color = stationStatusColor[status] ?? stationStatusColor.offline;
  const size = selected ? 34 : 28;
  const border = selected ? "#2563eb" : "#ffffff";

  return L.divIcon({
    className: "",
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      border: 3px solid ${border};
      border-radius: 50%;
      background: ${color};
      box-shadow: 0 0 0 2px rgba(0,0,0,0.18);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      color: white;
    ">⚡</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
};

function RecenterMap({ position }: { position: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(position);
  }, [map, position]);
  return null;
}

function MapInitializer({ onReady }: { onReady: (map: L.Map) => void }) {
  const map = useMap();
  useEffect(() => {
    onReady(map);
  }, [map, onReady]);
  return null;
}

export default function ChargingMap({ stations, userLocation, vehicleLocation, onStationSelect, selectedStation, onRecenter }: ChargingMapProps) {
  const { toast } = useToast();
  const mapRef = useRef<L.Map | null>(null);
  const [zoom, setZoom] = useState(13);

  const center: [number, number] = useMemo(
    () => [userLocation.latitude, userLocation.longitude],
    [userLocation.latitude, userLocation.longitude]
  );

  const vehiclePosition: [number, number] | null = useMemo(() => {
    if (vehicleLocation?.latitude && vehicleLocation?.longitude) {
      return [vehicleLocation.latitude, vehicleLocation.longitude];
    }
    return null;
  }, [vehicleLocation]);

  const stationMarkers = useMemo(() => {
    return stations.map((station) => {
      const position: [number, number] = [
        Number(station.latitude),
        Number(station.longitude),
      ];

      return (
        <Marker
          key={station.id}
          position={position}
          icon={createStationIcon(station.status, selectedStation?.id === station.id)}
          eventHandlers={{
            click: () => onStationSelect(station),
          }}
        >
          <Popup>
            <div className="space-y-1">
              <div className="font-semibold">{station.name}</div>
              <div className="text-xs text-neutral-600">{station.address}</div>
              <div className="text-xs">
                <span className="font-medium">Status:</span> {station.status}
              </div>
              <div className="text-xs">
                <span className="font-medium">Ports:</span> {station.availablePorts}/{station.totalPorts}
              </div>
            </div>
          </Popup>
        </Marker>
      );
    });
  }, [stations, onStationSelect, selectedStation]);

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(center);
    }
  }, [center]);

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setZoom(zoom);
    }
  }, [zoom]);

  const handleZoomIn = () => setZoom((z) => Math.min(z + 1, 18));
  const handleZoomOut = () => setZoom((z) => Math.max(z - 1, 4));

  const recenterToGeolocation = async () => {
    try {
      const currentLocation = await requestUserLocation();
      const newCenter: [number, number] = [
        currentLocation.latitude,
        currentLocation.longitude,
      ];

      if (mapRef.current) {
        mapRef.current.flyTo(newCenter, mapRef.current.getZoom());
      }

      onRecenter?.(currentLocation);
    } catch (error) {
      toast({
        title: "Location Unavailable",
        description: getGeolocationErrorMessage(error),
        variant: "default",
      });
    }
  };

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
      <div className="h-96 bg-neutral-100 relative">
        <MapContainer
          center={center}
          zoom={zoom}
          scrollWheelZoom
          zoomControl={false}
          className="h-full w-full z-0"
        >
          <MapInitializer onReady={(map) => { mapRef.current = map; }} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <RecenterMap position={center} />

          <Circle
            center={center}
            radius={35}
            pathOptions={{ color: "#2563eb", fillColor: "#2563eb", fillOpacity: 0.2 }}
          />

          <Marker
            position={center}
            icon={L.divIcon({
              className: "",
              html: `<div style="width: 20px; height: 20px; border-radius: 50%; background: #2563eb; border: 3px solid #ffffff; box-shadow: 0 0 0 2px rgba(37,99,235,0.25);"></div>`,
              iconSize: [20, 20],
              iconAnchor: [10, 10],
            })}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-semibold">Your Location</div>
                <div className="text-xs text-neutral-600">
                  {center[0].toFixed(4)}, {center[1].toFixed(4)}
                </div>
              </div>
            </Popup>
          </Marker>

          {vehiclePosition && (
            <Marker
              position={vehiclePosition}
              icon={L.divIcon({
                className: "",
                html: `<div style="width: 28px; height: 28px; border-radius: 50%; background: #f97316; border: 3px solid #ffffff; box-shadow: 0 0 0 2px rgba(249,115,22,0.35);"></div>`,
                iconSize: [28, 28],
                iconAnchor: [14, 14],
              })}
            >
              <Popup>
                <div className="text-sm">
                  <div className="font-semibold">Current Vehicle Location</div>
                  <div className="text-xs text-neutral-600">
                    {vehicleLocation?.latitude.toFixed(4)}, {vehicleLocation?.longitude.toFixed(4)}
                  </div>
                </div>
              </Popup>
            </Marker>
          )}

          {stationMarkers}
        </MapContainer>

        <div className="absolute top-4 left-4 flex flex-col space-y-2 z-50">
          <Button
            size="icon"
            variant="default"
            className="w-10 h-10 bg-white text-neutral-700 shadow-lg hover:bg-neutral-50"
            onClick={handleZoomIn}
          >
            <Plus className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="default"
            className="w-10 h-10 bg-white text-neutral-700 shadow-lg hover:bg-neutral-50"
            onClick={handleZoomOut}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="default"
            className="w-10 h-10 bg-white text-neutral-700 shadow-lg hover:bg-neutral-50"
            onClick={recenterToGeolocation}
          >
            <Navigation className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="p-4 border-t border-neutral-200">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full" style={{ background: stationStatusColor.available }} />
              <span className="text-neutral-600">Available</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full" style={{ background: stationStatusColor.busy }} />
              <span className="text-neutral-600">Busy</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full" style={{ background: stationStatusColor.full }} />
              <span className="text-neutral-600">Full</span>
            </div>
          </div>
          <Button
            size="sm"
            variant="ghost"
            className="flex items-center space-x-2 text-neutral-600 hover:text-neutral-900"
            onClick={recenterToGeolocation}
          >
            <div className="w-3 h-3 bg-ev-primary rounded-full" />
            <span>Your Location</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}
