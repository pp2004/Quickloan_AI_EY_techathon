import type { IPDFGenerator, PDFGenerationOptions, PDFResult } from "./types";
import { writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";

export class SimplePDFGenerator implements IPDFGenerator {
  private outputDir: string;

  constructor() {
    this.outputDir = join(process.cwd(), "generated_pdfs");
    if (!existsSync(this.outputDir)) {
      mkdirSync(this.outputDir, { recursive: true });
    }
  }

  async generateFromHtml(html: string, options?: PDFGenerationOptions): Promise<PDFResult> {
    try {
      const htmlBuffer = Buffer.from(html, "utf-8");
      const fileName = `sanction-letter-${Date.now()}.html`;
      const filePath = join(this.outputDir, fileName);
      
      writeFileSync(filePath, htmlBuffer);
      
      console.log(`[PDF Generator] HTML saved to: ${filePath}`);
      console.log(`[PDF Generator] Note: For production, integrate puppeteer for real PDF generation`);
      
      return {
        success: true,
        buffer: htmlBuffer,
        filePath,
      };
    } catch (error) {
      console.error("[PDF Generator] Error:", error);
      return {
        success: false,
        error: String(error),
      };
    }
  }

  async generateFromUrl(url: string, options?: PDFGenerationOptions): Promise<PDFResult> {
    console.log(`[PDF Generator] URL-based generation not implemented for: ${url}`);
    return {
      success: false,
      error: "URL-based PDF generation requires puppeteer",
    };
  }
}

export const pdfGenerator = new SimplePDFGenerator();
