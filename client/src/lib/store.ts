import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ChatMessage, LoanApplication, ProcessStage } from '@shared/schema';

export interface Applicant {
  name?: string;
  phone?: string;
  email?: string;
  incomeMonthly?: number;
  employmentType?: string;
  panNumber?: string;
  aadharNumber?: string;
  dateOfBirth?: string;
  placeOfBirth?: string;
  requestedAmount?: number;
  approvedAmount?: number;
  loanPurpose?: string;
  loanTenure?: number;
  creditScore?: number;
  interestRate?: number;
  emi?: number;
  status?: string;
}

export interface Address {
  country?: string;
  pin?: string;
  postOffice?: string;
  district?: string;
  state?: string;
  city?: string;
  line1?: string;
  line2?: string;
}

export interface Bank {
  ifsc?: string;
  bankName?: string;
  branch?: string;
  micr?: string;
  address?: string;
  city?: string;
  state?: string;
}

export interface Validations {
  pinValidated?: boolean;
  ifscValidated?: boolean;
  geoMismatchFlags?: string[];
  lastCheckedAt?: string;
}

export interface AuditEvent {
  id: string;
  type: string;
  timestamp: number;
  details: Record<string, unknown>;
}

export interface ApiCall {
  id: string;
  endpoint: string;
  latency: number;
  status: 'success' | 'error' | 'pending';
  timestamp: number;
  cached?: boolean;
  errorReason?: string;
}

export interface ChatSession {
  sessionId: string;
  messages: ChatMessage[];
  applicationId?: string;
  application?: LoanApplication;
  stages: ProcessStage[];
  currentAgent: string;
  isThinking: boolean;
}

export interface ApplicationState {
  applicant: Applicant;
  address: Address;
  bank: Bank;
  validations: Validations;
  chat: ChatSession;
  auditTrail: AuditEvent[];
  apiCalls: ApiCall[];
  
  setApplicant: (data: Partial<Applicant>) => void;
  setAddress: (data: Partial<Address>) => void;
  setBank: (data: Partial<Bank>) => void;
  setValidations: (data: Partial<Validations>) => void;
  
  addMessage: (message: ChatMessage) => void;
  setMessages: (messages: ChatMessage[]) => void;
  clearMessages: () => void;
  setThinking: (isThinking: boolean) => void;
  setApplicationId: (id: string) => void;
  setApplication: (app: LoanApplication | undefined) => void;
  setStages: (stages: ProcessStage[]) => void;
  setCurrentAgent: (agent: string) => void;
  
  addAuditEvent: (event: Omit<AuditEvent, 'id' | 'timestamp'>) => void;
  addApiCall: (call: Omit<ApiCall, 'id' | 'timestamp'>) => void;
  clearApiCalls: () => void;
  
  resetApplication: () => void;
  exportContext: () => string;
  attachToContext: (source: string, data: Record<string, unknown>) => void;
  syncFromApplication: (app: LoanApplication) => void;
}

const initialStages: ProcessStage[] = [
  { id: "sales", name: "Requirements", description: "Collecting loan details", status: "pending", agent: "sales" },
  { id: "verification", name: "KYC Verification", description: "Verifying identity", status: "pending", agent: "verification" },
  { id: "underwriting", name: "Credit Check", description: "Evaluating eligibility", status: "pending", agent: "underwriting" },
  { id: "sanction", name: "Loan Offer", description: "Generating approval", status: "pending", agent: "sanction" },
  { id: "suggestion", name: "Recommendations", description: "Bank & scheme suggestions", status: "pending", agent: "suggestion" },
];

const welcomeMessage: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content: "Hello! Welcome to QuickLoan AI. I'm here to help you get a personal loan approved in minutes, not days.\n\nI'll guide you through the entire process:\n\n1. First, let's understand your loan requirements\n2. Then, we'll verify your identity (KYC)\n3. Next, we'll check your credit eligibility\n4. Finally, you'll receive your loan offer!\n\nLet's get started! What is the loan amount you're looking for?",
  agent: "sales",
  timestamp: Date.now(),
  quickReplies: ["Rs. 1,00,000", "Rs. 2,50,000", "Rs. 5,00,000", "Rs. 10,00,000"],
};

const initialChatSession: ChatSession = {
  sessionId: `session-${Date.now()}`,
  messages: [welcomeMessage],
  stages: initialStages,
  currentAgent: "sales",
  isThinking: false,
};

export const useApplicationStore = create<ApplicationState>()(
  persist(
    (set, get) => ({
      applicant: {},
      address: {},
      bank: {},
      validations: {},
      chat: initialChatSession,
      auditTrail: [],
      apiCalls: [],

      setApplicant: (data) => set((state) => ({ 
        applicant: { ...state.applicant, ...data } 
      })),
      
      setAddress: (data) => set((state) => ({ 
        address: { ...state.address, ...data } 
      })),
      
      setBank: (data) => set((state) => ({ 
        bank: { ...state.bank, ...data } 
      })),
      
      setValidations: (data) => set((state) => ({ 
        validations: { ...state.validations, ...data } 
      })),

      addMessage: (message) => set((state) => ({
        chat: {
          ...state.chat,
          messages: [...state.chat.messages, message],
        }
      })),
      
      setMessages: (messages) => set((state) => ({
        chat: { ...state.chat, messages }
      })),
      
      clearMessages: () => set((state) => ({
        chat: {
          ...initialChatSession,
          sessionId: `session-${Date.now()}`,
        },
        applicant: {},
        address: {},
        bank: {},
        validations: {},
        auditTrail: [],
      })),
      
      setThinking: (isThinking) => set((state) => ({
        chat: { ...state.chat, isThinking }
      })),
      
      setApplicationId: (id) => set((state) => ({
        chat: { ...state.chat, applicationId: id }
      })),
      
      setApplication: (app) => set((state) => ({
        chat: { ...state.chat, application: app }
      })),
      
      setStages: (stages) => set((state) => ({
        chat: { ...state.chat, stages }
      })),
      
      setCurrentAgent: (agent) => set((state) => ({
        chat: { ...state.chat, currentAgent: agent }
      })),

      addAuditEvent: (event) => set((state) => ({
        auditTrail: [...state.auditTrail, {
          ...event,
          id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          timestamp: Date.now(),
        }]
      })),
      
      addApiCall: (call) => set((state) => ({
        apiCalls: [...state.apiCalls.slice(-49), {
          ...call,
          id: `api-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          timestamp: Date.now(),
        }]
      })),
      
      clearApiCalls: () => set({ apiCalls: [] }),

      resetApplication: () => set({
        applicant: {},
        address: {},
        bank: {},
        validations: {},
        chat: {
          ...initialChatSession,
          sessionId: `session-${Date.now()}`,
        },
        auditTrail: [],
        apiCalls: [],
      }),

      exportContext: () => {
        const state = get();
        const context = {
          applicant: state.applicant,
          address: state.address,
          bank: state.bank,
          validations: state.validations,
          chat: {
            sessionId: state.chat.sessionId,
            messageCount: state.chat.messages.length,
            currentAgent: state.chat.currentAgent,
          },
          auditTrail: state.auditTrail,
        };
        return JSON.stringify(context, null, 2);
      },

      attachToContext: (source, data) => {
        const state = get();
        state.addAuditEvent({
          type: 'CONTEXT_ATTACHED',
          details: { source, data },
        });
        
        if (source === 'ifsc' && data.bankName) {
          set((s) => ({
            bank: { ...s.bank, ...data as Partial<Bank> },
            validations: { ...s.validations, ifscValidated: true, lastCheckedAt: new Date().toISOString() }
          }));
        }
        if (source === 'pincode' && data.state) {
          set((s) => ({
            address: { ...s.address, ...data as Partial<Address> },
            validations: { ...s.validations, pinValidated: true, lastCheckedAt: new Date().toISOString() }
          }));
        }
        if (source === 'global-postal' && data.country) {
          set((s) => ({
            address: { ...s.address, ...data as Partial<Address> }
          }));
        }
      },

      syncFromApplication: (app) => {
        set((state) => ({
          applicant: {
            ...state.applicant,
            name: app.fullName || state.applicant.name,
            phone: app.phone || state.applicant.phone,
            email: app.email || state.applicant.email,
            incomeMonthly: app.monthlyIncome || state.applicant.incomeMonthly,
            employmentType: app.employmentType || state.applicant.employmentType,
            panNumber: app.panNumber || state.applicant.panNumber,
            aadharNumber: app.aadharNumber || state.applicant.aadharNumber,
            dateOfBirth: app.dateOfBirth || state.applicant.dateOfBirth,
            placeOfBirth: app.placeOfBirth || state.applicant.placeOfBirth,
            requestedAmount: app.requestedAmount || state.applicant.requestedAmount,
            approvedAmount: app.approvedAmount || state.applicant.approvedAmount,
            loanPurpose: app.loanPurpose || state.applicant.loanPurpose,
            loanTenure: app.loanTenure || state.applicant.loanTenure,
            creditScore: app.creditScore || state.applicant.creditScore,
            interestRate: app.interestRate || state.applicant.interestRate,
            emi: app.emi || state.applicant.emi,
            status: app.status || state.applicant.status,
          },
          validations: {
            ...state.validations,
            lastCheckedAt: new Date().toISOString(),
          },
        }));
      },
    }),
    {
      name: 'loan-application-storage',
      partialize: (state) => ({
        applicant: state.applicant,
        address: state.address,
        bank: state.bank,
        validations: state.validations,
        chat: state.chat,
        auditTrail: state.auditTrail,
      }),
    }
  )
);
