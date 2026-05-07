/**
 * Smart Fire Farm - Backend Server (CORRIGÉ)
 */

const express = require('express');
const cors = require('cors');
const mqtt = require('mqtt');
const { createServer } = require('http');
const { Server: SocketIOServer } = require('socket.io');
require('dotenv').config();

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

app.use(cors());
app.use(express.json());

// ===== FARM DATA - INITIALISATION COULEUR VERTE =====
const farmData = {
  zones: {
    etable: { 
      id: 'etable', 
      name: "🐄 Étable", 
      color: "#90EE90",  // VERT par défaut
      temperature: null, 
      smoke: null, 
      status: "NORMAL", 
      riskScore: 0, 
      lastUpdate: null 
    },
    grange1: { 
      id: 'grange1', 
      name: "🌾 Grange 1", 
      color: "#90EE90",  // VERT par défaut
      temperature: null, 
      smoke: null, 
      status: "NORMAL", 
      riskScore: 0, 
      lastUpdate: null 
    },
    grange2: { 
      id: 'grange2', 
      name: "🚜 Grange 2", 
      color: "#90EE90",  // VERT par défaut
      temperature: null, 
      smoke: null, 
      status: "NORMAL", 
      riskScore: 0, 
      lastUpdate: null 
    }
  }
};

let alertHistory = [];

// ===== MQTT CONNECTION =====
console.log('🔌 Connecting to MQTT broker...');

const mqttClient = mqtt.connect('mqtt://broker.hivemq.com:1883', {
  clientId: 'smartfire-' + Math.random().toString(16).substr(2, 8),
  reconnectPeriod: 5000
});

mqttClient.on('connect', () => {
  console.log('✅ Connected to broker.hivemq.com:1883');
  mqttClient.subscribe('ferme/+/data', (err) => {
    if (!err) console.log('✅ Subscribed to ferme/+/data');
  });
});

// 🔧 FONCTION POUR CALCULER LA COULEUR SELON LE STATUT
function getZoneColor(status, temperature, smoke) {
  // PRIORITÉ INCENDIE
  if (status === "INCENDIE") {
    return "#FF0000";  // ROUGE
  }
  
  // RISQUE ÉLEVÉ
  if (temperature > 60 || smoke > 2500) {
    return "#FF0000";  // ROUGE
  }
  
  // RISQUE MOYEN
  if (temperature > 40 || smoke > 1500) {
    return "#FFA500";  // ORANGE
  }
  
  // ATTENTION
  if (temperature > 30 || smoke > 800) {
    return "#FFFF00";  // JAUNE
  }
  
  // SURVEILLANCE
  if (temperature > 25 || smoke > 400) {
    return "#87CEEB";  // BLEU CLAIR
  }
  
  // NORMAL
  return "#90EE90";  // VERT
}

// 🔧 FONCTION POUR CALCULER LE RISK SCORE
function calculateRiskScore(status, temperature, smoke) {
  if (status === "INCENDIE") return 10;
  if (temperature > 60 || smoke > 2500) return 8;
  if (temperature > 40 || smoke > 1500) return 6;
  if (temperature > 30 || smoke > 800) return 4;
  if (temperature > 25 || smoke > 400) return 2;
  return 0;
}

mqttClient.on('message', (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    console.log(`\n📨 [${topic}]`, data);
    
    const parts = topic.split('/');
    const zone = parts[1];
    
    if (zone && farmData.zones[zone]) {
      const temp = data.temperature;
      const smoke = data.smoke;
      const status = data.status || "NORMAL";
      
      // Mise à jour des données
      farmData.zones[zone].temperature = temp;
      farmData.zones[zone].smoke = smoke;
      farmData.zones[zone].status = status;
      farmData.zones[zone].lastUpdate = new Date().toISOString();
      
      // Calcul du risk score
      farmData.zones[zone].riskScore = calculateRiskScore(status, temp, smoke);
      
      // 🔴 CALCUL DE LA COULEUR (PAS ROUGE PAR DÉFAUT !)
      farmData.zones[zone].color = getZoneColor(status, temp, smoke);
      
      console.log(`🔥 ${zone} - Status: ${status} | Temp: ${temp}°C | Smoke: ${smoke} | Color: ${farmData.zones[zone].color} | Risk: ${farmData.zones[zone].riskScore}/10`);
      
      // Alerte seulement si INCENDIE
      if (status === "INCENDIE") {
        const alert = {
          id: Date.now(),
          zone: zone,
          message: `🔥 INCENDIE dans ${farmData.zones[zone].name} !`,
          temperature: temp,
          smoke: smoke,
          timestamp: new Date().toISOString()
        };
        alertHistory.unshift(alert);
        if (alertHistory.length > 10) alertHistory.pop();
        io.emit('new_alert', alert);
        console.log(`🚨 ALERTE: ${alert.message}`);
      }
      
      // Envoi au frontend
      io.emit('farmUpdate', farmData);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
});

// ===== API ROUTES =====
app.get('/api/farm/status', (req, res) => {
  res.json(farmData);
});

app.get('/api/alerts', (req, res) => {
  res.json(alertHistory);
});

app.post('/api/wokwi/readings', (req, res) => {
  const { zone, temperature, smoke, status } = req.body;
  
  if (zone && farmData.zones[zone]) {
    farmData.zones[zone].temperature = temperature;
    farmData.zones[zone].smoke = smoke;
    farmData.zones[zone].status = status || "NORMAL";
    farmData.zones[zone].lastUpdate = new Date().toISOString();
    farmData.zones[zone].riskScore = calculateRiskScore(status, temperature, smoke);
    farmData.zones[zone].color = getZoneColor(status, temperature, smoke);
    
    io.emit('farmUpdate', farmData);
    res.json({ success: true, color: farmData.zones[zone].color });
  } else {
    res.status(400).json({ error: 'Invalid zone' });
  }
});

// ===== SOCKET.IO =====
io.on('connection', (socket) => {
  console.log(`👤 Client connected: ${socket.id}`);
  socket.emit('farmUpdate', farmData);
  socket.emit('alertHistory', alertHistory);
});

// ===== START SERVER =====
const PORT = 3001;
httpServer.listen(PORT, () => {
  console.log(`\n🔥 Backend on http://localhost:${PORT}`);
  console.log(`📡 Waiting for MQTT on ferme/+/data`);
  console.log(`🎨 Default color: GREEN (not red anymore)\n`);
});