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
  private trees: Phaser.GameObjects.Container[] = [];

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

    // Colors: surface brown, deeper greener
    const surfaceBrown = { r: 139, g: 90, b: 43 }; // #8B5A2B
    const deepGreen = { r: 46, g: 139, b: 87 };   // #2E8B57
    const topSoilThickness = 12; // pixels of solid brown at the surface
    const greenDepth = 220;      // depth over which we blend to green

    // Generate terrain silhouette and color
    for (let x = 0; x < this.width; x++) {
      // Height profile using layered noise
      const noiseValue = noise.fbm(x, 4, 0.5);
      const terrainHeight = Math.floor(this.height * 0.42 + noiseValue * this.height * 0.28);

      for (let y = 0; y < this.height; y++) {
        const index = y * this.width + x;
        const imgIndex = index * 4;

        if (y >= terrainHeight) {
          this.pixelData[index] = 1;

          const depth = y - terrainHeight;
          let r: number, g: number, b: number;

          if (depth <= topSoilThickness) {
            // Solid brown band at the top
            r = surfaceBrown.r; g = surfaceBrown.g; b = surfaceBrown.b;
          } else {
            // Blend from brown to green as we go deeper
            const t = Math.max(0, Math.min(1, (depth - topSoilThickness) / greenDepth));
            r = Math.floor(surfaceBrown.r + (deepGreen.r - surfaceBrown.r) * t);
            g = Math.floor(surfaceBrown.g + (deepGreen.g - surfaceBrown.g) * t);
            b = Math.floor(surfaceBrown.b + (deepGreen.b - surfaceBrown.b) * t);
          }

          imageData.data[imgIndex] = r;
          imageData.data[imgIndex + 1] = g;
          imageData.data[imgIndex + 2] = b;
          imageData.data[imgIndex + 3] = 255;
        } else {
          this.pixelData[index] = 0;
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

    // Add decorative trees on the surface
    this.placeTrees();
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
    this.trees.forEach(t => t.destroy());
  }

  /**
   * Place simple decorative trees across the terrain surface
   */
  private placeTrees(count: number = 12, minSpacing: number = 90): void {
    // Clear old trees
    this.trees.forEach(t => t.destroy());
    this.trees = [];

    const positions: number[] = [];
    const tryCount = count * 5;
    for (let i = 0; i < tryCount && positions.length < count; i++) {
      const x = Phaser.Math.Between(80, this.width - 80);
      if (positions.every(px => Math.abs(px - x) >= minSpacing)) {
        const surfaceY = this.getHeightAt(x);
        // Only place if there's solid ground and it's not too low
        if (surfaceY > 0 && surfaceY < this.height - 60) {
          positions.push(x);
        }
      }
    }

    positions.forEach(x => {
      const y = this.getHeightAt(x);
      const tree = this.createTreeAt(x, y);
      tree.setDepth(-0.5); // behind units, above terrain
      this.trees.push(tree);
    });
  }

  private createTreeAt(x: number, surfaceY: number): Phaser.GameObjects.Container {
    const container = this.scene.add.container(0, 0);

    // Randomize tree size a bit
    const trunkHeight = Phaser.Math.Between(26, 40);
    const trunkWidth = Phaser.Math.Between(6, 8);
    const canopyRadius = Phaser.Math.Between(14, 22);

    // Trunk
    const trunk = this.scene.add.rectangle(
      x,
      surfaceY - trunkHeight / 2,
      trunkWidth,
      trunkHeight,
      0x8b5a2b
    );

    // Canopy: three overlapping circles for a simple crown
    const canopy1 = this.scene.add.circle(x, surfaceY - trunkHeight - canopyRadius * 0.2, canopyRadius, 0x2e8b57);
    const canopy2 = this.scene.add.circle(x - canopyRadius * 0.6, surfaceY - trunkHeight + 4, canopyRadius * 0.8, 0x3aa76d);
    const canopy3 = this.scene.add.circle(x + canopyRadius * 0.6, surfaceY - trunkHeight + 4, canopyRadius * 0.8, 0x3aa76d);

    container.add([trunk, canopy1, canopy2, canopy3]);
    return container;
  }
}

