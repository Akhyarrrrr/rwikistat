import * as WebBrowser from 'expo-web-browser';
import { Code, FlaskConical } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import colors from '@/lib/colors.json';
import { shinyliveUrl } from '@/lib/shinylive';
import { Button, Text } from './ui';

/**
 * The chapter's Shiny app, run by Shinylive. It opens in the in-app browser: Shinylive needs a
 * service worker, which an embedded WebView on iOS does not provide.
 */
export function ShinyLab({ code, chapterNumber }: { code: string; chapterNumber: number }) {
  return (
    <View className="gap-4">
      <Text className="text-muted">
        Lab ini adalah aplikasi Shiny untuk Bab {chapterNumber}. Ubah input-nya dan lihat hasilnya berubah. Semuanya berjalan di HP-mu;
        saat pertama dibuka, R dan Shiny perlu diunduh, jadi tunggu sekitar setengah menit.
      </Text>
      <Pressable onPress={() => WebBrowser.openBrowserAsync(shinyliveUrl(code))} accessibilityRole="button"
        className="h-56 items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-white active:bg-mint-soft">
        <FlaskConical size={40} color={colors.teal} />
        <Text className="font-poppins-semibold text-lg text-teal">Buka lab</Text>
      </Pressable>
      <Button label="Lihat dan ubah kodenya" icon={Code} variant="secondary" className="self-start"
        onPress={() => WebBrowser.openBrowserAsync(shinyliveUrl(code, 'editor'))} />
    </View>
  );
}
