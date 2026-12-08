/**
 * Mengembalikan true bila mode Coming Soon diaktifkan lewat env NEXT_PUBLIC_COMING_SOON=true.
 */
export function isComingSoonEnabled(): boolean {
  const raw = (process.env.NEXT_PUBLIC_COMING_SOON || '').trim().toLowerCase();
  return raw === 'true' || raw === '1' || raw === 'yes';
}
