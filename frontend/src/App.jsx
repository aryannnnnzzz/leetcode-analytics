import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchUserData, downloadPDF } from './services/api';
import Dashboard from './components/Dashboard';
import { Search, Download, SquareTerminal, Sparkles, ShieldCheck, ArrowLeftRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import './index.css';

function App() {
  const [username, setUsername] = useState('');
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!username.trim()) return;

    setLoading(true);
    setError('');

    try {
      const data = await fetchUserData(username);
      setUserData(data);
    } catch (err) {
      setError('Failed to fetch user data. Check username or API connection.');
      setUserData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="header-brand">
          <div className="brand-icon">
            <SquareTerminal color="#38bdf8" size={28} />
          </div>
          <div>
            <p className="eyebrow">Intelligence Layer</p>
            <h1>LC Metrics Pro</h1>
          </div>
        </div>

        <form className="search-shell" onSubmit={handleSearch}>
          <div className="search-container">
            <Search color="#a1a1aa" size={18} />
            <input
              type="text"
              className="search-input"
              placeholder="Search LeetCode username..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <button type="submit" className="search-btn" disabled={loading}>
            {loading ? '...' : 'Analyze'}
          </button>
        </form>

        <div className="header-actions">
          <Link to="/compare" className="action-btn compare-link">
            <ArrowLeftRight size={16} />
            Compare
          </Link>
          <button
            className="action-btn"
            onClick={() => userData && downloadPDF(username)}
            disabled={!userData}
          >
            <Download size={16} />
            Export PDF
          </button>
        </div>
      </header>

      <main className="main-content">
        <section className="hero-panel">
          <div className="hero-copy">
            <p className="eyebrow">LeetCode performance, reimagined</p>
            <h2>Turn raw submissions into a growth strategy.</h2>
            <p>
              Discover your current strengths, identify weak areas, and see how your consistency and contest performance evolve over time.
            </p>
          </div>
        </section>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="message-card error-card"
            >
              {error}
            </motion.div>
          )}

          {!userData && !loading && !error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="empty-state"
            >
              <SquareTerminal size={64} />
              <h2>Awaiting target profile...</h2>
              <p>Enter a username to initialize your immersive analytics view.</p>
            </motion.div>
          )}

          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="empty-state loading-state"
            >
              <div className="spinner" />
              <h2>Establishing connection...</h2>
              <p>Gathering profile signals, contest history, and topic strength.</p>
            </motion.div>
          )}

          {userData && !loading && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
            >
              <Dashboard data={userData} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;
