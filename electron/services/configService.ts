import Store from 'electron-store';

interface Config {
  cfTemplateUrl: string;
  cfStorageUrl: string;
  cfUsername?: string;
  cfPassword?: string;
  cfBaseUrl?: string;
}

const defaultConfig: Config = {
  cfTemplateUrl: 'https://cf.cai-inc.com/pages/viewpage.action?pageId=115450799',
  cfStorageUrl: 'https://cf.cai-inc.com/pages/viewpage.action?pageId=115450798',
  cfBaseUrl: 'https://cf.cai-inc.com',
};

export class ConfigService {
  private store: Store<Config>;

  constructor() {
    this.store = new Store<Config>({
      name: 'config',
      defaults: defaultConfig,
    });
  }

  getConfig(): Config {
    return this.store.store;
  }

  updateConfig(config: Partial<Config>): void {
    this.store.set(config);
  }
}

