import { Link } from 'expo-router';
import { useState } from 'react';
import { Text as NativeText, View } from 'react-native';
import { AuthScreen } from '@/components/auth-screen';
import { Button, Field, Input, Notice, Text } from '@/components/ui';
import { authClient } from '@/lib/auth-client';
import { authMessage } from '@/lib/auth-errors';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [unverified, setUnverified] = useState(false);
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);

  // A successful sign-in updates the session, and the root layout then shows the app.
  async function submit() {
    setBusy(true);
    setError('');
    const { error } = await authClient.signIn.email({ email: email.trim(), password });
    setBusy(false);
    if (!error) return;
    setError(authMessage(error));
    setUnverified(error.code === 'EMAIL_NOT_VERIFIED');
  }

  async function resend() {
    await authClient.sendVerificationEmail({ email: email.trim(), callbackURL: '/beranda' });
    setResent(true);
  }

  return (
    <AuthScreen title="Masuk" subtitle="Lanjutkan belajar statistika dan R.">
      <Field label="Email">
        <Input value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      </Field>
      <Field label="Password">
        <Input value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={submit} />
      </Field>
      {error !== '' && (
        <Notice tone="error">
          {error}
          {unverified && !resent && <NativeText onPress={resend} className="font-poppins-semibold underline"> Kirim ulang link</NativeText>}
          {resent && ' Link baru sudah dikirim.'}
        </Notice>
      )}
      <Button label={busy ? 'Memproses…' : 'Masuk'} onPress={submit} busy={busy} disabled={!email || !password} />
      <View className="flex-row justify-between">
        <Link href="/lupa-password"><Text className="text-sm text-teal">Lupa password?</Text></Link>
        <Link href="/daftar"><Text className="font-poppins-semibold text-sm text-teal">Buat akun</Text></Link>
      </View>
    </AuthScreen>
  );
}
