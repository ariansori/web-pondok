import { redirect } from 'next/navigation';

// Halaman daftar lembaga dihapus.
// Kartu lembaga di beranda langsung mengarah ke halaman detail masing-masing.
export default function LembagaPage() {
  redirect('/');
}
