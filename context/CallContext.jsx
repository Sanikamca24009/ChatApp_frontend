import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { AuthContext } from './AuthContext';
import { callAudio } from '../src/lib/callAudio';
import toast from 'react-hot-toast';

export const CallContext = createContext();

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

export const CallProvider = ({ children }) => {
  const { socket, authUser } = useContext(AuthContext);

  // 'idle' | 'outgoing' | 'incoming' | 'connected'
  const [callState, setCallState] = useState('idle');
  const [callType, setCallType] = useState('audio'); // 'audio' | 'video'
  const [caller, setCaller] = useState(null);
  const [recipient, setRecipient] = useState(null);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const peerConnRef = useRef(null);
  const timerRef = useRef(null);

  // Keep target user ID tracked in ref for callbacks
  const activeTargetIdRef = useRef(null);
  const pendingIceCandidatesRef = useRef([]);

  // Format seconds to mm:ss
  const formatDuration = (sec) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Timer counter when call connects
  useEffect(() => {
    if (callState === 'connected') {
      setCallDuration(0);
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callState]);

  // Clean up media streams and WebRTC peer connection
  const cleanupCall = useCallback(() => {
    callAudio.stopAll();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach((track) => track.stop());
      remoteStreamRef.current = null;
      setRemoteStream(null);
    }
    if (peerConnRef.current) {
      peerConnRef.current.ontrack = null;
      peerConnRef.current.onicecandidate = null;
      peerConnRef.current.close();
      peerConnRef.current = null;
    }
    pendingIceCandidatesRef.current = [];
    activeTargetIdRef.current = null;
  }, []);

  // ── Helper to create RTCPeerConnection ──
  const createPeerConnection = useCallback((targetUserId, stream) => {
    if (peerConnRef.current) {
      peerConnRef.current.close();
      peerConnRef.current = null;
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnRef.current = pc;
    activeTargetIdRef.current = targetUserId;

    // Add local tracks to peer connection
    if (stream) {
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });
    }

    // Handle remote track arrival
    pc.ontrack = (event) => {
      console.log("WebRTC: Remote track received", event.streams);
      if (event.streams && event.streams[0]) {
        remoteStreamRef.current = event.streams[0];
        setRemoteStream(event.streams[0]);
      } else {
        // Fallback if event.streams is empty
        const inboundStream = remoteStreamRef.current || new MediaStream();
        inboundStream.addTrack(event.track);
        remoteStreamRef.current = inboundStream;
        setRemoteStream(inboundStream);
      }
    };

    // Send ICE candidates to remote peer via socket
    pc.onicecandidate = (event) => {
      if (event.candidate && activeTargetIdRef.current) {
        socket.emit("webrtcSignal", {
          targetUserId: activeTargetIdRef.current,
          signal: { type: 'candidate', candidate: event.candidate },
        });
      }
    };

    pc.oniceconnectionstatechange = () => {
      console.log("WebRTC: ICE Connection State ->", pc.iceConnectionState);
    };

    return pc;
  }, [socket]);

  // ── Initiate Call ──
  const initiateCall = async (targetUser, type = 'audio') => {
    if (!targetUser || !socket) return;
    if (targetUser._id === authUser?._id) {
      toast.error("You cannot call your own Den Den Mushi!");
      return;
    }

    setCallType(type);
    setRecipient(targetUser);
    setCaller(authUser);
    setCallState('outgoing');
    setIsMuted(false);
    setIsVideoOff(false);
    activeTargetIdRef.current = targetUser._id;

    // Play outgoing dial/ring sound
    callAudio.startOutgoingRing();

    // Acquire local media preview if video or audio is requested
    let stream = null;
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: type === 'video',
        });
        localStreamRef.current = stream;
        setLocalStream(stream);
      }
    } catch (err) {
      console.warn("Media access warning (fallback to signaling):", err);
      toast.error("Camera/Microphone permission denied");
    }

    socket.emit("callUser", {
      recipientId: targetUser._id,
      caller: {
        _id: authUser._id,
        fullName: authUser.fullName,
        profilePic: authUser.profilePic,
      },
      callType: type,
    });
  };

  // ── Accept Incoming Call ──
  const acceptCall = async () => {
    if (!caller || !socket) return;

    callAudio.stopAll();
    callAudio.playGachaSound();

    setCallState('connected');
    activeTargetIdRef.current = caller._id;

    let stream = null;
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: callType === 'video',
        });
        localStreamRef.current = stream;
        setLocalStream(stream);
      }
    } catch (err) {
      console.warn("Media access warning on accept:", err);
      toast.error("Camera/Microphone permission denied");
    }

    // Initialize peer connection on receiver side
    createPeerConnection(caller._id, stream);

    socket.emit("acceptCall", {
      callerId: caller._id,
      recipient: {
        _id: authUser._id,
        fullName: authUser.fullName,
        profilePic: authUser.profilePic,
      },
      callType,
    });
  };

  // ── Reject Incoming Call ──
  const rejectCall = () => {
    if (caller && socket) {
      socket.emit("rejectCall", { callerId: caller._id });
    }
    callAudio.stopAll();
    callAudio.playGachaSound();
    cleanupCall();
    setCallState('idle');
    setCaller(null);
  };

  // ── End Active or Outgoing Call ──
  const endCall = () => {
    callAudio.stopAll();
    callAudio.playGachaSound();

    const targetId = activeTargetIdRef.current || (callState === 'outgoing' ? recipient?._id : (caller?._id === authUser?._id ? recipient?._id : caller?._id));
    if (targetId && socket) {
      socket.emit("endCall", { targetUserId: targetId });
    }

    cleanupCall();
    setCallState('idle');
    setCaller(null);
    setRecipient(null);
  };

  // ── Mute Toggle ──
  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      audioTracks.forEach((t) => {
        t.enabled = !t.enabled;
      });
      setIsMuted(!isMuted);
    } else {
      setIsMuted((prev) => !prev);
    }
  };

  // ── Video Toggle ──
  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTracks = localStreamRef.current.getVideoTracks();
      videoTracks.forEach((t) => {
        t.enabled = !t.enabled;
      });
      setIsVideoOff(!isVideoOff);
    } else {
      setIsVideoOff((prev) => !prev);
    }
  };

  // ── Socket Event Listeners ──
  useEffect(() => {
    if (!socket) return;

    // 1. Another user is calling this client
    socket.on("incomingCall", ({ caller: remoteCaller, callType: incomingType }) => {
      setCaller(remoteCaller);
      setCallType(incomingType || 'audio');
      setCallState('incoming');
      activeTargetIdRef.current = remoteCaller._id;
      // Play incoming Den Den Mushi musical ringtone
      callAudio.startIncomingRingtone();
    });

    // 2. Caller receives call accepted notification -> Create and send WebRTC Offer
    socket.on("callAccepted", async ({ recipient: remoteRecipient, callType: acceptedType }) => {
      callAudio.stopAll();
      callAudio.playGachaSound();
      setRecipient(remoteRecipient);
      setCallState('connected');
      activeTargetIdRef.current = remoteRecipient._id;

      try {
        const pc = createPeerConnection(remoteRecipient._id, localStreamRef.current);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        socket.emit("webrtcSignal", {
          targetUserId: remoteRecipient._id,
          signal: { type: 'offer', sdp: offer },
        });
      } catch (err) {
        console.error("Error creating WebRTC offer:", err);
      }
    });

    // 3. WebRTC signaling handler (offers, answers, ICE candidates)
    socket.on("webrtcSignal", async ({ signal, senderId }) => {
      try {
        let pc = peerConnRef.current;

        // If offer received and no peer connection exists yet, create one
        if (signal.type === 'offer') {
          activeTargetIdRef.current = senderId;
          if (!pc) {
            pc = createPeerConnection(senderId, localStreamRef.current);
          }
          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));

          // Drain any buffered ICE candidates
          while (pendingIceCandidatesRef.current.length > 0) {
            const candidate = pendingIceCandidatesRef.current.shift();
            await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(console.warn);
          }

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          socket.emit("webrtcSignal", {
            targetUserId: senderId,
            signal: { type: 'answer', sdp: answer },
          });
        } else if (signal.type === 'answer') {
          if (pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));

            // Drain any buffered ICE candidates
            while (pendingIceCandidatesRef.current.length > 0) {
              const candidate = pendingIceCandidatesRef.current.shift();
              await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(console.warn);
            }
          }
        } else if (signal.type === 'candidate' && signal.candidate) {
          if (pc && pc.remoteDescription && pc.remoteDescription.type) {
            await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
          } else {
            pendingIceCandidatesRef.current.push(signal.candidate);
          }
        }
      } catch (err) {
        console.error("Error processing WebRTC signal:", err);
      }
    });

    // 4. Call rejected by recipient
    socket.on("callRejected", () => {
      callAudio.stopAll();
      callAudio.playGachaSound();
      cleanupCall();
      setCallState('idle');
      toast("Den Den Mushi call was declined", { icon: '📴' });
    });

    // 5. Remote party ended the call
    socket.on("callEnded", () => {
      callAudio.stopAll();
      callAudio.playGachaSound();
      cleanupCall();
      setCallState('idle');
      setCaller(null);
      setRecipient(null);
      toast("Den Den Mushi call ended", { icon: '🐌' });
    });

    // 6. User offline across Grand Line
    socket.on("callUnavailable", ({ message }) => {
      callAudio.stopAll();
      cleanupCall();
      setCallState('idle');
      toast.error(message || "User is currently unreachable");
    });

    return () => {
      callAudio.stopAll();
      socket.off("incomingCall");
      socket.off("callAccepted");
      socket.off("webrtcSignal");
      socket.off("callRejected");
      socket.off("callEnded");
      socket.off("callUnavailable");
    };
  }, [socket, authUser, createPeerConnection, cleanupCall]);

  const value = {
    callState,
    callType,
    caller,
    recipient,
    callDuration: formatDuration(callDuration),
    isMuted,
    isVideoOff,
    localStream,
    remoteStream,
    initiateCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo,
  };

  return <CallContext.Provider value={value}>{children}</CallContext.Provider>;
};
