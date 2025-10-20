/**
 * Simple Perlin-like noise generator for terrain generation
 */
export class NoiseGenerator {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  // Pseudo-random number generator
  private random(x: number): number {
    const value = Math.sin(x * 12.9898 + this.seed * 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  // Linear interpolation
  private lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  // Smooth interpolation (cosine)
  private smoothstep(t: number): number {
    return t * t * (3 - 2 * t);
  }

  // 1D noise
  public noise1D(x: number): number {
    const x0 = Math.floor(x);
    const x1 = x0 + 1;
    const t = x - x0;

    const v0 = this.random(x0);
    const v1 = this.random(x1);

    return this.lerp(v0, v1, this.smoothstep(t));
  }

  // Fractional Brownian Motion (layered noise)
  public fbm(x: number, octaves: number = 4, persistence: number = 0.5): number {
    let total = 0;
    let frequency = 1;
    let amplitude = 1;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
      total += this.noise1D(x * frequency * 0.01) * amplitude;
      maxValue += amplitude;
      amplitude *= persistence;
      frequency *= 2;
    }

    return total / maxValue;
  }
}

