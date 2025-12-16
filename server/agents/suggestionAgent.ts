import { generateChatResponse, type ChatMessage as OpenAIMessage } from "../services/openai";
import type { Agent, AgentContext, AgentResponse } from "./types";

export const suggestionAgent: Agent = {
  name: "suggestion",
  
  async process(context: AgentContext): Promise<AgentResponse> {
    const { application, userMessage, conversationHistory } = context;
    
    const systemPrompt = `You are a helpful Bank Loan Recommendation Agent for QuickLoan AI.
Based on the user's profile, recommend the TOP 3 bank loan options available in India.

User Profile:
- Name: ${application.fullName}
- Monthly Income: Rs. ${(application.monthlyIncome || 50000).toLocaleString()}
- Employment Type: ${application.employmentType || 'salaried'}
- Requested Amount: Rs. ${(application.requestedAmount || 100000).toLocaleString()}
- Approved Amount: Rs. ${(application.approvedAmount || 100000).toLocaleString()}
- Credit Score: ${application.creditScore || 700}
- Loan Tenure: ${application.loanTenure || 24} months

Research and provide 3 REAL bank personal loan options from major Indian banks (like SBI, HDFC, ICICI, Axis, Kotak, etc.) that would be suitable for this user.

For each recommendation, include:
1. Bank Name and Loan Product Name
2. Interest Rate Range
3. Processing Fee
4. Key Benefits
5. Why it's relevant to THIS user specifically
6. Website link for more information

Format your response as a helpful summary, NOT JSON.
Be specific about why each option suits the user based on their profile.`;

    try {
      const responseText = await generateChatResponse(userMessage, {
        systemInstruction: systemPrompt,
        history: [],
        jsonResponse: false,
      });

      return {
        message: responseText || "I couldn't fetch bank recommendations at this time. Please check with major banks like SBI, HDFC, ICICI for personal loan options.",
        quickReplies: ["View Government Schemes", "Download Sanction Letter", "Contact Support"],
        updatedApplication: {},
      };
    } catch (error) {
      console.error("Suggestion Agent Error:", error);
      return {
        message: `Based on your profile, here are some general bank loan recommendations:

**1. SBI Personal Loan**
- Interest Rate: 11% - 14% p.a.
- Processing Fee: Up to 1.5%
- Why it's relevant: As one of India's largest banks, SBI offers competitive rates for salaried individuals.
- Website: https://sbi.co.in/personal-banking/personal-loans

**2. HDFC Bank Personal Loan**
- Interest Rate: 10.5% - 21% p.a.
- Processing Fee: Up to 2.5%
- Why it's relevant: Quick disbursal and flexible tenure options suit your requirements.
- Website: https://www.hdfcbank.com/personal/borrow/popular-loans/personal-loan

**3. ICICI Bank Personal Loan**
- Interest Rate: 10.65% - 16% p.a.
- Processing Fee: Up to 2.5%
- Why it's relevant: Good for your income bracket with instant approval for pre-approved customers.
- Website: https://www.icicibank.com/personal-banking/loans/personal-loan

Would you like to explore government schemes or download your sanction letter?`,
        quickReplies: ["View Government Schemes", "Download Sanction Letter", "Contact Support"],
        updatedApplication: {},
      };
    }
  }
};
