import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // 配置相关
  getConfig: () => ipcRenderer.invoke('get-config'),
  updateConfig: (config: any) => ipcRenderer.invoke('update-config', config),
  
  // 周报创建
  createWeeklyReport: () => ipcRenderer.invoke('create-weekly-report'),
  
  // 周报汇总和分析
  analyzeWeeklyReports: () => ipcRenderer.invoke('analyze-weekly-reports'),
  
  // 发送周报
  sendWeeklyReport: (reportData: any) => ipcRenderer.invoke('send-weekly-report', reportData),
  
  // 定时任务
  getScheduleConfig: () => ipcRenderer.invoke('get-schedule-config'),
  updateScheduleConfig: (scheduleConfig: any) => ipcRenderer.invoke('update-schedule-config', scheduleConfig),
});

