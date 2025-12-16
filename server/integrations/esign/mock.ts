import type { IESignProvider, ESignDocument, ESignResult, ESignStatus } from "./types";

export class MockESignProvider implements IESignProvider {
  name = "MockESign";
  private documents: Map<string, { doc: ESignDocument; status: ESignStatus }> = new Map();

  async sendForSignature(document: ESignDocument): Promise<ESignResult> {
    const documentId = `esign-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const status: ESignStatus = {
      documentId,
      status: "sent",
    };
    
    this.documents.set(documentId, { doc: document, status });
    
    console.log(`[MockESign] Document sent for signature:`, {
      documentId,
      title: document.title,
      signer: document.signerEmail,
    });

    const signUrl = `/esign/sign/${documentId}`;
    
    return {
      success: true,
      documentId,
      signUrl,
    };
  }

  async getStatus(documentId: string): Promise<ESignStatus | null> {
    const entry = this.documents.get(documentId);
    if (!entry) {
      return null;
    }
    return entry.status;
  }

  async cancelDocument(documentId: string): Promise<boolean> {
    const entry = this.documents.get(documentId);
    if (!entry) {
      return false;
    }
    
    entry.status.status = "expired";
    console.log(`[MockESign] Document cancelled:`, documentId);
    return true;
  }

  simulateSign(documentId: string): boolean {
    const entry = this.documents.get(documentId);
    if (!entry) {
      return false;
    }
    
    entry.status.status = "signed";
    entry.status.signedAt = new Date();
    console.log(`[MockESign] Document signed:`, documentId);
    return true;
  }
}

export const mockESignProvider = new MockESignProvider();
