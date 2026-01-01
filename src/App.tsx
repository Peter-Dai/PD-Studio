import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import WeeklyReportPage from './pages/WeeklyReportPage';
import './components/common.css';
import './App.css';

function App() {
  const [activeMenu, setActiveMenu] = useState<string>('weekly-report');

  return (
    <div className="app">
      <Sidebar activeMenu={activeMenu} onMenuChange={setActiveMenu} />
      <div className="app-content">
        {activeMenu === 'weekly-report' && <WeeklyReportPage />}
      </div>
    </div>
  );
}

export default App;

