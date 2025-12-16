import { EventEmitter } from "events";

export interface ProcessingEvent {
  applicationId: string;
  eventType: string;
  agent?: string;
  stage?: string;
  status: "started" | "completed" | "error";
  message: string;
  timestamp: number;
  latencyMs?: number;
  details?: Record<string, any>;
}

class ProcessingEventEmitter extends EventEmitter {
  private startTimes: Map<string, number> = new Map();

  emitEvent(event: ProcessingEvent): void {
    this.emit(`application:${event.applicationId}`, event);
    this.emit("all", event);
  }

  startTimer(applicationId: string, eventType: string): void {
    this.startTimes.set(`${applicationId}:${eventType}`, Date.now());
  }

  endTimer(applicationId: string, eventType: string): number {
    const key = `${applicationId}:${eventType}`;
    const startTime = this.startTimes.get(key);
    this.startTimes.delete(key);
    return startTime ? Date.now() - startTime : 0;
  }

  emitAgentStart(applicationId: string, agent: string): void {
    this.startTimer(applicationId, agent);
    this.emitEvent({
      applicationId,
      eventType: `${agent}_agent_started`,
      agent,
      status: "started",
      message: `${agent.charAt(0).toUpperCase() + agent.slice(1)} Agent processing...`,
      timestamp: Date.now(),
    });
  }

  emitAgentComplete(applicationId: string, agent: string, details?: Record<string, any>): void {
    const latencyMs = this.endTimer(applicationId, agent);
    this.emitEvent({
      applicationId,
      eventType: `${agent}_agent_completed`,
      agent,
      status: "completed",
      message: `${agent.charAt(0).toUpperCase() + agent.slice(1)} Agent completed`,
      timestamp: Date.now(),
      latencyMs,
      details,
    });
  }

  emitAgentError(applicationId: string, agent: string, error: string): void {
    const latencyMs = this.endTimer(applicationId, agent);
    this.emitEvent({
      applicationId,
      eventType: `${agent}_agent_error`,
      agent,
      status: "error",
      message: error,
      timestamp: Date.now(),
      latencyMs,
    });
  }

  emitStageChange(applicationId: string, fromStage: string, toStage: string): void {
    this.emitEvent({
      applicationId,
      eventType: "stage_change",
      stage: toStage,
      status: "completed",
      message: `Stage changed from ${fromStage} to ${toStage}`,
      timestamp: Date.now(),
    });
  }

  emitKYCCheck(applicationId: string, passed: boolean): void {
    this.emitEvent({
      applicationId,
      eventType: "kyc_check",
      status: passed ? "completed" : "error",
      message: passed ? "KYC verification passed" : "KYC verification failed",
      timestamp: Date.now(),
    });
  }

  emitCreditCheck(applicationId: string, score: number): void {
    this.emitEvent({
      applicationId,
      eventType: "credit_check",
      status: "completed",
      message: `Credit score retrieved: ${score}`,
      timestamp: Date.now(),
      details: { creditScore: score },
    });
  }

  emitUnderwritingDecision(applicationId: string, approved: boolean, amount?: number): void {
    this.emitEvent({
      applicationId,
      eventType: "underwriting_decision",
      status: approved ? "completed" : "error",
      message: approved 
        ? `Loan approved for Rs. ${amount?.toLocaleString() || 0}` 
        : "Loan application rejected",
      timestamp: Date.now(),
      details: { approved, amount },
    });
  }

  emitPDFGeneration(applicationId: string, status: "started" | "completed" | "error"): void {
    this.emitEvent({
      applicationId,
      eventType: "pdf_generation",
      status,
      message: status === "completed" 
        ? "Sanction letter PDF generated" 
        : status === "started" 
          ? "Generating sanction letter..." 
          : "PDF generation failed",
      timestamp: Date.now(),
    });
  }

  emitCRMUpdate(applicationId: string, status: "started" | "completed" | "error"): void {
    this.emitEvent({
      applicationId,
      eventType: "crm_update",
      status,
      message: status === "completed" 
        ? "CRM record updated" 
        : status === "started" 
          ? "Updating CRM..." 
          : "CRM update failed",
      timestamp: Date.now(),
    });
  }
}

export const processingEvents = new ProcessingEventEmitter();
