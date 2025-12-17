import type { LoanApplication, ChatMessage, ProcessStage } from "@shared/schema";
import { salesAgent } from "./salesAgent";
import { verificationAgent } from "./verificationAgent";
import { underwritingAgent } from "./underwritingAgent";
import { sanctionAgent } from "./sanctionAgent";
import { suggestionAgent } from "./suggestionAgent";
import { schemeAgent } from "./schemeAgent";
import { getDefaultStages, updateStagesForCurrentStage, type AgentContext, type AgentResponse } from "./types";
import { processingEvents } from "../services/eventEmitter";

export interface OrchestratorResult {
  response: ChatMessage;
  updatedApplication: LoanApplication;
  stages: ProcessStage[];
  currentAgent: string;
  requiresOtp?: { type: 'email' | 'phone'; value: string };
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
        if (agentResponse.updatedApplication?.kycVerified !== undefined && agentResponse.updatedApplication.kycVerified !== null) {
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
        if (agentResponse.updatedApplication?.underwritingPassed !== undefined && agentResponse.updatedApplication.underwritingPassed !== null) {
          processingEvents.emitUnderwritingDecision(
            application.id, 
            agentResponse.updatedApplication.underwritingPassed,
            agentResponse.updatedApplication.approvedAmount ?? undefined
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
    case "suggestion":
      processingEvents.emitAgentStart(application.id, "suggestion");
      try {
        agentResponse = await suggestionAgent.process(context);
        processingEvents.emitAgentComplete(application.id, "suggestion");
      } catch (error) {
        processingEvents.emitAgentError(application.id, "suggestion", String(error));
        throw error;
      }
      currentAgent = "suggestion";
      
      if (userMessage.toLowerCase().includes("scheme") || userMessage.toLowerCase().includes("government")) {
        agentResponse.nextStage = "scheme";
      }
      break;
    case "scheme":
      processingEvents.emitAgentStart(application.id, "scheme");
      try {
        agentResponse = await schemeAgent.process(context);
        processingEvents.emitAgentComplete(application.id, "scheme");
      } catch (error) {
        processingEvents.emitAgentError(application.id, "scheme", String(error));
        throw error;
      }
      currentAgent = "scheme";
      
      if (userMessage.toLowerCase().includes("bank") || userMessage.toLowerCase().includes("recommendation")) {
        agentResponse.nextStage = "suggestion";
      } else if (userMessage.toLowerCase().includes("download") || userMessage.toLowerCase().includes("letter")) {
        agentResponse.nextStage = "completed";
      }
      break;
    case "completed":
      agentResponse = {
        message: "Your loan application is complete! Is there anything else I can help you with?",
        quickReplies: ["View Bank Recommendations", "View Government Schemes", "Download Sanction Letter", "Contact support"],
        updatedApplication: {},
      };
      currentAgent = "orchestrator";
      
      if (userMessage.toLowerCase().includes("recommendation") || userMessage.toLowerCase().includes("bank")) {
        agentResponse = await suggestionAgent.process(context);
        currentAgent = "suggestion";
      } else if (userMessage.toLowerCase().includes("scheme") || userMessage.toLowerCase().includes("government")) {
        agentResponse = await schemeAgent.process(context);
        currentAgent = "scheme";
      }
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

  let newStage = agentResponse.nextStage || currentStage;
  
  if (newStage !== currentStage) {
    processingEvents.emitStageChange(application.id, currentStage, newStage);
  }
  
  // Auto-continue to next agent when stage changes (e.g., sales -> verification)
  // This provides seamless transition without requiring user input
  let salesUpdates: Partial<LoanApplication> = {};
  if (currentStage === "sales" && newStage === "verification") {
    // Preserve all sales agent updates
    salesUpdates = { ...agentResponse.updatedApplication };
    
    const updatedAppForVerification: LoanApplication = {
      ...application,
      ...salesUpdates,
      currentStage: newStage,
      updatedAt: Date.now(),
    };
    
    const verificationContext: AgentContext = {
      application: updatedAppForVerification,
      userMessage: "Start verification",
      conversationHistory: [...conversationHistory, {
        id: `sales-complete-${Date.now()}`,
        role: "assistant",
        content: agentResponse.message,
        agent: "sales",
        timestamp: Date.now(),
      }],
    };
    
    processingEvents.emitAgentStart(application.id, "verification");
    try {
      const verificationResponse = await verificationAgent.process(verificationContext);
      processingEvents.emitAgentComplete(application.id, "verification");
      
      // Combine the sales summary with verification intro
      const combinedMessage = `${agentResponse.message}\n\n---\n\n${verificationResponse.message}`;
      
      // Merge both sales and verification updates
      agentResponse = {
        ...verificationResponse,
        message: combinedMessage,
        updatedApplication: {
          ...salesUpdates,
          ...verificationResponse.updatedApplication,
        },
      };
      currentAgent = "verification";
      
      // Only advance stage if verification explicitly returns a next stage AND no OTP is required
      // If OTP is required, stay in verification stage until OTP is completed
      if (!verificationResponse.requiresOtp) {
        const verificationNextStage = verificationResponse.nextStage || "verification";
        if (verificationNextStage !== "verification") {
          processingEvents.emitStageChange(application.id, "verification", verificationNextStage);
        }
        newStage = verificationNextStage;
      } else {
        // Stay in verification stage when OTP is required
        newStage = "verification";
      }
    } catch (error) {
      processingEvents.emitAgentError(application.id, "verification", String(error));
      // If verification fails, just return sales response but keep the updates
      agentResponse.updatedApplication = salesUpdates;
    }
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
    requiresOtp: agentResponse.requiresOtp,
  };
}
