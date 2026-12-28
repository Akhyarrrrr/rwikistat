import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { RCell } from '@/components/r-cell';
import { Button, Loading, Text } from '@/components/ui';

const EXAMPLES = [
  { title: 'Statistik deskriptif', code: 'nilai <- c(78, 85, 62, 90, 71, 88, 95, 67, 80, 74)\nsummary(nilai)\nsd(nilai)\nboxplot(nilai, horizontal = TRUE, col = "#38B68D")' },
  { title: 'Distribusi normal', code: 'x <- seq(-4, 4, length.out = 200)\nplot(x, dnorm(x), type = "l", lwd = 2, col = "#00726B",\n     main = "Distribusi normal baku", ylab = "f(x)")\npnorm(1.96) - pnorm(-1.96)' },
  { title: 'Uji t satu sampel', code: 'tinggi <- c(171, 160, 173, 162, 155, 165, 169, 151, 159, 153)\nt.test(tinggi, mu = 160)' },
  { title: 'Regresi linear', code: 'model <- lm(mpg ~ wt, data = mtcars)\nsummary(model)\nplot(mpg ~ wt, data = mtcars, pch = 19, col = "#00726B")\nabline(model, lwd = 2, col = "#F2B33D")' },
];
const STORAGE_KEY = 'rwikistat:playground';

export default function PlaygroundScreen() {
  // The last code stays on this phone, so closing the app does not lose work.
  const [code, setCode] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => setCode(saved ?? EXAMPLES[0].code), () => setCode(EXAMPLES[0].code));
  }, []);

  function load(example: string) {
    setCode(example);
    AsyncStorage.setItem(STORAGE_KEY, example);
    setVersion((value) => value + 1);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
      <ScrollView contentContainerClassName="p-4 pb-10" keyboardShouldPersistTaps="handled">
        <Text className="text-muted">Tulis kode R apa saja. Semua berjalan di HP-mu, dan kodemu tersimpan di perangkat ini.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-4" contentContainerClassName="gap-2">
          {EXAMPLES.map((example) => <Button key={example.title} label={example.title} variant="secondary" onPress={() => load(example.code)} />)}
        </ScrollView>
        {code === null ? <Loading /> : (
          <View>
            <RCell key={version} code={code} label="Playground" minHeight={220}
              onCodeChange={(value) => AsyncStorage.setItem(STORAGE_KEY, value)} />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
