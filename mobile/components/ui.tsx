// Small building blocks shared by every screen, styled like the web app's btn-*, input and notice-*.
import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, Text as NativeText, TextInput, View, type TextInputProps, type TextProps } from 'react-native';
import colors from '@/lib/colors.json';

export const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });

const TEXT_COLOR = /\btext-(teal|mint|ink|muted|paper|line|white|console|amber|danger)/;

/** Text in Poppins and ink, unless the className picks its own font or colour. */
export function Text({ className = '', ...props }: TextProps) {
  const font = className.includes('font-') ? '' : 'font-poppins';
  const color = TEXT_COLOR.test(className) ? '' : 'text-ink';
  return <NativeText className={`${font} ${color} ${className}`} {...props} />;
}

const BUTTON = {
  primary: { box: 'bg-teal', text: 'text-white', icon: colors.white },
  secondary: { box: 'border border-line bg-white', text: 'text-ink', icon: colors.ink },
  ghost: { box: '', text: 'text-muted', icon: colors.muted },
  danger: { box: 'border border-danger/30 bg-white', text: 'text-danger', icon: colors.danger },
};

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: keyof typeof BUTTON;
  icon?: LucideIcon;
  /** Shows a spinner and blocks presses while an action runs. */
  busy?: boolean;
  disabled?: boolean;
  className?: string;
};

export function Button({ label, onPress, variant = 'primary', icon: Icon, busy, disabled, className = '' }: ButtonProps) {
  const style = BUTTON[variant];
  const inactive = disabled || busy;
  return (
    <Pressable onPress={onPress} disabled={inactive} accessibilityRole="button" accessibilityState={{ disabled: inactive, busy }}
      className={`flex-row items-center justify-center gap-2 rounded-lg px-4 py-3 active:opacity-70 ${style.box} ${inactive ? 'opacity-60' : ''} ${className}`}>
      {busy ? <ActivityIndicator size="small" color={style.icon} /> : Icon && <Icon size={18} color={style.icon} />}
      <Text className={`font-poppins-semibold text-sm ${style.text}`}>{label}</Text>
    </Pressable>
  );
}

export function Input({ className = '', ...props }: TextInputProps) {
  return (
    <TextInput placeholderTextColor={colors.muted}
      className={`rounded-lg border border-line bg-white px-3 py-2.5 font-poppins text-base text-ink ${className}`} {...props} />
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="gap-1.5">
      <Text className="font-poppins-semibold text-sm">{label}</Text>
      {children}
    </View>
  );
}

const NOTICE = {
  error: { box: 'bg-danger/10', text: 'text-danger' },
  ok: { box: 'bg-mint-soft', text: 'text-teal-dark' },
  info: { box: 'bg-amber/20', text: 'text-ink' },
};

export function Notice({ tone, children }: { tone: keyof typeof NOTICE; children: ReactNode }) {
  return (
    <View className={`rounded-lg px-3 py-2.5 ${NOTICE[tone].box}`} accessibilityRole={tone === 'error' ? 'alert' : undefined}>
      <Text className={`text-sm ${NOTICE[tone].text}`}>{children}</Text>
    </View>
  );
}

export function Loading({ label = 'Memuat…' }: { label?: string }) {
  return (
    <View className="flex-row items-center justify-center gap-2 p-8" accessibilityRole="progressbar">
      <ActivityIndicator color={colors.teal} />
      <Text className="text-muted">{label}</Text>
    </View>
  );
}

/** White rounded box, the mobile version of the web `panel`. */
export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <View className={`rounded-2xl border border-line bg-white ${className}`}>{children}</View>;
}
