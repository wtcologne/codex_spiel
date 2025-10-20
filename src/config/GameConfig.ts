// Game configuration constants
export const GameConfig = {
  // World physics
  GRAVITY: 980, // 9.8 m/s² scaled to pixels
  TERMINAL_VELOCITY: 1500,
  
  // Teams
  TEAM_SIZE: 2,
  TEAM_NAMES: ['Cats', 'Dogs'],
  TEAM_COLORS: [0xff6b9d, 0x4a90e2], // Pink for cats, blue for dogs
  
  // Unit stats
  UNIT_HP: 100,
  UNIT_SPEED: 120, // pixels per second
  UNIT_JUMP_VELOCITY: -450,
  UNIT_BACKFLIP_VELOCITY: -495, // 1.1x jump
  UNIT_WIDTH: 24,
  UNIT_HEIGHT: 32,
  
  // Fall damage
  FALL_DAMAGE_THRESHOLD: 60, // pixels (reduced sensitivity)
  FALL_DAMAGE_RATE: 0.2, // 1 HP per 5 pixels (much smaller)
  
  // Turn system
  TURN_TIME: 30, // seconds
  
  // Wind
  WIND_MIN: 0.0,
  WIND_MAX: 0.0,
  WIND_ACCEL_FACTOR: 0, // Wind influence on projectiles (disabled)
  
  // Terrain
  TERRAIN_WIDTH: 1366,
  TERRAIN_HEIGHT: 768,
  SPAWN_MIN_DISTANCE: 80,
  
  // Camera
  CAMERA_LERP: 0.1,
  CAMERA_ZOOM: 1.0,
};

// Weapon configurations
export interface WeaponConfig {
  name: string;
  ammo: number; // -1 for infinite
  projectile: {
    speed: number;
    gravity: number;
    windFactor: number;
  };
  explosion: {
    radius: number;
    damageCenter: number;
    damageFalloff: 'linear';
  };
  recoil: number;
}

export const Weapons: Record<string, WeaponConfig> = {
  bazooka: {
    name: 'Bazooka',
    ammo: -1,
    projectile: { speed: 850, gravity: 980, windFactor: 0.0 },
    explosion: { radius: 45, damageCenter: 85, damageFalloff: 'linear' },
    recoil: 0.0,
  },
  grenade: {
    name: 'Grenade',
    ammo: 3,
    projectile: { speed: 550, gravity: 980, windFactor: 0.0 },
    explosion: { radius: 55, damageCenter: 110, damageFalloff: 'linear' },
    recoil: 0.0,
  },
  dynamite: {
    name: 'Dynamite',
    ammo: 1,
    projectile: { speed: 0, gravity: 980, windFactor: 0.0 },
    explosion: { radius: 65, damageCenter: 130, damageFalloff: 'linear' },
    recoil: 0.0,
  },
  push: {
    name: 'Push',
    ammo: -1,
    projectile: { speed: 0, gravity: 0, windFactor: 0.0 },
    explosion: { radius: 30, damageCenter: 15, damageFalloff: 'linear' },
    recoil: 300.0,
  },
};

