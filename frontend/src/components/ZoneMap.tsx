import React, { useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Zone, ZoneSummary, LiveLocationTelemetry } from '../types';
import { Wind, Volume2, Zap, Trash2, Navigation, Search, Loader2 } from 'lucide-react';

interface ZoneMapProps {
  zones: Zone[];
  zoneSummaries: ZoneSummary[];
  selectedZoneId: string;
  onSelectZone: (id: string) => void;
  liveLocation?: LiveLocationTelemetry | null;
  isLocating?: boolean;
  onInspectCoordinates?: (lat: number, lng: number) => void;
  darkMode?: boolean;
}

type MapMode = 'Radial' | 'Color' | 'Circles' | 'Dots';

// Extended Bengaluru localities covering North, South, East, West & Central Bengaluru
const BENGALURU_LOCALITIES = [
  { name: 'Jayanagar', lat: 12.9308, lng: 77.5838, type: 'residential' },
  { name: 'HSR Layout', lat: 12.9121, lng: 77.6446, type: 'mixed' },
  { name: 'Electronic City', lat: 12.8452, lng: 77.6602, type: 'commercial' },
  { name: 'Hebbal', lat: 13.0358, lng: 77.5970, type: 'mixed' },
  { name: 'Yelahanka', lat: 13.1007, lng: 77.5963, type: 'residential' },
  { name: 'Malleswaram', lat: 13.0055, lng: 77.5692, type: 'residential' },
  { name: 'Rajajinagar', lat: 12.9982, lng: 77.5530, type: 'mixed' },
  { name: 'MG Road', lat: 12.9756, lng: 77.6066, type: 'commercial' },
  { name: 'BTM Layout', lat: 12.9166, lng: 77.6101, type: 'mixed' },
  { name: 'JP Nagar', lat: 12.9063, lng: 77.5857, type: 'residential' },
  { name: 'Banashankari', lat: 12.9255, lng: 77.5468, type: 'residential' },
  { name: 'Vijayanagar', lat: 12.9719, lng: 77.5327, type: 'residential' },
  { name: 'Marathahalli', lat: 12.9591, lng: 77.6974, type: 'commercial' },
  { name: 'Bellandur', lat: 12.9279, lng: 77.6762, type: 'mixed' },
  { name: 'KR Puram', lat: 13.0012, lng: 77.6962, type: 'mixed' },
  { name: 'Yeshwanthpur', lat: 13.0220, lng: 77.5449, type: 'industrial' },
  { name: 'Sarjapur Road', lat: 12.9102, lng: 77.6845, type: 'mixed' },
  { name: 'Ulsoor Lake', lat: 12.9817, lng: 77.6285, type: 'green_park' }
];

const ChangeMapView: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  React.useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
};

const MapClickHandler: React.FC<{ onMapClick?: (lat: number, lng: number) => void }> = ({ onMapClick }) => {
  useMapEvents({
    click(e) {
      if (onMapClick) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    }
  });
  return null;
};

const createScoreBadgeIcon = (score: number) => {
  return L.divIcon({
    className: 'earthly-score-badge',
    html: `
      <div style="
        width: 28px;
        height: 28px;
        border-radius: 9999px;
        background: #111827;
        color: #ffffff;
        font-size: 10px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 10px rgba(0,0,0,0.22);
        border: 2px solid rgba(255,255,255,0.85);
      ">
        ${Math.round(score)}
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
};

const createLocalityPinIcon = (name: string) => {
  return L.divIcon({
    className: 'locality-pin-icon',
    html: `
      <div style="
        padding: 3px 8px;
        border-radius: 9999px;
        background: rgba(255,255,255,0.94);
        color: #111827;
        font-size: 10px;
        font-weight: 600;
        white-space: nowrap;
        box-shadow: 0 2px 8px rgba(15,23,42,0.14);
        border: 1px solid rgba(15,23,42,0.14);
        display: inline-flex;
        align-items: center;
        gap: 4px;
      ">
        <span style="width:6px;height:6px;border-radius:9999px;background:#22c55e;display:inline-block;"></span>
        ${name}
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [35, 12]
  });
};

const createSensorDotIcon = (type: string) => {
  let color = '#0ea5e9';
  let letter = 'A';
  if (type === 'sound_meter') { color = '#6366f1'; letter = 'N'; }
  else if (type === 'energy_meter') { color = '#f59e0b'; letter = 'E'; }
  else if (type === 'waste_bin') { color = '#10b981'; letter = 'W'; }

  return L.divIcon({
    className: 'sensor-div-icon',
    html: `
      <div style="
        width: 20px;
        height: 20px;
        border-radius: 9999px;
        background: ${color};
        color: #ffffff;
        font-size: 9px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 6px rgba(0,0,0,0.2);
        border: 2px solid #ffffff;
      ">
        ${letter}
      </div>
    `,
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
};

const createLiveGpsIcon = (score: number) => {
  return L.divIcon({
    className: 'live-gps-marker',
    html: `
      <div style="position:relative;display:flex;align-items:center;justify-content:center;">
        <div style="width:46px;height:46px;border-radius:9999px;background:rgba(37,99,235,0.22);border:1.5px solid #2563eb;display:flex;align-items:center;justify-content:center;">
          <div style="width:28px;height:28px;border-radius:9999px;background:#111827;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 4px 12px rgba(37,99,235,0.4);">
            ${Math.round(score)}
          </div>
        </div>
      </div>
    `,
    iconSize: [46, 46],
    iconAnchor: [23, 23]
  });
};

export const ZoneMap: React.FC<ZoneMapProps> = ({
  zones,
  zoneSummaries,
  selectedZoneId,
  onSelectZone,
  liveLocation,
  isLocating,
  onInspectCoordinates
}) => {
  const [mapMode, setMapMode] = useState<MapMode>('Radial');
  const [placeQuery, setPlaceQuery] = useState<string>('');
  const [isSearchingPlace, setIsSearchingPlace] = useState<boolean>(false);

  const defaultCenter: [number, number] = [12.9716, 77.6100];
  const activeZone = zones.find((z) => z.id === selectedZoneId);
  const isGpsActive = selectedZoneId === 'live-gps' && liveLocation;
  const mapCenter: [number, number] = isGpsActive
    ? [liveLocation.lat, liveLocation.lng]
    : activeZone
    ? [activeZone.lat, activeZone.lng]
    : defaultCenter;
  const mapZoom = isGpsActive || activeZone ? 13 : 12;

  const tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const tileAttribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

  const handleSearchPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = placeQuery.trim().toLowerCase();
    if (!q || !onInspectCoordinates) return;

    // 1. Check quick Bengaluru localities
    const localMatch = BENGALURU_LOCALITIES.find((l) => l.name.toLowerCase().includes(q));
    if (localMatch) {
      onInspectCoordinates(localMatch.lat, localMatch.lng);
      return;
    }

    // 2. Check seeded wards
    const wardMatch = zones.find((z) => z.name.toLowerCase().includes(q));
    if (wardMatch) {
      onInspectCoordinates(wardMatch.lat, wardMatch.lng);
      return;
    }

    // 3. Geocode any place in Bengaluru via Nominatim
    try {
      setIsSearchingPlace(true);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(placeQuery + ', Bengaluru, Karnataka, India')}&format=json&limit=1`
      );
      if (res.ok) {
        const results = await res.json();
        if (results && results.length > 0) {
          onInspectCoordinates(parseFloat(results[0].lat), parseFloat(results[0].lon));
        }
      }
    } catch {
      // Ignore network errors
    } finally {
      setIsSearchingPlace(false);
    }
  };

  return (
    <div className="relative w-full h-[500px] lg:h-[580px] rounded-[24px] overflow-hidden border border-slate-200/80 bg-[#f1f3f5] shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
      
      {/* Top-Left Floating Bengaluru Place Search & Click Hint */}
      <div className="absolute top-4 left-4 right-16 z-[400] flex flex-wrap items-center gap-2 pointer-events-none">
        <form
          onSubmit={handleSearchPlace}
          className="pointer-events-auto flex items-center bg-white/95 backdrop-blur-md rounded-full border border-slate-200/80 shadow-sm px-3.5 py-2 w-full max-w-xs"
        >
          {isSearchingPlace || isLocating ? (
            <Loader2 className="w-3.5 h-3.5 text-slate-500 animate-spin mr-2 shrink-0" />
          ) : (
            <Search className="w-3.5 h-3.5 text-slate-400 mr-2 shrink-0" />
          )}
          <input
            type="text"
            value={placeQuery}
            onChange={(e) => setPlaceQuery(e.target.value)}
            placeholder="Search any place in Bengaluru..."
            className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
        </form>

        <div className="pointer-events-auto hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/70 text-[11px] font-medium text-slate-600 shadow-xs">
          <span>Click anywhere on the Bengaluru map for live AQI & metrics</span>
        </div>
      </div>

      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        zoomControl={false}
        scrollWheelZoom={true}
        className="w-full h-full cursor-crosshair"
      >
        <ChangeMapView center={mapCenter} zoom={mapZoom} />
        <MapClickHandler onMapClick={onInspectCoordinates} />

        <TileLayer
          attribution={tileAttribution}
          url={tileUrl}
          className="earthly-map-tiles"
        />

        {/* Selected / Clicked / Live GPS Pin */}
        {liveLocation && (
          <Marker
            position={[liveLocation.lat, liveLocation.lng]}
            icon={createLiveGpsIcon(liveLocation.sustainability.overallScore)}
          >
            <Popup>
              <div className="p-4 w-64 text-xs font-sans">
                <div className="flex items-start justify-between border-b border-slate-100 pb-2 mb-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-blue-600 font-semibold flex items-center gap-1">
                      <Navigation className="w-3 h-3" /> Live Point Telemetry
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 mt-0.5">{liveLocation.locationName}</h4>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                    {Math.round(liveLocation.sustainability.overallScore)}
                  </span>
                </div>
                <div className="space-y-1.5 text-slate-700">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Air Quality</span>
                    <span className="font-semibold">{liveLocation.air.aqi} AQI ({liveLocation.air.pm25} µg/m³)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Weather</span>
                    <span className="font-semibold">{liveLocation.air.temperature}°C · {liveLocation.air.humidity}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Ambient Noise</span>
                    <span className="font-semibold">{liveLocation.noise.avgDb} dB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Solar Mix</span>
                    <span className="font-semibold">{liveLocation.energy.renewablePct}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Waste Diverted</span>
                    <span className="font-semibold">{liveLocation.waste.diversionRatePct}%</span>
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Citywide Bengaluru Locality Nodes (18 major neighborhoods) */}
        {BENGALURU_LOCALITIES.map((loc) => (
          <Marker
            key={loc.name}
            position={[loc.lat, loc.lng]}
            icon={createLocalityPinIcon(loc.name)}
            eventHandlers={{
              click: () => onInspectCoordinates?.(loc.lat, loc.lng)
            }}
          />
        ))}

        {/* Core Seeded Bengaluru Wards */}
        {zones.map((zone) => {
          const summary = zoneSummaries.find((s) => s.zoneId === zone.id);
          const score = summary?.score ?? 72;
          const isHealthy = score >= 70;
          const strokeColor = isHealthy ? '#22c55e' : score >= 55 ? '#f97316' : '#ef4444';

          const badgeLat = zone.lat + 0.012;
          const badgeLng = zone.lng + 0.008;

          return (
            <React.Fragment key={zone.id}>
              {mapMode !== 'Dots' && (
                <CircleMarker
                  center={[zone.lat, zone.lng]}
                  radius={mapMode === 'Radial' ? 56 : mapMode === 'Color' ? 48 : 44}
                  pathOptions={{
                    fillColor: strokeColor,
                    fillOpacity: mapMode === 'Radial' ? 0.24 : mapMode === 'Color' ? 0.42 : 0.06,
                    color: strokeColor,
                    weight: mapMode === 'Circles' ? 2.2 : 1.5
                  }}
                  eventHandlers={{
                    click: () => onSelectZone(zone.id)
                  }}
                />
              )}

              {mapMode !== 'Dots' && (
                <Marker
                  position={[mapMode === 'Radial' ? badgeLat : zone.lat, mapMode === 'Radial' ? badgeLng : zone.lng]}
                  icon={createScoreBadgeIcon(score)}
                  eventHandlers={{
                    click: () => onSelectZone(zone.id)
                  }}
                >
                  <Popup>
                    <div className="p-4 w-64 text-xs font-sans">
                      <div className="flex items-start justify-between border-b border-slate-100 pb-2 mb-2">
                        <div>
                          <h4 className="font-bold text-sm text-slate-900">{zone.name}</h4>
                          <span className="text-[10px] uppercase font-medium text-slate-400">
                            {zone.type.replace('_', ' ')} · {zone.population.toLocaleString()} pop
                          </span>
                        </div>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                          {Math.round(score)}
                        </span>
                      </div>

                      {summary && (
                        <div className="space-y-1.5 text-slate-700">
                          <div className="flex justify-between items-center">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <Wind className="w-3.5 h-3.5 text-sky-500" /> Air Quality
                            </span>
                            <span className="font-semibold text-slate-900">
                              {summary.air.aqi} AQI ({summary.air.pm25} µg/m³)
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <Volume2 className="w-3.5 h-3.5 text-indigo-500" /> Noise
                            </span>
                            <span className="font-semibold text-slate-900">{summary.noise.avgDb} dB</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <Zap className="w-3.5 h-3.5 text-amber-500" /> Solar Mix
                            </span>
                            <span className="font-semibold text-slate-900">{summary.energy.renewablePct}%</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <Trash2 className="w-3.5 h-3.5 text-emerald-500" /> Waste Diverted
                            </span>
                            <span className="font-semibold text-slate-900">{summary.waste.diversionRatePct}%</span>
                          </div>
                        </div>
                      )}

                      <button
                        onClick={() => onSelectZone(zone.id)}
                        className="mt-3 w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-medium text-center transition-colors"
                      >
                        Focus Ward
                      </button>
                    </div>
                  </Popup>
                </Marker>
              )}

              {mapMode === 'Dots' && zone.sensors?.map((sensor) => (
                <Marker
                  key={sensor.id}
                  position={[sensor.lat, sensor.lng]}
                  icon={createSensorDotIcon(sensor.type)}
                >
                  <Popup>
                    <div className="p-3 text-xs w-48 font-sans">
                      <span className="font-bold text-slate-900 block">{sensor.name}</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">
                        Ward: {zone.name} · Battery {sensor.battery}%
                      </span>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </React.Fragment>
          );
        })}
      </MapContainer>

      {/* Right Vertical Scale Bar */}
      <div className="hidden sm:flex flex-col justify-between items-center py-5 px-2.5 w-11 h-[70%] absolute right-4 top-1/2 -translate-y-1/2 z-[400] bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/70 shadow-sm text-[10px] font-medium text-slate-500">
        {['100°', '80°', '60°', '40°', '20°', '0°'].map((tick) => (
          <div key={tick} className="flex items-center gap-1">
            <span>{tick}</span>
            <span className="w-1.5 h-px bg-slate-300" />
          </div>
        ))}
      </div>

      {/* Bottom Floating Controls */}
      <div className="absolute bottom-4 left-4 right-4 sm:right-20 z-[400] flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto bg-white/95 backdrop-blur-md px-3 py-2 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-medium text-slate-400 block mb-1.5 px-1">
            Mode
          </span>
          <div className="flex items-center gap-1">
            {(['Radial', 'Color', 'Circles', 'Dots'] as MapMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setMapMode(mode)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-medium transition-all ${
                  mapMode === mode
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="pointer-events-auto bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-medium text-slate-400 block mb-1.5">
            Sustainability Index
          </span>
          <div className="flex items-center gap-3 text-[11px] text-slate-600">
            <span>High</span>
            <span className="w-3.5 h-3.5 rounded-full bg-emerald-500/30 border border-emerald-500 flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            </span>
            <span className="w-3 h-3 rounded-full bg-emerald-500/20 border border-emerald-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/25 border border-amber-500" />
            <span className="w-2 h-2 rounded-full bg-rose-500/30 border border-rose-500" />
            <span>Low</span>
          </div>
        </div>
      </div>
    </div>
  );
};
