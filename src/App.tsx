import React, { useState, useEffect } from 'react';
import { 
  Zap, 
  Plus, 
  ExternalLink, 
  Video, 
  FileText, 
  Music, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  RefreshCcw,
  ArrowRight,
  Mic,
  MicOff,
  Twitter,
  Facebook,
  Link,
  Share2,
  History,
  Sparkles,
  X,
  Play,
  Download,
  Flame,
  Cpu,
  Briefcase,
  TrendingUp,
  Search,
  ChevronDown,
  Scissors,
  GripVertical,
  Trash2,
  Save,
  Clock,
  LogOut,
  LogIn,
  User as UserIcon,
  Image as ImageIcon,
  Upload,
  ImagePlus,
  Award,
  Palette,
  Minus,
  Volume2,
  Pause,
  Activity,
  Send
} from 'lucide-react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { auth, googleProvider, signInWithPopup, signOut, onAuthStateChanged, User } from './lib/firebase';

interface Project {
  id: string;
  articleUrl: string;
  inputMode?: string;
  summaryText: string | null;
  audioUrl: string | null;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  errorMessage: string | null;
  videoDownloadUrl: string | null;
  duration: number | null;
  createdAt: string;
}

interface Clip {
  id: string;
  text: string;
  duration: number;
  trimStart: number;
  trimEnd: number;
  speed: number;
}

// --- Sub-components for Video Editor ---
function VideoEditor({ project, onClose, onSave }: { project: Project, onClose: () => void, onSave: () => void }) {
  const [clips, setClips] = useState<Clip[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const getEditorToken = async () => {
    if (auth.currentUser) {
      return await auth.currentUser.getIdToken();
    }
    return null;
  };

  useEffect(() => {
    if (project.summaryText) {
      // Split summary text into "clips" based on sentences or line breaks
      const sentences = project.summaryText.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 0);
      const initialClips = sentences.map((s, i) => ({
        id: `clip-${i}-${Date.now()}`,
        text: s.trim(),
        duration: Math.max(3, Math.min(10, s.length / 15)), // Mock duration based on text length
        trimStart: 0,
        trimEnd: 0,
        speed: 1.0
      }));
      setClips(initialClips);
    }
  }, [project]);

  const handleDragStart = (index: number) => setDraggedIndex(index);
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    
    const newClips = [...clips];
    const draggedClip = newClips[draggedIndex];
    newClips.splice(draggedIndex, 1);
    newClips.splice(index, 0, draggedClip);
    setClips(newClips);
    setDraggedIndex(index);
  };

  const handleAddClip = () => {
    const newClip: Clip = {
      id: `clip-new-${Date.now()}`,
      text: "New viral hook...",
      duration: 5,
      trimStart: 0,
      trimEnd: 0,
      speed: 1.0
    };
    setClips([...clips, newClip]);
  };

  const handleUpdateClip = (id: string, updates: Partial<Clip>) => {
    setClips(clips.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const handleDeleteClip = (id: string) => {
    setClips(clips.filter(c => c.id !== id));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const token = await getEditorToken();
      const newSummary = clips.map(c => c.text).join(' ');
      const totalDuration = clips.reduce((acc, c) => acc + (c.duration - c.trimStart - c.trimEnd), 0);
      
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const res = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ 
          summaryText: newSummary,
          duration: Math.round(totalDuration)
        }),
      });
      if (res.ok) {
        onSave();
      }
    } catch (err) {
      console.error('Failed to save edits');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 bg-zinc-950/90 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="w-full max-w-5xl h-full max-h-[85vh] bg-zinc-900 rounded-[2.5rem] border border-zinc-800 shadow-2xl overflow-hidden flex flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Side: Video Preview */}
        <div className="flex-1 bg-black relative flex flex-col min-h-0 md:h-auto overflow-hidden">
          <div className="p-4 md:p-6 border-b border-zinc-800/50 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-brand/10 hidden sm:block">
                <Scissors className="w-5 h-5 text-brand" />
              </div>
              <h2 className="font-bold text-base md:text-lg">Timeline Editor</h2>
            </div>
            <button 
              onClick={onClose}
              className="p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          </div>
          
          <div className="flex-1 flex items-center justify-center p-4 md:p-8 min-h-0">
            <div className="relative w-full max-w-sm aspect-[9/16] bg-zinc-950 rounded-2xl overflow-hidden shadow-2xl border border-zinc-800 max-h-full">
              <video 
                src={project.videoDownloadUrl || undefined} 
                className="w-full h-full object-contain"
                controls
              />
            </div>
          </div>

          <div className="p-4 md:p-6 bg-zinc-900/50 border-t border-zinc-800/50 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Total Duration</span>
              <span className="text-sm font-mono text-zinc-300">
                {clips.reduce((acc, c) => acc + (c.duration - c.trimStart - c.trimEnd), 0).toFixed(1)}s
              </span>
            </div>
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-brand w-3/4 shadow-[0_0_10px_rgba(0,255,255,0.3)]" />
            </div>
          </div>
        </div>

        {/* Right Side: Timeline controls */}
        <div className="w-full md:w-[400px] h-[50vh] md:h-auto bg-zinc-900 border-t md:border-t-0 md:border-l border-zinc-800 flex flex-col">
          <div className="p-6 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Clip Management</span>
            <button 
              onClick={handleAddClip}
              className="text-xs font-bold text-brand hover:brightness-110 transition-all flex items-center gap-1.5"
            >
              <Plus className="w-3 h-3" />
              Add Clip
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {clips.map((clip, index) => (
              <motion.div
                key={clip.id}
                layout
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={() => setDraggedIndex(null)}
                className={`group relative p-4 rounded-2xl border bg-zinc-950/50 transition-all ${
                  draggedIndex === index ? 'opacity-50 scale-95 border-brand' : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="cursor-grab active:cursor-grabbing p-1 -ml-1 text-zinc-600 group-hover:text-zinc-400 transition-colors">
                    <GripVertical className="w-4 h-4" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase">Clip {index + 1}</span>
                        <div className="flex items-center gap-1 text-[10px] text-zinc-600 bg-zinc-900 px-1.5 py-0.5 rounded-md">
                          <Clock className="w-3 h-3" />
                          {clip.duration.toFixed(1)}s
                          { (clip.trimStart > 0 || clip.trimEnd > 0) && (
                            <span className="ml-1 text-brand/80">
                              (Act: {(clip.duration - clip.trimStart - clip.trimEnd).toFixed(1)}s)
                            </span>
                          )}
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteClip(clip.id)}
                        className="p-1 px-1.5 rounded-lg text-zinc-600 hover:text-rose-500 hover:bg-rose-500/10 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      value={clip.text}
                      onChange={(e) => handleUpdateClip(clip.id, { text: e.target.value })}
                      className="w-full bg-transparent border-none outline-none text-xs text-zinc-300 resize-none font-medium leading-relaxed custom-scrollbar focus:text-white"
                      rows={2}
                    />

                    <div className="pt-2 border-t border-zinc-800/50 flex flex-col gap-3">
                      <div className="flex items-center gap-4">
                        <div className="flex-1 flex items-center gap-3">
                          <div className="text-[10px] font-bold text-zinc-600 uppercase min-w-[32px]">Dur</div>
                          <input 
                            type="range"
                            min="1"
                            max="30"
                            step="0.5"
                            value={clip.duration}
                            onChange={(e) => handleUpdateClip(clip.id, { duration: parseFloat(e.target.value) })}
                            className="flex-1 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-brand"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 min-w-[64px] justify-end">
                          <input 
                            type="number"
                            min="1"
                            max="60"
                            step="0.1"
                            value={clip.duration}
                            onChange={(e) => handleUpdateClip(clip.id, { duration: parseFloat(e.target.value) || 0 })}
                            className="w-12 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-0.5 text-[10px] font-mono text-zinc-300 focus:outline-none focus:border-brand"
                          />
                          <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-tight">s</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex-1 flex items-center gap-3">
                          <div className="text-[10px] font-bold text-zinc-600 uppercase min-w-[32px]">Spd</div>
                          <input 
                            type="range"
                            min="0.5"
                            max="2.0"
                            step="0.1"
                            value={clip.speed}
                            onChange={(e) => handleUpdateClip(clip.id, { speed: parseFloat(e.target.value) })}
                            className="flex-1 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-brand"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 min-w-[64px] justify-end">
                          <span className="text-[10px] font-mono text-zinc-300">{clip.speed.toFixed(1)}x</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">Trim Start</label>
                            <span className="text-[9px] font-mono text-zinc-400">{clip.trimStart.toFixed(1)}s</span>
                          </div>
                          <input 
                            type="range"
                            min="0"
                            max={Math.max(0, clip.duration - clip.trimEnd - 0.5)}
                            step="0.1"
                            value={clip.trimStart}
                            onChange={(e) => handleUpdateClip(clip.id, { trimStart: parseFloat(e.target.value) })}
                            className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">Trim End</label>
                            <span className="text-[9px] font-mono text-zinc-400">{clip.trimEnd.toFixed(1)}s</span>
                          </div>
                          <input 
                            type="range"
                            min="0"
                            max={Math.max(0, clip.duration - clip.trimStart - 0.5)}
                            step="0.1"
                            value={clip.trimEnd}
                            onChange={(e) => handleUpdateClip(clip.id, { trimEnd: parseFloat(e.target.value) })}
                            className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="p-6 border-t border-zinc-800 bg-zinc-950/50">
            <button 
              disabled={isSaving}
              onClick={handleSave}
              className="w-full py-4 rounded-2xl bg-brand text-zinc-950 font-black text-sm hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg flex items-center justify-center gap-3"
            >
              {isSaving ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Update Video Script</span>
                </>
              )}
            </button>
            <p className="text-[10px] text-center text-zinc-500 mt-4 font-medium italic">
              Saving will re-summarize your video content.
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function App() {
  const [url, setUrl] = useState('');
  const [inputMode, setInputMode] = useState<'link' | 'prompt'>('link');
  const [style, setStyle] = useState('Modern');
  const [music, setMusic] = useState('Trending');
  const [duration, setDuration] = useState('30');
  const [quality, setQuality] = useState('HD');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [customAudio, setCustomAudio] = useState<string | null>(null);
  const [audioMode, setAudioMode] = useState<'preset' | 'upload'>('preset');
  const [projects, setProjects] = useState<Project[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewData, setPreviewData] = useState<{ summary: string, audioUrl: string } | null>(null);
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [audioInstance, setAudioInstance] = useState<HTMLAudioElement | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [generationStep, setGenerationStep] = useState<number | null>(null);

  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  
  const [musicSearch, setMusicSearch] = useState('');
  const [isMusicOpen, setIsMusicOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Auth Modal State
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthProcessing, setIsAuthProcessing] = useState(false);

  useEffect(() => {
    // Mock user session on load
    const storedUser = localStorage.getItem('mockUser');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setIsAuthLoading(false);
  }, []);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail || !authPassword) {
      setAuthError('Email and password are required');
      return;
    }
    
    setIsAuthProcessing(true);
    setAuthError(null);
    try {
      // Simulate network request
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockUser = {
        uid: `mock-id-${Date.now()}`,
        email: authEmail,
        displayName: authEmail.split('@')[0],
        photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=${authEmail}`
      };
      
      setUser(mockUser as any);
      localStorage.setItem('mockUser', JSON.stringify(mockUser));
      setIsAuthModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setAuthError('Authentication failed.');
    } finally {
      setIsAuthProcessing(false);
    }
  };

  const handleGoogleAuth = async () => {
    setIsAuthProcessing(true);
    setAuthError(null);
    try {
      // Simulate network request
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const mockUser = {
        uid: `mock-google-${Date.now()}`,
        email: 'user@gmail.com',
        displayName: 'Google User',
        photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=google_user`
      };
      
      setUser(mockUser as any);
      localStorage.setItem('mockUser', JSON.stringify(mockUser));
      setIsAuthModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setAuthError('Google authentication failed.');
    } finally {
      setIsAuthProcessing(false);
    }
  };

  const [expandedCategory, setExpandedCategory] = useState<string | null>('Trending');

  const styleCategories = [
    {
      name: 'Trending',
      icon: Flame,
      styles: [
        { id: 'Viral', icon: Flame, desc: 'Hook & Hype', extended: 'Explosive entrance, big text hooks, and split-second retention hacks.' },
        { id: 'Pop', icon: TrendingUp, desc: 'Trendy & vibrant', extended: 'Pop-culture aesthetics, bright color splashes, and trending social overlays.' },
        { id: 'Gamer', icon: Music, desc: 'Neon & energy', extended: 'Cyberpunk aesthetics, glitch effects, and high-energy vibes.' },
      ]
    },
    {
      name: 'Cinematic',
      icon: Video,
      styles: [
        { id: 'Cinematic', icon: Video, desc: 'Epic & dramatic', extended: 'Cinematic color grading, slow pans, and dramatic transitions.' },
        { id: 'Modern', icon: Zap, desc: 'Fast-paced & bold', extended: 'Sleek typography, fast cuts, and high-contrast motion graphics.' },
        { id: 'Retro', icon: History, desc: '90s Vibe & Grain', extended: 'VHS textures, retro fonts, and nostalgic analog transitions.' },
        { id: 'Classic', icon: Award, desc: 'Timeless & Elegant', extended: 'Traditional layouts, balance of elements, and sophisticated color palettes.' },
      ]
    },
    {
      name: 'Informative',
      icon: Briefcase,
      styles: [
        { id: 'Documentary', icon: FileText, desc: 'Pro & informative', extended: 'Clear narration style and professional factual overlays.' },
        { id: 'Professional', icon: Briefcase, desc: 'Clean & Corporate', extended: 'Formal layout, corporate palette, and precise data visualization.' },
        { id: 'Minimal', icon: Minus, desc: 'Clean & Ultra-Simple', extended: 'Stripped-back aesthetics, essential-only elements, and vast negative space.' },
      ]
    },
    {
      name: 'Creative',
      icon: Sparkles,
      styles: [
        { id: 'Animated', icon: Sparkles, desc: 'Dynamic & fun', extended: 'Playful animations, vibrant icons, and bouncy transitions.' },
        { id: 'Cyber', icon: Cpu, desc: 'Tech & Future', extended: 'Glitchy overlays, data streams, and high-tech digital elements.' },
        { id: 'Abstract', icon: Palette, desc: 'Artistic & Unique', extended: 'Fluid shapes, conceptual visuals, and unconventional narrative flow.' },
      ]
    }
  ];

  const musicOptions = ['Trending', 'Lo-Fi', 'Upbeat', 'Suspense', 'No Music'];
  const filteredMusic = musicOptions.filter(m => m.toLowerCase().includes(musicSearch.toLowerCase()));

  const getToken = async () => {
    if (auth.currentUser) {
      return await auth.currentUser.getIdToken();
    }
    return null;
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      // Clean up common speech artifacts for URLs
      let cleaned = transcript.toLowerCase().replace(/\s/g, '');
      if (!cleaned.startsWith('http')) {
        cleaned = 'https://' + cleaned;
      }
      setUrl(cleaned);
    };

    recognition.start();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => setBackgroundImage(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit (10MB)
    if (file.size > 10 * 1024 * 1024) {
      setFormError("Audio file exceeds 10MB limit.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setCustomAudio(e.target?.result as string);
      setAudioMode('upload');
    };
    reader.readAsDataURL(file);
  };

  const toggleAudio = (project: Project) => {
    if (!project.audioUrl) return;

    if (playingAudio === project.id) {
      audioInstance?.pause();
      setPlayingAudio(null);
    } else {
      if (audioInstance) {
        audioInstance.pause();
      }
      const audio = new Audio(project.audioUrl);
      audio.onerror = () => {
        setFormError("Failed to load audio sample. Please try again later.");
        setPlayingAudio(null);
      };
      audio.onended = () => setPlayingAudio(null);
      audio.play();
      setAudioInstance(audio);
      setPlayingAudio(project.id);
    }
  };

  useEffect(() => {
    return () => {
      if (audioInstance) {
        audioInstance.pause();
        audioInstance.src = "";
      }
    };
  }, [audioInstance]);

  const togglePreviewAudio = () => {
    if (!previewData?.audioUrl) return;

    if (playingAudio === 'preview') {
      audioInstance?.pause();
      setPlayingAudio(null);
    } else {
      if (audioInstance) {
        audioInstance.pause();
      }
      const audio = new Audio(previewData.audioUrl);
      audio.onended = () => setPlayingAudio(null);
      audio.play();
      setAudioInstance(audio);
      setPlayingAudio('preview');
    }
  };

  const handlePreview = async () => {
    if (!url) {
      setFormError('Please provide a valid article URL to preview.');
      return;
    }

    setIsPreviewing(true);
    setFormError(null);
    setPreviewData(null);

    try {
      const token = await getToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch('/api/preview', {
        method: 'POST',
        headers,
        body: JSON.stringify({ articleUrl: url, inputMode }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Preview failed');

      setPreviewData(data);
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleShare = (project: Project, platform: 'twitter' | 'facebook' | 'web') => {
    const shareUrl = project.videoDownloadUrl || project.articleUrl;
    const text = `Check out this AI-generated video from AutoViral AI: ${project.summaryText?.substring(0, 50) || 'Viral news update'}...`;

    if (platform === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`, '_blank');
    } else if (platform === 'facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank');
    } else if (platform === 'web') {
      if (navigator.share) {
        navigator.share({
          title: 'AutoViral AI Video',
          text: text,
          url: shareUrl,
        }).catch(() => {});
      } else {
        navigator.clipboard.writeText(shareUrl);
        alert('Link copied to clipboard!');
      }
    }
  };

  const fetchProjects = async () => {
    try {
      const token = await getToken();
      const headers: Record<string, string> = {
        'Accept': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch('/api/projects', { headers });
      
      const contentType = res.headers.get('content-type');
      if (!res.ok) {
        if (contentType && contentType.includes('application/json')) {
          const errorData = await res.json();
          throw new Error(errorData.error || `Server error: ${res.status}`);
        }
        throw new Error(`Server error: ${res.status} (Non-JSON response)`);
      }

      if (contentType && contentType.includes('application/json')) {
        const data = await res.json();
        setProjects(data);
      } else {
        throw new Error('Received non-JSON response from API');
      }
    } catch (err: any) {
      console.error('Failed to fetch projects:', err.message);
    }
  };

  useEffect(() => {
    if (!isAuthLoading) {
      fetchProjects();
      const interval = setInterval(fetchProjects, 15000);
      return () => clearInterval(interval);
    }
  }, [isAuthLoading, user]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) {
      setFormError('Please provide a valid article URL to continue.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    setGenerationStep(0);

    const steps = [0, 1, 2, 3];
    const stepInterval = setInterval(() => {
      setGenerationStep(prev => (prev !== null && prev < 3) ? prev + 1 : prev);
    }, 5000);

    const MAX_RETRIES = 3;
    const INITIAL_DELAY = 1500;

    const makeRequest = async (attempt: number = 0): Promise<void> => {
      try {
        const token = await getToken();
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers,
          body: JSON.stringify({ 
            articleUrl: url,
            inputMode,
            style,
            music,
            duration: parseInt(duration),
            quality,
            aspectRatio,
            backgroundImage,
            customAudioUrl: audioMode === 'upload' ? customAudio : null
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok) {
          setUrl('');
          fetchProjects();
        } else {
          // Specific handling for common status codes
          if (res.status === 400) {
            throw new Error(`Submission Error: ${data.error || 'Invalid request details.'}`);
          }
          if (res.status === 401) {
            throw new Error('Authentication Error: Please sign in to generate videos.');
          }
          if (res.status === 403) {
            throw new Error('Permission Error: You do not have access to this action.');
          }

          // Retry on server errors (5xx)
          if (res.status >= 500 && attempt < MAX_RETRIES) {
            const delay = INITIAL_DELAY * Math.pow(2, attempt);
            console.warn(`Server busy (${res.status}). Retrying attempt ${attempt + 1}/${MAX_RETRIES} in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            return makeRequest(attempt + 1);
          }
          
          throw new Error(data.error || `Server communication failed (Status: ${res.status})`);
        }
      } catch (err: any) {
        // Retry on network errors
        if (err.name === 'TypeError' && attempt < MAX_RETRIES) { // Likely fetch network error
          const delay = INITIAL_DELAY * Math.pow(2, attempt);
          console.warn(`Connection lost. Retrying attempt ${attempt + 1}/${MAX_RETRIES} in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          return makeRequest(attempt + 1);
        }
        
        console.error('Submission failed:', err.message);
        setFormError(err.message);
      }
    };

    try {
      await makeRequest();
    } finally {
      setIsSubmitting(false);
      setGenerationStep(null);
      clearInterval(stepInterval);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-brand/30">
      {/* Header code ... */}
      <header className="border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-brand/10 border border-brand/20">
              <Zap className="w-5 h-5 text-brand" />
            </div>
            <span className="font-bold text-xl tracking-tight">AutoViral<span className="text-brand">AI</span></span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
            <a href="#" className="hover:text-brand transition-colors">Dashboard</a>
            <a href="#" className="hover:text-brand transition-colors">Tutorial</a>
            <a href="#" className="hover:text-brand transition-colors">Pricing</a>
          </nav>
          <div className="flex items-center gap-4">
            {isAuthLoading ? (
               <Loader2 className="w-5 h-5 animate-spin text-zinc-500" />
            ) : user ? (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  {user.photoURL ? (
                    <img src={user.photoURL || undefined} alt={user.displayName || 'User'} className="w-8 h-8 rounded-full border border-zinc-800" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
                      <UserIcon className="w-4 h-4 text-zinc-400" />
                    </div>
                  )}
                  <span className="hidden md:block text-sm font-medium text-zinc-300">{user.displayName?.split(' ')[0]}</span>
                </div>
                <button 
                  onClick={() => {
                    localStorage.removeItem('mockUser');
                    setUser(null);
                  }}
                  className="p-2 rounded-xl text-zinc-500 hover:text-rose-500 hover:bg-rose-500/10 transition-all"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setIsAuthModalOpen(true)}
                className="px-4 py-2 md:px-6 rounded-full bg-brand text-zinc-950 font-bold text-xs md:text-sm hover:scale-105 transition-transform active:scale-95 shadow-[0_0_20px_rgba(0,255,255,0.3)] flex items-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">Sign In</span>
                <span className="sm:hidden">Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-12 gap-12">
          {/* Left Column: Input and Controls */}
          <div className="lg:col-span-7 space-y-12">
            <div className="relative">
              <div className="absolute -top-12 -left-12 w-64 h-64 bg-brand/10 rounded-full blur-[100px] pointer-events-none" />
              <div className="absolute -bottom-12 -right-12 w-64 h-64 bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" />
              
              <div className="relative">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-[0.2em] text-brand mb-6"
                >
                  <Sparkles className="w-3 h-3" />
                  AI Production Suite
                </motion.div>
                
                <motion.h1 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-4xl sm:text-5xl md:text-7xl font-black mb-8 tracking-tighter leading-tight"
                >
                  Create <br className="hidden sm:block" />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand to-cyan-400">Viral Assets.</span>
                </motion.h1>

                <form onSubmit={handleGenerate} className="space-y-6 sm:space-y-8">
                  <div className="flex bg-zinc-900/80 p-1 rounded-2xl w-fit border border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setInputMode('link')}
                      className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${inputMode === 'link' ? 'bg-zinc-800 text-brand shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      Link Berita
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputMode('prompt')}
                      className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${inputMode === 'prompt' ? 'bg-zinc-800 text-brand shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      Ide Kreatif
                    </button>
                  </div>

                  <div className="group relative">
                    <div className="absolute -inset-[1px] bg-gradient-to-r from-brand/50 to-cyan-500/50 rounded-3xl blur-[2px] group-focus-within:blur-[4px] transition-all opacity-75 group-focus-within:opacity-100" />
                    <div className="relative flex p-1.5 rounded-[1.75rem] bg-zinc-950 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.1)] transition-all">
                      <div className="pl-3 sm:pl-4 flex items-center hidden sm:flex">
                        {inputMode === 'link' ? <Link className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-500/50" /> : <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-500/50" />}
                      </div>
                      {inputMode === 'link' ? (
                        <input
                          type="url"
                          required
                          placeholder="Masukkan URL berita / artikel..."
                          className="flex-1 bg-transparent border-none outline-none px-4 py-3 sm:py-4 pr-16 sm:pr-20 text-zinc-100 text-sm sm:text-lg placeholder:text-zinc-700 font-medium min-w-0"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                        />
                      ) : (
                        <textarea
                          required
                          placeholder="Ketik ide video singkat kamu di sini..."
                          className="flex-1 bg-transparent border-none outline-none px-4 py-3 sm:py-4 pr-16 sm:pr-20 text-zinc-100 text-sm sm:text-lg placeholder:text-zinc-700 font-medium min-w-0 resize-none h-auto min-h-[56px] bg-transparent"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                          rows={3}
                        />
                      )}
                      <button
                        type="submit"
                        disabled={isSubmitting || isPreviewing}
                        className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 sm:p-3 rounded-xl transition-all shrink-0 bg-cyan-500 text-black hover:bg-cyan-400 shadow-[0_0_10px_#06b6d4] disabled:opacity-50`}
                      >
                        <Send className="w-5 h-5 sm:w-6 sm:h-6 -ml-0.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest pl-1">Duration</label>
                      <select 
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        className="w-full bg-zinc-900/50 border border-zinc-800/50 rounded-2xl px-4 py-3 text-sm font-bold text-zinc-300 outline-none hover:border-brand/40 transition-all cursor-pointer appearance-none"
                      >
                        <option value="15">15s</option>
                        <option value="30">30s</option>
                        <option value="60">60s</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest pl-1">Style</label>
                      <select 
                        value={style}
                        onChange={(e) => setStyle(e.target.value)}
                        className="w-full bg-zinc-900/50 border border-zinc-800/50 rounded-2xl px-4 py-3 text-sm font-bold text-zinc-300 outline-none hover:border-brand/40 transition-all cursor-pointer appearance-none"
                      >
                        <option value="Modern">Modern</option>
                        <option value="Viral">Viral</option>
                        <option value="Cinematic">Cinematic</option>
                        <option value="Gamer">Gamer</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest pl-1">Ratio</label>
                       <select 
                        value={aspectRatio}
                        onChange={(e) => setAspectRatio(e.target.value)}
                        className="w-full bg-zinc-900/50 border border-zinc-800/50 rounded-2xl px-4 py-3 text-sm font-bold text-zinc-300 outline-none hover:border-brand/40 transition-all cursor-pointer appearance-none"
                      >
                        <option value="9:16">9:16</option>
                        <option value="16:9">16:9</option>
                        <option value="1:1">1:1</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest pl-1">Quality</label>
                       <select 
                        value={quality}
                        onChange={(e) => setQuality(e.target.value)}
                        className="w-full bg-zinc-900/50 border border-zinc-800/50 rounded-2xl px-4 py-3 text-sm font-bold text-zinc-300 outline-none hover:border-brand/40 transition-all cursor-pointer appearance-none"
                      >
                        <option value="HD">1080p</option>
                        <option value="4K">4K</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button 
                      type="button"
                      onClick={handlePreview}
                      disabled={isPreviewing || isSubmitting}
                      className="w-full h-14 sm:h-16 rounded-[1.75rem] border border-cyan-500/30 bg-zinc-900 text-cyan-400 font-black text-sm sm:text-lg hover:bg-zinc-800 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-3 group"
                    >
                      {isPreviewing ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        <>
                          <FileText className="w-5 h-5 group-hover:scale-110 transition-transform" />
                          <span>RINGKAS BERITA</span>
                        </>
                      )}
                    </button>

                    <button 
                      type="submit"
                      disabled={isSubmitting || isPreviewing}
                      className="w-full h-14 sm:h-16 rounded-[1.75rem] border border-brand/30 bg-brand text-zinc-950 font-black text-sm sm:text-lg hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 shadow-[0_0_50px_rgba(0,255,255,0.25)] flex items-center justify-center gap-3 sm:gap-4 group"
                    >
                      {isSubmitting ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        <>
                          <div className="p-1 px-2 rounded-lg bg-black text-brand origin-left group-hover:scale-110 transition-transform hidden sm:block">
                            <Zap className="w-4 h-4 fill-current" />
                          </div>
                          <span>INITIATE PRODUCTION</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Steps Tracker */}
            <div className="p-6 sm:p-8 rounded-[2rem] bg-zinc-950 border border-cyan-500/20 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-6 sm:p-8">
                <RefreshCcw className={`w-8 h-8 sm:w-12 sm:h-12 text-zinc-900 ${isSubmitting ? 'animate-spin' : ''}`} />
              </div>
              <h3 className="text-lg sm:text-xl font-black mb-6 sm:mb-8 flex items-center gap-3">
                <Activity className="w-5 h-5 sm:w-6 sm:h-6 text-brand" />
                Live Processing Feed
              </h3>
              
              <div className="space-y-6">
                {[
                  { label: "Scraping Data", desc: "Extracting news nodes...", icon: Search },
                  { label: "Summarizing", desc: "Gemini AI processing...", icon: Sparkles },
                  { label: "Voice Synthesis", desc: "ElevenLabs vocal rendering...", icon: Mic },
                  { label: "Final Render", desc: "Remotion video assembly...", icon: Video }
                ].map((step, i) => (
                  <div key={i} className={`flex items-start gap-4 transition-all duration-500 ${
                    generationStep !== null && generationStep >= i ? 'opacity-100' : 'opacity-30'
                  }`}>
                    <div className={`mt-1 p-2 rounded-xl border ${
                      generationStep === i ? 'bg-brand/10 border-brand text-brand shadow-[0_0_15px_rgba(0,255,255,0.3)]' : 
                      generationStep !== null && generationStep > i ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500' :
                      'bg-zinc-900 border-zinc-800 text-zinc-600'
                    }`}>
                      {generationStep !== null && generationStep > i ? <CheckCircle2 className="w-4 h-4" /> : <step.icon className={`w-4 h-4 ${generationStep === i ? 'animate-pulse' : ''}`} />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between font-black text-xs uppercase tracking-widest mb-0.5">
                        <span className={generationStep === i ? 'text-brand' : generationStep !== null && generationStep > i ? 'text-emerald-500' : 'text-zinc-600'}>
                          {step.label}
                        </span>
                        {generationStep === i && (
                          <motion.span 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="bg-brand/10 px-2 py-0.5 rounded text-[8px] text-brand"
                          >
                            PROCESSING
                          </motion.span>
                        )}
                      </div>
                      <p className="text-[10px] font-medium text-zinc-500">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {isSubmitting && (
                <div className="mt-8 pt-8 border-t border-zinc-900">
                   <div className="flex items-center justify-between mb-4">
                      <div className="text-[10px] font-black text-brand uppercase tracking-tighter">System Load</div>
                      <div className="text-[10px] font-mono text-zinc-500">{Math.min(99, (generationStep || 0) * 25 + 12)}%</div>
                   </div>
                   <div className="h-1 bg-zinc-900 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (generationStep || 0) * 25 + 25)}%` }}
                        className="h-full bg-gradient-to-r from-brand to-cyan-400" 
                      />
                   </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Preview / History */}
          <div className="lg:col-span-5 space-y-8">
            <div className="relative group">
              <div className="absolute -inset-4 bg-brand/5 rounded-[3rem] blur-2xl opacity-0 group-hover:opacity-100 transition-all" />
              <div className="relative aspect-[9/16] rounded-[2rem] sm:rounded-[2.5rem] bg-zinc-900/50 border border-zinc-800 overflow-hidden flex flex-col items-center justify-center border-dashed border-2 group-hover:border-brand/40 transition-all p-4 sm:p-8">
                {previewData ? (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-6 sm:p-8 bg-zinc-950/95 backdrop-blur-sm text-center text-white rounded-[2rem] sm:rounded-[2.5rem] border border-cyan-500/30 overflow-y-auto custom-scrollbar">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-brand/10 border border-brand/30 flex items-center justify-center mb-4 sm:mb-6 shrink-0 shadow-[0_0_20px_rgba(0,255,255,0.2)]">
                      <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-brand" />
                    </div>
                    <h4 className="text-lg sm:text-xl font-bold mb-4 sm:mb-6 tracking-tight">Script Preview</h4>
                    <p className="text-sm sm:text-base text-zinc-300 italic mb-6 sm:mb-8 leading-relaxed font-medium">"{previewData.summary}"</p>
                    {previewData.audioUrl && (
                      <button 
                        onClick={() => toggleAudio({ id: 'preview', audioUrl: previewData.audioUrl } as any)}
                        className="px-6 py-3 bg-brand text-zinc-950 font-black rounded-xl text-sm flex items-center gap-2 hover:brightness-110 active:scale-95 transition-all shadow-lg shrink-0"
                      >
                        {playingAudio === 'preview' ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                        {playingAudio === 'preview' ? 'Pause Audio' : 'Play Audio'}
                      </button>
                    )}
                    <button onClick={() => setPreviewData(null)} className="absolute top-4 sm:top-6 right-4 sm:right-6 p-2 text-zinc-500 hover:text-white transition-colors bg-zinc-900/50 rounded-full hover:bg-zinc-800">
                      <X className="w-4 h-4 sm:w-5 sm:h-5"/>
                    </button>
                  </div>
                ) : projects.find(p => p.status === 'COMPLETED') ? (
                  <video 
                    src={projects.find(p => p.status === 'COMPLETED')?.videoDownloadUrl || undefined} 
                    className="w-full h-full object-contain rounded-xl sm:rounded-2xl shadow-2xl"
                    controls
                    autoPlay
                  />
                ) : (
                  <div className="text-center">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto mb-4 sm:mb-6 group-hover:shadow-[0_0_20px_rgba(0,255,255,0.2)] transition-all">
                      <Video className="w-6 h-6 sm:w-8 sm:h-8 text-zinc-700" />
                    </div>
                    <h4 className="text-base sm:text-lg font-black mb-1 sm:mb-2">Monitor Stream</h4>
                    <p className="text-xs sm:text-sm text-zinc-500 max-w-[200px] font-medium leading-relaxed">System awaiting initial deployment command.</p>
                  </div>
                )}
                
                <div className="absolute bottom-4 sm:bottom-8 left-4 right-4 sm:left-8 sm:right-8">
                  <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/50 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-0">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-brand animate-pulse shadow-[0_0_8px_rgba(0,255,255,0.5)]" />
                      <div className="text-[9px] sm:text-[10px] font-black uppercase text-zinc-400">Feed Active</div>
                    </div>
                    <div className="text-[9px] sm:text-[10px] font-mono text-zinc-600 uppercase">1080x1920 • 30FPS</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-black text-zinc-400 uppercase tracking-widest pl-1">Recent Transmissions</h3>
              <div className="space-y-3">
                {projects.slice(0, 3).map((p) => (
                  <div key={p.id} className="p-4 rounded-2xl bg-zinc-950 border border-zinc-900 hover:border-brand/30 transition-all group">
                    <div className="flex items-center justify-between mb-3">
                       <span className="text-[10px] font-black text-brand px-2 py-0.5 rounded bg-brand/10 uppercase tracking-tighter">
                         {p.status}
                       </span>
                       <span className="text-[10px] font-mono text-zinc-600">{new Date(p.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <div className="text-xs font-bold text-zinc-300 truncate mb-1 pr-4">
                      {p.inputMode === 'prompt' ? <span className="text-brand mr-1">[Prompt]</span> : null}
                      {p.articleUrl}
                    </div>
                    <div className="flex items-center gap-2">
                       <div className="h-0.5 flex-1 bg-zinc-900 rounded-full overflow-hidden">
                          <div className={`h-full ${p.status === 'COMPLETED' ? 'bg-emerald-500' : p.status === 'FAILED' ? 'bg-rose-500' : 'bg-brand'}`} style={{ width: p.status === 'COMPLETED' ? '100%' : '50%' }} />
                       </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Projects List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <RefreshCcw className="w-4 h-4 text-zinc-500" />
              Recent Projects
            </h2>
            <div className="text-xs text-zinc-500">Auto-refreshing every 5s</div>
          </div>

          <AnimatePresence mode="popLayout">
            {projects.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-12 text-center rounded-3xl border border-dashed border-zinc-800 bg-zinc-900/20"
              >
                <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center mx-auto mb-4">
                  <Video className="w-6 h-6 text-zinc-600" />
                </div>
                <p className="text-zinc-500 font-medium">No projects yet. Start by pasting a link above!</p>
              </motion.div>
            ) : (
              projects.map((project) => (
                <motion.div
                  key={project.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="group relative rounded-3xl border border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 transition-colors p-6 flex flex-col md:flex-row gap-6 items-start md:items-center"
                >
                  <div className={`p-4 rounded-2xl flex items-center justify-center ${
                    project.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-500' :
                    project.status === 'FAILED' ? 'bg-rose-500/10 text-rose-500' :
                    'bg-brand/10 text-brand animate-pulse'
                  }`}>
                    {project.status === 'COMPLETED' ? <CheckCircle2 className="w-6 h-6" /> :
                     project.status === 'FAILED' ? <AlertCircle className="w-6 h-6" /> :
                     <Loader2 className="w-6 h-6 animate-spin" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                        {project.status}
                      </span>
                      <span className="text-zinc-700">·</span>
                      <span className="text-xs text-zinc-500">
                        {new Date(project.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-bold text-zinc-200 truncate pr-4">
                      {project.inputMode === 'prompt' ? <span className="text-brand mr-1">[Prompt]</span> : null}
                      {project.articleUrl}
                    </h3>
                    {project.status === 'FAILED' && project.errorMessage && (
                      <div className="mt-2 p-3 rounded-xl bg-rose-500/5 border border-rose-500/10 flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-[11px] font-bold text-rose-500 uppercase tracking-widest mb-0.5">Processing Failure</p>
                          <p className="text-sm text-rose-400/90 font-medium italic leading-relaxed">
                            {project.errorMessage}
                          </p>
                        </div>
                      </div>
                    )}
                    {project.summaryText && project.status === 'COMPLETED' && (
                      <div className="flex items-center gap-3 mt-1">
                        <p className="text-sm text-zinc-400 line-clamp-1 font-medium flex-1">
                          {project.summaryText}
                        </p>
                        {project.audioUrl && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleAudio(project);
                            }}
                            className={`p-1.5 rounded-lg border transition-all flex items-center justify-center gap-2 group/audio ${
                              playingAudio === project.id 
                                ? 'bg-brand/10 border-brand text-brand shadow-[0_0_10px_rgba(0,255,255,0.2)]' 
                                : 'bg-zinc-800 border-zinc-700 text-zinc-500 hover:text-brand hover:border-brand/50'
                            }`}
                            title={playingAudio === project.id ? "Pause Audio" : "Play TTS Audio"}
                          >
                            {playingAudio === project.id ? (
                              <>
                                <Pause className="w-3.5 h-3.5 fill-brand" />
                                <div className="flex gap-0.5 items-end h-3 w-3">
                                  <motion.div 
                                    animate={{ height: [4, 10, 4] }} 
                                    transition={{ repeat: Infinity, duration: 0.6 }} 
                                    className="w-0.5 bg-brand rounded-full" 
                                  />
                                  <motion.div 
                                    animate={{ height: [7, 4, 7] }} 
                                    transition={{ repeat: Infinity, duration: 0.45 }} 
                                    className="w-0.5 bg-brand rounded-full" 
                                  />
                                  <motion.div 
                                    animate={{ height: [5, 12, 5] }} 
                                    transition={{ repeat: Infinity, duration: 0.7 }} 
                                    className="w-0.5 bg-brand rounded-full" 
                                  />
                                </div>
                              </>
                            ) : (
                              <Volume2 className="w-3.5 h-3.5 group-hover/audio:scale-110 transition-transform" />
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    {project.status === 'COMPLETED' && project.videoDownloadUrl && (
                      <>
                        <div className="flex items-center gap-1">
                          <button 
                            onClick={() => handleShare(project, 'twitter')}
                            className="p-2.5 rounded-xl border border-zinc-800 text-zinc-500 hover:text-[#1DA1F2] hover:border-[#1DA1F2]/30 hover:bg-[#1DA1F2]/5 transition-all"
                            title="Share on Twitter"
                          >
                            <Twitter className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleShare(project, 'facebook')}
                            className="p-2.5 rounded-xl border border-zinc-800 text-zinc-500 hover:text-[#1877F2] hover:border-[#1877F2]/30 hover:bg-[#1877F2]/5 transition-all"
                            title="Share on Facebook"
                          >
                            <Facebook className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleShare(project, 'web')}
                            className="p-2.5 rounded-xl border border-zinc-800 text-zinc-500 hover:text-brand hover:border-brand/30 hover:bg-brand/5 transition-all"
                            title="Share Project"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        </div>

                        <button 
                          onClick={() => setEditingProject(project)}
                          className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-2xl border border-zinc-800 text-zinc-300 font-bold text-sm hover:bg-zinc-800 transition-all"
                        >
                          <Scissors className="w-4 h-4" />
                          <span>Edit</span>
                        </button>

                        <button 
                          onClick={() => setSelectedVideo(project.videoDownloadUrl || null)}
                          className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-2xl bg-brand text-zinc-950 font-bold text-sm hover:brightness-110 transition-all shadow-[0_0_15px_rgba(0,255,255,0.1)]"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Preview</span>
                        </button>

                        <a 
                          href={project.videoDownloadUrl || '#'} 
                          download
                          className="p-2.5 rounded-2xl border border-zinc-800 text-zinc-400 hover:text-brand hover:border-brand/30 hover:bg-brand/5 transition-all"
                          title="Download Video"
                        >
                          <Download className="w-5 h-5" />
                        </a>
                      </>
                    )}
                    <button className="p-2.5 rounded-2xl border border-zinc-800 text-zinc-500 hover:text-white hover:border-zinc-700 transition-all ml-auto md:ml-0">
                      <ExternalLink className="w-5 h-5" />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {editingProject && (
            <VideoEditor 
              project={editingProject} 
              onClose={() => setEditingProject(null)} 
              onSave={() => {
                fetchProjects();
                setEditingProject(null);
              }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {selectedVideo && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/90 backdrop-blur-sm"
              onClick={() => setSelectedVideo(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative w-full max-w-lg md:aspect-[9/16] bg-zinc-900 rounded-3xl md:rounded-[2.5rem] border border-zinc-800 shadow-2xl overflow-hidden flex flex-col h-[85vh] md:h-auto"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="absolute top-6 left-0 right-0 z-10 px-6 flex items-center justify-between pointer-events-none">
                  <div className="bg-zinc-950/50 backdrop-blur-md px-3 py-1 rounded-full border border-zinc-800/50 text-[10px] font-bold text-white uppercase tracking-widest">
                    AI Rendering Preview
                  </div>
                  <button 
                    onClick={() => setSelectedVideo(null)}
                    className="p-2 rounded-full bg-zinc-950/50 backdrop-blur-md border border-zinc-800/50 text-white hover:bg-zinc-800 transition-colors pointer-events-auto"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Video Player Container */}
                <div className="flex-1 bg-black relative">
                  <video 
                    src={selectedVideo || undefined}
                    controls
                    autoPlay
                    className="w-full h-full object-contain"
                  />
                </div>

                {/* Modal Footer */}
                <div className="p-6 bg-zinc-900 border-t border-zinc-800 flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="text-sm font-bold text-white mb-0.5">Ready for Export</h3>
                    <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-medium">9:16 Vertical Video • HD</p>
                  </div>
                  <a 
                    href={selectedVideo}
                    download
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand text-zinc-950 font-bold text-sm hover:brightness-110 transition-all shadow-lg active:scale-95"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download</span>
                  </a>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Auth Modal */}
        <AnimatePresence>
          {isAuthModalOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
              onClick={() => setIsAuthModalOpen(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative w-full max-w-md bg-zinc-950 rounded-3xl border border-zinc-800 shadow-2xl p-8"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="absolute -top-12 -left-12 w-48 h-48 bg-brand/20 rounded-full blur-[80px] pointer-events-none" />
                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h2 className="text-2xl font-black mb-1 tracking-tight">
                        {authMode === 'signin' ? 'Welcome Back' : 'Create Account'}
                      </h2>
                      <p className="text-zinc-500 text-sm font-medium">
                        {authMode === 'signin' ? 'Sign in to access your projects.' : 'Sign up to start producing viral assets.'}
                      </p>
                    </div>
                    <button 
                      onClick={() => setIsAuthModalOpen(false)}
                      className="p-2 rounded-xl hover:bg-zinc-900 text-zinc-500 hover:text-zinc-300 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {authError && (
                    <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-bold p-3 rounded-xl mb-6">
                      {authError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 mb-6 p-1 bg-zinc-900 border border-zinc-800 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setAuthMode('signin')}
                      className={`py-2 rounded-lg text-xs font-bold transition-all ${
                        authMode === 'signin' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('signup')}
                      className={`py-2 rounded-lg text-xs font-bold transition-all ${
                        authMode === 'signup' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>

                  <form onSubmit={handleEmailAuth} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest pl-1">Email</label>
                      <input 
                        type="email"
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="you@email.com"
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm font-medium text-zinc-200 placeholder:text-zinc-600 outline-none focus:border-brand/50 transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest pl-1">Password</label>
                      <input 
                        type="password"
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm font-medium text-zinc-200 placeholder:text-zinc-600 outline-none focus:border-brand/50 transition-all"
                        required
                      />
                    </div>

                    <button 
                      type="submit"
                      disabled={isAuthProcessing}
                      className="w-full h-12 mt-2 rounded-xl bg-brand text-zinc-950 font-black text-sm hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 shadow-[0_0_20px_rgba(0,255,255,0.2)] flex items-center justify-center gap-2"
                    >
                      {isAuthProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : (authMode === 'signin' ? 'Sign In' : 'Create Account')}
                    </button>
                  </form>

                  <div className="mt-6 flex items-center gap-4">
                    <div className="h-px bg-zinc-800 flex-1" />
                    <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Or continue with</span>
                    <div className="h-px bg-zinc-800 flex-1" />
                  </div>

                  <button
                    onClick={handleGoogleAuth}
                    disabled={isAuthProcessing}
                    className="w-full h-12 mt-6 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 font-bold text-sm hover:bg-zinc-800 hover:text-white transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    Google
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Features Grid */}
      <section className="max-w-7xl mx-auto px-4 py-16 sm:py-24 grid sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
        {[
          { icon: FileText, title: "Smart Scraping", desc: "Our engine strips away the noise and extracts the core narrative from any news source." },
          { icon: Zap, title: "Gemini AI Summary", desc: "The world's most advanced AI summarizes content into high-engagement social media scripts." },
          { icon: Music, title: "Pro TTS Voiceover", desc: "Crystal clear, human-like voiceovers generated automatically for every video." }
        ].map((feat, i) => (
          <div key={i} className="p-6 sm:p-8 rounded-[2rem] sm:rounded-3xl border border-zinc-900 bg-zinc-900/20 hover:border-brand/30 transition-all group">
            <feat.icon className="w-8 h-8 sm:w-10 sm:h-10 text-brand mb-4 sm:mb-6 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg sm:text-xl font-bold mb-2 sm:mb-3">{feat.title}</h3>
            <p className="text-sm sm:text-base text-zinc-500 leading-relaxed font-medium">{feat.desc}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-zinc-900 py-12 text-center">
        <p className="text-zinc-600 text-sm font-medium">
          © 2026 AutoViral AI. Built with Gemini 3 for social media innovators.
        </p>
      </footer>
    </div>
  );
}
