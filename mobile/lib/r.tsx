// R runs on the phone, in a hidden WebView with webR. One R session serves the whole app,
// like a single R console. It starts on the first run, which downloads about 20 MB.
import { createContext, use, useCallback, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';
import { packagesIn, R_PAGE, WEBR_URL } from './webr';

export type ROutput = { kind: 'out' | 'err'; text: string };
export type RResult = { output: ROutput[]; plots: string[] };

type PageMessage =
  | { type: 'ready' }
  | { type: 'failed'; error: string }
  | { type: 'result'; id: number; result: RResult }
  | { type: 'error'; id: number; error: string };

type Waiter<T> = { resolve: (value: T) => void; reject: (error: Error) => void };
type Startup = Waiter<void> & { promise: Promise<void> };

const RunContext = createContext<((code: string) => Promise<RResult>) | null>(null);

export function RProvider({ children }: { children: ReactNode }) {
  // 0 while R is not running. Each start mounts a fresh WebView.
  const [session, setSession] = useState(0);
  // react-native-webview 14 types default its generic to `undefined`, which makes every prop `never`.
  const webView = useRef<WebView<object>>(null);
  const startup = useRef<Startup | null>(null);
  const runs = useRef(new Map<number, Waiter<RResult>>());
  const nextId = useRef(1);

  const stop = useCallback((error: Error) => {
    startup.current?.reject(error);
    startup.current = null;
    for (const run of runs.current.values()) run.reject(error);
    runs.current.clear();
    setSession(0);
  }, []);

  const run = useCallback(async (code: string) => {
    if (!startup.current) {
      const waiter = {} as Startup;
      waiter.promise = new Promise<void>((resolve, reject) => Object.assign(waiter, { resolve, reject }));
      waiter.promise.catch(() => undefined); // A failed start reaches every waiting run instead.
      startup.current = waiter;
      setSession((value) => value + 1);
    }
    await startup.current.promise;
    const id = nextId.current++;
    return new Promise<RResult>((resolve, reject) => {
      runs.current.set(id, { resolve, reject });
      webView.current?.injectJavaScript(`window.runR(${id}, ${JSON.stringify(code)}, ${JSON.stringify(packagesIn(code))}); true;`);
    });
  }, []);

  function onMessage(event: WebViewMessageEvent) {
    const message = JSON.parse(event.nativeEvent.data) as PageMessage;
    if (message.type === 'ready') return startup.current?.resolve();
    if (message.type === 'failed') return stop(new Error(message.error));
    const waiter = runs.current.get(message.id);
    runs.current.delete(message.id);
    if (message.type === 'result') waiter?.resolve(message.result);
    else waiter?.reject(new Error(message.error));
  }

  const crashed = () => stop(new Error('R berhenti, mungkin karena memori HP penuh. Coba jalankan lagi.'));

  return (
    <RunContext value={run}>
      {children}
      {session > 0 && (
        <View style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} pointerEvents="none">
          <WebView<object> key={session} ref={webView} source={{ html: R_PAGE, baseUrl: WEBR_URL }} originWhitelist={['*']}
            onMessage={onMessage} onRenderProcessGone={crashed} onContentProcessDidTerminate={crashed} />
        </View>
      )}
    </RunContext>
  );
}

/** Runs R code in the app's shared R session. */
export function useRunR() {
  const run = use(RunContext);
  if (!run) throw new Error('useRunR must be used inside RProvider');
  return run;
}
