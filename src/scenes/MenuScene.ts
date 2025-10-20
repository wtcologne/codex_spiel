import Phaser from 'phaser';
import { AudioSystem } from '../systems/AudioSystem';

/**
 * Main menu scene
 */
export class MenuScene extends Phaser.Scene {
  private audio!: AudioSystem;
  
  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    this.audio = new AudioSystem();

    // Background
    this.add.rectangle(width / 2, height / 2, width, height, 0x667eea);

    // Title
    const title = this.add.text(width / 2, height / 3, 'CATS vs. DOGS', {
      fontSize: '72px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 8,
    });
    title.setOrigin(0.5);

    // Subtitle
    const subtitle = this.add.text(width / 2, height / 3 + 80, '🐱 ⚔️ 🐶', {
      fontSize: '48px',
    });
    subtitle.setOrigin(0.5);

    // Buttons container
    const buttonY = height / 2 + 80;
    const buttonSpacing = 80;

    // 2 Player button
    this.createButton(
      width / 2,
      buttonY,
      '2 Players',
      () => this.startGame(false)
    );

    // vs Bot button
    this.createButton(
      width / 2,
      buttonY + buttonSpacing,
      'vs. Bot',
      () => this.startGame(true)
    );

    // Instructions
    const instructions = [
      'Controls:',
      'A/D - Move  •  W - Jump  •  S - Backflip',
      'Mouse - Aim  •  Space - Fire',
      '1/2/3/4 - Weapons',
    ];

    let instructionY = height - 150;
    instructions.forEach(line => {
      const text = this.add.text(width / 2, instructionY, line, {
        fontSize: line === 'Controls:' ? '20px' : '16px',
        color: '#ffffff',
        fontFamily: 'Arial',
        align: 'center',
      });
      text.setOrigin(0.5);
      instructionY += line === 'Controls:' ? 35 : 25;
    });

    // Floating animation for title
    this.tweens.add({
      targets: title,
      y: height / 3 - 10,
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private createButton(
    x: number,
    y: number,
    text: string,
    callback: () => void
  ): void {
    const buttonWidth = 300;
    const buttonHeight = 60;

    // Button background
    const bg = this.add.rectangle(x, y, buttonWidth, buttonHeight, 0xffffff, 0.2);
    bg.setStrokeStyle(3, 0xffffff);
    bg.setInteractive({ useHandCursor: true });

    // Button text
    const label = this.add.text(x, y, text, {
      fontSize: '28px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold',
    });
    label.setOrigin(0.5);

    // Hover effects
    bg.on('pointerover', () => {
      bg.setFillStyle(0xffffff, 0.4);
      this.tweens.add({
        targets: [bg, label],
        scale: 1.05,
        duration: 100,
      });
    });

    bg.on('pointerout', () => {
      bg.setFillStyle(0xffffff, 0.2);
      this.tweens.add({
        targets: [bg, label],
        scale: 1.0,
        duration: 100,
      });
    });

    bg.on('pointerdown', () => {
      this.audio.playClick();
      this.tweens.add({
        targets: [bg, label],
        scale: 0.95,
        duration: 50,
        yoyo: true,
        onComplete: callback,
      });
    });
  }

  private startGame(vsBot: boolean): void {
    this.scene.start('GameScene', { vsBot });
  }
}

