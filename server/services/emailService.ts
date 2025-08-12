import nodemailer from 'nodemailer';
import { storage } from '../storage';
import type { EmailConfig, InsertMessage, Contact, Campaign } from '@shared/schema';

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  async initializeTransporter(): Promise<void> {
    const config = await storage.getActiveEmailConfig();
    if (!config) {
      throw new Error('No active email configuration found');
    }

    this.transporter = nodemailer.createTransporter({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpPort === 465,
      auth: {
        user: config.smtpUser,
        pass: config.smtpPassword,
      },
    });
  }

  async testConnection(config: EmailConfig): Promise<boolean> {
    const testTransporter = nodemailer.createTransporter({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpPort === 465,
      auth: {
        user: config.smtpUser,
        pass: config.smtpPassword,
      },
    });

    try {
      await testTransporter.verify();
      return true;
    } catch (error) {
      await storage.createLog({
        level: 'error',
        category: 'email',
        message: 'SMTP connection test failed',
        details: { error: error instanceof Error ? error.message : String(error) },
      });
      return false;
    }
  }

  async sendEmail(
    to: string,
    subject: string,
    htmlContent: string,
    textContent?: string,
    campaignId?: string
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (!this.transporter) {
      await this.initializeTransporter();
    }

    try {
      const result = await this.transporter!.sendMail({
        from: await this.getFromAddress(),
        to,
        subject,
        html: htmlContent,
        text: textContent,
      });

      // Log successful send
      const contact = await storage.getContactByEmail(to);
      if (contact) {
        await storage.createMessage({
          contactId: contact.id,
          campaignId,
          messageId: result.messageId,
          subject,
          htmlContent,
          textContent,
          direction: 'sent',
          status: 'sent',
          sentAt: new Date(),
        });

        await storage.createLog({
          level: 'info',
          category: 'email',
          message: `Email sent successfully to ${to}`,
          contactId: contact.id,
          campaignId,
        });
      }

      return { success: true, messageId: result.messageId };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      await storage.createLog({
        level: 'error',
        category: 'email',
        message: `Failed to send email to ${to}`,
        details: { error: errorMessage },
        campaignId,
      });

      return { success: false, error: errorMessage };
    }
  }

  async sendCampaign(campaign: Campaign, contacts: Contact[]): Promise<void> {
    if (!this.transporter) {
      await this.initializeTransporter();
    }

    let sent = 0;
    let failed = 0;

    await storage.updateCampaign(campaign.id, { 
      status: 'sending',
      totalRecipients: contacts.length 
    });

    for (const contact of contacts) {
      const result = await this.sendEmail(
        contact.email,
        campaign.subject,
        campaign.htmlContent,
        campaign.textContent,
        campaign.id
      );

      if (result.success) {
        sent++;
      } else {
        failed++;
      }

      // Update campaign progress
      await storage.updateCampaign(campaign.id, {
        emailsSent: sent,
        emailsFailed: failed,
      });

      // Add delay to avoid overwhelming the SMTP server
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    await storage.updateCampaign(campaign.id, {
      status: sent > 0 ? 'sent' : 'error',
    });

    await storage.createLog({
      level: 'info',
      category: 'campaign',
      message: `Campaign "${campaign.name}" completed. Sent: ${sent}, Failed: ${failed}`,
      campaignId: campaign.id,
    });
  }

  private async getFromAddress(): Promise<string> {
    const config = await storage.getActiveEmailConfig();
    return config?.smtpUser || 'noreply@example.com';
  }
}

export const emailService = new EmailService();
