import Imap from 'node-imap';
import { simpleParser } from 'mailparser';
import { storage } from '../storage';
import type { EmailConfig } from '@shared/schema';

export class ImapService {
  private imap: Imap | null = null;
  private isConnected = false;
  private syncInterval: NodeJS.Timeout | null = null;

  async initializeConnection(): Promise<void> {
    const config = await storage.getActiveEmailConfig();
    if (!config) {
      throw new Error('No active email configuration found');
    }

    this.imap = new Imap({
      user: config.imapUser,
      password: config.imapPassword,
      host: config.imapHost,
      port: config.imapPort,
      tls: config.imapPort === 993,
      tlsOptions: { rejectUnauthorized: false },
    });

    return new Promise((resolve, reject) => {
      this.imap!.once('ready', () => {
        this.isConnected = true;
        resolve();
      });

      this.imap!.once('error', (err) => {
        this.isConnected = false;
        reject(err);
      });

      this.imap!.once('end', () => {
        this.isConnected = false;
      });

      this.imap!.connect();
    });
  }

  async testConnection(config: EmailConfig): Promise<boolean> {
    const testImap = new Imap({
      user: config.imapUser,
      password: config.imapPassword,
      host: config.imapHost,
      port: config.imapPort,
      tls: config.imapPort === 993,
      tlsOptions: { rejectUnauthorized: false },
    });

    return new Promise((resolve) => {
      testImap.once('ready', () => {
        testImap.end();
        resolve(true);
      });

      testImap.once('error', async (err) => {
        await storage.createLog({
          level: 'error',
          category: 'imap',
          message: 'IMAP connection test failed',
          details: { error: err.message },
        });
        resolve(false);
      });

      testImap.connect();
    });
  }

  async syncMessages(): Promise<void> {
    if (!this.isConnected || !this.imap) {
      await this.initializeConnection();
    }

    return new Promise((resolve, reject) => {
      this.imap!.openBox('INBOX', true, async (err, box) => {
        if (err) {
          reject(err);
          return;
        }

        // Search for recent messages
        this.imap!.search(['UNSEEN'], async (err, results) => {
          if (err) {
            reject(err);
            return;
          }

          if (results.length === 0) {
            resolve();
            return;
          }

          const fetch = this.imap!.fetch(results, {
            bodies: '',
            markSeen: false,
          });

          fetch.on('message', (msg, seqno) => {
            let buffer = '';
            
            msg.on('body', (stream, info) => {
              stream.on('data', (chunk) => {
                buffer += chunk.toString('utf8');
              });
            });

            msg.once('end', async () => {
              try {
                const parsed = await simpleParser(buffer);
                await this.processIncomingMessage(parsed);
              } catch (error) {
                await storage.createLog({
                  level: 'error',
                  category: 'imap',
                  message: 'Failed to process incoming message',
                  details: { error: error instanceof Error ? error.message : String(error) },
                });
              }
            });
          });

          fetch.once('error', (err) => {
            reject(err);
          });

          fetch.once('end', () => {
            resolve();
          });
        });
      });
    });
  }

  private async processIncomingMessage(parsed: any): Promise<void> {
    const fromEmail = parsed.from?.value[0]?.address;
    
    if (!fromEmail) {
      return;
    }

    // Find or create contact
    let contact = await storage.getContactByEmail(fromEmail);
    
    if (!contact) {
      // Create new contact from incoming email
      contact = await storage.createContact({
        email: fromEmail,
        contactName: parsed.from?.value[0]?.name || fromEmail.split('@')[0],
        companyName: fromEmail.split('@')[1] || 'Unknown Company',
      });
    }

    // Save the message
    await storage.createMessage({
      contactId: contact.id,
      messageId: parsed.messageId,
      threadId: parsed.references?.[0] || parsed.messageId,
      subject: parsed.subject || 'No Subject',
      htmlContent: parsed.html || null,
      textContent: parsed.text || null,
      direction: 'received',
      status: 'received',
      receivedAt: parsed.date || new Date(),
    });

    await storage.createLog({
      level: 'info',
      category: 'imap',
      message: `Received message from ${fromEmail}`,
      contactId: contact.id,
    });
  }

  startAutoSync(intervalMinutes: number = 5): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }

    this.syncInterval = setInterval(async () => {
      try {
        await this.syncMessages();
      } catch (error) {
        await storage.createLog({
          level: 'error',
          category: 'imap',
          message: 'Auto-sync failed',
          details: { error: error instanceof Error ? error.message : String(error) },
        });
      }
    }, intervalMinutes * 60 * 1000);
  }

  stopAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  disconnect(): void {
    this.stopAutoSync();
    if (this.imap && this.isConnected) {
      this.imap.end();
    }
  }
}

export const imapService = new ImapService();
