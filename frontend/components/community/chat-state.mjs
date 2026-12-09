export function canSendChat({ loading, busy, ready, signedIn, message }) {
  return Boolean(!loading && !busy && ready && signedIn && message?.trim());
}
