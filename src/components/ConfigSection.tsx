import React, { useState, useEffect } from 'react';
import './ConfigSection.css';

interface ConfigSectionProps {
  config: {
    cfTemplateUrl: string;
    cfStorageUrl: string;
    cfUsername?: string;
    cfPassword?: string;
    cfBaseUrl?: string;
  };
  onConfigChange: (config: any) => void;
}

const ConfigSection: React.FC<ConfigSectionProps> = ({ config, onConfigChange }) => {
  const [localConfig, setLocalConfig] = useState(config);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const handleSave = async () => {
    try {
      await window.electronAPI.updateConfig(localConfig);
      onConfigChange(localConfig);
      setIsEditing(false);
      alert('配置保存成功');
    } catch (error: any) {
      alert(`保存失败: ${error.message}`);
    }
  };

  const handleCancel = () => {
    setLocalConfig(config);
    setIsEditing(false);
  };

  return (
    <div className="config-section">
      <div className="section-header">
        <h2>配置</h2>
        {!isEditing ? (
          <button className="btn btn-primary" onClick={() => setIsEditing(true)}>
            编辑配置
          </button>
        ) : (
          <div className="button-group">
            <button className="btn btn-success" onClick={handleSave}>
              保存
            </button>
            <button className="btn btn-secondary" onClick={handleCancel}>
              取消
            </button>
          </div>
        )}
      </div>
      
      <div className="config-form">
        <div className="form-group">
          <label>CF模板地址</label>
          <input
            type="text"
            value={localConfig.cfTemplateUrl || ''}
            onChange={(e) => setLocalConfig({ ...localConfig, cfTemplateUrl: e.target.value })}
            disabled={!isEditing}
            className="form-input"
            placeholder="https://cf.cai-inc.com/pages/viewpage.action?pageId=115450799"
          />
        </div>
        
        <div className="form-group">
          <label>周报存放目录</label>
          <input
            type="text"
            value={localConfig.cfStorageUrl || ''}
            onChange={(e) => setLocalConfig({ ...localConfig, cfStorageUrl: e.target.value })}
            disabled={!isEditing}
            className="form-input"
            placeholder="https://cf.cai-inc.com/pages/viewpage.action?pageId=115450798"
          />
        </div>

        <div className="form-group">
          <label>CF用户名</label>
          <input
            type="text"
            value={localConfig.cfUsername || ''}
            onChange={(e) => setLocalConfig({ ...localConfig, cfUsername: e.target.value })}
            disabled={!isEditing}
            className="form-input"
            placeholder="请输入CF用户名"
          />
        </div>

        <div className="form-group">
          <label>CF密码</label>
          <input
            type="password"
            value={localConfig.cfPassword || ''}
            onChange={(e) => setLocalConfig({ ...localConfig, cfPassword: e.target.value })}
            disabled={!isEditing}
            className="form-input"
            placeholder="请输入CF密码"
          />
        </div>

        <div className="form-group">
          <label>CF基础URL（可选）</label>
          <input
            type="text"
            value={localConfig.cfBaseUrl || ''}
            onChange={(e) => setLocalConfig({ ...localConfig, cfBaseUrl: e.target.value })}
            disabled={!isEditing}
            className="form-input"
            placeholder="https://cf.cai-inc.com"
          />
        </div>
      </div>
    </div>
  );
};

export default ConfigSection;

