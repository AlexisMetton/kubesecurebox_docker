import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import Nmap from './components/Nmap';
import Hydra from './components/Hydra';
import SQLMap from './components/SQLMap';
import John from './components/John';
import Aircrack from './components/Aircrack';
import Gobuster from './components/Gobuster';
import Nikto from './components/Nikto';
import WPScan from './components/WPScan';
import Enum4linux from './components/Enum4linux';
import CrackMapExec from './components/CrackMapExec';
import History from './components/History';
import VPNStatus from './components/VPNStatus';

// Utiliser l'URL via Nginx (URL relative pour éviter les problèmes de CORS)
const API_BASE_URL = process.env.REACT_APP_API_URL || '';

function App() {
  const [tools, setTools] = useState([]);
  const [selectedTool, setSelectedTool] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTasks, setActiveTasks] = useState({});
  const [currentView, setCurrentView] = useState('tools'); // 'tools', 'history'
  const [menuOpen, setMenuOpen] = useState(false); // État pour le menu burger

  useEffect(() => {
    fetchTools();
  }, []);

  const fetchTools = async () => {
    try {
      const response = await axios.get('/api/tools');
      setTools(response.data.tools);
    } catch (error) {
      console.error('Error fetching tools:', error);
      setError('Erreur lors du chargement des outils');
    }
  };

  const executeTool = async (toolId, params) => {
    setLoading(true);
    setError(null);
    setResults(null);
    
    try {
      const response = await axios.post(
        `/api/tools/${toolId}/execute`,
        params
      );
      
      const taskId = response.data.task_id;
      setActiveTasks(prev => ({ ...prev, [taskId]: { toolId, params } }));
      
      // Polling pour les résultats
      pollResults(toolId, taskId);
      
    } catch (error) {
      console.error('Error executing tool:', error);
      setError(error.response?.data?.detail || 'Erreur lors de l\'exécution de l\'outil');
      setLoading(false);
    }
  };

  const pollResults = async (toolId, taskId) => {
    const maxAttempts = 150; // 5 minutes avec 2 secondes d'intervalle
    let attempts = 0;
    
    const poll = async () => {
      try {
        const response = await axios.get(
          `/api/tools/${toolId}/status/${taskId}`
        );
        
        const status = response.data;
        
        if (status.status === 'completed') {
          setResults(status);
          setLoading(false);
          setActiveTasks(prev => {
            const newTasks = { ...prev };
            delete newTasks[taskId];
            return newTasks;
          });
        } else if (status.status === 'failed') {
          setResults(status);
          setError(status.error || 'L\'outil a échoué');
          setLoading(false);
          setActiveTasks(prev => {
            const newTasks = { ...prev };
            delete newTasks[taskId];
            return newTasks;
          });
        } else if (attempts < maxAttempts) {
          attempts++;
          setTimeout(poll, 2000);
        } else {
          setError('Timeout - L\'exécution a pris trop de temps');
          setLoading(false);
          setActiveTasks(prev => {
            const newTasks = { ...prev };
            delete newTasks[taskId];
            return newTasks;
          });
        }
      } catch (error) {
        console.error('Error polling results:', error);
        setError('Erreur lors de la récupération des résultats');
        setLoading(false);
        setActiveTasks(prev => {
          const newTasks = { ...prev };
          delete newTasks[taskId];
          return newTasks;
        });
      }
    };
    
    poll();
  };

  const handleToolSubmit = (e, toolId) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const params = {};
    
    // Récupérer les paramètres du formulaire
    for (let [key, value] of formData.entries()) {
      if (value.trim()) {
        params[key] = value.trim();
      }
    }
    
    executeTool(toolId, params);
    setSelectedTool(null); // Fermer le modal après lancement
  };

  const handleSQLMapSubmit = (sqlmapData) => {
    executeTool('sqlmap', sqlmapData);
    setSelectedTool(null); // Fermer le modal après lancement
  };

  const handleNmapSubmit = (nmapData) => {
    executeTool('nmap', nmapData);
    setSelectedTool(null); // Fermer le modal après lancement
  };

  const handleHydraSubmit = (hydraData) => {
    executeTool('hydra', hydraData);
    setSelectedTool(null); // Fermer le modal après lancement
  };

  const handleJohnSubmit = (johnData) => {
    executeTool('john', johnData);
    setSelectedTool(null);
  };

  const handleAircrackSubmit = (aircrackData) => {
    executeTool('aircrack-ng', aircrackData);
    setSelectedTool(null);
  };

  const handleGobusterSubmit = (gobusterData) => {
    executeTool('gobuster', gobusterData);
    setSelectedTool(null);
  };

  const handleNiktoSubmit = (niktoData) => {
    executeTool('nikto', niktoData);
    setSelectedTool(null);
  };

  const handleWPScanSubmit = (wpscanData) => {
    executeTool('wpscan', wpscanData);
    setSelectedTool(null);
  };

  const handleEnum4linuxSubmit = (enum4linuxData) => {
    executeTool('enum4linux', enum4linuxData);
    setSelectedTool(null);
  };

  const handleCrackMapExecSubmit = (crackmapexecData) => {
    executeTool('crackmapexec', crackmapexecData);
    setSelectedTool(null);
  };

  return (
    <div className="App">
      <header className="App-header">
        <div className='header-container'>
          <div className='header-title'>
            <a href="/" className='link-logo'>
              <img src="/logo-kubesecurebox.jpg" alt="KubeSecureBox" className="logo" />
              <div className='header-title-text'>
                <h1>KubeSecureBox</h1>
                <p className='subtitle'>Plateforme Red Team </p>
              </div>
            </a>
          </div>
          
          {/* Menu burger pour mobile/tablette */}
          <button 
            className="burger-menu-btn"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
          >
            <span className={`burger-line ${menuOpen ? 'open' : ''}`}></span>
            <span className={`burger-line ${menuOpen ? 'open' : ''}`}></span>
            <span className={`burger-line ${menuOpen ? 'open' : ''}`}></span>
          </button>
          
          {/* Overlay pour fermer le menu */}
          {menuOpen && (
            <div 
              className="nav-overlay"
              onClick={() => setMenuOpen(false)}
            ></div>
          )}
          
          {/* Navigation */}
          <nav className={`main-nav ${menuOpen ? 'nav-open' : ''}`}>
            {/* Bouton de fermeture pour mobile uniquement */}
            <button 
              className="nav-close-btn"
              onClick={() => setMenuOpen(false)}
              aria-label="Fermer le menu"
            >
              ×
            </button>
            
            <a 
              href="#tools"
              className={`nav-link ${currentView === 'tools' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                setCurrentView('tools');
                setMenuOpen(false);
              }}
            >
              🛠️ Outils
            </a>
            <a 
              href="#history"
              className={`nav-link ${currentView === 'history' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                setCurrentView('history');
                setMenuOpen(false);
              }}
            >
              📚 Historique
            </a>
          </nav>
        </div>
      </header>

      <main className="App-main">
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* Vue Historique */}
        {currentView === 'history' && (
          <History />
        )}

        {/* Vue Outils */}
        {currentView === 'tools' && (
          <>
            <h2>🛠️ Outils de Pentesting</h2>
            <p className='tools-description'>Sélectionnez un outil pour commencer votre audit de sécurité</p>
            
            {/* Section VPN Status */}
            <VPNStatus />
            <div className="tools-grid">
                      {tools.map(tool => (
              <div key={tool.id} className="tool-card">
                <div className="tool-header">
                  <h3>{tool.name}</h3>
                  <span className="tool-category">{tool.category}</span>
                </div>
                <p>{tool.description}</p>
                <button 
                  onClick={() => setSelectedTool(tool)}
                  className="tool-button"
                >
                  Utiliser
                </button>
              </div>
            ))}
          </div>



        {selectedTool && (
          <div className="tool-modal" onClick={() => setSelectedTool(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <button 
                  onClick={() => setSelectedTool(null)}
                  className="close-button"
                >
                  ×
                </button>
              </div>
              
              {/* Interface unifiée pour tous les outils */}
              {selectedTool.id === 'nmap' ? (
                <Nmap onSubmit={handleNmapSubmit} />
              ) : selectedTool.id === 'hydra' ? (
                <Hydra onSubmit={handleHydraSubmit} />
              ) : selectedTool.id === 'sqlmap' ? (
                <SQLMap onSubmit={handleSQLMapSubmit} />
              ) : selectedTool.id === 'john' ? (
                <John onSubmit={handleJohnSubmit} />
              ) : selectedTool.id === 'aircrack-ng' ? (
                <Aircrack onSubmit={handleAircrackSubmit} />
              ) : selectedTool.id === 'gobuster' ? (
                <Gobuster onSubmit={handleGobusterSubmit} />
              ) : selectedTool.id === 'nikto' ? (
                <Nikto onSubmit={handleNiktoSubmit} />
              ) : selectedTool.id === 'wpscan' ? (
                <WPScan onSubmit={handleWPScanSubmit} />
              ) : selectedTool.id === 'enum4linux' ? (
                <Enum4linux onSubmit={handleEnum4linuxSubmit} />
              ) : selectedTool.id === 'crackmapexec' ? (
                <CrackMapExec onSubmit={handleCrackMapExecSubmit} />
              ) : (
                /* Interface normale pour les autres outils */
                <form onSubmit={(e) => handleToolSubmit(e, selectedTool.id)}>
                  {selectedTool.parameters?.map(param => (
                    <div key={param.name} className="form-group">
                      <label htmlFor={param.name}>
                        {param.description}
                        {param.required && <span className="required">*</span>}
                      </label>
                      <input
                        type={param.type === 'number' ? 'number' : 'text'}
                        id={param.name}
                        name={param.name}
                        required={param.required}
                        placeholder={param.default || param.description}
                        className="form-input"
                      />
                    </div>
                  ))}
                  
                  <div className="form-actions">
                    <button 
                      type="submit" 
                      disabled={loading}
                      className="submit-button"
                    >
                      {loading ? 'Exécution...' : 'Lancer'}
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setSelectedTool(null)}
                      className="cancel-button"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {Object.keys(activeTasks).length > 0 && (
          <div className="active-tasks">
            <h3>Tâches en cours</h3>
            {Object.entries(activeTasks).map(([taskId, task]) => (
              <div key={taskId} className="active-task">
                <span>{task.toolId} - {taskId}</span>
                <span className="task-status">En cours...</span>
              </div>
            ))}
          </div>
        )}

        {results && (
          <div className="results-section">
            <h3>Résultats</h3>
            <div className="results-content">
              {results.result ? (
                <pre className="results-output">{results.result}</pre>
              ) : (
                <p>Aucun résultat disponible</p>
              )}
              {results.error && (
                <div className="results-error">
                  <strong>Erreur:</strong> {results.error}
                </div>
              )}
              {results.duration && (
                <div className="results-meta">
                  <strong>Durée:</strong> {Math.round(results.duration)}s
                </div>
              )}
            </div>
          </div>
        )}
          </>
        )}
      </main>
    </div>
  );
}

export default App; 