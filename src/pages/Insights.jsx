import { useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { useAuth } from '../components/AuthContext';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { format, parseISO } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

const MOOD_COLORS = {
  'Happy': '#CDB4DB',
  'Neutral': '#E2E8F0',
  'Sad': '#BDE0FE',
  'Angry': '#FFC8DD',
  'Tired': '#F8F7FF'
};

const moods = [
  { emoji: '😊', label: 'Happy' },
  { emoji: '😐', label: 'Neutral' },
  { emoji: '😔', label: 'Sad' },
  { emoji: '😡', label: 'Angry' },
  { emoji: '😴', label: 'Tired' },
];

export default function Insights() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    mostFrequent: null,
    moodData: [],
    trendData: []
  });

  useEffect(() => {
    async function fetchAllEntries() {
      const { data, error } = await supabase
        .from('entries')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true }); // chronological

      if (!error && data) {
        processEntries(data);
      }
      setLoading(false);
    }
    
    fetchAllEntries();
  }, [user]);

  const processEntries = (entries) => {
    const total = entries.length;
    if (total === 0) return;

    // Mood Frequency
    const counts = {};
    const trends = {};

    entries.forEach(e => {
      // counting moods
      counts[e.mood] = (counts[e.mood] || 0) + 1;
      
      // trend by date
      const dateStr = format(parseISO(e.created_at), 'MMM dd');
      trends[dateStr] = (trends[dateStr] || 0) + 1;
    });

    let maxCount = 0;
    let frequent = null;
    const moodData = [];
    
    Object.keys(counts).forEach(m => {
      if (counts[m] > maxCount) {
        maxCount = counts[m];
        frequent = m;
      }
      moodData.push({ name: m, value: counts[m] });
    });

    const trendData = Object.keys(trends).map(k => ({ date: k, count: trends[k] }));

    setStats({ total, mostFrequent: frequent, moodData, trendData });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (stats.total === 0) {
    return (
      <div className="text-center py-16 card bg-white/50 border-dashed border-2 border-slate-200">
        <p className="text-slate-500 text-lg mb-4">Not enough data yet. Add some entries to see insights!</p>
      </div>
    );
  }

  const frequentEmoji = moods.find(m => m.label === stats.mostFrequent)?.emoji;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">Your Insights</h1>
        <p className="text-slate-500 mt-1">Understanding your mood patterns</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card bg-gradient-to-br from-primary/10 to-transparent border-primary/20 flex flex-col items-center justify-center py-10">
          <span className="text-sm font-semibold text-primary mb-2 uppercase tracking-wider">Total Entries</span>
          <span className="text-6xl font-bold text-slate-800">{stats.total}</span>
        </div>
        
        <div className="card bg-gradient-to-bl from-accent/20 to-transparent border-accent/20 flex flex-col items-center justify-center py-10">
          <span className="text-sm font-semibold text-accent mb-2 uppercase tracking-wider">Most Frequent Mood</span>
          <div className="flex items-center gap-3">
            <span className="text-6xl">{frequentEmoji}</span>
            <span className="text-2xl font-semibold text-slate-700">{stats.mostFrequent}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="font-semibold text-slate-800 mb-6">Mood Distribution</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie 
                  data={stats.moodData} 
                  cx="50%" 
                  cy="50%" 
                  innerRadius={60} 
                  outerRadius={80} 
                  paddingAngle={5} 
                  dataKey="value"
                >
                  {stats.moodData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={MOOD_COLORS[entry.name] || '#CBD5E1'} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: '#334155', fontWeight: 600 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-slate-800 mb-6">Entries Over Time</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} allowDecimals={false} />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="count" fill="#CDB4DB" radius={[4, 4, 0, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
