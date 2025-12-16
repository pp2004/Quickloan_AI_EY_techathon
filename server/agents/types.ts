import type { LoanApplication, ProcessStage, ChatMessage } from "@shared/schema";

export interface AgentContext {
  application: LoanApplication;
  userMessage: string;
  conversationHistory: ChatMessage[];
}

export interface AgentResponse {
  message: string;
  quickReplies?: string[];
  updatedApplication: Partial<LoanApplication>;
  nextStage?: string;
  documentUrl?: string;
  documentType?: "pdf" | "image";
  requiresOtp?: { type: 'email' | 'phone'; value: string };
}

export interface Agent {
  name: string;
  process(context: AgentContext): Promise<AgentResponse>;
}

export function getDefaultStages(): ProcessStage[] {
  return [
    { id: "sales", name: "Requirements", description: "Collecting loan details", status: "pending", agent: "sales" },
    { id: "verification", name: "KYC Verification", description: "Verifying identity", status: "pending", agent: "verification" },
    { id: "underwriting", name: "Credit Check", description: "Evaluating eligibility", status: "pending", agent: "underwriting" },
    { id: "sanction", name: "Loan Offer", description: "Generating approval", status: "pending", agent: "sanction" },
    { id: "suggestion", name: "Recommendations", description: "Bank & scheme suggestions", status: "pending", agent: "suggestion" },
  ];
}

export function updateStagesForCurrentStage(stages: ProcessStage[], currentStage: string): ProcessStage[] {
  const stageOrder = ["sales", "verification", "underwriting", "sanction", "suggestion", "scheme", "completed"];
  const currentIndex = stageOrder.indexOf(currentStage);
  
  return stages.map((stage, index) => {
    if (index < currentIndex) {
      return { ...stage, status: "completed" as const };
    } else if (stageOrder[index] === currentStage) {
      return { ...stage, status: "active" as const };
    } else {
      return { ...stage, status: "pending" as const };
    }
  });
}
