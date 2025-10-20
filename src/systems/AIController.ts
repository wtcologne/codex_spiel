import Phaser from 'phaser';
import { Unit } from '../entities/Unit';
import { TerrainSystem } from './TerrainSystem';
import { WeaponType } from '../types/GameTypes';
import { Weapons } from '../config/GameConfig';

/**
 * Simple AI controller for bot units
 */
export class AIController {
  private scene: Phaser.Scene;
  private terrain: TerrainSystem;
  private difficulty: number; // 0 = easy, 1 = medium, 2 = hard

  constructor(scene: Phaser.Scene, terrain: TerrainSystem, difficulty: number = 1) {
    this.scene = scene;
    this.terrain = terrain;
    this.difficulty = difficulty;
  }

  /**
   * AI decision making for a turn
   */
  public executeTurn(
    unit: Unit,
    enemies: Unit[],
    wind: number,
    onFire: (angle: number, power: number, fuse: number) => void
  ): void {
    // Wait a moment to simulate thinking
    this.scene.time.delayedCall(800, () => {
      // Find best target
      const target = this.findBestTarget(unit, enemies);
      if (!target) {
        // No valid target, skip turn
        console.log('AI: No valid target found');
        return;
      }

      // Calculate shot
      const shot = this.calculateShot(unit, target, wind);
      if (!shot) {
        console.log('AI: No valid shot found');
        return;
      }

      // Apply difficulty-based error
      const angleError = this.getAngleError();
      const powerError = this.getPowerError();

      const finalAngle = shot.angle + angleError;
      const finalPower = Math.max(0.3, Math.min(1.0, shot.power + powerError));

      console.log(`AI firing: angle=${finalAngle.toFixed(1)}°, power=${finalPower.toFixed(2)}`);
      
      // Fire!
      onFire(finalAngle, finalPower, shot.fuse);
    });
  }

  private findBestTarget(unit: Unit, enemies: Unit[]): Unit | null {
    let bestTarget: Unit | null = null;
    let minDistance = Infinity;

    for (const enemy of enemies) {
      if (!enemy.isAlive()) continue;

      // Check line of sight (simplified)
      if (!this.hasLineOfSight(unit, enemy)) continue;

      const distance = Phaser.Math.Distance.Between(unit.x, unit.y, enemy.x, enemy.y);
      if (distance < minDistance) {
        minDistance = distance;
        bestTarget = enemy;
      }
    }

    return bestTarget;
  }

  private hasLineOfSight(from: Unit, to: Unit): boolean {
    // Simple check: if target is not buried in terrain
    return !this.terrain.isColliding(to.x, to.y);
  }

  private calculateShot(
    shooter: Unit,
    target: Unit,
    wind: number
  ): { angle: number; power: number; fuse: number } | null {
    const weaponType = shooter.selectedWeapon;
    const config = Weapons[weaponType];

    // Discrete search over angles and powers
    let bestAngle = 45;
    let bestPower = 0.7;
    let bestDistance = Infinity;

    const angleStep = 5;
    const powerStep = 0.1;

    for (let angleDeg = 10; angleDeg <= 80; angleDeg += angleStep) {
      for (let power = 0.3; power <= 1.0; power += powerStep) {
        const landing = this.simulateTrajectory(
          shooter.x,
          shooter.y,
          angleDeg,
          power,
          wind,
          config.projectile.speed,
          config.projectile.gravity,
          config.projectile.windFactor
        );

        if (!landing) continue;

        const distance = Phaser.Math.Distance.Between(landing.x, landing.y, target.x, target.y);

        // Check self-damage risk
        const selfDistance = Phaser.Math.Distance.Between(landing.x, landing.y, shooter.x, shooter.y);
        if (selfDistance < config.explosion.radius * 1.2) {
          continue; // Too risky
        }

        if (distance < bestDistance) {
          bestDistance = distance;
          bestAngle = angleDeg;
          bestPower = power;
        }
      }
    }

    // If we found any decent shot, even if not perfect, take it
    if (bestDistance < Infinity) {
      return {
        angle: bestAngle,
        power: Math.min(1.0, Math.max(0.5, bestPower)),
        fuse: weaponType === WeaponType.GRENADE ? 2 : 0,
      };
    }

    // Fallback: shoot at 45° with medium power
    return {
      angle: 45,
      power: 0.75,
      fuse: weaponType === WeaponType.GRENADE ? 2 : 0,
    };
  }

  private simulateTrajectory(
    startX: number,
    startY: number,
    angleDeg: number,
    power: number,
    wind: number,
    speed: number,
    gravity: number,
    windFactor: number
  ): Phaser.Math.Vector2 | null {
    const angleRad = angleDeg * Phaser.Math.DEG_TO_RAD;
    let vx = Math.cos(angleRad) * speed * power;
    let vy = Math.sin(angleRad) * speed * power;
    let x = startX;
    let y = startY;

    const dt = 1 / 60; // 60 FPS
    const maxSteps = 300; // 5 seconds max

    for (let step = 0; step < maxSteps; step++) {
      // Apply wind
      vx += wind * windFactor * dt;
      
      // Apply gravity
      vy += gravity * dt;

      // Update position
      x += vx * dt;
      y += vy * dt;

      // Check collision
      if (this.terrain.isColliding(x, y) || y > 768) {
        return new Phaser.Math.Vector2(x, y);
      }

      // Out of bounds
      if (x < 0 || x > 1366) {
        return null;
      }
    }

    return null;
  }

  private getAngleError(): number {
    switch (this.difficulty) {
      case 0: // Easy
        return Phaser.Math.Between(-15, 15);
      case 1: // Medium
        return Phaser.Math.Between(-8, 8);
      case 2: // Hard
        return Phaser.Math.Between(-3, 3);
      default:
        return 0;
    }
  }

  private getPowerError(): number {
    switch (this.difficulty) {
      case 0: // Easy
        return Phaser.Math.FloatBetween(-0.2, 0.2);
      case 1: // Medium
        return Phaser.Math.FloatBetween(-0.1, 0.1);
      case 2: // Hard
        return Phaser.Math.FloatBetween(-0.05, 0.05);
      default:
        return 0;
    }
  }

}

