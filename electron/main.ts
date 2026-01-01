import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { Scheduler } from './scheduler';
import { CFService } from './services/cfService';
import { EmailService } from './services/emailService';
import { ConfigService } from './services/configService';

let mainWindow: BrowserWindow | null = null;
let scheduler: Scheduler | null = null;

function createWindow() {
  const isDev = process.env.NODE_ENV === 'development';
  
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist-react/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();
  
  // 初始化调度器
  scheduler = new Scheduler();
  scheduler.initialize();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC 处理器
const configService = new ConfigService();
const cfService = new CFService();
const emailService = new EmailService();

// 配置相关
ipcMain.handle('get-config', async () => {
  return configService.getConfig();
});

ipcMain.handle('update-config', async (_, config) => {
  return configService.updateConfig(config);
});

// 周报创建
ipcMain.handle('create-weekly-report', async () => {
  const config = configService.getConfig();
  return await cfService.createWeeklyReport(config);
});

// 周报汇总和分析
ipcMain.handle('analyze-weekly-reports', async () => {
  const config = configService.getConfig();
  return await cfService.analyzeWeeklyReports(config);
});

// 发送周报
ipcMain.handle('send-weekly-report', async (_, reportData) => {
  const config = configService.getConfig();
  return await emailService.sendReportToDraft(reportData, config);
});

// 定时任务相关
ipcMain.handle('get-schedule-config', async () => {
  return scheduler?.getScheduleConfig() || {};
});

ipcMain.handle('update-schedule-config', async (_, scheduleConfig) => {
  if (scheduler) {
    scheduler.updateScheduleConfig(scheduleConfig);
    return { success: true };
  }
  return { success: false };
});

