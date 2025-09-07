import React, { useState } from 'react';
import './Tools.css';

const Nikto = ({ onSubmit }) => {
  const [target, setTarget] = useState('');
  const [port, setPort] = useState(80);
  const [ssl, setSsl] = useState(false);
  const [plugins, setPlugins] = useState('');
  const [userAgent, setUserAgent] = useState('');
  const [cookies, setCookies] = useState('');
  const [auth, setAuth] = useState('');
  const [timeout, setTimeout] = useState(10);
  const [outputFormat, setOutputFormat] = useState('txt');
  const [error, setError] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!target.trim()) {
      setError('La cible est requise');
      return;
    }
    
    setError(null);
    
    const niktoData = {
      target: target.trim(),
      port: port,
      ssl: ssl,
      plugins: plugins.trim() || undefined,
      user_agent: userAgent.trim() || undefined,
      cookies: cookies.trim() || undefined,
      auth: auth.trim() || undefined,
      timeout: timeout,
      output_format: outputFormat
    };
    
    onSubmit(niktoData);
  };

  const generateNiktoCommand = () => {
    let command = 'nikto';
    
    if (target.trim()) {
      command += ` -h ${target.trim()}`;
    }
    
    if (port !== 80) {
      command += ` -p ${port}`;
    }
    
    if (ssl) {
      command += ' -ssl';
    }
    
    if (plugins.trim()) {
      command += ` -Plugins ${plugins.trim()}`;
    }
    
    if (userAgent.trim()) {
      command += ` -useragent "${userAgent.trim()}"`;
    }
    
    if (cookies.trim()) {
      command += ` -cookies "${cookies.trim()}"`;
    }
    
    if (auth.trim()) {
      command += ` -auth "${auth.trim()}"`;
    }
    
    if (timeout !== 10) {
      command += ` -timeout ${timeout}`;
    }
    
    if (outputFormat !== 'txt') {
      command += ` -Format ${outputFormat}`;
    }
    
    return command;
  };

  const clearForm = () => {
    setTarget('');
    setPort(80);
    setSsl(false);
    setPlugins('');
    setUserAgent('');
    setCookies('');
    setAuth('');
    setTimeout(10);
    setOutputFormat('txt');
    setError(null);
  };

  const commonPorts = [80, 443, 8080, 8443, 3000, 8000, 8888];
  const outputFormats = ['txt', 'csv', 'xml', 'json'];

  return (
    <div className="tool-container">
      <div className="tool-header">
        <h2>Nikto - Scanner de Vulnérabilités Web</h2>
        <p>Scanner complet de vulnérabilités pour applications web</p>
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
              <label htmlFor="target">Cible (URL/IP) <span className="required">*</span></label>
              <input
                type="text"
                id="target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="example.com ou 192.168.1.1"
                required
                className="form-input"
              />
              <small className="help-text">
                URL ou adresse IP de la cible à scanner
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="port">Port</label>
              <select
                id="port"
                value={port}
                onChange={(e) => setPort(parseInt(e.target.value))}
                className="form-select"
              >
                {commonPorts.map(p => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <small className="help-text">
                Port de la cible
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="ssl">SSL/HTTPS</label>
              <select
                id="ssl"
                value={ssl}
                onChange={(e) => setSsl(e.target.value === 'true')}
                className="form-select"
              >
                <option value={false}>HTTP</option>
                <option value={true}>HTTPS</option>
              </select>
              <small className="help-text">
                Utiliser HTTPS
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="plugins">Plugins</label>
              <input
                type="text"
                id="plugins"
                value={plugins}
                onChange={(e) => setPlugins(e.target.value)}
                placeholder="robots,backup,defaultfiles"
                className="form-input"
              />
              <small className="help-text">
                Plugins spécifiques à utiliser (séparés par des virgules)
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="outputFormat">Format de sortie</label>
              <select
                id="outputFormat"
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value)}
                className="form-select"
              >
                {outputFormats.map(format => (
                  <option key={format} value={format}>
                    {format.toUpperCase()}
                  </option>
                ))}
              </select>
              <small className="help-text">
                Format du rapport de sortie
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
              <label htmlFor="userAgent">User Agent</label>
              <input
                type="text"
                id="userAgent"
                value={userAgent}
                onChange={(e) => setUserAgent(e.target.value)}
                placeholder="Mozilla/5.0..."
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
                placeholder="session=abc123"
                className="form-input"
              />
              <small className="help-text">
                Cookies à inclure dans les requêtes
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="auth">Authentification</label>
              <input
                type="text"
                id="auth"
                value={auth}
                onChange={(e) => setAuth(e.target.value)}
                placeholder="user:password"
                className="form-input"
              />
              <small className="help-text">
                Identifiants d'authentification (format: user:password)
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
                Délai d'attente pour les requêtes
              </small>
            </div>
          </div>
        </div>

        {/* Prévisualisation de la commande */}
        <div className="command-preview">
          <h4>Commande générée :</h4>
          <code>{generateNiktoCommand()}</code>
        </div>

        <div className="form-actions">
          <button
            type="submit"
            disabled={!target.trim()}
            className="submit-button"
          >
            Lancer le scan
          </button>
        </div>
      </form>

      <div className="result-display">
        <h3>💡 Informations</h3>
        <div className="result-content">
          <ul style={{ color: '#ecf0f1', margin: 0, paddingLeft: '20px' }}>
            <li>Nikto scanne plus de 6700 vulnérabilités connues</li>
            <li>Les scans peuvent prendre plusieurs minutes selon la cible</li>
            <li>Utilisez les plugins spécifiques pour des scans plus rapides</li>
            <li>Le format JSON est recommandé pour l'intégration</li>
            <li>Respectez les politiques de sécurité de la cible</li>
          </ul>
        </div>
      </div>

      <div className="result-display">
        <h3>⚠️ Avertissement légal</h3>
        <div className="result-content">
          <p style={{ color: '#ecf0f1', margin: 0 }}>
            L'utilisation de Nikto doit être effectuée uniquement sur vos propres systèmes 
            ou avec une autorisation explicite. Le scan non autorisé de vulnérabilités est illégal 
            dans de nombreux pays.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Nikto; 