#!/bin/bash
echo "🚀 Installing Smart Fire Farm..."
npm run install-all
echo "✅ Installation complete!"
echo ""
echo "📖 Next steps:"
echo "1. Start MQTT: brew services start mosquitto"
echo "2. Run backend: npm run backend"
echo "3. Run frontend: cd frontend && npm run dev"
echo "4. Open http://localhost:5173"
