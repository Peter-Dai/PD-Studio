import React, { useState, useEffect } from 'react';
import ScheduleConfigModal from './ScheduleConfigModal';
import './CreateReportSection.css';

interface CreateReportSectionProps {
  onCreateReport: () => Promise<void>;
  loading: boolean;
}

const CreateReportSection: React.FC<CreateReportSectionProps> = ({
  onCreateReport,
  loading,
}) => {
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleConfig, setScheduleConfig] = useState<any>(null);

  useEffect(() => {
    loadScheduleConfig();
  }, []);

  const loadScheduleConfig = async () => {
    try {
      const config = await window.electronAPI.getScheduleConfig();
      setScheduleConfig(config);
    } catch (error) {
      console.error('加载定时配置失败:', error);
    }
  };

  return (
    <div className="create-report-section">
      <div className="section-header">
        <h2>创建周报</h2>
      </div>
      
      <div className="section-content">
        <div className="action-buttons">
          <button
            className="btn btn-primary"
            onClick={onCreateReport}
            disabled={loading}
          >
            {loading ? '创建中...' : '创建周报'}
          </button>
          
          <button
            className="btn btn-secondary"
            onClick={() => setShowScheduleModal(true)}
          >
            定时创建设置
          </button>
        </div>
        
        <div className="info-text">
          <p>• 手动创建：点击"创建周报"按钮立即创建</p>
          <p>• 定时创建：设置定时任务，系统将自动创建周报</p>
        </div>
      </div>
      
      {showScheduleModal && (
        <ScheduleConfigModal
          type="create"
          scheduleConfig={scheduleConfig}
          onClose={() => setShowScheduleModal(false)}
          onSave={async (config) => {
            await window.electronAPI.updateScheduleConfig(config);
            await loadScheduleConfig();
            setShowScheduleModal(false);
          }}
        />
      )}
    </div>
  );
};

export default CreateReportSection;

