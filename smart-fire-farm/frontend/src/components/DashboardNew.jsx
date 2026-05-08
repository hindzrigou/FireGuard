import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

export default function DashboardNew({ farmData, alerts, onZoneSelect, selectedZone }) {
  // ===== DONNÉES =====
  const zones = farmData?.zones || {};
  const zonesArray = Object.values(zones);
  
  // Zones en alerte (risque >= 4 ou status INCENDIE)
  const alertZones = zonesArray.filter(z => 
    z.status === "INCENDIE" || (z.riskScore || 0) >= 4
  );
  
  // Zones normales
  const normalZones = zonesArray.filter(z => 
    z.status !== "INCENDIE" && (z.riskScore || 0) < 4
  );
  
  // Statistiques
  const activeFires = zonesArray.filter(z => z.status === "INCENDIE" || (z.riskScore || 0) >= 8).length;
  
  // Données pour le graphique en camembert
  const pieData = [
    { name: 'Zones en alerte', value: alertZones.length, color: '#FF0000' },
    { name: 'Zones normales', value: normalZones.length, color: '#4CAF50' }
  ].filter(item => item.value > 0);

  const getRiskColor = (status, riskScore) => {
    if (status === "INCENDIE" || riskScore >= 8) return '#FF0000';
    if (riskScore >= 6) return '#FF6600';
    if (riskScore >= 4) return '#FFCC00';
    return '#4CAF50';
  };

  return (
    <div style={styles.container}>
      {/* En-tête */}
      <div style={styles.header}>
        <h1 style={styles.title}>🔥 Smart Fire Guardian</h1>
        <div style={styles.fireCount}>
          {activeFires > 0 ? (
            <span style={styles.fireBadge}>🔴 {activeFires} Incendie(s) actif(s)</span>
          ) : (
            <span style={styles.safeBadge}>🟢 Aucun incendie</span>
          )}
        </div>
      </div>

      {/* Camembert répartition */}
      {pieData.length > 0 && (
        <div style={styles.pieContainer}>
          <h3 style={styles.sectionTitle}>📊 État des zones</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={70}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1a1a2e', border: 'none', borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Liste des ALERTES uniquement */}
      <h3 style={styles.sectionTitle}>
        🚨 Zones en alerte {alertZones.length > 0 ? `(${alertZones.length})` : '(Aucune)'}
      </h3>
      
      <div style={styles.zonesList}>
        {alertZones.length === 0 ? (
          <div style={styles.noAlert}>
            ✅ Toutes les zones sont normales. Aucune alerte en cours.
          </div>
        ) : (
          alertZones.map((zone, idx) => {
            const zoneId = zone.id || Object.keys(zones)[idx];
            const isFire = zone.status === "INCENDIE" || zone.riskScore >= 8;
            const color = getRiskColor(zone.status, zone.riskScore);
            
            return (
              <div 
                key={zoneId || idx}
                style={{
                  ...styles.alertCard,
                  borderLeft: `5px solid ${color}`,
                  background: isFire ? 'rgba(220,53,69,0.2)' : 'rgba(255,102,0,0.15)'
                }}
                onClick={() => onZoneSelect && onZoneSelect(zoneId)}
              >
                <div style={styles.alertHeader}>
                  <span style={styles.alertIcon}>{isFire ? '🔥' : '⚠️'}</span>
                  <span style={styles.alertName}>{zone.name}</span>
                  <span style={{ ...styles.alertStatus, backgroundColor: color }}>
                    {isFire ? 'INCENDIE' : `Risque ${zone.riskScore || 0}/10`}
                  </span>
                </div>
                
                <div style={styles.alertMetrics}>
                  <div style={styles.metricItem}>
                    <span style={styles.metricLabel}>🌡️ Température</span>
                    <span style={styles.metricValue} style={{ color: zone.temperature > 50 ? '#FF5555' : '#FFAA66' }}>
                      {zone.temperature !== null ? `${zone.temperature}°C` : '---'}
                    </span>
                  </div>
                  <div style={styles.metricItem}>
                    <span style={styles.metricLabel}>💨 Fumée</span>
                    <span style={styles.metricValue} style={{ color: zone.smoke > 1000 ? '#FF5555' : '#FFAA66' }}>
                      {zone.smoke !== null ? `${zone.smoke} ppm` : '---'}
                    </span>
                  </div>
                  <div style={styles.metricItem}>
                    <span style={styles.metricLabel}>🕐 Dernière MAJ</span>
                    <span style={styles.metricValue}>
                      {zone.lastUpdate ? new Date(zone.lastUpdate).toLocaleTimeString() : '---'}
                    </span>
                  </div>
                </div>

                {isFire && (
                  <div style={styles.actionMessage}>
                    🚨 ACTION REQUISE : Évacuer la zone et contacter les pompiers !
                  </div>
                )}
                {!isFire && zone.riskScore >= 6 && (
                  <div style={styles.actionMessage}>
                    ⚠️ Surveillance renforcée requise dans cette zone.
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Dernière alerte récapitulative */}
      {alerts.length > 0 && alerts[0]?.message?.includes('INCENDIE') && (
        <div style={styles.lastAlertBar}>
          <span>🔔</span>
          <span>{alerts[0].message}</span>
          <span style={styles.lastAlertTime}>
            {new Date(alerts[0].timestamp).toLocaleTimeString()}
          </span>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '20px',
    height: '100%',
    overflowY: 'auto',
    background: 'rgba(10,10,42,0.9)',
    backdropFilter: 'blur(10px)',
    fontFamily: 'Segoe UI, sans-serif'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '25px',
    paddingBottom: '15px',
    borderBottom: '1px solid rgba(255,255,255,0.1)'
  },
  title: {
    fontSize: '20px',
    margin: 0,
    color: '#FF6600'
  },
  fireCount: {
    fontSize: '14px'
  },
  fireBadge: {
    background: '#dc3545',
    padding: '5px 12px',
    borderRadius: '20px',
    color: 'white',
    fontWeight: 'bold'
  },
  safeBadge: {
    background: '#28a745',
    padding: '5px 12px',
    borderRadius: '20px',
    color: 'white'
  },
  pieContainer: {
    background: 'rgba(30,30,50,0.6)',
    borderRadius: '12px',
    padding: '15px',
    marginBottom: '25px',
    textAlign: 'center'
  },
  sectionTitle: {
    fontSize: '16px',
    margin: '0 0 15px 0',
    color: '#FFAA66'
  },
  zonesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px',
    marginBottom: '20px'
  },
  alertCard: {
    borderRadius: '12px',
    padding: '15px',
    cursor: 'pointer',
    transition: 'transform 0.2s',
    border: '1px solid rgba(255,255,255,0.1)'
  },
  alertHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '12px',
    paddingBottom: '10px',
    borderBottom: '1px solid rgba(255,255,255,0.1)'
  },
  alertIcon: {
    fontSize: '24px'
  },
  alertName: {
    fontSize: '18px',
    fontWeight: 'bold',
    flex: 1
  },
  alertStatus: {
    padding: '4px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: 'bold',
    color: 'white'
  },
  alertMetrics: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '15px',
    marginBottom: '10px'
  },
  metricItem: {
    textAlign: 'center'
  },
  metricLabel: {
    display: 'block',
    fontSize: '11px',
    color: '#aaa',
    marginBottom: '4px'
  },
  metricValue: {
    display: 'block',
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#fff'
  },
  actionMessage: {
    marginTop: '10px',
    padding: '8px',
    background: 'rgba(0,0,0,0.3)',
    borderRadius: '6px',
    fontSize: '12px',
    textAlign: 'center',
    color: '#FFAA66'
  },
  noAlert: {
    textAlign: 'center',
    padding: '30px',
    background: 'rgba(30,30,50,0.4)',
    borderRadius: '12px',
    color: '#aaa'
  },
  lastAlertBar: {
    marginTop: '20px',
    padding: '12px 15px',
    background: 'rgba(220,53,69,0.2)',
    border: '1px solid #dc3545',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    fontSize: '13px'
  },
  lastAlertTime: {
    marginLeft: 'auto',
    fontSize: '11px',
    color: '#aaa'
  }
};