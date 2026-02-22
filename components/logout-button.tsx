'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function LogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  return (
    <button
      onClick={handleLogout}
      className="inline-flex items-center text-sm text-stone-500 hover:text-stone-700"
    >
      <LogOut className="h-4 w-4 mr-1" />
      Logout
    </button>
  );
}
