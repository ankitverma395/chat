import React, { useState, useEffect } from 'react';
import { useWebRTC } from './hooks/useWebRTC';
import VideoChat from './components/VideoChat';
import ChatBox from './components/ChatBox';
import { auth, googleProvider } from './firebase';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { SkipForward, ShieldAlert, Settings, Info, LogOut, Globe, MessageSquare, Heart, Coins, User as UserIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const App = () => {
  const [started, setStarted] = useState(false);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [user, setUser] = useState(null);
  const [filters, setFilters] = useState({
    region: 'Global',
    language: 'English',
    interests: []
  });
  const [coins, setCoins] = useState(100);

  const { 
    localStream, 
    remoteStream, 
    status, 
    messages, 
    isTyping, 
    startQueue, 
    nextUser, 
    sendMessage, 
    sendTyping 
  } = useWebRTC();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Login failed", err);
    }
  };

  const handleStart = () => {
    setStarted(true);
    startQueue(filters);
  };

  const toggleInterest = (interest) => {
    setFilters(prev => ({
      ...prev,
      interests: prev.interests.includes(interest) 
        ? prev.interests.filter(i => i !== interest) 
        : [...prev.interests, interest]
    }));
  };

  if (!started) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#0f172a] relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/20 blur-[120px] rounded-full" />

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-8 lg:p-12 max-w-4xl w-full text-center relative z-10 mx-4"
        >
          <div className="flex justify-between items-center mb-8">
             <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs font-bold tracking-widest text-primary">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              1,248 ONLINE
            </div>
            
            {user ? (
              <div className="flex items-center gap-3 bg-white/5 p-2 rounded-2xl border border-white/10">
                <img src={user.photoURL} alt="" className="w-8 h-8 rounded-full" />
                <span className="text-xs font-bold hidden sm:block">{user.displayName}</span>
                <button onClick={() => signOut(auth)} className="p-2 hover:text-red-400 transition-colors">
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <button 
                onClick={handleLogin}
                className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold hover:bg-white/10 transition-all flex items-center gap-2"
              >
                <UserIcon size={14} />
                Login with Google
              </button>
            )}
          </div>
          
          <h1 className="text-4xl lg:text-6xl font-black mb-6 tracking-tight">
            Meet Strangers <br/> <span className="text-primary">Based on Interests.</span>
          </h1>

          {/* Filters Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10 text-left">
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Matching Preferences</h3>
              <div className="flex gap-4">
                <div className="flex-1 space-y-2">
                  <label className="text-[10px] uppercase font-bold text-slate-600">Region</label>
                  <select 
                    value={filters.region}
                    onChange={(e) => setFilters({...filters, region: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option>Global</option>
                    <option>North America</option>
                    <option>Europe</option>
                    <option>Asia</option>
                  </select>
                </div>
                <div className="flex-1 space-y-2">
                  <label className="text-[10px] uppercase font-bold text-slate-600">Language</label>
                  <select 
                    value={filters.language}
                    onChange={(e) => setFilters({...filters, language: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option>English</option>
                    <option>Spanish</option>
                    <option>French</option>
                    <option>Hindi</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Your Interests</h3>
              <div className="flex flex-wrap gap-2">
                {['Gaming', 'Music', 'Tech', 'Movies', 'Art', 'Sports'].map(interest => (
                  <button
                    key={interest}
                    onClick={() => toggleInterest(interest)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                      filters.interests.includes(interest)
                        ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'
                    }`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={handleStart}
              className="px-12 py-5 rounded-2xl bg-gradient-to-r from-primary to-secondary text-white font-bold text-xl shadow-2xl shadow-primary/30 hover:scale-105 transition-transform active:scale-95"
            >
              Start Matching
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full flex flex-col bg-[#0f172a] text-white">
      {/* Header */}
      <header className="h-16 border-b border-white/5 px-6 flex items-center justify-between bg-slate-900/50 backdrop-blur-xl shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <div className="w-3 h-3 bg-white rounded-sm rotate-45" />
          </div>
          <span className="font-black text-xl tracking-tighter">OMELIKE</span>
        </div>

        <div className="flex items-center gap-4">
          <button className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-400 hover:text-white">
            <Settings size={20} />
          </button>
          <button className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-400 hover:text-white">
            <Info size={20} />
          </button>
          <div className="h-6 w-[1px] bg-white/10 mx-2" />
          <button 
            onClick={() => window.location.reload()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all text-sm font-bold"
          >
            <LogOut size={16} />
            Quit
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
          {/* Video Section */}
          <div className="flex-1 flex flex-col p-2 lg:p-8 overflow-y-auto relative">
            <VideoChat 
              localStream={localStream} 
              remoteStream={remoteStream} 
              status={status} 
            />
            
            {/* Mobile Chat Toggle */}
            <button 
              onClick={() => setShowMobileChat(!showMobileChat)}
              className="lg:hidden absolute top-4 right-4 z-30 p-3 rounded-full bg-primary shadow-lg"
            >
              <MessageSquare size={20} />
            </button>
            
            {/* Control Bar */}
            <div className="mt-auto py-4 lg:pt-8 flex items-center justify-center gap-2 lg:gap-4 z-30">
              <button 
                onClick={nextUser}
                className="next-button px-6 lg:px-12 py-3 lg:py-5 rounded-xl lg:rounded-2xl flex items-center gap-2 lg:gap-3 text-sm lg:text-xl font-black shadow-xl shrink-0"
              >
                <SkipForward size={18} className="lg:size-24" fill="currentColor" />
                NEXT STRANGER
              </button>
              
              <button className="p-3 lg:p-5 rounded-xl lg:rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 transition-all group">
                <ShieldAlert size={20} className="lg:size-28 group-hover:scale-110 transition-transform" />
              </button>
            </div>
          </div>

          {/* Chat Sidebar - Overlay on mobile */}
          <div className={`
            fixed inset-0 z-40 transition-transform duration-300 transform lg:static lg:translate-x-0
            ${showMobileChat ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
            lg:block
          `}>
            <div className="h-full relative">
              <button 
                onClick={() => setShowMobileChat(false)}
                className="lg:hidden absolute top-4 left-4 z-50 p-2 bg-slate-800 rounded-full"
              >
                <SkipForward className="rotate-180" size={20} />
              </button>
              <ChatBox 
                messages={messages} 
                sendMessage={sendMessage} 
                sendTyping={sendTyping} 
                isTyping={isTyping} 
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
