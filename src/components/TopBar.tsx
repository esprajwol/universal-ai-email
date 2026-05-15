'use client';

import { useState, useEffect, useRef } from 'react';
import { useEmailStore } from '@/stores/emailStore';
import { Menu, Search, RefreshCw, ArrowLeft } from 'lucide-react';

export default function TopBar() {
  const {
    viewMode, searchQuery, setSearchQuery, toggleSidebar,
    selectEmail, setViewMode, isRefreshing,
  } = useEmailStore();
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const debounceRef = useRef<NodeJS.Timeout>(undefined);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearchQuery(localQuery);
    }, 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [localQuery, setSearchQuery]);

  const handleBack = () => {
    if (viewMode === 'email') {
      selectEmail(null);
    } else if (viewMode === 'compose') {
      setViewMode('inbox');
    }
  };

  return (
    <div className="top-bar">
      {viewMode === 'inbox' ? (
        <button className="menu-btn" onClick={toggleSidebar}>
          <Menu size={22} />
        </button>
      ) : (
        <button className="back-btn" onClick={handleBack} style={{ display: 'flex' }}>
          <ArrowLeft size={22} />
        </button>
      )}

      <div className="search-bar">
        <Search size={18} />
        <input
          type="text"
          placeholder="Search emails..."
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
        />
      </div>

      <div className="top-bar-actions">
        <button className={`icon-btn ${isRefreshing ? 'active' : ''}`} title="Refresh">
          <RefreshCw size={18} className={isRefreshing ? 'spinning' : ''} />
        </button>
      </div>
    </div>
  );
}
