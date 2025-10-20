import Phaser from 'phaser';
import { WeaponType } from '../types/GameTypes';
import { Weapons } from '../config/GameConfig';
import { Projectile } from '../entities/Projectile';
import { TerrainSystem } from './TerrainSystem';
import { AudioSystem } from './AudioSystem';
import { Unit } from '../entities/Unit';

/**
 * Manages weapon firing and projectiles
 */
export class WeaponSystem {
  private scene: Phaser.Scene;
  private terrain: TerrainSystem;
  private projectiles: Projectile[] = [];
  private units: Unit[] = [];
  private audio: AudioSystem;

  constructor(scene: Phaser.Scene, terrain: TerrainSystem, units: Unit[]) {
    this.scene = scene;
    this.terrain = terrain;
    this.units = units;
    this.audio = new AudioSystem();
  }

  public fire(
    unit: Unit,
    angle: number,
    power: number,
    wind: number,
    fuse: number = 0
  ): void {
    const weaponType = unit.selectedWeapon;
    const config = Weapons[weaponType];

    // Check ammo
    if (unit.ammo[weaponType] === 0) {
      return;
    }

    // Consume ammo
    if (unit.ammo[weaponType] > 0) {
      unit.ammo[weaponType]--;
    }

    // Special handling for push (melee)
    if (weaponType === WeaponType.PUSH) {
      this.executePush(unit);
      return;
    }

    // Special handling for dynamite
    if (weaponType === WeaponType.DYNAMITE) {
      this.placeDynamite(unit);
      return;
    }

    // Create projectile
    const angleRad = angle * Phaser.Math.DEG_TO_RAD;
    // Emoji override for bazooka: Cats = 🐟, Dogs = 🦴
    const bazookaEmoji = unit.team === 0 ? '🐟' : '🦴';

    const projectile = new Projectile(
      this.scene,
      unit.x,
      unit.y,
      angleRad,
      power,
      weaponType,
      wind,
      this.terrain,
      fuse,
      weaponType === WeaponType.BAZOOKA ? bazookaEmoji : undefined
    );

    projectile.onExplode = (x, y, radius, damage) => {
      this.handleExplosion(x, y, radius, damage);
    };

    this.projectiles.push(projectile);
  }

  private executePush(unit: Unit): void {
    const direction = unit.flipX ? -1 : 1;
    const pushRange = 40;
    const config = Weapons[WeaponType.PUSH];

    // Find nearby enemy units
    for (const target of this.units) {
      if (target.team === unit.team || !target.isAlive()) continue;

      const distance = Phaser.Math.Distance.Between(unit.x, unit.y, target.x, target.y);
      if (distance <= pushRange) {
        // Apply damage
        target.takeDamage(config.explosion.damageCenter);
        
        // Apply knockback
        target.setVelocity(direction * config.recoil, -200);
      }
    }
  }

  private placeDynamite(unit: Unit): void {
    const config = Weapons[WeaponType.DYNAMITE];
    const x = unit.x;
    const y = unit.y + 20;

    // Create emoji dynamite
    const dynamite = this.scene.add.text(x, y, '🧨', {
      fontFamily: 'Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, emoji',
      fontSize: '22px',
    });
    dynamite.setOrigin(0.5);
    dynamite.setDepth(5);

    // Fuse timer (3 seconds)
    this.scene.time.delayedCall(3000, () => {
      this.handleExplosion(x, y, config.explosion.radius, config.explosion.damageCenter);
      dynamite.destroy();
    });
  }

  private handleExplosion(x: number, y: number, radius: number, damage: number): void {
    // Play explosion sound
    this.audio.playExplosion();
    
    // Deform terrain
    this.terrain.explode(x, y, radius);

    // Damage units in range
    for (const unit of this.units) {
      if (!unit.isAlive()) continue;

      const distance = Phaser.Math.Distance.Between(x, y, unit.x, unit.y);
      if (distance <= radius) {
        // Linear falloff
        const damageRatio = 1 - (distance / radius);
        const actualDamage = Math.floor(damage * damageRatio);
        unit.takeDamage(actualDamage);
        
        if (actualDamage > 0) {
          this.audio.playHit();
        }

        // Apply knockback
        const angle = Math.atan2(unit.y - y, unit.x - x);
        const force = 300 * damageRatio;
        unit.setVelocity(
          Math.cos(angle) * force,
          Math.sin(angle) * force - 200
        );
      }
    }

    // Notify scene to check for victory condition immediately
    this.scene.events.emit('victoryCheck');
  }

  public update(delta: number): void {
    // Update all projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const projectile = this.projectiles[i];
      if (projectile.active) {
        projectile.update(delta);
      } else {
        this.projectiles.splice(i, 1);
      }
    }
  }

  public hasActiveProjectiles(): boolean {
    return this.projectiles.length > 0;
  }

  public getActiveProjectile(): Projectile | null {
    return this.projectiles[0] || null;
  }

  public clear(): void {
    for (const projectile of this.projectiles) {
      projectile.destroy();
    }
    this.projectiles = [];
  }
}

