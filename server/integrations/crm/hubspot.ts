import type { ICRMProvider, CRMContact, CRMDeal, CRMUpdateResult } from "./types";

export class HubSpotCRM implements ICRMProvider {
  name = "HubSpot";
  private apiKey: string | undefined;
  private baseUrl = "https://api.hubapi.com";

  constructor() {
    this.apiKey = process.env.HUBSPOT_API_KEY;
  }

  private isConfigured(): boolean {
    return !!this.apiKey;
  }

  async createOrUpdateContact(contact: CRMContact): Promise<CRMUpdateResult> {
    if (!this.isConfigured()) {
      console.log("[HubSpot CRM] Not configured - simulating contact creation:", contact.email);
      return { 
        success: true, 
        contactId: `mock-contact-${Date.now()}`,
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/crm/v3/objects/contacts`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          properties: {
            email: contact.email,
            firstname: contact.firstName,
            lastname: contact.lastName,
            phone: contact.phone,
            ...contact.properties,
          },
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error("[HubSpot CRM] Error creating contact:", error);
        return { success: false, error };
      }

      const data = await response.json();
      return { success: true, contactId: data.id };
    } catch (error) {
      console.error("[HubSpot CRM] Error:", error);
      return { success: false, error: String(error) };
    }
  }

  async createDeal(deal: CRMDeal): Promise<CRMUpdateResult> {
    if (!this.isConfigured()) {
      console.log("[HubSpot CRM] Not configured - simulating deal creation:", deal.dealName);
      return { 
        success: true, 
        dealId: `mock-deal-${Date.now()}`,
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/crm/v3/objects/deals`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          properties: {
            dealname: deal.dealName,
            amount: deal.amount.toString(),
            dealstage: deal.stage,
            ...deal.properties,
          },
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error("[HubSpot CRM] Error creating deal:", error);
        return { success: false, error };
      }

      const data = await response.json();
      return { success: true, dealId: data.id };
    } catch (error) {
      console.error("[HubSpot CRM] Error:", error);
      return { success: false, error: String(error) };
    }
  }

  async updateDealStage(dealId: string, stage: string): Promise<CRMUpdateResult> {
    if (!this.isConfigured()) {
      console.log("[HubSpot CRM] Not configured - simulating deal stage update:", dealId, stage);
      return { success: true, dealId };
    }

    try {
      const response = await fetch(`${this.baseUrl}/crm/v3/objects/deals/${dealId}`, {
        method: "PATCH",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          properties: {
            dealstage: stage,
          },
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error("[HubSpot CRM] Error updating deal:", error);
        return { success: false, error };
      }

      return { success: true, dealId };
    } catch (error) {
      console.error("[HubSpot CRM] Error:", error);
      return { success: false, error: String(error) };
    }
  }
}

export const hubspotCRM = new HubSpotCRM();
