import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from 'multer';
import { z } from 'zod';
import { storage } from "./storage";
import { emailService } from './services/emailService';
import { imapService } from './services/imapService';
import { fileService } from './services/fileService';
import { 
  insertContactSchema, 
  insertEmailConfigSchema, 
  insertCampaignSchema,
  insertMessageSchema 
} from '@shared/schema';

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Statistics endpoint
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch stats" 
      });
    }
  });

  // Contacts endpoints
  app.get("/api/contacts", async (req, res) => {
    try {
      const contacts = await storage.getContacts();
      res.json(contacts);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch contacts" 
      });
    }
  });

  app.post("/api/contacts", async (req, res) => {
    try {
      const validatedData = insertContactSchema.parse(req.body);
      const contact = await storage.createContact(validatedData);
      res.status(201).json(contact);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ 
          message: error instanceof Error ? error.message : "Failed to create contact" 
        });
      }
    }
  });

  app.post("/api/contacts/import", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { contacts, errors } = await fileService.parseContactsFile(
        req.file.buffer, 
        req.file.originalname
      );

      if (contacts.length === 0) {
        return res.status(400).json({ 
          message: "No valid contacts found in file",
          errors 
        });
      }

      const result = await fileService.importContacts(contacts);

      res.json({
        message: `Import completed. ${result.imported} contacts imported.`,
        ...result,
        parseErrors: errors,
      });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Import failed" 
      });
    }
  });

  app.delete("/api/contacts/:id", async (req, res) => {
    try {
      const success = await storage.deleteContact(req.params.id);
      if (success) {
        res.json({ message: "Contact deleted successfully" });
      } else {
        res.status(404).json({ message: "Contact not found" });
      }
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to delete contact" 
      });
    }
  });

  // Email Configuration endpoints
  app.get("/api/email-configs", async (req, res) => {
    try {
      const configs = await storage.getEmailConfigs();
      res.json(configs);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch email configs" 
      });
    }
  });

  app.post("/api/email-configs", async (req, res) => {
    try {
      const validatedData = insertEmailConfigSchema.parse(req.body);
      const config = await storage.createEmailConfig(validatedData);
      res.status(201).json(config);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ 
          message: error instanceof Error ? error.message : "Failed to create email config" 
        });
      }
    }
  });

  app.post("/api/email-configs/:id/activate", async (req, res) => {
    try {
      await storage.setActiveEmailConfig(req.params.id);
      res.json({ message: "Email configuration activated" });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to activate email config" 
      });
    }
  });

  app.post("/api/email-configs/test", async (req, res) => {
    try {
      const configData = insertEmailConfigSchema.parse(req.body);
      
      // Test SMTP
      const smtpResult = await emailService.testConnection({
        id: 'test',
        name: 'Test',
        createdAt: new Date(),
        isActive: false,
        ...configData,
      });

      // Test IMAP
      const imapResult = await imapService.testConnection({
        id: 'test',
        name: 'Test',
        createdAt: new Date(),
        isActive: false,
        ...configData,
      });

      res.json({
        smtp: smtpResult,
        imap: imapResult,
        success: smtpResult && imapResult,
      });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Connection test failed" 
      });
    }
  });

  // Campaign endpoints
  app.get("/api/campaigns", async (req, res) => {
    try {
      const campaigns = await storage.getCampaigns();
      res.json(campaigns);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch campaigns" 
      });
    }
  });

  app.post("/api/campaigns", async (req, res) => {
    try {
      const validatedData = insertCampaignSchema.parse(req.body);
      const campaign = await storage.createCampaign(validatedData);
      res.status(201).json(campaign);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        res.status(500).json({ 
          message: error instanceof Error ? error.message : "Failed to create campaign" 
        });
      }
    }
  });

  app.post("/api/campaigns/:id/send", async (req, res) => {
    try {
      const campaign = await storage.getCampaign(req.params.id);
      if (!campaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }

      const contacts = await storage.getContacts();
      
      // Start sending campaign in background
      emailService.sendCampaign(campaign, contacts).catch(console.error);

      res.json({ message: "Campaign sending started" });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to start campaign" 
      });
    }
  });

  app.delete("/api/campaigns/:id", async (req, res) => {
    try {
      const success = await storage.deleteCampaign(req.params.id);
      if (success) {
        res.json({ message: "Campaign deleted successfully" });
      } else {
        res.status(404).json({ message: "Campaign not found" });
      }
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to delete campaign" 
      });
    }
  });

  // Messages and Inbox endpoints
  app.get("/api/messages", async (req, res) => {
    try {
      const messages = await storage.getMessages();
      res.json(messages);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch messages" 
      });
    }
  });

  app.get("/api/conversations", async (req, res) => {
    try {
      const conversations = await storage.getConversations();
      res.json(conversations);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch conversations" 
      });
    }
  });

  app.get("/api/conversations/:contactId", async (req, res) => {
    try {
      const messages = await storage.getMessagesByContact(req.params.contactId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch conversation" 
      });
    }
  });

  app.post("/api/messages", async (req, res) => {
    try {
      const { contactId, subject, htmlContent, textContent } = req.body;
      
      const contact = await storage.getContact(contactId);
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }

      const result = await emailService.sendEmail(
        contact.email,
        subject,
        htmlContent,
        textContent
      );

      if (result.success) {
        res.json({ message: "Email sent successfully", messageId: result.messageId });
      } else {
        res.status(500).json({ message: result.error });
      }
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to send message" 
      });
    }
  });

  // IMAP sync endpoint
  app.post("/api/sync-messages", async (req, res) => {
    try {
      await imapService.syncMessages();
      res.json({ message: "Messages synced successfully" });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to sync messages" 
      });
    }
  });

  // Logs endpoint
  app.get("/api/logs", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const logs = await storage.getLogs(limit);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch logs" 
      });
    }
  });

  const httpServer = createServer(app);

  // Start IMAP auto-sync
  setTimeout(async () => {
    try {
      const activeConfig = await storage.getActiveEmailConfig();
      if (activeConfig) {
        imapService.startAutoSync(5); // Sync every 5 minutes
      }
    } catch (error) {
      console.error('Failed to start IMAP auto-sync:', error);
    }
  }, 5000); // Start after 5 seconds

  return httpServer;
}
