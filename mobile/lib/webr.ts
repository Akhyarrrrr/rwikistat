// The page that runs R inside the hidden WebView (see lib/r.tsx), plus the checks it needs.
// It loads webR (R compiled to WebAssembly) from its CDN, the same build the web app uses.
export const WEBR_URL = 'https://webr.r-wasm.org/v0.6.1/';

const BUNDLED_PACKAGES = new Set([
  'base', 'compiler', 'datasets', 'graphics', 'grDevices', 'grid', 'methods',
  'parallel', 'splines', 'stats', 'stats4', 'tcltk', 'tools', 'utils',
]);

/** Packages loaded with library() or require() that do not ship with R itself. */
export function packagesIn(code: string): string[] {
  const names = [...code.matchAll(/\b(?:library|require)\(\s*["']?([A-Za-z][\w.]*)["']?\s*[,)]/g)].map((match) => match[1]);
  return [...new Set(names)].filter((name) => !BUNDLED_PACKAGES.has(name));
}

/**
 * Loaded with WEBR_URL as its base URL, so the webR worker is same-origin with the page.
 * Messages to the app: {type: 'ready'}, {type: 'failed', error}, {type: 'result', id, result}, {type: 'error', id, error}.
 */
export const R_PAGE = `<!doctype html>
<meta charset="utf-8">
<script type="module">
const post = (message) => window.ReactNativeWebView.postMessage(JSON.stringify(message));
const describe = (error) => String(error && error.message ? error.message : error);
const LABEL = { error: 'Error', warning: 'Peringatan', message: '' };
const installed = new Set();
let webR;
let queue = Promise.resolve();

async function conditionText(type, condition) {
  const message = await (await condition.pluck('data', 'message'))?.toString();
  const label = LABEL[type] ?? type;
  return label ? label + ': ' + (message ?? '') : (message ?? '');
}

function toDataUrl(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d').drawImage(image, 0, 0);
  image.close();
  return canvas.toDataURL('image/png');
}

async function execute(code, packages) {
  const missing = packages.filter((name) => !installed.has(name));
  if (missing.length) {
    await webR.installPackages(missing, { quiet: true });
    for (const name of missing) installed.add(name);
  }
  const shelter = await new webR.Shelter();
  try {
    const capture = await shelter.captureR(code, {
      withAutoprint: true,
      captureGraphics: { width: 720, height: 480 },
      throwJsException: false,
    });
    const output = [];
    for (const item of capture.output) {
      if (item.type === 'stdout') output.push({ kind: 'out', text: item.data });
      else if (item.type === 'stderr') output.push({ kind: 'err', text: item.data });
      else output.push({ kind: 'err', text: await conditionText(item.type, item.data) });
    }
    return { output, plots: capture.images.map(toDataUrl) };
  } finally {
    await shelter.purge();
  }
}

// Runs one after another, so outputs never interleave.
window.runR = (id, code, packages) => {
  queue = queue
    .then(() => execute(code, packages))
    .then((result) => post({ type: 'result', id, result }), (error) => post({ type: 'error', id, error: describe(error) }));
};

try {
  const { WebR, ChannelType } = await import('${WEBR_URL}webr.mjs');
  webR = new WebR({ baseUrl: '${WEBR_URL}', channelType: ChannelType.PostMessage });
  await webR.init();
  post({ type: 'ready' });
} catch (error) {
  post({ type: 'failed', error: describe(error) });
}
</script>`;
