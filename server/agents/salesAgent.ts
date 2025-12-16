import { generateChatResponse, type ChatMessage as OpenAIMessage } from "../services/openai";
import type { Agent, AgentContext, AgentResponse } from "./types";

function parseAmount(text: string): number | null {
  const cleaned = text.replace(/[Rs.,₹\s]/gi, "").replace(/lakh/gi, "00000").replace(/lac/gi, "00000");
  const match = cleaned.match(/\d+/);
  return match ? parseInt(match[0]) : null;
}

function parseTenure(text: string): number | null {
  const match = text.match(/\d+/);
  if (!match) return null;
  const num = parseInt(match[0]);
  if (text.toLowerCase().includes("year")) return num * 12;
  return num;
}

export const salesAgent: Agent = {
  name: "sales",
  
  async process(context: AgentContext): Promise<AgentResponse> {
    const { application, userMessage, conversationHistory } = context;
    
    const systemPrompt = `You are a friendly and professional Sales Agent for QuickLoan AI, a personal loan service.
Your role is to collect the user's loan requirements and personal information in a conversational manner.

Current application state:
- Full Name: ${application.fullName || "Not provided"}
- Requested Amount: ${application.requestedAmount ? `Rs. ${application.requestedAmount.toLocaleString()}` : "Not provided"}
- Loan Purpose: ${application.loanPurpose || "Not provided"}
- Loan Tenure: ${application.loanTenure ? `${application.loanTenure} months` : "Not provided"}
- Employment Type: ${application.employmentType || "Not provided"}
- Monthly Income: ${application.monthlyIncome ? `Rs. ${application.monthlyIncome.toLocaleString()}` : "Not provided"}
- Date of Birth: ${application.dateOfBirth || "Not provided"}
- Place of Birth: ${application.placeOfBirth || "Not provided"}
- Email: ${application.email || "Not provided"}
- Phone: ${application.phone || "Not provided"}
- PAN Number: ${application.panNumber || "Not provided"}

You need to collect the following information in order:
1. Loan amount (if not provided)
2. Loan purpose (if not provided)
3. Loan tenure in months (if not provided)
4. Full name (if not provided)
5. Employment type: salaried, self-employed, or business (if not provided)
6. Monthly income (if not provided)
7. Date of Birth AND Place of Birth (city) - Ask for BOTH together in the same question (if either is not provided)
8. Email address (if not provided)
9. Phone number (if not provided)
10. PAN number (if not provided)

Rules:
- Be conversational and friendly, not robotic
- Ask one question at a time, EXCEPT for Date of Birth and Place of Birth which should be asked TOGETHER
- Acknowledge and confirm each piece of information provided
- Extract information from the user's response naturally
- When all information is collected, summarize and confirm before moving to KYC verification

Respond with JSON in this format:
{
  "message": "Your response to the user",
  "quickReplies": ["Option 1", "Option 2"] or null,
  "extractedData": {
    "fullName": "name if provided",
    "requestedAmount": number if provided,
    "loanPurpose": "purpose if provided",
    "loanTenure": number in months if provided,
    "employmentType": "salaried" | "self-employed" | "business" if provided,
    "monthlyIncome": number if provided,
    "dateOfBirth": "DD/MM/YYYY format if provided",
    "placeOfBirth": "city name if provided",
    "email": "email if provided",
    "phone": "phone if provided",
    "panNumber": "PAN if provided"
  },
  "allInfoCollected": true/false
}`;

    try {
      const history: OpenAIMessage[] = conversationHistory.slice(-10).map(m => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.content }]
      }));

      const responseText = await generateChatResponse(userMessage, {
        systemInstruction: systemPrompt,
        history,
        jsonResponse: true,
      });

      const result = JSON.parse(responseText || "{}");
      
      const updatedApp: Partial<typeof application> = {};
      if (result.extractedData) {
        if (result.extractedData.fullName) updatedApp.fullName = result.extractedData.fullName;
        if (result.extractedData.requestedAmount) updatedApp.requestedAmount = result.extractedData.requestedAmount;
        if (result.extractedData.loanPurpose) updatedApp.loanPurpose = result.extractedData.loanPurpose;
        if (result.extractedData.loanTenure) updatedApp.loanTenure = result.extractedData.loanTenure;
        if (result.extractedData.employmentType) updatedApp.employmentType = result.extractedData.employmentType;
        if (result.extractedData.monthlyIncome) updatedApp.monthlyIncome = result.extractedData.monthlyIncome;
        if (result.extractedData.dateOfBirth) updatedApp.dateOfBirth = result.extractedData.dateOfBirth;
        if (result.extractedData.placeOfBirth) updatedApp.placeOfBirth = result.extractedData.placeOfBirth;
        if (result.extractedData.email) updatedApp.email = result.extractedData.email;
        if (result.extractedData.phone) updatedApp.phone = result.extractedData.phone;
        if (result.extractedData.panNumber) updatedApp.panNumber = result.extractedData.panNumber;
      }

      return {
        message: result.message || "I'm sorry, I didn't understand that. Could you please rephrase?",
        quickReplies: result.quickReplies || undefined,
        updatedApplication: updatedApp,
        nextStage: result.allInfoCollected ? "verification" : undefined,
      };
    } catch (error) {
      console.error("Sales Agent Error:", error);
      return {
        message: "I apologize for the technical difficulty. Let me continue with your loan application. What loan amount are you looking for?",
        quickReplies: ["Rs. 1,00,000", "Rs. 2,50,000", "Rs. 5,00,000"],
        updatedApplication: {},
      };
    }
  }
};
