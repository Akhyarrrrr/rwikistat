import type { ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Panel, Text } from './ui';

/** Logo and a white panel on paper, shared by the sign-in, sign-up and reset screens. */
export function AuthScreen({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-paper">
      <ScrollView contentContainerClassName="grow justify-center gap-6 p-6" keyboardShouldPersistTaps="handled">
        <Image source={require('../assets/images/logo-horizontal.png')} className="h-12 w-36 self-center" resizeMode="contain"
          accessibilityLabel="RWikiStat" />
        <Panel className="gap-4 p-6">
          <Text className="font-poppins-semibold text-2xl">{title}</Text>
          {subtitle && <Text className="-mt-3 text-sm text-muted">{subtitle}</Text>}
          {children}
        </Panel>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
