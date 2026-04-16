declare module 'html-to-docx' {
  interface DocumentOptions {
    table?: { row?: { cantSplit?: boolean } };
    footer?: boolean;
    pageNumber?: boolean;
    orientation?: 'portrait' | 'landscape';
    margins?: { top?: number; right?: number; bottom?: number; left?: number };
    title?: string;
    subject?: string;
    creator?: string;
  }

  function HTMLtoDOCX(
    html: string,
    headerHTMLString?: string,
    documentOptions?: DocumentOptions,
    footerHTMLString?: string
  ): Promise<Buffer | Blob | ArrayBuffer>;

  export default HTMLtoDOCX;
}
