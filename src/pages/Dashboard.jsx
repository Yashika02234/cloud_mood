import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../services/supabase';
import { useAuth } from '../components/AuthContext';
import { motion } from 'framer-motion';
import { differenceInDays, startOfDay, parseISO } from 'date-fns';
import { Flame } from 'lucide-react';

const moods = [
  { emoji: '😊', label: 'Happy' },
  { emoji: '😐', label: 'Neutral' },
  { emoji: '😔', label: 'Sad' },
  { emoji: '😡', label: 'Angry' },
  { emoji: '😴', label: 'Tired' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [recentEntries, setRecentEntries] = useState([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      const { data, error } = await supabase
        .from('entries')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
        
      if (!error && data) {
        setRecentEntries(data.slice(0, 3)); // show top 3
        calculateStreak(data);
      }
      setLoading(false);
    }
    
    fetchDashboardData();
  }, [user]);

  const calculateStreak = (allEntries) => {
    if (!allEntries || allEntries.length === 0) {
      setStreak(0);
      return;
    }

    // Extract unique normalized dates (start of day)
    const dates = [...new Set(allEntries.map(e => 
      startOfDay(parseISO(e.created_at)).getTime()
    ))].sort((a, b) => b - a); // descending order

    const today = startOfDay(new Date()).getTime();
    const yesterday = today - 86400000;

    let currentStreak = 0;
    
    // Check if the most recent date is either today or yesterday
    if (dates[0] === today || dates[0] === yesterday) {
      currentStreak = 1;
      let checkDate = dates[0];
      
      for (let i = 1; i < dates.length; i++) {
        // If the gap between sequential logging days is exactly 1 day (86400000ms), streak continues
        if (checkDate - dates[i] === 86400000) {
          currentStreak++;
          checkDate = dates[i];
        } else {
          break; // streak broke
        }
      }
    }

    setStreak(currentStreak);
  };

  return (
    <div className="space-y-8">
      <header className="mb-10 text-center sm:text-left mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">
            Good to see you, <span className="text-primary">{user?.email?.split('@')[0]}</span>
          </h1>
          <p className="text-slate-500 mt-2 text-lg drop-shadow-sm">How are you feeling today?</p>
        </div>
        
        {/* Streak Indicator */}
        {!loading && (
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex items-center gap-2 bg-gradient-to-r from-orange-100 to-amber-50 px-5 py-3 rounded-2xl border border-orange-200/50 shadow-sm"
          >
            <Flame className={`w-6 h-6 ${streak > 0 ? 'text-orange-500 fill-orange-500' : 'text-slate-400'}`} />
            <div>
              <div className="text-sm font-bold text-slate-800">{streak} Day Streak</div>
              <div className="text-xs font-medium text-slate-500">Keep it up!</div>
            </div>
          </motion.div>
        )}
      </header>

      <div className="card text-center p-8 border-2 border-dashed border-primary/20 bg-white/60 backdrop-blur-md">
        <div className="flex flex-wrap justify-center gap-4 sm:gap-8 mb-8">
          {moods.map((mood, idx) => (
            <motion.div
              key={mood.label}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: idx * 0.1 }}
            >
              <Link to={`/add?mood=${mood.label}`} className="group flex flex-col items-center gap-2">
                <div className="text-5xl sm:text-6xl p-4 bg-white/80 rounded-full shadow-sm group-hover:scale-110 group-hover:shadow-md transition-all duration-300 transform group-active:scale-95 cursor-pointer backdrop-blur border border-white">
                  {mood.emoji}
                </div>
                <span className="text-sm font-medium text-slate-500 group-hover:text-primary transition-colors">
                  {mood.label}
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
        
        <Link to="/add" className="btn-primary inline-flex mt-4 items-center gap-2 text-lg px-8 shadow-md">
          Write a Journal Entry
        </Link>
      </div>

      <div className="mt-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-slate-800">Recent check-ins</h2>
          <Link to="/history" className="text-primary hover:underline text-sm font-medium">View all</Link>
        </div>
        
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="card min-h-[140px] flex-1 overflow-hidden relative border-none bg-slate-100">
                <motion.div
                  className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent"
                  animate={{ translateX: ['100%'] }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                />
              </div>
            ))}
          </div>
        ) : recentEntries.length === 0 ? (
          <div className="text-center p-8 bg-white/50 backdrop-blur-sm rounded-2xl border border-slate-100 text-slate-500 shadow-sm">
            No entries yet. Start by logging your mood today!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentEntries.map((entry, i) => {
              const moodObj = moods.find(m => m.label === entry.mood);
              return (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={entry.id} 
                  className="card hover:border-primary/30 group cursor-default bg-white/80 backdrop-blur"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-3xl" title={entry.mood}>{moodObj ? moodObj.emoji : '📝'}</span>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100/80 px-2.5 py-1 rounded-full">
                      {new Date(entry.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric'})}
                    </span>
                  </div>
                  <p className="text-slate-600 text-sm line-clamp-3">
                    {entry.content || <span className="italic text-slate-400">No text content</span>}
                  </p>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
