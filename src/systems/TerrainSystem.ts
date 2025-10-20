import Phaser from 'phaser';
import { NoiseGenerator } from '../utils/NoiseGenerator';
import { GameConfig } from '../config/GameConfig';

/**
 * Manages destructible terrain using a bitmap mask
 */
export class TerrainSystem {
  private scene: Phaser.Scene;
  private width: number;
  private height: number;
  private pixelData: Uint8Array;
  private texture: Phaser.Textures.CanvasTexture;
  private sprite: Phaser.GameObjects.Image | null = null;
  private seed: number;

  constructor(scene: Phaser.Scene, seed: number) {
    this.scene = scene;
    this.width = GameConfig.TERRAIN_WIDTH;
    this.height = GameConfig.TERRAIN_HEIGHT;
    this.seed = seed;
    this.pixelData = new Uint8Array(this.width * this.height);
    
    // Create a canvas texture for the terrain
    this.texture = this.scene.textures.createCanvas('terrain', this.width, this.height)!;
    
    this.generate();
  }

  /**
   * Generate procedural terrain using noise
   */
  private generate(): void {
    const noise = new NoiseGenerator(this.seed);
    const ctx = this.texture.getContext();
    const imageData = ctx.createImageData(this.width, this.height);

    // Generate terrain silhouette
    for (let x = 0; x < this.width; x++) {
      // Create height profile using noise
      const noiseValue = noise.fbm(x, 4, 0.5);
      const terrainHeight = Math.floor(this.height * 0.4 + noiseValue * this.height * 0.3);

      // Fill from terrain height to bottom
      for (let y = 0; y < this.height; y++) {
        const index = y * this.width + x;
        
        if (y >= terrainHeight) {
          this.pixelData[index] = 1;
          
          // Color gradient for terrain (grass to dirt)
          const depth = (y - terrainHeight) / (this.height - terrainHeight);
          const grassColor = { r: 102, g: 204, h: 102 };
          const dirtColor = { r: 139, g: 90, b: 43 };
          
          const imgIndex = index * 4;
          imageData.data[imgIndex] = Math.floor(grassColor.r + (dirtColor.r - grassColor.r) * depth);
          imageData.data[imgIndex + 1] = Math.floor(grassColor.g + (dirtColor.g - grassColor.g) * depth);
          imageData.data[imgIndex + 2] = Math.floor(grassColor.h + (dirtColor.b - grassColor.h) * depth);
          imageData.data[imgIndex + 3] = 255;
        } else {
          this.pixelData[index] = 0;
          const imgIndex = index * 4;
          imageData.data[imgIndex + 3] = 0; // Transparent
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
    this.texture.refresh();

    // Create sprite if it doesn't exist
    if (!this.sprite) {
      this.sprite = this.scene.add.image(this.width / 2, this.height / 2, 'terrain');
      this.sprite.setDepth(-1);
    }
  }

  /**
   * Check if a point collides with solid terrain
   */
  public isColliding(x: number, y: number): boolean {
    const px = Math.floor(x);
    const py = Math.floor(y);
    
    if (px < 0 || px >= this.width || py < 0 || py >= this.height) {
      return py >= this.height; // Out of bounds = collision with bottom
    }
    
    const index = py * this.width + px;
    return this.pixelData[index] === 1;
  }

  /**
   * Apply explosion deformation (circular cutout)
   */
  public explode(centerX: number, centerY: number, radius: number): void {
    const ctx = this.texture.getContext();
    const imageData = ctx.getImageData(0, 0, this.width, this.height);

    const radiusSq = radius * radius;
    const minX = Math.max(0, Math.floor(centerX - radius));
    const maxX = Math.min(this.width - 1, Math.ceil(centerX + radius));
    const minY = Math.max(0, Math.floor(centerY - radius));
    const maxY = Math.min(this.height - 1, Math.ceil(centerY + radius));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - centerX;
        const dy = y - centerY;
        const distSq = dx * dx + dy * dy;

        if (distSq <= radiusSq) {
          const index = y * this.width + x;
          this.pixelData[index] = 0;
          
          const imgIndex = index * 4;
          imageData.data[imgIndex + 3] = 0; // Make transparent
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
    this.texture.refresh();
  }

  /**
   * Find a valid spawn position on terrain surface
   */
  public findSpawnPosition(attempts: number = 100): Phaser.Math.Vector2 | null {
    for (let i = 0; i < attempts; i++) {
      const x = Phaser.Math.Between(100, this.width - 100);
      
      // Find surface at this x coordinate
      for (let y = 0; y < this.height; y++) {
        if (this.isColliding(x, y)) {
          // Found surface, check if there's space above for unit
          const spawnY = y - GameConfig.UNIT_HEIGHT;
          if (spawnY > 0 && !this.isColliding(x, spawnY)) {
            return new Phaser.Math.Vector2(x, spawnY);
          }
          break;
        }
      }
    }
    return null;
  }

  /**
   * Get terrain height at specific x coordinate
   */
  public getHeightAt(x: number): number {
    const px = Math.floor(x);
    if (px < 0 || px >= this.width) return this.height;

    for (let y = 0; y < this.height; y++) {
      if (this.isColliding(px, y)) {
        return y;
      }
    }
    return this.height;
  }

  public getSprite(): Phaser.GameObjects.Image | null {
    return this.sprite;
  }

  public destroy(): void {
    if (this.sprite) {
      this.sprite.destroy();
    }
    this.texture.destroy();
  }
}

