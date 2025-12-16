import type { LoanApplication, ChatMessage, InsertAuditEvent } from "@shared/schema";
import { loanApplications, chatMessages, auditEvents } from "@shared/schema";
import { randomUUID } from "crypto";
import { db, isDatabaseConfigured } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  createApplication(data: Partial<LoanApplication>): Promise<LoanApplication>;
  getApplication(id: string): Promise<LoanApplication | undefined>;
  updateApplication(id: string, data: Partial<LoanApplication>): Promise<LoanApplication | undefined>;
  getApplicationMessages(applicationId: string): Promise<ChatMessage[]>;
  addMessage(applicationId: string, message: ChatMessage): Promise<void>;
  addAuditEvent(event: InsertAuditEvent): Promise<void>;
  getAuditEvents(applicationId: string): Promise<any[]>;
  getAllApplications(): Promise<LoanApplication[]>;
  getApplicationsByStatus(status: string): Promise<LoanApplication[]>;
}

function dbRowToLoanApplication(row: any): LoanApplication {
  return {
    id: row.id,
    fullName: row.fullName,
    email: row.email,
    phone: row.phone,
    panNumber: row.panNumber,
    aadharNumber: row.aadharNumber,
    dateOfBirth: row.dateOfBirth,
    placeOfBirth: row.placeOfBirth,
    emailVerified: row.emailVerified ?? false,
    phoneVerified: row.phoneVerified ?? false,
    employmentType: row.employmentType,
    monthlyIncome: row.monthlyIncome,
    requestedAmount: row.requestedAmount,
    loanPurpose: row.loanPurpose,
    loanTenure: row.loanTenure,
    creditScore: row.creditScore,
    debtToIncomeRatio: row.debtToIncomeRatio,
    kycVerified: row.kycVerified ?? false,
    underwritingPassed: row.underwritingPassed,
    approvedAmount: row.approvedAmount,
    interestRate: row.interestRate,
    emi: row.emi,
    currentStage: row.currentStage ?? "greeting",
    status: row.status ?? "in_progress",
    createdAt: row.createdAt?.getTime() ?? Date.now(),
    updatedAt: row.updatedAt?.getTime() ?? Date.now(),
  };
}

function dbRowToChatMessage(row: any): ChatMessage {
  return {
    id: row.messageId,
    role: row.role as "user" | "assistant" | "system",
    content: row.content,
    agent: row.agent || undefined,
    timestamp: row.timestamp?.getTime() ?? Date.now(),
    quickReplies: row.quickReplies as string[] | undefined,
    documentUrl: row.documentUrl || undefined,
    documentType: row.documentType as "pdf" | "image" | undefined,
  };
}

export class DatabaseStorage implements IStorage {
  private getDb() {
    if (!db) throw new Error("Database not configured");
    return db;
  }

  async createApplication(data: Partial<LoanApplication>): Promise<LoanApplication> {
    const id = randomUUID();
    const now = new Date();
    
    const [result] = await this.getDb().insert(loanApplications).values({
      id,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      panNumber: data.panNumber,
      aadharNumber: data.aadharNumber,
      dateOfBirth: data.dateOfBirth,
      placeOfBirth: data.placeOfBirth,
      emailVerified: data.emailVerified ?? false,
      phoneVerified: data.phoneVerified ?? false,
      employmentType: data.employmentType,
      monthlyIncome: data.monthlyIncome,
      requestedAmount: data.requestedAmount,
      loanPurpose: data.loanPurpose,
      loanTenure: data.loanTenure,
      creditScore: data.creditScore,
      debtToIncomeRatio: data.debtToIncomeRatio,
      kycVerified: data.kycVerified ?? false,
      underwritingPassed: data.underwritingPassed,
      approvedAmount: data.approvedAmount,
      interestRate: data.interestRate,
      emi: data.emi,
      currentStage: data.currentStage ?? "greeting",
      status: data.status ?? "in_progress",
      createdAt: now,
      updatedAt: now,
    }).returning();

    await this.addAuditEvent({
      applicationId: id,
      eventType: "application_created",
      newStage: data.currentStage ?? "greeting",
      newStatus: data.status ?? "in_progress",
      agent: "system",
      details: { source: "new_application" },
    });

    return dbRowToLoanApplication(result);
  }

  async getApplication(id: string): Promise<LoanApplication | undefined> {
    const [result] = await this.getDb().select().from(loanApplications).where(eq(loanApplications.id, id));
    return result ? dbRowToLoanApplication(result) : undefined;
  }

  async updateApplication(id: string, data: Partial<LoanApplication>): Promise<LoanApplication | undefined> {
    const existing = await this.getApplication(id);
    if (!existing) return undefined;

    const updateData: any = { updatedAt: new Date() };
    
    if (data.fullName !== undefined) updateData.fullName = data.fullName;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.panNumber !== undefined) updateData.panNumber = data.panNumber;
    if (data.aadharNumber !== undefined) updateData.aadharNumber = data.aadharNumber;
    if (data.dateOfBirth !== undefined) updateData.dateOfBirth = data.dateOfBirth;
    if (data.placeOfBirth !== undefined) updateData.placeOfBirth = data.placeOfBirth;
    if (data.emailVerified !== undefined) updateData.emailVerified = data.emailVerified;
    if (data.phoneVerified !== undefined) updateData.phoneVerified = data.phoneVerified;
    if (data.employmentType !== undefined) updateData.employmentType = data.employmentType;
    if (data.monthlyIncome !== undefined) updateData.monthlyIncome = data.monthlyIncome;
    if (data.requestedAmount !== undefined) updateData.requestedAmount = data.requestedAmount;
    if (data.loanPurpose !== undefined) updateData.loanPurpose = data.loanPurpose;
    if (data.loanTenure !== undefined) updateData.loanTenure = data.loanTenure;
    if (data.creditScore !== undefined) updateData.creditScore = data.creditScore;
    if (data.debtToIncomeRatio !== undefined) updateData.debtToIncomeRatio = data.debtToIncomeRatio;
    if (data.kycVerified !== undefined) updateData.kycVerified = data.kycVerified;
    if (data.underwritingPassed !== undefined) updateData.underwritingPassed = data.underwritingPassed;
    if (data.approvedAmount !== undefined) updateData.approvedAmount = data.approvedAmount;
    if (data.interestRate !== undefined) updateData.interestRate = data.interestRate;
    if (data.emi !== undefined) updateData.emi = data.emi;
    if (data.currentStage !== undefined) updateData.currentStage = data.currentStage;
    if (data.status !== undefined) updateData.status = data.status;

    const [result] = await this.getDb().update(loanApplications)
      .set(updateData)
      .where(eq(loanApplications.id, id))
      .returning();

    const stageChanged = data.currentStage && data.currentStage !== existing.currentStage;
    const statusChanged = data.status && data.status !== existing.status;
    
    if (stageChanged || statusChanged) {
      await this.addAuditEvent({
        applicationId: id,
        eventType: stageChanged ? "stage_change" : "status_change",
        previousStage: existing.currentStage,
        newStage: data.currentStage || existing.currentStage,
        previousStatus: existing.status,
        newStatus: data.status || existing.status,
        agent: data.currentStage || "system",
        details: { updateData },
      });
    }

    return result ? dbRowToLoanApplication(result) : undefined;
  }

  async getApplicationMessages(applicationId: string): Promise<ChatMessage[]> {
    const results = await this.getDb().select().from(chatMessages)
      .where(eq(chatMessages.applicationId, applicationId))
      .orderBy(chatMessages.timestamp);
    
    return results.map(dbRowToChatMessage);
  }

  async addMessage(applicationId: string, message: ChatMessage): Promise<void> {
    await this.getDb().insert(chatMessages).values({
      messageId: message.id,
      applicationId,
      role: message.role,
      content: message.content,
      agent: message.agent,
      quickReplies: message.quickReplies,
      documentUrl: message.documentUrl,
      documentType: message.documentType,
    });
  }

  async addAuditEvent(event: InsertAuditEvent): Promise<void> {
    await this.getDb().insert(auditEvents).values(event);
  }

  async getAuditEvents(applicationId: string): Promise<any[]> {
    return await this.getDb().select().from(auditEvents)
      .where(eq(auditEvents.applicationId, applicationId))
      .orderBy(desc(auditEvents.timestamp));
  }

  async getAllApplications(): Promise<LoanApplication[]> {
    const results = await this.getDb().select().from(loanApplications)
      .orderBy(desc(loanApplications.createdAt));
    return results.map(dbRowToLoanApplication);
  }

  async getApplicationsByStatus(status: string): Promise<LoanApplication[]> {
    const results = await this.getDb().select().from(loanApplications)
      .where(eq(loanApplications.status, status))
      .orderBy(desc(loanApplications.createdAt));
    return results.map(dbRowToLoanApplication);
  }
}

export class MemStorage implements IStorage {
  private applications: Map<string, LoanApplication>;
  private messages: Map<string, ChatMessage[]>;
  private auditLog: Map<string, any[]>;

  constructor() {
    this.applications = new Map();
    this.messages = new Map();
    this.auditLog = new Map();
  }

  async createApplication(data: Partial<LoanApplication>): Promise<LoanApplication> {
    const id = randomUUID();
    const now = Date.now();
    const application: LoanApplication = {
      id,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      panNumber: data.panNumber,
      aadharNumber: data.aadharNumber,
      dateOfBirth: data.dateOfBirth,
      placeOfBirth: data.placeOfBirth,
      emailVerified: data.emailVerified ?? false,
      phoneVerified: data.phoneVerified ?? false,
      employmentType: data.employmentType,
      monthlyIncome: data.monthlyIncome,
      requestedAmount: data.requestedAmount,
      loanPurpose: data.loanPurpose,
      loanTenure: data.loanTenure,
      creditScore: data.creditScore,
      debtToIncomeRatio: data.debtToIncomeRatio,
      kycVerified: data.kycVerified ?? false,
      underwritingPassed: data.underwritingPassed,
      approvedAmount: data.approvedAmount,
      interestRate: data.interestRate,
      emi: data.emi,
      currentStage: data.currentStage ?? "greeting",
      status: data.status ?? "in_progress",
      createdAt: now,
      updatedAt: now,
    };
    this.applications.set(id, application);
    this.messages.set(id, []);
    this.auditLog.set(id, []);
    return application;
  }

  async getApplication(id: string): Promise<LoanApplication | undefined> {
    return this.applications.get(id);
  }

  async updateApplication(id: string, data: Partial<LoanApplication>): Promise<LoanApplication | undefined> {
    const existing = this.applications.get(id);
    if (!existing) return undefined;
    
    const updated: LoanApplication = {
      ...existing,
      ...data,
      updatedAt: Date.now(),
    };
    this.applications.set(id, updated);
    return updated;
  }

  async getApplicationMessages(applicationId: string): Promise<ChatMessage[]> {
    return this.messages.get(applicationId) || [];
  }

  async addMessage(applicationId: string, message: ChatMessage): Promise<void> {
    const msgs = this.messages.get(applicationId) || [];
    msgs.push(message);
    this.messages.set(applicationId, msgs);
  }

  async addAuditEvent(event: InsertAuditEvent): Promise<void> {
    const events = this.auditLog.get(event.applicationId) || [];
    events.push({ ...event, id: events.length + 1, timestamp: new Date() });
    this.auditLog.set(event.applicationId, events);
  }

  async getAuditEvents(applicationId: string): Promise<any[]> {
    return this.auditLog.get(applicationId) || [];
  }

  async getAllApplications(): Promise<LoanApplication[]> {
    return Array.from(this.applications.values());
  }

  async getApplicationsByStatus(status: string): Promise<LoanApplication[]> {
    return Array.from(this.applications.values()).filter(a => a.status === status);
  }
}

const useDatabase = isDatabaseConfigured();
export const storage: IStorage = useDatabase ? new DatabaseStorage() : new MemStorage();
console.log(`[Storage] Using ${useDatabase ? 'PostgreSQL database' : 'in-memory'} storage`);
