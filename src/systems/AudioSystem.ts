/**
 * Simple Web Audio API-based sound system
 */
export class AudioSystem {
  private audioContext: AudioContext;
  private masterVolume: number = 0.3;

  constructor() {
    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }

  /**
   * Play a simple tone
   */
  private playTone(frequency: number, duration: number, volume: number = 1.0): void {
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(this.masterVolume * volume, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + duration);
  }

  /**
   * Play a noise burst
   */
  private playNoise(duration: number, volume: number = 1.0): void {
    const bufferSize = this.audioContext.sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const source = this.audioContext.createBufferSource();
    const gainNode = this.audioContext.createGain();

    source.buffer = buffer;
    source.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    gainNode.gain.setValueAtTime(this.masterVolume * volume, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

    source.start();
  }

  /**
   * Explosion sound
   */
  public playExplosion(): void {
    this.playNoise(0.4, 0.7);
    this.playTone(80, 0.3, 0.5);
  }

  /**
   * Weapon fire sound
   */
  public playWeaponFire(): void {
    this.playTone(200, 0.1, 0.4);
    this.playNoise(0.05, 0.3);
  }

  /**
   * Jump sound
   */
  public playJump(): void {
    this.playTone(400, 0.15, 0.3);
  }

  /**
   * Hit/damage sound
   */
  public playHit(): void {
    this.playTone(150, 0.2, 0.4);
  }

  /**
   * UI click sound
   */
  public playClick(): void {
    this.playTone(600, 0.05, 0.2);
  }

  /**
   * Win sound
   */
  public playWin(): void {
    const notes = [523, 659, 784, 1047]; // C, E, G, C
    notes.forEach((note, i) => {
      setTimeout(() => this.playTone(note, 0.3, 0.4), i * 150);
    });
  }
}

