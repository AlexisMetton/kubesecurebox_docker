import React, { useState } from 'react';
import './Tools.css';

const Hydra = ({ onSubmit }) => {
  const [target, setTarget] = useState('');
  const [service, setService] = useState('ssh');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState({});
  const [customOptions, setCustomOptions] = useState('');
  const [scanStatus, setScanStatus] = useState('idle');
  const [error, setError] = useState(null);

  // Options prédéfinies pour chaque catégorie
  const hydraOptions = {
    threads: [
      { value: '1', label: '1 thread (sécurisé)' },
      { value: '4', label: '4 threads (recommandé)' },
      { value: '8', label: '8 threads' },
      { value: '16', label: '16 threads' },
      { value: '32', label: '32 threads (rapide)' },
      { value: '64', label: '64 threads (très rapide)' }
    ],
    timeout: [
      { value: '', label: 'Pas de timeout' },
      { value: '--timeout=30', label: '30 secondes' },
      { value: '--timeout=60', label: '1 minute' },
      { value: '--timeout=300', label: '5 minutes' },
      { value: '--timeout=600', label: '10 minutes' }
    ],
    delay: [
      { value: '', label: 'Pas de délai' },
      { value: '--delay=1', label: '1 seconde' },
      { value: '--delay=2', label: '2 secondes' },
      { value: '--delay=5', label: '5 secondes' },
      { value: '--delay=10', label: '10 secondes' }
    ],
    stopOnFirst: [
      { value: '', label: 'Continuer après succès' },
      { value: '--stop-on-first', label: 'Arrêter au premier succès' }
    ],
    verbose: [
      { value: '', label: 'Mode silencieux' },
      { value: '--verbose', label: 'Mode verbeux' },
      { value: '--debug', label: 'Mode debug' }
    ],
    output: [
      { value: '', label: 'Pas de fichier de sortie' },
      { value: '--output=results.txt', label: 'Sauvegarder dans results.txt' },
      { value: '--output=hydra_results.txt', label: 'Sauvegarder dans hydra_results.txt' }
    ]
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!target.trim()) {
      setError('Veuillez saisir une cible');
      return;
    }
    
    if (!username.trim() && !password.trim()) {
      setError('Veuillez saisir au moins un nom d\'utilisateur ou un mot de passe');
      return;
    }

    setError(null);
    setScanStatus('starting');

    // Construire les options Hydra
    let options = `-t ${selectedFeatures.threads || '4'}`;
    
    // Ajouter les options sélectionnées
    Object.entries(selectedFeatures).forEach(([key, value]) => {
      if (value && key !== 'threads') {
        options += ` ${value}`;
      }
    });
    
    // Ajouter les options personnalisées
    if (customOptions.trim()) {
      options += ` ${customOptions.trim()}`;
    }

    onSubmit({
      target: target.trim(),
      service: service,
      username: username.trim() || '',
      password: password.trim() || '',
      options: options
    });
  };

  const handleFeatureChange = (category, value) => {
    setSelectedFeatures(prev => ({
      ...prev,
      [category]: value
    }));
  };

  const generateHydraCommand = () => {
    let command = `hydra -t ${selectedFeatures.threads || '4'}`;
    
    Object.entries(selectedFeatures).forEach(([key, value]) => {
      if (value && key !== 'threads') {
        command += ` ${value}`;
      }
    });
    
    if (customOptions.trim()) {
      command += ` ${customOptions.trim()}`;
    }
    
    if (username.trim()) {
      command += ` -l "${username.trim()}"`;
    }
    
    command += ` -P /usr/share/wordlists/rockyou.txt ${target.trim()} ${service}`;
    
    return command;
  };

  const clearAll = () => {
    setSelectedFeatures({});
    setCustomOptions('');
    setTarget('');
    setUsername('');
    setPassword('');
    setService('ssh');
    setError(null);
  };

  return (
    <div className="tool-container">
      <div className="tool-header">
        <h2>Hydra - Test de force brute</h2>
        <p>Outil de test d'authentification par force brute sur différents services</p>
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
            {scanStatus === 'starting' && 'Démarrage du test...'}
            {scanStatus === 'running' && 'Test en cours...'}
            {scanStatus === 'completed' && 'Test terminé avec succès'}
            {scanStatus === 'failed' && 'Échec du test'}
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
        {/* Configuration de base */}
        <div className="options-section">
          <div className="options-header">
            <h4>Configuration de base</h4>
            <button type="button" onClick={clearAll} className="clear-button">
              Effacer tout
            </button>
          </div>
          
          <div className="options-grid">
            <div className="option-group">
              <label htmlFor="target">Cible <span className="required">*</span></label>
              <input
                type="text"
                id="target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="IP ou domaine (ex: 192.168.1.1)"
                required
                className="form-input"
              />
              <small className="help-text">
                Adresse IP ou nom de domaine de la cible
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="service">Service</label>
              <select
                id="service"
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="form-select"
              >
                <option value="ssh">SSH</option>
                <option value="ftp">FTP</option>
                <option value="telnet">Telnet</option>
                <option value="http-post-form">HTTP POST Form</option>
                <option value="http-get-form">HTTP GET Form</option>
                <option value="mysql">MySQL</option>
                <option value="postgresql">PostgreSQL</option>
                <option value="rdp">RDP (Windows)</option>
                <option value="vnc">VNC</option>
                <option value="smb">SMB</option>
              </select>
              <small className="help-text">
                Protocole ou service à tester
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="username">Nom d'utilisateur</label>
              <input
                type="text"
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin (ou laissez vide pour liste)"
                className="form-input"
              />
              <small className="help-text">
                Utilisateur spécifique ou laissez vide pour utiliser une liste
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="password">Mot de passe</label>
              <input
                type="text"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="password123 (ou laissez vide pour liste)"
                className="form-input"
              />
              <small className="help-text">
                Mot de passe spécifique ou laissez vide pour utiliser une liste
              </small>
            </div>
          </div>
        </div>

        {/* Options de performance */}
        <div className="options-section">
          <div className="options-header">
            <h4>Performance</h4>
          </div>
          
          <div className="options-grid">
            <div className="option-group">
              <label htmlFor="threads">Nombre de threads</label>
              <select
                id="threads"
                value={selectedFeatures.threads || '4'}
                onChange={(e) => handleFeatureChange('threads', e.target.value)}
                className="form-select"
              >
                {hydraOptions.threads.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="option-group">
              <label htmlFor="timeout">Timeout</label>
              <select
                id="timeout"
                value={selectedFeatures.timeout || ''}
                onChange={(e) => handleFeatureChange('timeout', e.target.value)}
                className="form-select"
              >
                {hydraOptions.timeout.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="option-group">
              <label htmlFor="delay">Délai entre tentatives</label>
              <select
                id="delay"
                value={selectedFeatures.delay || ''}
                onChange={(e) => handleFeatureChange('delay', e.target.value)}
                className="form-select"
              >
                {hydraOptions.delay.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Options de comportement */}
        <div className="options-section">
          <div className="options-header">
            <h4>Comportement</h4>
          </div>
          
          <div className="options-grid">
            <div className="option-group">
              <label htmlFor="stopOnFirst">Arrêt au premier succès</label>
              <select
                id="stopOnFirst"
                value={selectedFeatures.stopOnFirst || ''}
                onChange={(e) => handleFeatureChange('stopOnFirst', e.target.value)}
                className="form-select"
              >
                {hydraOptions.stopOnFirst.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="option-group">
              <label htmlFor="verbose">Mode de sortie</label>
              <select
                id="verbose"
                value={selectedFeatures.verbose || ''}
                onChange={(e) => handleFeatureChange('verbose', e.target.value)}
                className="form-select"
              >
                {hydraOptions.verbose.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="option-group">
              <label htmlFor="output">Fichier de sortie</label>
              <select
                id="output"
                value={selectedFeatures.output || ''}
                onChange={(e) => handleFeatureChange('output', e.target.value)}
                className="form-select"
              >
                {hydraOptions.output.map(option => (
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
            placeholder="--additional-option value"
            className="form-input"
          />
          <small className="help-text">
            Options Hydra supplémentaires (ex: --additional-option value)
          </small>
        </div>

        {/* Prévisualisation de la commande */}
        <div className="command-preview">
          <h4>Commande générée :</h4>
          <code>{generateHydraCommand()}</code>
        </div>

        {/* Boutons */}
        <div className="form-actions">
          <button 
            type="submit" 
            disabled={scanStatus === 'starting' || scanStatus === 'running' || !target}
            className="submit-button"
          >
            {scanStatus === 'starting' || scanStatus === 'running' ? 'Exécution...' : 'Lancer le test'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Hydra; 