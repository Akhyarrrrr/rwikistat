export type ModuleEntry = {
  id: string;
  data: {
    namaModul: string;
    judulModul: string;
    textMarkdown?: string;
    textData?: string;
    pdfPath?: string;
    codeSampel?: string;
    deleting?: boolean;
  };
};
