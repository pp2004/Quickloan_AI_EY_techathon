import { z } from "zod";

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
  fullName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  panNumber: z.string().optional(),
  aadharNumber: z.string().optional(),
  dateOfBirth: z.string().optional(),
  employmentType: z.enum(["salaried", "self-employed", "business"]).optional(),
  monthlyIncome: z.number().optional(),
  requestedAmount: z.number().optional(),
  loanPurpose: z.string().optional(),
  loanTenure: z.number().optional(),
  creditScore: z.number().optional(),
  debtToIncomeRatio: z.number().optional(),
  kycVerified: z.boolean().default(false),
  underwritingPassed: z.boolean().optional(),
  approvedAmount: z.number().optional(),
  interestRate: z.number().optional(),
  emi: z.number().optional(),
  currentStage: z.string().default("greeting"),
  status: z.enum(["pending", "approved", "rejected", "in_progress"]).default("in_progress"),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export type LoanApplication = z.infer<typeof loanApplicationSchema>;

export const insertLoanApplicationSchema = loanApplicationSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertLoanApplication = z.infer<typeof insertLoanApplicationSchema>;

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
});

export type ChatResponse = z.infer<typeof chatResponseSchema>;

export const users = {
  id: "",
  username: "",
  password: "",
};

export type User = typeof users;
export type InsertUser = Omit<User, "id">;
