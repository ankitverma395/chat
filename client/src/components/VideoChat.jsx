import React, { useEffect, useRef, useState } from 'react';
import * as nsfwjs from 'nsfwjs';
import { Shield, ShieldAlert, User, VideoOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const VideoChat = ({ localStream, remoteStream, status }) => {
  const localVideoRef = useRef();
  const remoteVideoRef = useRef();
  const [isNsfw, setIsNsfw] = useState(false);
  const [model, setModel] = useState(null);

  // Load NSFW model
  useEffect(() => {
    nsfwjs.load().then(m => setModel(m));
  }, []);

  // Set local video stream
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  // Set remote video stream
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // NSFW Detection on local stream (to warn user)
  useEffect(() => {
    let interval;
    if (model && localStream) {
      interval = setInterval(async () => {
        if (localVideoRef.current) {
          const predictions = await model.classify(localVideoRef.current);
          const nsfwScore = predictions.find(p => p.className === 'Porn' || p.className === 'Hentai' || p.className === 'Sexy')?.probability || 0;
          
          if (nsfwScore > 0.7) {
            setIsNsfw(true);
          } else {
            setIsNsfw(false);
          }
        }
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [model, localStream]);

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 h-full w-full max-w-7xl mx-auto p-2 lg:p-4 overflow-hidden">
      {/* Remote Video (Stranger) */}
      <div className="flex-1 relative group h-[50vh] lg:h-full">
        <div className="video-container h-full w-full ring-1 ring-white/10 bg-slate-900 overflow-hidden shadow-2xl">
          {remoteStream ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 space-y-4">
              {status === 'queueing' ? (
                <>
                  <div className="w-12 h-12 lg:w-16 lg:h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm lg:text-lg font-medium animate-pulse">Finding a partner...</p>
                </>
              ) : (
                <>
                  <User size={48} className="opacity-20 lg:size-16" />
                  <p className="text-sm lg:text-lg">Waiting for connection...</p>
                </>
              )}
            </div>
          )}

          {/* AI Protection Badge */}
          <div className="absolute top-2 left-2 lg:top-4 lg:left-4 z-10">
            <div className="flex items-center gap-1.5 px-2 py-1 lg:px-3 lg:py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-[10px] lg:text-xs font-semibold text-white">
              <Shield size={12} className="text-green-400 lg:size-14" />
              AI Moderation
            </div>
          </div>
        </div>
      </div>

      {/* Local Video (Self) - Floating on mobile, Sidebar on desktop */}
      <div className="absolute bottom-20 right-4 w-32 aspect-video lg:static lg:w-72 lg:aspect-square lg:flex lg:flex-col gap-4 z-20">
        <div className="video-container w-full h-full ring-1 ring-white/10 bg-slate-900 relative shadow-2xl lg:shadow-none">
          {localStream ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover transition-all duration-500 ${isNsfw ? 'blur-3xl' : ''}`}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-800">
              <VideoOff size={24} className="text-slate-600 lg:size-32" />
            </div>
          )}

          {isNsfw && (
            <div className="absolute inset-0 bg-red-500/20 backdrop-blur-xl flex flex-col items-center justify-center p-2 text-center">
              <ShieldAlert size={20} className="text-white mb-1 lg:size-40" />
              <p className="text-[8px] lg:text-sm font-bold text-white uppercase tracking-wider">NSFW</p>
            </div>
          )}

          <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-[8px] lg:text-[10px] lg:bottom-4 lg:left-4 lg:px-2 lg:py-1 uppercase font-bold tracking-widest text-white/70">
            You
          </div>
        </div>

        {/* Stats/Status Card - Hidden on mobile, shown on desktop */}
        <div className="hidden lg:flex glass-card p-4 flex-col gap-3">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Status</span>
            <span className={`px-2 py-0.5 rounded-full font-bold ${status === 'matched' ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'}`}>
              {status.toUpperCase()}
            </span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Security</span>
            <span className="text-green-400 font-bold">ACTIVE</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoChat;
