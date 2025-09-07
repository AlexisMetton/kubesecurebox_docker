import React, { useState } from 'react';
import './Tools.css';

const Gobuster = ({ onSubmit }) => {
  const [url, setUrl] = useState('');
  const [mode, setMode] = useState('dir');
  const [wordlist, setWordlist] = useState('');
  const [extensions, setExtensions] = useState('');
  const [threads, setThreads] = useState(10);
  const [timeout, setTimeout] = useState(10);
  const [userAgent, setUserAgent] = useState('');
  const [cookies, setCookies] = useState('');
  const [headers, setHeaders] = useState('');
  const [statusCodes, setStatusCodes] = useState('');
  const [excludeStatusCodes, setExcludeStatusCodes] = useState('');
  const [error, setError] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!url.trim()) {
      setError('L\'URL est requise');
      return;
    }
    
    setError(null);
    
    const gobusterData = {
      url: url.trim(),
      mode: mode,
      wordlist: wordlist.trim() || undefined,
      extensions: extensions.trim() || undefined,
      threads: threads,
      timeout: timeout,
      user_agent: userAgent.trim() || undefined,
      cookies: cookies.trim() || undefined,
      headers: headers.trim() || undefined,
      status_codes: statusCodes.trim() || undefined,
      exclude_status_codes: excludeStatusCodes.trim() || undefined
    };
    
    onSubmit(gobusterData);
  };

  const generateGobusterCommand = () => {
    let command = `gobuster ${mode}`;
    
    if (url.trim()) {
      command += ` -u ${url.trim()}`;
    }
    
    if (wordlist.trim()) {
      command += ` -w ${wordlist.trim()}`;
    }
    
    if (extensions.trim() && mode === 'dir') {
      command += ` -x ${extensions.trim()}`;
    }
    
    if (threads !== 10) {
      command += ` -t ${threads}`;
    }
    
    if (timeout !== 10) {
      command += ` --timeout ${timeout}s`;
    }
    
    if (userAgent.trim()) {
      command += ` -a "${userAgent.trim()}"`;
    }
    
    if (cookies.trim()) {
      command += ` -c "${cookies.trim()}"`;
    }
    
    if (headers.trim()) {
      command += ` -H "${headers.trim()}"`;
    }
    
    if (statusCodes.trim()) {
      command += ` -s ${statusCodes.trim()}`;
    }
    
    if (excludeStatusCodes.trim()) {
      command += ` --exclude-status ${excludeStatusCodes.trim()}`;
    }
    
    return command;
  };

  const clearForm = () => {
    setUrl('');
    setMode('dir');
    setWordlist('');
    setExtensions('');
    setThreads(10);
    setTimeout(10);
    setUserAgent('');
    setCookies('');
    setHeaders('');
    setStatusCodes('');
    setExcludeStatusCodes('');
    setError(null);
  };

  const modes = [
    { value: 'dir', label: 'Directory/File Discovery', description: 'Découverte de répertoires et fichiers' },
    { value: 'dns', label: 'DNS Subdomain Enumeration', description: 'Énumération de sous-domaines' },
    { value: 'fuzz', label: 'Fuzzing', description: 'Test de paramètres et valeurs' },
    { value: 's3', label: 'S3 Bucket Discovery', description: 'Découverte de buckets S3' },
    { value: 'vhost', label: 'Virtual Host Discovery', description: 'Découverte d\'hôtes virtuels' }
  ];

  const commonWordlists = [
    '/usr/share/wordlists/dirb/common.txt',
    '/usr/share/wordlists/dirb/big.txt',
    '/usr/share/wordlists/SecLists/Discovery/Web-Content/common.txt',
    '/usr/share/wordlists/SecLists/Discovery/Web-Content/directory-list-2.3-medium.txt'
  ];

  const commonExtensions = [
    'php,html,js,css',
    'php,html,js,css,txt,json',
    'php,html,js,css,txt,json,xml',
    'php,html,js,css,txt,json,xml,pdf,doc'
  ];

  return (
    <div className="tool-container">
      <div className="tool-header">
        <h2>GoBuster - Découverte Web</h2>
        <p>Outil de découverte de répertoires, sous-domaines et ressources web</p>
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
              <label htmlFor="url">URL cible <span className="required">*</span></label>
              <input
                type="text"
                id="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                required
                className="form-input"
              />
              <small className="help-text">
                URL du site à analyser
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="mode">Mode d'énumération</label>
              <select
                id="mode"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="form-select"
              >
                {modes.map(m => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <small className="help-text">
                {modes.find(m => m.value === mode)?.description}
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="wordlist">Fichier wordlist</label>
              <input
                type="text"
                id="wordlist"
                value={wordlist}
                onChange={(e) => setWordlist(e.target.value)}
                placeholder="/usr/share/wordlists/dirb/common.txt"
                className="form-input"
              />
              <small className="help-text">
                Chemin vers le fichier wordlist
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="extensions">Extensions</label>
              <input
                type="text"
                id="extensions"
                value={extensions}
                onChange={(e) => setExtensions(e.target.value)}
                placeholder="php,html,js,css"
                className="form-input"
              />
              <small className="help-text">
                Extensions à tester (séparées par des virgules)
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="threads">Nombre de threads</label>
              <input
                type="number"
                id="threads"
                value={threads}
                onChange={(e) => setThreads(parseInt(e.target.value))}
                min="1"
                max="100"
                className="form-input"
              />
              <small className="help-text">
                Nombre de threads simultanés (1-100)
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="timeout">Timeout (secondes)</label>
              <input
                type="number"
                id="timeout"
                value={timeout}
                onChange={(e) => setTimeout(parseInt(e.target.value))}
                min="1"
                max="60"
                className="form-input"
              />
              <small className="help-text">
                Timeout par requête en secondes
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
              <label>Wordlists communes</label>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {commonWordlists.map(wl => (
                  <button
                    key={wl}
                    type="button"
                    onClick={() => setWordlist(wl)}
                    className="clear-button"
                    style={{ fontSize: '12px', padding: '8px 12px' }}
                  >
                    {wl.split('/').pop()}
                  </button>
                ))}
              </div>
              <small className="help-text">
                Cliquez pour sélectionner rapidement une wordlist
              </small>
            </div>

            <div className="option-group">
              <label>Extensions communes</label>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {commonExtensions.map(ext => (
                  <button
                    key={ext}
                    type="button"
                    onClick={() => setExtensions(ext)}
                    className="clear-button"
                    style={{ fontSize: '12px', padding: '8px 12px' }}
                  >
                    {ext}
                  </button>
                ))}
              </div>
              <small className="help-text">
                Cliquez pour sélectionner rapidement des extensions
              </small>
            </div>
          </div>
        </div>

        <div className="options-section">
          <div className="options-header">
            <h4>Options avancées</h4>
          </div>
          
          <div className="options-grid">
            <div className="option-group">
              <label htmlFor="userAgent">User-Agent personnalisé</label>
              <input
                type="text"
                id="userAgent"
                value={userAgent}
                onChange={(e) => setUserAgent(e.target.value)}
                placeholder="Mozilla/5.0 (compatible; GoBuster/3.0)"
                className="form-input"
              />
              <small className="help-text">
                User-Agent personnalisé pour les requêtes
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="cookies">Cookies</label>
              <input
                type="text"
                id="cookies"
                value={cookies}
                onChange={(e) => setCookies(e.target.value)}
                placeholder="session=abc123; token=xyz789"
                className="form-input"
              />
              <small className="help-text">
                Cookies à inclure dans les requêtes
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="headers">Headers personnalisés</label>
              <textarea
                id="headers"
                value={headers}
                onChange={(e) => setHeaders(e.target.value)}
                placeholder="Authorization: Bearer token&#10;X-API-Key: your-key"
                className="form-input"
                rows="3"
                style={{ resize: 'vertical' }}
              />
              <small className="help-text">
                Headers HTTP personnalisés (un par ligne)
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="statusCodes">Codes de statut à inclure</label>
              <input
                type="text"
                id="statusCodes"
                value={statusCodes}
                onChange={(e) => setStatusCodes(e.target.value)}
                placeholder="200,301,302"
                className="form-input"
              />
              <small className="help-text">
                Codes de statut HTTP à inclure dans les résultats
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="excludeStatusCodes">Codes de statut à exclure</label>
              <input
                type="text"
                id="excludeStatusCodes"
                value={excludeStatusCodes}
                onChange={(e) => setExcludeStatusCodes(e.target.value)}
                placeholder="404,403"
                className="form-input"
              />
              <small className="help-text">
                Codes de statut HTTP à exclure des résultats
              </small>
            </div>
          </div>
        </div>

        {/* Prévisualisation de la commande */}
        <div className="command-preview">
          <h4>Commande générée :</h4>
          <code>{generateGobusterCommand()}</code>
        </div>

        <div className="form-actions">
          <button
            type="submit"
            disabled={!url.trim()}
            className="submit-button"
          >
            Lancer l'énumération
          </button>
        </div>
      </form>

      <div className="result-display">
        <h3>💡 Informations</h3>
        <div className="result-content">
          <ul style={{ color: '#ecf0f1', margin: 0, paddingLeft: '20px' }}>
            <li><strong>Mode dir :</strong> Découverte de répertoires et fichiers</li>
            <li><strong>Mode dns :</strong> Énumération de sous-domaines</li>
            <li><strong>Mode fuzz :</strong> Test de paramètres et valeurs</li>
            <li><strong>Mode s3 :</strong> Découverte de buckets AWS S3</li>
            <li><strong>Mode vhost :</strong> Découverte d'hôtes virtuels</li>
            <li>Utilisez des wordlists appropriées selon le type de scan</li>
            <li>Ajustez le nombre de threads selon la performance souhaitée</li>
          </ul>
        </div>
      </div>

      <div className="result-display">
        <h3>⚠️ Avertissement légal</h3>
        <div className="result-content">
          <p style={{ color: '#ecf0f1', margin: 0 }}>
            L'utilisation de GoBuster doit être effectuée uniquement sur vos propres systèmes 
            ou avec une autorisation explicite. La découverte non autorisée de ressources 
            web est illégale dans de nombreux pays.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Gobuster; 