import Phaser from 'phaser';
import { Unit } from '../entities/Unit';
import { GameConfig } from '../config/GameConfig';
import { WeaponType } from '../types/GameTypes';
import { Weapons } from '../config/GameConfig';

/**
 * Heads-up display for game information
 */
export class HUD {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  
  // UI elements
  private timerText: Phaser.GameObjects.Text | null = null;
  private windText: Phaser.GameObjects.Text | null = null;
  private windArrow: Phaser.GameObjects.Triangle | null = null;
  private weaponText: Phaser.GameObjects.Text | null = null;
  private powerBar: Phaser.GameObjects.Graphics | null = null;
  private angleText: Phaser.GameObjects.Text | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0);
    this.container.setDepth(100);
    
    this.createHUD();
  }

  private createHUD(): void {
    const width = 1366;
    const padding = 20;

    // Background panel
    const panel = this.scene.add.graphics();
    panel.fillStyle(0x000000, 0.7);
    panel.fillRoundedRect(0, 0, width, 60, 0);
    this.container.add(panel);

    // Timer
    this.timerText = this.scene.add.text(padding, 20, 'Time: 30', {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold',
    });
    this.timerText.setOrigin(0, 0.5);
    this.container.add(this.timerText);

    // Wind indicator
    this.windText = this.scene.add.text(width / 2, 20, 'Wind: 0.0', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'Arial',
    });
    this.windText.setOrigin(0.5, 0.5);
    this.container.add(this.windText);

    this.windArrow = this.scene.add.triangle(
      width / 2 + 80,
      20,
      0, 10,
      20, 0,
      0, -10,
      0xffffff
    );
    this.container.add(this.windArrow);

    // Weapon
    this.weaponText = this.scene.add.text(width - padding, 20, 'Bazooka', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'Arial',
    });
    this.weaponText.setOrigin(1, 0.5);
    this.container.add(this.weaponText);

    // Power bar (initially hidden)
    this.powerBar = this.scene.add.graphics();
    this.powerBar.setVisible(false);
    this.container.add(this.powerBar);

    // Angle text
    this.angleText = this.scene.add.text(width - padding, 50, '', {
      fontSize: '16px',
      color: '#ffff00',
      fontFamily: 'Arial',
    });
    this.angleText.setOrigin(1, 0.5);
    this.angleText.setVisible(false);
    this.container.add(this.angleText);
  }

  public updateTimer(seconds: number): void {
    if (!this.timerText) return;
    
    const color = seconds <= 10 ? '#ff0000' : '#ffffff';
    this.timerText.setColor(color);
    this.timerText.setText(`Time: ${Math.ceil(seconds)}`);
  }

  public updateWind(wind: number): void {
    if (!this.windText || !this.windArrow) return;

    // Hide wind display when wind is disabled
    if (Math.abs(wind) < 0.01) {
      this.windText.setVisible(false);
      this.windArrow.setVisible(false);
      return;
    }

    this.windText.setVisible(true);
    this.windText.setText(`Wind: ${wind.toFixed(1)}`);
    
    // Update arrow direction and visibility
    if (Math.abs(wind) < 0.1) {
      this.windArrow.setVisible(false);
    } else {
      this.windArrow.setVisible(true);
      this.windArrow.setScale(Math.abs(wind), 1);
      if (wind < 0) {
        this.windArrow.setScale(-Math.abs(wind), 1);
      }
    }
  }

  public updateWeapon(weaponType: WeaponType, ammo: number): void {
    if (!this.weaponText) return;

    const weapon = Weapons[weaponType];
    const ammoText = ammo === -1 ? '∞' : ammo.toString();
    this.weaponText.setText(`${weapon.name} [${ammoText}]`);
  }

  public updatePower(power: number, visible: boolean): void {
    if (!this.powerBar) return;

    this.powerBar.clear();
    
    if (!visible) {
      this.powerBar.setVisible(false);
      return;
    }

    this.powerBar.setVisible(true);

    const barWidth = 200;
    const barHeight = 20;
    const x = 1366 / 2 - barWidth / 2;
    const y = 70;

    // Background
    this.powerBar.fillStyle(0x333333, 0.8);
    this.powerBar.fillRect(x, y, barWidth, barHeight);

    // Power fill
    const color = power < 0.3 ? 0xffff00 : power < 0.7 ? 0xff8800 : 0xff0000;
    this.powerBar.fillStyle(color, 1);
    this.powerBar.fillRect(x, y, barWidth * power, barHeight);

    // Border
    this.powerBar.lineStyle(2, 0xffffff, 1);
    this.powerBar.strokeRect(x, y, barWidth, barHeight);
  }

  public updateAngle(angle: number, visible: boolean): void {
    if (!this.angleText) return;

    this.angleText.setVisible(visible);
    if (visible) {
      this.angleText.setText(`Angle: ${Math.round(angle)}°`);
    }
  }

  public showMessage(message: string, duration: number = 2000): void {
    const text = this.scene.add.text(1366 / 2, 768 / 2, message, {
      fontSize: '48px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
    });
    text.setOrigin(0.5);
    text.setDepth(200);
    text.setAlpha(0);

    this.scene.tweens.add({
      targets: text,
      alpha: 1,
      duration: 300,
      yoyo: true,
      hold: duration - 600,
      onComplete: () => text.destroy(),
    });
  }

  public destroy(): void {
    this.container.destroy();
  }
}

