import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { supabase } from '../services/supabase';
import { storage } from '../services/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { useAuth } from '../components/AuthContext';
import { ImagePlus, X, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { MOOD_THEMES } from '../utils/theme';
import AudioRecorder from '../components/AudioRecorder';

const moods = [
  { emoji: '😊', label: 'Happy' },
  { emoji: '😐', label: 'Neutral' },
  { emoji: '😔', label: 'Sad' },
  { emoji: '😡', label: 'Angry' },
  { emoji: '😴', label: 'Tired' },
];

export default function AddEntry() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  
  const initialMood = searchParams.get('mood') || 'Happy';
  
  const [mood, setMood] = useState(initialMood);
  const [content, setContent] = useState('');
  
  const [file, setFile] = useState(null);
  const [previewURL, setPreviewURL] = useState(null);
  
  const [audioData, setAudioData] = useState(null); // { blob: Blob, url: string }
  const [existingAudioUrl, setExistingAudioUrl] = useState(null); // String of existing remote audio
  
  const [saving, setSaving] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Dynamic Theme
  const theme = MOOD_THEMES[mood] || MOOD_THEMES['Happy'];

  useEffect(() => {
    // Dynamic body transition background based on mood
    document.body.className = `flex flex-col min-h-screen antialiased font-sans text-slate-800 transition-colors duration-1000 bg-gradient-to-br ${theme.gradient}`;
    
    return () => {
      document.body.className = "flex flex-col min-h-screen antialiased font-sans text-slate-800 bg-background";
    }
  }, [theme]);

  useEffect(() => {
    async function fetchExistingEntry() {
      if (!id) {
        setLoadingInitial(false);
        return;
      }
      
      try {
        const { data, error } = await supabase
          .from('entries')
          .select('*')
          .eq('id', id)
          .eq('user_id', user.id)
          .single();
          
        if (error) throw error;
        
        if (data) {
          setMood(data.mood);
          setContent(data.content || '');
          if (data.image_url) setPreviewURL(data.image_url);
          if (data.audio_url) setExistingAudioUrl(data.audio_url);
        }
      } catch (err) {
        toast.error("Failed to load the entry for editing.");
        navigate('/history');
      } finally {
        setLoadingInitial(false);
      }
    }
    fetchExistingEntry();
  }, [id, user, navigate]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setPreviewURL(URL.createObjectURL(selected));
    }
  };

  const removeFile = () => {
    setFile(null);
    if (previewURL && previewURL.startsWith('blob:')) {
      URL.revokeObjectURL(previewURL);
    }
    setPreviewURL(null); 
  };

  const uploadFileToFirebase = async (fileObj, folderName) => {
    if (!fileObj) return null;
    let fileExtension = fileObj.name ? fileObj.name.split('.').pop() : 'webm';
    if (!fileObj.name && folderName === 'voice_memos') fileExtension = 'webm';

    const filename = `${user.id}/${Date.now()}-upload.${fileExtension}`;
    const storageRef = ref(storage, `${folderName}/${filename}`);
    const snapshot = await uploadBytesResumable(storageRef, fileObj);
    return getDownloadURL(snapshot.ref);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const toastId = toast.loading(id ? 'Updating entry...' : 'Saving entry...');

    try {
      let final_image_url = previewURL; 
      if (file) {
        final_image_url = await uploadFileToFirebase(file, 'journal_images');
      } else if (!previewURL) {
        final_image_url = null; 
      }

      let final_audio_url = existingAudioUrl;
      // If there's new audio (Blob recorded locally) we upload it
      if (audioData && audioData.blob) {
        final_audio_url = await uploadFileToFirebase(audioData.blob, 'voice_memos');
      } else if (!audioData && !existingAudioUrl) {
         // Means neither new audio recorded nor existing kept
         final_audio_url = null;
      }

      // If user deletes existing audio, existingAudioUrl is nulled out or audioData sent null payload
      if (!audioData && !existingAudioUrl) {
        final_audio_url = null;
      }

      const entryPayload = { 
        user_id: user.id, 
        mood, 
        content, 
        image_url: final_image_url,
        audio_url: final_audio_url
      };

      if (id) {
        const { error: dbError } = await supabase.from('entries').update(entryPayload).eq('id', id).eq('user_id', user.id);
        if (dbError) throw dbError;
        toast.success('Entry updated successfully!', { id: toastId });
      } else {
        const { error: dbError } = await supabase.from('entries').insert([entryPayload]);
        if (dbError) throw dbError;
        toast.success('Entry saved successfully!', { id: toastId });
      }

      navigate('/history');
    } catch (err) {
      toast.error(err.message || 'Failed to save entry', { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  const currentAudioUrlToPlay = audioData ? audioData.url : existingAudioUrl;

  const onAudioChange = (data) => {
    setAudioData(data);
    if (!data) {
      setExistingAudioUrl(null); // User intentionally deleted audio
    }
  };

  if (loadingInitial) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div 
        key="add-entry"
        initial={{ opacity: 0, y: 10 }} 
        animate={{ opacity: 1, y: 0 }} 
        exit={{ opacity: 0, scale: 0.95 }}
        className="max-w-2xl mx-auto pb-20"
      >
        <div className={`card border-t-8 shadow-lg backdrop-blur-xl bg-white/70 transition-colors duration-500 ${theme.border}`}>
          <h1 className="text-2xl font-bold text-slate-800 mb-6">
            {id ? 'Refining your entry' : 'How was your day?'}
          </h1>
          
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Mood Selector */}
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-3 uppercase tracking-wider">Mood</label>
              <div className="flex flex-wrap gap-3">
                {moods.map(m => (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() => setMood(m.label)}
                    className={`flex flex-col items-center p-4 rounded-3xl border-2 transition-all duration-300 ${
                      mood === m.label 
                      ? `${theme.bg} border-transparent scale-110 shadow-md ring-4 ring-white/50 z-10` 
                      : 'border-white/50 bg-white/40 hover:bg-white/80 hover:border-white'
                    }`}
                  >
                    <span className="text-3xl sm:text-4xl mb-1 drop-shadow-sm">{m.emoji}</span>
                    <span className={`text-xs font-bold ${mood === m.label ? 'text-slate-800' : 'text-slate-500'}`}>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Voice Memo */}
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-3 uppercase tracking-wider">Voice Memo</label>
              <AudioRecorder audioUrl={currentAudioUrlToPlay} onAudioChange={onAudioChange} />
            </div>

            {/* Content Body */}
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-3 uppercase tracking-wider">Thoughts</label>
              <textarea
                className="input-field min-h-[160px] resize-y bg-white/60 focus:bg-white shadow-inner"
                placeholder="Let it out. You can also just rely on voice if you prefer."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>

            {/* Image Upload */}
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-3 uppercase tracking-wider">Photo</label>
              {previewURL ? (
                <div className="relative inline-block group">
                  <img src={previewURL} alt="Preview" className="h-40 w-auto rounded-2xl object-cover border-2 border-white shadow-md transition-transform group-hover:scale-[1.02]" />
                  <button
                    type="button"
                    onClick={removeFile}
                    className="absolute -top-3 -right-3 bg-red-500 rounded-full p-1.5 shadow-lg text-white hover:bg-red-600 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="flex items-center justify-center w-full px-6 py-8 border-2 border-dashed border-slate-300/60 bg-white/30 rounded-3xl cursor-pointer hover:bg-white/60 hover:border-slate-400 transition-all">
                  <div className="flex flex-col items-center gap-3 text-slate-500">
                    <div className="p-3 bg-white rounded-full shadow-sm"><ImagePlus className="w-6 h-6 text-slate-400" /></div>
                    <span className="text-sm font-semibold">Drop an image here</span>
                  </div>
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                </label>
              )}
            </div>

            <div className="pt-6 flex justify-end gap-3 border-t border-slate-200/50">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="btn-outline !py-3 !px-6 bg-white/50 border-transparent hover:border-slate-300 hover:bg-white"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary !py-3 !px-8 flex items-center justify-center min-w-[140px] shadow-lg shadow-primary/20 hover:shadow-primary/40"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : (id ? 'Update Entry' : 'Save Entry')}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
