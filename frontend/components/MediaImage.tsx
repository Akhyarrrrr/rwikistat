import Image, { type ImageProps } from 'next/image';
import config from '@/config';

export default function MediaImage({ src, ...props }: ImageProps) {
  if (typeof src === 'string') {
    const media = src.startsWith('/files/') ? config.API_URL + src : src;
    // Serve public images directly from the configured local API. Next.js 16
    // blocks server-side image optimization against private addresses.
    if (media.startsWith(config.API_URL + '/files/')) {
      return <Image {...props} src={media} unoptimized />;
    }
  }
  return <Image {...props} src={src} />;
}
