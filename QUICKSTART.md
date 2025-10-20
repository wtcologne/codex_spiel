# Cats vs. Dogs - Quick Start Guide 🐱⚔️🐶

## What You've Got

A fully functional, beautiful 2D artillery game featuring:

### Core Features ✨
- **Procedural Terrain**: Destructible landscapes generated with Perlin noise
- **Two Teams**: Cats (pink) vs. Dogs (blue), 2 units per team
- **4 Weapons**: 
  - Bazooka (unlimited ammo)
  - Grenade (3 shots, 1-5s fuse)
  - Dynamite (1 shot, drops at feet)
  - Push (melee attack with knockback)
- **Physics System**: Realistic ballistics, wind effects, fall damage
- **Bot AI**: Smart opponent with adjustable difficulty
- **Rich Effects**: Particle explosions, smoke trails, damage indicators
- **Sound System**: Web Audio API-based SFX for all actions

### Game Modes
1. **2 Players** - Hot-seat local multiplayer
2. **vs. Bot** - Play against AI

## Running the Game

The dev server is already running! Open your browser and navigate to:

```
http://localhost:3000
```

If you need to restart:
```bash
npm run dev
```

## Controls 🎮

### Movement
- **A / D** - Move left/right
- **W** - Jump
- **S** - Backflip

### Combat
- **Mouse** - Aim your weapon
- **Space (hold)** - Charge shot power, release to fire
- **1 / 2 / 3 / 4** - Select weapon (Bazooka/Grenade/Dynamite/Push)

### Tips
- Wind affects projectile trajectory (shown in HUD)
- Each turn has a 30-second timer
- Fall damage applies after falling >30 pixels
- Watch your angle and power gauge!

## Project Structure

```
src/
├── main.ts              # Entry point
├── config/
│   └── GameConfig.ts    # Game constants & weapon configs
├── types/
│   └── GameTypes.ts     # TypeScript interfaces
├── scenes/
│   ├── MenuScene.ts     # Main menu
│   └── GameScene.ts     # Main gameplay
├── entities/
│   ├── Unit.ts          # Cat/Dog units
│   └── Projectile.ts    # Weapons/projectiles
├── systems/
│   ├── TerrainSystem.ts # Procedural terrain & collision
│   ├── WeaponSystem.ts  # Weapon firing & explosions
│   ├── AIController.ts  # Bot AI logic
│   └── AudioSystem.ts   # Sound effects
├── effects/
│   └── ParticleEffects.ts # Visual effects
└── ui/
    └── HUD.ts           # Heads-up display
```

## Building for Production

```bash
npm run build
```

The built files will be in the `dist/` directory, ready to deploy anywhere!

## Customization Ideas 💡

### Easy Tweaks (in `GameConfig.ts`)
- Adjust weapon damage/radius
- Change turn timer duration
- Modify gravity and physics
- Add more weapons (just copy the JSON structure)

### Advanced Features
- Add more terrain biomes
- Implement water physics
- Create power-ups
- Add rope/grappling hook
- Implement online multiplayer

## Design Philosophy

Following Apple's minimalistic design principles:
- Clean, uncluttered UI
- Smooth animations and transitions
- Intuitive controls
- Beautiful gradient backgrounds
- Clear visual hierarchy

## Technical Highlights

- **TypeScript** for type safety
- **Phaser 3** game engine
- **Vite** for fast dev & build
- **Procedural generation** for infinite replayability
- **Bitmap-based collision** for destructible terrain
- **Ballistic physics simulation** for AI

## Performance

Target: 60 FPS on mid-range hardware
- Optimized terrain rendering
- Efficient particle system
- Smart AI with early termination

---

**Enjoy your game! May the best species win! 🎮**

