import type { LoanApplication, ChatMessage, ProcessStage } from "@shared/schema";
import { salesAgent } from "./salesAgent";
import { verificationAgent } from "./verificationAgent";
import { underwritingAgent } from "./underwritingAgent";
import { sanctionAgent } from "./sanctionAgent";
import { getDefaultStages, updateStagesForCurrentStage, type AgentContext, type AgentResponse } from "./types";
import { processingEvents } from "../services/eventEmitter";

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
      processingEvents.emitAgentStart(application.id, "sales");
      try {
        agentResponse = await salesAgent.process(context);
        processingEvents.emitAgentComplete(application.id, "sales", { 
          dataCollected: Object.keys(agentResponse.updatedApplication || {}).length 
        });
      } catch (error) {
        processingEvents.emitAgentError(application.id, "sales", String(error));
        throw error;
      }
      currentAgent = "sales";
      break;
    case "verification":
      processingEvents.emitAgentStart(application.id, "verification");
      try {
        agentResponse = await verificationAgent.process(context);
        if (agentResponse.updatedApplication?.kycVerified !== undefined) {
          processingEvents.emitKYCCheck(application.id, agentResponse.updatedApplication.kycVerified);
        }
        if (agentResponse.updatedApplication?.creditScore) {
          processingEvents.emitCreditCheck(application.id, agentResponse.updatedApplication.creditScore);
        }
        processingEvents.emitAgentComplete(application.id, "verification");
      } catch (error) {
        processingEvents.emitAgentError(application.id, "verification", String(error));
        throw error;
      }
      currentAgent = "verification";
      break;
    case "underwriting":
      processingEvents.emitAgentStart(application.id, "underwriting");
      try {
        agentResponse = await underwritingAgent.process(context);
        if (agentResponse.updatedApplication?.underwritingPassed !== undefined) {
          processingEvents.emitUnderwritingDecision(
            application.id, 
            agentResponse.updatedApplication.underwritingPassed,
            agentResponse.updatedApplication.approvedAmount
          );
        }
        processingEvents.emitAgentComplete(application.id, "underwriting");
      } catch (error) {
        processingEvents.emitAgentError(application.id, "underwriting", String(error));
        throw error;
      }
      currentAgent = "underwriting";
      break;
    case "sanction":
      processingEvents.emitAgentStart(application.id, "sanction");
      try {
        processingEvents.emitPDFGeneration(application.id, "started");
        agentResponse = await sanctionAgent.process(context);
        processingEvents.emitPDFGeneration(application.id, "completed");
        processingEvents.emitAgentComplete(application.id, "sanction");
      } catch (error) {
        processingEvents.emitPDFGeneration(application.id, "error");
        processingEvents.emitAgentError(application.id, "sanction", String(error));
        throw error;
      }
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
      processingEvents.emitAgentStart(application.id, "sales");
      agentResponse = await salesAgent.process(context);
      processingEvents.emitAgentComplete(application.id, "sales");
      currentAgent = "sales";
  }

  const newStage = agentResponse.nextStage || currentStage;
  
  if (newStage !== currentStage) {
    processingEvents.emitStageChange(application.id, currentStage, newStage);
  }
  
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
