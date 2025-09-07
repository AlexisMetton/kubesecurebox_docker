import React, { useState, useEffect } from 'react';
import './Tools.css';
import './VPNStatus.css';

const VPNStatus = () => {
  const [vpnStatus, setVpnStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchVPNStatus = async () => {
    try {
      const response = await fetch('/api/vpn/status');
      if (response.ok) {
        const data = await response.json();
        setVpnStatus(data);
        setError(null);
      } else {
        setError('Impossible de récupérer le statut VPN');
      }
    } catch (err) {
      setError('Erreur de connexion au service VPN');
    } finally {
      setLoading(false);
    }
  };

  const connectVPN = async () => {
    try {
      const response = await fetch('/api/vpn/connect', { method: 'POST' });
      if (response.ok) {
        setTimeout(fetchVPNStatus, 3000); // Recharger après 3s
      }
    } catch (err) {
      setError('Erreur lors de la connexion VPN');
    }
  };

  const disconnectVPN = async () => {
    try {
      const response = await fetch('/api/vpn/disconnect', { method: 'POST' });
      if (response.ok) {
        setTimeout(fetchVPNStatus, 2000); // Recharger après 2s
      }
    } catch (err) {
      setError('Erreur lors de la déconnexion VPN');
    }
  };

  useEffect(() => {
    fetchVPNStatus();
    // Mettre à jour le statut toutes les 30 secondes
    const interval = setInterval(fetchVPNStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="result-display">
        <h3>🔒 Statut VPN</h3>
        <div className="result-content">
          <p className="vpn-loading-text">Chargement...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="result-display">
        <h3>🔒 Statut VPN</h3>
        <div className="vpn-error-display">
          <div className="vpn-error-icon">⚠️</div>
          <div className="vpn-error-text">{error}</div>
        </div>
        <div className="form-actions">
          <button onClick={fetchVPNStatus} className="submit-button">
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="result-display">
      <h3>🔒 Statut VPN</h3>
      <div className="result-content">
        <div className={`vpn-status-indicator ${vpnStatus?.connected ? 'connected' : 'disconnected'}`}>
          <span className="vpn-status-icon">
            {vpnStatus?.connected ? '🟢' : '🔴'}
          </span>
          <span className={`vpn-status-text ${vpnStatus?.connected ? 'connected' : 'disconnected'}`}>
            {vpnStatus?.connected ? 'Connecté' : 'Déconnecté'}
          </span>
        </div>

        <div className="vpn-info-grid">
          <div className="vpn-info-card">
            <div className="vpn-info-label">IP Publique</div>
            <div className="vpn-info-value">{vpnStatus?.public_ip || 'Non disponible'}</div>
          </div>
          
          <div className="vpn-info-card">
            <div className="vpn-info-label">Pays</div>
            <div className="vpn-info-value">{vpnStatus?.country || 'Non disponible'}</div>
          </div>
          
          <div className="vpn-info-card">
            <div className="vpn-info-label">Ville</div>
            <div className="vpn-info-value">{vpnStatus?.city || 'Non disponible'}</div>
          </div>
          
          <div className="vpn-info-card">
            <div className="vpn-info-label">Fournisseur</div>
            <div className="vpn-info-value small">{vpnStatus?.isp || 'Non disponible'}</div>
          </div>
          
          <div className="vpn-info-card">
            <div className="vpn-info-label">OpenVPN</div>
            <div className={`vpn-info-value ${vpnStatus?.openvpn_status ? 'success' : 'error'}`}>
              {vpnStatus?.openvpn_status ? 'Actif' : 'Inactif'}
            </div>
          </div>
          
          <div className="vpn-info-card">
            <div className="vpn-info-label">Dernière mise à jour</div>
            <div className="vpn-info-value small">
              {vpnStatus?.last_updated ? 
                new Date(vpnStatus.last_updated).toLocaleString('fr-FR') : 
                'Non disponible'
              }
            </div>
          </div>
        </div>

        <div className="vpn-action-buttons">
          {vpnStatus?.connected ? (
            <button onClick={disconnectVPN} className="vpn-disconnect-button">
              Déconnecter VPN
            </button>
          ) : (
            <button onClick={connectVPN} className="vpn-connect-button">
              Connecter VPN
            </button>
          )}
          
          <button onClick={fetchVPNStatus} className="vpn-refresh-button">
            Actualiser
          </button>
        </div>

        {!vpnStatus?.connected && (
          <div className="vpn-security-warning">
            ⚠️ <strong>Attention:</strong> Vos outils ne sont pas protégés par le VPN.
            Connectez-vous pour sécuriser vos activités.
          </div>
        )}
      </div>
    </div>
  );
};

export default VPNStatus;