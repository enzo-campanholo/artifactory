declare module "subset-font" {
  interface SubsetFontOptions {
    targetFormat?: "sfnt" | "woff" | "woff2";
    preserveNameIds?: number[];
    keepFeatures?: string[];
    noLayoutClosure?: boolean;
    glyphNames?: boolean;
    noHinting?: boolean;
    notdefOutline?: boolean;
    dropTables?: string[];
    keepAllGlyphs?: boolean;
  }

  export default function subsetFont(
    originalFont: Buffer,
    text: string,
    options?: SubsetFontOptions,
  ): Promise<Buffer>;
}
