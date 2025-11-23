
class AudioService {
  private context: AudioContext | null = null;
  private buffers: Map<string, AudioBuffer> = new Map();
  private sources: Map<string, AudioBufferSourceNode> = new Map();
  private gains: Map<string, GainNode> = new Map();
  private masterGain: GainNode | null = null;
  private isMuted: boolean = false;
  private loadPromise: Promise<any> | null = null;
  
  // State tracking to prevent restarting music if already playing
  private isBgmPlaying = false;

  private filePaths = {
    bgm: 'bg-music.mp3',
    light: 'light-sfx.mp3',
    blow: 'blow-sfx.mp3',
    celebration: 'celebration.mp3'
  };

  constructor() {
    // Initialize immediately to start loading assets in the background
    try {
      this.context = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.context.createGain();
      this.masterGain.connect(this.context.destination);
      
      // Start loading assets immediately
      this.loadPromise = this.loadAll();
    } catch (error) {
      console.error("Audio Context initialization failed", error);
    }
  }

  // Must be called on user interaction to unlock AudioContext
  public async initialize() {
    if (!this.context) return;

    if (this.context.state === 'suspended') {
      try {
        await this.context.resume();
      } catch (e) {
        console.warn("Context resume failed", e);
      }
    }

    // Ensure assets are loaded before proceeding
    if (this.loadPromise) {
      try {
        await this.loadPromise;
      } catch (e) {
        console.error("Error waiting for audio assets", e);
      }
    }
  }

  private async loadAll() {
    const promises = Object.entries(this.filePaths).map(([key, path]) => 
      this.loadBuffer(key, path)
    );
    await Promise.allSettled(promises);
    console.log("Audio assets loading complete");
  }

  private async loadBuffer(key: string, url: string) {
    if (!this.context) return;
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.context.decodeAudioData(arrayBuffer);
      this.buffers.set(key, audioBuffer);
      console.log(`Loaded audio: ${key}`);
    } catch (error) {
      console.warn(`Failed to load audio: ${url}. Ensure the file is in the root directory.`, error);
    }
  }

  private playBuffer(key: string, loop: boolean = false, volume: number = 1.0): boolean {
    if (!this.context || !this.masterGain) return false;
    
    if (!this.buffers.has(key)) {
      console.warn(`Audio buffer '${key}' not found.`);
      return false;
    }

    // Stop existing source of the same key
    this.stop(key);

    try {
        const source = this.context.createBufferSource();
        source.buffer = this.buffers.get(key)!;
        source.loop = loop;

        const gainNode = this.context.createGain();
        gainNode.gain.value = volume;

        source.connect(gainNode);
        gainNode.connect(this.masterGain);

        source.start(0);

        this.sources.set(key, source);
        this.gains.set(key, gainNode);
        return true;
    } catch (e) {
        console.error(`Error playing buffer ${key}`, e);
        return false;
    }
  }

  public stop(key: string) {
    const source = this.sources.get(key);
    if (source) {
      try {
        source.stop();
      } catch (e) {
        // ignore if already stopped
      }
      this.sources.delete(key);
    }
    const gain = this.gains.get(key);
    if (gain) {
        gain.disconnect();
        this.gains.delete(key);
    }
    
    // Update state flag if we are stopping BGM
    if (key === 'bgm') {
        this.isBgmPlaying = false;
    }
  }

  public toggleMute(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.context?.currentTime || 0, 0.1);
    }
  }

  public async playLightSound() {
    if (this.loadPromise) await this.loadPromise;
    this.playBuffer('light', false, 0.8);
  }

  public async playBlowSound() {
    if (this.loadPromise) await this.loadPromise;
    this.playBuffer('blow', false, 1.0);
  }

  public async startBackgroundMusic() {
    // Ensure context is running
    if (this.context?.state === 'suspended') {
       try { await this.context.resume(); } catch(e) { /* Ignore */ }
    }

    // Check flag BEFORE await to prevent multiple triggers
    if (this.isBgmPlaying) return;

    // Wait for files to load before playing
    if (this.loadPromise) await this.loadPromise;

    // Check flag AFTER await (in case another call succeeded while waiting)
    if (this.isBgmPlaying) return;

    // Stop celebration if playing
    this.stop('celebration');
    
    // Play BGM at low volume
    const success = this.playBuffer('bgm', true, 0.12);
    if (success) {
        this.isBgmPlaying = true;
    }
  }

  public stopBackgroundMusic() {
    this.stop('bgm');
    this.stop('celebration');
    this.isBgmPlaying = false;
  }

  public async playCelebration() {
    // Mark BGM as stopped (logic below handles actual fade out)
    this.isBgmPlaying = false;

    // Fade out BGM
    const bgmGain = this.gains.get('bgm');
    if (bgmGain && this.context) {
        bgmGain.gain.setTargetAtTime(0, this.context.currentTime, 0.5);
        setTimeout(() => this.stop('bgm'), 600);
    }
    
    if (this.loadPromise) await this.loadPromise;
    this.playBuffer('celebration', false, 0.8);
  }
}

export const audioService = new AudioService();