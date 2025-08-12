import * as XLSX from 'xlsx';
import { storage } from '../storage';
import type { InsertContact } from '@shared/schema';

interface ContactRow {
  companyName: string;
  contactName: string;
  email: string;
}

export class FileService {
  async parseContactsFile(buffer: Buffer, filename: string): Promise<{
    contacts: InsertContact[];
    errors: string[];
  }> {
    const errors: string[] = [];
    const contacts: InsertContact[] = [];

    try {
      let data: any[][];

      if (filename.endsWith('.csv')) {
        data = this.parseCSV(buffer);
      } else if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
        data = this.parseExcel(buffer);
      } else {
        throw new Error('Unsupported file format. Please use CSV or Excel files.');
      }

      // Process rows (skip header row)
      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        
        if (!row || row.length < 3) {
          errors.push(`Row ${i + 1}: Insufficient data (expected 3 columns)`);
          continue;
        }

        const companyName = this.sanitizeString(row[0]);
        const contactName = this.sanitizeString(row[1]);
        const email = this.sanitizeString(row[2]);

        // Validate required fields
        if (!companyName) {
          errors.push(`Row ${i + 1}: Company name is required`);
          continue;
        }

        if (!contactName) {
          errors.push(`Row ${i + 1}: Contact name is required`);
          continue;
        }

        if (!email) {
          errors.push(`Row ${i + 1}: Email is required`);
          continue;
        }

        // Validate email format
        if (!this.isValidEmail(email)) {
          errors.push(`Row ${i + 1}: Invalid email format: ${email}`);
          continue;
        }

        // Check for duplicate email in current batch
        const existingInBatch = contacts.find(c => c.email.toLowerCase() === email.toLowerCase());
        if (existingInBatch) {
          errors.push(`Row ${i + 1}: Duplicate email in file: ${email}`);
          continue;
        }

        // Check if email already exists in database
        const existingContact = await storage.getContactByEmail(email);
        if (existingContact) {
          errors.push(`Row ${i + 1}: Email already exists in database: ${email}`);
          continue;
        }

        contacts.push({
          companyName,
          contactName,
          email: email.toLowerCase(),
        });
      }

      await storage.createLog({
        level: 'info',
        category: 'system',
        message: `File processed: ${contacts.length} contacts parsed, ${errors.length} errors`,
        details: { filename, contactCount: contacts.length, errorCount: errors.length },
      });

      return { contacts, errors };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      await storage.createLog({
        level: 'error',
        category: 'system',
        message: `Failed to parse file: ${filename}`,
        details: { error: errorMessage },
      });

      throw new Error(`File parsing failed: ${errorMessage}`);
    }
  }

  private parseCSV(buffer: Buffer): any[][] {
    const text = buffer.toString('utf-8');
    const lines = text.split('\n');
    const data: any[][] = [];

    for (const line of lines) {
      if (line.trim()) {
        // Simple CSV parsing (handles basic cases)
        const row = line.split(',').map(cell => cell.trim().replace(/^["']|["']$/g, ''));
        data.push(row);
      }
    }

    return data;
  }

  private parseExcel(buffer: Buffer): any[][] {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    
    return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as any[][];
  }

  private sanitizeString(value: any): string {
    if (typeof value !== 'string') {
      return String(value || '').trim();
    }
    return value.trim();
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  async importContacts(contacts: InsertContact[]): Promise<{
    imported: number;
    failed: number;
    errors: string[];
  }> {
    let imported = 0;
    let failed = 0;
    const errors: string[] = [];

    try {
      const importedContacts = await storage.createManyContacts(contacts);
      imported = importedContacts.length;

      await storage.createLog({
        level: 'info',
        category: 'system',
        message: `Successfully imported ${imported} contacts`,
        details: { imported, failed },
      });

    } catch (error) {
      failed = contacts.length;
      const errorMessage = error instanceof Error ? error.message : String(error);
      errors.push(`Bulk import failed: ${errorMessage}`);

      await storage.createLog({
        level: 'error',
        category: 'system',
        message: 'Bulk contact import failed',
        details: { error: errorMessage, contactCount: contacts.length },
      });
    }

    return { imported, failed, errors };
  }
}

export const fileService = new FileService();
