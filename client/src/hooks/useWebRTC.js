import { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export const useWebRTC = (onMatchFound) => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [status, setStatus] = useState('idle'); // idle, queueing, matched
  const [partnerId, setPartnerId] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState([]);

  const socketRef = useRef();
  const pcRef = useRef();

  useEffect(() => {
    socketRef.current = io(import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000');

    socketRef.current.on('match-found', async ({ partnerId, initiator }) => {
      console.log('Match found with:', partnerId, 'Initiator:', initiator);
      setPartnerId(partnerId);
      setStatus('matched');
      if (onMatchFound) onMatchFound();

      if (initiator) {
        await createOffer(partnerId);
      }
    });

    socketRef.current.on('offer', async ({ from, offer }) => {
      console.log('Received offer from:', from);
      await handleOffer(from, offer);
    });

    socketRef.current.on('answer', async ({ from, answer }) => {
      console.log('Received answer from:', from);
      await handleAnswer(answer);
    });

    socketRef.current.on('ice-candidate', async ({ from, candidate }) => {
      console.log('Received ICE candidate from:', from);
      if (pcRef.current) {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      }
    });

    socketRef.current.on('receive-message', ({ from, message }) => {
      setMessages((prev) => [...prev, { from: 'partner', text: message }]);
    });

    socketRef.current.on('user-typing', ({ isTyping }) => {
      setIsTyping(isTyping);
    });

    socketRef.current.on('partner-disconnected', () => {
      console.log('Partner disconnected');
      cleanupPeerConnection();
      setStatus('queueing');
      socketRef.current.emit('join-queue', {});
    });

    return () => {
      socketRef.current.disconnect();
      cleanupPeerConnection();
    };
  }, []);

  const startQueue = async (filters = {}) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setLocalStream(stream);
      setStatus('queueing');
      socketRef.current.emit('join-queue', filters);
    } catch (err) {
      console.error('Error accessing media devices:', err);
      alert('Could not access camera/microphone');
    }
  };

  const nextUser = () => {
    cleanupPeerConnection();
    setMessages([]);
    setStatus('queueing');
    socketRef.current.emit('next-user');
    socketRef.current.emit('join-queue', {});
  };

  const sendMessage = (text) => {
    if (partnerId) {
      socketRef.current.emit('send-message', { to: partnerId, message: text });
      setMessages((prev) => [...prev, { from: 'me', text }]);
    }
  };

  const sendTyping = (typing) => {
    if (partnerId) {
      socketRef.current.emit('typing', { to: partnerId, isTyping: typing });
    }
  };

  const initPeerConnection = (toId) => {
    pcRef.current = new RTCPeerConnection(ICE_SERVERS);

    pcRef.current.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('ice-candidate', { to: toId, candidate: event.candidate });
      }
    };

    pcRef.current.ontrack = (event) => {
      console.log('Received remote track');
      setRemoteStream(event.streams[0]);
    };

    if (localStream) {
      localStream.getTracks().forEach((track) => {
        pcRef.current.addTrack(track, localStream);
      });
    }
  };

  const createOffer = async (toId) => {
    initPeerConnection(toId);
    const offer = await pcRef.current.createOffer();
    await pcRef.current.setLocalDescription(offer);
    socketRef.current.emit('offer', { to: toId, offer });
  };

  const handleOffer = async (fromId, offer) => {
    initPeerConnection(fromId);
    await pcRef.current.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pcRef.current.createAnswer();
    await pcRef.current.setLocalDescription(answer);
    socketRef.current.emit('answer', { to: fromId, answer });
  };

  const handleAnswer = async (answer) => {
    await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
  };

  const cleanupPeerConnection = () => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    setRemoteStream(null);
    setPartnerId(null);
  };

  return {
    localStream,
    remoteStream,
    status,
    messages,
    isTyping,
    startQueue,
    nextUser,
    sendMessage,
    sendTyping,
  };
};
