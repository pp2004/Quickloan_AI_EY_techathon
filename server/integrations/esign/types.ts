export interface ESignDocument {
  id?: string;
  title: string;
  content: string;
  signerEmail: string;
  signerName: string;
  callbackUrl?: string;
}

export interface ESignResult {
  success: boolean;
  documentId?: string;
  signUrl?: string;
  error?: string;
}

export interface ESignStatus {
  documentId: string;
  status: "pending" | "sent" | "viewed" | "signed" | "declined" | "expired";
  signedAt?: Date;
}

export interface IESignProvider {
  name: string;
  sendForSignature(document: ESignDocument): Promise<ESignResult>;
  getStatus(documentId: string): Promise<ESignStatus | null>;
  cancelDocument(documentId: string): Promise<boolean>;
}
