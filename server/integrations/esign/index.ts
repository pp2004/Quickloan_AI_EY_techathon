import type { IESignProvider, ESignDocument, ESignResult } from "./types";
import { mockESignProvider } from "./mock";

export * from "./types";

export function getESignProvider(): IESignProvider {
  return mockESignProvider;
}

export async function sendSanctionLetterForSignature(
  applicationId: string,
  sanctionLetterHtml: string,
  signerEmail: string,
  signerName: string
): Promise<ESignResult> {
  const provider = getESignProvider();
  
  const document: ESignDocument = {
    title: `Loan Sanction Letter - ${applicationId}`,
    content: sanctionLetterHtml,
    signerEmail,
    signerName,
    callbackUrl: `/api/esign/callback/${applicationId}`,
  };
  
  return provider.sendForSignature(document);
}
