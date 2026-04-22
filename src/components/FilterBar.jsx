import { Search } from 'lucide-react';
import { useDebounce } from '../hooks/useDebounce';
import { useState, useEffect } from 'react';

const moods = [
  { emoji: '😊', label: 'Happy' },
  { emoji: '😐', label: 'Neutral' },
  { emoji: '😔', label: 'Sad' },
  { emoji: '😡', label: 'Angry' },
  { emoji: '😴', label: 'Tired' },
];

export default function FilterBar({ onFilterChange }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMood, setSelectedMood] = useState(null);
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  useEffect(() => {
    onFilterChange({ search: debouncedSearch, mood: selectedMood });
  }, [debouncedSearch, selectedMood]);

  return (
    <div className="flex flex-col md:flex-row gap-4 items-center bg-white/70 backdrop-blur-md p-4 rounded-3xl border border-white shadow-sm mb-8">
      
      {/* Search Input */}
      <div className="relative flex-1 w-full">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
        <input 
          type="text" 
          placeholder="Search your journal..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-white/50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/50 transition-shadow text-slate-700"
        />
      </div>

      {/* Mood Filters */}
      <div className="flex gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 hide-scrollbar">
        <button 
          onClick={() => setSelectedMood(null)}
          className={`px-4 py-2 rounded-xl whitespace-nowrap font-medium text-sm transition-all ${
            selectedMood === null 
            ? 'bg-slate-800 text-white shadow-md' 
            : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-100'
          }`}
        >
          All
        </button>
        {moods.map(m => (
          <button
            key={m.label}
            onClick={() => setSelectedMood(m.label)}
            className={`px-4 py-2 rounded-xl whitespace-nowrap font-medium text-sm transition-all flex items-center gap-2 border ${
              selectedMood === m.label 
              ? 'bg-primary/10 border-primary text-primary shadow-sm' 
              : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-100'
            }`}
          >
            <span>{m.emoji}</span>
            <span className="hidden sm:inline">{m.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
