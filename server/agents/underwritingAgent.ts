import OpenAI from "openai";
import type { Agent, AgentContext, AgentResponse } from "./types";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface UnderwritingResult {
  approved: boolean;
  approvedAmount: number;
  interestRate: number;
  emi: number;
  debtToIncomeRatio: number;
  reasons: string[];
}

function performUnderwriting(application: {
  creditScore?: number;
  monthlyIncome?: number;
  requestedAmount?: number;
  loanTenure?: number;
  employmentType?: string;
}): UnderwritingResult {
  const creditScore = application.creditScore || 650;
  const monthlyIncome = application.monthlyIncome || 50000;
  const requestedAmount = application.requestedAmount || 100000;
  const tenure = application.loanTenure || 24;
  
  const maxLoanMultiplier = creditScore >= 750 ? 20 : creditScore >= 700 ? 15 : creditScore >= 650 ? 10 : 5;
  const maxEligibleAmount = monthlyIncome * maxLoanMultiplier;
  
  let baseInterestRate = 12;
  if (creditScore >= 800) baseInterestRate = 9.5;
  else if (creditScore >= 750) baseInterestRate = 10.5;
  else if (creditScore >= 700) baseInterestRate = 11.5;
  else if (creditScore >= 650) baseInterestRate = 13;
  else baseInterestRate = 15;
  
  if (application.employmentType === "salaried") baseInterestRate -= 0.5;
  
  const approvedAmount = Math.min(requestedAmount, maxEligibleAmount);
  const monthlyInterestRate = baseInterestRate / 12 / 100;
  const emi = Math.round(
    (approvedAmount * monthlyInterestRate * Math.pow(1 + monthlyInterestRate, tenure)) /
    (Math.pow(1 + monthlyInterestRate, tenure) - 1)
  );
  
  const debtToIncomeRatio = (emi / monthlyIncome) * 100;
  
  const approved = creditScore >= 600 && debtToIncomeRatio <= 50 && approvedAmount > 0;
  
  const reasons: string[] = [];
  if (creditScore >= 750) reasons.push("Excellent credit score");
  else if (creditScore >= 700) reasons.push("Good credit score");
  else if (creditScore >= 650) reasons.push("Fair credit score");
  else reasons.push("Credit score needs improvement");
  
  if (debtToIncomeRatio <= 30) reasons.push("Healthy debt-to-income ratio");
  else if (debtToIncomeRatio <= 40) reasons.push("Acceptable debt-to-income ratio");
  else if (debtToIncomeRatio <= 50) reasons.push("Debt-to-income ratio at upper limit");
  else reasons.push("Debt-to-income ratio too high");
  
  if (application.employmentType === "salaried") reasons.push("Stable salaried employment");
  
  return {
    approved,
    approvedAmount,
    interestRate: baseInterestRate,
    emi,
    debtToIncomeRatio: Math.round(debtToIncomeRatio * 10) / 10,
    reasons,
  };
}

export const underwritingAgent: Agent = {
  name: "underwriting",
  
  async process(context: AgentContext): Promise<AgentResponse> {
    const { application, userMessage } = context;
    
    const result = performUnderwriting({
      creditScore: application.creditScore,
      monthlyIncome: application.monthlyIncome,
      requestedAmount: application.requestedAmount,
      loanTenure: application.loanTenure,
      employmentType: application.employmentType,
    });

    if (result.approved) {
      const message = `Great news! Based on our comprehensive credit assessment, you've been pre-approved for a personal loan.

Here's your eligibility summary:
- Credit Score: ${application.creditScore} (${result.reasons[0]})
- Approved Amount: Rs. ${result.approvedAmount.toLocaleString()}
- Interest Rate: ${result.interestRate}% per annum
- Monthly EMI: Rs. ${result.emi.toLocaleString()}
- Loan Tenure: ${application.loanTenure} months
- Debt-to-Income Ratio: ${result.debtToIncomeRatio}%

Assessment highlights:
${result.reasons.map(r => `- ${r}`).join("\n")}

Would you like to proceed with this offer? I'll generate your official sanction letter.`;

      return {
        message,
        quickReplies: ["Yes, proceed with this offer", "I need a different amount", "No, cancel application"],
        updatedApplication: {
          underwritingPassed: true,
          approvedAmount: result.approvedAmount,
          interestRate: result.interestRate,
          emi: result.emi,
          debtToIncomeRatio: result.debtToIncomeRatio,
        },
        nextStage: userMessage.toLowerCase().includes("yes") || userMessage.toLowerCase().includes("proceed") 
          ? "sanction" 
          : undefined,
      };
    } else {
      return {
        message: `I've completed the credit assessment. Unfortunately, based on the current evaluation, we're unable to approve the full requested amount.

Assessment details:
- Credit Score: ${application.creditScore}
- Debt-to-Income Ratio: ${result.debtToIncomeRatio}%

Reasons:
${result.reasons.map(r => `- ${r}`).join("\n")}

You may consider:
1. Applying for a smaller loan amount
2. Adding a co-applicant with better credit
3. Improving your credit score and reapplying

Would you like to explore any of these options?`,
        quickReplies: ["Try smaller amount", "Add co-applicant", "Cancel application"],
        updatedApplication: {
          underwritingPassed: false,
          status: "rejected",
        },
        nextStage: "rejected",
      };
    }
  }
};
