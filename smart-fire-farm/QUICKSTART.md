# 🚀 QUICK START GUIDE

Get Smart Fire Farm running in 5 minutes!

## Step 1: Prerequisites (1 min)

### Install MQTT Broker

**macOS:**
```bash
brew install mosquitto && brew services start mosquitto
```

**Ubuntu/Debian:**
```bash
sudo apt-get install mosquitto && sudo systemctl start mosquitto
```

**Windows:**
Download from https://mosquitto.org/download/ and run installer

### Verify MQTT is running:
```bash
mosquitto_sub -t "test"
# In another terminal:
mosquitto_pub -t "test" -m "hello"
# You should see "hello" in first terminal
```

## Step 2: Install Project (2 min)

```bash
# Extract and enter project
unzip smart-fire-farm.zip
cd smart-fire-farm

# Install all dependencies
npm install
cd frontend && npm install && cd ..
```

## Step 3: Start Services (30 sec)

### Terminal 1 - Backend:
```bash
npm run backend
# Wait for: "📡 Server running on http://localhost:3000"
```

### Terminal 2 - Frontend:
```bash
cd frontend && npm run dev
# Wait for: "http://localhost:5173/"
```

## Step 4: Open Dashboard (30 sec)

Open browser to: **http://localhost:5173**

You should see:
- 3D farm with 3 buildings on left
- Dashboard with metrics on right
- All zones showing GREEN (normal)

## Step 5: Test with Data (1 min)

### Send test data:

```bash
# Terminal 3 - Send critical alert
curl -X POST http://localhost:3000/api/wokwi/readings \
  -H "Content-Type: application/json" \
  -d '{
    "zone": "etable",
    "temperature": 90,
    "smoke": 2000,
    "status": "INCENDIE"
  }'
```

### Expected Result:
- Étable building turns RED in 3D view
- Étable card shows Risk 9.5/10
- Alert appears in "All Active Alerts" panel
- Sound beep plays

## Done! 🎉

You now have:
- ✅ Backend receiving MQTT/HTTP data
- ✅ Real-time 3D farm visualization  
- ✅ Professional dashboard
- ✅ Alert system

## Next: Connect Wokwi

Configure your Wokwi sensors to publish to:
- Topic: `etable` (or `grange1`, `grange2`)
- MQTT Broker: `localhost:1883`

Data format:
```json
{
  "zone": "etable",
  "type": "livestock",
  "temperature": 25.5,
  "smoke": 150,
  "status": "NORMAL"
}
```

## Troubleshooting

**3D not showing?**
- Hard refresh: Cmd+Shift+R (Mac)
- Check backend is running

**MQTT not connecting?**
- Verify Mosquitto: `brew services list`
- Test: `mosquitto_sub -t "test"`

**Port already in use?**
- Backend: Change PORT in .env
- Frontend: Vite will use next available port

---

**Need help?** See README.md for detailed documentation
