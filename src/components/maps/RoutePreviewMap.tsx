import { useEffect, useRef, useState } from 'react';
import { AdvancedMarker, Map as GoogleMap, Pin, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import type { RouteMetrics } from '../../types/index.ts';
import { formatDurationMinutes } from '../../utils/format.ts';

interface RoutePreviewMapProps {
  origin: string;
  destination: string;
  originLatLng?: { lat: number; lng: number };
  destinationLatLng?: { lat: number; lng: number };
  onRouteCalculated?: (metrics: RouteMetrics | null) => void;
}

const LA_DEFAULT_CENTER = { lat: 34.0522, lng: -118.2437 };

function RouteOverlayController({
  origin,
  destination,
  originLatLng,
  destinationLatLng,
  onRouteCalculated,
  onStatusChange,
  onMarkersChange,
}: RoutePreviewMapProps & {
  onStatusChange: (status: { loading: boolean; error: string | null }) => void;
  onMarkersChange: (markers: {
    start?: { lat: number; lng: number };
    end?: { lat: number; lng: number };
  }) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map || !routesLib) return;
    const cleanOrigin = origin.trim();
    const cleanDestination = destination.trim();

    if (cleanOrigin.length < 4 || cleanDestination.length < 4) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      onRouteCalculated?.(null);
      onMarkersChange({});
      onStatusChange({ loading: false, error: null });
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      onStatusChange({ loading: true, error: null });

      try {
        const request = {
          origin: originLatLng ?? cleanOrigin,
          destination: destinationLatLng ?? cleanDestination,
          travelMode: 'DRIVING',
          fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
        };

        const { routes } = await (routesLib.Route as unknown as {
          computeRoutes: (req: unknown) => Promise<{
            routes?: Array<{
              distanceMeters?: number;
              durationMillis?: number;
              viewport?: google.maps.LatLngBounds;
              legs?: Array<{
                startLocation?: { lat: () => number; lng: () => number };
                endLocation?: { lat: () => number; lng: () => number };
              }>;
              createPolylines: () => google.maps.Polyline[];
            }>;
          }>;
        }).computeRoutes(request);

        if (cancelled) return;

        if (!routes || routes.length === 0) {
          onStatusChange({ loading: false, error: 'Unable to calculate route between these addresses.' });
          onRouteCalculated?.(null);
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#C5A059',
            strokeWeight: 5,
            strokeOpacity: 0.92,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 48);
        }

        const leg = primaryRoute.legs?.[0];
        const startPos =
          originLatLng ??
          (leg?.startLocation
            ? { lat: leg.startLocation.lat(), lng: leg.startLocation.lng() }
            : undefined);
        const endPos =
          destinationLatLng ??
          (leg?.endLocation
            ? { lat: leg.endLocation.lat(), lng: leg.endLocation.lng() }
            : undefined);
        onMarkersChange({ start: startPos, end: endPos });

        const miles = Math.round(((primaryRoute.distanceMeters ?? 0) / 1609.344) * 10) / 10;
        const minutes = Math.round((primaryRoute.durationMillis ?? 0) / 60000);

        onRouteCalculated?.({
          miles,
          minutes,
          originLatLng: startPos,
          destinationLatLng: endPos,
        });
        onStatusChange({ loading: false, error: null });
      } catch (err) {
        if (cancelled) return;
        const msg = String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onStatusChange({
          loading: false,
          error: 'Route estimate unavailable for these addresses. You may still submit your request.',
        });
        onRouteCalculated?.(null);
      }
    }, 650);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, routesLib, origin, destination, originLatLng, destinationLatLng]);

  return null;
}

export function RoutePreviewMap({
  origin,
  destination,
  originLatLng,
  destinationLatLng,
  onRouteCalculated,
}: RoutePreviewMapProps) {
  const [status, setStatus] = useState<{ loading: boolean; error: string | null }>({
    loading: false,
    error: null,
  });
  const [markers, setMarkers] = useState<{
    start?: { lat: number; lng: number };
    end?: { lat: number; lng: number };
  }>({});
  const [metrics, setMetrics] = useState<RouteMetrics | null>(null);

  const handleMetrics = (m: RouteMetrics | null) => {
    setMetrics(m);
    onRouteCalculated?.(m);
  };

  return (
    <div className="border border-white/10 bg-[#111216] overflow-hidden">
      <div className="h-64 md:h-72 w-full relative">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={LA_DEFAULT_CENTER}
          defaultZoom={11}
          gestureHandling="cooperative"
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <RouteOverlayController
            origin={origin}
            destination={destination}
            originLatLng={originLatLng}
            destinationLatLng={destinationLatLng}
            onRouteCalculated={handleMetrics}
            onStatusChange={setStatus}
            onMarkersChange={setMarkers}
          />
          {markers.start && (
            <AdvancedMarker position={markers.start} title="Pickup Location">
              <Pin background="#C5A059" glyphColor="#0B0B0D" borderColor="#0B0B0D" />
            </AdvancedMarker>
          )}
          {markers.end && (
            <AdvancedMarker position={markers.end} title="Destination">
              <Pin background="#111216" glyphColor="#C5A059" borderColor="#C5A059" />
            </AdvancedMarker>
          )}
        </GoogleMap>
      </div>

      <div className="px-4 py-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
        {status.loading ? (
          <span className="text-neutral-300">Calculating estimated route in Los Angeles...</span>
        ) : status.error ? (
          <span className="text-amber-400">{status.error}</span>
        ) : metrics ? (
          <>
            <div className="flex items-center gap-6">
              <div>
                <span className="text-neutral-400 mr-2">Estimated Distance:</span>
                <span className="font-mono-tabular text-white font-medium">
                  {metrics.miles.toFixed(1)} miles
                </span>
              </div>
              <div>
                <span className="text-neutral-400 mr-2">Estimated Drive Time:</span>
                <span className="font-mono-tabular text-white font-medium">
                  {formatDurationMinutes(metrics.minutes)}
                </span>
              </div>
            </div>
            <span className="text-neutral-400">Live Google Maps route calculation</span>
          </>
        ) : (
          <span className="text-neutral-400">
            Enter pickup and destination addresses above to preview route distance and travel duration.
          </span>
        )}
      </div>
    </div>
  );
}
