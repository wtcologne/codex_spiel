import Phaser from 'phaser';
import { Team, UnitType, WeaponType } from '../types/GameTypes';
import { GameConfig, Weapons } from '../config/GameConfig';
import { TerrainSystem } from '../systems/TerrainSystem';
import { ParticleEffects } from '../effects/ParticleEffects';

/**
 * Represents a playable unit (Cat or Dog)
 */
export class Unit extends Phaser.Physics.Arcade.Sprite {
  public unitId: string;
  public team: Team;
  public unitType: UnitType;
  public hp: number;
  public maxHp: number;
  public selectedWeapon: WeaponType;
  public ammo: Record<WeaponType, number>;
  public isActive: boolean = false;
  
  private terrain: TerrainSystem;
  private fallStartY: number = 0;
  private isFalling: boolean = false;
  private aimAngle: number = 45;
  private aimLine: Phaser.GameObjects.Line | null = null;
  private hpBar: Phaser.GameObjects.Graphics | null = null;
  private nameText: Phaser.GameObjects.Text | null = null;
  private effects: ParticleEffects;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    team: Team,
    index: number,
    terrain: TerrainSystem
  ) {
    // Generate a minimal cat/dog sprite procedurally (Apple-like, clean shapes)
    const key = `unit_${team}_${index}`;
    const graphics = scene.make.graphics({ x: 0, y: 0 }, false);

    const color = GameConfig.TEAM_COLORS[team];
    const w = 28;
    const h = 34;

    // Body (rounded rectangle)
    graphics.fillStyle(color, 1);
    graphics.fillRoundedRect(2, 6, w - 4, h - 10, 8);

    // Head
    graphics.fillStyle(color, 1);
    graphics.fillCircle(w / 2, 12, 10);

    // Species-specific features
    if (team === Team.CATS) {
      // Cat ears (triangles)
      graphics.fillStyle(color, 1);
      graphics.fillTriangle(w / 2 - 8, 6, w / 2 - 2, 0, w / 2 - 1, 8);
      graphics.fillTriangle(w / 2 + 8, 6, w / 2 + 2, 0, w / 2 + 1, 8);
      // Whiskers (minimal lines)
      graphics.lineStyle(1, 0xffffff, 0.9);
      graphics.lineBetween(w / 2 - 4, 12, w / 2 - 10, 11);
      graphics.lineBetween(w / 2 - 4, 14, w / 2 - 10, 14);
      graphics.lineBetween(w / 2 + 4, 12, w / 2 + 10, 11);
      graphics.lineBetween(w / 2 + 4, 14, w / 2 + 10, 14);
    } else {
      // Dog ears (droopy)
      graphics.fillStyle(color, 1);
      graphics.fillRoundedRect(w / 2 - 12, 2, 6, 10, 3);
      graphics.fillRoundedRect(w / 2 + 6, 2, 6, 10, 3);
      // Nose
      graphics.fillStyle(0x222222, 1);
      graphics.fillCircle(w / 2, 15, 2);
    }

    // Eyes (small white)
    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(w / 2 - 3, 10, 1.5);
    graphics.fillCircle(w / 2 + 3, 10, 1.5);

    // Feet (subtle)
    graphics.fillStyle(0x000000, 0.15);
    graphics.fillRoundedRect(6, h - 6, w - 12, 3, 2);

    graphics.generateTexture(key, w, h);
    graphics.destroy();

    super(scene, x, y, key);
    
    this.unitId = `${team}_${index}`;
    this.team = team;
    this.unitType = team === Team.CATS ? UnitType.CAT : UnitType.DOG;
    this.hp = GameConfig.UNIT_HP;
    this.maxHp = GameConfig.UNIT_HP;
    this.selectedWeapon = WeaponType.BAZOOKA;
    this.terrain = terrain;
    this.effects = new ParticleEffects(scene);

    // Initialize ammo
    this.ammo = {
      [WeaponType.BAZOOKA]: -1,
      [WeaponType.GRENADE]: Weapons.grenade.ammo,
      [WeaponType.DYNAMITE]: Weapons.dynamite.ammo,
      [WeaponType.PUSH]: -1,
    };

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this.setBounce(0.2);
    this.setDrag(100, 0);

    // Create HP bar
    this.createHPBar();
    
    // Create name label
    const name = team === Team.CATS ? '🐱 Cat' : '🐶 Dog';
    this.nameText = scene.add.text(x, y - 40, name, {
      fontSize: '12px',
      color: '#fff',
      backgroundColor: `#${GameConfig.TEAM_COLORS[team].toString(16)}`,
      padding: { x: 4, y: 2 },
    });
    this.nameText.setOrigin(0.5);
  }

  private createHPBar(): void {
    this.hpBar = this.scene.add.graphics();
    this.updateHPBar();
  }

  private updateHPBar(): void {
    if (!this.hpBar) return;

    this.hpBar.clear();
    
    const barWidth = 30;
    const barHeight = 4;
    const x = this.x - barWidth / 2;
    const y = this.y - 20;

    // Background
    this.hpBar.fillStyle(0x000000, 0.5);
    this.hpBar.fillRect(x, y, barWidth, barHeight);

    // HP fill
    const hpPercent = Math.max(0, this.hp / this.maxHp);
    const color = hpPercent > 0.5 ? 0x00ff00 : hpPercent > 0.25 ? 0xffff00 : 0xff0000;
    this.hpBar.fillStyle(color, 1);
    this.hpBar.fillRect(x, y, barWidth * hpPercent, barHeight);
  }

  public setActiveUnit(active: boolean): void {
    this.isActive = active;
    
    if (active) {
      this.setTint(0xffffff);
      this.showAimLine();
    } else {
      this.clearTint();
      this.hideAimLine();
    }
  }

  private showAimLine(): void {
    if (!this.aimLine) {
      this.aimLine = this.scene.add.line(0, 0, 0, 0, 0, 0, 0xffffff, 0.8);
      this.aimLine.setLineWidth(2);
      this.aimLine.setDepth(10);
    }
    this.updateAimLine();
  }

  private hideAimLine(): void {
    if (this.aimLine) {
      this.aimLine.setVisible(false);
    }
  }

  public updateAimLine(): void {
    if (!this.aimLine || !this.isActive) return;

    const pointer = this.scene.input.activePointer;
    const dx = pointer.worldX - this.x;
    const dy = pointer.worldY - this.y;
    this.aimAngle = Math.atan2(dy, dx) * Phaser.Math.RAD_TO_DEG;

    const length = 60;
    const endX = this.x + Math.cos(this.aimAngle * Phaser.Math.DEG_TO_RAD) * length;
    const endY = this.y + Math.sin(this.aimAngle * Phaser.Math.DEG_TO_RAD) * length;

    this.aimLine.setTo(this.x, this.y, endX, endY);
    this.aimLine.setVisible(true);
  }

  public getAimAngle(): number {
    return this.aimAngle;
  }

  public move(direction: number): void {
    if (!this.isActive) return;
    this.setVelocityX(direction * GameConfig.UNIT_SPEED);
    this.setFlipX(direction < 0);
  }

  public jump(): void {
    if (!this.isActive || !this.body) return;
    
    // Check if on ground
    if (this.body.touching.down || this.isOnTerrain()) {
      this.setVelocityY(GameConfig.UNIT_JUMP_VELOCITY);
      this.effects.createJumpDust(this.x, this.y + GameConfig.UNIT_HEIGHT / 2);
    }
  }

  public backflip(): void {
    if (!this.isActive || !this.body) return;
    
    if (this.body.touching.down || this.isOnTerrain()) {
      const direction = this.flipX ? 1 : -1;
      this.setVelocity(direction * GameConfig.UNIT_SPEED * 1.5, GameConfig.UNIT_BACKFLIP_VELOCITY);
      this.effects.createJumpDust(this.x, this.y + GameConfig.UNIT_HEIGHT / 2);
    }
  }

  private isOnTerrain(): boolean {
    return this.terrain.isColliding(this.x, this.y + GameConfig.UNIT_HEIGHT / 2 + 2);
  }

  public takeDamage(amount: number): void {
    this.hp = Math.max(0, this.hp - amount);
    this.updateHPBar();

    // Show damage text
    if (amount > 0) {
      this.effects.createDamageText(this.x, this.y - 20, amount);
    }

    // Flash effect
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => {
      if (this.hp > 0) {
        this.clearTint();
        if (this.isActive) {
          this.setTint(0xffffff);
        }
      } else {
        this.die();
      }
    });
  }

  private die(): void {
    this.setActive(false);
    this.setVisible(false);
    if (this.hpBar) this.hpBar.setVisible(false);
    if (this.nameText) this.nameText.setVisible(false);
    if (this.aimLine) this.aimLine.setVisible(false);
  }

  public isAlive(): boolean {
    return this.hp > 0;
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);

    // Terrain collision
    if (this.body) {
      const bodyBottom = this.y + GameConfig.UNIT_HEIGHT / 2;
      
      if (this.terrain.isColliding(this.x, bodyBottom)) {
        // Find surface and snap to it
        let surfaceY = bodyBottom;
        for (let y = Math.floor(bodyBottom); y >= 0; y--) {
          if (!this.terrain.isColliding(this.x, y)) {
            surfaceY = y;
            break;
          }
        }
        this.y = surfaceY - GameConfig.UNIT_HEIGHT / 2;
        this.setVelocityY(0);
        
        // Calculate fall damage
        if (this.isFalling && this.fallStartY > 0) {
          const fallDistance = this.y - this.fallStartY;
          if (fallDistance > GameConfig.FALL_DAMAGE_THRESHOLD) {
            const damage = Math.floor((fallDistance - GameConfig.FALL_DAMAGE_THRESHOLD) * GameConfig.FALL_DAMAGE_RATE);
            if (damage > 0) {
              this.takeDamage(damage);
            }
          }
        }
        this.isFalling = false;
      } else if (this.body.velocity.y > 50) {
        if (!this.isFalling) {
          this.fallStartY = this.y;
          this.isFalling = true;
        }
      }
    }

    // Update UI elements
    this.updateHPBar();
    if (this.nameText) {
      this.nameText.setPosition(this.x, this.y - 40);
    }
    if (this.isActive) {
      this.updateAimLine();
    }
  }

  public destroy(): void {
    if (this.hpBar) this.hpBar.destroy();
    if (this.nameText) this.nameText.destroy();
    if (this.aimLine) this.aimLine.destroy();
    super.destroy();
  }
}

