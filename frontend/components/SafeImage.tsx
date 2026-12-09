import Image, { type ImageProps } from 'next/image';
import config from '@/config';
export default function SafeImage({ src, alt, ...props }: ImageProps) {
  let image = src;
  if (typeof src === 'string') {
    if (src.startsWith('/files/')) image = new URL(src, config.API_URL).href;
    else if (!src) image = '/avatar-test.png';
    else if (/^https?:/.test(src) && new URL(src).origin !== new URL(config.API_URL).origin) image = '/avatar-test.png';
  }
  return <Image {...props} src={image} alt={alt} />;
}
