import React, { useState } from 'react';
import './Tools.css';

const Aircrack = ({ onSubmit }) => {
  const [command, setCommand] = useState('');
  const [wifiInterface, setWifiInterface] = useState('');
  const [target, setTarget] = useState('');
  const [wordlist, setWordlist] = useState('');
  const [captureFile, setCaptureFile] = useState('');
  const [options, setOptions] = useState('');
  const [error, setError] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!command.trim()) {
      setError('La commande est requise');
      return;
    }
    
    setError(null);
    
    const aircrackData = {
      command: command.trim(),
      interface: wifiInterface.trim() || undefined,
      target: target.trim() || undefined,
      wordlist: wordlist.trim() || undefined
    };
    
    onSubmit(aircrackData);
  };

  const generateAircrackCommand = () => {
    let generatedCommand = command.trim();
    
    if (wifiInterface.trim()) {
      generatedCommand = generatedCommand.replace(/\b(wlan\d+|mon\d+)\b/g, wifiInterface.trim());
    }
    
    if (target.trim()) {
      generatedCommand = generatedCommand.replace(/\b([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})\b/g, target.trim());
    }
    
    if (wordlist.trim()) {
      // Si c'est une commande aircrack-ng, ajouter la wordlist
      if (generatedCommand.includes('aircrack-ng')) {
        generatedCommand += ` -w ${wordlist.trim()}`;
      }
    }
    
    return generatedCommand || 'Commande à définir';
  };

  const clearForm = () => {
    setCommand('');
    setWifiInterface('');
    setTarget('');
    setWordlist('');
    setCaptureFile('');
    setOptions('');
    setError(null);
  };

  const commonInterfaces = [
    'wlan0',
    'wlan1',
    'wlan2',
    'mon0',
    'mon1'
  ];

  const commonWordlists = [
    '/usr/share/wordlists/rockyou.txt',
    '/usr/share/wordlists/fasttrack.txt',
    '/usr/share/wordlists/aircrack-ng/test-pw.txt'
  ];

  return (
    <div className="tool-container">
      <div className="tool-header">
        <h2>📡 Aircrack-ng - Audit WiFi</h2>
        <p>Suite d'outils pour l'audit de sécurité des réseaux WiFi</p>
      </div>

      {error && (
        <div className="error-display">
          <div className="error-icon">⚠️</div>
          <div className="error-text">{error}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="tool-form">
        <div className="options-section">
          <div className="options-header">
            <h4>Configuration de base</h4>
            <button type="button" onClick={clearForm} className="clear-button">
              Effacer tout
            </button>
          </div>
          
          <div className="options-grid">
            <div className="option-group">
              <label htmlFor="command">Commande Aircrack-ng <span className="required">*</span></label>
              <input
                type="text"
                id="command"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                placeholder="airodump-ng -w capture --bssid 00:11:22:33:44:55 wlan0"
                required
                className="form-input"
              />
              <small className="help-text">
                Commande Aircrack-ng complète à exécuter
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="interface">Interface WiFi</label>
              <select
                id="interface"
                value={wifiInterface}
                onChange={(e) => setWifiInterface(e.target.value)}
                className="form-select"
              >
                <option value="">Sélectionner une interface</option>
                {commonInterfaces.map(iface => (
                  <option key={iface} value={iface}>
                    {iface}
                  </option>
                ))}
              </select>
              <small className="help-text">
                Interface WiFi à utiliser
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="target">BSSID cible</label>
              <input
                type="text"
                id="target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="00:11:22:33:44:55"
                className="form-input"
              />
              <small className="help-text">
                Adresse MAC du point d'accès cible
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="wordlist">Fichier wordlist</label>
              <input
                type="text"
                id="wordlist"
                value={wordlist}
                onChange={(e) => setWordlist(e.target.value)}
                placeholder="/usr/share/wordlists/rockyou.txt"
                className="form-input"
              />
              <small className="help-text">
                Chemin vers le fichier wordlist pour le crackage
              </small>
            </div>
          </div>
        </div>

        <div className="options-section">
          <div className="options-header">
            <h4>Actions rapides</h4>
          </div>
          
          <div className="options-grid">
            <div className="option-group">
              <label>Interfaces communes</label>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setWifiInterface('wlan0')}
                  className="clear-button"
                  style={{ fontSize: '12px', padding: '8px 12px' }}
                >
                  wlan0
                </button>
                <button
                  type="button"
                  onClick={() => setWifiInterface('mon0')}
                  className="clear-button"
                  style={{ fontSize: '12px', padding: '8px 12px' }}
                >
                  mon0
                </button>
              </div>
              <small className="help-text">
                Cliquez pour sélectionner rapidement une interface
              </small>
            </div>

            <div className="option-group">
              <label>Wordlists communes</label>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setWordlist('/usr/share/wordlists/rockyou.txt')}
                  className="clear-button"
                  style={{ fontSize: '12px', padding: '8px 12px' }}
                >
                  RockYou
                </button>
                <button
                  type="button"
                  onClick={() => setWordlist('/usr/share/wordlists/fasttrack.txt')}
                  className="clear-button"
                  style={{ fontSize: '12px', padding: '8px 12px' }}
                >
                  FastTrack
                </button>
              </div>
              <small className="help-text">
                Cliquez pour sélectionner rapidement une wordlist
              </small>
            </div>
          </div>
        </div>

        {/* Prévisualisation de la commande */}
        <div className="command-preview">
          <h4>Commande générée :</h4>
          <code>{generateAircrackCommand()}</code>
        </div>

        <div className="form-actions">
          <button
            type="submit"
            disabled={!command.trim()}
            className="submit-button"
          >
            Exécuter la commande
          </button>
        </div>
      </form>

      <div className="result-display">
        <h3>💡 Informations</h3>
        <div className="result-content">
          <ul style={{ color: '#ecf0f1', margin: 0, paddingLeft: '20px' }}>
            <li>Assurez-vous que votre interface WiFi supporte le mode monitor</li>
            <li>Utilisez <code>airmon-ng start wlan0</code> pour activer le mode monitor</li>
            <li>Les captures sont sauvegardées dans le répertoire /app/results</li>
            <li>Le crackage WPA/WPA2 peut prendre beaucoup de temps</li>
            <li>Respectez les lois locales sur l'audit WiFi</li>
          </ul>
        </div>
      </div>

      <div className="result-display">
        <h3>⚠️ Avertissement légal</h3>
        <div className="result-content">
          <p style={{ color: '#ecf0f1', margin: 0 }}>
            L'utilisation d'Aircrack-ng doit être effectuée uniquement sur vos propres réseaux 
            ou avec une autorisation explicite. L'audit non autorisé de réseaux WiFi est illégal 
            dans de nombreux pays.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Aircrack; 