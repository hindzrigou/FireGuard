import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.heat';

console.log('✅ FarmMap component loaded');
console.log('✅ Leaflet L object:', typeof L);
console.log('✅ DOM element farm-map:', document.getElementById('farm-map'));
// Icônes Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function FarmMap({ farmData, onZoneClick }) {
  const mapRef = useRef(null);
  const markersRef = useRef({});

  // Positions géographiques simulées des zones
  const zoneLocations = {
    etable: { lat: 48.8566, lng: 2.3522, name: "🐄 Étable" },
    grange1: { lat: 48.8588, lng: 2.3544, name: "🌾 Grange 1" },
    grange2: { lat: 48.8544, lng: 2.3500, name: "🚜 Grange 2" }
  };

  useEffect(() => {
    if (!mapRef.current) {
      // Création de la carte
      mapRef.current = L.map('farm-map').setView([48.8566, 2.3522], 15);

      // Fond de carte (style magnifique)
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
        subdomains: 'abcd',
        maxZoom: 19,
        minZoom: 3
      }).addTo(mapRef.current);

      // Grille de base
      const gridLayer = L.gridLayer({
        opacity: 0.1,
        color: '#FF6600',
        weight: 1
      }).addTo(mapRef.current);
    }

    // Mise à jour des markers
    Object.entries(zoneLocations).forEach(([zoneId, location]) => {
      const zoneData = farmData?.zones?.[zoneId];
      const isFire = zoneData?.status === "INCENDIE" || zoneData?.riskScore >= 8;
      const riskScore = zoneData?.riskScore || 0;
      
      // Couleur du marker selon le risque
      let markerColor = '#4CAF50';
      if (isFire) markerColor = '#FF0000';
      else if (riskScore >= 6) markerColor = '#FF6600';
      else if (riskScore >= 4) markerColor = '#FFCC00';
      else if (riskScore >= 2) markerColor = '#44AAFF';
      
      // Créer une icône personnalisée
      const customIcon = L.divIcon({
        className: 'custom-marker',
        html: `
          <div style="
            background: ${markerColor};
            width: 40px;
            height: 40px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px;
            box-shadow: 0 0 10px ${markerColor};
            border: 2px solid white;
            animation: ${isFire ? 'pulse 0.5s infinite' : 'none'};
            cursor: pointer;
          ">
            ${isFire ? '🔥' : '🏠'}
          </div>
        `,
        iconSize: [40, 40],
        popupAnchor: [0, -20]
      });

      if (markersRef.current[zoneId]) {
        mapRef.current.removeLayer(markersRef.current[zoneId]);
      }

      const marker = L.marker([location.lat, location.lng], { icon: customIcon })
        .bindPopup(`
          <div style="font-family: Arial; min-width: 200px;">
            <h3 style="margin:0 0 10px 0; color:${markerColor}">${location.name}</h3>
            <div style="margin:5px 0">🌡️ Température: <strong>${zoneData?.temperature || '---'}°C</strong></div>
            <div style="margin:5px 0">💨 Fumée: <strong>${zoneData?.smoke || '---'} ppm</strong></div>
            <div style="margin:5px 0">⚠️ Statut: <strong style="color:${markerColor}">${zoneData?.status || 'NORMAL'}</strong></div>
            <div style="margin:5px 0">📊 Risque: <strong>${zoneData?.riskScore || 0}/10</strong></div>
            <button onclick="window.selectZone('${zoneId}')" style="
              background: ${markerColor};
              color: white;
              border: none;
              padding: 5px 10px;
              border-radius: 5px;
              margin-top: 10px;
              cursor: pointer;
              width: 100%;
            ">Voir détails</button>
          </div>
        `)
        .addTo(mapRef.current);

      marker.on('click', () => {
        if (onZoneClick) onZoneClick(zoneId);
      });

      markersRef.current[zoneId] = marker;
    });

    // Ajouter un cercle d'influence pour les zones en feu
    Object.entries(zoneLocations).forEach(([zoneId, location]) => {
      const zoneData = farmData?.zones?.[zoneId];
      const isFire = zoneData?.status === "INCENDIE" || zoneData?.riskScore >= 8;
      
      if (isFire && !markersRef.current[`circle_${zoneId}`]) {
        const circle = L.circle([location.lat, location.lng], {
          color: '#FF0000',
          fillColor: '#FF0000',
          fillOpacity: 0.3,
          radius: 50,
          weight: 2
        }).addTo(mapRef.current);
        markersRef.current[`circle_${zoneId}`] = circle;
      } else if (!isFire && markersRef.current[`circle_${zoneId}`]) {
        mapRef.current.removeLayer(markersRef.current[`circle_${zoneId}`]);
        delete markersRef.current[`circle_${zoneId}`];
      }
    });

    return () => {
      Object.values(markersRef.current).forEach(marker => {
        if (mapRef.current) mapRef.current.removeLayer(marker);
      });
    };
  }, [farmData]);

  return (
    <div style={{height: '100%', width: '100%'}}>
      <div id="farm-map" style={{ height: '100%', width: '100%', borderRadius: '15px', minHeight: '300px', minWidth: '300px' }}></div>
      <style>{`
        html, body, #root, .App, .main-dashboard-view, .leaflet-container, .leaflet-map-pane, .leaflet-tile-pane, .leaflet-marker-pane {
          height: 100% !important;
          min-height: 100%;
        }
        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.2); opacity: 0.8; }
          100% { transform: scale(1); opacity: 1; }
        }
        .custom-marker {
          background: transparent;
          border: none;
        }
        .leaflet-popup-content-wrapper {
          background: rgba(0,0,0,0.9);
          color: white;
          border-radius: 10px;
        }
        .leaflet-popup-tip {
          background: rgba(0,0,0,0.9);
        }
      `}</style>
    </div>
  );
}
