import React, { useState, useEffect } from 'react';
import ScheduleConfigModal from './ScheduleConfigModal';
import DuplicateItemsList from './DuplicateItemsList';
import './AnalyzeReportSection.css';

interface AnalyzeReportSectionProps {
  onAnalyzeReport: () => Promise<any>;
  loading: boolean;
}

const AnalyzeReportSection: React.FC<AnalyzeReportSectionProps> = ({
  onAnalyzeReport,
  loading,
}) => {
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showSendScheduleModal, setShowSendScheduleModal] = useState(false);
  const [scheduleConfig, setScheduleConfig] = useState<any>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [canSend, setCanSend] = useState(false);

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

  const handleAnalyze = async () => {
    const result = await onAnalyzeReport();
    if (result) {
      setAnalysisResult(result);
      setCanSend(result.duplicateItems.length === 0);
    }
  };

  const handleApprove = () => {
    setCanSend(true);
  };

  const handleSend = async () => {
    if (!analysisResult || !canSend) {
      alert('请先完成分析并确认通过');
      return;
    }

    try {
      const result = await window.electronAPI.sendWeeklyReport({
        title: analysisResult.currentReportTitle,
        content: '周报内容', // 这里需要从CF获取实际内容
      });

      if (result.success) {
        alert('周报已发送到邮件草稿箱');
      } else {
        alert(`发送失败: ${result.message}`);
      }
    } catch (error: any) {
      alert(`发送失败: ${error.message}`);
    }
  };

  return (
    <div className="analyze-report-section">
      <div className="section-header">
        <h2>汇总和分析周报</h2>
      </div>
      
      <div className="section-content">
        <div className="action-buttons">
          <button
            className="btn btn-primary"
            onClick={handleAnalyze}
            disabled={loading}
          >
            {loading ? '分析中...' : '汇总和分析周报'}
          </button>
          
          <button
            className="btn btn-secondary"
            onClick={() => setShowScheduleModal(true)}
          >
            定时分析设置
          </button>
          
          <button
            className="btn btn-secondary"
            onClick={() => setShowSendScheduleModal(true)}
          >
            定时发送设置
          </button>
        </div>
        
        {analysisResult && (
          <div className="analysis-result">
            <h3>分析结果</h3>
            <p>当前周报: {analysisResult.currentReportTitle}</p>
            <p>上次周报: {analysisResult.previousReportTitle}</p>
            
            {analysisResult.duplicateItems.length > 0 ? (
              <div className="duplicate-warning">
                <p className="warning-text">
                  发现 {analysisResult.duplicateItems.length} 项重复内容，需要确认：
                </p>
                <DuplicateItemsList items={analysisResult.duplicateItems} />
                <button
                  className="btn btn-success"
                  onClick={handleApprove}
                  style={{ marginTop: '16px' }}
                >
                  确认通过
                </button>
              </div>
            ) : (
              <p className="success-text">✓ 未发现重复内容</p>
            )}
            
            <button
              className="btn btn-primary"
              onClick={handleSend}
              disabled={!canSend}
              style={{ marginTop: '16px' }}
            >
              发送周报
            </button>
          </div>
        )}
        
        <div className="info-text">
          <p>• 手动分析：点击"汇总和分析周报"按钮立即分析</p>
          <p>• 定时分析：设置定时任务，系统将自动分析周报</p>
          <p>• 定时发送：设置定时任务，系统将自动发送周报</p>
        </div>
      </div>
      
      {showScheduleModal && (
        <ScheduleConfigModal
          type="analyze"
          scheduleConfig={scheduleConfig}
          onClose={() => setShowScheduleModal(false)}
          onSave={async (config) => {
            await window.electronAPI.updateScheduleConfig(config);
            await loadScheduleConfig();
            setShowScheduleModal(false);
          }}
        />
      )}
      
      {showSendScheduleModal && (
        <ScheduleConfigModal
          type="send"
          scheduleConfig={scheduleConfig}
          onClose={() => setShowSendScheduleModal(false)}
          onSave={async (config) => {
            await window.electronAPI.updateScheduleConfig(config);
            await loadScheduleConfig();
            setShowSendScheduleModal(false);
          }}
        />
      )}
    </div>
  );
};

export default AnalyzeReportSection;

