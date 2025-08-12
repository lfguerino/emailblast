# BulkMail Pro

## Overview

BulkMail Pro is a comprehensive email marketing platform built with a full-stack TypeScript architecture. The application provides contact management, email campaign creation and execution, inbox management for handling replies, and comprehensive logging capabilities. It features a modern React frontend with shadcn/ui components and an Express.js backend with PostgreSQL database integration via Drizzle ORM.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client-side is built with React and TypeScript, utilizing a component-based architecture with:
- **UI Framework**: shadcn/ui component library with Radix UI primitives for accessible, customizable components
- **Styling**: Tailwind CSS with custom design tokens and CSS variables for theming
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Build Tool**: Vite with React plugin for fast development and optimized builds

The application follows a layout-based structure with a sidebar navigation and main content area. Pages are organized by feature (dashboard, contacts, campaigns, inbox, logs, settings) with shared components for common functionality.

### Backend Architecture
The server-side uses Express.js with TypeScript in a RESTful API architecture:
- **Framework**: Express.js with middleware for JSON parsing, CORS, and request logging
- **Database Integration**: Drizzle ORM with Neon serverless PostgreSQL for type-safe database operations
- **File Processing**: Multer for file uploads with XLSX parsing for contact imports
- **Email Services**: Nodemailer for SMTP email sending and node-imap for receiving emails
- **Validation**: Zod schemas for request/response validation

The backend is organized into layers with clear separation of concerns: routes handle HTTP requests, storage layer abstracts database operations, and service classes manage email and file operations.

### Database Design
PostgreSQL database with the following core entities:
- **Contacts**: Company and contact information with email addresses
- **Email Configurations**: SMTP/IMAP settings for email accounts
- **Campaigns**: Email marketing campaign definitions and tracking
- **Messages**: Individual email messages with threading support
- **Logs**: System operation logging for debugging and monitoring

The schema uses UUID primary keys and includes proper foreign key relationships. Drizzle provides type-safe database operations with automatic TypeScript type generation.

### Email Infrastructure
Dual email system supporting both sending and receiving:
- **SMTP Integration**: Configurable SMTP settings for sending emails through various providers
- **IMAP Integration**: Inbox monitoring for reply handling and conversation threading
- **Campaign Management**: Bulk email sending with progress tracking and delivery status monitoring
- **Message Threading**: Conversation-style message organization linked to contacts

### File Processing System
Robust file import system for contact management:
- **Format Support**: CSV and Excel (.xlsx/.xls) file parsing
- **Data Validation**: Row-by-row validation with error reporting
- **Batch Processing**: Efficient bulk contact creation with duplicate handling
- **Error Handling**: Comprehensive error collection and user feedback

## External Dependencies

### Database
- **Neon PostgreSQL**: Serverless PostgreSQL database with connection pooling
- **Drizzle ORM**: Type-safe database toolkit with migration support

### Email Services
- **Nodemailer**: SMTP client for sending emails with various provider support
- **node-imap**: IMAP client for receiving and monitoring incoming emails
- **mailparser**: Email parsing library for processing received messages

### UI and Styling
- **shadcn/ui**: Component library built on Radix UI primitives
- **Radix UI**: Headless UI components for accessibility and customization
- **Tailwind CSS**: Utility-first CSS framework with custom design system
- **Phosphor Icons**: Icon library for consistent iconography

### Development Tools
- **Vite**: Build tool and development server
- **TypeScript**: Type safety across the full stack
- **TanStack Query**: Server state management and caching
- **Zod**: Schema validation for type-safe data handling

### File Processing
- **XLSX**: Excel file reading and parsing
- **Multer**: Multipart form handling for file uploads

### Utilities
- **date-fns**: Date manipulation and formatting
- **clsx & class-variance-authority**: Conditional CSS class management
- **nanoid**: URL-safe unique ID generation