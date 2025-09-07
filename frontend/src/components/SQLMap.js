import React, { useState } from 'react';
import './Tools.css';

const SQLMap = ({ onSubmit }) => {
  const [url, setUrl] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState({});
  const [customOptions, setCustomOptions] = useState('');
  const [scanStatus, setScanStatus] = useState('idle');
  const [error, setError] = useState(null);

  // Options prédéfinies pour chaque catégorie
  const sqlmapOptions = {
    level: [
      { value: '1', label: 'Niveau 1 (défaut)' },
      { value: '2', label: 'Niveau 2' },
      { value: '3', label: 'Niveau 3' },
      { value: '4', label: 'Niveau 4' },
      { value: '5', label: 'Niveau 5 (maximum)' }
    ],
    risk: [
      { value: '1', label: 'Risque 1 (défaut)' },
      { value: '2', label: 'Risque 2' },
      { value: '3', label: 'Risque 3 (maximum)' }
    ],
    injectionTechniques: [
      { value: '', label: 'Toutes les techniques' },
      { value: '--technique=B', label: 'Boolean-based blind' },
      { value: '--technique=E', label: 'Error-based' },
      { value: '--technique=U', label: 'Union query-based' },
      { value: '--technique=S', label: 'Stacked queries' },
      { value: '--technique=T', label: 'Time-based blind' },
      { value: '--technique=Q', label: 'Inline queries' }
    ],
    dbms: [
      { value: '', label: 'Auto-détection' },
      { value: '--dbms=mysql', label: 'MySQL' },
      { value: '--dbms=oracle', label: 'Oracle' },
      { value: '--dbms=postgresql', label: 'PostgreSQL' },
      { value: '--dbms=mssql', label: 'Microsoft SQL Server' },
      { value: '--dbms=sqlite', label: 'SQLite' },
      { value: '--dbms=access', label: 'Microsoft Access' },
      { value: '--dbms=firebird', label: 'Firebird' },
      { value: '--dbms=sybase', label: 'Sybase' },
      { value: '--dbms=sapdb', label: 'SAP MaxDB' },
      { value: '--dbms=db2', label: 'IBM DB2' },
      { value: '--dbms=hsqldb', label: 'HSQLDB' },
      { value: '--dbms=informix', label: 'Informix' }
    ],
    tamperScripts: [
      { value: '', label: 'Aucun script tamper' },
      { value: '--tamper=space2comment', label: 'space2comment' },
      { value: '--tamper=space2plus', label: 'space2plus' },
      { value: '--tamper=space2randomblank', label: 'space2randomblank' },
      { value: '--tamper=space2dash', label: 'space2dash' },
      { value: '--tamper=space2hash', label: 'space2hash' },
      { value: '--tamper=space2morehash', label: 'space2morehash' },
      { value: '--tamper=space2mysqldash', label: 'space2mysqldash' },
      { value: '--tamper=unionalltounion', label: 'unionalltounion' },
      { value: '--tamper=unmagicquotes', label: 'unmagicquotes' },
      { value: '--tamper=randomcase', label: 'randomcase' },
      { value: '--tamper=charencode', label: 'charencode' },
      { value: '--tamper=charunicodeencode', label: 'charunicodeencode' },
      { value: '--tamper=equaltolike', label: 'equaltolike' },
      { value: '--tamper=greatest', label: 'greatest' },
      { value: '--tamper=multiplespaces', label: 'multiplespaces' },
      { value: '--tamper=nonrecursivereplacement', label: 'nonrecursivereplacement' },
      { value: '--tamper=percentage', label: 'percentage' },
      { value: '--tamper=securesphere', label: 'securesphere' },
      { value: '--tamper=sp_password', label: 'sp_password' }
    ],
    proxy: [
      { value: '', label: 'Pas de proxy' },
      { value: '--proxy=http://127.0.0.1:8080', label: 'Proxy local (Burp)' },
      { value: '--proxy=http://127.0.0.1:8081', label: 'Proxy local (OWASP ZAP)' },
      { value: '--proxy=socks5://127.0.0.1:1080', label: 'SOCKS5 local' },
      { value: '--proxy-cred=user:pass', label: 'Proxy avec authentification' }
    ],
    userAgent: [
      { value: '', label: 'User-Agent par défaut' },
      { value: '--user-agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"', label: 'Chrome Windows' },
      { value: '--user-agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"', label: 'Chrome MacOS' },
      { value: '--user-agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36"', label: 'Chrome Linux' },
      { value: '--user-agent="Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X)"', label: 'Safari iPhone' },
      { value: '--user-agent="Mozilla/5.0 (Android 11; Mobile; rv:68.0) Gecko/68.0"', label: 'Firefox Android' }
    ],
    cookies: [
      { value: '', label: 'Pas de cookies' },
      { value: '--cookie="session=abc123"', label: 'Cookie de session simple' },
      { value: '--cookie="PHPSESSID=abc123; user=admin"', label: 'Cookies multiples' },
      { value: '--cookie="auth=Bearer token123"', label: 'Cookie d\'authentification' }
    ],
    headers: [
      { value: '', label: 'Headers par défaut' },
      { value: '--headers="X-Forwarded-For: 127.0.0.1"', label: 'X-Forwarded-For' },
      { value: '--headers="Authorization: Bearer token123"', label: 'Authorization Bearer' },
      { value: '--headers="X-API-Key: api123"', label: 'X-API-Key' },
      { value: '--headers="Content-Type: application/json"', label: 'Content-Type JSON' }
    ],
    verbosity: [
      { value: '', label: 'Verbose normal' },
      { value: '-v', label: 'Verbose' },
      { value: '-vv', label: 'Très verbose' },
      { value: '-vvv', label: 'Debug' },
      { value: '-vvvv', label: 'Debug très détaillé' }
    ]
  };

  const handleOptionChange = (category, value) => {
    setSelectedFeatures(prev => ({
      ...prev,
      [category]: value
    }));
  };

  const generateSQLMapCommand = () => {
    const options = Object.values(selectedFeatures)
      .filter(value => value && value.trim() !== '')
      .join(' ');
    return `sqlmap -u "${url}" ${options}`.trim();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!url.trim()) {
      setError('Veuillez saisir une URL cible');
      return;
    }
    
    setError(null);
    setScanStatus('starting');
    
    const options = Object.values(selectedFeatures)
      .filter(value => value && value.trim() !== '')
      .join(' ');
    const finalOptions = customOptions ? `${options} ${customOptions}`.trim() : options;
    
    onSubmit({
      url: url.trim(),
      level: selectedFeatures.level || '1',
      risk: selectedFeatures.risk || '1',
      options: finalOptions
    });
  };

  const clearAll = () => {
    setSelectedFeatures({});
    setCustomOptions('');
    setUrl('');
    setError(null);
  };

  return (
    <div className="tool-container">
      <div className="tool-header">
        <h2>SQLMap - Injection SQL</h2>
        <p>Outil de détection et d'exploitation d'injections SQL</p>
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
        {/* URL cible */}
        <div className="form-group">
          <label htmlFor="url">URL cible <span className="required">*</span></label>
          <input
            type="text"
            id="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="URL avec paramètre (ex: http://example.com/page.php?id=1)"
            required
            className="form-input"
          />
          <small className="help-text">
            URL complète avec le paramètre à tester pour l'injection SQL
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
            {/* Niveau */}
            <div className="option-group">
              <label htmlFor="level">Niveau de test</label>
              <select
                id="level"
                value={selectedFeatures.level || '1'}
                onChange={(e) => handleOptionChange('level', `--level=${e.target.value}`)}
                className="form-select"
              >
                {sqlmapOptions.level.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Risque */}
            <div className="option-group">
              <label htmlFor="risk">Niveau de risque</label>
              <select
                id="risk"
                value={selectedFeatures.risk || '1'}
                onChange={(e) => handleOptionChange('risk', `--risk=${e.target.value}`)}
                className="form-select"
              >
                {sqlmapOptions.risk.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Techniques d'injection */}
            <div className="option-group">
              <label htmlFor="injectionTechniques">Techniques d'injection</label>
              <select
                id="injectionTechniques"
                value={selectedFeatures.injectionTechniques || ''}
                onChange={(e) => handleOptionChange('injectionTechniques', e.target.value)}
                className="form-select"
              >
                {sqlmapOptions.injectionTechniques.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* DBMS */}
            <div className="option-group">
              <label htmlFor="dbms">Système de base de données</label>
              <select
                id="dbms"
                value={selectedFeatures.dbms || ''}
                onChange={(e) => handleOptionChange('dbms', e.target.value)}
                className="form-select"
              >
                {sqlmapOptions.dbms.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Scripts tamper */}
            <div className="option-group">
              <label htmlFor="tamperScripts">Scripts tamper</label>
              <select
                id="tamperScripts"
                value={selectedFeatures.tamperScripts || ''}
                onChange={(e) => handleOptionChange('tamperScripts', e.target.value)}
                className="form-select"
              >
                {sqlmapOptions.tamperScripts.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Proxy */}
            <div className="option-group">
              <label htmlFor="proxy">Proxy</label>
              <select
                id="proxy"
                value={selectedFeatures.proxy || ''}
                onChange={(e) => handleOptionChange('proxy', e.target.value)}
                className="form-select"
              >
                {sqlmapOptions.proxy.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* User-Agent */}
            <div className="option-group">
              <label htmlFor="userAgent">User-Agent</label>
              <select
                id="userAgent"
                value={selectedFeatures.userAgent || ''}
                onChange={(e) => handleOptionChange('userAgent', e.target.value)}
                className="form-select"
              >
                {sqlmapOptions.userAgent.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Cookies */}
            <div className="option-group">
              <label htmlFor="cookies">Cookies</label>
              <select
                id="cookies"
                value={selectedFeatures.cookies || ''}
                onChange={(e) => handleOptionChange('cookies', e.target.value)}
                className="form-select"
              >
                {sqlmapOptions.cookies.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Headers */}
            <div className="option-group">
              <label htmlFor="headers">Headers personnalisés</label>
              <select
                id="headers"
                value={selectedFeatures.headers || ''}
                onChange={(e) => handleOptionChange('headers', e.target.value)}
                className="form-select"
              >
                {sqlmapOptions.headers.map(option => (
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
                {sqlmapOptions.verbosity.map(option => (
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
            placeholder="Options SQLMap supplémentaires (ex: --batch, --random-agent, --threads 10)"
            className="form-input"
          />
          <small className="help-text">
            Ajoutez ici des options spécifiques non disponibles dans les menus déroulants
          </small>
        </div>

        {/* Prévisualisation de la commande */}
        <div className="command-preview">
          <h4>Commande générée :</h4>
          <code>{generateSQLMapCommand()}</code>
        </div>

        {/* Boutons */}
        <div className="form-actions">
          <button 
            type="submit" 
            disabled={scanStatus === 'starting' || scanStatus === 'running' || !url}
            className="submit-button"
          >
            {scanStatus === 'starting' || scanStatus === 'running' ? 'Exécution...' : 'Lancer le scan'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SQLMap;