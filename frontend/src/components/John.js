import React, { useState } from 'react';
import './Tools.css';

const John = ({ onSubmit }) => {
  const [hashFile, setHashFile] = useState('');
  const [wordlist, setWordlist] = useState('');
  const [format, setFormat] = useState('');
  const [session, setSession] = useState('');
  const [mode, setMode] = useState('wordlist');
  const [mask, setMask] = useState('?a?a?a?a?a?a');
  const [incrementalCharset, setIncrementalCharset] = useState('ASCII');
  const [rules, setRules] = useState(false);
  const [maxLength, setMaxLength] = useState(8);
  const [minLength, setMinLength] = useState(1);
  const [error, setError] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!hashFile.trim()) {
      setError('Le fichier de hash est requis');
      return;
    }
    
    setError(null);
    
    const johnData = {
      hash_file: hashFile.trim(),
      wordlist: wordlist.trim() || undefined,
      format: format.trim() || undefined,
      session: session.trim() || undefined,
      mode: mode,
      mask: mode === 'mask' ? mask : undefined,
      incremental_charset: mode === 'incremental' ? incrementalCharset : undefined,
      rules: mode === 'wordlist' || mode === 'rules' ? rules : undefined,
      max_length: mode === 'incremental' ? maxLength : undefined,
      min_length: mode === 'incremental' ? minLength : undefined
    };
    
    onSubmit(johnData);
  };

  const generateJohnCommand = () => {
    let command = 'john';
    
    if (format.trim()) {
      command += ` --format=${format.trim()}`;
    }
    
    if (session.trim()) {
      command += ` --session=${session.trim()}`;
    }
    
    switch (mode) {
      case 'wordlist':
        if (wordlist.trim()) {
          command += ` --wordlist=${wordlist.trim()}`;
        } else {
          command += ` --wordlist=/usr/share/wordlists/rockyou.txt`;
        }
        if (rules) {
          command += ' --rules';
        }
        break;
        
      case 'incremental':
        command += ` --incremental=${incrementalCharset}`;
        if (minLength > 1) {
          command += ` --min-length=${minLength}`;
        }
        if (maxLength < 8) {
          command += ` --max-length=${maxLength}`;
        }
        break;
        
      case 'mask':
        command += ` --mask="${mask}"`;
        break;
        
      case 'rules':
        if (wordlist.trim()) {
          command += ` --wordlist=${wordlist.trim()}`;
        } else {
          command += ` --wordlist=/usr/share/wordlists/rockyou.txt`;
        }
        command += ' --rules';
        break;
    }
    
    command += ` hash_file.txt`;
    
    return command;
  };

  const clearForm = () => {
    setHashFile('');
    setWordlist('');
    setFormat('');
    setSession('');
    setMode('wordlist');
    setMask('?a?a?a?a?a?a');
    setIncrementalCharset('ASCII');
    setRules(false);
    setMaxLength(8);
    setMinLength(1);
    setError(null);
  };

  const commonFormats = [
    { value: 'raw-md5', label: 'MD5 (raw)' },
    { value: 'raw-sha1', label: 'SHA1 (raw)' },
    { value: 'raw-sha256', label: 'SHA256 (raw)' },
    { value: 'nt', label: 'Windows NT/LM' },
    { value: 'lm', label: 'Windows LM' },
    { value: 'md5crypt', label: 'MD5 Crypt' },
    { value: 'sha512crypt', label: 'SHA512 Crypt' },
    { value: 'bcrypt', label: 'BCrypt' }
  ];

  const commonWordlists = [
    '/usr/share/wordlists/rockyou.txt',
    '/usr/share/wordlists/fasttrack.txt',
    '/usr/share/wordlists/seclists-1m.txt',
    '/usr/share/wordlists/bruteforce.txt',
    '/usr/share/wordlists/common.txt',
    '/usr/share/wordlists/test.txt'
  ];

  const charsets = [
    { value: 'ASCII', label: 'ASCII (tous les caractères)' },
    { value: 'Alnum', label: 'Alphanumérique' },
    { value: 'Alpha', label: 'Alphabétique' },
    { value: 'Lower', label: 'Minuscules' },
    { value: 'Upper', label: 'Majuscules' },
    { value: 'Digits', label: 'Chiffres uniquement' }
  ];

  const commonMasks = [
    { value: '?a?a?a?a?a?a', label: '6 caractères alphanumériques' },
    { value: '?a?a?a?a?a', label: '5 caractères alphanumériques' },
    { value: '?a?a?a?a', label: '4 caractères alphanumériques' },
    { value: '?d?d?d?d?d?d', label: '6 chiffres' },
    { value: '?l?l?l?l?l?l', label: '6 minuscules' },
    { value: 'password?d?d', label: 'password + 2 chiffres' },
    { value: 'admin?d?d?d', label: 'admin + 3 chiffres' }
  ];

  return (
    <div className="tool-container">
      <div className="tool-header">
        <h2>John the Ripper - Crackage de mots de passe</h2>
        <p>Outil de crackage de mots de passe hashés avec options de bruteforce avancées</p>
      </div>

      {error && (
        <div className="error-display">
          <div className="error-icon">⚠️</div>
          <div className="error-text">{error}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="tool-form">
        <div className="form-group">
          <label htmlFor="hashFile">
            Fichier de hash <span className="required">*</span>
          </label>
          <textarea
            id="hashFile"
            value={hashFile}
            onChange={(e) => setHashFile(e.target.value)}
            placeholder="Collez vos hashes ici (un par ligne)&#10;Exemple:&#10;5f4dcc3b5aa765d61d8327deb882cf99&#10;7c4a8d09ca3762af61e59520943dc26494f8941b"
            required
            className="form-input"
            rows="6"
          />
          <small className="help-text">
            Collez les hashes à cracker (un par ligne). John détectera automatiquement le format.
          </small>
        </div>

        <div className="form-group">
          <label htmlFor="mode">Mode de crackage</label>
          <select
            id="mode"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="form-select"
          >
            <option value="wordlist">Wordlist (recommandé)</option>
            <option value="incremental">Bruteforce incrémental</option>
            <option value="mask">Masques</option>
            <option value="rules">Règles de transformation</option>
          </select>
          <small className="help-text">
            Choisissez la méthode de crackage appropriée
          </small>
        </div>

        {/* Options spécifiques au mode wordlist */}
        {mode === 'wordlist' && (
          <div className="form-row">
            <div className="form-group">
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
                Chemin vers le fichier wordlist
              </small>
            </div>

            <div className="form-group">
              <label htmlFor="format">Format de hash</label>
              <select
                id="format"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="form-select"
              >
                <option value="">Auto-détection</option>
                {commonFormats.map(fmt => (
                  <option key={fmt.value} value={fmt.value}>
                    {fmt.label}
                  </option>
                ))}
              </select>
              <small className="help-text">
                Format spécifique du hash
              </small>
            </div>
          </div>
        )}

        {/* Options spécifiques au mode incremental */}
        {mode === 'incremental' && (
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="incrementalCharset">Jeu de caractères</label>
              <select
                id="incrementalCharset"
                value={incrementalCharset}
                onChange={(e) => setIncrementalCharset(e.target.value)}
                className="form-select"
              >
                {charsets.map(charset => (
                  <option key={charset.value} value={charset.value}>
                    {charset.label}
                  </option>
                ))}
              </select>
              <small className="help-text">
                Type de caractères à utiliser pour le bruteforce
              </small>
            </div>

            <div className="form-group">
              <label htmlFor="minLength">Longueur minimale</label>
              <input
                type="number"
                id="minLength"
                value={minLength}
                onChange={(e) => setMinLength(parseInt(e.target.value))}
                min="1"
                max="8"
                className="form-input"
              />
              <small className="help-text">
                Longueur minimale des mots de passe à tester
              </small>
            </div>

            <div className="form-group">
              <label htmlFor="maxLength">Longueur maximale</label>
              <input
                type="number"
                id="maxLength"
                value={maxLength}
                onChange={(e) => setMaxLength(parseInt(e.target.value))}
                min="1"
                max="8"
                className="form-input"
              />
              <small className="help-text">
                Longueur maximale des mots de passe à tester
              </small>
            </div>
          </div>
        )}

        {/* Options spécifiques au mode mask */}
        {mode === 'mask' && (
          <div className="form-group">
            <label htmlFor="mask">Masque</label>
            <input
              type="text"
              id="mask"
              value={mask}
              onChange={(e) => setMask(e.target.value)}
              placeholder="?a?a?a?a?a?a"
              className="form-input"
            />
            <small className="help-text">
              Masque pour générer les mots de passe (?a=alphanumérique, ?d=chiffre, ?l=minuscule, ?u=majuscule)
            </small>
          </div>
        )}

        {/* Options communes */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="session">Nom de session</label>
            <input
              type="text"
              id="session"
              value={session}
              onChange={(e) => setSession(e.target.value)}
              placeholder="session_name"
              className="form-input"
            />
            <small className="help-text">
              Nom de session pour reprendre plus tard
            </small>
          </div>

          {(mode === 'wordlist' || mode === 'rules') && (
            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={rules}
                  onChange={(e) => setRules(e.target.checked)}
                  className="form-checkbox"
                />
                Appliquer les règles de transformation
              </label>
              <small className="help-text">
                Transforme les mots de la wordlist (majuscules, chiffres, etc.)
              </small>
            </div>
          )}
        </div>

        {/* Wordlists communes pour les modes wordlist et rules */}
        {(mode === 'wordlist' || mode === 'rules') && (
          <div className="options-section">
            <div className="options-header">
              <h4>Wordlists communes</h4>
              <button type="button" onClick={clearForm} className="clear-button">
                Effacer tout
              </button>
            </div>
            
            <div className="options-grid">
              {commonWordlists.map(wl => (
                <div key={wl} className="option-group">
                  <button
                    type="button"
                    onClick={() => setWordlist(wl)}
                    className="quick-btn"
                  >
                    {wl.split('/').pop()}
                  </button>
                  <small className="help-text">
                    {wl}
                  </small>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Masques communs pour le mode mask */}
        {mode === 'mask' && (
          <div className="options-section">
            <div className="options-header">
              <h4>Masques communs</h4>
            </div>
            
            <div className="options-grid">
              {commonMasks.map(maskOption => (
                <div key={maskOption.value} className="option-group">
                  <button
                    type="button"
                    onClick={() => setMask(maskOption.value)}
                    className="quick-btn"
                  >
                    {maskOption.label}
                  </button>
                  <small className="help-text">
                    {maskOption.value}
                  </small>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Prévisualisation de la commande */}
        <div className="command-preview">
          <h4>Commande générée :</h4>
          <code>{generateJohnCommand()}</code>
        </div>

        <div className="form-actions">
          <button
            type="submit"
            disabled={!hashFile.trim()}
            className="submit-button"
          >
            Lancer le crackage
          </button>
        </div>
      </form>
    </div>
  );
};

export default John; 