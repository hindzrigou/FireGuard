const express = require('express');
const cors = require('cors');
const mqtt = require('mqtt');
const { createServer } = require('http');
const { Server: SocketIOServer } = require('socket.io');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

app.use(cors());
app.use(express.json());

// ===== CONFIGURATION EMAIL =====
const emailTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

emailTransporter.verify((error, success) => {
  if (error) {
    console.error('❌ Erreur configuration email:', error.message);
  } else {
    console.log('✅ Email service prêt (Gmail)');
  }
});

// ===== FAUSSE BASE DE DONNÉES CLIENTS (pour test) =====
const clients = {
  'admin@smartfire.com': {
    id: 0,
    email: 'admin@smartfire.com',
    password: 'admin123',
    name: 'Administrateur',
    role: 'admin'
  },
  'client@ferme1.com': {
    id: 1,
    email: 'client@ferme1.com',
    password: 'client123',
    name: 'Ferme Durand',
    role: 'client',
    phone: '+33612345678'
  },
  'client@ferme2.com': {
    id: 2,
    email: 'client@ferme2.com',
    password: 'client123',
    name: 'Ferme Martin',
    role: 'client',
    phone: '+33687654321'
  }
};

// ===== FARM DATA STORAGE =====
const farmData = {
  zones: {
    etable: { 
      id: 'etable', 
      name: "🐄 Étable", 
      color: "#4CAF50", 
      temperature: null, 
      smoke: null, 
      status: "NORMAL", 
      riskScore: 0, 
      lastUpdate: null,
      clientId: 1,
      clientEmail: 'client@ferme1.com',
      clientName: 'Ferme Durand'
    },
    grange1: { 
      id: 'grange1', 
      name: "🌾 Grange 1", 
      color: "#4CAF50", 
      temperature: null, 
      smoke: null, 
      status: "NORMAL", 
      riskScore: 0, 
      lastUpdate: null,
      clientId: 1,
      clientEmail: 'client@ferme1.com',
      clientName: 'Ferme Durand'
    },
    grange2: { 
      id: 'grange2', 
      name: "🚜 Grange 2", 
      color: "#4CAF50", 
      temperature: null, 
      smoke: null, 
      status: "NORMAL", 
      riskScore: 0, 
      lastUpdate: null,
      clientId: 1,
      clientEmail: 'client@ferme1.com',
      clientName: 'Ferme Durand'
    }
  }
};

let alertHistory = [];
let lastAlertSent = {};

// ===== ROUTE D'AUTHENTIFICATION (AJOUTÉE) =====
app.post('/api/auth/login', (req, res) => {
  const { email, password, role } = req.body;
  
  console.log(`🔐 Tentative de connexion: ${email} (${role})`);
  
  // Vérifier admin
  if (role === 'admin') {
    if (email === 'admin@smartfire.com' && password === 'admin123') {
      console.log('✅ Admin connecté');
      return res.json({
        success: true,
        token: 'fake-jwt-token-admin',
        role: 'admin'
      });
    }
  }
  
  // Vérifier client
  if (role === 'client') {
    const client = clients[email];
    if (client && client.password === password && client.role === 'client') {
      console.log(`✅ Client connecté: ${client.name}`);
      return res.json({
        success: true,
        token: 'fake-jwt-token-client',
        role: 'client',
        client: {
          id: client.id,
          company_name: client.name,
          email: client.email
        }
      });
    }
  }
  
  console.log('❌ Échec authentification');
  res.status(401).json({ 
    success: false, 
    error: 'Identifiants invalides' 
  });
});

// ===== FONCTIONS UTILITAIRES =====
function calculateRiskScore(status, temperature, smoke) {
  if (status === "INCENDIE") return 10;
  if (temperature > 60 || smoke > 2500) return 8;
  if (temperature > 40 || smoke > 1500) return 6;
  if (temperature > 30 || smoke > 800) return 4;
  if (temperature > 25 || smoke > 400) return 2;
  return 0;
}

function getZoneColor(status, temperature, smoke) {
  if (status === "INCENDIE") return "#FF0000";
  if (temperature > 60 || smoke > 2500) return "#FF0000";
  if (temperature > 40 || smoke > 1500) return "#FF6600";
  if (temperature > 30 || smoke > 800) return "#FFCC00";
  if (temperature > 25 || smoke > 400) return "#44AAFF";
  return "#4CAF50";
}

async function sendFireAlertEmail(clientEmail, clientName, zoneName, temperature, smoke, status) {
  try {
    await emailTransporter.sendMail({
      from: `"Smart Fire Guardian" <${process.env.EMAIL_USER}>`,
      to: clientEmail,
      subject: `🔥 ALERTE INCENDIE - ${clientName}`,
      html: `
        <h1>🔥 ALERTE INCENDIE !</h1>
        <p><strong>Client:</strong> ${clientName}</p>
        <p><strong>Zone:</strong> ${zoneName}</p>
        <p><strong>Température:</strong> ${temperature}°C</p>
        <p><strong>Fumée:</strong> ${smoke} ppm</p>
        <p><strong>Statut:</strong> ${status}</p>
        <p>⚠️ Vérifiez immédiatement votre installation !</p>
      `
    });
    console.log(`📧 Email envoyé à ${clientEmail}`);
  } catch (error) {
    console.error('❌ Erreur email:', error.message);
  }
}

// ===== MQTT CONNECTION =====
console.log('🔌 Connecting to MQTT broker...');

const mqttClient = mqtt.connect('mqtt://broker.hivemq.com:1883', {
  clientId: 'smartfire-platform-' + Math.random().toString(16).substr(2, 8)
});

mqttClient.on('connect', () => {
  console.log('✅ Connected to broker.hivemq.com:1883');
  mqttClient.subscribe('ferme/+/data', (err) => {
    if (!err) console.log('✅ Subscribed to ferme/+/data');
  });
});

mqttClient.on('message', async (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    console.log(`\n📨 [${topic}]`, data);
    
    const parts = topic.split('/');
    const zone = parts[1];
    
    if (zone && farmData.zones[zone]) {
      const temp = data.temperature;
      const smoke = data.smoke;
      const status = data.status || "NORMAL";
      
      farmData.zones[zone].temperature = temp;
      farmData.zones[zone].smoke = smoke;
      farmData.zones[zone].status = status;
      farmData.zones[zone].lastUpdate = new Date().toISOString();
      farmData.zones[zone].riskScore = calculateRiskScore(status, temp, smoke);
      farmData.zones[zone].color = getZoneColor(status, temp, smoke);
      
      console.log(`🔥 ${zone} - Status: ${status} | Temp: ${temp}°C | Smoke: ${smoke} | Risk: ${farmData.zones[zone].riskScore}/10`);
      
      const isFire = status === "INCENDIE";
      const now = Date.now();
      const lastAlertKey = `${zone}`;
      
      if (isFire && (now - (lastAlertSent[lastAlertKey] || 0) > 30000)) {
        lastAlertSent[lastAlertKey] = now;
        
        const alert = {
          id: now,
          zone: zone,
          zoneName: farmData.zones[zone].name,
          message: `🔥 INCENDIE dans ${farmData.zones[zone].name} !`,
          temperature: temp,
          smoke: smoke,
          timestamp: new Date().toISOString()
        };
        
        alertHistory.unshift(alert);
        if (alertHistory.length > 20) alertHistory.pop();
        
        console.log(`🚨 ALERTE: ${alert.message}`);
        
        const clientEmail = farmData.zones[zone].clientEmail;
        const clientName = farmData.zones[zone].clientName;
        await sendFireAlertEmail(clientEmail, clientName, farmData.zones[zone].name, temp, smoke, status);
        
        io.emit('new_alert', alert);
      }
      
      io.emit('farmUpdate', farmData);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
});

// ===== API ROUTES =====
app.get('/', (req, res) => {
  res.json({ message: '🔥 Smart Fire Guardian API', status: 'running' });
});

app.get('/api/farm/status', (req, res) => {
  res.json(farmData);
});

app.get('/api/alerts', (req, res) => {
  res.json(alertHistory);
});

app.post('/api/wokwi/readings', async (req, res) => {
  const { zone, temperature, smoke, status } = req.body;
  
  if (zone && farmData.zones[zone]) {
    farmData.zones[zone].temperature = temperature;
    farmData.zones[zone].smoke = smoke;
    farmData.zones[zone].status = status || "NORMAL";
    farmData.zones[zone].lastUpdate = new Date().toISOString();
    farmData.zones[zone].riskScore = calculateRiskScore(status, temperature, smoke);
    farmData.zones[zone].color = getZoneColor(status, temperature, smoke);
    
    if (status === "INCENDIE") {
      const alert = {
        id: Date.now(),
        zone: zone,
        zoneName: farmData.zones[zone].name,
        message: `🔥 INCENDIE dans ${farmData.zones[zone].name} !`,
        temperature: temperature,
        smoke: smoke,
        timestamp: new Date().toISOString()
      };
      alertHistory.unshift(alert);
      io.emit('new_alert', alert);
      
      const clientEmail = farmData.zones[zone].clientEmail;
      const clientName = farmData.zones[zone].clientName;
      await sendFireAlertEmail(clientEmail, clientName, farmData.zones[zone].name, temperature, smoke, status);
    }
    
    io.emit('farmUpdate', farmData);
    res.json({ success: true });
  } else {
    res.status(400).json({ error: 'Zone invalide' });
  }
});

// ===== SOCKET.IO =====
io.on('connection', (socket) => {
  console.log(`👤 Client connecté: ${socket.id}`);
  socket.emit('farmUpdate', farmData);
});

// ===== START SERVER =====
const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`\n🔥 Smart Fire Guardian Backend Running on http://localhost:${PORT}`);
  console.log(`📡 MQTT Broker: broker.hivemq.com:1883`);
  console.log(`📧 Email Service: ${process.env.EMAIL_USER ? 'Configuré ✅' : 'Non configuré ❌'}`);
  console.log(`\n🎯 En attente des données sur ferme/+/data\n`);
});