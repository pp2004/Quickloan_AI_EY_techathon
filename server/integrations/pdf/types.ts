export interface PDFGenerationOptions {
  format?: "A4" | "Letter";
  landscape?: boolean;
  margin?: {
    top?: string;
    right?: string;
    bottom?: string;
    left?: string;
  };
}

export interface PDFResult {
  success: boolean;
  buffer?: Buffer;
  filePath?: string;
  error?: string;
}

export interface IPDFGenerator {
  generateFromHtml(html: string, options?: PDFGenerationOptions): Promise<PDFResult>;
  generateFromUrl(url: string, options?: PDFGenerationOptions): Promise<PDFResult>;
}
