import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getDb } from '@/lib/db';
import Link from 'next/link';
import { Plus, LogOut } from 'lucide-react';
import LogoutButton from '@/components/logout-button';

export default async function Dashboard() {
  const session = await getSession();
  if (!session) {
    redirect('/');
  }
  const user = session as { id: string; name: string };

  const db = await getDb();
  const challenges = await db.all(
    'SELECT * FROM challenges WHERE user_id = ? ORDER BY created_at DESC',
    [user.id]
  );

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="bg-white border-b border-stone-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <h1 className="text-xl font-bold text-stone-800 font-display">Island Habits</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-stone-500 hidden sm:block">Welcome, {user.name}</span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-stone-900">Your Challenges</h2>
          <Link
            href="/challenges/new"
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
          >
            <Plus className="h-5 w-5 mr-2" />
            New Challenge
          </Link>
        </div>

        {challenges.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border-2 border-dashed border-stone-300">
            <h3 className="mt-2 text-sm font-medium text-stone-900">No challenges yet</h3>
            <p className="mt-1 text-sm text-stone-500">Get started by creating a new 30-day challenge.</p>
            <div className="mt-6">
              <Link
                href="/challenges/new"
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
              >
                <Plus className="h-5 w-5 mr-2" />
                New Challenge
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {challenges.map((challenge) => (
              <Link
                key={challenge.id}
                href={`/challenges/${challenge.id}`}
                className="block group"
              >
                <div className="bg-white overflow-hidden shadow rounded-lg border border-stone-200 transition-all duration-200 group-hover:shadow-md group-hover:border-emerald-500/50">
                  <div className="px-4 py-5 sm:p-6">
                    <div className="flex items-center justify-between mb-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                        ${challenge.status === 'active' ? 'bg-green-100 text-green-800' : 
                          challenge.status === 'completed' ? 'bg-blue-100 text-blue-800' : 
                          'bg-red-100 text-red-800'}`}>
                        {challenge.status}
                      </span>
                      <span className="text-xs text-stone-400">
                        Started {new Date(challenge.start_date).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="text-lg font-medium text-stone-900 group-hover:text-emerald-600 transition-colors">
                      {challenge.title}
                    </h3>
                    <p className="mt-1 text-sm text-stone-500 line-clamp-2">
                      {challenge.description || 'No description'}
                    </p>
                  </div>
                  <div className="bg-stone-50 px-4 py-4 sm:px-6 border-t border-stone-200">
                    <div className="text-sm text-emerald-600 font-medium group-hover:text-emerald-700">
                      View Island &rarr;
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
