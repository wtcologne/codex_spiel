import Phaser from 'phaser';
import { WeaponType } from '../types/GameTypes';
import { Weapons, WeaponConfig } from '../config/GameConfig';
import { TerrainSystem } from '../systems/TerrainSystem';
import { ParticleEffects } from '../effects/ParticleEffects';

/**
 * Represents a fired projectile (Bazooka, Grenade)
 */
export class Projectile extends Phaser.GameObjects.Arc {
  private config: WeaponConfig;
  private velocityX: number;
  private velocityY: number;
  private wind: number;
  private terrain: TerrainSystem;
  private fuse: number; // For grenades
  private hasExploded: boolean = false;
  private effects: ParticleEffects;
  private smokeTimer: number = 0;
  private symbolText: Phaser.GameObjects.Text;
  public onExplode?: (x: number, y: number, radius: number, damage: number) => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    angle: number,
    power: number,
    weaponType: WeaponType,
    wind: number,
    terrain: TerrainSystem,
    fuse: number = 0,
    symbolOverride?: string
  ) {
    const color = weaponType === WeaponType.BAZOOKA ? 0xff0000 : 0x333333;
    super(scene, x, y, 4, 0, 360, false, color, 0); // arc invisible; we render a text symbol

    this.config = Weapons[weaponType];
    this.wind = wind;
    this.terrain = terrain;
    this.fuse = fuse;
    this.effects = new ParticleEffects(scene);

    // Calculate initial velocity
    const speed = this.config.projectile.speed * power;
    this.velocityX = Math.cos(angle) * speed;
    this.velocityY = Math.sin(angle) * speed;

    scene.add.existing(this);
    this.setDepth(5);

    // Symbol based on weapon type (ASCII to avoid encoding issues)
    const symbol = symbolOverride ?? ((): string => {
      switch (weaponType) {
        case WeaponType.BAZOOKA:
          return '>';
        case WeaponType.GRENADE:
          return 'o';
        default:
          return '*';
      }
    })();
    this.symbolText = scene.add.text(x, y, symbol, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '18px',
      color: '#ffffff',
    });
    this.symbolText.setOrigin(0.5);
    this.symbolText.setDepth(6);
  }

  public update(delta: number): void {
    if (this.hasExploded) return;

    const dt = delta / 1000;

    // Apply wind
    this.velocityX += this.wind * this.config.projectile.windFactor * dt;

    // Apply gravity
    this.velocityY += this.config.projectile.gravity * dt;

    // Update position
    this.x += this.velocityX * dt;
    this.y += this.velocityY * dt;

    // Create smoke trail
    this.smokeTimer += delta;
    if (this.smokeTimer > 50) {
      this.effects.createSmokeTrail(this.x, this.y);
      this.smokeTimer = 0;
    }

    // Sync symbol position
    this.symbolText.setPosition(this.x, this.y);

    // Check fuse for grenades
    if (this.fuse > 0) {
      this.fuse -= dt;
      if (this.fuse <= 0) {
        this.explode();
        return;
      }
    }

    // Check collision with terrain or bounds
    if (this.terrain.isColliding(this.x, this.y) ||
        this.x < 0 || this.x > 1366 ||
        this.y > 768) {
      this.explode();
    }
  }

  private explode(): void {
    if (this.hasExploded) return;
    this.hasExploded = true;

    const { radius, damageCenter } = this.config.explosion;

    // Trigger explosion callback
    if (this.onExplode) {
      this.onExplode(this.x, this.y, radius, damageCenter);
    }

    // Enhanced visual effects
    this.effects.createExplosion(this.x, this.y, radius);
    this.effects.createImpact(this.x, this.y);

    this.symbolText.destroy();
    this.destroy();
  }

  public getPosition(): Phaser.Math.Vector2 {
    return new Phaser.Math.Vector2(this.x, this.y);
  }
}

