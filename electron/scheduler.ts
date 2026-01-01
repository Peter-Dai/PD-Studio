import * as cron from 'node-cron';

interface ScheduleConfig {
  createReport: {
    enabled: boolean;
    mode: 'weekly' | 'monthly';
    weekly?: {
      dayOfWeek: number; // 0-6, 0=Sunday
      hour: number;
      minute: number;
    };
    monthly?: {
      dayOfMonth: number; // 1-31
      hour: number;
      minute: number;
    };
  };
  analyzeReport: {
    enabled: boolean;
    mode: 'weekly' | 'monthly';
    weekly?: {
      dayOfWeek: number;
      hour: number;
      minute: number;
    };
    monthly?: {
      dayOfMonth: number;
      hour: number;
      minute: number;
    };
  };
  sendReport: {
    enabled: boolean;
    mode: 'weekly' | 'monthly';
    weekly?: {
      dayOfWeek: number;
      hour: number;
      minute: number;
    };
    monthly?: {
      dayOfMonth: number;
      hour: number;
      minute: number;
    };
  };
}

const defaultScheduleConfig: ScheduleConfig = {
  createReport: {
    enabled: true,
    mode: 'weekly',
    weekly: {
      dayOfWeek: 5, // 周五
      hour: 9,
      minute: 0,
    },
  },
  analyzeReport: {
    enabled: true,
    mode: 'weekly',
    weekly: {
      dayOfWeek: 5, // 周五
      hour: 21,
      minute: 0,
    },
  },
  sendReport: {
    enabled: true,
    mode: 'weekly',
    weekly: {
      dayOfWeek: 5, // 周五
      hour: 22,
      minute: 0,
    },
  },
};

export class Scheduler {
  private scheduleConfig: ScheduleConfig;
  private tasks: cron.ScheduledTask[] = [];

  constructor() {
    this.scheduleConfig = defaultScheduleConfig;
  }

  initialize() {
    this.loadScheduleConfig();
    this.setupTasks();
  }

  private loadScheduleConfig() {
    // 从存储中加载配置，这里简化处理
    // 实际应该从electron-store读取
    // 暂时使用默认配置
    this.scheduleConfig = defaultScheduleConfig;
  }

  private setupTasks() {
    // 清除现有任务
    this.tasks.forEach(task => task.stop());
    this.tasks = [];

    // 设置创建周报任务
    if (this.scheduleConfig.createReport.enabled) {
      const cronExpression = this.getCronExpression(this.scheduleConfig.createReport);
      const task = cron.schedule(cronExpression, () => {
        this.onCreateReport();
      }, {
        scheduled: true,
        timezone: 'Asia/Shanghai',
      });
      this.tasks.push(task);
    }

    // 设置分析周报任务
    if (this.scheduleConfig.analyzeReport.enabled) {
      const cronExpression = this.getCronExpression(this.scheduleConfig.analyzeReport);
      const task = cron.schedule(cronExpression, () => {
        this.onAnalyzeReport();
      }, {
        scheduled: true,
        timezone: 'Asia/Shanghai',
      });
      this.tasks.push(task);
    }

    // 设置发送周报任务
    if (this.scheduleConfig.sendReport.enabled) {
      const cronExpression = this.getCronExpression(this.scheduleConfig.sendReport);
      const task = cron.schedule(cronExpression, () => {
        this.onSendReport();
      }, {
        scheduled: true,
        timezone: 'Asia/Shanghai',
      });
      this.tasks.push(task);
    }
  }

  private getCronExpression(config: ScheduleConfig['createReport'] | ScheduleConfig['analyzeReport'] | ScheduleConfig['sendReport']): string {
    if (config.mode === 'weekly' && config.weekly) {
      // cron格式: 秒 分 时 日 月 周
      // 周几: 0=Sunday, 1=Monday, ..., 6=Saturday
      return `${config.weekly.minute} ${config.weekly.hour} * * ${config.weekly.dayOfWeek}`;
    } else if (config.mode === 'monthly' && config.monthly) {
      return `${config.monthly.minute} ${config.monthly.hour} ${config.monthly.dayOfMonth} * *`;
    }
    return '0 9 * * 5'; // 默认周五9点
  }

  private async onCreateReport() {
    const { CFService } = await import('./services/cfService');
    const { ConfigService } = await import('./services/configService');
    const cfService = new CFService();
    const configService = new ConfigService();
    const config = configService.getConfig();
    await cfService.createWeeklyReport(config);
  }

  private async onAnalyzeReport() {
    const { CFService } = await import('./services/cfService');
    const { ConfigService } = await import('./services/configService');
    const cfService = new CFService();
    const configService = new ConfigService();
    const config = configService.getConfig();
    await cfService.analyzeWeeklyReports(config);
  }

  private async onSendReport() {
    // 发送周报逻辑
    console.log('定时发送周报');
  }

  getScheduleConfig(): ScheduleConfig {
    return this.scheduleConfig;
  }

  updateScheduleConfig(config: ScheduleConfig) {
    this.scheduleConfig = config;
    this.setupTasks();
  }
}

