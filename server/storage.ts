import type { LoanApplication, InsertLoanApplication, ChatMessage } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createApplication(data: Partial<InsertLoanApplication>): Promise<LoanApplication>;
  getApplication(id: string): Promise<LoanApplication | undefined>;
  updateApplication(id: string, data: Partial<LoanApplication>): Promise<LoanApplication | undefined>;
  getApplicationMessages(applicationId: string): Promise<ChatMessage[]>;
  addMessage(applicationId: string, message: ChatMessage): Promise<void>;
}

export class MemStorage implements IStorage {
  private applications: Map<string, LoanApplication>;
  private messages: Map<string, ChatMessage[]>;

  constructor() {
    this.applications = new Map();
    this.messages = new Map();
  }

  async createApplication(data: Partial<InsertLoanApplication>): Promise<LoanApplication> {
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
}

export const storage = new MemStorage();
