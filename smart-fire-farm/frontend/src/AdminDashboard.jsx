import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

export default function AdminDashboard({ token, onLogout }) {
  const [farmData, setFarmData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    // Récupérer les données initiales
    fetch('http://localhost:3001/api/farm/status', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        console.log('📊 Données initiales:', data);
        setFarmData(data);
      })
      .catch(err => console.error('Erreur fetch:', err));

    // Connexion WebSocket
    const newSocket = io('http://localhost:3001');
    
    newSocket.on('connect', () => {
      console.log('✅ WebSocket connecté');
    });
    
    newSocket.on('farmUpdate', (data) => {
      console.log('📡 Mise à jour reçue:', data);
      setFarmData(data);
    });
    
    newSocket.on('new_alert', (alert) => {
      console.log('🚨 Nouvelle alerte:', alert);
      setAlerts(prev => [alert, ...prev].slice(0, 10));
    });
    
    setSocket(newSocket);
    
    return () => {
      if (newSocket) newSocket.close();
    };
  }, [token]);

  const getStatusColor = (status, riskScore) => {
    if (status === "INCENDIE" || riskScore >= 8) return '#FF0000';
    if (riskScore >= 6) return '#FF6600';
    if (riskScore >= 4) return '#FFCC00';
    if (riskScore >= 2) return '#44AAFF';
    return '#4CAF50';
  };

  const getStatusText = (status, riskScore) => {
    if (status === "INCENDIE" || riskScore >= 8) return '🔥 INCENDIE';
    if (riskScore >= 6) return '⚠️ RISQUE ÉLEVÉ';
    if (riskScore >= 4) return '⚡ ATTENTION';
    if (riskScore >= 2) return 'ℹ️ SURVEILLANCE';
    return '✅ NORMAL';
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <h1 style={styles.title}>🔥 Smart Fire Guardian</h1>
          <p style={styles.subtitle}>Dashboard Administrateur</p>
        </div>
        <button onClick={onLogout} style={styles.logoutBtn}>
          Déconnexion
        </button>
      </div>

      {/* Statistiques */}
      <div style={styles.statsContainer}>
        <div style={styles.statCard}>
          <div style={styles.statNumber}>{Object.keys(farmData?.zones || {}).length}</div>
          <div style={styles.statLabel}>Zones surveillées</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statNumber}>
            {Object.values(farmData?.zones || {}).filter(z => z.status === "INCENDIE" || z.riskScore >= 8).length}
          </div>
          <div style={styles.statLabel}>Zones en alerte</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statNumber}>{alerts.length}</div>
          <div style={styles.statLabel}>Alertes récentes</div>
        </div>
      </div>

      {/* Zones */}
      <h2 style={styles.sectionTitle}>📍 État des zones</h2>
      <div style={styles.zonesGrid}>
        {farmData && farmData.zones ? (
          Object.entries(farmData.zones).map(([key, zone]) => {
            const isFire = zone.status === "INCENDIE";
            const color = getStatusColor(zone.status, zone.riskScore);
            
            return (
              <div key={key} style={{
                ...styles.zoneCard,
                borderLeft: `5px solid ${color}`,
                animation: isFire ? 'pulse 0.5s infinite' : 'none'
              }}>
                <div style={styles.zoneHeader}>
                  <h3 style={styles.zoneName}>{zone.name}</h3>
                  <span style={{ ...styles.statusBadge, backgroundColor: color }}>
                    {getStatusText(zone.status, zone.riskScore)}
                  </span>
                </div>
                
                <div style={styles.metricsGrid}>
                  <div style={styles.metric}>
                    <span style={styles.metricLabel}>🌡️ Température</span>
                    <span style={styles.metricValue}>
                      {zone.temperature !== null ? `${zone.temperature}°C` : '---'}
                    </span>
                  </div>
                  <div style={styles.metric}>
                    <span style={styles.metricLabel}>💨 Fumée</span>
                    <span style={styles.metricValue}>
                      {zone.smoke !== null ? `${zone.smoke} ppm` : '---'}
                    </span>
                  </div>
                  <div style={styles.metric}>
                    <span style={styles.metricLabel}>📊 Risque</span>
                    <span style={styles.metricValue}>
                      {zone.riskScore || 0}/10
                    </span>
                  </div>
                  <div style={styles.metric}>
                    <span style={styles.metricLabel}>🕐 Dernière MAJ</span>
                    <span style={styles.metricValueSmall}>
                      {zone.lastUpdate ? new Date(zone.lastUpdate).toLocaleTimeString() : '---'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div style={styles.loading}>Chargement des données...</div>
        )}
      </div>

      {/* Alertes */}
      {alerts.length > 0 && (
        <>
          <h2 style={styles.sectionTitle}>🚨 Historique des alertes</h2>
          <div style={styles.alertsContainer}>
            {alerts.map((alert, idx) => (
              <div key={idx} style={styles.alertItem}>
                <div style={styles.alertIcon}>🔥</div>
                <div style={styles.alertContent}>
                  <div style={styles.alertTitle}>{alert.message}</div>
                  <div style={styles.alertMeta}>
                    <span>📍 {alert.zoneName}</span>
                    <span>🌡️ {alert.temperature}°C</span>
                    <span>💨 {alert.smoke} ppm</span>
                    <span>📅 {new Date(alert.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Légende */}
      <div style={styles.legend}>
        <h3 style={styles.legendTitle}>📊 Échelle de risque</h3>
        <div style={styles.legendItems}>
          <div style={styles.legendItem}><span style={{...styles.legendColor, backgroundColor: '#4CAF50'}}></span><span>Normal (0-2)</span></div>
          <div style={styles.legendItem}><span style={{...styles.legendColor, backgroundColor: '#44AAFF'}}></span><span>Surveillance (2-4)</span></div>
          <div style={styles.legendItem}><span style={{...styles.legendColor, backgroundColor: '#FFCC00'}}></span><span>Attention (4-6)</span></div>
          <div style={styles.legendItem}><span style={{...styles.legendColor, backgroundColor: '#FF6600'}}></span><span>Risque élevé (6-8)</span></div>
          <div style={styles.legendItem}><span style={{...styles.legendColor, backgroundColor: '#FF0000'}}></span><span>🔥 Incendie (8-10)</span></div>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(255, 0, 0, 0.4); }
          70% { box-shadow: 0 0 0 10px rgba(255, 0, 0, 0); }
          100% { box-shadow: 0 0 0 0 rgba(255, 0, 0, 0); }
        }
      `}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0a0a2a 0%, #1a1a3e 100%)',
    color: '#fff',
    padding: '20px',
    fontFamily: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '30px',
    paddingBottom: '20px',
    borderBottom: '1px solid rgba(255,255,255,0.1)'
  },
  headerLeft: {
    flex: 1
  },
  title: {
    fontSize: '24px',
    margin: 0,
    color: '#FF6600'
  },
  subtitle: {
    fontSize: '14px',
    color: '#aaa',
    margin: '5px 0 0 0'
  },
  logoutBtn: {
    background: '#dc3545',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'opacity 0.2s'
  },
  statsContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
    marginBottom: '30px'
  },
  statCard: {
    background: 'rgba(30,30,50,0.8)',
    borderRadius: '12px',
    padding: '20px',
    textAlign: 'center',
    backdropFilter: 'blur(10px)'
  },
  statNumber: {
    fontSize: '36px',
    fontWeight: 'bold',
    color: '#FF6600'
  },
  statLabel: {
    fontSize: '14px',
    color: '#aaa',
    marginTop: '8px'
  },
  sectionTitle: {
    fontSize: '18px',
    marginBottom: '15px',
    color: '#FFAA66'
  },
  zonesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
    gap: '20px',
    marginBottom: '30px'
  },
  zoneCard: {
    background: 'rgba(30,30,50,0.8)',
    borderRadius: '12px',
    padding: '20px',
    backdropFilter: 'blur(10px)',
    transition: 'transform 0.2s'
  },
  zoneHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '15px',
    paddingBottom: '10px',
    borderBottom: '1px solid rgba(255,255,255,0.1)'
  },
  zoneName: {
    fontSize: '18px',
    margin: 0
  },
  statusBadge: {
    padding: '4px 12px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: 'bold',
    color: '#fff'
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px'
  },
  metric: {
    background: 'rgba(0,0,0,0.3)',
    borderRadius: '8px',
    padding: '10px',
    textAlign: 'center'
  },
  metricLabel: {
    display: 'block',
    fontSize: '11px',
    color: '#aaa',
    marginBottom: '5px'
  },
  metricValue: {
    display: 'block',
    fontSize: '18px',
    fontWeight: 'bold'
  },
  metricValueSmall: {
    display: 'block',
    fontSize: '12px'
  },
  loading: {
    textAlign: 'center',
    padding: '40px',
    color: '#aaa'
  },
  alertsContainer: {
    background: 'rgba(0,0,0,0.3)',
    borderRadius: '12px',
    padding: '15px',
    marginBottom: '30px',
    maxHeight: '300px',
    overflowY: 'auto'
  },
  alertItem: {
    display: 'flex',
    gap: '15px',
    padding: '12px',
    background: 'rgba(220,53,69,0.1)',
    borderRadius: '8px',
    marginBottom: '10px',
    borderLeft: '3px solid #dc3545'
  },
  alertIcon: {
    fontSize: '24px'
  },
  alertContent: {
    flex: 1
  },
  alertTitle: {
    fontWeight: 'bold',
    marginBottom: '5px'
  },
  alertMeta: {
    fontSize: '11px',
    color: '#aaa',
    display: 'flex',
    gap: '15px',
    flexWrap: 'wrap'
  },
  legend: {
    background: 'rgba(0,0,0,0.3)',
    borderRadius: '12px',
    padding: '15px',
    marginTop: '20px'
  },
  legendTitle: {
    fontSize: '14px',
    margin: '0 0 10px 0',
    color: '#FFAA66'
  },
  legendItems: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '15px'
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '12px'
  },
  legendColor: {
    width: '16px',
    height: '16px',
    borderRadius: '4px'
  }
};