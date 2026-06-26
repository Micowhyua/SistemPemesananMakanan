'use client';

import { useEffect, useRef, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix icon marker Leaflet
const markerIcon = new L.Icon({
  iconUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  iconRetinaUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function ChangeView({ center }) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);

  return null;
}

function ResizeMap({ fullscreen }) {
  const map = useMap();

  useEffect(() => {
    setTimeout(() => {
      map.invalidateSize();
    }, 300);
  }, [fullscreen, map]);

  return null;
}

function LocationMarker({ position, setPosition, setAddress }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;

      setPosition([lat, lng]);

      fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
      )
        .then((res) => res.json())
        .then((data) => {
          if (data?.display_name) {
            setAddress(data.display_name);
          }
        })
        .catch(() => {});
    },
  });

  return position ? (
    <Marker position={position} icon={markerIcon} />
  ) : null;
}

export default function MapPicker({
  position,
  setPosition,
  setAddress,
}) {
  const wrapperRef = useRef(null);
  const [fullscreen, setFullscreen] = useState(false);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await wrapperRef.current.requestFullscreen();
        setFullscreen(true);
      } else {
        await document.exitFullscreen();
        setFullscreen(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const handleChange = () => {
      setFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleChange);

    return () => {
      document.removeEventListener(
        'fullscreenchange',
        handleChange
      );
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="relative h-full w-full bg-white rounded-xl overflow-hidden"
    >
      {/* Tombol Fullscreen */}
      <button
        onClick={toggleFullscreen}
        className="absolute top-3 right-3 z-[1000] bg-white border shadow-md px-4 py-2 rounded-lg text-sm font-semibold"
      >
        {fullscreen ? '✕ Tutup' : '🗖 Full Screen'}
      </button>

      <MapContainer
        center={position || [-6.2088, 106.8456]}
        zoom={13}
        scrollWheelZoom={true}
        style={{
          width: '100%',
          height: fullscreen ? '100vh' : '300px',
        }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ChangeView center={position} />

        <ResizeMap fullscreen={fullscreen} />

        <LocationMarker
          position={position}
          setPosition={setPosition}
          setAddress={setAddress}
        />
      </MapContainer>
    </div>
  );
}