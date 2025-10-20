import Phaser from 'phaser';
import { TerrainSystem } from '../systems/TerrainSystem';
import { WeaponSystem } from '../systems/WeaponSystem';
import { AIController } from '../systems/AIController';
import { AudioSystem } from '../systems/AudioSystem';
import { ParticleEffects } from '../effects/ParticleEffects';
import { Unit } from '../entities/Unit';
import { HUD } from '../ui/HUD';
import { Team, WeaponType } from '../types/GameTypes';
import { GameConfig } from '../config/GameConfig';

/**
 * Main game scene
 */
export class GameScene extends Phaser.Scene {
  private terrain!: TerrainSystem;
  private weaponSystem!: WeaponSystem;
  private aiController!: AIController;
  private hud!: HUD;
  private audio!: AudioSystem;
  private effects!: ParticleEffects;
  private windParticles: Phaser.GameObjects.Graphics[] = [];
  
  private units: Unit[] = [];
  private currentTeam: Team = Team.CATS;
  private currentUnitIndex: number = 0;
  private wind: number = 0;
  private turnTimeRemaining: number = GameConfig.TURN_TIME;
  private isChargingShot: boolean = false;
  private shotPower: number = 0;
  private grenadeFuse: number = 2;
  private vsBot: boolean = false;
  private gameEnded: boolean = false;
  
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: {
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    key1: Phaser.Input.Keyboard.Key;
    key2: Phaser.Input.Keyboard.Key;
    key3: Phaser.Input.Keyboard.Key;
    key4: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super({ key: 'GameScene' });
  }

  init(data: { vsBot: boolean }): void {
    this.vsBot = data.vsBot || false;
    this.gameEnded = false;
  }

  create(): void {
    const seed = Date.now();
    
    // Create systems
    this.terrain = new TerrainSystem(this, seed);
    this.hud = new HUD(this);
    this.audio = new AudioSystem();
    this.effects = new ParticleEffects(this);
    
    // Create units
    this.createUnits();
    
    // Initialize weapon system
    this.weaponSystem = new WeaponSystem(this, this.terrain, this.units);
    
    // Initialize AI
    if (this.vsBot) {
      this.aiController = new AIController(this, this.terrain, 1);
    }
    
    // Setup input
    this.setupInput();

    // React to immediate victory checks (e.g., after explosions)
    this.events.on('victoryCheck', () => {
      this.checkGameEnd();
    });
    
    // Generate wind
    this.generateWind();
    
    // Start first turn
    this.startTurn();
    
    // Camera setup
    this.cameras.main.setBounds(0, 0, GameConfig.TERRAIN_WIDTH, GameConfig.TERRAIN_HEIGHT);
    this.cameras.main.setZoom(GameConfig.CAMERA_ZOOM);
  }

  private createUnits(): void {
    // Create Cats team
    for (let i = 0; i < GameConfig.TEAM_SIZE; i++) {
      const pos = this.terrain.findSpawnPosition();
      if (pos) {
        const unit = new Unit(this, pos.x, pos.y, Team.CATS, i, this.terrain);
        this.units.push(unit);
      }
    }
    
    // Create Dogs team
    for (let i = 0; i < GameConfig.TEAM_SIZE; i++) {
      const pos = this.terrain.findSpawnPosition();
      if (pos) {
        const unit = new Unit(this, pos.x, pos.y, Team.DOGS, i, this.terrain);
        this.units.push(unit);
      }
    }
  }

  private setupInput(): void {
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = {
      a: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      w: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      s: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      space: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      key1: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      key2: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      key3: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      key4: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
    };

    // Weapon selection
    this.keys.key1.on('down', () => this.selectWeapon(WeaponType.BAZOOKA));
    this.keys.key2.on('down', () => this.selectWeapon(WeaponType.GRENADE));
    this.keys.key3.on('down', () => this.selectWeapon(WeaponType.DYNAMITE));
    this.keys.key4.on('down', () => this.selectWeapon(WeaponType.PUSH));

    // Jump
    this.keys.w.on('down', () => {
      const unit = this.getCurrentUnit();
      if (unit) {
        unit.jump();
        this.audio.playJump();
      }
    });

    // Backflip
    this.keys.s.on('down', () => {
      const unit = this.getCurrentUnit();
      if (unit) {
        unit.backflip();
        this.audio.playJump();
      }
    });
  }

  private selectWeapon(weaponType: WeaponType): void {
    const unit = this.getCurrentUnit();
    if (!unit || !unit.isActive) return;
    
    unit.selectedWeapon = weaponType;
    this.hud.updateWeapon(weaponType, unit.ammo[weaponType]);
  }

  private generateWind(): void {
    this.wind = Phaser.Math.FloatBetween(GameConfig.WIND_MIN, GameConfig.WIND_MAX);
    this.hud.updateWind(this.wind);
    
    // Clear old wind particles
    this.windParticles.forEach(p => p.destroy());
    this.windParticles = [];
    
    // Only create wind particles if wind is enabled
    if (Math.abs(this.wind) > 0.01) {
      this.windParticles = this.effects.createWindParticles(this.wind);
    }
  }

  private startTurn(): void {
    // Find next alive unit
    let attempts = 0;
    while (attempts < this.units.length) {
      this.currentUnitIndex++;
      if (this.currentUnitIndex >= GameConfig.TEAM_SIZE) {
        this.currentUnitIndex = 0;
        this.currentTeam = this.currentTeam === Team.CATS ? Team.DOGS : Team.CATS;
      }

      const unit = this.getCurrentUnit();
      if (unit && unit.isAlive()) {
        break;
      }
      attempts++;
    }

    const unit = this.getCurrentUnit();
    if (!unit || !unit.isAlive()) {
      this.checkGameEnd();
      return;
    }

    // Activate unit
    this.units.forEach(u => u.setActiveUnit(false));
    unit.setActiveUnit(true);

    // Reset turn
    this.turnTimeRemaining = GameConfig.TURN_TIME;
    this.generateWind();

    // Update HUD
    this.hud.updateWeapon(unit.selectedWeapon, unit.ammo[unit.selectedWeapon]);
    this.hud.showMessage(
      this.currentTeam === Team.CATS ? "🐱 Cats' Turn" : "🐶 Dogs' Turn",
      1500
    );

    // Camera follow
    this.cameras.main.startFollow(unit, true, GameConfig.CAMERA_LERP, GameConfig.CAMERA_LERP);

    // AI turn
    if (this.vsBot && this.currentTeam === Team.DOGS) {
      this.time.delayedCall(1500, () => {
        this.executeAITurn();
      });
    }
  }

  private executeAITurn(): void {
    const unit = this.getCurrentUnit();
    if (!unit) return;

    const enemies = this.units.filter(u => u.team !== this.currentTeam && u.isAlive());
    
    this.aiController.executeTurn(
      unit,
      enemies,
      this.wind,
      (angle, power, fuse) => {
        this.grenadeFuse = fuse;
        this.weaponSystem.fire(unit, angle, power, this.wind, fuse);
        this.waitForProjectiles();
      }
    );
  }

  private getCurrentUnit(): Unit | null {
    const index = this.currentTeam * GameConfig.TEAM_SIZE + this.currentUnitIndex;
    return this.units[index] || null;
  }

  update(time: number, delta: number): void {
    if (this.gameEnded) return;

    // Update weapon system
    this.weaponSystem.update(delta);

    // Check if waiting for projectiles
    if (this.weaponSystem.hasActiveProjectiles()) {
      // Track projectile with camera
      const projectile = this.weaponSystem.getActiveProjectile();
      if (projectile) {
        const pos = projectile.getPosition();
        this.cameras.main.pan(pos.x, pos.y, 100, 'Linear');
      }
      return;
    }

    const unit = this.getCurrentUnit();
    if (!unit || !unit.isActive) return;

    // During bot turn, disable player input completely
    if (this.vsBot && this.currentTeam === Team.DOGS) {
      unit.setVelocityX(0);
      return;
    }

    // Movement
    if (this.keys.a.isDown) {
      unit.move(-1);
    } else if (this.keys.d.isDown) {
      unit.move(1);
    } else {
      unit.setVelocityX(0);
    }

    // Charging shot
    if (this.keys.space.isDown && !this.isChargingShot) {
      this.isChargingShot = true;
      this.shotPower = 0;
    }

    if (this.isChargingShot && this.keys.space.isDown) {
      this.shotPower = Math.min(1.0, this.shotPower + delta / 1000);
      this.hud.updatePower(this.shotPower, true);
      this.hud.updateAngle(unit.getAimAngle(), true);
    }

    if (this.isChargingShot && this.keys.space.isUp) {
      this.fireWeapon();
    }

    // Update turn timer
    this.turnTimeRemaining -= delta / 1000;
    this.hud.updateTimer(this.turnTimeRemaining);

    if (this.turnTimeRemaining <= 0) {
      this.endTurn();
    }
  }

  private fireWeapon(): void {
    const unit = this.getCurrentUnit();
    if (!unit) return;

    const angle = unit.getAimAngle();
    const power = Math.max(0.3, this.shotPower);

    this.weaponSystem.fire(unit, angle, power, this.wind, this.grenadeFuse);
    this.audio.playWeaponFire();

    this.isChargingShot = false;
    this.shotPower = 0;
    this.hud.updatePower(0, false);
    this.hud.updateAngle(0, false);

    // Wait for projectiles to finish
    this.waitForProjectiles();
  }

  private waitForProjectiles(): void {
    const checkProjectiles = () => {
      if (!this.weaponSystem.hasActiveProjectiles()) {
        this.time.delayedCall(1000, () => {
          this.endTurn();
        });
      } else {
        this.time.delayedCall(100, checkProjectiles);
      }
    };
    checkProjectiles();
  }

  private endTurn(): void {
    this.hud.updatePower(0, false);
    this.hud.updateAngle(0, false);
    
    // Check for dead units
    if (this.checkGameEnd()) {
      return;
    }

    this.startTurn();
  }

  private checkGameEnd(): boolean {
    const catsAlive = this.units.filter(u => u.team === Team.CATS && u.isAlive()).length;
    const dogsAlive = this.units.filter(u => u.team === Team.DOGS && u.isAlive()).length;

    if (catsAlive === 0 || dogsAlive === 0) {
      this.gameEnded = true;
      const winner = catsAlive > 0 ? 'CATS' : 'DOGS';
      const emoji = catsAlive > 0 ? '🐱' : '🐶';
      
      this.time.delayedCall(1000, () => {
        this.showEndScreen(winner, emoji);
      });
      
      return true;
    }

    return false;
  }

  private showEndScreen(winner: string, emoji: string): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Play win sound
    this.audio.playWin();

    // Overlay
    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6);
    overlay.setDepth(300);
    overlay.setScrollFactor(0);

    // Winner text
    const winnerText = this.add.text(width / 2, height / 2 - 60, `${emoji} ${winner} WIN! ${emoji}`, {
      fontSize: '64px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 8,
    });
    winnerText.setOrigin(0.5);
    winnerText.setDepth(301);
    winnerText.setScrollFactor(0);

    // Popup panel
    const panel = this.add.rectangle(width / 2, height / 2 + 60, 420, 140, 0x111111, 0.85);
    panel.setStrokeStyle(3, 0xffffff, 0.6);
    panel.setDepth(301);
    panel.setScrollFactor(0);

    const subText = this.add.text(width / 2, height / 2 + 30, 'Spiel beenden oder neu starten?', {
      fontSize: '20px',
      color: '#dddddd',
      fontFamily: 'Arial',
    });
    subText.setOrigin(0.5);
    subText.setDepth(301);
    subText.setScrollFactor(0);

    // Buttons
    const btnRestart = this.add.rectangle(width / 2 - 90, height / 2 + 90, 160, 46, 0xffffff, 0.15);
    btnRestart.setStrokeStyle(2, 0xffffff, 0.8);
    btnRestart.setDepth(301);
    btnRestart.setScrollFactor(0);
    btnRestart.setInteractive({ useHandCursor: true });

    const btnMenu = this.add.rectangle(width / 2 + 90, height / 2 + 90, 160, 46, 0xffffff, 0.15);
    btnMenu.setStrokeStyle(2, 0xffffff, 0.8);
    btnMenu.setDepth(301);
    btnMenu.setScrollFactor(0);
    btnMenu.setInteractive({ useHandCursor: true });

    const txtRestart = this.add.text(btnRestart.x, btnRestart.y, 'Neu starten', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold',
    });
    txtRestart.setOrigin(0.5);
    txtRestart.setDepth(301);
    txtRestart.setScrollFactor(0);

    const txtMenu = this.add.text(btnMenu.x, btnMenu.y, 'Menü', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold',
    });
    txtMenu.setOrigin(0.5);
    txtMenu.setDepth(301);
    txtMenu.setScrollFactor(0);

    btnRestart.on('pointerdown', () => {
      this.audio.playClick();
      this.scene.restart({ vsBot: this.vsBot });
    });
    btnMenu.on('pointerdown', () => {
      this.audio.playClick();
      this.scene.start('MenuScene');
    });

    // Celebration animation
    this.tweens.add({
      targets: winnerText,
      scale: 1.1,
      duration: 500,
      yoyo: true,
      repeat: -1,
    });
  }
}

