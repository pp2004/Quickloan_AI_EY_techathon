import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { orchestrateConversation } from "./agents/orchestrator";
import { chatRequestSchema, type ChatMessage } from "@shared/schema";
import { getDefaultStages, updateStagesForCurrentStage } from "./agents/types";
import { processingEvents, type ProcessingEvent } from "./services/eventEmitter";

const apiCache = new Map<string, { data: unknown; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000;

const otpStore = new Map<string, { otp: string; expiresAt: number; type: 'email' | 'phone' }>();

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendEmailOTP(email: string, otp: string): Promise<boolean> {
  console.log(`[OTP] Sending email OTP ${otp} to ${email}`);
  return true;
}

async function sendPhoneOTP(phone: string, otp: string): Promise<boolean> {
  console.log(`[OTP] Sending SMS OTP ${otp} to ${phone}`);
  return true;
}

function getCached<T>(key: string): T | null {
  const cached = apiCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data as T;
  }
  apiCache.delete(key);
  return null;
}

function setCache(key: string, data: unknown): void {
  apiCache.set(key, { data, timestamp: Date.now() });
}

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
        requiresOtp: result.requiresOtp,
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

  app.get("/api/events/:applicationId", (req, res) => {
    const { applicationId } = req.params;
    
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    
    res.write(`data: ${JSON.stringify({ type: "connected", applicationId, timestamp: Date.now() })}\n\n`);

    const eventHandler = (event: ProcessingEvent) => {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    processingEvents.on(`application:${applicationId}`, eventHandler);

    const heartbeat = setInterval(() => {
      res.write(`: heartbeat\n\n`);
    }, 15000);

    req.on("close", () => {
      clearInterval(heartbeat);
      processingEvents.off(`application:${applicationId}`, eventHandler);
    });
  });

  app.get("/api/application/:id/audit", async (req, res) => {
    try {
      const events = await storage.getAuditEvents(req.params.id);
      res.json({ events });
    } catch (error) {
      console.error("Get Audit Events Error:", error);
      res.status(500).json({ error: "Failed to fetch audit events" });
    }
  });

  app.get("/api/metrics/summary", async (req, res) => {
    try {
      const allApplications = await storage.getAllApplications();
      
      const total = allApplications.length;
      const approved = allApplications.filter(a => a.status === "approved").length;
      const rejected = allApplications.filter(a => a.status === "rejected").length;
      const inProgress = allApplications.filter(a => a.status === "in_progress").length;
      const pending = allApplications.filter(a => a.status === "pending").length;

      const totalApprovedAmount = allApplications
        .filter(a => a.status === "approved" && a.approvedAmount)
        .reduce((sum, a) => sum + (a.approvedAmount || 0), 0);

      const avgCreditScore = allApplications
        .filter(a => a.creditScore)
        .reduce((sum, a, _, arr) => sum + (a.creditScore || 0) / arr.length, 0);

      res.json({
        total,
        approved,
        rejected,
        inProgress,
        pending,
        approvalRate: total > 0 ? Math.round((approved / total) * 100) : 0,
        totalApprovedAmount,
        avgCreditScore: Math.round(avgCreditScore),
      });
    } catch (error) {
      console.error("Metrics Summary Error:", error);
      res.status(500).json({ error: "Failed to fetch metrics" });
    }
  });

  app.get("/api/metrics/funnel", async (req, res) => {
    try {
      const allApplications = await storage.getAllApplications();
      
      const stages = {
        sales: 0,
        verification: 0,
        underwriting: 0,
        sanction: 0,
        completed: 0,
        rejected: 0,
      };

      allApplications.forEach(app => {
        const stage = app.currentStage as keyof typeof stages;
        if (stage in stages) {
          stages[stage]++;
        }
        if (app.currentStage === "verification" || app.currentStage === "underwriting" || 
            app.currentStage === "sanction" || app.currentStage === "completed") {
          stages.sales++;
        }
        if (app.currentStage === "underwriting" || app.currentStage === "sanction" || 
            app.currentStage === "completed") {
          stages.verification++;
        }
        if (app.currentStage === "sanction" || app.currentStage === "completed") {
          stages.underwriting++;
        }
        if (app.currentStage === "completed") {
          stages.sanction++;
        }
      });

      const funnel = [
        { stage: "Sales", count: allApplications.length, percentage: 100 },
        { stage: "Verification", count: stages.verification, percentage: allApplications.length > 0 ? Math.round((stages.verification / allApplications.length) * 100) : 0 },
        { stage: "Underwriting", count: stages.underwriting, percentage: allApplications.length > 0 ? Math.round((stages.underwriting / allApplications.length) * 100) : 0 },
        { stage: "Sanction", count: stages.sanction, percentage: allApplications.length > 0 ? Math.round((stages.sanction / allApplications.length) * 100) : 0 },
        { stage: "Completed", count: stages.completed, percentage: allApplications.length > 0 ? Math.round((stages.completed / allApplications.length) * 100) : 0 },
      ];

      res.json({ funnel, rejected: stages.rejected });
    } catch (error) {
      console.error("Metrics Funnel Error:", error);
      res.status(500).json({ error: "Failed to fetch funnel metrics" });
    }
  });

  app.get("/api/metrics/timeseries", async (req, res) => {
    try {
      const allApplications = await storage.getAllApplications();
      
      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;
      const last7Days: Record<string, { applications: number; approved: number; rejected: number }> = {};
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now - i * dayMs);
        const key = date.toISOString().split("T")[0];
        last7Days[key] = { applications: 0, approved: 0, rejected: 0 };
      }

      allApplications.forEach(app => {
        const date = new Date(app.createdAt).toISOString().split("T")[0];
        if (last7Days[date]) {
          last7Days[date].applications++;
          if (app.status === "approved") last7Days[date].approved++;
          if (app.status === "rejected") last7Days[date].rejected++;
        }
      });

      const timeseries = Object.entries(last7Days).map(([date, data]) => ({
        date,
        ...data,
      }));

      res.json({ timeseries });
    } catch (error) {
      console.error("Metrics Timeseries Error:", error);
      res.status(500).json({ error: "Failed to fetch timeseries metrics" });
    }
  });

  app.get("/api/metrics/rejection-reasons", async (req, res) => {
    try {
      const rejectedApps = await storage.getApplicationsByStatus("rejected");
      
      const reasons: Record<string, number> = {
        "Low Credit Score": 0,
        "High Debt-to-Income Ratio": 0,
        "Insufficient Income": 0,
        "KYC Verification Failed": 0,
        "Other": 0,
      };

      rejectedApps.forEach(app => {
        if (app.creditScore && app.creditScore < 600) {
          reasons["Low Credit Score"]++;
        } else if (app.debtToIncomeRatio && app.debtToIncomeRatio > 50) {
          reasons["High Debt-to-Income Ratio"]++;
        } else if (!app.kycVerified) {
          reasons["KYC Verification Failed"]++;
        } else if (app.monthlyIncome && app.requestedAmount && app.monthlyIncome * 10 < app.requestedAmount) {
          reasons["Insufficient Income"]++;
        } else {
          reasons["Other"]++;
        }
      });

      const rejectionReasons = Object.entries(reasons)
        .map(([reason, count]) => ({ reason, count }))
        .filter(r => r.count > 0)
        .sort((a, b) => b.count - a.count);

      res.json({ rejectionReasons, total: rejectedApps.length });
    } catch (error) {
      console.error("Rejection Reasons Error:", error);
      res.status(500).json({ error: "Failed to fetch rejection reasons" });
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

  app.post("/api/otp/send", async (req, res) => {
    try {
      const { type, value, applicationId } = req.body;
      
      if (!type || !value || !applicationId) {
        return res.status(400).json({ error: "Missing required fields: type, value, applicationId" });
      }
      
      if (type !== 'email' && type !== 'phone') {
        return res.status(400).json({ error: "Type must be 'email' or 'phone'" });
      }

      const otp = generateOTP();
      const key = `${applicationId}-${type}`;
      
      otpStore.set(key, {
        otp,
        expiresAt: Date.now() + 5 * 60 * 1000,
        type
      });

      if (type === 'email') {
        await sendEmailOTP(value, otp);
      } else {
        await sendPhoneOTP(value, otp);
      }

      res.json({ success: true, message: `OTP sent to ${type}` });
    } catch (error) {
      console.error("OTP Send Error:", error);
      res.status(500).json({ error: "Failed to send OTP" });
    }
  });

  app.post("/api/otp/verify", async (req, res) => {
    try {
      const { type, otp, applicationId } = req.body;
      
      if (!type || !otp || !applicationId) {
        return res.status(400).json({ error: "Missing required fields", verified: false });
      }

      const key = `${applicationId}-${type}`;
      const stored = otpStore.get(key);

      if (!stored) {
        return res.json({ verified: false, error: "No OTP found. Please request a new one." });
      }

      if (Date.now() > stored.expiresAt) {
        otpStore.delete(key);
        return res.json({ verified: false, error: "OTP expired. Please request a new one." });
      }

      if (stored.otp !== otp) {
        return res.json({ verified: false, error: "Invalid OTP. Please try again." });
      }

      otpStore.delete(key);

      const updateData = type === 'email' 
        ? { emailVerified: true }
        : { phoneVerified: true };
      
      await storage.updateApplication(applicationId, updateData);

      res.json({ verified: true, message: `${type === 'email' ? 'Email' : 'Phone'} verified successfully` });
    } catch (error) {
      console.error("OTP Verify Error:", error);
      res.status(500).json({ error: "Failed to verify OTP", verified: false });
    }
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: Date.now() });
  });

  app.get("/api/india/ifsc/:ifsc", async (req, res) => {
    const { ifsc } = req.params;
    const start = Date.now();
    
    try {
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(ifsc)) {
        return res.json({
          ifsc: ifsc.toUpperCase(),
          bankName: "",
          branch: "",
          valid: false,
        });
      }

      const cacheKey = `ifsc:${ifsc.toUpperCase()}`;
      const cached = getCached<any>(cacheKey);
      if (cached) {
        console.log(`[IFSC API] Cache hit for ${ifsc} in ${Date.now() - start}ms`);
        return res.json(cached);
      }

      const response = await fetch(`https://ifsc.razorpay.com/${ifsc.toUpperCase()}`);
      const latency = Date.now() - start;
      
      if (!response.ok) {
        console.log(`[IFSC API] Not found: ${ifsc} in ${latency}ms`);
        return res.json({
          ifsc: ifsc.toUpperCase(),
          bankName: "",
          branch: "",
          valid: false,
        });
      }

      const data = await response.json();
      const result = {
        ifsc: data.IFSC,
        bankName: data.BANK,
        branch: data.BRANCH,
        address: data.ADDRESS,
        city: data.CITY,
        state: data.STATE,
        micr: data.MICR || undefined,
        contact: data.CONTACT || undefined,
        valid: true,
      };

      setCache(cacheKey, result);
      console.log(`[IFSC API] Success: ${ifsc} in ${latency}ms`);
      res.json(result);
    } catch (error) {
      console.error(`[IFSC API] Error for ${ifsc}:`, error);
      res.json({
        ifsc: ifsc.toUpperCase(),
        bankName: "",
        branch: "",
        valid: false,
      });
    }
  });

  app.get("/api/india/pincode/:pin", async (req, res) => {
    const { pin } = req.params;
    const start = Date.now();
    
    try {
      if (!/^\d{6}$/.test(pin)) {
        return res.json({
          pin,
          postOffices: [],
          valid: false,
        });
      }

      const cacheKey = `pin:${pin}`;
      const cached = getCached<any>(cacheKey);
      if (cached) {
        console.log(`[Pincode API] Cache hit for ${pin} in ${Date.now() - start}ms`);
        return res.json(cached);
      }

      const response = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
      const latency = Date.now() - start;
      const data = await response.json();

      if (!data[0] || data[0].Status !== "Success" || !data[0].PostOffice) {
        console.log(`[Pincode API] Not found: ${pin} in ${latency}ms`);
        return res.json({
          pin,
          postOffices: [],
          valid: false,
        });
      }

      const result = {
        pin,
        postOffices: data[0].PostOffice.map((po: any) => ({
          name: po.Name,
          branchType: po.BranchType,
          deliveryStatus: po.DeliveryStatus,
          district: po.District,
          state: po.State,
        })),
        valid: true,
      };

      setCache(cacheKey, result);
      console.log(`[Pincode API] Success: ${pin} with ${result.postOffices.length} offices in ${latency}ms`);
      res.json(result);
    } catch (error) {
      console.error(`[Pincode API] Error for ${pin}:`, error);
      res.json({
        pin,
        postOffices: [],
        valid: false,
      });
    }
  });

  app.get("/api/global/postal/:country/:code", async (req, res) => {
    const { country, code } = req.params;
    const start = Date.now();
    
    try {
      const cacheKey = `postal:${country}:${code}`;
      const cached = getCached<any>(cacheKey);
      if (cached) {
        console.log(`[Global Postal API] Cache hit for ${country}/${code} in ${Date.now() - start}ms`);
        return res.json(cached);
      }

      const response = await fetch(`https://api.zippopotam.us/${country.toLowerCase()}/${code}`);
      const latency = Date.now() - start;

      if (!response.ok) {
        console.log(`[Global Postal API] Not found: ${country}/${code} in ${latency}ms`);
        return res.json({
          country: country.toUpperCase(),
          postalCode: code,
          places: [],
          valid: false,
        });
      }

      const data = await response.json();
      const result = {
        country: data.country || country.toUpperCase(),
        postalCode: data["post code"] || code,
        places: (data.places || []).map((place: any) => ({
          name: place["place name"],
          state: place.state,
          stateCode: place["state abbreviation"],
          latitude: place.latitude,
          longitude: place.longitude,
        })),
        valid: true,
      };

      setCache(cacheKey, result);
      console.log(`[Global Postal API] Success: ${country}/${code} with ${result.places.length} places in ${latency}ms`);
      res.json(result);
    } catch (error) {
      console.error(`[Global Postal API] Error for ${country}/${code}:`, error);
      res.json({
        country: country.toUpperCase(),
        postalCode: code,
        places: [],
        valid: false,
      });
    }
  });

  return httpServer;
}
