import OpenAI from "openai";
import type { Agent, AgentContext, AgentResponse } from "./types";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function simulateKYCVerification(panNumber?: string, aadharNumber?: string): {
  verified: boolean;
  creditScore: number;
  details: string;
} {
  const verified = Math.random() > 0.1;
  const creditScore = Math.floor(Math.random() * (850 - 550) + 550);
  
  return {
    verified,
    creditScore,
    details: verified 
      ? `KYC verification successful. PAN: ${panNumber || "XXXXX0000X"} verified. Credit score retrieved: ${creditScore}`
      : "KYC verification failed. Please check your details and try again."
  };
}

export const verificationAgent: Agent = {
  name: "verification",
  
  async process(context: AgentContext): Promise<AgentResponse> {
    const { application, userMessage, conversationHistory } = context;
    
    if (!application.aadharNumber) {
      const systemPrompt = `You are the KYC Verification Agent for QuickLoan AI.
Your role is to verify the user's identity through Aadhar number.

The user has already provided:
- Name: ${application.fullName}
- PAN: ${application.panNumber}
- Email: ${application.email}
- Phone: ${application.phone}

You need to:
1. Ask for their Aadhar number (12-digit)
2. Once provided, you'll verify it

Be professional but friendly. Assure them their data is secure.

Respond with JSON:
{
  "message": "Your response",
  "quickReplies": null,
  "extractedAadhar": "12-digit aadhar if provided" or null,
  "readyToVerify": true/false
}`;

      try {
        const response = await openai.chat.completions.create({
          model: "gpt-5",
          messages: [
            { role: "system", content: systemPrompt },
            ...conversationHistory.slice(-6).map(m => ({
              role: m.role as "user" | "assistant",
              content: m.content
            })),
            { role: "user", content: userMessage }
          ],
          response_format: { type: "json_object" },
          max_completion_tokens: 512,
        });

        const result = JSON.parse(response.choices[0].message.content || "{}");
        
        if (result.extractedAadhar) {
          return {
            message: result.message,
            updatedApplication: { aadharNumber: result.extractedAadhar },
          };
        }

        return {
          message: result.message || "Please provide your 12-digit Aadhar number for identity verification.",
          quickReplies: result.quickReplies,
          updatedApplication: {},
        };
      } catch (error) {
        console.error("Verification Agent Error:", error);
        return {
          message: "Please provide your 12-digit Aadhar number for identity verification. Your data is encrypted and secure.",
          updatedApplication: {},
        };
      }
    }

    const kycResult = simulateKYCVerification(application.panNumber, application.aadharNumber);
    
    if (kycResult.verified) {
      return {
        message: `Excellent! Your identity has been verified successfully.\n\n${kycResult.details}\n\nI'm now transferring you to our Underwriting Agent who will assess your loan eligibility.`,
        updatedApplication: {
          kycVerified: true,
          creditScore: kycResult.creditScore,
        },
        nextStage: "underwriting",
      };
    } else {
      return {
        message: "I'm sorry, but we encountered an issue verifying your identity. Please double-check your Aadhar number and try again.",
        updatedApplication: { kycVerified: false },
        quickReplies: ["Re-enter Aadhar", "Contact Support"],
      };
    }
  }
};
