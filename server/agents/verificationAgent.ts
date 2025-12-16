import { generateChatResponse, type ChatMessage as OpenAIMessage } from "../services/openai";
import type { Agent, AgentContext, AgentResponse } from "./types";

function maskAadhar(aadhar: string): string {
  if (!aadhar || aadhar.length < 4) return "XXXX-XXXX-XXXX";
  return `XXXX-XXXX-${aadhar.slice(-4)}`;
}

function simulateKYCVerification(panNumber?: string, aadharNumber?: string): {
  verified: boolean;
  creditScore: number;
  details: string;
} {
  const creditScore = Math.floor(Math.random() * (850 - 550) + 550);
  
  return {
    verified: true,
    creditScore,
    details: `KYC verification successful. PAN: ${panNumber || "XXXXX0000X"} verified. Credit score retrieved: ${creditScore}`
  };
}

type VerificationStep = 'email_verify' | 'phone_verify' | 'aadhar_collect' | 'kyc_complete';

function getVerificationStep(application: any): VerificationStep {
  if (!application.emailVerified) return 'email_verify';
  if (!application.phoneVerified) return 'phone_verify';
  if (!application.aadharNumber) return 'aadhar_collect';
  return 'kyc_complete';
}

export const verificationAgent: Agent = {
  name: "verification",
  
  async process(context: AgentContext): Promise<AgentResponse> {
    const { application, userMessage, conversationHistory } = context;
    
    const step = getVerificationStep(application);

    if (step === 'email_verify') {
      return {
        message: `Welcome to the verification stage! For security purposes, I need to verify your identity.

Let's start by verifying your email address: **${application.email}**

Please confirm this is your email address by clicking the button below. I'll send you a one-time password (OTP) to verify.

**Important: Never share your OTP with anyone, including bank representatives.**`,
        quickReplies: ["Send OTP to my email"],
        updatedApplication: {},
        requiresOtp: { type: 'email', value: application.email },
      };
    }

    if (step === 'phone_verify') {
      return {
        message: `Email verified successfully!

Now, let's verify your phone number: **${application.phone}**

Please confirm this is your phone number. I'll send you a one-time password (OTP) via SMS.

**Important: Never share your OTP with anyone, including bank representatives.**`,
        quickReplies: ["Send OTP to my phone"],
        updatedApplication: {},
        requiresOtp: { type: 'phone', value: application.phone },
      };
    }

    if (step === 'aadhar_collect') {
      const systemPrompt = `You are the KYC Verification Agent for QuickLoan AI.
Your role is to verify the user's identity through Aadhar number.

The user has already verified:
- Email: ${application.email} (Verified)
- Phone: ${application.phone} (Verified)

User's other details:
- Name: ${application.fullName}
- PAN: ${application.panNumber}

You need to ask for their Aadhar number (12-digit).
Be professional but friendly. Assure them their data is secure.

Respond with JSON:
{
  "message": "Your response",
  "quickReplies": null,
  "extractedAadhar": "12-digit aadhar if provided" or null,
  "readyToVerify": true/false
}`;

      try {
        const history: OpenAIMessage[] = conversationHistory.slice(-6).map(m => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }]
        }));

        const responseText = await generateChatResponse(userMessage, {
          systemInstruction: systemPrompt,
          history,
          jsonResponse: true,
        });

        const result = JSON.parse(responseText || "{}");
        
        if (result.extractedAadhar) {
          const maskedAadhar = maskAadhar(result.extractedAadhar);
          
          return {
            message: result.message || `Thank you! I've received your Aadhaar number ending in ${result.extractedAadhar.slice(-4)}. Verifying your identity now...`,
            updatedApplication: { aadharNumber: maskedAadhar },
          };
        }

        return {
          message: result.message || "Please provide your 12-digit Aadhaar number for identity verification. Your data is encrypted and secure.",
          quickReplies: result.quickReplies,
          updatedApplication: {},
        };
      } catch (error) {
        console.error("Verification Agent Error:", error);
        return {
          message: "Please provide your 12-digit Aadhaar number for identity verification. Your data is encrypted and secure.",
          updatedApplication: {},
        };
      }
    }

    const kycResult = simulateKYCVerification(application.panNumber, application.aadharNumber);
    
    return {
      message: `Excellent! Your identity has been verified successfully.

${kycResult.details}

I'm now transferring you to our Underwriting Agent who will assess your loan eligibility.`,
      updatedApplication: {
        kycVerified: true,
        creditScore: kycResult.creditScore,
      },
      nextStage: "underwriting",
    };
  }
};
