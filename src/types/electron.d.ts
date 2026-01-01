export interface ElectronAPI {
  getConfig: () => Promise<{
    cfTemplateUrl: string;
    cfStorageUrl: string;
    cfUsername?: string;
    cfPassword?: string;
    cfBaseUrl?: string;
  }>;
  updateConfig: (config: {
    cfTemplateUrl?: string;
    cfStorageUrl?: string;
    cfUsername?: string;
    cfPassword?: string;
    cfBaseUrl?: string;
  }) => Promise<void>;
  createWeeklyReport: () => Promise<{
    success: boolean;
    message: string;
    title?: string;
    pageUrl?: string;
  }>;
  analyzeWeeklyReports: () => Promise<{
    duplicateItems: Array<{
      section: string;
      content: string;
      item: string;
    }>;
    currentReportTitle: string;
    previousReportTitle: string;
  }>;
  sendWeeklyReport: (reportData: {
    title: string;
    content: string;
  }) => Promise<{
    success: boolean;
    message: string;
  }>;
  getScheduleConfig: () => Promise<any>;
  updateScheduleConfig: (scheduleConfig: any) => Promise<void>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

