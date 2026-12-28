import { Play, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import colors from '@/lib/colors.json';
import { useRunR, type RResult } from '@/lib/r';
import { MONO, Text } from './ui';

type Props = {
  code: string;
  /** Called on every edit, for callers that keep the code (the playground). */
  onCodeChange?: (code: string) => void;
  label?: string;
  minHeight?: number;
};

let rStarted = false;

/** An editable R code block that runs on the phone and shows its text output and plots. */
export function RCell({ code: initialCode, onCodeChange, label = 'Kode R', minHeight }: Props) {
  const runR = useRunR();
  const [code, setCode] = useState(initialCode);
  const [status, setStatus] = useState<'idle' | 'starting' | 'running'>('idle');
  const [result, setResult] = useState<RResult | null>(null);
  const [failure, setFailure] = useState('');

  async function run() {
    setStatus(rStarted ? 'running' : 'starting');
    setFailure('');
    try {
      setResult(await runR(code));
      rStarted = true;
    } catch (error) {
      setResult(null);
      setFailure(error instanceof Error ? error.message : String(error));
    } finally {
      setStatus('idle');
    }
  }

  function edit(value: string) {
    setCode(value);
    onCodeChange?.(value);
  }

  const busy = status !== 'idle';
  return (
    <View className="my-4 overflow-hidden rounded-xl bg-console">
      <View className="flex-row items-center gap-2 border-b border-white/10 px-3 py-2">
        <Text className="flex-1 text-sm text-mint" style={{ fontFamily: MONO }}>&gt;_ {label}</Text>
        {code !== initialCode && !onCodeChange && (
          <Pressable onPress={() => edit(initialCode)} className="rounded-md p-1.5 active:bg-white/10" accessibilityLabel="Kembalikan kode semula">
            <RotateCcw size={18} color={colors['console-text']} />
          </Pressable>
        )}
        <Pressable onPress={run} disabled={busy} accessibilityRole="button" accessibilityState={{ busy }}
          className={`flex-row items-center gap-1.5 rounded-md bg-mint px-3 py-1.5 active:bg-white ${busy ? 'opacity-70' : ''}`}>
          {busy ? <ActivityIndicator size="small" color={colors.console} /> : <Play size={16} color={colors.console} />}
          <Text className="font-poppins-semibold text-sm text-console">Jalankan</Text>
        </Pressable>
      </View>

      <TextInput value={code} onChangeText={edit} multiline accessibilityLabel={label} autoCapitalize="none" autoCorrect={false}
        spellCheck={false} autoComplete="off" textAlignVertical="top" className="px-4 py-3 text-[13px] leading-5 text-console-text"
        style={{ fontFamily: MONO, minHeight }} />

      <View accessibilityLiveRegion="polite">
        {status === 'starting' && (
          <Text className="border-t border-white/10 px-4 py-3 text-sm text-console-text">
            Menyiapkan R di HP-mu. Pertama kali butuh beberapa detik (unduhan sekitar 20 MB, setelah itu tersimpan).
          </Text>
        )}
        {failure !== '' && <Text className="border-t border-white/10 px-4 py-3 text-sm text-amber">R gagal dijalankan: {failure}</Text>}
        {result && !busy && <Output result={result} />}
      </View>
    </View>
  );
}

function Output({ result }: { result: RResult }) {
  if (!result.output.length && !result.plots.length) {
    return <Text className="border-t border-white/10 px-4 py-3 text-sm text-console-text">Selesai, tanpa output.</Text>;
  }
  return (
    <View className="border-t border-white/10">
      {result.output.length > 0 && (
        // R prints tables with aligned columns, so lines scroll sideways instead of wrapping.
        <ScrollView horizontal contentContainerClassName="px-4 py-3">
          <Text selectable className="text-xs leading-5 text-console-text" style={{ fontFamily: MONO }}>
            {result.output.map((line, index) => (
              <Text key={index} className={line.kind === 'err' ? 'text-amber' : 'text-console-text'} style={{ fontFamily: MONO }}>{line.text}{'\n'}</Text>
            ))}
          </Text>
        </ScrollView>
      )}
      {result.plots.map((src, index) => (
        <Image key={index} source={{ uri: src }} accessibilityLabel={`Grafik ${index + 1} dari kode R`}
          className="w-full bg-white" style={{ aspectRatio: 720 / 480 }} resizeMode="contain" />
      ))}
    </View>
  );
}
