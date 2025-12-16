import type { LoanApplication, ChatMessage, ProcessStage } from "@shared/schema";
import { salesAgent } from "./salesAgent";
import { verificationAgent } from "./verificationAgent";
import { underwritingAgent } from "./underwritingAgent";
import { sanctionAgent } from "./sanctionAgent";
import { getDefaultStages, updateStagesForCurrentStage, type AgentContext, type AgentResponse } from "./types";

export interface OrchestratorResult {
  response: ChatMessage;
  updatedApplication: LoanApplication;
  stages: ProcessStage[];
  currentAgent: string;
}

export async function orchestrateConversation(
  application: LoanApplication,
  userMessage: string,
  conversationHistory: ChatMessage[]
): Promise<OrchestratorResult> {
  const currentStage = application.currentStage || "sales";
  
  const context: AgentContext = {
    application,
    userMessage,
    conversationHistory,
  };

  let agentResponse: AgentResponse;
  let currentAgent: string;

  switch (currentStage) {
    case "greeting":
    case "sales":
      agentResponse = await salesAgent.process(context);
      currentAgent = "sales";
      break;
    case "verification":
      agentResponse = await verificationAgent.process(context);
      currentAgent = "verification";
      break;
    case "underwriting":
      agentResponse = await underwritingAgent.process(context);
      currentAgent = "underwriting";
      break;
    case "sanction":
      agentResponse = await sanctionAgent.process(context);
      currentAgent = "sanction";
      break;
    case "completed":
      agentResponse = {
        message: "Your loan application is complete! Is there anything else I can help you with?",
        quickReplies: ["Check loan status", "Download documents", "Contact support"],
        updatedApplication: {},
      };
      currentAgent = "orchestrator";
      break;
    case "rejected":
      agentResponse = {
        message: "I'm sorry your application wasn't approved this time. Would you like to discuss alternatives or start a new application?",
        quickReplies: ["Try different amount", "Start new application", "Speak to advisor"],
        updatedApplication: {},
      };
      currentAgent = "orchestrator";
      break;
    default:
      agentResponse = await salesAgent.process(context);
      currentAgent = "sales";
  }

  const newStage = agentResponse.nextStage || currentStage;
  
  const updatedApplication: LoanApplication = {
    ...application,
    ...agentResponse.updatedApplication,
    currentStage: newStage,
    updatedAt: Date.now(),
  };

  const stages = updateStagesForCurrentStage(getDefaultStages(), newStage);

  const responseMessage: ChatMessage = {
    id: `assistant-${Date.now()}`,
    role: "assistant",
    content: agentResponse.message,
    agent: currentAgent,
    timestamp: Date.now(),
    quickReplies: agentResponse.quickReplies,
    documentUrl: agentResponse.documentUrl,
    documentType: agentResponse.documentType,
  };

  return {
    response: responseMessage,
    updatedApplication,
    stages,
    currentAgent,
  };
}
