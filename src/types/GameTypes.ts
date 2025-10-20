// Core game types
export interface Vector2 {
  x: number;
  y: number;
}

export enum Team {
  CATS = 0,
  DOGS = 1,
}

export enum UnitType {
  CAT = 'cat',
  DOG = 'dog',
}

export enum WeaponType {
  BAZOOKA = 'bazooka',
  GRENADE = 'grenade',
  DYNAMITE = 'dynamite',
  PUSH = 'push',
}

export interface GameState {
  seed: number;
  currentTeam: Team;
  currentUnitIndex: number;
  turnTimeRemaining: number;
  wind: number;
  roundNumber: number;
}

export interface UnitState {
  id: string;
  team: Team;
  type: UnitType;
  hp: number;
  maxHp: number;
  position: Vector2;
  alive: boolean;
  selectedWeapon: WeaponType;
  ammo: Record<WeaponType, number>;
}

