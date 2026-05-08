import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

export default function ClientDashboard({ token, client, onLogout }) {
  const [farmData, setFarmData] = useState(null);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    fetch('http://localhost:3001/api/farm/status', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(setFarmData)
      .catch(console.error);

    const socket = io('http://localhost:3001');
    socket.on('farmUpdate', setFarmData);
    socket.on('new_alert', (alert) => {
      setAlerts(prev => [alert, ...prev].slice(0, 5));
    });

    return () => socket.close();
  }, [token]);

  const getStatusColor = (status, riskScore) => {
    if (status === "INCENDIE" || riskScore >= 8) return '#FF0000';
    if (riskScore >= 6) return '#FF6600';
    if (riskScore >= 4) return '#FFCC00';
    if (riskScore >= 2) return '#44AAFF';
    return '#4CAF50';
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a2a, #1a1a3e)', color: '#fff', padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
        <h1 style={{ color: '#FF6600' }}>🌾 {client?.company_name || 'Ma Ferme'}</h1>
        <button onClick={onLogout} style={{ background: '#dc3545', color: 'white', border: 'none', padding: '10px 20px', borderRadius: 8, cursor: 'pointer' }}>
          Déconnexion
        </button>
      </div>

      {alerts.length > 0 && (
        <div style={{ background: 'rgba(220,53,69,0.2)', border: '2px solid #dc3545', borderRadius: 12, padding: 15, marginBottom: 30 }}>
          <h2 style={{ color: '#ff5555', margin: 0 }}>🚨 ALERTES INCENDIE</h2>
          {alerts.map((alert, idx) => (
            <div key={idx} style={{ marginTop: 10, padding: 10, background: 'rgba(0,0,0,0.5)', borderRadius: 8 }}>
              <strong>{alert.message}</strong>
              <div>🌡️ Température: {alert.temperature}°C | 💨 Fumée: {alert.smoke} ppm</div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        {farmData && Object.entries(farmData.zones).map(([key, zone]) => {
          const color = getStatusColor(zone.status, zone.riskScore);
          return (
            <div key={key} style={{ background: 'rgba(30,30,50,0.8)', borderRadius: 12, padding: 20, borderLeft: `5px solid ${color}` }}>
              <h3>{zone.name}</h3>
              <p>🌡️ Température: <strong>{zone.temperature || '---'}°C</strong></p>
              <p>💨 Fumée: <strong>{zone.smoke || '---'} ppm</strong></p>
              <p>⚠️ Statut: <strong style={{ color }}>{zone.status || 'NORMAL'}</strong></p>
              <p>📊 Risque: <strong>{zone.riskScore || 0}/10</strong></p>
            </div>
          );
        })}
      </div>
    </div>
  );
}