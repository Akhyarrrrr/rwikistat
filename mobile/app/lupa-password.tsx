import { useState } from 'react';
import { AuthScreen } from '@/components/auth-screen';
import { Button, Field, Input, Notice } from '@/components/ui';
import { authClient } from '@/lib/auth-client';
import { authMessage } from '@/lib/auth-errors';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    // The new password is set on the web page the email links to.
    const { error } = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: '/reset-password' });
    setBusy(false);
    if (error) setError(authMessage(error));
    else setSent(true);
  }

  if (sent) {
    return (
      <AuthScreen title="Lupa password">
        <Notice tone="ok">Jika email itu terdaftar, link untuk membuat password baru sudah dikirim. Link berlaku satu jam.</Notice>
      </AuthScreen>
    );
  }
  return (
    <AuthScreen title="Lupa password" subtitle="Masukkan email akunmu. Kami kirim link untuk membuat password baru.">
      <Field label="Email">
        <Input value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      </Field>
      {error !== '' && <Notice tone="error">{error}</Notice>}
      <Button label={busy ? 'Mengirim…' : 'Kirim link'} onPress={submit} busy={busy} disabled={!email} />
    </AuthScreen>
  );
}
