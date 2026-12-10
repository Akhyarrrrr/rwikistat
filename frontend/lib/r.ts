// R runs in the student's browser through webR (R compiled to WebAssembly).
// One R session is shared by every cell on the page, like a single R console.
import type { WebR } from 'webr';

export type ROutput = { kind: 'out' | 'err'; text: string };
export type RResult = { output: ROutput[]; plots: string[] };

const BUNDLED_PACKAGES = new Set([
  'base', 'compiler', 'datasets', 'graphics', 'grDevices', 'grid', 'methods',
  'parallel', 'splines', 'stats', 'stats4', 'tcltk', 'tools', 'utils',
]);

/** Packages loaded with library() or require() that do not ship with R itself. */
export function packagesIn(code: string): string[] {
  const names = [...code.matchAll(/\b(?:library|require)\(\s*["']?([A-Za-z][\w.]*)["']?\s*[,)]/g)].map((match) => match[1]);
  return [...new Set(names)].filter((name) => !BUNDLED_PACKAGES.has(name));
}

let session: Promise<WebR> | undefined;
let queue: Promise<unknown> = Promise.resolve();
const installed = new Set<string>();

/** Starts R once. The first call downloads about 20 MB, which the browser then caches. */
export function startR(): Promise<WebR> {
  session ??= import('webr').then(async ({ WebR, ChannelType }) => {
    // PostMessage works without cross-origin isolation headers.
    const webR = new WebR({ channelType: ChannelType.PostMessage });
    await webR.init();
    return webR;
  });
  session.catch(() => { session = undefined; });
  return session;
}

/** Runs code after any run already in progress, so cells never interleave their output. */
export function runR(code: string): Promise<RResult> {
  const run = queue.then(() => execute(code));
  queue = run.catch(() => undefined);
  return run;
}

async function execute(code: string): Promise<RResult> {
  const webR = await startR();
  const missing = packagesIn(code).filter((name) => !installed.has(name));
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
    const output: ROutput[] = [];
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

const CONDITION_LABEL: Record<string, string> = { error: 'Error', warning: 'Peringatan', message: '' };

async function conditionText(type: string, condition: { pluck: (...path: string[]) => Promise<{ toString(): Promise<string> } | undefined> }) {
  const message = await (await condition.pluck('data', 'message'))?.toString();
  const label = CONDITION_LABEL[type] ?? type;
  return label ? `${label}: ${message ?? ''}` : (message ?? '');
}

function toDataUrl(image: ImageBitmap): string {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d')?.drawImage(image, 0, 0);
  image.close();
  return canvas.toDataURL('image/png');
}
