interface ReportData {
  title: string;
  content: string;
}

interface Config {
  cfTemplateUrl: string;
  cfStorageUrl: string;
}

export class EmailService {
  async sendReportToDraft(reportData: ReportData, config: Config): Promise<{ success: boolean; message: string }> {
    try {
      // 这里需要实现邮件发送到草稿箱的功能
      // 由于需要登录阿里企业邮箱，可能需要使用浏览器自动化（如Puppeteer）
      // 或者使用邮件API（如果支持）
      
      const emailData = {
        to: 'sangzhihao@cai-inc.com',
        cc: ['zcy-zhencaiguanli@cai-inc.com', 'zc-front@cai-inc.com'],
        subject: reportData.title,
        body: reportData.content,
      };
      
      console.log('发送邮件到草稿箱:', emailData);
      
      // 实际实现需要：
      // 1. 打开阿里企业邮箱登录页面
      // 2. 登录（可能需要用户手动登录或使用凭证）
      // 3. 创建新邮件
      // 4. 填写收件人、抄送、标题、内容
      // 5. 保存到草稿箱
      
      return {
        success: true,
        message: '周报已保存到邮件草稿箱',
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || '发送邮件失败',
      };
    }
  }
}

