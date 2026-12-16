'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

export interface MapLocationPoint {
  label: string;
  title: string;
  address: string;
  lat?: number;
  lng?: number;
  type: 'pickup' | 'stopover' | 'destination';
}

interface GoogleRouteMapProps {
  mode: 'place' | 'route';
  points: MapLocationPoint[];
  fallbackEmbedSrc: string;
}

declare global {
  interface Window {
    google?: any;
    __googleMapsLoadingPromise?: Promise<any>;
  }
}

function loadGoogleMapsScript(apiKey: string): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.maps) return Promise.resolve(window.google);
  if (window.__googleMapsLoadingPromise) return window.__googleMapsLoadingPromise;

  window.__googleMapsLoadingPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-google-maps-sdk="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', reject);
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.defer = true;
    script.dataset.googleMapsSdk = 'true';
    script.onload = () => {
      if (window.google?.maps) resolve(window.google);
      else reject(new Error('Google Maps SDK failed to initialize'));
    };
    script.onerror = () => reject(new Error('Failed to load Google Maps SDK'));
    document.head.appendChild(script);
  });

  return window.__googleMapsLoadingPromise;
}

function decodePolyline(encoded: string): Array<{ lat: number; lng: number }> {
  const path: Array<{ lat: number; lng: number }> = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    path.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return path;
}

async function fetchFallbackRoadPath(
  apiKey: string,
  orderedLatLngs: any[],
): Promise<Array<{ lat: number; lng: number }> | null> {
  const coords = orderedLatLngs.map((ll) => ({
    lat: typeof ll.lat === 'function' ? ll.lat() : ll.lat,
    lng: typeof ll.lng === 'function' ? ll.lng() : ll.lng,
  }));

  // 1. Try Google Routes API v2
  try {
    const toWaypoint = (c: { lat: number; lng: number }) => ({
      location: { latLng: { latitude: c.lat, longitude: c.lng } },
    });
    const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'routes.polyline.encodedPolyline',
      },
      body: JSON.stringify({
        origin: toWaypoint(coords[0]),
        destination: toWaypoint(coords[coords.length - 1]),
        ...(coords.length > 2
          ? { intermediates: coords.slice(1, -1).map(toWaypoint) }
          : {}),
        travelMode: 'DRIVE',
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const encoded = data?.routes?.[0]?.polyline?.encodedPolyline;
      if (encoded) {
        return decodePolyline(encoded);
      }
    }
  } catch {
    // Continue to OSRM fallback
  }

  // 2. Fallback to OSRM road-following driving geometry
  try {
    const coordParam = coords.map((c) => `${c.lng},${c.lat}`).join(';');
    const osrmRes = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${coordParam}?overview=full&geometries=geojson`,
    );
    if (osrmRes.ok) {
      const osrmData = await osrmRes.json();
      const geometryCoords: number[][] | undefined = osrmData?.routes?.[0]?.geometry?.coordinates;
      if (Array.isArray(geometryCoords) && geometryCoords.length > 1) {
        return geometryCoords.map(([lng, lat]) => ({ lat, lng }));
      }
    }
  } catch {
    // Fall through to null
  }

  return null;
}

function createPinIcon(google: any, color: string, strokeColor: string) {
  return {
    path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z',
    fillColor: color,
    fillOpacity: 1,
    strokeColor,
    strokeWeight: 2,
    scale: 1.75,
    anchor: new google.maps.Point(12, 22),
    labelOrigin: new google.maps.Point(12, 9.5),
  };
}

export default function GoogleRouteMap({ mode, points, fallbackEmbedSrc }: GoogleRouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');

  useEffect(() => {
    let cancelled = false;
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey || points.length === 0) {
      setStatus('fallback');
      return;
    }

    setStatus('loading');

    loadGoogleMapsScript(apiKey)
      .then(async (google) => {
        if (cancelled || !mapContainerRef.current) return;

        const geocoder = new google.maps.Geocoder();
        const resolveLatLng = async (pt: MapLocationPoint) => {
          if (pt.lat !== undefined && pt.lng !== undefined) {
            return new google.maps.LatLng(pt.lat, pt.lng);
          }
          return new Promise<any>((resolve) => {
            geocoder.geocode({ address: pt.address }, (results: any, geoStatus: string) => {
              if (geoStatus === 'OK' && results?.[0]?.geometry?.location) {
                resolve(results[0].geometry.location);
              } else {
                resolve(null);
              }
            });
          });
        };

        const resolvedCoords = await Promise.all(points.map(resolveLatLng));
        if (cancelled || !mapContainerRef.current) return;

        const validEntries = points
          .map((pt, idx) => ({ pt, latLng: resolvedCoords[idx] }))
          .filter((item) => item.latLng !== null);

        if (validEntries.length === 0) {
          setStatus('fallback');
          return;
        }

        const map = new google.maps.Map(mapContainerRef.current, {
          center: validEntries[0].latLng,
          zoom: mode === 'place' ? 15 : 12,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });

        const infoWindow = new google.maps.InfoWindow();
        const bounds = new google.maps.LatLngBounds();

        validEntries.forEach(({ pt, latLng }) => {
          bounds.extend(latLng);
          const color =
            pt.type === 'pickup'
              ? '#059669' // emerald-600
              : pt.type === 'stopover'
                ? '#f97316' // orange-500
                : '#e11d48'; // rose-600
          const stroke =
            pt.type === 'pickup'
              ? '#064e3b'
              : pt.type === 'stopover'
                ? '#9a3412'
                : '#881337';

          const marker = new google.maps.Marker({
            position: latLng,
            map,
            title: `${pt.title}: ${pt.address}`,
            icon: createPinIcon(google, color, stroke),
            label: {
              text: pt.label,
              color: '#ffffff',
              fontSize: '11px',
              fontWeight: '700',
            },
            zIndex: pt.type === 'stopover' ? 20 : 10,
          });

          marker.addListener('click', () => {
            infoWindow.setContent(
              `<div style="font-family:sans-serif;padding:2px 4px;max-width:220px;">
                <div style="font-size:11px;font-weight:700;color:${color};text-transform:uppercase;margin-bottom:2px;">${pt.title}</div>
                <div style="font-size:12px;font-weight:600;color:#0f172a;">${pt.address}</div>
              </div>`,
            );
            infoWindow.open(map, marker);
          });
        });

        if (mode === 'route' && validEntries.length >= 2) {
          const orderedLatLngs = validEntries.map((item) => item.latLng);
          map.fitBounds(bounds, 56);

          const roadPath = await fetchFallbackRoadPath(apiKey, orderedLatLngs);
          if (cancelled) return;

          const finalPath = roadPath || orderedLatLngs;
          new google.maps.Polyline({
            path: finalPath,
            geodesic: true,
            strokeColor: '#023526',
            strokeOpacity: 0.9,
            strokeWeight: 5,
            map,
          });

          if (roadPath && roadPath.length > 0) {
            const routeBounds = new google.maps.LatLngBounds();
            roadPath.forEach((pt) => routeBounds.extend(pt));
            validEntries.forEach(({ latLng }) => routeBounds.extend(latLng));
            map.fitBounds(routeBounds, 56);
          }
        } else if (validEntries.length > 1) {
          map.fitBounds(bounds, 56);
        }

        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('fallback');
      });

    return () => {
      cancelled = true;
    };
  }, [mode, points]);

  if (status === 'fallback') {
    return (
      <iframe
        title="Trip Location Map"
        src={fallbackEmbedSrc}
        className="w-full h-full border-0"
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
      />
    );
  }

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainerRef} className="w-full h-full" />
      {status === 'loading' && (
        <div className="absolute inset-0 bg-slate-100/80 flex items-center justify-center gap-2 text-xs font-semibold text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>Loading map...</span>
        </div>
      )}
    </div>
  );
}
