import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { orchestrateConversation } from "./agents/orchestrator";
import { chatRequestSchema, type ChatMessage } from "@shared/schema";
import { getDefaultStages, updateStagesForCurrentStage } from "./agents/types";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.post("/api/chat", async (req, res) => {
    try {
      const parsed = chatRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      const { message, applicationId } = parsed.data;
      
      let application = applicationId ? await storage.getApplication(applicationId) : null;
      
      if (!application) {
        application = await storage.createApplication({
          currentStage: "sales",
          status: "in_progress",
        });
      }

      const history = await storage.getApplicationMessages(application.id);
      
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: message,
        timestamp: Date.now(),
      };
      await storage.addMessage(application.id, userMessage);

      const result = await orchestrateConversation(application, message, history);
      
      const updatedApp = await storage.updateApplication(application.id, result.updatedApplication);
      await storage.addMessage(application.id, result.response);

      res.json({
        message: result.response,
        application: updatedApp,
        stages: result.stages,
        currentAgent: result.currentAgent,
      });
    } catch (error) {
      console.error("Chat API Error:", error);
      res.status(500).json({ 
        error: "Failed to process message",
        message: {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: "I apologize, but I'm experiencing technical difficulties. Please try again in a moment.",
          agent: "orchestrator",
          timestamp: Date.now(),
        },
        stages: getDefaultStages(),
        currentAgent: "orchestrator",
      });
    }
  });

  app.get("/api/application/:id", async (req, res) => {
    try {
      const application = await storage.getApplication(req.params.id);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }
      
      const stages = updateStagesForCurrentStage(getDefaultStages(), application.currentStage);
      res.json({ application, stages });
    } catch (error) {
      console.error("Get Application Error:", error);
      res.status(500).json({ error: "Failed to fetch application" });
    }
  });

  app.get("/api/application/:id/messages", async (req, res) => {
    try {
      const messages = await storage.getApplicationMessages(req.params.id);
      res.json({ messages });
    } catch (error) {
      console.error("Get Messages Error:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.get("/api/sanction-letter/:id", async (req, res) => {
    try {
      const application = await storage.getApplication(req.params.id);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }

      if (application.status !== "approved") {
        return res.status(400).json({ error: "Loan not approved yet" });
      }

      const date = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
      
      const refNumber = `QL${application.id.slice(-8).toUpperCase()}`;

      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Sanction Letter - ${refNumber}</title>
  <style>
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px;
      color: #1a1a1a;
      line-height: 1.6;
    }
    .header {
      text-align: center;
      border-bottom: 3px solid #2563eb;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .logo {
      font-size: 28px;
      font-weight: bold;
      color: #2563eb;
    }
    .subtitle {
      color: #666;
      margin-top: 5px;
    }
    .ref-date {
      display: flex;
      justify-content: space-between;
      margin-bottom: 20px;
      font-size: 14px;
    }
    .section {
      margin: 25px 0;
    }
    .section-title {
      font-weight: bold;
      color: #2563eb;
      border-bottom: 1px solid #e5e7eb;
      padding-bottom: 8px;
      margin-bottom: 15px;
    }
    .details-table {
      width: 100%;
      border-collapse: collapse;
    }
    .details-table td {
      padding: 10px 0;
      border-bottom: 1px solid #f0f0f0;
    }
    .details-table td:first-child {
      color: #666;
      width: 40%;
    }
    .details-table td:last-child {
      font-weight: 500;
    }
    .highlight {
      background: #f0f9ff;
      padding: 20px;
      border-radius: 8px;
      border-left: 4px solid #2563eb;
    }
    .terms li {
      margin: 8px 0;
    }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
      text-align: center;
      font-size: 12px;
      color: #666;
    }
    .approved-badge {
      display: inline-block;
      background: #16a34a;
      color: white;
      padding: 8px 20px;
      border-radius: 20px;
      font-weight: bold;
      margin: 20px 0;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">QuickLoan AI</div>
    <div class="subtitle">Personal Loan Sanction Letter</div>
    <div class="approved-badge">APPROVED</div>
  </div>

  <div class="ref-date">
    <span><strong>Reference:</strong> ${refNumber}</span>
    <span><strong>Date:</strong> ${date}</span>
  </div>

  <p>Dear <strong>${application.fullName || "Valued Customer"}</strong>,</p>
  
  <p>We are pleased to inform you that your application for a Personal Loan has been <strong>approved</strong>. The details of the sanction are as follows:</p>

  <div class="section highlight">
    <table class="details-table">
      <tr>
        <td>Loan Amount Sanctioned</td>
        <td>Rs. ${(application.approvedAmount || 0).toLocaleString()}</td>
      </tr>
      <tr>
        <td>Interest Rate</td>
        <td>${application.interestRate}% per annum (reducing balance)</td>
      </tr>
      <tr>
        <td>Loan Tenure</td>
        <td>${application.loanTenure} months</td>
      </tr>
      <tr>
        <td>Monthly EMI</td>
        <td>Rs. ${(application.emi || 0).toLocaleString()}</td>
      </tr>
      <tr>
        <td>Purpose of Loan</td>
        <td>${application.loanPurpose || "Personal Use"}</td>
      </tr>
      <tr>
        <td>Credit Score</td>
        <td>${application.creditScore}</td>
      </tr>
    </table>
  </div>

  <div class="section">
    <div class="section-title">Terms and Conditions</div>
    <ol class="terms">
      <li>This sanction is valid for 30 days from the date of issue.</li>
      <li>Loan disbursement is subject to completion of all documentation.</li>
      <li>Pre-payment is allowed after 6 months without any penalty.</li>
      <li>Interest rate is subject to change as per RBI guidelines.</li>
      <li>EMI will be debited on the 5th of every month.</li>
    </ol>
  </div>

  <div class="section">
    <div class="section-title">Next Steps</div>
    <ol>
      <li>Accept this offer through the QuickLoan AI platform</li>
      <li>Complete e-signature verification</li>
      <li>Set up auto-debit mandate</li>
      <li>Receive funds in your account within 24 hours</li>
    </ol>
  </div>

  <p>This is a digitally generated letter and does not require a physical signature.</p>

  <p>Congratulations on your loan approval!</p>

  <p>Best Regards,<br><strong>QuickLoan AI Team</strong></p>

  <div class="footer">
    <p>QuickLoan AI - Powered by Multi-Agent Technology</p>
    <p>This is a demo application for educational purposes only.</p>
    <p>Not a real financial institution. No actual loans are provided.</p>
  </div>
</body>
</html>`;

      res.setHeader("Content-Type", "text/html");
      res.send(htmlContent);
    } catch (error) {
      console.error("Sanction Letter Error:", error);
      res.status(500).json({ error: "Failed to generate sanction letter" });
    }
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: Date.now() });
  });

  return httpServer;
}
