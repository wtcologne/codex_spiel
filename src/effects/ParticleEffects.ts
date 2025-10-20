import Phaser from 'phaser';

/**
 * Visual particle effects
 */
export class ParticleEffects {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /**
   * Create explosion particle effect
   */
  public createExplosion(x: number, y: number, radius: number): void {
    const particleCount = Math.floor(radius / 3);
    const colors = [0xff6600, 0xff8800, 0xffaa00, 0xffcc00];

    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 * i) / particleCount;
      const speed = Phaser.Math.Between(100, 300);
      const color = Phaser.Math.RND.pick(colors);

      const particle = this.scene.add.circle(x, y, Phaser.Math.Between(2, 5), color);
      particle.setDepth(10);

      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;

      this.scene.tweens.add({
        targets: particle,
        x: x + vx * 0.3,
        y: y + vy * 0.3,
        alpha: 0,
        scale: 0,
        duration: 500,
        ease: 'Cubic.easeOut',
        onComplete: () => particle.destroy(),
      });
    }

    // Explosion flash
    const flash = this.scene.add.circle(x, y, radius * 1.5, 0xffffff, 0.8);
    flash.setDepth(9);

    this.scene.tweens.add({
      targets: flash,
      scale: 1.3,
      alpha: 0,
      duration: 200,
      onComplete: () => flash.destroy(),
    });
  }

  /**
   * Create smoke trail for projectile
   */
  public createSmokeTrail(x: number, y: number): void {
    const smoke = this.scene.add.circle(x, y, 3, 0x888888, 0.6);
    smoke.setDepth(4);

    this.scene.tweens.add({
      targets: smoke,
      scale: 2,
      alpha: 0,
      duration: 600,
      ease: 'Cubic.easeOut',
      onComplete: () => smoke.destroy(),
    });
  }

  /**
   * Create damage indicator
   */
  public createDamageText(x: number, y: number, damage: number): void {
    const text = this.scene.add.text(x, y, `-${damage}`, {
      fontSize: '24px',
      color: '#ff0000',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#ffffff',
      strokeThickness: 3,
    });
    text.setOrigin(0.5);
    text.setDepth(50);

    this.scene.tweens.add({
      targets: text,
      y: y - 50,
      alpha: 0,
      duration: 1000,
      ease: 'Cubic.easeOut',
      onComplete: () => text.destroy(),
    });
  }

  /**
   * Create impact effect
   */
  public createImpact(x: number, y: number): void {
    const impactCircle = this.scene.add.circle(x, y, 5, 0xffffff, 1);
    impactCircle.setDepth(10);

    this.scene.tweens.add({
      targets: impactCircle,
      scale: 3,
      alpha: 0,
      duration: 300,
      onComplete: () => impactCircle.destroy(),
    });

    // Debris particles
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8;
      const distance = 30;
      const particle = this.scene.add.circle(x, y, 2, 0x8b7355);
      particle.setDepth(10);

      this.scene.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        alpha: 0,
        duration: 400,
        ease: 'Cubic.easeOut',
        onComplete: () => particle.destroy(),
      });
    }
  }

  /**
   * Create jump dust effect
   */
  public createJumpDust(x: number, y: number): void {
    for (let i = 0; i < 5; i++) {
      const offsetX = Phaser.Math.Between(-10, 10);
      const dust = this.scene.add.circle(x + offsetX, y, 3, 0xcccccc, 0.6);
      dust.setDepth(3);

      this.scene.tweens.add({
        targets: dust,
        y: y + 10,
        alpha: 0,
        scale: 0.3,
        duration: 400,
        onComplete: () => dust.destroy(),
      });
    }
  }

  /**
   * Create wind particles (ambient effect)
   */
  public createWindParticles(wind: number): Phaser.GameObjects.Graphics[] {
    const particles: Phaser.GameObjects.Graphics[] = [];
    
    if (Math.abs(wind) < 0.2) return particles;

    for (let i = 0; i < 10; i++) {
      const particle = this.scene.add.graphics();
      particle.lineStyle(1, 0xffffff, 0.3);
      
      const x = Phaser.Math.Between(0, 1366);
      const y = Phaser.Math.Between(0, 768);
      const length = 15;
      
      particle.lineBetween(x, y, x + length * Math.sign(wind), y);
      particle.setDepth(1);

      // Animate movement
      this.scene.tweens.add({
        targets: particle,
        x: x + wind * 500,
        duration: 3000,
        repeat: -1,
        onRepeat: () => {
          particle.x = 0;
          particle.y = Phaser.Math.Between(0, 768);
        },
      });

      particles.push(particle);
    }

    return particles;
  }
}

