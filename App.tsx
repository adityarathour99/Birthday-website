import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Flame, Wind, RotateCcw, Volume2, VolumeX, Share2, Sparkles } from 'lucide-react';
import { Candle } from './components/Candle';
import { MicrophoneListener } from './components/MicrophoneListener';
import { Confetti } from './components/Confetti';
import { AppStage, CandleData, BirthdayWishResponse } from './types';
import { audioService } from './services/audioService';
// import { generateBirthdayWish } from './services/geminiService'; // Disabled for custom message

export default function App() {
  const [stage, setStage] = useState<AppStage>(AppStage.IDLE);
  const [candles, setCandles] = useState<CandleData[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [userParams, setUserParams] = useState({ name: 'Ritika', age: 23 });
  const [wishData, setWishData] = useState<BirthdayWishResponse | null>(null);
  const [isLoadingMessage, setIsLoadingMessage] = useState(false); // Set to false since we use static data
  
  // Visual Feedback State
  const [windStrength, setWindStrength] = useState(0);

  // Throttling for blow events
  const lastBlowTime = useRef<number>(0);

  // Initialize
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const name = searchParams.get('name') || 'Ritika';
    const age = parseInt(searchParams.get('age') || '23', 10);
    setUserParams({ name, age });

    // Generate dynamic candle positions on the cake top
    const newCandles: CandleData[] = [];
    const candleCount = age > 15 ? 8 : age; 
    
    for (let i = 0; i < candleCount; i++) {
      const angle = (i / candleCount) * Math.PI * 2;
      
      // Coordinate Correction relative to Icing Geometry:
      // Center of Icing = X: 125px, Y: 47px.
      const centerX_pct = 50;
      const centerY_pct = 23.5; 
      
      const radiusX_pct = 35; 
      const radiusY_pct = 14; 
      
      newCandles.push({
        id: i,
        x: centerX_pct + Math.cos(angle) * radiusX_pct,
        y: centerY_pct + Math.sin(angle) * radiusY_pct, 
        isLit: false
      });
    }
    setCandles(newCandles);

    // Set Custom Message directly instead of using AI
    setWishData({
        message: "🌟 Happy Birthday My Love 🌟",
        poem: `✨❤️ On your special day, I just want you to know how lucky I feel to have you in my life. You’re not just my girlfriend — you’re my smile, my comfort, my happiness, and my favourite person in the entire world. 💕

Every moment with you feels magical, every laugh with you feels priceless, and every memory with you is something I’ll treasure forever. 🥹💖

May this year bring you endless joy, success, love, and everything you dream of — because you truly deserve the best. 🎁💫

Thank you for being YOU.
Thank you for loving me.
Thank you for making life beautiful. ❤️

🎂✨ Happy Birthday, my princess 👑💘
I love you today, tomorrow & forever. ♾️❤️`
    });

    const startAudio = () => {
        audioService.startBackgroundMusic().catch(e => console.log("Autoplay blocked initially", e));
    };
    startAudio();

    const unlockAudio = () => {
        audioService.initialize();
        audioService.startBackgroundMusic();
        document.removeEventListener('click', unlockAudio);
        document.removeEventListener('touchstart', unlockAudio);
    };

    document.addEventListener('click', unlockAudio);
    document.addEventListener('touchstart', unlockAudio);

    return () => {
        document.removeEventListener('click', unlockAudio);
        document.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  // Monitor Candle State -> Transition to EXTINGUISHED
  useEffect(() => {
    if (stage === AppStage.LIT && candles.length > 0 && candles.every(c => !c.isLit)) {
         // Delay slightly to let the smoke animation play before changing state
         const timer = setTimeout(() => {
             setStage(AppStage.EXTINGUISHED);
         }, 800);
         return () => clearTimeout(timer);
    }
  }, [candles, stage]);

  // Monitor Stage -> Transition to CELEBRATING
  useEffect(() => {
      if (stage === AppStage.EXTINGUISHED) {
          // Automatic transition to celebration
          const timer = setTimeout(() => {
              setStage(AppStage.CELEBRATING);
              audioService.playCelebration();
          }, 500); // Fast transition for responsiveness
          return () => clearTimeout(timer);
      }
  }, [stage]);

  const handleLightCandle = useCallback((id: number) => {
    if (stage !== AppStage.LIGHTING) return;
    
    setCandles(prev => {
      const targetCandle = prev.find(c => c.id === id);
      if (targetCandle && targetCandle.isLit) return prev; 

      const next = prev.map(c => c.id === id ? { ...c, isLit: true } : c);
      audioService.playLightSound();
      
      if (next.every(c => c.isLit)) {
        setTimeout(() => setStage(AppStage.LIT), 500);
      }
      return next;
    });
  }, [stage]);

  useEffect(() => {
    if (stage !== AppStage.LIGHTING) return;

    const checkCollision = (clientX: number, clientY: number) => {
      const element = document.elementFromPoint(clientX, clientY);
      const candleContainer = element?.closest('[data-candle-id]');
      
      if (candleContainer) {
        const id = Number(candleContainer.getAttribute('data-candle-id'));
        if (!isNaN(id)) {
           handleLightCandle(id);
        }
      }
    };

    const updatePos = (clientX: number, clientY: number) => {
      setMousePos({ x: clientX, y: clientY });
      checkCollision(clientX, clientY);
    };

    const handleMouseMove = (e: MouseEvent) => {
      updatePos(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault(); 
      if (e.touches[0]) {
        updatePos(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
       if (e.touches[0]) {
        updatePos(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: false });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchstart', handleTouchStart);
    };
  }, [stage, handleLightCandle]);

  const handleStart = async () => {
    await audioService.initialize();
    audioService.startBackgroundMusic(); 
    setStage(AppStage.LIGHTING);
  };

  // force = true means button click (bypasses throttle)
  const handleBlow = useCallback((force: boolean = false) => {
    if (stage !== AppStage.LIT) return;

    const now = Date.now();
    // Only throttle if it's NOT a forced button click
    if (!force && now - lastBlowTime.current < 1000) return;
    lastBlowTime.current = now;

    audioService.playBlowSound();
    setWindStrength(0); // Reset visual wind temporarily

    // Identify which candles are currently lit
    const litCandles = candles.filter(c => c.isLit);
    if (litCandles.length === 0) return;

    // EASIER LOGIC: 
    // If 7 or fewer candles left, blow them ALL out.
    // This ensures the game finishes easily without stuck candles.
    const countToBlow = litCandles.length <= 7 
        ? litCandles.length 
        : Math.max(3, Math.ceil(litCandles.length * 0.5));

    // Randomly select indices from the lit candles
    const litIndices = litCandles.map(c => c.id);
    const indicesToExtinguish = new Set<number>();
    
    while(indicesToExtinguish.size < countToBlow) {
        const randomIndex = Math.floor(Math.random() * litIndices.length);
        indicesToExtinguish.add(litIndices[randomIndex]);
    }

    // Extinguish the selected subset
    indicesToExtinguish.forEach(id => {
        // Very fast random delay for responsiveness
        const delay = Math.random() * 200; 
        setTimeout(() => {
            setCandles(prev => prev.map(c => c.id === id ? { ...c, isLit: false } : c));
        }, delay);
    });

  }, [stage, candles]);

  const handleBlowButton = () => {
      if (stage !== AppStage.LIT) return;
      
      // Trigger visual wind up quickly
      let intensity = 0;
      const ramp = setInterval(() => {
          intensity += 0.2;
          setWindStrength(intensity);
          if (intensity >= 1.0) {
              clearInterval(ramp);
              // Force blow (bypass throttle)
              handleBlow(true);
              // Reset wind visual shortly after
              setTimeout(() => setWindStrength(0), 800);
          }
      }, 20); // Faster ramp (100ms total) for better responsiveness
  };

  const toggleMute = () => {
    const newState = !isMuted;
    setIsMuted(newState);
    audioService.toggleMute(newState);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Happy Birthday ${userParams.name}!`,
        text: 'Check out this interactive birthday card!',
        url: window.location.href
      }).catch(console.error);
    } else {
      alert("Link copied to clipboard!");
      navigator.clipboard.writeText(window.location.href);
    }
  };

  const handleRestart = () => {
    setStage(AppStage.IDLE);
    setCandles(prev => prev.map(c => ({ ...c, isLit: false })));
    setWindStrength(0);
    lastBlowTime.current = 0; // Reset throttle
    audioService.startBackgroundMusic();
  };

  return (
    <div className={`relative min-h-screen w-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 overflow-hidden font-sans ${stage === AppStage.LIGHTING ? 'cursor-none' : ''}`}>
      
      {/* Background Atmosphere & Decorations */}
      <div className="absolute inset-0 pointer-events-none">
         <div className="absolute top-10 left-10 w-2 h-2 bg-white rounded-full animate-pulse" style={{ animationDuration: '3s' }}></div>
         <div className="absolute top-40 right-20 w-1 h-1 bg-yellow-200 rounded-full animate-pulse" style={{ animationDuration: '5s' }}></div>
         <div className="absolute bottom-20 left-1/3 w-2 h-2 bg-pink-300 rounded-full animate-pulse" style={{ animationDuration: '4s' }}></div>

         {/* Flying Balloons */}
         {Array.from({ length: 8 }).map((_, i) => (
             <div 
                key={`balloon-${i}`}
                className="balloon"
                style={{
                    left: `${10 + Math.random() * 80}%`,
                    '--bg-color': ['#FF69B4', '#87CEEB', '#DDA0DD', '#FFD700'][i % 4],
                    '--duration': `${15 + Math.random() * 10}s`,
                    '--delay': `${Math.random() * 5}s`
                } as React.CSSProperties}
             ></div>
         ))}

         {/* Background Firecrackers / Sparkles */}
         {Array.from({ length: 6 }).map((_, i) => (
             <div 
                key={`firework-${i}`}
                className="firework"
                style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 70}%`,
                    '--color': ['#FFD700', '#FF4500', '#00FFFF', '#FF00FF', '#00FF00'][i % 5],
                    '--delay': `${Math.random() * 4}s`
                } as React.CSSProperties}
             ></div>
         ))}
      </div>

      {/* Wind Visual Overlay */}
      <div 
        className="absolute inset-0 pointer-events-none transition-opacity duration-100 mix-blend-overlay z-50"
        style={{ 
            background: `radial-gradient(circle, transparent 20%, rgba(200,220,255,0.3) 100%)`,
            opacity: windStrength 
        }}
      ></div>

      {stage === AppStage.CELEBRATING && <Confetti />}

      <header className="absolute top-8 z-20 text-center select-none">
        <h1 className={`text-4xl md:text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-300 to-yellow-300 drop-shadow-lg transition-all duration-1000 ${stage === AppStage.CELEBRATING ? 'scale-110' : 'scale-100'}`}>
          {stage === AppStage.CELEBRATING ? "Happy Birthday!" : "Happy Birthday Sweetheart"}
        </h1>
        <p className="text-pink-200/80 mt-2 text-lg font-light tracking-wide uppercase">
          {userParams.name}
        </p>
      </header>

      {/* MAIN CAKE CONTAINER (Structure from cake1.html) */}
      {/* 
          ADJUST CAKE VERTICAL POSITION HERE: 
          - Mobile/Tablet: mt-20 (higher)
          - Desktop (lg): mt-40 (lower)
          Change these classes to move up/down.
      */}
      <div className="animate-float mt-20 lg:mt-40 scale-100 md:scale-125 transition-transform duration-500">
        <div className="cake-container">
            <div className="plate"></div>
            <div className="layer layer-bottom"></div>
            <div className="layer layer-middle"></div>
            <div className="layer layer-top"></div>
            <div className="icing"></div>
            <div className="drip drip1"></div>
            <div className="drip drip2"></div>
            <div className="drip drip3"></div>

            {/* Candles Container - Positioned absolute within cake container */}
            {/* Z-Index 50 ensures it's above the icing (z-index 4) */}
            <div className="absolute inset-0 z-50 pointer-events-none">
               <div className="relative w-full h-full pointer-events-auto">
                 {candles.map(candle => (
                    <Candle 
                      key={candle.id} 
                      {...candle} 
                      onLight={() => handleLightCandle(candle.id)} 
                      isMatchActive={stage === AppStage.LIGHTING}
                      windStrength={windStrength}
                    />
                 ))}
               </div>
            </div>
        </div>
      </div>

      {/* 
        CONTROLS POSITIONING:
        - Desktop (lg:): Positioned on the left side (lg:left-10 lg:top-1/2).
        - Mobile: Fixed at bottom-12.
        - Tablet (md): Fixed at bottom-32 (Moved up to avoid hiding).
        
        TO MANUALLY CHANGE:
        - To adjust Tablet height: Change 'md:bottom-32' to another value.
      */}
      <div className="fixed bottom-14 md:bottom-32 w-full flex justify-center lg:w-auto lg:absolute lg:left-10 lg:top-1/2 lg:-translate-y-1/2 lg:bottom-auto z-50 flex-col items-center lg:items-start gap-4 pointer-events-none">
        
        {/* Buttons wrapper with pointer-events-auto so they are clickable */}
        <div className="pointer-events-auto flex flex-col gap-4 items-center lg:items-start">
            {stage === AppStage.IDLE && (
              <button 
                onClick={handleStart}
                className="group relative px-8 py-4 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full shadow-xl hover:shadow-pink-500/50 hover:scale-105 transition-all duration-300 overflow-hidden active:scale-95"
              >
                <div className="absolute inset-0 bg-white/20 group-hover:translate-x-full transition-transform duration-500 ease-in-out skew-x-12"></div>
                <span className="flex items-center gap-2 text-xl font-bold text-white">
                  <Flame className="w-6 h-6 animate-pulse" /> Light the Candles
                </span>
              </button>
            )}

            {stage === AppStage.LIGHTING && (
              <div className="text-white/80 bg-black/40 px-6 py-2 rounded-full backdrop-blur-sm animate-fade-in pointer-events-none select-none text-center">
                 Touch and drag to light candles!
              </div>
            )}

            {stage === AppStage.LIT && (
              <div className="flex flex-col items-center lg:items-start gap-4 animate-fade-in">
                <button 
                    onClick={handleBlowButton}
                    className="px-8 py-4 bg-blue-500 hover:bg-blue-400 text-white rounded-full shadow-lg shadow-blue-500/30 hover:scale-105 transition-all font-bold flex items-center gap-2 active:scale-95"
                >
                    <Wind className="w-6 h-6" /> Blow Out Candles
                </button>
                <p className="text-sm text-blue-200">or blow into your microphone</p>
              </div>
            )}

            {stage === AppStage.CELEBRATING && (
                 <div className="flex gap-4 animate-fade-in">
                    <button onClick={handleShare} className="p-3 bg-white/10 rounded-full hover:bg-white/20 transition text-white active:scale-90">
                        <Share2 className="w-6 h-6" />
                    </button>
                    <button onClick={handleRestart} className="p-3 bg-white/10 rounded-full hover:bg-white/20 transition text-white active:scale-90">
                        <RotateCcw className="w-6 h-6" />
                    </button>
                 </div>
            )}
        </div>
      </div>

      {/* Message Reveal */}
      {stage === AppStage.CELEBRATING && (
        <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-6 animate-fade-in backdrop-blur-sm">
           <div className="bg-white/95 text-slate-900 max-w-md w-full p-8 rounded-2xl shadow-2xl transform transition-all duration-700 translate-y-0 scale-100 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-pink-500 via-purple-500 to-yellow-500"></div>
              <div className="flex justify-center mb-6">
                  <Sparkles className="w-12 h-12 text-yellow-500 animate-spin-slow" />
              </div>
              {isLoadingMessage ? (
                  <div className="text-center py-10">
                      <div className="animate-spin w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                      <p className="text-purple-600">Writing a poem...</p>
                  </div>
              ) : (
                  <div className="text-center space-y-6">
                      <h2 className="text-2xl font-bold text-purple-700">{wishData?.message}</h2>
                      <div className="bg-purple-50 p-6 rounded-xl italic text-slate-700 text-lg leading-relaxed font-serif border border-purple-100 max-h-[60vh] overflow-y-auto">
                        {wishData?.poem.split('\n').map((line, i) => (
                            <p key={i} className="mb-2 text-left">{line}</p>
                        ))}
                      </div>
                      <button 
                        onClick={() => setStage(AppStage.IDLE)} 
                        className="text-sm text-gray-400 hover:text-gray-600 underline"
                      >
                        Close
                      </button>
                  </div>
              )}
           </div>
        </div>
      )}

      {/* MATCHSTICK CURSOR FOLLOWER */}
      {stage === AppStage.LIGHTING && (
        <div 
            className="fixed pointer-events-none z-50 matchstick-container"
            style={{ 
                left: mousePos.x, 
                top: mousePos.y,
                transform: 'translate(0, 0)' 
            }}
        >
            <div className="stick">
                {/* Flame at the tip (left: 0 of the stick) */}
                <div className="flame-container" style={{ 
                     position: 'absolute',
                     // Pivot around the visual base of the fire (approx 16px horizontal center, 120px down)
                     // This ensures the fire stays anchored on the stick when we un-rotate it.
                     transformOrigin: '16px 120px', 
                     transform: 'scale(0.45) rotate(-20deg)', 
                     
                     top: 'auto',
                     bottom: '20px', // Overlap the match head
                     left: '-4px', // Centered on match head
                     
                     marginBottom: 0,
                     opacity: 0.9,
                     pointerEvents: 'none'
                }}>
                    <div className="flm-part flipped red"></div>
                    <div className="flm-part orng"></div>
                    <div className="flm-part flipped ylw"></div>
                    <div className="flm-part wht"></div>
                </div>
            </div>
        </div>
      )}

      <div className="absolute top-6 right-6 z-50">
         <button 
            onClick={toggleMute} 
            className="p-3 rounded-full bg-black/20 hover:bg-black/40 text-white backdrop-blur-sm transition-colors"
         >
            {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
         </button>
      </div>

      <MicrophoneListener 
         isActive={stage === AppStage.LIT} 
         onBlow={() => handleBlow(false)}
         onVolumeChange={setWindStrength}
      />
    </div>
  );
}