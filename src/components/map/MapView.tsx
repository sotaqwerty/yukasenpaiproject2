import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Pin } from '../../types';

interface Props {
  pins: Pin[];
  onMapClick: (lat: number, lng: number) => void;
  onPinClick: (pin: Pin) => void;
  selectedPinId?: string | null;
}

const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_KEY;

// Vite/Rolldownがmaplibre-gl内部のnew URL()参照を正しくバンドルできず、
// dev/本番の両方でワーカーファイルが404になることがあるため明示的に指定する。
// maplibre-gl-worker.mjsは内部で相対import "./maplibre-gl-shared.mjs" を持つため、
// 2ファイルとも public/ に配置して同じディレクトリで解決できるようにしている
// (node_modules/maplibre-gl のバージョンを上げたら再コピーが必要)
maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');

export function MapView({ pins, onMapClick, onPinClick, selectedPinId }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const onMapClickRef = useRef(onMapClick);
  const onPinClickRef = useRef(onPinClick);

  onMapClickRef.current = onMapClick;
  onPinClickRef.current = onPinClick;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: `https://api.maptiler.com/maps/streets-v2/style.json?key=${MAPTILER_KEY}`,
      center: [139.6917, 35.6895],
      zoom: 10,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.addControl(new maplibregl.GeolocateControl({
      positionOptions: { enableHighAccuracy: true },
      trackUserLocation: false,
    }), 'top-right');

    map.on('click', (e) => {
      onMapClickRef.current(e.lngLat.lat, e.lngLat.lng);
    });

    // コンテナのサイズが初期化時点で確定していない場合に備え、
    // サイズ変化を監視してマップに反映する
    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(containerRef.current);

    mapRef.current = map;
    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ピンの同期
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const pinIds = new Set(pins.map((p) => p.id));

    // 削除されたピンのマーカーを除去
    markersRef.current.forEach((marker, id) => {
      if (!pinIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });

    // 新しいピンのマーカーを追加
    pins.forEach((pin) => {
      if (markersRef.current.has(pin.id)) return;

      const el = document.createElement('div');
      el.className = 'pin-marker';
      el.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40">
          <path d="M16 0C7.163 0 0 7.163 0 16c0 10 16 24 16 24s16-14 16-24C32 7.163 24.837 0 16 0z" fill="#3b82f6"/>
          <circle cx="16" cy="16" r="6" fill="white"/>
        </svg>
      `;
      el.style.cursor = 'pointer';
      el.style.width = '32px';
      el.style.height = '40px';

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onPinClickRef.current(pin);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([pin.lng, pin.lat])
        .addTo(map);

      markersRef.current.set(pin.id, marker);
    });
  }, [pins]);

  // 選択中ピンのハイライト
  useEffect(() => {
    markersRef.current.forEach((marker, id) => {
      const el = marker.getElement().querySelector('path');
      if (el) {
        el.setAttribute('fill', id === selectedPinId ? '#ef4444' : '#3b82f6');
      }
    });
  }, [selectedPinId]);

  return <div ref={containerRef} className="h-full w-full" />;
}
