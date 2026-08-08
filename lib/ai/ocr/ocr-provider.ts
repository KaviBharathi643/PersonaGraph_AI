/**
 * Reserved Future OCR Provider Boundary Interface.
 * Allows future dedicated OCR engine integration (e.g. Tesseract, AWS Textract) without altering ParseService.
 */
export interface IOCRProvider {
  extractRawText(fileBuffer: Buffer, mimeType: string): Promise<string>;
}

export class DefaultPassThroughOCRProvider implements IOCRProvider {
  async extractRawText(fileBuffer: Buffer, mimeType: string): Promise<string> {
    return '';
  }
}
