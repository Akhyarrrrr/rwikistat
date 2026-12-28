import { Image, View } from 'react-native';
import { mediaUrl } from '@/lib/config';
import { Text } from './ui';

type Props = { name: string; image: string | null; size?: number };

export function Avatar({ name, image, size = 36 }: Props) {
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (image) return <Image source={{ uri: mediaUrl(image) }} style={box} accessibilityIgnoresInvertColors />;
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('');
  return (
    <View style={box} className="items-center justify-center bg-mint-soft" accessibilityElementsHidden>
      <Text className="font-poppins-semibold text-teal" style={{ fontSize: size * 0.38 }}>{initials}</Text>
    </View>
  );
}
