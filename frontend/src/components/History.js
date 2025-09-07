import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Tools.css';
import './History.css';

const History = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [filter, setFilter] = useState('all'); // all, nmap, hydra, sqlmap
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/history');
      setHistory(response.data.history || []);
    } catch (error) {
      console.error('Erreur lors du chargement de l\'historique:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('fr-FR');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return '#27ae60';
      case 'failed': return '#e74c3c';
      case 'running': return '#f39c12';
      default: return '#3498db';
    }
  };

  const getToolIcon = (tool) => {
    switch (tool) {
      case 'nmap': return '🔍';
      case 'hydra': return '🔓';
      case 'sqlmap': return '💉';
      default: return '🛠️';
    }
  };

  const filteredHistory = history.filter(item => {
    const matchesFilter = filter === 'all' || item.tool === filter;
    const matchesSearch = item.target?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.task_id?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleItemClick = (item) => {
    setSelectedItem(item);
  };

  const closeModal = () => {
    setSelectedItem(null);
  };

  if (loading) {
    return (
      <div className="tool-header-history">
        <h2>📚 Historique des scans</h2>
        <p>Chargement de l'historique...</p>
    </div>
    );
  }

  return (
    <div>
      <div className="tool-header-history">
        <h2>📚 Historique des scans</h2>
        <p>Consultez l'historique de tous vos scans et analyses</p>
      </div>

      <div>
        <div className="options-section">
          <div className="options-header">
            <h4>Filtres et recherche</h4>
          </div>
          
          <div className="options-grid">
            <div className="option-group">
              <label htmlFor="search">Rechercher</label>
              <input
                type="text"
                id="search"
                placeholder="Rechercher par cible ou ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input"
              />
              <small className="help-text">
                Recherchez par nom de cible ou ID de tâche
              </small>
            </div>

            <div className="option-group">
              <label htmlFor="filter">Filtrer par outil</label>
              <select
                id="filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="form-select"
              >
                <option value="all">Tous les outils</option>
                <option value="nmap">Nmap</option>
                <option value="hydra">Hydra</option>
                <option value="sqlmap">SQLMap</option>
              </select>
              <small className="help-text">
                Filtrez les résultats par type d'outil
              </small>
            </div>
          </div>
        </div>

        <div className="options-section">
          <div className="options-header">
            <h4>Statistiques</h4>
          </div>
          
          <div className="history-stats-grid">
            <div className="history-stat-card">
              <div className="history-stat-number total">
                {history.length}
              </div>
              <div className="history-stat-label">Total</div>
            </div>
            
            <div className="history-stat-card">
              <div className="history-stat-number success">
                {history.filter(h => h.status === 'completed').length}
              </div>
              <div className="history-stat-label">Réussis</div>
            </div>
            
            <div className="history-stat-card">
              <div className="history-stat-number failed">
                {history.filter(h => h.status === 'failed').length}
              </div>
              <div className="history-stat-label">Échoués</div>
            </div>
          </div>
        </div>
      </div>

      <div className="result-display">
        <h3>Liste des scans</h3>
        <div className="result-content">
          {filteredHistory.length === 0 ? (
            <p className="history-no-results">
              Aucun résultat trouvé
            </p>
          ) : (
            <div className="history-list">
              {filteredHistory.map((item) => (
                <div
                  key={item.task_id}
                  className={`history-item ${item.status}`}
                  onClick={() => handleItemClick(item)}
                >
                  <div className="history-item-header">
                    <span className="history-item-icon">{getToolIcon(item.tool || 'nmap')}</span>
                    <div className="history-item-content">
                      <h4 className="history-item-title">{item.target}</h4>
                      <p className="history-item-meta">
                        ID: {item.task_id} • {formatDate(item.created_at)}
                      </p>
                    </div>
                    <span className={`history-item-status ${item.status}`}>
                      {item.status}
                    </span>
                  </div>
                  <div className="history-item-details">
                    <p><strong>Options:</strong> {item.options}</p>
                    {item.completed_at && (
                      <p><strong>Durée:</strong> {formatDate(item.completed_at)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal pour les détails */}
      {selectedItem && (
        <div className="history-modal-overlay" onClick={closeModal}>
          <div className="history-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="history-modal-header">
              <h3 className="history-modal-title">Détails du scan</h3>
              <button 
                onClick={closeModal}
                className="history-modal-close"
              >
                ×
              </button>
            </div>
            
            <div className="history-modal-body">
              <div className="history-modal-section">
                <h4 className="history-modal-section-title">Informations générales</h4>
                <div className="history-info-grid">
                  <div className="history-info-row">
                    <span className="history-info-label">ID:</span>
                    <span className="history-info-value">{selectedItem.task_id}</span>
                  </div>
                  <div className="history-info-row">
                    <span className="history-info-label">Cible:</span>
                    <span className="history-info-value">{selectedItem.target}</span>
                  </div>
                  <div className="history-info-row">
                    <span className="history-info-label">Options:</span>
                    <span className="history-info-value">{selectedItem.options}</span>
                  </div>
                  <div className="history-info-row">
                    <span className="history-info-label">Statut:</span>
                    <span className={`history-info-status ${selectedItem.status}`}>
                      {selectedItem.status}
                    </span>
                  </div>
                  <div className="history-info-row">
                    <span className="history-info-label">Créé le:</span>
                    <span className="history-info-value">{formatDate(selectedItem.created_at)}</span>
                  </div>
                  {selectedItem.completed_at && (
                    <div className="history-info-row">
                      <span className="history-info-label">Terminé le:</span>
                      <span className="history-info-value">{formatDate(selectedItem.completed_at)}</span>
                    </div>
                  )}
                </div>
              </div>

              {selectedItem.result && (
                <div className="history-modal-section">
                  <h4 className="history-modal-section-title">Résultats</h4>
                  <pre className="history-code-block">{selectedItem.result}</pre>
                </div>
              )}

              {selectedItem.error && (
                <div className="history-modal-section">
                  <h4 className="history-error-title">Erreur</h4>
                  <pre className="history-error-block">{selectedItem.error}</pre>
                </div>
              )}

              {selectedItem.features && selectedItem.features.length > 0 && (
                <div className="history-modal-section">
                  <h4 className="history-modal-section-title">Fonctionnalités utilisées</h4>
                  <ul className="history-features-list">
                    {selectedItem.features.map((feature, index) => (
                      <li key={index}>
                        <strong>{feature.option.name}:</strong> {feature.option.description}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default History; 