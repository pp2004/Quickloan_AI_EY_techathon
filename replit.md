# QuickLoan AI - AI-Powered Loan Application

## Overview

QuickLoan AI is a modern web application that delivers a seamless digital personal loan journey using an agentic AI model. The solution employs a Master Orchestrator Agent coordinating specialized Worker Agents (Sales, KYC Verification, Underwriting, Sanction) to guide users through the entire loan application process via a conversational chat interface.

The application unifies fragmented loan processes into a single, automated experience where users can apply for personal loans in minutes through natural conversation with AI agents.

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
- `AnimatedBackground`: Subtle gradient animations for modern aesthetics
- `ThemeToggle`: Dark/light mode switcher

### Backend Architecture

**Framework**: Express.js with TypeScript running on Node.js.

**API Structure**: RESTful API with a single main endpoint:
- `POST /api/chat` - Handles all conversational interactions, message processing, and agent orchestration

**Multi-Agent System**:
- **Orchestrator Agent**: Routes conversations to appropriate specialized agents based on application stage
- **Sales Agent**: Collects loan requirements and personal information
- **Verification Agent**: Handles KYC verification (PAN, Aadhar)
- **Underwriting Agent**: Performs credit assessment and eligibility checks
- **Sanction Agent**: Generates loan offers and sanction letters

**AI Integration**: OpenAI GPT models for natural language processing and conversational responses.

**Storage**: In-memory storage (`MemStorage` class) for development. Uses interface pattern (`IStorage`) to allow easy swap to database-backed storage.

### Data Layer

**Schema Definition**: Zod schemas in `shared/schema.ts` for runtime validation and type safety shared between frontend and backend.

**Database Configuration**: Drizzle ORM configured for PostgreSQL (via `drizzle.config.ts`). Schema ready for migration to persistent storage.

**Key Data Models**:
- `LoanApplication`: Tracks application state, user details, loan parameters, and approval status
- `ChatMessage`: Stores conversation history with role, content, and agent attribution
- `ProcessStage`: Defines workflow stages with status tracking

### Build System

**Development**: Vite dev server with HMR for frontend, tsx for backend TypeScript execution.

**Production Build**: 
- Vite builds frontend to `dist/public`
- esbuild bundles server with selective dependency bundling for optimized cold starts
- Combined output in `dist/` directory

## External Dependencies

### AI Services
- **OpenAI API**: Powers conversational AI agents via `openai` npm package. Requires `OPENAI_API_KEY` environment variable.

### Database
- **PostgreSQL**: Configured via `DATABASE_URL` environment variable. Uses Drizzle ORM for type-safe database operations.
- **connect-pg-simple**: Session storage for Express sessions (available but not actively used in current implementation).

### Core Frontend Libraries
- **@tanstack/react-query**: Server state management
- **Radix UI**: Accessible UI primitives (dialog, dropdown, tabs, etc.)
- **Tailwind CSS**: Utility-first styling
- **Lucide React**: Icon library
- **wouter**: Client-side routing

### Core Backend Libraries
- **Express.js**: HTTP server framework
- **Drizzle ORM**: Database toolkit
- **Zod**: Schema validation
- **multer**: File upload handling (available for document uploads)

### Development Tools
- **Vite**: Frontend build tool with React plugin
- **esbuild**: Server bundling for production
- **tsx**: TypeScript execution for development
- **drizzle-kit**: Database migration tooling