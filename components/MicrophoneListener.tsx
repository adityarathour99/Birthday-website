import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface MicrophoneListenerProps {
  isActive: boolean;
  onBlow: () => void;
  onVolumeChange?: (volume: number) => void;
}

export const MicrophoneListener: React.FC<MicrophoneListenerProps> = ({ isActive, onBlow, onVolumeChange }) => {
  const [hasPermission, setHasPermission] = useState<boolean>(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number>(0);
  const [volume, setVolume] = useState(0);

  const BLOW_THRESHOLD = 50; // Sensitivity

  useEffect(() => {
    if (!isActive) {
      stopListening();
      return;
    }

    const startListening = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        setHasPermission(true);
        
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        analyserRef.current = audioContextRef.current.createAnalyser();
        analyserRef.current.fftSize = 256;
        
        sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
        sourceRef.current.connect(analyserRef.current);

        checkAudio();
      } catch (err) {
        console.error("Mic error", err);
        setHasPermission(false);
      }
    };

    startListening();

    return () => stopListening();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  const stopListening = () => {
    if (sourceRef.current) {
      sourceRef.current.mediaStream.getTracks().forEach(track => track.stop());
      sourceRef.current.disconnect();
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    setHasPermission(false);
  };

  const checkAudio = () => {
    if (!analyserRef.current) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    // Calculate average volume
    const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
    setVolume(average);

    if (onVolumeChange) {
        // Normalize 0-255 roughly to 0-1 for visual consumption, 
        // clamping at reasonable max for wind effect
        const visualIntensity = Math.min(average / 80, 1); 
        onVolumeChange(visualIntensity);
    }

    // Simple logic: sustained volume + mostly high frequencies (blowing noise)
    // For simplicity, we just check volume here
    if (average > BLOW_THRESHOLD) {
       onBlow();
    }

    animationFrameRef.current = requestAnimationFrame(checkAudio);
  };

  if (!isActive) return null;

  return (
    <div className="absolute bottom-4 right-4 flex items-center gap-2 bg-black/30 p-2 rounded-full backdrop-blur-sm transition-opacity duration-500 z-50">
        {hasPermission ? (
            <Mic className={`w-6 h-6 ${volume > 10 ? 'text-green-400' : 'text-white'}`} />
        ) : (
            <MicOff className="w-6 h-6 text-red-400" />
        )}
        <span className="text-xs font-medium text-white pr-2">
            {hasPermission ? "Blow into mic!" : "Mic blocked"}
        </span>
        {hasPermission && (
             <div className="w-20 h-2 bg-gray-700 rounded-full overflow-hidden">
                 <div 
                    className="h-full bg-green-400 transition-all duration-75 ease-out" 
                    style={{ width: `${Math.min(volume * 2, 100)}%`}}
                 />
             </div>
        )}
    </div>
  );
};