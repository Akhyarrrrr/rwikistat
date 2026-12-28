import { router } from 'expo-router';
import { useState } from 'react';
import { AuthScreen } from '@/components/auth-screen';
import { Button, Field, Input, Notice, Text } from '@/components/ui';
import { authClient } from '@/lib/auth-client';
import { authMessage } from '@/lib/auth-errors';

export default function SignUpScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    // The email link opens in the phone's browser, which signs in on the web; the app signs in separately.
    const { error } = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password, callbackURL: '/beranda' });
    setBusy(false);
    if (error) setError(authMessage(error));
    else setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <AuthScreen title="Cek email kamu">
        <Text className="text-muted">
          Kami mengirim link aktivasi ke <Text className="font-poppins-semibold">{sentTo}</Text>. Buka link itu, lalu kembali ke sini dan masuk.
          Tidak ada di kotak masuk? Cek folder spam.
        </Text>
        <Button label="Ke halaman masuk" variant="secondary" onPress={() => router.replace('/masuk')} />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Buat akun" subtitle="Gratis untuk semua yang mau belajar statistika.">
      <Field label="Nama">
        <Input value={name} onChangeText={setName} autoComplete="name" textContentType="name" maxLength={100} />
      </Field>
      <Field label="Email">
        <Input value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      </Field>
      <Field label="Password">
        <Input value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
        <Text className="text-xs text-muted">Minimal 8 karakter.</Text>
      </Field>
      {error !== '' && <Notice tone="error">{error}</Notice>}
      <Button label={busy ? 'Memproses…' : 'Daftar'} onPress={submit} busy={busy} disabled={name.trim().length < 2 || !email || password.length < 8} />
    </AuthScreen>
  );
}
