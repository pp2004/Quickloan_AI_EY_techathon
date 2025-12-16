import { generateChatResponse, type ChatMessage as OpenAIMessage } from "../services/openai";
import type { Agent, AgentContext, AgentResponse } from "./types";

export const schemeAgent: Agent = {
  name: "scheme",
  
  async process(context: AgentContext): Promise<AgentResponse> {
    const { application, userMessage, conversationHistory } = context;
    
    const systemPrompt = `You are an Indian Government Scheme Advisor for QuickLoan AI.
Based on the user's profile, recommend relevant Indian Government schemes available for loans or financial assistance.

User Profile:
- Name: ${application.fullName}
- Monthly Income: Rs. ${(application.monthlyIncome || 50000).toLocaleString()}
- Employment Type: ${application.employmentType || 'salaried'}
- Requested Amount: Rs. ${(application.requestedAmount || 100000).toLocaleString()}
- Loan Purpose: ${application.loanPurpose || 'personal'}

Research and provide REAL Indian Government schemes that could help this user. Consider schemes like:
- PMMY (Pradhan Mantri Mudra Yojana) for small business loans
- PMEGP (Prime Minister's Employment Generation Programme)
- Stand-Up India Scheme
- Credit Guarantee Fund Scheme
- Startup India Scheme
- NRLM (National Rural Livelihood Mission)
- PMJDY (Pradhan Mantri Jan Dhan Yojana) related benefits
- Any state-specific schemes

For each relevant scheme, include:
1. Scheme Name
2. Loan Amount/Benefit Available
3. Interest Rate (if applicable)
4. Eligibility Criteria
5. Why it's relevant to THIS user
6. Official website or portal for application

Format your response as a helpful summary, NOT JSON.
Only recommend schemes that are genuinely relevant to the user's profile.`;

    try {
      const responseText = await generateChatResponse(userMessage, {
        systemInstruction: systemPrompt,
        history: [],
        jsonResponse: false,
      });

      return {
        message: responseText || "I couldn't fetch government schemes at this time. Please check the official government portals for available schemes.",
        quickReplies: ["Download Sanction Letter", "View Bank Recommendations", "Contact Support"],
        updatedApplication: {},
      };
    } catch (error) {
      console.error("Scheme Agent Error:", error);
      return {
        message: `Based on your profile, here are some relevant Indian Government schemes:

**1. Pradhan Mantri Mudra Yojana (PMMY)**
- Loan Amount: Up to Rs. 10 Lakh
- Categories: Shishu (up to Rs. 50K), Kishor (Rs. 50K-5L), Tarun (Rs. 5L-10L)
- Interest Rate: As per bank norms (typically 8-12%)
- Why it's relevant: If you're self-employed or starting a business, this scheme offers collateral-free loans.
- Website: https://www.mudra.org.in

**2. Stand-Up India Scheme**
- Loan Amount: Rs. 10 Lakh to Rs. 1 Crore
- For: SC/ST and women entrepreneurs for setting up greenfield enterprises
- Interest Rate: Base Rate + 3% + Tenor Premium
- Why it's relevant: Promotes entrepreneurship among underserved communities.
- Website: https://www.standupmitra.in

**3. Credit Guarantee Fund Trust for Micro and Small Enterprises (CGTMSE)**
- Loan Amount: Up to Rs. 2 Crore without collateral
- For: Micro and small enterprises
- Guarantee Coverage: Up to 85% of sanctioned amount
- Why it's relevant: Helps get loans without collateral security.
- Website: https://www.cgtmse.in

**4. PMEGP (Prime Minister's Employment Generation Programme)**
- Loan Amount: Up to Rs. 25 Lakh for manufacturing, Rs. 10 Lakh for service sector
- Subsidy: 15-35% of project cost
- Why it's relevant: Supports new enterprise establishment with significant government subsidy.
- Website: https://kviconline.gov.in/pmegp

Would you like to download your sanction letter or explore bank recommendations?`,
        quickReplies: ["Download Sanction Letter", "View Bank Recommendations", "Contact Support"],
        updatedApplication: {},
      };
    }
  }
};
