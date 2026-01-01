import React, { useState, useEffect } from 'react';
import './ScheduleConfigModal.css';

interface ScheduleConfigModalProps {
  type: 'create' | 'analyze' | 'send';
  scheduleConfig: any;
  onClose: () => void;
  onSave: (config: any) => Promise<void>;
}

const ScheduleConfigModal: React.FC<ScheduleConfigModalProps> = ({
  type,
  scheduleConfig,
  onClose,
  onSave,
}) => {
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<'weekly' | 'monthly'>('weekly');
  const [weeklyConfig, setWeeklyConfig] = useState({
    dayOfWeek: 5,
    hour: 9,
    minute: 0,
  });
  const [monthlyConfig, setMonthlyConfig] = useState({
    dayOfMonth: 1,
    hour: 9,
    minute: 0,
  });

  useEffect(() => {
    if (scheduleConfig) {
      const configKey = type === 'create' ? 'createReport' : type === 'analyze' ? 'analyzeReport' : 'sendReport';
      const config = scheduleConfig[configKey] || {};
      setEnabled(config.enabled || false);
      setMode(config.mode || 'weekly');
      if (config.weekly) {
        setWeeklyConfig(config.weekly);
      }
      if (config.monthly) {
        setMonthlyConfig(config.monthly);
      }
    }
  }, [scheduleConfig, type]);

  const handleSave = async () => {
    const configKey = type === 'create' ? 'createReport' : type === 'analyze' ? 'analyzeReport' : 'sendReport';
    const newConfig = {
      ...scheduleConfig,
      [configKey]: {
        enabled,
        mode,
        weekly: mode === 'weekly' ? weeklyConfig : undefined,
        monthly: mode === 'monthly' ? monthlyConfig : undefined,
      },
    };
    await onSave(newConfig);
  };

  const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            {type === 'create' && '定时创建周报设置'}
            {type === 'analyze' && '定时分析周报设置'}
            {type === 'send' && '定时发送周报设置'}
          </h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body">
          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />
              <span>启用定时任务</span>
            </label>
          </div>
          
          {enabled && (
            <>
              <div className="form-group">
                <label>执行频率</label>
                <div className="radio-group">
                  <label className="radio-label">
                    <input
                      type="radio"
                      value="weekly"
                      checked={mode === 'weekly'}
                      onChange={(e) => setMode(e.target.value as 'weekly' | 'monthly')}
                    />
                    <span>每周</span>
                  </label>
                  <label className="radio-label">
                    <input
                      type="radio"
                      value="monthly"
                      checked={mode === 'monthly'}
                      onChange={(e) => setMode(e.target.value as 'weekly' | 'monthly')}
                    />
                    <span>每月</span>
                  </label>
                </div>
              </div>
              
              {mode === 'weekly' && (
                <div className="form-group">
                  <label>每周设置</label>
                  <div className="form-row">
                    <div className="form-field">
                      <label>星期</label>
                      <select
                        value={weeklyConfig.dayOfWeek}
                        onChange={(e) => setWeeklyConfig({ ...weeklyConfig, dayOfWeek: parseInt(e.target.value) })}
                        className="form-select"
                      >
                        {dayNames.map((name, index) => (
                          <option key={index} value={index}>{name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-field">
                      <label>时</label>
                      <input
                        type="number"
                        min="0"
                        max="23"
                        value={weeklyConfig.hour}
                        onChange={(e) => setWeeklyConfig({ ...weeklyConfig, hour: parseInt(e.target.value) })}
                        className="form-input-number"
                      />
                    </div>
                    <div className="form-field">
                      <label>分</label>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={weeklyConfig.minute}
                        onChange={(e) => setWeeklyConfig({ ...weeklyConfig, minute: parseInt(e.target.value) })}
                        className="form-input-number"
                      />
                    </div>
                  </div>
                </div>
              )}
              
              {mode === 'monthly' && (
                <div className="form-group">
                  <label>每月设置</label>
                  <div className="form-row">
                    <div className="form-field">
                      <label>日期</label>
                      <input
                        type="number"
                        min="1"
                        max="31"
                        value={monthlyConfig.dayOfMonth}
                        onChange={(e) => setMonthlyConfig({ ...monthlyConfig, dayOfMonth: parseInt(e.target.value) })}
                        className="form-input-number"
                      />
                    </div>
                    <div className="form-field">
                      <label>时</label>
                      <input
                        type="number"
                        min="0"
                        max="23"
                        value={monthlyConfig.hour}
                        onChange={(e) => setMonthlyConfig({ ...monthlyConfig, hour: parseInt(e.target.value) })}
                        className="form-input-number"
                      />
                    </div>
                    <div className="form-field">
                      <label>分</label>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={monthlyConfig.minute}
                        onChange={(e) => setMonthlyConfig({ ...monthlyConfig, minute: parseInt(e.target.value) })}
                        className="form-input-number"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            取消
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            保存
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScheduleConfigModal;

