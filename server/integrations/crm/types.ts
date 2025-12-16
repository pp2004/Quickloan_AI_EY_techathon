export interface CRMContact {
  id?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  properties?: Record<string, string | number | boolean>;
}

export interface CRMDeal {
  id?: string;
  contactId: string;
  dealName: string;
  amount: number;
  stage: string;
  properties?: Record<string, string | number | boolean>;
}

export interface CRMUpdateResult {
  success: boolean;
  contactId?: string;
  dealId?: string;
  error?: string;
}

export interface ICRMProvider {
  name: string;
  createOrUpdateContact(contact: CRMContact): Promise<CRMUpdateResult>;
  createDeal(deal: CRMDeal): Promise<CRMUpdateResult>;
  updateDealStage(dealId: string, stage: string): Promise<CRMUpdateResult>;
}
