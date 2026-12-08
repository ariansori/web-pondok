import type { Metadata } from 'next';
import { ComingSoonView } from '@/components/ui/ComingSoonView';

export const metadata: Metadata = {
  title: 'Segera Hadir — Pondok Pesantren Salafi Al-Fatich Surabaya',
  description:
    'Website resmi Pondok Pesantren Salafi Al-Fatich Surabaya segera hadir. Informasi PSMB hubungi WA Panitia: +62 858-5995-3099 (Pak Afif).',
};

export default function ComingSoonPage() {
  return <ComingSoonView />;
}
