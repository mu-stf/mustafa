import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import AuthForm from '@/components/auth-form';

export default async function Home() {
  const session = await getSession();
  if (session) {
    redirect('/dashboard');
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-b from-sky-300 to-sky-100">
      {/* Background Elements */}
      <div className="absolute bottom-0 w-full h-1/3 bg-blue-500/20 backdrop-blur-sm z-0" />
      <div className="absolute bottom-0 left-0 w-full h-32 bg-emerald-500/20 rounded-t-[50%] scale-150 translate-y-16 z-0" />
      
      <div className="relative z-10 flex flex-col items-center gap-8 w-full px-4 max-w-4xl">
        <div className="text-center space-y-4">
          <h1 className="text-5xl md:text-7xl font-extrabold text-emerald-900 tracking-tight drop-shadow-sm font-display">
            Island Habits
          </h1>
          <p className="text-xl text-emerald-800/80 font-medium max-w-lg mx-auto">
            Build habits, grow your island. A 30-day journey to a better you.
          </p>
        </div>
        
        <AuthForm />
      </div>
    </main>
  );
}
