import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { fetchLiveLocationTelemetry } from '../services/api';
import { LiveLocationTelemetry } from '../types';
import {
  TrainFront,
  Bus,
  Car,
  Bike,
  ArrowUpDown,
  LocateFixed,
  Navigation,
  IndianRupee,
  Leaf,
  Clock,
  Wind,
  Sparkles,
  Loader2,
  MapPin
} from 'lucide-react';

interface PlaceCoord {
  name: string;
  lat: number;
  lng: number;
  hasMetro?: boolean;
}

const BENGALURU_PLACES: PlaceCoord[] = [
  { name: 'Indiranagar', lat: 12.9784, lng: 77.6408, hasMetro: true },
  { name: 'Cubbon Park', lat: 12.9763, lng: 77.5929, hasMetro: true },
  { name: 'MG Road', lat: 12.9756, lng: 77.6066, hasMetro: true },
  { name: 'Majestic (Kempegowda)', lat: 12.9767, lng: 77.5713, hasMetro: true },
  { name: 'Koramangala', lat: 12.9352, lng: 77.6245, hasMetro: false },
  { name: 'Whitefield (ITPL)', lat: 12.9698, lng: 77.7500, hasMetro: true },
  { name: 'Electronic City', lat: 12.8452, lng: 77.6602, hasMetro: false },
  { name: 'HSR Layout', lat: 12.9121, lng: 77.6446, hasMetro: false },
  { name: 'Jayanagar', lat: 12.9308, lng: 77.5838, hasMetro: true },
  { name: 'Malleswaram', lat: 13.0055, lng: 77.5692, hasMetro: true },
  { name: 'Peenya Industrial Area', lat: 13.0285, lng: 77.5197, hasMetro: true },
  { name: 'Hebbal', lat: 13.0358, lng: 77.5970, hasMetro: false },
  { name: 'Yelahanka', lat: 13.1007, lng: 77.5963, hasMetro: false },
  { name: 'Yeshwanthpur', lat: 13.0220, lng: 77.5449, hasMetro: true },
  { name: 'Banashankari', lat: 12.9255, lng: 77.5468, hasMetro: true },
  { name: 'JP Nagar', lat: 12.9063, lng: 77.5857, hasMetro: true },
  { name: 'Marathahalli', lat: 12.9591, lng: 77.6974, hasMetro: false },
  { name: 'Bellandur', lat: 12.9279, lng: 77.6762, hasMetro: false },
  { name: 'KR Puram', lat: 13.0012, lng: 77.6962, hasMetro: true },
  { name: 'BTM Layout', lat: 12.9166, lng: 77.6101, hasMetro: false },
  { name: 'Vijayanagar', lat: 12.9719, lng: 77.5327, hasMetro: true }
];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const FitRouteBounds: React.FC<{ src: PlaceCoord; dst: PlaceCoord }> = ({ src, dst }) => {
  const map = useMap();
  useEffect(() => {
    const bounds = L.latLngBounds([
      [src.lat, src.lng],
      [dst.lat, dst.lng]
    ]);
    map.fitBounds(bounds, { padding: [55, 55], maxZoom: 14 });
  }, [src, dst, map]);
  return null;
};

const createEndpointIcon = (label: string, bg: string) =>
  L.divIcon({
    className: 'commute-pin',
    html: `
      <div style="padding:4px 10px;border-radius:9999px;background:${bg};color:#fff;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.22);border:2px solid #fff;">
        ${label}
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [30, 14]
  });

interface GreenCommutePageProps {
  liveLocation?: LiveLocationTelemetry | null;
}

export const GreenCommutePage: React.FC<GreenCommutePageProps> = ({ liveLocation }) => {
  const [sourceInput, setSourceInput] = useState<string>('Indiranagar');
  const [destInput, setDestInput] = useState<string>('Whitefield (ITPL)');
  const [sourcePlace, setSourcePlace] = useState<PlaceCoord>(BENGALURU_PLACES[0]);
  const [destPlace, setDestPlace] = useState<PlaceCoord>(BENGALURU_PLACES[5]);

  const [routeCoords, setRouteCoords] = useState<[number, number][]>([
    [BENGALURU_PLACES[0].lat, BENGALURU_PLACES[0].lng],
    [BENGALURU_PLACES[5].lat, BENGALURU_PLACES[5].lng]
  ]);
  const [distanceKm, setDistanceKm] = useState<number>(13.8);
  const [routeAqi, setRouteAqi] = useState<number>(38);
  const [routePm25, setRoutePm25] = useState<number>(8.4);
  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  const [priorityMode, setPriorityMode] = useState<'balanced' | 'cheapest' | 'greenest'>('balanced');

  const resolvePlace = async (query: string): Promise<PlaceCoord | null> => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    const local = BENGALURU_PLACES.find((p) => p.name.toLowerCase().includes(q));
    if (local) return local;

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query + ', Bengaluru, Karnataka, India')}&format=json&limit=1`
      );
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          return {
            name: query.trim(),
            lat: parseFloat(data[0].lat),
            lng: parseFloat(data[0].lon),
            hasMetro: false
          };
        }
      }
    } catch {
      // Fallback
    }
    return null;
  };

  const computeRouteAndMetrics = async (src: PlaceCoord, dst: PlaceCoord) => {
    setIsCalculating(true);
    try {
      // 1. Try OSRM road routing
      let roadDist = haversineKm(src.lat, src.lng, dst.lat, dst.lng) * 1.32;
      let coords: [number, number][] = [
        [src.lat, src.lng],
        [dst.lat, dst.lng]
      ];

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4500);
        const osrmRes = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${src.lng},${src.lat};${dst.lng},${dst.lat}?overview=full&geometries=geojson`,
          { signal: controller.signal }
        );
        clearTimeout(timeout);
        if (osrmRes.ok) {
          const osrmJson = await osrmRes.json();
          const route = osrmJson.routes?.[0];
          if (route) {
            roadDist = route.distance / 1000;
            coords = route.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]]);
          }
        }
      } catch {
        // Keep straight-line tortuosity estimate
      }

      setDistanceKm(parseFloat(Math.max(0.8, roadDist).toFixed(1)));
      setRouteCoords(coords);

      // 2. Fetch live AQI & PM2.5 at route midpoint
      const midLat = (src.lat + dst.lat) / 2;
      const midLng = (src.lng + dst.lng) / 2;
      try {
        const tel = await fetchLiveLocationTelemetry(midLat, midLng);
        setRouteAqi(tel.air.aqi);
        setRoutePm25(tel.air.pm25);
      } catch {
        // Keep last AQI
      }
    } finally {
      setIsCalculating(false);
    }
  };

  useEffect(() => {
    computeRouteAndMetrics(sourcePlace, destPlace);
  }, []);

  const handlePlanRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedSrc = (await resolvePlace(sourceInput)) || sourcePlace;
    const resolvedDst = (await resolvePlace(destInput)) || destPlace;
    setSourcePlace(resolvedSrc);
    setDestPlace(resolvedDst);
    await computeRouteAndMetrics(resolvedSrc, resolvedDst);
  };

  const handleSwap = () => {
    setSourceInput(destPlace.name);
    setDestInput(sourcePlace.name);
    setSourcePlace(destPlace);
    setDestPlace(sourcePlace);
    computeRouteAndMetrics(destPlace, sourcePlace);
  };

  const handleUseMyGpsAsSource = () => {
    if (liveLocation) {
      const gpsPlace: PlaceCoord = {
        name: liveLocation.locationName.split(',')[0],
        lat: liveLocation.lat,
        lng: liveLocation.lng,
        hasMetro: false
      };
      setSourceInput(gpsPlace.name);
      setSourcePlace(gpsPlace);
      computeRouteAndMetrics(gpsPlace, destPlace);
      return;
    }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const gpsPlace: PlaceCoord = {
          name: 'My Live Location',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        };
        setSourceInput(gpsPlace.name);
        setSourcePlace(gpsPlace);
        computeRouteAndMetrics(gpsPlace, destPlace);
      });
    }
  };

  // Compute realistic Bengaluru Transport Modes
  const petrolCost = Math.round(60 + distanceKm * 22);
  const petrolCo2 = parseFloat((distanceKm * 0.192).toFixed(2));

  const bothHaveMetro = !!(sourcePlace.hasMetro || destPlace.hasMetro);
  const metroFare = Math.min(60, Math.max(15, Math.round(10 + distanceKm * 2.6)));
  const feederCost = sourcePlace.hasMetro && destPlace.hasMetro ? 0 : 30; // Last-mile e-auto / feeder
  const metroTotalCost = metroFare + feederCost;
  const metroTimeMin = Math.round((distanceKm / 34) * 60 + 10);
  const metroCo2 = parseFloat((distanceKm * 0.028).toFixed(2));

  const bmtcFare = Math.min(45, Math.max(10, Math.round(8 + distanceKm * 1.7)));
  const bmtcTimeMin = Math.round((distanceKm / 19) * 60 + 8);
  const bmtcCo2 = parseFloat((distanceKm * 0.042).toFixed(2));

  const evAutoCost = Math.round(30 + distanceKm * 15);
  const evAutoTimeMin = Math.round((distanceKm / 22) * 60 + 4);
  const evAutoCo2 = parseFloat((distanceKm * 0.048).toFixed(2));

  const cycleCost = 0;
  const cycleTimeMin = Math.round((distanceKm / 14) * 60);
  const cycleCo2 = 0;

  // Inhaled PM2.5 (µg) = minute ventilation (0.012 m³/min seated, 0.035 cycling) * duration * ambient PM2.5 * cabin filter
  const modes = [
    ...(distanceKm <= 8
      ? [
          {
            id: 'cycle',
            name: 'Yulu / Bicycle + Walk',
            subtitle: routeAqi <= 80 ? 'Zero cost · Zero emissions · Healthy AQI' : 'Zero emissions (wear mask)',
            icon: Bike,
            costInr: cycleCost,
            timeMin: cycleTimeMin,
            co2Kg: cycleCo2,
            inhaledUg: Math.round(routePm25 * 0.032 * cycleTimeMin),
            ecoScore: 99,
            economyScore: 100
          }
        ]
      : []),
    {
      id: 'metro',
      name: bothHaveMetro ? 'Namma Metro + Feeder Walk' : 'Nearest Metro + E-Auto Feeder',
      subtitle: 'AC filtered cabin · Bypasses Bengaluru road congestion',
      icon: TrainFront,
      costInr: metroTotalCost,
      timeMin: metroTimeMin,
      co2Kg: metroCo2,
      inhaledUg: Math.round(routePm25 * 0.012 * metroTimeMin * 0.45),
      ecoScore: 94,
      economyScore: 88
    },
    {
      id: 'bmtc',
      name: 'BMTC Electric Bus (EV)',
      subtitle: 'Lowest motorized fare · Dedicated bus priority',
      icon: Bus,
      costInr: bmtcFare,
      timeMin: bmtcTimeMin,
      co2Kg: bmtcCo2,
      inhaledUg: Math.round(routePm25 * 0.013 * bmtcTimeMin * 0.75),
      ecoScore: 90,
      economyScore: 96
    },
    {
      id: 'ev-auto',
      name: 'Namma Yatri / EV Auto',
      subtitle: 'Door-to-door · Zero tailpipe exhaust',
      icon: Navigation,
      costInr: evAutoCost,
      timeMin: evAutoTimeMin,
      co2Kg: evAutoCo2,
      inhaledUg: Math.round(routePm25 * 0.014 * evAutoTimeMin * 0.95),
      ecoScore: 82,
      economyScore: 68
    },
    {
      id: 'petrol',
      name: 'Solo Petrol Car / Cab',
      subtitle: 'Highest cost & carbon footprint',
      icon: Car,
      costInr: petrolCost,
      timeMin: Math.round((distanceKm / 18) * 60 + 6),
      co2Kg: petrolCo2,
      inhaledUg: Math.round(routePm25 * 0.012 * ((distanceKm / 18) * 60) * 0.8),
      ecoScore: 28,
      economyScore: 30
    }
  ];

  const sortedModes = [...modes].sort((a, b) => {
    if (priorityMode === 'cheapest') return a.costInr - b.costInr;
    if (priorityMode === 'greenest') return a.co2Kg - b.co2Kg;
    return b.ecoScore + b.economyScore - (a.ecoScore + a.economyScore);
  });

  const bestPick = sortedModes[0];
  const moneySaved = Math.max(0, petrolCost - bestPick.costInr);
  const co2Saved = Math.max(0, parseFloat((petrolCo2 - bestPick.co2Kg).toFixed(2)));

  return (
    <div className="space-y-6 pb-10 animate-page-enter">
      
      {/* Header + Route Planner Form */}
      <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
              <TrainFront className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Bengaluru Green & Economical Commute Planner
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Enter any two places in Bengaluru to find the lowest-cost, lowest-emission, and cleanest-air route
              </p>
            </div>
          </div>

          {/* Priority Pill Toggle */}
          <div className="inline-flex bg-[#f4f5f7] p-1 rounded-full border border-slate-200/60 text-xs self-start">
            {[
              { id: 'balanced', label: 'Eco + Economy' },
              { id: 'cheapest', label: 'Cheapest ₹' },
              { id: 'greenest', label: 'Lowest CO₂' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPriorityMode(p.id as any)}
                className={`px-3 py-1.5 rounded-full font-medium transition-all ${
                  priorityMode === p.id ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Source & Destination Form */}
        <form onSubmit={handlePlanRoute} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <MapPin className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              list="blr-places-list"
              value={sourceInput}
              onChange={(e) => setSourceInput(e.target.value)}
              placeholder="Source (e.g., Indiranagar, Koramangala...)"
              className="w-full pl-10 pr-20 py-3 rounded-2xl bg-[#f8f9fb] border border-slate-200/80 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
            <button
              type="button"
              onClick={handleUseMyGpsAsSource}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[10px] font-medium text-slate-700 hover:bg-slate-100"
              title="Use my live GPS location"
            >
              <LocateFixed className="w-3 h-3" /> GPS
            </button>
          </div>

          <div className="md:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              className="p-2.5 rounded-full bg-[#f4f5f7] hover:bg-slate-200 text-slate-700 transition-colors"
              title="Swap source and destination"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>

          <div className="md:col-span-4 relative">
            <MapPin className="w-4 h-4 text-rose-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              list="blr-places-list"
              value={destInput}
              onChange={(e) => setDestInput(e.target.value)}
              placeholder="Destination (e.g., Whitefield, Electronic City...)"
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#f8f9fb] border border-slate-200/80 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isCalculating}
              className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2"
            >
              {isCalculating ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{isCalculating ? 'Routing...' : 'Find Route'}</span>
            </button>
          </div>

          <datalist id="blr-places-list">
            {BENGALURU_PLACES.map((p) => (
              <option key={p.name} value={p.name} />
            ))}
          </datalist>
        </form>
      </div>

      {/* Main Split: Recommended Modes (Left) + Live Route Map (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left: Smartest Recommendation + Mode Comparison List */}
        <div className="lg:col-span-6 space-y-4">
          {/* Best Pick Banner */}
          <div className="p-5 rounded-[24px] bg-[#111827] text-white space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                <Sparkles className="w-3.5 h-3.5" /> Recommended Green & Economical Pick
              </span>
              <span className="text-xs font-mono text-slate-300">{distanceKm} km · {routeAqi} AQI</span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-xl font-semibold">{bestPick.name}</h3>
              <span className="text-2xl font-light text-emerald-300">₹{bestPick.costInr}</span>
            </div>
            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5 text-emerald-400" /> Save <strong>₹{moneySaved}</strong> vs Cab
              </span>
              <span className="inline-flex items-center gap-1">
                <Leaf className="w-3.5 h-3.5 text-emerald-400" /> Save <strong>{co2Saved} kg CO₂</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" /> ~{bestPick.timeMin} mins
              </span>
            </div>
          </div>

          {/* All Transport Modes Ranked */}
          <div className="space-y-3">
            {sortedModes.map((mode, idx) => {
              const Icon = mode.icon;
              const isBest = idx === 0;
              return (
                <div
                  key={mode.id}
                  className={`p-4 rounded-[22px] bg-white border transition-all flex items-center justify-between gap-4 ${
                    isBest
                      ? 'border-slate-900 shadow-[0_6px_20px_rgba(15,23,42,0.06)]'
                      : 'border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.02)]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        isBest ? 'bg-slate-900 text-white' : 'bg-[#f4f5f7] text-slate-700'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-slate-900">{mode.name}</span>
                        {isBest && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Best Pick
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 block mt-0.5">{mode.subtitle}</span>
                      <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {mode.timeMin}m
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Leaf className="w-3 h-3 text-emerald-600" /> {mode.co2Kg} kg CO₂
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Wind className="w-3 h-3 text-sky-500" /> {mode.inhaledUg} µg PM2.5
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-lg font-semibold text-slate-900 block">₹{mode.costInr}</span>
                    <span className="text-[10px] text-slate-400">Eco {mode.ecoScore}/100</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Live Bengaluru Route Map */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative w-full h-[460px] lg:h-[540px] rounded-[24px] overflow-hidden border border-slate-200/80 bg-[#f1f3f5] shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <MapContainer
              center={[12.9716, 77.61]}
              zoom={12}
              zoomControl={false}
              scrollWheelZoom={true}
              className="w-full h-full"
            >
              <FitRouteBounds src={sourcePlace} dst={destPlace} />
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                className="earthly-map-tiles"
              />
              <Polyline
                positions={routeCoords}
                pathOptions={{ color: '#111827', weight: 4, opacity: 0.85, dashArray: '8, 6' }}
              />
              <Marker
                position={[sourcePlace.lat, sourcePlace.lng]}
                icon={createEndpointIcon(`From: ${sourcePlace.name}`, '#059669')}
              >
                <Popup>
                  <div className="p-3 text-xs font-sans">
                    <strong className="block text-slate-900">Start: {sourcePlace.name}</strong>
                    <span className="text-slate-500">Bengaluru, KA</span>
                  </div>
                </Popup>
              </Marker>
              <Marker
                position={[destPlace.lat, destPlace.lng]}
                icon={createEndpointIcon(`To: ${destPlace.name}`, '#111827')}
              >
                <Popup>
                  <div className="p-3 text-xs font-sans">
                    <strong className="block text-slate-900">Destination: {destPlace.name}</strong>
                    <span className="text-slate-500">Distance: {distanceKm} km</span>
                  </div>
                </Popup>
              </Marker>
            </MapContainer>

            {/* Bottom Route Summary Pill */}
            <div className="absolute bottom-4 left-4 right-4 z-[400] bg-white/95 backdrop-blur-md px-4 py-3 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900">
                {sourcePlace.name} → {destPlace.name}
              </span>
              <div className="flex items-center gap-3 text-slate-600">
                <span><strong>{distanceKm} km</strong> road</span>
                <span>Live Corridor: <strong>{routeAqi} AQI</strong> ({routePm25} µg/m³)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
