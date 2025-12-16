import { z } from "zod";
import { pgTable, text, integer, boolean, timestamp, jsonb, serial, real } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";

export const LoanStage = {
  GREETING: "greeting",
  SALES: "sales",
  VERIFICATION: "verification",
  UNDERWRITING: "underwriting",
  SANCTION: "sanction",
  COMPLETED: "completed",
  REJECTED: "rejected",
} as const;

export type LoanStageType = (typeof LoanStage)[keyof typeof LoanStage];

export const AgentType = {
  ORCHESTRATOR: "orchestrator",
  SALES: "sales",
  VERIFICATION: "verification",
  UNDERWRITING: "underwriting",
  SANCTION: "sanction",
} as const;

export type AgentTypeValue = (typeof AgentType)[keyof typeof AgentType];

export const MessageRole = {
  USER: "user",
  ASSISTANT: "assistant",
  SYSTEM: "system",
} as const;

export type MessageRoleType = (typeof MessageRole)[keyof typeof MessageRole];

// Database Tables
export const loanApplications = pgTable("loan_applications", {
  id: text("id").primaryKey(),
  fullName: text("full_name"),
  email: text("email"),
  phone: text("phone"),
  panNumber: text("pan_number"),
  aadharNumber: text("aadhar_number"),
  dateOfBirth: text("date_of_birth"),
  placeOfBirth: text("place_of_birth"),
  emailVerified: boolean("email_verified").default(false),
  phoneVerified: boolean("phone_verified").default(false),
  employmentType: text("employment_type"),
  monthlyIncome: integer("monthly_income"),
  requestedAmount: integer("requested_amount"),
  loanPurpose: text("loan_purpose"),
  loanTenure: integer("loan_tenure"),
  creditScore: integer("credit_score"),
  debtToIncomeRatio: real("debt_to_income_ratio"),
  kycVerified: boolean("kyc_verified").default(false),
  underwritingPassed: boolean("underwriting_passed"),
  approvedAmount: integer("approved_amount"),
  interestRate: real("interest_rate"),
  emi: integer("emi"),
  currentStage: text("current_stage").default("greeting"),
  status: text("status").default("in_progress"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  messageId: text("message_id").notNull(),
  applicationId: text("application_id").notNull().references(() => loanApplications.id),
  role: text("role").notNull(),
  content: text("content").notNull(),
  agent: text("agent"),
  timestamp: timestamp("timestamp").defaultNow(),
  quickReplies: jsonb("quick_replies"),
  documentUrl: text("document_url"),
  documentType: text("document_type"),
});

export const auditEvents = pgTable("audit_events", {
  id: serial("id").primaryKey(),
  applicationId: text("application_id").notNull().references(() => loanApplications.id),
  eventType: text("event_type").notNull(),
  previousStage: text("previous_stage"),
  newStage: text("new_stage"),
  previousStatus: text("previous_status"),
  newStatus: text("new_status"),
  agent: text("agent"),
  details: jsonb("details"),
  latencyMs: integer("latency_ms"),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Relations
export const loanApplicationsRelations = relations(loanApplications, ({ many }) => ({
  messages: many(chatMessages),
  auditEvents: many(auditEvents),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  application: one(loanApplications, {
    fields: [chatMessages.applicationId],
    references: [loanApplications.id],
  }),
}));

export const auditEventsRelations = relations(auditEvents, ({ one }) => ({
  application: one(loanApplications, {
    fields: [auditEvents.applicationId],
    references: [loanApplications.id],
  }),
}));

// Zod schemas for validation
export const chatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant", "system"]),
  content: z.string(),
  agent: z.string().optional(),
  timestamp: z.number(),
  quickReplies: z.array(z.string()).optional(),
  documentUrl: z.string().optional(),
  documentType: z.enum(["pdf", "image"]).optional(),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const loanApplicationSchema = z.object({
  id: z.string(),
  fullName: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  panNumber: z.string().optional().nullable(),
  aadharNumber: z.string().optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  placeOfBirth: z.string().optional().nullable(),
  emailVerified: z.boolean().default(false),
  phoneVerified: z.boolean().default(false),
  employmentType: z.enum(["salaried", "self-employed", "business"]).optional().nullable(),
  monthlyIncome: z.number().optional().nullable(),
  requestedAmount: z.number().optional().nullable(),
  loanPurpose: z.string().optional().nullable(),
  loanTenure: z.number().optional().nullable(),
  creditScore: z.number().optional().nullable(),
  debtToIncomeRatio: z.number().optional().nullable(),
  kycVerified: z.boolean().default(false),
  underwritingPassed: z.boolean().optional().nullable(),
  approvedAmount: z.number().optional().nullable(),
  interestRate: z.number().optional().nullable(),
  emi: z.number().optional().nullable(),
  currentStage: z.string().default("greeting"),
  status: z.enum(["pending", "approved", "rejected", "in_progress"]).default("in_progress"),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export type LoanApplication = z.infer<typeof loanApplicationSchema>;

export const insertLoanApplicationSchema = createInsertSchema(loanApplications).omit({
  createdAt: true,
  updatedAt: true,
});

export type InsertLoanApplication = z.infer<typeof insertLoanApplicationSchema>;

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  timestamp: true,
});

export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

export const insertAuditEventSchema = createInsertSchema(auditEvents).omit({
  id: true,
  timestamp: true,
});

export type InsertAuditEvent = z.infer<typeof insertAuditEventSchema>;

export const agentStateSchema = z.object({
  agent: z.string(),
  status: z.enum(["idle", "processing", "completed", "error"]),
  message: z.string().optional(),
});

export type AgentState = z.infer<typeof agentStateSchema>;

export const processStageSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  status: z.enum(["pending", "active", "completed", "error"]),
  agent: z.string(),
});

export type ProcessStage = z.infer<typeof processStageSchema>;

export const chatRequestSchema = z.object({
  message: z.string(),
  applicationId: z.string().optional(),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const chatResponseSchema = z.object({
  message: chatMessageSchema,
  application: loanApplicationSchema.optional(),
  stages: z.array(processStageSchema),
  currentAgent: z.string(),
  requiresOtp: z.object({
    type: z.enum(['email', 'phone']),
    value: z.string(),
  }).optional(),
});

export type ChatResponse = z.infer<typeof chatResponseSchema>;

export const auditEventSchema = z.object({
  id: z.number(),
  applicationId: z.string(),
  eventType: z.string(),
  previousStage: z.string().optional().nullable(),
  newStage: z.string().optional().nullable(),
  previousStatus: z.string().optional().nullable(),
  newStatus: z.string().optional().nullable(),
  agent: z.string().optional().nullable(),
  details: z.any().optional().nullable(),
  latencyMs: z.number().optional().nullable(),
  timestamp: z.date(),
});

export type AuditEvent = z.infer<typeof auditEventSchema>;

// API Response schemas for external integrations
export const ifscResponseSchema = z.object({
  ifsc: z.string(),
  bankName: z.string(),
  branch: z.string(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  micr: z.string().optional(),
  contact: z.string().optional(),
  valid: z.boolean(),
});

export type IFSCResponse = z.infer<typeof ifscResponseSchema>;

export const pincodeResponseSchema = z.object({
  pin: z.string(),
  postOffices: z.array(z.object({
    name: z.string(),
    branchType: z.string().optional(),
    deliveryStatus: z.string().optional(),
    district: z.string(),
    state: z.string(),
  })),
  valid: z.boolean(),
});

export type PincodeResponse = z.infer<typeof pincodeResponseSchema>;

export const globalPostalResponseSchema = z.object({
  country: z.string(),
  postalCode: z.string(),
  places: z.array(z.object({
    name: z.string(),
    state: z.string().optional(),
    stateCode: z.string().optional(),
    latitude: z.string().optional(),
    longitude: z.string().optional(),
  })),
  valid: z.boolean(),
});

export type GlobalPostalResponse = z.infer<typeof globalPostalResponseSchema>;

export const contextAttachmentSchema = z.object({
  source: z.string(),
  data: z.record(z.unknown()),
  timestamp: z.number(),
});

export type ContextAttachment = z.infer<typeof contextAttachmentSchema>;

// Legacy exports for compatibility
export const users = {
  id: "",
  username: "",
  password: "",
};

export type User = typeof users;
export type InsertUser = Omit<User, "id">;
