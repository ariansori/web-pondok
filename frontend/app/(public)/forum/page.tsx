import { redirect } from 'next/navigation';

// Halaman hub profil ditiadakan karena profil berfungsi sebagai pengelompokan dropdown.
// Otomatis mengarahkan ke sub-halaman pertama (sejarah).
export default function ForumPage() {
    redirect('/');
}
