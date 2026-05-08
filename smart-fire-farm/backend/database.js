const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'smartfire.db'));

// Création des tables
db.serialize(() => {
  // Table des clients
  db.run(`
    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_name TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      address TEXT,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Table des zones (chaque zone appartient à un client)
  db.run(`
    CREATE TABLE IF NOT EXISTS zones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      zone_name TEXT NOT NULL,
      zone_type TEXT DEFAULT 'storage',
      mqtt_topic TEXT NOT NULL,
      position_x REAL DEFAULT 0,
      position_z REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (client_id) REFERENCES clients(id)
    )
  `);

  // Table des alertes (historique)
  db.run(`
    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      zone_id INTEGER NOT NULL,
      severity TEXT NOT NULL,
      message TEXT NOT NULL,
      temperature REAL,
      smoke INTEGER,
      status TEXT,
      is_sent BOOLEAN DEFAULT 0,
      sent_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (client_id) REFERENCES clients(id),
      FOREIGN KEY (zone_id) REFERENCES zones(id)
    )
  `);

  // Table des logs MQTT
  db.run(`
    CREATE TABLE IF NOT EXISTS sensor_data (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      zone_id INTEGER NOT NULL,
      temperature REAL,
      smoke INTEGER,
      status TEXT,
      risk_score REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Insertion d'un client de démonstration
  db.get("SELECT * FROM clients WHERE email = 'client@ferme1.com'", (err, row) => {
    if (!row) {
      db.run(`
        INSERT INTO clients (company_name, owner_name, email, phone, address, password)
        VALUES (?, ?, ?, ?, ?, ?)
      `, ['Ferme Durand', 'Jean Durand', 'client@ferme1.com', '+33612345678', '123 rue de la Ferme, 75000 Paris', 'client123']);
      
      db.run(`
        INSERT INTO clients (company_name, owner_name, email, phone, address, password)
        VALUES (?, ?, ?, ?, ?, ?)
      `, ['Ferme Martin', 'Pierre Martin', 'client@ferme2.com', '+33687654321', '456 chemin des Champs, 69000 Lyon', 'client123']);
    }
  });
});

module.exports = db;