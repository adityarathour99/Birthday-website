export enum AppStage {
  IDLE = 'IDLE',           // Initial state, waiting for interaction
  LIGHTING = 'LIGHTING',   // Matchstick is active, lighting candles
  LIT = 'LIT',             // All candles lit, waiting to blow
  EXTINGUISHED = 'EXTINGUISHED', // Candles blown out
  CELEBRATING = 'CELEBRATING'    // Message revealed, confetti
}

export interface CandleData {
  id: number;
  x: number; // percentage position relative to cake top
  y: number;
  isLit: boolean;
}

export interface UserParams {
  name: string;
  age: number;
}

export interface BirthdayWishResponse {
  message: string;
  poem: string;
}