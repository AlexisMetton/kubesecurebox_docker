import React, { useState } from 'react';
import './Tools.css';

const Nmap = ({ onSubmit }) => {
  const [target, setTarget] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState({});
  const [customOptions, setCustomOptions] = useState('');
  const [scanStatus, setScanStatus] = useState('idle');
  const [error, setError] = useState(null);

  // Options prédéfinies pour chaque catégorie
  const nmapOptions = {
    scanType: [
      { value: '', label: 'Aucun scan spécifique' },
      { value: '-sT', label: 'TCP Connect Scan (discret)' },
      { value: '-sS', label: 'SYN Scan (rapide, nécessite privilèges)' },
      { value: '-sU', label: 'UDP Scan' },
      { value: '-sA', label: 'ACK Scan' },
      { value: '-sW', label: 'Window Scan' },
      { value: '-sM', label: 'Maimon Scan' }
    ],
    portSelection: [
      { value: '', label: 'Ports par défaut' },
      { value: '-p-', label: 'Tous les ports (1-65535)' },
      { value: '-p 1-1000', label: 'Ports 1-1000' },
      { value: '-p 80,443,22,21,23,25,53,110,143,993,995', label: 'Ports communs' },
      { value: '-p 20-25,53,80,110-111,135,139,143,443,993,995,1723,3306,3389,5900,8080', label: 'Ports étendus' },
      { value: '-p 80,443,8080,8443', label: 'Ports web' },
      { value: '-p 22', label: 'SSH uniquement' },
      { value: '-p 21', label: 'FTP uniquement' },
      { value: '-p 445,139', label: 'SMB/Windows' },
      { value: '-p 3306,5432,1433,1521,6379', label: 'Bases de données' },
      { value: '-p 443,8443,993,995', label: 'SSL/TLS' },
      { value: '-F', label: 'Scan rapide (100 ports les plus communs)' }
    ],
    versionDetection: [
      { value: '', label: 'Pas de détection de version' },
      { value: '-sV', label: 'Détection de version (défaut)' },
      { value: '-sV --version-intensity 0', label: 'Détection légère' },
      { value: '-sV --version-intensity 5', label: 'Détection normale' },
      { value: '-sV --version-intensity 9', label: 'Détection agressive' },
      { value: '-sV --version-all', label: 'Tous les scripts de version' }
    ],
    osDetection: [
      { value: '', label: 'Pas de détection OS' },
      { value: '-O', label: 'Détection OS (défaut)' },
      { value: '-O --osscan-guess', label: 'Détection OS agressive' },
      { value: '-O --osscan-limit', label: 'Détection OS limitée' }
    ],
    scripts: [
      { value: '', label: 'Pas de scripts NSE' },
      { value: '--script default', label: 'Scripts par défaut' },
      { value: '--script vuln', label: 'Recherche de vulnérabilités' },
      { value: '--script vuln,auth,discovery', label: 'Vulnérabilités + Auth + Discovery' },
      { value: '--script http-vuln*', label: 'Vulnérabilités web' },
      { value: '--script ssl-*', label: 'Vulnérabilités SSL/TLS' },
      { value: '--script smb-vuln*', label: 'Vulnérabilités SMB/Windows' },
      { value: '--script ssh-*', label: 'Vulnérabilités SSH' },
      { value: '--script ftp-*', label: 'Vulnérabilités FTP' },
      { value: '--script db-*', label: 'Vulnérabilités bases de données' },
      { value: '--script auth', label: 'Scripts d\'authentification' },
      { value: '--script discovery', label: 'Scripts de découverte' },
      { value: '--script brute', label: 'Scripts de force brute' },
      { value: '--script broadcast', label: 'Scripts de broadcast' },
      { value: '--script safe', label: 'Scripts sûrs uniquement' },
      { value: '--script all', label: 'Tous les scripts (attention!)' }
    ],
    timing: [
      { value: '', label: 'Timing normal (T3)' },
      { value: '-T0', label: 'Paranoid (très lent)' },
      { value: '-T1', label: 'Sneaky (lent)' },
      { value: '-T2', label: 'Polite (normal-lent)' },
      { value: '-T3', label: 'Normal (défaut)' },
      { value: '-T4', label: 'Aggressive (rapide)' },
      { value: '-T5', label: 'Insane (très rapide)' }
    ],
    verbosity: [
      { value: '', label: 'Sortie normale' },
      { value: '-v', label: 'Verbose' },
      { value: '-vv', label: 'Très verbose' },
      { value: '-d', label: 'Debug' },
      { value: '-dd', label: 'Debug très détaillé' }
    ]
  };

  const handleOptionChange = (category, value) => {
    setSelectedFeatures(prev => ({
      ...prev,
      [category]: value
    }));
  };

  const generateNmapCommand = () => {
    const options = Object.values(selectedFeatures)
      .filter(value => value && value.trim() !== '')
      .join(' ');
    return `nmap ${options} ${target}`.trim();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!target.trim()) {
      setError('Veuillez saisir une cible');
      return;
    }
    
    setError(null);
    setScanStatus('starting');
    
    const options = Object.values(selectedFeatures)
      .filter(value => value && value.trim() !== '')
      .join(' ');
    const finalOptions = customOptions ? `${options} ${customOptions}`.trim() : options;
    
    onSubmit({
      target: target.trim(),
      options: finalOptions
    });
  };

  const clearAll = () => {
    setSelectedFeatures({});
    setCustomOptions('');
    setTarget('');
    setError(null);
  };

  return (
    <div className="tool-container">
      <div className="tool-header">
        <h2>Nmap - Scanner de ports</h2>
        <p>Outil de découverte de réseau et d'analyse de ports</p>
      </div>

      {/* Status display */}
      {scanStatus !== 'idle' && (
        <div className={`status-display ${scanStatus}`}>
          <div className="status-icon">
            {scanStatus === 'starting' && '🚀'}
            {scanStatus === 'running' && '⏳'}
            {scanStatus === 'completed' && '✅'}
            {scanStatus === 'failed' && '❌'}
          </div>
          <div className="status-text">
            {scanStatus === 'starting' && 'Démarrage du scan...'}
            {scanStatus === 'running' && 'Scan en cours...'}
            {scanStatus === 'completed' && 'Scan terminé avec succès'}
            {scanStatus === 'failed' && 'Échec du scan'}
          </div>
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="error-display">
          <div className="error-icon">⚠️</div>
          <div className="error-text">{error}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="tool-form">
        {/* Cible */}
        <div className="form-group">
          <label htmlFor="target">Cible <span className="required">*</span></label>
          <input
            type="text"
            id="target"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="IP, domaine ou plage (ex: 192.168.1.1, example.com, 192.168.1.0/24)"
            required
            className="form-input"
          />
          <small className="help-text">
            Saisissez l'adresse IP, le domaine ou la plage d'adresses à scanner
          </small>
        </div>

        {/* Options prédéfinies */}
        <div className="options-section">
          <div className="options-header">
            <h4>Options de configuration</h4>
            <button type="button" onClick={clearAll} className="clear-button">
              Effacer tout
            </button>
          </div>
          
          <div className="options-grid">
            {/* Type de scan */}
            <div className="option-group">
              <label htmlFor="scanType">Type de scan</label>
              <select
                id="scanType"
                value={selectedFeatures.scanType || ''}
                onChange={(e) => handleOptionChange('scanType', e.target.value)}
                className="form-select"
              >
                {nmapOptions.scanType.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Sélection de ports */}
            <div className="option-group">
              <label htmlFor="portSelection">Sélection de ports</label>
              <select
                id="portSelection"
                value={selectedFeatures.portSelection || ''}
                onChange={(e) => handleOptionChange('portSelection', e.target.value)}
                className="form-select"
              >
                {nmapOptions.portSelection.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Détection de version */}
            <div className="option-group">
              <label htmlFor="versionDetection">Détection de version</label>
              <select
                id="versionDetection"
                value={selectedFeatures.versionDetection || ''}
                onChange={(e) => handleOptionChange('versionDetection', e.target.value)}
                className="form-select"
              >
                {nmapOptions.versionDetection.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Détection OS */}
            <div className="option-group">
              <label htmlFor="osDetection">Détection OS</label>
              <select
                id="osDetection"
                value={selectedFeatures.osDetection || ''}
                onChange={(e) => handleOptionChange('osDetection', e.target.value)}
                className="form-select"
              >
                {nmapOptions.osDetection.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Scripts NSE */}
            <div className="option-group">
              <label htmlFor="scripts">Scripts NSE</label>
              <select
                id="scripts"
                value={selectedFeatures.scripts || ''}
                onChange={(e) => handleOptionChange('scripts', e.target.value)}
                className="form-select"
              >
                {nmapOptions.scripts.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Timing */}
            <div className="option-group">
              <label htmlFor="timing">Timing</label>
              <select
                id="timing"
                value={selectedFeatures.timing || ''}
                onChange={(e) => handleOptionChange('timing', e.target.value)}
                className="form-select"
              >
                {nmapOptions.timing.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Verbosité */}
            <div className="option-group">
              <label htmlFor="verbosity">Verbosité</label>
              <select
                id="verbosity"
                value={selectedFeatures.verbosity || ''}
                onChange={(e) => handleOptionChange('verbosity', e.target.value)}
                className="form-select"
              >
                {nmapOptions.verbosity.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Options personnalisées */}
        <div className="form-group">
          <label htmlFor="customOptions">Options personnalisées supplémentaires</label>
          <input
            type="text"
            id="customOptions"
            value={customOptions}
            onChange={(e) => setCustomOptions(e.target.value)}
            placeholder="Options Nmap supplémentaires (ex: --max-retries 3, --host-timeout 30m)"
            className="form-input"
          />
          <small className="help-text">
            Ajoutez ici des options spécifiques non disponibles dans les menus déroulants
          </small>
        </div>

        {/* Prévisualisation de la commande */}
        <div className="command-preview">
          <h4>Commande générée :</h4>
          <code>{generateNmapCommand()}</code>
        </div>

        {/* Boutons */}
        <div className="form-actions">
          <button 
            type="submit" 
            disabled={scanStatus === 'starting' || scanStatus === 'running' || !target}
            className="submit-button"
          >
            {scanStatus === 'starting' || scanStatus === 'running' ? 'Exécution...' : 'Lancer le scan'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Nmap; 