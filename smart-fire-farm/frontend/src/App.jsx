import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import Farm3D from './components/Farm3D';
import Dashboard from './components/Dashboard';
import './App.css';

function App() {
  const [farmData, setFarmData] = useState({
    zones: {
      etable: { name: '🐄 Étable', temperature: null, smoke: null, status: 'NORMAL', riskScore: 0, color: '#4CAF50' },
      grange1: { name: '🌾 Grange 1', temperature: null, smoke: null, status: 'NORMAL', riskScore: 0, color: '#4CAF50' },
      grange2: { name: '🚜 Grange 2', temperature: null, smoke: null, status: 'NORMAL', riskScore: 0, color: '#4CAF50' }
    }
  });

  const [alerts, setAlerts] = useState([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // ✅ CORRECTION: Connect to port 3001 (backend), not 3000
    const socket = io('http://localhost:3001', {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    socket.on('connect', () => {
      console.log('✅ Connected to backend on port 3001');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from backend');
      setIsConnected(false);
    });

    socket.on('farmUpdate', (data) => {
      console.log('📡 Farm update received:', data);
      setFarmData(data);
      
      // Extract all alerts
      const allAlerts = [];
      Object.entries(data.zones).forEach(([zoneId, zoneData]) => {
        // Check if zone has alerts array
        if (zoneData.alerts && zoneData.alerts.length > 0) {
          zoneData.alerts.forEach(alert => {
            allAlerts.push({ zone: zoneId, zoneName: zoneData.name, ...alert });
          });
        }
        // Also check if status is INCENDIE (critical alert)
        if (zoneData.status === 'INCENDIE') {
          allAlerts.push({
            zone: zoneId,
            zoneName: zoneData.name,
            message: `🔥 INCENDIE dans ${zoneData.name}!`,
            severity: 'CRITICAL',
            timestamp: new Date().toISOString()
          });
        }
      });
      setAlerts(allAlerts);

      // Play alert sound if there are critical alerts
      const criticalAlerts = allAlerts.filter(a => a.severity === 'CRITICAL');
      if (criticalAlerts.length > 0) {
        playAlertSound();
      }
    });

    socket.on('new_alert', (alert) => {
      console.log('🚨 New alert received:', alert);
      setAlerts(prev => [alert, ...prev].slice(0, 10));
      playAlertSound();
    });

    socket.on('alertHistory', (history) => {
      console.log('📜 Alert history:', history);
      setAlerts(history);
    });

    socket.on('error', (error) => {
      console.error('❌ Socket error:', error);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const playAlertSound = () => {
    try {
      // Simple beep sound
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 1000;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch(e) {
      console.log('Audio not supported');
    }
  };

  return (
    <div className="app">
      <div className="connection-status" style={{ 
        position: 'fixed', 
        top: 10, 
        right: 10, 
        zIndex: 1000, 
        background: 'rgba(0,0,0,0.7)', 
        padding: '5px 10px', 
        borderRadius: 20,
        fontSize: 12,
        color: isConnected ? '#4CAF50' : '#FF0000'
      }}>
        {isConnected ? '● Connected' : '● Disconnected'}
      </div>
      
      <Farm3D farmData={farmData} />
      <Dashboard farmData={farmData} alerts={alerts} />
    </div>
  );
}

export default App;