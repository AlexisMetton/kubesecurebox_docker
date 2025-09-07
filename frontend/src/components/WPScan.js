import React, { useState } from 'react';
import './Tools.css';

const WPScan = ({ onSubmit, history }) => {
  const [url, setUrl] = useState('');
  const [wpUsername, setWpUsername] = useState('');
  const [wpPassword, setWpPassword] = useState('');
  const [enumerate, setEnumerate] = useState('');
  const [plugins, setPlugins] = useState('');
  const [themes, setThemes] = useState('');
  const [users, setUsers] = useState('');
  const [apiToken, setApiToken] = useState('');
  const [randomUserAgent, setRandomUserAgent] = useState(false);
  const [verbose, setVerbose] = useState(false);
  const [outputFormat, setOutputFormat] = useState('cli');

  const WPScanRequest = {
    url,
    username: wpUsername,
    password: wpPassword,
    enumerate,
    plugins,
    themes,
    users,
    api_token: apiToken,
    random_user_agent: randomUserAgent,
    verbose,
    output_format: outputFormat
  };

  const generateWPScanCommand = () => {
    let command = 'wpscan';
    
    if (url.trim()) {
      command += ` --url ${url.trim()}`;
    }
    
    if (wpUsername.trim()) {
      command += ` --username ${wpUsername.trim()}`;
    }
    
    if (wpPassword.trim()) {
      command += ` --password ${wpPassword.trim()}`;
    }
    
    if (enumerate.trim()) {
      command += ` --enumerate ${enumerate.trim()}`;
    }
    
    if (plugins.trim()) {
      command += ` --enumerate p --plugins-detection ${plugins.trim()}`;
    }
    
    if (themes.trim()) {
      command += ` --enumerate t --themes-detection ${themes.trim()}`;
    }
    
    if (users.trim()) {
      command += ` --enumerate u --users-range ${users.trim()}`;
    }
    
    if (apiToken.trim()) {
      command += ` --api-token ${apiToken.trim()}`;
    }
    
    if (randomUserAgent) {
      command += ' --random-user-agent';
    }
    
    if (verbose) {
      command += ' --verbose';
    }
    
    if (outputFormat !== 'cli') {
      command += ` --format ${outputFormat}`;
    }
    
    return command;
  };

  const clearForm = () => {
    setUrl('');
    setWpUsername('');
    setWpPassword('');
    setEnumerate('');
    setPlugins('');
    setThemes('');
    setUsers('');
    setApiToken('');
    setRandomUserAgent(false);
    setVerbose(false);
    setOutputFormat('cli');
  };

  const outputFormats = [
    { value: 'cli', label: 'CLI (Terminal)' },
    { value: 'json', label: 'JSON' },
    { value: 'xml', label: 'XML' }
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!url.trim()) {
      return;
    }
    onSubmit(WPScanRequest);
  };

  return (
    <div className="tool-container">
      <div className="tool-header">
        <h2>WPScan - Scanner WordPress</h2>
        <p>Scanner de sécurité pour sites WordPress</p>
      </div>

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
              <label htmlFor="url">URL du site WordPress <span className="required">*</span></label>
              <input
                type="url"
                id="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                required
                className="form-input"
              />
              <small className="help-text">
                URL complète du site WordPress à scanner
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="wpUsername">Nom d'utilisateur</label>
              <input
                type="text"
                id="wpUsername"
                value={wpUsername}
                onChange={(e) => setWpUsername(e.target.value)}
                placeholder="admin"
                className="form-input"
              />
              <small className="help-text">
                Nom d'utilisateur WordPress pour l'authentification
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="wpPassword">Mot de passe</label>
              <input
                type="password"
                id="wpPassword"
                value={wpPassword}
                onChange={(e) => setWpPassword(e.target.value)}
                placeholder="password123"
                className="form-input"
              />
              <small className="help-text">
                Mot de passe WordPress pour l'authentification
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="enumerate">Énumération</label>
              <select 
                id="enumerate"
                value={enumerate} 
                onChange={(e) => setEnumerate(e.target.value)}
                className="form-select"
              >
                <option value="">Aucune</option>
                <option value="p">Plugins</option>
                <option value="t">Thèmes</option>
                <option value="u">Utilisateurs</option>
                <option value="p,t">Plugins + Thèmes</option>
                <option value="p,t,u">Plugins + Thèmes + Utilisateurs</option>
              </select>
              <small className="help-text">
                Éléments à énumérer sur le site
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
                  <option key={format.value} value={format.value}>
                    {format.label}
                  </option>
                ))}
              </select>
              <small className="help-text">
                Format des résultats de sortie
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="apiToken">Token API WPScan</label>
              <input
                type="text"
                id="apiToken"
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                placeholder="Votre token API WPScan"
                className="form-input"
              />
              <small className="help-text">
                Token API pour accès aux bases de données WPScan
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
              <label htmlFor="plugins">Plugins spécifiques</label>
              <input
                type="text"
                id="plugins"
                value={plugins}
                onChange={(e) => setPlugins(e.target.value)}
                placeholder="all, popular, vulnerable"
                className="form-input"
              />
              <small className="help-text">
                Plugins à scanner (all, popular, vulnerable, ou liste spécifique)
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="themes">Thèmes spécifiques</label>
              <input
                type="text"
                id="themes"
                value={themes}
                onChange={(e) => setThemes(e.target.value)}
                placeholder="all, popular, vulnerable"
                className="form-input"
              />
              <small className="help-text">
                Thèmes à scanner (all, popular, vulnerable, ou liste spécifique)
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="users">Utilisateurs spécifiques</label>
              <input
                type="text"
                id="users"
                value={users}
                onChange={(e) => setUsers(e.target.value)}
                placeholder="all, 1-10, admin"
                className="form-input"
              />
              <small className="help-text">
                Utilisateurs à énumérer (all, plage, ou nom spécifique)
              </small>
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="checkbox-group">
            <input
              type="checkbox"
              checked={randomUserAgent}
              onChange={(e) => setRandomUserAgent(e.target.checked)}
            />
            User-Agent aléatoire
          </label>
          <small className="help-text">
            Utiliser un User-Agent aléatoire pour éviter la détection
          </small>
        </div>

        <div className="form-group">
          <label className="checkbox-group">
            <input
              type="checkbox"
              checked={verbose}
              onChange={(e) => setVerbose(e.target.checked)}
            />
            Mode verbeux
          </label>
          <small className="help-text">
            Afficher plus de détails dans la sortie
          </small>
        </div>

        {/* Prévisualisation de la commande */}
        <div className="command-preview">
          <h4>Commande générée :</h4>
          <code>{generateWPScanCommand()}</code>
        </div>

        <div className="form-actions">
          <button 
            type="submit"
            disabled={!url.trim()}
            className="submit-button"
          >
            Lancer WPScan
          </button>
        </div>
      </form>

      {history && history.length > 0 && (
        <div className="result-display">
          <h3>Historique des scans</h3>
          <div className="result-content">
            {history.slice(0, 5).map((entry, index) => (
              <div key={index} style={{ marginBottom: '10px', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}>
                <div style={{ fontWeight: 'bold' }}>
                  {entry.input?.url || 'N/A'} - {new Date(entry.created_at).toLocaleString()}
                </div>
                <div>Statut: {entry.status}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default WPScan; 