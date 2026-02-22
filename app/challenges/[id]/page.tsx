import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import IslandMap from '@/components/island-map';

export default async function ChallengePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    redirect('/');
  }
  const user = session as { id: string; timezone: string };

  const { id } = await params;
  
  // Fetch data from our own API to reuse the logic (or call the logic directly if we prefer)
  // Calling the API via fetch requires absolute URL which is tricky in server component without knowing host
  // So we should call the logic directly or use a relative fetch if supported (Next.js server components fetch relative URLs? No.)
  // Best practice: Call the logic function directly.
  
  // Wait, I can't easily import the GET handler logic because it returns a Response object.
  // I should refactor the logic to be reusable or just fetch from client.
  // But I want SSR.
  // I'll use the `updateChallengeStatus` logic I extracted earlier!
  
  const { updateChallengeStatus } = await import('@/lib/challenge-logic');
  const { getDb } = await import('@/lib/db');
  
  const db = await getDb();
  
  // Update status first
  const challenge = await updateChallengeStatus(id, user.id, user.timezone);
  
  if (!challenge) {
    return <div>Challenge not found</div>;
  }

  const days = await db.all('SELECT * FROM days WHERE challenge_id = ? ORDER BY day_number ASC', [id]);

  if (challenge.status === 'failed') {
    return (
      <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border-2 border-red-100">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">❌</span>
          </div>
          <h1 className="text-3xl font-bold text-stone-900 mb-2 font-display">Challenge Failed</h1>
          <p className="text-stone-600 mb-8">
            Unfortunately, you missed a make-up day. Strict mode rules apply.
          </p>
          
          <div className="space-y-4">
            <Link 
              href="/challenges/new"
              className="block w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-lg transition-transform hover:scale-[1.02]"
            >
              Start New Challenge
            </Link>
            <Link 
              href="/dashboard"
              className="block w-full py-3 px-4 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold rounded-lg transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="bg-white border-b border-stone-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-stone-500 hover:text-stone-900">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-xl font-bold text-stone-800 font-display">{challenge.title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide
              ${challenge.status === 'active' ? 'bg-green-100 text-green-800' : 
                challenge.status === 'completed' ? 'bg-blue-100 text-blue-800' : 
                'bg-red-100 text-red-800'}`}>
              {challenge.status}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex justify-between items-center">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-stone-200 flex-1 mr-4">
            <div className="flex justify-between items-end mb-2">
              <h2 className="text-sm font-medium text-stone-500 uppercase tracking-wider">Progress</h2>
              <span className="text-2xl font-bold text-emerald-600">
                {Math.round((days.filter((d: any) => d.status === 'completed' || d.status === 'compensated').length / 30) * 100)}%
              </span>
            </div>
            <div className="w-full bg-stone-100 rounded-full h-3 overflow-hidden">
              <div 
                className="bg-emerald-500 h-3 rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${(days.filter((d: any) => d.status === 'completed' || d.status === 'compensated').length / 30) * 100}%` }}
              />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-stone-50 rounded-lg">
                <div className="text-2xl font-bold text-stone-800">{days.filter((d: any) => d.status === 'completed').length}</div>
                <div className="text-xs text-stone-500 uppercase">Completed</div>
              </div>
              <div className="p-3 bg-stone-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">{days.filter((d: any) => d.status === 'missed').length}</div>
                <div className="text-xs text-stone-500 uppercase">Missed</div>
              </div>
              <div className="p-3 bg-stone-50 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600">{days.filter((d: any) => d.status === 'compensated').length}</div>
                <div className="text-xs text-stone-500 uppercase">Compensated</div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
             {challenge.status === 'completed' ? (
                <Link
                  href="/challenges/new"
                  className="flex items-center justify-center px-6 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg transition-transform hover:scale-105"
                >
                  Next Level 🚀
                </Link>
             ) : (
                <div className="flex flex-col items-center justify-center px-6 py-4 bg-stone-200 text-stone-400 font-bold rounded-xl cursor-not-allowed opacity-70">
                  <span>Next Level 🔒</span>
                  <span className="text-[10px] font-normal mt-1 text-center max-w-[100px]">Complete all days to unlock</span>
                </div>
             )}
          </div>
        </div>

        <IslandMap challengeId={id} days={days} />
      </main>
    </div>
  );
}
