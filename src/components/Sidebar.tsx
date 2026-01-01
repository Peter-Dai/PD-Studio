import React from 'react';
import './Sidebar.css';

interface SidebarProps {
  activeMenu: string;
  onMenuChange: (menu: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeMenu, onMenuChange }) => {
  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>PD Studio</h2>
      </div>
      <nav className="sidebar-nav">
        <div className="nav-section">
          <div className="nav-section-title">工作一下</div>
          <div
            className={`nav-item ${activeMenu === 'weekly-report' ? 'active' : ''}`}
            onClick={() => onMenuChange('weekly-report')}
          >
            写个周报
          </div>
        </div>
      </nav>
    </div>
  );
};

export default Sidebar;

