import * as https from 'https';
import * as http from 'http';
import * as cheerio from 'cheerio';
import { format } from 'date-fns';
import { URL } from 'url';

interface Config {
  cfTemplateUrl: string;
  cfStorageUrl: string;
  cfUsername?: string;
  cfPassword?: string;
  cfBaseUrl?: string;
}

interface ReportAnalysis {
  duplicateItems: Array<{
    section: string;
    content: string;
    item: string;
  }>;
  currentReportTitle: string;
  previousReportTitle: string;
}

export class CFService {
  private async fetchUrl(url: string, auth?: { username: string; password: string }): Promise<string> {
    return new Promise((resolve, reject) => {
      const urlObj = new URL(url);
      const client = urlObj.protocol === 'https:' ? https : http;
      
      const headers: any = {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'application/json',
      };

      if (auth) {
        const authString = Buffer.from(`${auth.username}:${auth.password}`).toString('base64');
        headers['Authorization'] = `Basic ${authString}`;
      }
      
      const options = {
        hostname: urlObj.hostname,
        port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
        path: urlObj.pathname + urlObj.search,
        method: 'GET',
        headers,
      };

      const req = client.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            resolve(data);
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${data}`));
          }
        });
      });

      req.on('error', (error) => {
        reject(error);
      });

      req.end();
    });
  }

  private async postJson(url: string, data: any, auth?: { username: string; password: string }): Promise<any> {
    return new Promise((resolve, reject) => {
      const urlObj = new URL(url);
      const client = urlObj.protocol === 'https:' ? https : http;
      
      const postData = JSON.stringify(data);
      
      const headers: any = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      };

      if (auth) {
        const authString = Buffer.from(`${auth.username}:${auth.password}`).toString('base64');
        headers['Authorization'] = `Basic ${authString}`;
      }
      
      const options = {
        hostname: urlObj.hostname,
        port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
        path: urlObj.pathname,
        method: 'POST',
        headers,
      };

      const req = client.request(options, (res) => {
        let responseData = '';
        res.on('data', (chunk) => {
          responseData += chunk;
        });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(responseData));
            } catch (e) {
              resolve(responseData);
            }
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${responseData}`));
          }
        });
      });

      req.on('error', (error) => {
        reject(error);
      });

      req.write(postData);
      req.end();
    });
  }

  private extractPageId(url: string): string | null {
    try {
      const urlObj = new URL(url);
      const pageIdMatch = urlObj.searchParams.get('pageId');
      return pageIdMatch;
    } catch {
      return null;
    }
  }

  private async getPageContent(pageId: string, config: Config): Promise<any> {
    const baseUrl = config.cfBaseUrl || 'https://cf.cai-inc.com';
    const apiUrl = `${baseUrl}/rest/api/content/${pageId}?expand=body.storage,space`;
    
    const auth = config.cfUsername && config.cfPassword 
      ? { username: config.cfUsername, password: config.cfPassword }
      : undefined;

    const response = await this.fetchUrl(apiUrl, auth);
    return JSON.parse(response);
  }

  private async getChildPages(parentPageId: string, config: Config): Promise<any[]> {
    const baseUrl = config.cfBaseUrl || 'https://cf.cai-inc.com';
    const auth = config.cfUsername && config.cfPassword 
      ? { username: config.cfUsername, password: config.cfPassword }
      : undefined;

    let allPages: any[] = [];
    let start = 0;
    const limit = 50;
    let hasMore = true;

    while (hasMore) {
      const apiUrl = `${baseUrl}/rest/api/content/${parentPageId}/child/page?limit=${limit}&start=${start}&expand=body.storage`;
      const response = await this.fetchUrl(apiUrl, auth);
      const data = JSON.parse(response);
      
      if (data.results && data.results.length > 0) {
        allPages = allPages.concat(data.results);
        start += limit;
        hasMore = data.size > start;
      } else {
        hasMore = false;
      }
    }

    return allPages;
  }

  private extractDateFromTitle(title: string): string | null {
    // 匹配格式：政采事业部-政采前端-周报-YYYYMMDD
    const match = title.match(/政采事业部-政采前端-周报-(\d{8})/);
    return match ? match[1] : null;
  }

  private async findCurrentAndPreviousReports(config: Config): Promise<{ current: any | null; previous: any | null }> {
    const storagePageId = this.extractPageId(config.cfStorageUrl);
    if (!storagePageId) {
      throw new Error('无法从存放目录URL中提取页面ID');
    }

    console.log('正在获取存放目录下的所有页面...');
    const allPages = await this.getChildPages(storagePageId, config);
    console.log(`找到 ${allPages.length} 个页面`);

    // 今天的日期
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = format(today, 'yyyyMMdd');
    const todayTime = today.getTime();

    console.log('今天的日期:', todayStr);

    // 筛选出符合周报格式的页面，并解析日期
    const reportPages = allPages
      .map(page => {
        const dateStr = this.extractDateFromTitle(page.title);
        if (!dateStr) {
          console.log(`跳过不符合格式的页面: ${page.title}`);
          return null;
        }
        
        const year = parseInt(dateStr.substring(0, 4));
        const month = parseInt(dateStr.substring(4, 6)) - 1; // 月份从0开始
        const day = parseInt(dateStr.substring(6, 8));
        
        const date = new Date(year, month, day);
        date.setHours(0, 0, 0, 0);
        const dateTime = date.getTime();
        
        // 验证日期是否有效
        if (isNaN(dateTime)) {
          console.warn(`日期解析失败: ${dateStr} from ${page.title}`);
          return null;
        }
        
        return {
          page,
          dateStr,
          date,
          dateTime,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.dateTime - a.dateTime); // 按日期降序排序（最新的在前）

    console.log(`找到 ${reportPages.length} 份符合格式的周报`);
    
    if (reportPages.length > 0) {
      console.log('所有周报日期（降序）:');
      reportPages.forEach((r, index) => {
        const dateObj = new Date(r.dateTime);
        const daysFromToday = Math.floor((todayTime - r.dateTime) / (1000 * 60 * 60 * 24));
        console.log(`  ${index + 1}. ${r.dateStr} (${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}) - ${r.page.title} [距离今天 ${daysFromToday} 天]`);
      });
    }

    if (reportPages.length === 0) {
      return { current: null, previous: null };
    }

    // 找到今天的周报（日期等于今天）
    const currentReport = reportPages.find(r => r.dateStr === todayStr)?.page || null;

    // 找到上一次的周报：日期小于今天且最接近今天
    // 由于已经按日期降序排序，第一个日期小于今天的就是最接近的
    // 但需要排除今天的，所以先过滤掉今天的
    const reportsBeforeToday = reportPages.filter(r => {
      const isBefore = r.dateTime < todayTime;
      if (isBefore) {
        const daysDiff = Math.floor((todayTime - r.dateTime) / (1000 * 60 * 60 * 24));
        console.log(`  候选: ${r.dateStr} (${r.page.title}) - 距离今天 ${daysDiff} 天`);
      }
      return isBefore;
    });
    
    if (reportsBeforeToday.length > 0) {
      console.log(`找到 ${reportsBeforeToday.length} 份今天之前的周报:`);
      reportsBeforeToday.forEach((r, index) => {
        const daysDiff = Math.floor((todayTime - r.dateTime) / (1000 * 60 * 60 * 24));
        console.log(`  ${index + 1}. ${r.dateStr} (${r.page.title}) - 距离今天 ${daysDiff} 天`);
      });
      console.log(`选择最接近的: ${reportsBeforeToday[0].dateStr} (${reportsBeforeToday[0].page.title})`);
    } else {
      console.log('未找到今天之前的周报');
    }
    
    const previousReport = reportsBeforeToday.length > 0 ? reportsBeforeToday[0].page : null;

    if (currentReport) {
      console.log('✓ 找到今天的周报:', currentReport.title);
    } else {
      console.log('✗ 未找到今天的周报');
    }

    if (previousReport) {
      const prevDateStr = this.extractDateFromTitle(previousReport.title);
      if (prevDateStr) {
        const prevDate = new Date(
          parseInt(prevDateStr.substring(0, 4)),
          parseInt(prevDateStr.substring(4, 6)) - 1,
          parseInt(prevDateStr.substring(6, 8))
        );
        prevDate.setHours(0, 0, 0, 0);
        const daysDiff = Math.floor((todayTime - prevDate.getTime()) / (1000 * 60 * 60 * 24));
        console.log(`✓ 找到上一次周报: ${previousReport.title}`);
        console.log(`  日期: ${prevDateStr}, 距离今天 ${daysDiff} 天`);
      } else {
        console.log(`✓ 找到上一次周报: ${previousReport.title} (但无法解析日期)`);
      }
    } else {
      console.log('✗ 未找到上一次周报');
      if (reportPages.length > 0) {
        console.log('  所有周报日期:', reportPages.map(r => r.dateStr).join(', '));
        console.log('  今天的日期:', todayStr);
      }
    }

    return { current: currentReport, previous: previousReport };
  }

  async createWeeklyReport(config: Config): Promise<{ success: boolean; message: string; title?: string; pageUrl?: string }> {
    try {
      console.log('开始创建周报，配置:', {
        cfTemplateUrl: config.cfTemplateUrl,
        cfStorageUrl: config.cfStorageUrl,
        cfBaseUrl: config.cfBaseUrl,
        hasUsername: !!config.cfUsername,
        hasPassword: !!config.cfPassword,
      });

      // 检查认证信息
      if (!config.cfUsername || !config.cfPassword) {
        console.error('缺少认证信息');
        return {
          success: false,
          message: '请先配置CF用户名和密码',
        };
      }

      // 提取模板页面ID和存放目录页面ID
      const templatePageId = this.extractPageId(config.cfTemplateUrl);
      const storagePageId = this.extractPageId(config.cfStorageUrl);

      console.log('提取的页面ID:', { templatePageId, storagePageId });

      if (!templatePageId || !storagePageId) {
        console.error('无法提取页面ID');
        return {
          success: false,
          message: '无法从URL中提取页面ID，请检查配置的URL格式（URL必须包含pageId参数）',
        };
      }

      // 获取模板页面内容
      console.log('正在获取模板页面内容...');
      const templatePage = await this.getPageContent(templatePageId, config);
      const templateBody = templatePage.body?.storage?.value || '';
      const templateSpace = templatePage.space?.key || '';

      if (!templateBody) {
        console.error('模板内容为空');
        return {
          success: false,
          message: '无法获取模板内容，请检查模板页面ID和权限',
        };
      }

      console.log('模板获取成功，空间:', templateSpace, '内容长度:', templateBody.length);

      // 获取父页面信息（存放目录）
      console.log('正在获取父页面信息...');
      const parentPage = await this.getPageContent(storagePageId, config);
      const parentPageId = parentPage.id;
      const parentSpace = parentPage.space?.key || templateSpace;

      if (!parentPageId) {
        console.error('无法获取父页面ID');
        return {
          success: false,
          message: '无法获取存放目录页面信息，请检查存放目录页面ID和权限',
        };
      }

      console.log('父页面获取成功，ID:', parentPageId, '空间:', parentSpace);

      // 生成新周报标题
      const dateStr = format(new Date(), 'yyyyMMdd');
      const newTitle = `政采事业部-政采前端-周报-${dateStr}`;

      // 调用CF API创建新页面
      const baseUrl = config.cfBaseUrl || 'https://cf.cai-inc.com';
      const createUrl = `${baseUrl}/rest/api/content`;

      const pageData = {
        type: 'page',
        title: newTitle,
        space: {
          key: parentSpace,
        },
        ancestors: [
          {
            id: parentPageId,
          },
        ],
        body: {
          storage: {
            value: templateBody,
            representation: 'storage',
          },
        },
      };

      const auth = {
        username: config.cfUsername,
        password: config.cfPassword,
      };

      console.log('正在调用CF API创建页面...', { createUrl, space: parentSpace, parentId: parentPageId });

      const createdPage = await this.postJson(createUrl, pageData, auth);
      
      console.log('API响应:', JSON.stringify(createdPage, null, 2));

      // 验证创建是否成功
      if (!createdPage || !createdPage.id) {
        console.error('创建失败：API返回数据无效', createdPage);
        return {
          success: false,
          message: `创建失败：API返回数据无效。响应: ${JSON.stringify(createdPage)}`,
        };
      }

      const pageUrl = createdPage._links?.webui 
        ? `${baseUrl}${createdPage._links.webui}`
        : `${baseUrl}/pages/viewpage.action?pageId=${createdPage.id}`;

      console.log('周报创建成功!', {
        pageId: createdPage.id,
        title: createdPage.title,
        url: pageUrl,
      });

      return {
        success: true,
        message: `周报创建成功！页面ID: ${createdPage.id}`,
        title: newTitle,
        pageUrl: pageUrl,
      };
    } catch (error: any) {
      console.error('创建周报失败，详细错误:', error);
      const errorMessage = error.message || '创建周报失败，请检查网络连接和认证信息';
      return {
        success: false,
        message: `创建失败: ${errorMessage}`,
      };
    }
  }

  async analyzeWeeklyReports(config: Config): Promise<ReportAnalysis> {
    try {
      console.log('开始分析周报...');

      // 检查认证信息
      if (!config.cfUsername || !config.cfPassword) {
        throw new Error('请先配置CF用户名和密码');
      }

      // 查找当前和上一次的周报
      const { current, previous } = await this.findCurrentAndPreviousReports(config);

      const today = format(new Date(), 'yyyyMMdd');
      const currentReportTitle = current?.title || `政采事业部-政采前端-周报-${today}`;
      const previousReportTitle = previous?.title || '未找到上一次周报';

      if (!current) {
        console.warn('未找到今天的周报');
      }

      if (!previous) {
        console.warn('未找到上一次周报');
        return {
          duplicateItems: [],
          currentReportTitle,
          previousReportTitle,
        };
      }

      // 对比两个周报的内容
      let duplicateItems: ReportAnalysis['duplicateItems'] = [];
      
      if (current && previous) {
        console.log('开始对比周报内容...');
        duplicateItems = this.compareReports(current, previous);
        console.log(`分析完成，发现 ${duplicateItems.length} 项重复内容`);
      } else {
        console.log('缺少必要的周报，跳过对比');
      }

      return {
        duplicateItems,
        currentReportTitle,
        previousReportTitle,
      };
    } catch (error: any) {
      console.error('分析周报失败:', error);
      throw new Error(`分析周报失败: ${error.message}`);
    }
  }

  private compareReports(currentReport: any, previousReport: any): ReportAnalysis['duplicateItems'] {
    const duplicates: ReportAnalysis['duplicateItems'] = [];
    
    try {
      const currentBody = currentReport.body?.storage?.value || '';
      const previousBody = previousReport.body?.storage?.value || '';

      if (!currentBody || !previousBody) {
        console.warn('周报内容为空，无法对比');
        return duplicates;
      }

      console.log('开始解析和对比周报内容...');
      const $current = cheerio.load(currentBody);
      const $previous = cheerio.load(previousBody);

      // 1. 对比"各业务模块交付进度"章节
      this.compareDeliveryProgress($current, $previous, duplicates);

      // 2. 对比"重点业务项目"章节
      this.compareKeyProjects($current, $previous, duplicates, '重点业务项目');

      // 3. 对比"团队技术专项"章节
      this.compareKeyProjects($current, $previous, duplicates, '团队技术专项');

      console.log(`对比完成，发现 ${duplicates.length} 项重复内容`);
      
    } catch (error: any) {
      console.error('对比周报内容时出错:', error);
    }

    return duplicates;
  }

  private compareDeliveryProgress($current: cheerio.CheerioAPI, $previous: cheerio.CheerioAPI, duplicates: ReportAnalysis['duplicateItems']) {
    console.log('对比"各业务模块交付进度"章节...');
    
    // 查找包含"各业务模块交付进度"的章节
    const currentSection = this.findSection($current, '各业务模块交付进度');
    const previousSection = this.findSection($previous, '各业务模块交付进度');

    if (!currentSection || !previousSection) {
      console.log('未找到"各业务模块交付进度"章节');
      return;
    }

    // 提取所有项目
    const currentItems = this.extractTableRows(currentSection);
    const previousItems = this.extractTableRows(previousSection);

    // 对比每个项目
    currentItems.forEach((currentItem, index) => {
      const previousItem = previousItems[index];
      if (previousItem && currentItem.content.trim() === previousItem.content.trim() && currentItem.content.trim() !== '') {
        duplicates.push({
          section: '各业务模块交付进度',
          item: currentItem.item || `项目 ${index + 1}`,
          content: currentItem.content,
        });
      }
    });
  }

  private compareKeyProjects($current: cheerio.CheerioAPI, $previous: cheerio.CheerioAPI, duplicates: ReportAnalysis['duplicateItems'], sectionName: string) {
    console.log(`对比"${sectionName}"章节...`);
    
    const currentSection = this.findSection($current, sectionName);
    const previousSection = this.findSection($previous, sectionName);

    if (!currentSection || !previousSection) {
      console.log(`未找到"${sectionName}"章节`);
      return;
    }

    // 提取表格行
    const currentRows = this.extractTableRows(currentSection);
    const previousRows = this.extractTableRows(previousSection);

    // 查找"本周进展&需同步事项"或"本周进展"列
    currentRows.forEach((currentRow, index) => {
      const previousRow = previousRows[index];
      if (!previousRow) return;

      // 尝试找到"本周进展&需同步事项"列
      let currentProgress = currentRow.progress || currentRow['本周进展&需同步事项'] || currentRow['本周进展'] || '';
      let previousProgress = previousRow.progress || previousRow['本周进展&需同步事项'] || previousRow['本周进展'] || '';

      // 如果没找到，尝试从表格中提取
      if (!currentProgress || !previousProgress) {
        const currentCells = this.extractTableCells(currentSection, index);
        const previousCells = this.extractTableCells(previousSection, index);
        
        // 通常"本周进展"在倒数第二列或最后一列
        currentProgress = currentCells[currentCells.length - 2] || currentCells[currentCells.length - 1] || '';
        previousProgress = previousCells[previousCells.length - 2] || previousCells[previousCells.length - 1] || '';
      }

      // 清理内容（去除HTML标签和空白）
      currentProgress = this.cleanText(currentProgress);
      previousProgress = this.cleanText(previousProgress);

      // 如果内容完全一样且不为空
      if (currentProgress === previousProgress && currentProgress !== '') {
        const itemName = currentRow.item || previousRow.item || `项目 ${index + 1}`;
        duplicates.push({
          section: sectionName,
          item: itemName,
          content: currentProgress,
        });
        console.log(`发现重复: ${sectionName} - ${itemName}`);
      }
    });
  }

  private findSection($: cheerio.CheerioAPI, sectionName: string): any {
    // 尝试多种方式查找章节
    // 1. 查找包含章节名称的标题
    let section = $(`h1, h2, h3, h4, h5, h6`).filter((i, el) => {
      return $(el).text().includes(sectionName);
    });

    if (section.length > 0) {
      // 找到标题后的内容区域
      let content = section.first().nextUntil('h1, h2, h3, h4, h5, h6');
      if (content.length === 0) {
        content = section.first().parent().nextUntil('h1, h2, h3, h4, h5, h6');
      }
      return content.length > 0 ? content : section.first().parent();
    }

    // 2. 查找包含章节名称的div或p标签
    section = $(`div, p`).filter((i, el) => {
      const text = $(el).text();
      return text.includes(sectionName) && text.length < 100; // 标题通常比较短
    });

    if (section.length > 0) {
      return section.first().parent();
    }

    return null;
  }

  private extractTableRows(section: any): Array<{ item: string; content: string; progress?: string; [key: string]: any }> {
    const rows: Array<{ item: string; content: string; progress?: string; [key: string]: any }> = [];
    
    // 查找表格
    const tables = section.find('table');
    
    tables.each((i: number, table: cheerio.AnyNode) => {
      const $table = cheerio.load(table);
      const $rows = $table('tr');
      
      // 跳过表头
      $rows.slice(1).each((j, row) => {
        const $row = cheerio.load(row);
        const cells = $row('td, th').map((k, cell) => this.cleanText($row(cell).html() || '')).get();
        
        if (cells.length > 0) {
          const rowData: any = {
            item: cells[0] || '',
            content: cells.join(' '),
          };
          
          // 尝试识别列
          if (cells.length >= 2) {
            rowData['本周进展'] = cells[cells.length - 1] || '';
            rowData['本周进展&需同步事项'] = cells[cells.length - 1] || '';
            rowData.progress = cells[cells.length - 1] || '';
          }
          
          rows.push(rowData);
        }
      });
    });

    return rows;
  }

  private extractTableCells(section: any, rowIndex: number): string[] {
    const tables = section.find('table');
    const cells: string[] = [];
    
    tables.each((i: number, table: cheerio.AnyNode) => {
      const $table = cheerio.load(table);
      const $rows = $table('tr');
      const $row = $rows.eq(rowIndex + 1); // +1 跳过表头
      
      if ($row.length > 0) {
        $row.find('td, th').each((j, cell) => {
          cells.push(this.cleanText($table(cell).html() || ''));
        });
      }
    });

    return cells;
  }

  private cleanText(html: string): string {
    if (!html) return '';
    // 移除HTML标签
    const text = html.replace(/<[^>]*>/g, '');
    // 解码HTML实体
    const decoded = text
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    // 去除首尾空白和多余空格
    return decoded.trim().replace(/\s+/g, ' ');
  }
}

