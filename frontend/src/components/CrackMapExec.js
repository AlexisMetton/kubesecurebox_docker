import React, { useState } from 'react';
import './Tools.css';

const CrackMapExec = ({ onSubmit, history }) => {
  const [target, setTarget] = useState('');
  const [protocol, setProtocol] = useState('smb');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [hash, setHash] = useState('');
  const [domain, setDomain] = useState('');
  const [command, setCommand] = useState('');
  const [module, setModule] = useState('');
  const [options, setOptions] = useState('');
  const [verbose, setVerbose] = useState(false);
  const [outputFormat, setOutputFormat] = useState('json');

  const CrackMapExecRequest = {
    target,
    protocol,
    username,
    password,
    hash,
    domain,
    command,
    module,
    options,
    verbose,
    output_format: outputFormat
  };

  const generateCrackMapExecCommand = () => {
    let command = `crackmapexec ${protocol}`;
    
    if (target.trim()) {
      command += ` ${target.trim()}`;
    }
    
    if (username.trim()) {
      command += ` -u ${username.trim()}`;
    }
    
    if (password.trim()) {
      command += ` -p ${password.trim()}`;
    }
    
    if (hash.trim()) {
      command += ` -H ${hash.trim()}`;
    }
    
    if (domain.trim()) {
      command += ` -d ${domain.trim()}`;
    }
    
    if (command.trim()) {
      command += ` -x "${command.trim()}"`;
    }
    
    if (module.trim()) {
      command += ` -M ${module.trim()}`;
    }
    
    if (options.trim()) {
      command += ` ${options.trim()}`;
    }
    
    if (verbose) {
      command += ' -v';
    }
    
    if (outputFormat !== 'json') {
      command += ` --output-format ${outputFormat}`;
    }
    
    return command;
  };

  const clearForm = () => {
    setTarget('');
    setProtocol('smb');
    setUsername('');
    setPassword('');
    setHash('');
    setDomain('');
    setCommand('');
    setModule('');
    setOptions('');
    setVerbose(false);
    setOutputFormat('json');
  };

  const protocols = [
    { value: 'smb', label: 'SMB (Windows)' },
    { value: 'ssh', label: 'SSH' },
    { value: 'winrm', label: 'WinRM' },
    { value: 'mssql', label: 'MSSQL' },
    { value: 'ldap', label: 'LDAP' }
  ];

  const outputFormats = [
    { value: 'json', label: 'JSON' },
    { value: 'csv', label: 'CSV' },
    { value: 'table', label: 'Table' }
  ];

  const commonModules = [
    { value: 'enum', label: 'Énumération' },
    { value: 'auth', label: 'Authentification' },
    { value: 'execute', label: 'Exécution de commandes' },
    { value: 'vuln', label: 'Vulnérabilités' },
    { value: 'spider', label: 'Spider (exploration)' },
    { value: 'shares', label: 'Partages' }
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!target.trim()) {
      return;
    }
    onSubmit(CrackMapExecRequest);
  };

  return (
    <div className="tool-container">
      <div className="tool-header">
        <h2>🔍 CrackMapExec - Post-Exploitation</h2>
        <p>Outil de post-exploitation pour environnements Windows/Active Directory</p>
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
              <label htmlFor="target">Cible <span className="required">*</span></label>
              <input
                type="text"
                id="target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="192.168.1.100 ou 192.168.1.0/24"
                required
                className="form-input"
              />
              <small className="help-text">
                IP, plage d'adresses ou fichier contenant les cibles
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="protocol">Protocole</label>
              <select 
                id="protocol"
                value={protocol} 
                onChange={(e) => setProtocol(e.target.value)}
                className="form-select"
              >
                {protocols.map(proto => (
                  <option key={proto.value} value={proto.value}>
                    {proto.label}
                  </option>
                ))}
              </select>
              <small className="help-text">
                Protocole à utiliser pour la connexion
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="username">Nom d'utilisateur</label>
              <input
                type="text"
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="administrator"
                className="form-input"
              />
              <small className="help-text">
                Nom d'utilisateur pour l'authentification
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="password">Mot de passe</label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="password123"
                className="form-input"
              />
              <small className="help-text">
                Mot de passe pour l'authentification
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="hash">Hash NTLM</label>
              <input
                type="text"
                id="hash"
                value={hash}
                onChange={(e) => setHash(e.target.value)}
                placeholder="aad3b435b51404eeaad3b435b51404ee:31d6cfe0d16ae931b73c59d7e0c089c0"
                className="form-input"
              />
              <small className="help-text">
                Hash NTLM au format LM:NT
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="domain">Domaine</label>
              <input
                type="text"
                id="domain"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="CORP.LOCAL"
                className="form-input"
              />
              <small className="help-text">
                Domaine Active Directory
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
              <label htmlFor="module">Module</label>
              <select 
                id="module"
                value={module} 
                onChange={(e) => setModule(e.target.value)}
                className="form-select"
              >
                <option value="">Aucun (mode interactif)</option>
                {commonModules.map(mod => (
                  <option key={mod.value} value={mod.value}>
                    {mod.label}
                  </option>
                ))}
              </select>
              <small className="help-text">
                Module spécifique à exécuter
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="command">Commande à exécuter</label>
              <input
                type="text"
                id="command"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                placeholder="whoami, hostname, ipconfig"
                className="form-input"
              />
              <small className="help-text">
                Commande système à exécuter sur la cible
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="options">Options supplémentaires</label>
              <input
                type="text"
                id="options"
                value={options}
                onChange={(e) => setOptions(e.target.value)}
                placeholder="--shares, --users, --groups"
                className="form-input"
              />
              <small className="help-text">
                Options CrackMapExec supplémentaires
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
                Format de sortie des résultats
              </small>
            </div>
          </div>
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
          <code>{generateCrackMapExecCommand()}</code>
        </div>

        <div className="form-actions">
          <button 
            type="submit"
            disabled={!target.trim()}
            className="submit-button"
          >
            Lancer CrackMapExec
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
                  {entry.input?.target || 'N/A'} - {new Date(entry.created_at).toLocaleString()}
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

export default CrackMapExec; 