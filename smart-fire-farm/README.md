# 🌾 Smart Fire Farm - IoT Fire Detection System

Complete IoT Fire Detection System with 3D Farm Visualization Dashboard

## Features

✅ **Real-time 3D Farm Visualization**
- Three.js 3D rendering
- Interactive farm buildings (Étable, Grange 1, Grange 2)
- Color-coded danger levels

✅ **MQTT Integration**
- Receives data from Wokwi sensors
- Real-time data streaming
- Support for temperature, smoke, and status sensors

✅ **Intelligent Risk Scoring**
- Automatic risk calculation (0-10 scale)
- Multi-sensor correlation
- Alert generation based on thresholds

✅ **Professional Dashboard**
- Real-time metrics display
- Zone status monitoring
- Active alert panel
- Risk scale legend

## Project Structure

```
smart-fire-farm/
├── backend/
│   └── server.js              # Node.js Express + MQTT server
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Farm3D.jsx     # 3D visualization
│   │   │   ├── Dashboard.jsx  # Info panel
│   │   │   └── Dashboard.css  # Styling
│   │   ├── App.jsx            # Main component
│   │   ├── index.jsx          # React root
│   │   └── index.css          # Global styles
│   ├── index.html             # HTML entry
│   ├── package.json
│   └── vite.config.js
├── package.json               # Root package
├── .env.example              # Environment template
└── README.md                 # This file
```

## Prerequisites

- Node.js 16+
- MQTT Broker (Mosquitto)
- Wokwi IoT simulator (optional for testing)

## Installation

### 1. Install MQTT Broker

#### macOS:
```bash
brew install mosquitto
brew services start mosquitto
```

#### Ubuntu/Debian:
```bash
sudo apt-get install mosquitto
sudo systemctl start mosquitto
```

#### Windows:
Download from https://mosquitto.org/download/

### 2. Clone & Setup Project

```bash
# Extract the project
unzip smart-fire-farm.zip
cd smart-fire-farm

# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 3. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit .env if needed (default values work for local setup)
```

## Running the Application

### Option A: Run Separate Terminals

**Terminal 1 - Backend:**
```bash
npm run backend
# Output: Server running on http://localhost:3000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
# Output: VITE v4.2.0 ready in 456 ms
# http://localhost:5173/
```

### Option B: Run Together

```bash
npm run dev
# Runs both backend and frontend simultaneously
```

## API Endpoints

### Get Farm Status
```bash
GET http://localhost:3000/api/farm/status
# Response: Complete farm data including all zones
```

### Get Specific Zone
```bash
GET http://localhost:3000/api/farm/zone/etable
# Response: Étable zone data
```

### Send Wokwi Data (HTTP)
```bash
POST http://localhost:3000/api/wokwi/readings
Content-Type: application/json

{
  "zone": "etable",
  "temperature": 25.5,
  "smoke": 150,
  "status": "NORMAL",
  "type": "livestock"
}
```

### Get All Alerts
```bash
GET http://localhost:3000/api/alerts
# Response: Array of active alerts
```

## MQTT Integration with Wokwi

### 1. Configure Wokwi MQTT

In your Wokwi simulation, configure MQTT output:

```json
{
  "zone": "etable",
  "type": "livestock",
  "temperature": -4.90,
  "smoke": 3844,
  "status": "INCENDIE",
  "timestamp": 56
}
```

**Publish to topics:**
- `etable`
- `grange1`
- `grange2`

### 2. Verify Connection

```bash
# Subscribe to MQTT topics (in another terminal)
mosquitto_sub -t "etable"
mosquitto_sub -t "grange1"
mosquitto_sub -t "grange2"

# You should see messages arriving every 2 seconds
```

### 3. Monitor Backend Logs

```bash
# Watch backend logs for incoming data
npm run backend
# Look for: "📨 Received from etable: {...}"
```

## Dashboard Usage

### 3D Visualization
- **Left side**: Interactive 3D farm with rotating buildings
- **Colors indicate risk level**:
  - 🟢 Green: Normal (0-2)
  - 🔵 Light Blue: Low (2-4)
  - 🟡 Yellow: Medium (4-6)
  - 🟠 Orange: High (6-8)
  - 🔴 Red: Critical (8-10)

### Information Panel (Right side)
- **Zone Cards**: Real-time metrics for each farm building
- **Risk Score**: 0-10 scale calculation
- **Alerts Panel**: All active alerts with timestamps
- **Legend**: Risk scale reference

### Risk Scoring Algorithm

```
Risk Score = Status Score + Temperature Score + Smoke Score

Status Scoring:
- INCENDIE: +9.0
- ALERTE: +6.0
- ANOMALY: +4.0
- NORMAL: +0

Temperature Scoring:
- > 65°C: +1-2 (fire risk)
- < -20°C: +1.5 (sensor error)
- Normal: +0

Smoke Scoring:
- > 1000 ppm: +1-3 (critical)
- > 500 ppm: +2 (high)
- > 200 ppm: +1 (medium)
- Normal: +0

Final Score: Min(Total, 10)
```

## Alert Types

| Type | Severity | Trigger | Action |
|------|----------|---------|--------|
| FIRE_DETECTED | CRITICAL | Risk Score ≥ 8 | Evacuate immediately |
| HIGH_RISK | HIGH | Risk Score ≥ 6 | Check equipment |
| ANOMALY_DETECTED | MEDIUM | Risk Score ≥ 4 | Monitor closely |
| SENSOR_ERROR | LOW | Temp < -30°C | Verify sensors |
| INCONSISTENT_DATA | MEDIUM | High smoke + low temp | Check readings |

## Testing with Mock Data

### Send Test Data via HTTP

```bash
# Critical alert (Red)
curl -X POST http://localhost:3000/api/wokwi/readings \
  -H "Content-Type: application/json" \
  -d '{
    "zone": "etable",
    "temperature": 90,
    "smoke": 2000,
    "status": "INCENDIE"
  }'

# Medium alert (Yellow)
curl -X POST http://localhost:3000/api/wokwi/readings \
  -H "Content-Type: application/json" \
  -d '{
    "zone": "grange1",
    "temperature": 35,
    "smoke": 300,
    "status": "ANOMALY"
  }'

# Normal (Green)
curl -X POST http://localhost:3000/api/wokwi/readings \
  -H "Content-Type: application/json" \
  -d '{
    "zone": "grange2",
    "temperature": 20,
    "smoke": 50,
    "status": "NORMAL"
  }'
```

## Troubleshooting

### "Cannot connect to MQTT broker"
```bash
# Check if Mosquitto is running
brew services list

# If not running, start it
brew services start mosquitto

# Verify connection
mosquitto_pub -t "test" -m "hello"
mosquitto_sub -t "test"  # Should receive "hello"
```

### "Frontend won't load"
```bash
# Check if port 5173 is available
lsof -i :5173

# If in use, kill process or use different port
kill -9 <PID>

# Restart frontend
cd frontend
npm run dev
```

### "Backend not receiving MQTT data"
```bash
# Check backend logs
npm run backend

# Verify Wokwi is publishing to correct topics
mosquitto_sub -v -t "#"  # Subscribe to all topics

# If no messages appear, check Wokwi MQTT configuration
```

### "3D model not displaying"
```bash
# Clear browser cache
# Hard refresh: Cmd+Shift+R (Mac) or Ctrl+Shift+R (Windows/Linux)

# Check console for errors
# Open DevTools: F12 or Cmd+Option+I
```

## Performance Tips

1. **Limit MQTT frequency**: Send data every 2-5 seconds, not every second
2. **Close unused tabs**: 3D rendering is GPU intensive
3. **Use Chrome/Edge**: Better WebGL support than Firefox
4. **Monitor RAM**: Keep backend and frontend process visible

## Docker Deployment (Optional)

```bash
# Build Docker image
docker build -t smart-fire-farm .

# Run container
docker run -p 3000:3000 -p 5173:5173 smart-fire-farm
```

## Production Deployment

For production, consider:

1. **Environment variables**: Use .env for secrets
2. **Database**: Add MongoDB for historical data
3. **Authentication**: Implement user login/permissions
4. **HTTPS**: Use SSL certificates
5. **Monitoring**: Add error tracking (Sentry)
6. **Logging**: Centralized logging service
7. **Auto-restart**: Use PM2 or systemd

## Contributing

```bash
# Create feature branch
git checkout -b feature/your-feature

# Make changes and commit
git commit -am "Add feature"

# Push and create pull request
git push origin feature/your-feature
```

## License

MIT License - Feel free to use for commercial projects

## Support

For issues or questions:
1. Check Troubleshooting section above
2. Review backend logs: `npm run backend`
3. Check frontend console: F12 → Console tab
4. Verify MQTT connectivity: `mosquitto_sub -v -t "#"`

## Version History

- **v1.0.0** (May 2026): Initial release
  - 3D farm visualization
  - MQTT integration
  - Real-time dashboard
  - Risk scoring algorithm

---

**🔥 Smart Fire Farm - Protecting Farms from Fire Risks**

Built with ❤️ for agricultural safety
