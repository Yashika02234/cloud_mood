import { useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { useAuth } from '../components/AuthContext';
import { motion } from 'framer-motion';
import { subDays, startOfDay, parseISO, isAfter } from 'date-fns';
import { Sparkles, Loader2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const moods = [
  { emoji: '😊', label: 'Happy' },
  { emoji: '😐', label: 'Neutral' },
  { emoji: '😔', label: 'Sad' },
  { emoji: '😡', label: 'Angry' },
  { emoji: '😴', label: 'Tired' },
];

export default function Reflection() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState({
    totalThisWeek: 0,
    dominantMood: null,
    streak: 0,
    reflectionText: ''
  });

  useEffect(() => {
    async function fetchWeeklyData() {
      const { data, error } = await supabase
        .from('entries')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        processReflection(data);
      }
      setLoading(false);
    }
    
    fetchWeeklyData();
  }, [user]);

  const processReflection = (allEntries) => {
    if (allEntries.length === 0) {
      setReport({ totalThisWeek: 0, dominantMood: null, streak: 0, reflectionText: 'No entries to reflect on yet.' });
      return;
    }

    const today = startOfDay(new Date());
    const weekAgo = subDays(today, 7);

    // Calculate Week Stats
    const weekEntries = allEntries.filter(e => isAfter(parseISO(e.created_at), weekAgo));
    const totalThisWeek = weekEntries.length;

    // Dominant Mood this week
    let mostFrequent = 'Neutral';
    if (totalThisWeek > 0) {
        const counts = {};
        weekEntries.forEach(e => counts[e.mood] = (counts[e.mood] || 0) + 1);
        mostFrequent = Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
    }

    // Streak logic
    const dates = [...new Set(allEntries.map(e => startOfDay(parseISO(e.created_at)).getTime()))].sort((a,b) => b - a);
    let currentStreak = 0;
    const tTime = today.getTime();
    if (dates[0] === tTime || dates[0] === tTime - 86400000) {
      currentStreak = 1;
      let check = dates[0];
      for (let i = 1; i < dates.length; i++) {
        if (check - dates[i] === 86400000) {
          currentStreak++;
          check = dates[i];
        } else {
          break;
        }
      }
    }

    // Generate Text
    let reflectionText = '';
    if (totalThisWeek === 0) {
        reflectionText = "You took a break from journaling this week. Ready to start again?";
    } else if (mostFrequent === 'Happy') {
        reflectionText = "You had a wonderfully positive week! Keep holding onto that bright energy.";
    } else if (mostFrequent === 'Sad' || mostFrequent === 'Angry') {
        reflectionText = "It looked like a tough week. Remember to be kind to yourself and take things one step at a time.";
    } else if (mostFrequent === 'Tired') {
        reflectionText = "You've been expanding a lot of energy. Make sure to prioritize rest and recovery this weekend.";
    } else {
        reflectionText = "A very balanced and calm week. A steady mind leads to steady progress.";
    }

    setReport({ totalThisWeek, dominantMood: mostFrequent, streak: currentStreak, reflectionText });
  };

  const currentTheme = moods.find(m => m.label === report.dominantMood)?.emoji || '✨';

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-2xl mx-auto space-y-8 pb-12 mt-4">
      <div className="text-center space-y-4 mb-10">
        <div className="inline-flex p-3 bg-primary/10 rounded-full mb-2">
          <Sparkles className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-800">Weekly Reflection</h1>
        <p className="text-slate-500 font-medium max-w-sm mx-auto">Your mental check-in for the past 7 days based on your journal logs.</p>
      </div>

      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-accent/20 to-secondary/20 rounded-[2.5rem] blur-xl opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
        
        <div className="card relative p-8 sm:p-12 border-none bg-white/80 backdrop-blur-xl rounded-[2.5rem] shadow-xl shadow-slate-200/50">
          
          <div className="flex flex-col items-center justify-center mb-10 text-center">
            <span className="text-6xl sm:text-7xl mb-6 shadow-sm rounded-full bg-slate-50 pt-2 pb-3 px-4">{currentTheme}</span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-700 leading-relaxed max-w-md">
              {report.reflectionText}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-8 pt-8 border-t border-slate-100">
            <div className="bg-slate-50/50 p-6 rounded-3xl text-center border border-slate-100 hover:border-primary/30 transition-colors">
              <span className="block text-4xl font-extrabold text-slate-800 mb-1">{report.totalThisWeek}</span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Entries</span>
            </div>
            <div className="bg-slate-50/50 p-6 rounded-3xl text-center border border-slate-100 hover:border-primary/30 transition-colors">
              <span className="block text-4xl font-extrabold text-orange-500 mb-1">{report.streak}</span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Day Streak</span>
            </div>
          </div>
          
        </div>
      </div>

      <div className="text-center mt-8">
        <Link to="/add" className="inline-flex items-center gap-2 text-primary hover:text-primary/80 font-bold transition-colors">
          <span>Start a new week</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </motion.div>
  );
}
