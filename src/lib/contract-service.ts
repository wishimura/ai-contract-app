// Contract service - abstraction layer for future e-sign API integration
// Future: DocuSign / GMOサイン / クラウドサイン integration

export interface ESignProvider {
  sendForSignature(pdfBuffer: Buffer, recipients: string[]): Promise<{ envelopeId: string }>;
  getSignatureStatus(envelopeId: string): Promise<{ status: string }>;
  downloadSignedDocument(envelopeId: string): Promise<Buffer>;
}

// Placeholder for future e-sign integration
export class ManualSignProvider implements ESignProvider {
  async sendForSignature(_pdfBuffer: Buffer, _recipients: string[]): Promise<{ envelopeId: string }> {
    throw new Error('電子署名は現在未実装です。PDFをダウンロードして手動で送付してください。');
  }

  async getSignatureStatus(_envelopeId: string): Promise<{ status: string }> {
    throw new Error('電子署名は現在未実装です。');
  }

  async downloadSignedDocument(_envelopeId: string): Promise<Buffer> {
    throw new Error('電子署名は現在未実装です。');
  }
}

export function getESignProvider(): ESignProvider {
  // Future: switch based on config
  // if (process.env.ESIGN_PROVIDER === 'docusign') return new DocuSignProvider();
  // if (process.env.ESIGN_PROVIDER === 'gmosign') return new GMOSignProvider();
  return new ManualSignProvider();
}
