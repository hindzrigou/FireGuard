import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import FarmMap from '../components/FarmMap';
import Farm3DNew from '../components/Farm3DNew';
import DashboardNew from '../components/DashboardNew';

export default function MainDashboard({ token, user, onLogout }) {
  const [farmData, setFarmData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [viewMode, setViewMode] = useState('3d'); // '3d', 'map'
  const [selectedZone, setSelectedZone] = useState(null);

  useEffect(() => {
    // Fetch initial data
    fetch('http://localhost:3001/api/farm/status', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(setFarmData)
      .catch(console.error);

    // WebSocket connection
    const socket = io('http://localhost:3001');
    socket.on('farmUpdate', setFarmData);
    socket.on('new_alert', (alert) => {
      setAlerts(prev => [alert, ...prev].slice(0, 20));
    });

    return () => socket.close();
  }, [token]);

  const getRiskLevel = () => {
    const zones = Object.values(farmData?.zones || {});
    const fireZones = zones.filter(z => z.status === "INCENDIE").length;
    if (fireZones > 0) return { level: 'CRITICAL', color: '#FF0000', text: 'Incendie en cours !' };
    const highRisk = zones.filter(z => z.riskScore >= 6).length;
    if (highRisk > 0) return { level: 'HIGH', color: '#FF6600', text: 'Risque élevé' };
    return { level: 'NORMAL', color: '#4CAF50', text: 'Situation normale' };
  };

  const risk = getRiskLevel();

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <h1 style={styles.title}>🔥 Smart Fire Guardian</h1>
          <div style={styles.riskBadge}>
            <span style={{ ...styles.riskDot, backgroundColor: risk.color }}></span>
            <span>{risk.text}</span>
          </div>
        </div>
        <div style={styles.headerRight}>
          <div style={styles.userInfo}>
            <span>👨‍🌾 {user?.company_name || 'Admin'}</span>
          </div>
          <button onClick={onLogout} style={styles.logoutBtn}>Déconnexion</button>
        </div>
      </div>

      {/* View Toggle */}
      <div style={styles.viewToggle}>
        <button 
          style={{ ...styles.toggleBtn, ...(viewMode === '3d' ? styles.toggleActive : {}) }}
          onClick={() => setViewMode('3d')}
        >
          🎮 Vue 3D
        </button>
        <button 
          style={{ ...styles.toggleBtn, ...(viewMode === 'map' ? styles.toggleActive : {}) }}
          onClick={() => setViewMode('map')}
        >
          🗺️ Vue Carte
        </button>
      </div>

      {/* Main Content */}
      <div style={{...styles.mainContent, height: 'calc(100vh - 120px)'}}>
        <div style={{...styles.viewContainer, height: '100%'}}>
          {viewMode === '3d' ? (
            <Farm3DNew farmData={farmData} />
          ) : (
            <FarmMap farmData={farmData} onZoneClick={setSelectedZone} />
          )}
        </div>
        <div style={styles.dashboardContainer}>
          <DashboardNew 
            farmData={farmData} 
            alerts={alerts} 
            onZoneSelect={setSelectedZone}
            selectedZone={selectedZone}
          />
        </div>
      </div>

      {/* Alert Bar */}
      {alerts.length > 0 && alerts[0].message?.includes('INCENDIE') && (
        <div style={styles.alertBar}>
          <div style={styles.alertIcon}>🔥</div>
          <div style={styles.alertContent}>
            <strong>{alerts[0].message}</strong>
            <span>🌡️ {alerts[0].temperature}°C | 💨 {alerts[0].smoke} ppm</span>
          </div>
          <div style={styles.alertTime}>
            {new Date(alerts[0].timestamp).toLocaleTimeString()}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0a0a2a 0%, #1a1a3e 100%)',
    fontFamily: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '15px 25px',
    background: 'rgba(0,0,0,0.4)',
    backdropFilter: 'blur(10px)',
    borderBottom: '1px solid rgba(255,255,255,0.1)'
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px'
  },
  title: {
    fontSize: '22px',
    margin: 0,
    color: '#FF6600'
  },
  riskBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: 'rgba(0,0,0,0.5)',
    padding: '5px 12px',
    borderRadius: '20px',
    fontSize: '12px'
  },
  riskDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%'
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px'
  },
  userInfo: {
    fontSize: '14px',
    color: '#ccc'
  },
  logoutBtn: {
    background: '#dc3545',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px'
  },
  viewToggle: {
    display: 'flex',
    justifyContent: 'center',
    gap: '10px',
    padding: '15px'
  },
  toggleBtn: {
    background: 'rgba(30,30,50,0.8)',
    border: '1px solid rgba(255,255,255,0.2)',
    color: '#fff',
    padding: '8px 20px',
    borderRadius: '25px',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'all 0.2s'
  },
  toggleActive: {
    background: '#FF6600',
    borderColor: '#FF6600'
  },
  mainContent: {
    display: 'flex',
    gap: '15px',
    padding: '0 15px 15px 15px',
    height: 'calc(100vh - 140px)'
  },
  viewContainer: {
    flex: 2,
    background: 'rgba(0,0,0,0.3)',
    borderRadius: '15px',
    overflow: 'hidden'
  },
  dashboardContainer: {
    flex: 1,
    minWidth: '320px',
    maxWidth: '400px',
    borderRadius: '15px',
    overflow: 'hidden'
  },
  alertBar: {
    position: 'fixed',
    bottom: '20px',
    left: '20px',
    right: '20px',
    background: 'linear-gradient(135deg, #dc3545, #c82333)',
    borderRadius: '12px',
    padding: '12px 20px',
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    boxShadow: '0 5px 20px rgba(220,53,69,0.4)',
    animation: 'slideUp 0.3s ease'
  },
  alertIcon: {
    fontSize: '24px'
  },
  alertContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  alertTime: {
    fontSize: '11px',
    opacity: 0.8
  }
};