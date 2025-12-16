import type { Agent, AgentContext, AgentResponse } from "./types";

function generateSanctionLetterContent(application: {
  fullName?: string;
  approvedAmount?: number;
  interestRate?: number;
  emi?: number;
  loanTenure?: number;
  loanPurpose?: string;
}): string {
  const date = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  
  const refNumber = `QL${Date.now().toString().slice(-8)}`;
  
  return `
QUICKLOAN AI - PERSONAL LOAN SANCTION LETTER

Reference No: ${refNumber}
Date: ${date}

Dear ${application.fullName || "Valued Customer"},

Subject: Sanction of Personal Loan

We are pleased to inform you that your application for a Personal Loan has been approved. The details of the sanction are as follows:

LOAN DETAILS
-----------------------------------
Loan Amount Sanctioned: Rs. ${(application.approvedAmount || 0).toLocaleString()}
Rate of Interest: ${application.interestRate}% per annum (reducing balance)
Loan Tenure: ${application.loanTenure} months
Monthly EMI: Rs. ${(application.emi || 0).toLocaleString()}
Purpose of Loan: ${application.loanPurpose || "Personal Use"}

TERMS AND CONDITIONS
-----------------------------------
1. This sanction is valid for 30 days from the date of issue.
2. The loan disbursement is subject to completion of all documentation.
3. Pre-payment of the loan is allowed after 6 months without any penalty.
4. The interest rate is subject to change as per RBI guidelines.
5. EMI will be debited from your registered bank account on the 5th of every month.

NEXT STEPS
-----------------------------------
1. Accept this offer by clicking the "Accept Offer" button
2. Complete e-signature verification
3. Set up auto-debit mandate
4. Receive funds in your account within 24 hours

This is a digitally generated letter and does not require physical signature.

Congratulations on your loan approval!

Best Regards,
QuickLoan AI
Powered by Multi-Agent Technology
-----------------------------------
This is a demo application. Not a real financial institution.
`;
}

export const sanctionAgent: Agent = {
  name: "sanction",
  
  async process(context: AgentContext): Promise<AgentResponse> {
    const { application, userMessage } = context;
    
    if (userMessage.toLowerCase().includes("cancel") || userMessage.toLowerCase().includes("no")) {
      return {
        message: "I understand. Your application has been put on hold. You can return anytime to complete the process. Is there anything else I can help you with?",
        quickReplies: ["Start new application", "Contact support"],
        updatedApplication: {
          status: "pending",
        },
      };
    }

    const sanctionContent = generateSanctionLetterContent({
      fullName: application.fullName,
      approvedAmount: application.approvedAmount,
      interestRate: application.interestRate,
      emi: application.emi,
      loanTenure: application.loanTenure,
      loanPurpose: application.loanPurpose,
    });

    const message = `Congratulations, ${application.fullName}! Your personal loan has been officially sanctioned!

Here's a summary of your approved loan:
- Loan Amount: Rs. ${(application.approvedAmount || 0).toLocaleString()}
- Interest Rate: ${application.interestRate}% p.a.
- Monthly EMI: Rs. ${(application.emi || 0).toLocaleString()}
- Tenure: ${application.loanTenure} months

I've generated your official Sanction Letter. You can download it for your records.

Next Steps:
1. Review and accept the terms
2. Complete e-KYC verification
3. Set up auto-debit for EMI
4. Funds will be credited to your account within 24 hours

Thank you for choosing QuickLoan AI. We've processed your entire application in minutes, not days!

Is there anything else you'd like to know about your loan?`;

    return {
      message,
      quickReplies: ["Accept and proceed", "Download sanction letter", "Ask a question"],
      updatedApplication: {
        status: "approved",
        currentStage: "completed",
      },
      nextStage: "completed",
      documentUrl: `/api/sanction-letter/${application.id}`,
      documentType: "pdf",
    };
  }
};
