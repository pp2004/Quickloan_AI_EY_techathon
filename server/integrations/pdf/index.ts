import type { PDFResult, PDFGenerationOptions } from "./types";
import { pdfGenerator } from "./generator";

export * from "./types";

export async function generateSanctionLetterPDF(
  html: string,
  options?: PDFGenerationOptions
): Promise<PDFResult> {
  return pdfGenerator.generateFromHtml(html, options);
}

export function getSanctionLetterHtml(application: {
  id: string;
  fullName?: string;
  approvedAmount?: number;
  interestRate?: number;
  loanTenure?: number;
  emi?: number;
  loanPurpose?: string;
  creditScore?: number;
}): string {
  const date = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  
  const refNumber = `QL${application.id.slice(-8).toUpperCase()}`;

  return `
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
}
