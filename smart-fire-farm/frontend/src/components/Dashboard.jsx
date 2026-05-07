import React from 'react';
import './Dashboard.css';

export default function Dashboard({ farmData, alerts }) {
  const getRiskColor = (riskScore, status) => {
    if (status === "INCENDIE" || riskScore >= 8) return '#FF0000';
    if (riskScore >= 6) return '#FF6600';
    if (riskScore >= 4) return '#FFCC00';
    if (riskScore >= 2) return '#44AAFF';
    return '#4CAF50';
  };

  const getRiskText = (riskScore, status) => {
    if (status === "INCENDIE" || riskScore >= 8) return '🔥 CRITICAL - FIRE!';
    if (riskScore >= 6) return '⚠️ HIGH RISK';
    if (riskScore >= 4) return '⚡ MEDIUM RISK';
    if (riskScore >= 2) return 'ℹ️ LOW RISK';
    return '✅ NORMAL';
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>🔥 SMART FIRE GUARDIAN</h1>
        <p className="subtitle">Plateforme IoT de détection incendie</p>
        <p className="timestamp">🕐 {new Date().toLocaleString()}</p>
      </div>

      <div className="zones-grid">
        {farmData && Object.entries(farmData.zones).map(([zoneKey, zone]) => {
          const isFire = zone.status === "INCENDIE";
          const riskColor = getRiskColor(zone.riskScore, zone.status);
          
          return (
            <div key={zoneKey} className={`zone-card ${isFire ? 'fire-active' : ''}`} style={{ borderLeftColor: riskColor }}>
              <div className="zone-header">
                <h2>{zone.name}</h2>
                <div className="risk-indicator" style={{ backgroundColor: riskColor }}>
                  {isFire ? '🔥 FIRE' : `${zone.riskScore}/10`}
                </div>
              </div>

              <div className="zone-metrics">
                <div className="metric">
                  <span className="metric-label">🌡️ Temperature</span>
                  <span className="metric-value" style={{ color: zone.temperature > 50 ? '#FF5555' : '#fff' }}>
                    {zone.temperature !== null ? `${zone.temperature}°C` : '---'}
                  </span>
                </div>

                <div className="metric">
                  <span className="metric-label">💨 Smoke</span>
                  <span className="metric-value" style={{ color: zone.smoke > 1000 ? '#FF5555' : '#fff' }}>
                    {zone.smoke !== null ? `${zone.smoke} ppm` : '---'}
                  </span>
                </div>

                <div className="metric full-width">
                  <span className="metric-label">⚠️ Status</span>
                  <span className="metric-value status" style={{ color: riskColor, fontWeight: 'bold' }}>
                    {getRiskText(zone.riskScore, zone.status)}
                  </span>
                </div>
              </div>

              {zone.lastUpdate && (
                <div className="zone-footer">
                  <small>📅 {new Date(zone.lastUpdate).toLocaleTimeString()}</small>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {alerts && alerts.length > 0 && (
        <div className="alerts-panel">
          <h2>🚨 ALERTES EN COURS</h2>
          {alerts.slice(0, 5).map((alert, idx) => (
            <div key={idx} className="alert-item">
              <div className="alert-icon">🔥</div>
              <div className="alert-content">
                <div className="alert-title">{alert.message}</div>
                <div className="alert-meta">
                  {alert.zone} • {new Date(alert.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="legend">
        <h3>📊 Échelle de risque</h3>
        <div className="legend-items">
          <div className="legend-item"><span className="legend-color" style={{ backgroundColor: '#4CAF50' }}></span><span>Normal (0-2)</span></div>
          <div className="legend-item"><span className="legend-color" style={{ backgroundColor: '#44AAFF' }}></span><span>Surveillance (2-4)</span></div>
          <div className="legend-item"><span className="legend-color" style={{ backgroundColor: '#FFCC00' }}></span><span>Attention (4-6)</span></div>
          <div className="legend-item"><span className="legend-color" style={{ backgroundColor: '#FF6600' }}></span><span>Risque élevé (6-8)</span></div>
          <div className="legend-item"><span className="legend-color" style={{ backgroundColor: '#FF0000' }}></span><span>🔥 Incendie (8-10)</span></div>
        </div>
      </div>
    </div>
  );
}