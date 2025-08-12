import { 
  contacts, emailConfigs, campaigns, messages, logs,
  type Contact, type InsertContact,
  type EmailConfig, type InsertEmailConfig,
  type Campaign, type InsertCampaign,
  type Message, type InsertMessage,
  type Log, type InsertLog,
  type ContactWithMessages, type MessageWithContact
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, count, sql } from "drizzle-orm";

export interface IStorage {
  // Contacts
  getContacts(): Promise<Contact[]>;
  getContact(id: string): Promise<Contact | undefined>;
  getContactByEmail(email: string): Promise<Contact | undefined>;
  createContact(contact: InsertContact): Promise<Contact>;
  updateContact(id: string, contact: Partial<InsertContact>): Promise<Contact | undefined>;
  deleteContact(id: string): Promise<boolean>;
  createManyContacts(contacts: InsertContact[]): Promise<Contact[]>;

  // Email Configs
  getEmailConfigs(): Promise<EmailConfig[]>;
  getActiveEmailConfig(): Promise<EmailConfig | undefined>;
  createEmailConfig(config: InsertEmailConfig): Promise<EmailConfig>;
  updateEmailConfig(id: string, config: Partial<InsertEmailConfig>): Promise<EmailConfig | undefined>;
  setActiveEmailConfig(id: string): Promise<void>;

  // Campaigns
  getCampaigns(): Promise<Campaign[]>;
  getCampaign(id: string): Promise<Campaign | undefined>;
  createCampaign(campaign: InsertCampaign): Promise<Campaign>;
  updateCampaign(id: string, campaign: Partial<InsertCampaign>): Promise<Campaign | undefined>;
  deleteCampaign(id: string): Promise<boolean>;

  // Messages
  getMessages(): Promise<MessageWithContact[]>;
  getMessagesByContact(contactId: string): Promise<Message[]>;
  getMessage(id: string): Promise<MessageWithContact | undefined>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessage(id: string, message: Partial<InsertMessage>): Promise<Message | undefined>;
  getConversations(): Promise<ContactWithMessages[]>;

  // Logs
  getLogs(limit?: number): Promise<Log[]>;
  createLog(log: InsertLog): Promise<Log>;
  
  // Statistics
  getStats(): Promise<{
    totalContacts: number;
    emailsSent: number;
    totalCampaigns: number;
    activeCampaigns: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // Contacts
  async getContacts(): Promise<Contact[]> {
    return await db.select().from(contacts).orderBy(desc(contacts.createdAt));
  }

  async getContact(id: string): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(eq(contacts.id, id));
    return contact || undefined;
  }

  async getContactByEmail(email: string): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(eq(contacts.email, email));
    return contact || undefined;
  }

  async createContact(contact: InsertContact): Promise<Contact> {
    const [newContact] = await db
      .insert(contacts)
      .values(contact)
      .returning();
    return newContact;
  }

  async updateContact(id: string, contact: Partial<InsertContact>): Promise<Contact | undefined> {
    const [updatedContact] = await db
      .update(contacts)
      .set({ ...contact, updatedAt: sql`NOW()` })
      .where(eq(contacts.id, id))
      .returning();
    return updatedContact || undefined;
  }

  async deleteContact(id: string): Promise<boolean> {
    const result = await db.delete(contacts).where(eq(contacts.id, id));
    return result.rowCount > 0;
  }

  async createManyContacts(contactList: InsertContact[]): Promise<Contact[]> {
    return await db.insert(contacts).values(contactList).returning();
  }

  // Email Configs
  async getEmailConfigs(): Promise<EmailConfig[]> {
    return await db.select().from(emailConfigs).orderBy(desc(emailConfigs.createdAt));
  }

  async getActiveEmailConfig(): Promise<EmailConfig | undefined> {
    const [config] = await db.select().from(emailConfigs).where(eq(emailConfigs.isActive, true));
    return config || undefined;
  }

  async createEmailConfig(config: InsertEmailConfig): Promise<EmailConfig> {
    const [newConfig] = await db
      .insert(emailConfigs)
      .values(config)
      .returning();
    return newConfig;
  }

  async updateEmailConfig(id: string, config: Partial<InsertEmailConfig>): Promise<EmailConfig | undefined> {
    const [updatedConfig] = await db
      .update(emailConfigs)
      .set(config)
      .where(eq(emailConfigs.id, id))
      .returning();
    return updatedConfig || undefined;
  }

  async setActiveEmailConfig(id: string): Promise<void> {
    // First deactivate all configs
    await db.update(emailConfigs).set({ isActive: false });
    // Then activate the selected one
    await db.update(emailConfigs).set({ isActive: true }).where(eq(emailConfigs.id, id));
  }

  // Campaigns
  async getCampaigns(): Promise<Campaign[]> {
    return await db.select().from(campaigns).orderBy(desc(campaigns.createdAt));
  }

  async getCampaign(id: string): Promise<Campaign | undefined> {
    const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id));
    return campaign || undefined;
  }

  async createCampaign(campaign: InsertCampaign): Promise<Campaign> {
    const [newCampaign] = await db
      .insert(campaigns)
      .values(campaign)
      .returning();
    return newCampaign;
  }

  async updateCampaign(id: string, campaign: Partial<InsertCampaign>): Promise<Campaign | undefined> {
    const [updatedCampaign] = await db
      .update(campaigns)
      .set({ ...campaign, updatedAt: sql`NOW()` })
      .where(eq(campaigns.id, id))
      .returning();
    return updatedCampaign || undefined;
  }

  async deleteCampaign(id: string): Promise<boolean> {
    const result = await db.delete(campaigns).where(eq(campaigns.id, id));
    return result.rowCount > 0;
  }

  // Messages
  async getMessages(): Promise<MessageWithContact[]> {
    return await db.select({
      id: messages.id,
      contactId: messages.contactId,
      campaignId: messages.campaignId,
      messageId: messages.messageId,
      threadId: messages.threadId,
      subject: messages.subject,
      htmlContent: messages.htmlContent,
      textContent: messages.textContent,
      direction: messages.direction,
      status: messages.status,
      sentAt: messages.sentAt,
      receivedAt: messages.receivedAt,
      createdAt: messages.createdAt,
      contact: contacts,
    })
    .from(messages)
    .innerJoin(contacts, eq(messages.contactId, contacts.id))
    .orderBy(desc(messages.createdAt));
  }

  async getMessagesByContact(contactId: string): Promise<Message[]> {
    return await db.select().from(messages)
      .where(eq(messages.contactId, contactId))
      .orderBy(messages.createdAt);
  }

  async getMessage(id: string): Promise<MessageWithContact | undefined> {
    const [message] = await db.select({
      id: messages.id,
      contactId: messages.contactId,
      campaignId: messages.campaignId,
      messageId: messages.messageId,
      threadId: messages.threadId,
      subject: messages.subject,
      htmlContent: messages.htmlContent,
      textContent: messages.textContent,
      direction: messages.direction,
      status: messages.status,
      sentAt: messages.sentAt,
      receivedAt: messages.receivedAt,
      createdAt: messages.createdAt,
      contact: contacts,
    })
    .from(messages)
    .innerJoin(contacts, eq(messages.contactId, contacts.id))
    .where(eq(messages.id, id));
    
    return message || undefined;
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db
      .insert(messages)
      .values(message)
      .returning();
    return newMessage;
  }

  async updateMessage(id: string, message: Partial<InsertMessage>): Promise<Message | undefined> {
    const [updatedMessage] = await db
      .update(messages)
      .set(message)
      .where(eq(messages.id, id))
      .returning();
    return updatedMessage || undefined;
  }

  async getConversations(): Promise<ContactWithMessages[]> {
    // Get all contacts with their message count first
    const allContacts = await db.select().from(contacts).orderBy(desc(contacts.updatedAt));
    
    // Get messages for each contact and filter contacts that have messages
    const result: ContactWithMessages[] = [];
    
    for (const contact of allContacts) {
      const contactMessages = await db.select().from(messages)
        .where(eq(messages.contactId, contact.id))
        .orderBy(desc(messages.createdAt));
      
      if (contactMessages.length > 0) {
        result.push({
          ...contact,
          messages: contactMessages,
        });
      }
    }
    
    return result;
  }

  // Logs
  async getLogs(limit: number = 100): Promise<Log[]> {
    return await db.select().from(logs)
      .orderBy(desc(logs.createdAt))
      .limit(limit);
  }

  async createLog(log: InsertLog): Promise<Log> {
    const [newLog] = await db
      .insert(logs)
      .values(log)
      .returning();
    return newLog;
  }

  // Statistics
  async getStats(): Promise<{
    totalContacts: number;
    emailsSent: number;
    totalCampaigns: number;
    activeCampaigns: number;
  }> {
    const [contactCount] = await db.select({ count: count() }).from(contacts);
    const [sentCount] = await db.select({ 
      count: sql<number>`COALESCE(SUM(${campaigns.emailsSent}), 0)` 
    }).from(campaigns);
    const [totalCampaigns] = await db.select({ count: count() }).from(campaigns);
    const [activeCampaigns] = await db.select({ count: count() }).from(campaigns)
      .where(or(eq(campaigns.status, 'sending'), eq(campaigns.status, 'scheduled')));

    return {
      totalContacts: contactCount.count,
      emailsSent: Number(sentCount.count),
      totalCampaigns: totalCampaigns.count,
      activeCampaigns: activeCampaigns.count,
    };
  }
}

export const storage = new DatabaseStorage();
