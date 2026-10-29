import { redirect } from 'next/navigation';

// Halaman hub informasi ditiadakan karena informasi berfungsi sebagai pengelompokan dropdown.
// Otomatis mengarahkan ke sub-halaman pertama (agenda).
export default function InformasiPage() {
  redirect('/');
}
