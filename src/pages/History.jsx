import { useEffect, useState, useMemo } from 'react';
import { supabase } from '../services/supabase';
import { deleteFirebaseFileByUrl } from '../services/firebase';
import { useAuth } from '../components/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Edit2, Trash2, LayoutList, AlignLeft } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import FilterBar from '../components/FilterBar';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';

const moods = [
  { emoji: '😊', label: 'Happy' },
  { emoji: '😐', label: 'Neutral' },
  { emoji: '😔', label: 'Sad' },
  { emoji: '😡', label: 'Angry' },
  { emoji: '😴', label: 'Tired' },
];

export default function History() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [filters, setFilters] = useState({ search: '', mood: null });
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'timeline'
  
  const [entryToDelete, setEntryToDelete] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchEntries();
  }, [user]);

  async function fetchEntries() {
    setLoading(true);
    const { data, error } = await supabase
      .from('entries')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
      
    if (!error && data) {
      setEntries(data);
    } else {
      toast.error('Failed to fetch entries.');
    }
    setLoading(false);
  }

  const confirmDelete = (entry) => {
    setEntryToDelete(entry);
    setIsModalOpen(true);
  };

  const executeDelete = async () => {
    if (!entryToDelete) return;
    setIsModalOpen(false);
    const toastId = toast.loading('Deleting entry...');

    try {
      const { error } = await supabase.from('entries').delete().eq('id', entryToDelete.id).eq('user_id', user.id);
      if (error) throw error;

      if (entryToDelete.image_url) await deleteFirebaseFileByUrl(entryToDelete.image_url);
      if (entryToDelete.audio_url) await deleteFirebaseFileByUrl(entryToDelete.audio_url);

      setEntries(prev => prev.filter(e => e.id !== entryToDelete.id));
      toast.success('Entry deleted!', { id: toastId });
    } catch (err) {
      toast.error('Failed to delete entry.', { id: toastId });
    } finally {
      setEntryToDelete(null);
    }
  };

  const filteredEntries = useMemo(() => {
    return entries.filter(e => {
      const matchMood = filters.mood ? e.mood === filters.mood : true;
      const matchSearch = filters.search 
        ? (e.content || '').toLowerCase().includes(filters.search.toLowerCase()) 
        : true;
      return matchMood && matchSearch;
    });
  }, [entries, filters]);

  // Grouping for Timeline
  const timelineGroups = useMemo(() => {
    const groups = {};
    filteredEntries.forEach(entry => {
      const monthYear = format(parseISO(entry.created_at), 'MMMM yyyy');
      if (!groups[monthYear]) groups[monthYear] = [];
      groups[monthYear].push(entry);
    });
    return groups;
  }, [filteredEntries]);

  // Sub-component: Entry Card
  const EntryCard = ({ entry, index, timelineView = false }) => {
    const moodObj = moods.find(m => m.label === entry.mood);
    const dateObj = parseISO(entry.created_at);
    
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ delay: Math.min(index * 0.05, 0.4) }}
        className={`card flex flex-col group bg-white/80 backdrop-blur hover:bg-white hover:shadow-lg transition-all ${timelineView ? 'ml-6 relative border-l-4 border-l-primary/50' : ''}`}
      >
        {timelineView && (
          <div className="absolute -left-[45px] top-6 w-5 h-5 bg-primary rounded-full border-4 border-white shadow-sm" />
        )}
        
        <div className="flex items-center gap-3 mb-4">
          <span className="text-4xl p-1 drop-shadow-sm pointer-events-none" title={entry.mood}>
            {moodObj ? moodObj.emoji : '📝'}
          </span>
          <div>
            <h3 className="font-bold text-slate-800">{format(dateObj, 'EEE, MMM do')}</h3>
            <p className="text-xs font-medium text-slate-400">{format(dateObj, 'h:mm a')}</p>
          </div>
        </div>
        
        {entry.image_url && (
          <div className="mb-4 -mx-2 -mt-2">
            <img src={entry.image_url} alt="Journal" className="w-full h-48 object-cover rounded-2xl shadow-sm" />
          </div>
        )}
        
        {entry.audio_url && (
          <div className="mb-4">
            <audio src={entry.audio_url} controls className="w-full h-10 round-full opacity-80 hover:opacity-100 transition-opacity" />
          </div>
        )}
        
        <p className="text-slate-600 text-sm flex-1 whitespace-pre-wrap leading-relaxed">
          {entry.content || <span className="italic text-slate-400">Audio/Visual entry</span>}
        </p>
        
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            {entry.mood}
          </span>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => navigate(`/edit/${entry.id}`)} className="p-2 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-colors" title="Edit Entry">
              <Edit2 className="w-4 h-4" />
            </button>
            <button onClick={() => confirmDelete(entry)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors" title="Delete Entry">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-8 pb-12">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between mt-4 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800">Your Journal</h1>
          <p className="text-slate-500 mt-1 font-medium">Reflect on your history</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-100/80 p-1 rounded-2xl backdrop-blur">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-white text-primary shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              title="Grid View"
            >
              <LayoutList className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setViewMode('timeline')}
              className={`p-2 rounded-xl transition-all ${viewMode === 'timeline' ? 'bg-white text-primary shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              title="Timeline View"
            >
              <AlignLeft className="w-5 h-5" />
            </button>
          </div>
          <Link to="/add" className="btn-primary text-sm shadow-sm">
            New Entry
          </Link>
        </div>
      </header>

      <FilterBar onFilterChange={setFilters} />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="card h-48 animate-pulse bg-white/40 border-dashed" />
          ))}
        </div>
      ) : filteredEntries.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-20 px-4 card bg-white/50 backdrop-blur border-none shadow-sm text-center">
          <div className="text-6xl mb-6">🌸</div>
          <h3 className="text-xl font-bold text-slate-700 mb-2">No entries matched</h3>
          <p className="text-slate-500 mb-6 max-w-sm">Start your journey today or try clearing your search filters to see past memories.</p>
          <Link to="/add" className="btn-outline">Clear Mind, Write Journal</Link>
        </motion.div>
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence>
                {filteredEntries.map((entry, index) => (
                  <EntryCard key={entry.id} entry={entry} index={index} />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto pl-4 border-l-2 border-slate-200">
              <AnimatePresence>
                {Object.keys(timelineGroups).map(monthYear => (
                  <div key={monthYear} className="mb-12 relative">
                    <div className="absolute -left-[53px] top-0 bg-white border border-slate-200 text-slate-600 text-xs font-bold px-3 py-1 rounded-full shadow-sm whitespace-nowrap z-10">
                      {monthYear}
                    </div>
                    <div className="space-y-8 pt-10">
                      {timelineGroups[monthYear].map((entry, index) => (
                        <EntryCard key={entry.id} entry={entry} index={index} timelineView={true} />
                      ))}
                    </div>
                  </div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </>
      )}

      {/* Confirmation Modal Render */}
      <ConfirmModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={executeDelete}
        title="Delete Entry"
        message="Are you sure you want to delete this journal entry? This action cannot be undone."
      />
    </div>
  );
}
