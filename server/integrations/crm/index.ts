import type { ICRMProvider } from "./types";
import { hubspotCRM } from "./hubspot";

export * from "./types";

export function getCRMProvider(): ICRMProvider {
  return hubspotCRM;
}

export async function syncApplicationToCRM(application: {
  id: string;
  fullName?: string;
  email?: string;
  phone?: string;
  requestedAmount?: number;
  currentStage?: string;
  status?: string;
}): Promise<void> {
  const crm = getCRMProvider();
  
  if (!application.email) {
    console.log("[CRM Sync] No email provided, skipping CRM sync");
    return;
  }

  const nameParts = (application.fullName || "").split(" ");
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";

  const contactResult = await crm.createOrUpdateContact({
    email: application.email,
    firstName,
    lastName,
    phone: application.phone,
    properties: {
      loan_application_id: application.id,
      loan_stage: application.currentStage || "",
      loan_status: application.status || "",
    },
  });

  if (contactResult.success && contactResult.contactId) {
    const stageMapping: Record<string, string> = {
      sales: "Lead",
      verification: "Verification",
      underwriting: "Underwriting",
      sanction: "Negotiation",
      completed: "Won",
      rejected: "Lost",
    };

    await crm.createDeal({
      contactId: contactResult.contactId,
      dealName: `Loan Application - ${application.fullName || application.id}`,
      amount: application.requestedAmount || 0,
      stage: stageMapping[application.currentStage || "sales"] || "Lead",
      properties: {
        application_id: application.id,
      },
    });
  }
}
