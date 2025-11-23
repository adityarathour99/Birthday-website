import React, { useRef, useEffect, useState } from 'react';

interface CandleProps {
  id: number;
  x: number;
  y: number;
  isLit: boolean;
  onLight: () => void;
  isMatchActive: boolean;
  windStrength?: number; // 0 to 1
}

export const Candle: React.FC<CandleProps> = ({ id, x, y, isLit, onLight, isMatchActive, windStrength = 0 }) => {
  const candleRef = useRef<HTMLDivElement>(null);
  const [showSmoke, setShowSmoke] = useState(false);

  useEffect(() => {
    if (!isLit && candleRef.current?.dataset.previouslyLit === "true") {
        setShowSmoke(true);
        const timer = setTimeout(() => setShowSmoke(false), 1000);
        return () => clearTimeout(timer);
    }
    if (isLit) {
        if (candleRef.current) candleRef.current.dataset.previouslyLit = "true";
    }
  }, [isLit]);

  const handleMouseEnter = () => {
    if (isMatchActive && !isLit) {
      onLight();
    }
  };

  // ADJUST CANDLE SIZE HERE: 
  // Change 0.8 to a larger number (e.g. 1.0) to make bigger, or smaller (e.g. 0.5) to make smaller.
  const baseScale = 0.5; 
  const scale = baseScale + (y / 100) * 0.05; 
  
  // Z-index: Lower Y (back) should be lower index. Higher Y (front) higher index.
  const zIndex = Math.floor(y) + 50;

  // Wind effect calculation
  const leanDirection = id % 2 === 0 ? 1 : -1;
  const windRotation = windStrength * 45 * leanDirection; // Rotate flame
  
  return (
    <div
      ref={candleRef}
      data-candle-id={id}
      className="absolute transition-all duration-300"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        zIndex: zIndex,
        // Anchor at bottom center (-50% X, -100% Y) so scaling grows upwards
        transform: `translate(-50%, -100%) scale(${scale})` 
      }}
      onMouseEnter={handleMouseEnter}
    >
      {/* CANDLE BODY (from candle.html) */}
      <div className="candle-body">
        {/* Wick (::before equivalent) */}
        <div className="candle-wick"></div>
        
        {/* Top (::after equivalent) */}
        <div className="candle-top"></div>

        {/* FLAME (from flame1.html) */}
        {/* Only show when Lit */}
        <div 
            className="flame-container transition-opacity duration-500"
            style={{ 
                opacity: isLit ? 1 : 0,
                marginBottom: '1.5rem', // Aligns bottom of flame with top of wick (wick is top: -1.5rem)
                transform: `rotate(${windRotation}deg) scale(${1 - windStrength * 0.3})`
            }}
        >
             <div className="flm-part flipped red"></div>
             <div className="flm-part orng"></div>
             <div className="flm-part flipped ylw"></div>
             <div className="flm-part wht"></div>
        </div>

        {/* SMOKE (from flame1.html) */}
        {(showSmoke || (isLit && windStrength > 0.5)) && (
             <div className="flame-container" style={{ opacity: isLit ? windStrength : 0.8, marginBottom: '1.5rem' }}>
                <div className="smoke smk-1"></div>
                <div className="smoke smk-2"></div>
                <div className="smoke smk-3"></div>
                <div className="smoke smk-4"></div>
                <div className="smoke smk-5"></div>
             </div>
        )}

      </div>
    </div>
  );
};