import React, { useState, useEffect } from 'react';
import CreateReportSection from '../components/CreateReportSection';
import AnalyzeReportSection from '../components/AnalyzeReportSection';
import ConfigSection from '../components/ConfigSection';
import './WeeklyReportPage.css';

const WeeklyReportPage: React.FC = () => {
  const [config, setConfig] = useState({
    cfTemplateUrl: '',
    cfStorageUrl: '',
    cfUsername: '',
    cfPassword: '',
    cfBaseUrl: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const configData = await window.electronAPI.getConfig();
      setConfig(configData);
    } catch (error) {
      console.error('加载配置失败:', error);
    }
  };

  const handleCreateReport = async () => {
    setLoading(true);
    try {
      const result = await window.electronAPI.createWeeklyReport();
      if (result.success) {
        const message = result.pageUrl 
          ? `周报创建成功！\n标题: ${result.title}\n页面链接: ${result.pageUrl}`
          : `周报创建成功: ${result.title || result.message}`;
        alert(message);
        // 如果成功，可以打开页面链接
        if (result.pageUrl) {
          const openLink = confirm(`${message}\n\n是否在浏览器中打开该页面？`);
          if (openLink) {
            // 通过主进程打开链接
            window.open(result.pageUrl, '_blank');
          }
        }
      } else {
        alert(`创建失败: ${result.message}`);
      }
    } catch (error: any) {
      alert(`创建失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeReport = async () => {
    setLoading(true);
    try {
      const result = await window.electronAPI.analyzeWeeklyReports();
      return result;
    } catch (error: any) {
      alert(`分析失败: ${error.message}`);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="weekly-report-page">
      <h1 className="page-title">写个周报</h1>
      
      <ConfigSection config={config} onConfigChange={setConfig} />
      
      <div className="action-sections">
        <CreateReportSection
          onCreateReport={handleCreateReport}
          loading={loading}
        />
        
        <AnalyzeReportSection
          onAnalyzeReport={handleAnalyzeReport}
          loading={loading}
        />
      </div>
    </div>
  );
};

export default WeeklyReportPage;

