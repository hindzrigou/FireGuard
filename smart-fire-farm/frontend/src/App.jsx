import React, { useState } from 'react';
import MainDashboard from './pages/MainDashboard';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loginError, setLoginError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (email, password, roleType) => {
    setIsLoading(true);
    setLoginError('');
    
    try {
      const response = await fetch('http://localhost:3001/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role: roleType })
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        setUser(data.client || { company_name: 'Administrateur', role: data.role });
        setIsAuthenticated(true);
      } else {
        setLoginError(data.error || 'Identifiants invalides');
      }
    } catch (error) {
      setLoginError('Impossible de contacter le serveur');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUser(null);
  };

  if (!isAuthenticated) {
    return (
      <div style={styles.loginContainer}>
        <div style={styles.loginCard}>
          <div style={styles.loginHeader}>
            <div style={styles.fireIcon}>🔥</div>
            <h1 style={styles.loginTitle}>Smart Fire Guardian</h1>
            <p style={styles.loginSubtitle}>Plateforme IoT de détection incendie</p>
          </div>
          
          {loginError && (
            <div style={styles.errorMessage}>⚠️ {loginError}</div>
          )}
          
          <div style={styles.loginButtons}>
            <button 
              style={styles.btnAdmin} 
              onClick={() => handleLogin('admin@smartfire.com', 'admin123', 'admin')}
              disabled={isLoading}
            >
              {isLoading ? 'Connexion...' : '🔐 Admin'}
            </button>
            
            <button 
              style={styles.btnClient} 
              onClick={() => handleLogin('client@ferme1.com', 'client123', 'client')}
              disabled={isLoading}
            >
              {isLoading ? 'Connexion...' : '👨‍🌾 Ferme Durand'}
            </button>
            
            <button 
              style={styles.btnClient2} 
              onClick={() => handleLogin('client@ferme2.com', 'client123', 'client')}
              disabled={isLoading}
            >
              {isLoading ? 'Connexion...' : '👨‍🌾 Ferme Martin'}
            </button>
          </div>
          
          <div style={styles.loginFooter}>
            <p>Admin: admin@smartfire.com / admin123</p>
            <p>Client: client@ferme1.com / client123</p>
          </div>
        </div>
      </div>
    );
  }

  return <MainDashboard user={user} onLogout={handleLogout} />;
}

const styles = {
  loginContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0a0a2a 0%, #1a1a3e 100%)',
    fontFamily: 'Segoe UI, sans-serif'
  },
  loginCard: {
    background: 'rgba(255,255,255,0.1)',
    backdropFilter: 'blur(10px)',
    borderRadius: '20px',
    padding: '40px',
    width: '380px',
    textAlign: 'center',
    boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
  },
  loginHeader: {
    marginBottom: '30px'
  },
  fireIcon: {
    fontSize: '50px',
    marginBottom: '10px'
  },
  loginTitle: {
    fontSize: '24px',
    color: '#FF6600',
    margin: 0
  },
  loginSubtitle: {
    fontSize: '13px',
    color: '#aaa',
    marginTop: '5px'
  },
  errorMessage: {
    background: 'rgba(220,53,69,0.2)',
    border: '1px solid #dc3545',
    color: '#ff8888',
    padding: '10px',
    borderRadius: '8px',
    marginBottom: '20px',
    fontSize: '13px'
  },
  loginButtons: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginBottom: '20px'
  },
  btnAdmin: {
    background: '#FF6600',
    color: 'white',
    border: 'none',
    padding: '12px',
    borderRadius: '8px',
    fontSize: '16px',
    cursor: 'pointer'
  },
  btnClient: {
    background: '#4CAF50',
    color: 'white',
    border: 'none',
    padding: '12px',
    borderRadius: '8px',
    fontSize: '16px',
    cursor: 'pointer'
  },
  btnClient2: {
    background: '#2196F3',
    color: 'white',
    border: 'none',
    padding: '12px',
    borderRadius: '8px',
    fontSize: '16px',
    cursor: 'pointer'
  },
  loginFooter: {
    borderTop: '1px solid rgba(255,255,255,0.1)',
    paddingTop: '15px',
    fontSize: '11px',
    color: '#888'
  }
};

export default App;