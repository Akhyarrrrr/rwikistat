import LZString from 'lz-string';

/**
 * Link that runs a Shiny app entirely in the browser on shinylive.io.
 * The code travels in the URL hash, which the browser never sends to a server.
 */
export function shinyliveUrl(code: string, mode: 'app' | 'editor' = 'app'): string {
  const files = LZString.compressToEncodedURIComponent(JSON.stringify([{ name: 'app.R', content: code }]));
  return `https://shinylive.io/r/${mode}/#${mode === 'app' ? 'h=0&' : ''}code=${files}`;
}
