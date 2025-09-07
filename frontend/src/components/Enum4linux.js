import React, { useState } from 'react';
import './Tools.css';

const Enum4linux = ({ onSubmit, history }) => {
  const [target, setTarget] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [domain, setDomain] = useState('');
  const [workgroup, setWorkgroup] = useState('');
  const [enumerateUsers, setEnumerateUsers] = useState(false);
  const [enumerateGroups, setEnumerateGroups] = useState(false);
  const [enumerateShares, setEnumerateShares] = useState(false);
  const [enumerateOs, setEnumerateOs] = useState(false);
  const [enumeratePolicies, setEnumeratePolicies] = useState(false);
  const [verbose, setVerbose] = useState(false);
  const [outputFile, setOutputFile] = useState('');

  const Enum4linuxRequest = {
    target,
    username,
    password,
    domain,
    workgroup,
    enumerate_users: enumerateUsers,
    enumerate_groups: enumerateGroups,
    enumerate_shares: enumerateShares,
    enumerate_os: enumerateOs,
    enumerate_policies: enumeratePolicies,
    verbose,
    output_file: outputFile
  };

  const generateEnum4linuxCommand = () => {
    let command = 'enum4linux';
    
    if (target.trim()) {
      command += ` ${target.trim()}`;
    }
    
    if (username.trim()) {
      command += ` -u ${username.trim()}`;
    }
    
    if (password.trim()) {
      command += ` -p ${password.trim()}`;
    }
    
    if (domain.trim()) {
      command += ` -d ${domain.trim()}`;
    }
    
    if (workgroup.trim()) {
      command += ` -w ${workgroup.trim()}`;
    }
    
    if (enumerateUsers) {
      command += ' -U';
    }
    
    if (enumerateGroups) {
      command += ' -G';
    }
    
    if (enumerateShares) {
      command += ' -S';
    }
    
    if (enumerateOs) {
      command += ' -o';
    }
    
    if (enumeratePolicies) {
      command += ' -P';
    }
    
    if (verbose) {
      command += ' -v';
    }
    
    if (outputFile.trim()) {
      command += ` -o ${outputFile.trim()}`;
    }
    
    return command;
  };

  const clearForm = () => {
    setTarget('');
    setUsername('');
    setPassword('');
    setDomain('');
    setWorkgroup('');
    setEnumerateUsers(false);
    setEnumerateGroups(false);
    setEnumerateShares(false);
    setEnumerateOs(false);
    setEnumeratePolicies(false);
    setVerbose(false);
    setOutputFile('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!target.trim()) {
      return;
    }
    onSubmit(Enum4linuxRequest);
  };

  return (
    <div className="tool-container">
      <div className="tool-header">
        <h2>Enum4linux - Énumération SMB</h2>
        <p>Scanner d'énumération pour services SMB/Windows</p>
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
                placeholder="192.168.1.100"
                required
                className="form-input"
              />
              <small className="help-text">
                IP ou nom d'hôte de la cible SMB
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
              <label htmlFor="domain">Domaine</label>
              <input
                type="text"
                id="domain"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="WORKGROUP"
                className="form-input"
              />
              <small className="help-text">
                Domaine Windows ou Active Directory
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="workgroup">Groupe de travail</label>
              <input
                type="text"
                id="workgroup"
                value={workgroup}
                onChange={(e) => setWorkgroup(e.target.value)}
                placeholder="WORKGROUP"
                className="form-input"
              />
              <small className="help-text">
                Groupe de travail Windows
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="outputFile">Fichier de sortie</label>
              <input
                type="text"
                id="outputFile"
                value={outputFile}
                onChange={(e) => setOutputFile(e.target.value)}
                placeholder="enum4linux_scan.txt"
                className="form-input"
              />
              <small className="help-text">
                Fichier pour sauvegarder les résultats
              </small>
            </div>
          </div>
        </div>

        <div className="options-section">
          <div className="options-header">
            <h4>Options d'énumération</h4>
          </div>
          
          <div className="options-grid">
            <div className="option-group">
              <label className="checkbox-group">
                <input
                  type="checkbox"
                  checked={enumerateUsers}
                  onChange={(e) => setEnumerateUsers(e.target.checked)}
                />
                Énumérer les utilisateurs
              </label>
              <small className="help-text">
                Récupérer la liste des utilisateurs
              </small>
            </div>

            <div className="option-group">
              <label className="checkbox-group">
                <input
                  type="checkbox"
                  checked={enumerateGroups}
                  onChange={(e) => setEnumerateGroups(e.target.checked)}
                />
                Énumérer les groupes
              </label>
              <small className="help-text">
                Récupérer la liste des groupes
              </small>
            </div>

            <div className="option-group">
              <label className="checkbox-group">
                <input
                  type="checkbox"
                  checked={enumerateShares}
                  onChange={(e) => setEnumerateShares(e.target.checked)}
                />
                Énumérer les partages
              </label>
              <small className="help-text">
                Récupérer la liste des partages réseau
              </small>
            </div>

            <div className="option-group">
              <label className="checkbox-group">
                <input
                  type="checkbox"
                  checked={enumerateOs}
                  onChange={(e) => setEnumerateOs(e.target.checked)}
                />
                Énumérer les informations OS
              </label>
              <small className="help-text">
                Récupérer les informations système
              </small>
            </div>

            <div className="option-group">
              <label className="checkbox-group">
                <input
                  type="checkbox"
                  checked={enumeratePolicies}
                  onChange={(e) => setEnumeratePolicies(e.target.checked)}
                />
                Énumérer les politiques
              </label>
              <small className="help-text">
                Récupérer les politiques de sécurité
              </small>
            </div>

            <div className="option-group">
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
          </div>
        </div>

        {/* Prévisualisation de la commande */}
        <div className="command-preview">
          <h4>Commande générée :</h4>
          <code>{generateEnum4linuxCommand()}</code>
        </div>

        <div className="form-actions">
          <button 
            type="submit"
            disabled={!target.trim()}
            className="submit-button"
          >
            Lancer Enum4linux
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

export default Enum4linux; 