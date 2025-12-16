# QuickLoan AI - AI-Powered Loan Application

## Overview

QuickLoan AI is a modern web application that delivers a seamless digital personal loan journey using an agentic AI model. The solution employs a Master Orchestrator Agent coordinating specialized Worker Agents (Sales, KYC Verification, Underwriting, Sanction) to guide users through the entire loan application process via a conversational chat interface.

The application unifies fragmented loan processes into a single, automated experience where users can apply for personal loans in minutes through natural conversation with AI agents.

## Recent Changes (December 2024)

### Major Updates
- **OpenAI Integration**: Using OpenAI API with gpt-4o-mini model for all AI agents (switched from Gemini for cost efficiency)
- **PostgreSQL Persistence**: Full database storage with Drizzle ORM, replacing in-memory storage
- **Audit Trail**: Comprehensive logging of all stage changes and decisions
- **Live Processing Panel**: Real-time SSE-based event streaming for demo visibility
- **Analytics Dashboard**: Full metrics page with funnel conversion, timeseries, and rejection analysis
- **Integration Scaffolding**: CRM (HubSpot), E-Sign (mock), and PDF generation modules

### New Pages
- `/` - Main loan application chat interface
- `/dashboard` - Analytics dashboard with metrics

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, built using Vite for fast development and optimized production builds.

**UI Component Library**: shadcn/ui components built on Radix UI primitives with Tailwind CSS styling. Components are located in `client/src/components/ui/` and configured via `components.json`.

**State Management**: React Query (@tanstack/react-query) for server state management and async data fetching. Local component state with React hooks.

**Routing**: Wouter for lightweight client-side routing.

**Styling System**: 
- Tailwind CSS with custom design tokens defined in CSS variables
- Dark/light theme support via class-based dark mode
- Custom color palette following fintech-inspired design guidelines

**Key Frontend Components**:
- `ChatInterface`: Main conversational UI for loan application flow
- `ProcessStepper`: Visual progress indicator showing loan stages
- `LiveTrace`: Real-time SSE event display panel
- `AnimatedBackground`: Subtle gradient animations for modern aesthetics
- `ThemeToggle`: Dark/light mode switcher

### Backend Architecture

**Framework**: Express.js with TypeScript running on Node.js.

**API Structure**: RESTful API with the following endpoints:
- `POST /api/chat` - Handles conversational interactions and agent orchestration
- `GET /api/application/:id` - Fetch application details
- `GET /api/application/:id/messages` - Fetch conversation history
- `GET /api/application/:id/audit` - Fetch audit trail
- `GET /api/events/:applicationId` - SSE endpoint for live events
- `GET /api/sanction-letter/:id` - Generate sanction letter HTML
- `GET /api/metrics/summary` - Dashboard summary metrics
- `GET /api/metrics/funnel` - Funnel conversion data
- `GET /api/metrics/timeseries` - 7-day application trends
- `GET /api/metrics/rejection-reasons` - Rejection analysis
- `GET /api/health` - Health check endpoint

**Multi-Agent System**:
- **Orchestrator Agent**: Routes conversations to appropriate specialized agents based on application stage
- **Sales Agent**: Collects loan requirements and personal information
- **Verification Agent**: Handles KYC verification (PAN, Aadhar)
- **Underwriting Agent**: Performs credit assessment and eligibility checks
- **Sanction Agent**: Generates loan offers and sanction letters

**AI Integration**: OpenAI API (`openai`) with gpt-4o-mini model for natural language processing. Requires `OPENAI_API_KEY` environment variable.

**Storage**: PostgreSQL-backed `DatabaseStorage` class with automatic audit trail. Uses interface pattern (`IStorage`) for flexibility.

### Integration Modules

Located in `server/integrations/`:

**CRM (`/crm`)**: HubSpot CRM integration for lead tracking
- Contact creation/updates
- Deal stage management
- Configurable via `HUBSPOT_API_KEY` (falls back to mock mode)

**E-Sign (`/esign`)**: Electronic signature module
- Mock provider for development
- Extensible interface for DocuSign, Adobe Sign, etc.

**PDF (`/pdf`)**: Sanction letter generation
- HTML-based document generation
- Ready for Puppeteer integration for true PDF output

### Data Layer

**Schema Definition**: Drizzle ORM schemas in `shared/schema.ts` with Zod validation.

**Database Tables**:
- `loan_applications` - Core application data
- `chat_messages` - Conversation history
- `audit_events` - Stage changes and decision audit trail

**Key Data Models**:
- `LoanApplication`: Tracks application state, user details, loan parameters, and approval status
- `ChatMessage`: Stores conversation history with role, content, and agent attribution
- `AuditEvent`: Records all stage transitions, decisions, and timestamps

### Event System

**Server-Sent Events (SSE)**: Real-time event streaming for application processing
- Events include: agent_started, agent_completed, kyc_check, credit_check, underwriting_decision, pdf_generation
- Heartbeat mechanism for connection health
- Frontend `LiveTrace` component consumes events

### Build System

**Development**: Vite dev server with HMR for frontend, tsx for backend TypeScript execution.

**Production Build**: 
- Vite builds frontend to `dist/public`
- esbuild bundles server with selective dependency bundling for optimized cold starts
- Combined output in `dist/` directory

## External Dependencies

### AI Services
- **Google Gemini API**: Powers conversational AI agents via `@google/genai` package. Requires `GEMINI_API_KEY` environment variable.

### Database
- **PostgreSQL**: Configured via `DATABASE_URL` environment variable. Uses Drizzle ORM for type-safe database operations.
- **connect-pg-simple**: Session storage for Express sessions.

### Core Frontend Libraries
- **@tanstack/react-query**: Server state management
- **Radix UI**: Accessible UI primitives (dialog, dropdown, tabs, etc.)
- **Tailwind CSS**: Utility-first styling
- **Recharts**: Dashboard charts and visualizations
- **Lucide React**: Icon library
- **wouter**: Client-side routing

### Core Backend Libraries
- **Express.js**: HTTP server framework
- **Drizzle ORM**: Database toolkit
- **Zod**: Schema validation
- **@google/genai**: Gemini AI integration

### Development Tools
- **Vite**: Frontend build tool with React plugin
- **esbuild**: Server bundling for production
- **tsx**: TypeScript execution for development
- **drizzle-kit**: Database migration tooling

## Environment Variables

Required:
- `GEMINI_API_KEY` - Google Gemini API key for AI agents
- `DATABASE_URL` - PostgreSQL connection string

Optional:
- `HUBSPOT_API_KEY` - HubSpot CRM integration (falls back to mock mode)
