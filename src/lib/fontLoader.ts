let cachedRegular: Uint8Array | null = null;
let cachedBold: Uint8Array | null = null;

type FontProvider = (filename: string) => Promise<Uint8Array>;
let customProvider: FontProvider | null = null;

export function setFontBytesProvider(provider: FontProvider | null) {
  customProvider = provider;
  cachedRegular = null;
  cachedBold = null;
}

async function readFontFile(filename: string): Promise<Uint8Array> {
  if (customProvider) {
    return customProvider(filename);
  }
  const res = await fetch(`./fonts/${filename}`);
  if (!res.ok) {
    throw new Error(`Yerel yazı tipi yüklenemedi: ${filename} (${res.status})`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

export async function loadTurkishFonts(): Promise<{
  regular: Uint8Array;
  bold: Uint8Array;
}> {
  if (!cachedRegular) {
    cachedRegular = await readFontFile("PlusJakartaSans-Regular.ttf");
  }
  if (!cachedBold) {
    cachedBold = await readFontFile("PlusJakartaSans-Bold.ttf");
  }
  return { regular: cachedRegular, bold: cachedBold };
}
