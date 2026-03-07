'use client';

import { useEffect, useRef } from 'react';
import type * as Phaser from 'phaser';
import type { CombatState, TowerState } from '../engine/state';

interface GameCanvasProps {
  combat: CombatState;
  tower: TowerState;
}

interface VisualState {
  combat: CombatState;
  tower: TowerState;
}

const WIDTH = 980;
const HEIGHT = 280;
const TRACK_NEAR_X = 132;
const TRACK_FAR_X = WIDTH - 68;
const TOWER_X = 82;
const TOWER_Y = HEIGHT / 2;
const TOWER_FRAME = 224;
const ENEMY_FRAME = 264;
const ENEMY_FRAME_HEIGHT = 160;
const TOWER_FRAME_HEIGHT = 208;
const SHOOT_FRAME = 328;
const SHOOT_FRAME_HEIGHT = 200;
const TOWER_BASE_SCALE = 0.55;
const ENEMY_BASE_SCALE = 0.42;
const SHOOT_BASE_SCALE = 0.16;

const KEY_TOWER_SHEET = 'tower-sheet';
const KEY_ENEMY_SHEET = 'enemy-sheet';
const KEY_SHOOT_SHEET = 'shoot-sheet';

const createSafeRange = (start: number, end: number, max: number): number[] => {
  if (max < start) return [];
  const last = Math.min(end, max);
  const frames: number[] = [];

  for (let i = start; i <= last; i += 1) {
    frames.push(i);
  }

  return frames;
};

const createPixelTextures = (scene: Phaser.Scene) => {
  const graphics = scene.add.graphics({ x: 0, y: 0 });
  graphics.setVisible(false);

  for (let frame = 0; frame < 4; frame += 1) {
    graphics.clear();
    graphics.fillStyle(0x0b1220, 1);
    graphics.fillRoundedRect(0, 50, 82, 14, 3);
    graphics.fillStyle(0x38bdf8, 1);
    graphics.fillRoundedRect(12, 12, 58, 72, 6);
    graphics.fillStyle(0x7dd3fc, 1);
    graphics.fillRect(18, 18, 46, 12);
    graphics.fillStyle(0x1d4ed8, 1);
    graphics.fillRect(30 + frame * 2, 2, 16, 18);
    graphics.generateTexture(`tower-idle-${frame}`, 84, 84);
  }

  for (let frame = 0; frame < 6; frame += 1) {
    graphics.clear();
    graphics.fillStyle(0x9f1239, 1);
    graphics.fillCircle(18, 18, 14);
    graphics.fillStyle(0xfb7185, 1);
    graphics.fillCircle(15, 15, 10);
    graphics.fillStyle(0x1f2937, 1);
    graphics.fillCircle(13, 15, 2);
    graphics.fillCircle(20, 15, 2);
    graphics.fillStyle(0x881337, 1);
    const legY = frame % 2 === 0 ? 28 : 26;
    graphics.fillRect(11, legY, 4, 7);
    graphics.fillRect(20, 28 - (frame % 2), 4, 7);
    graphics.generateTexture(`enemy-walk-${frame}`, 36, 36);
  }

  graphics.clear();
  graphics.fillStyle(0xfef08a, 1);
  graphics.fillCircle(6, 6, 5);
  graphics.fillStyle(0xfacc15, 1);
  graphics.fillCircle(6, 6, 3);
  graphics.generateTexture('projectile-basic', 12, 12);

  graphics.destroy();
};

const getEnemyX = (progress: number): number =>
  TRACK_FAR_X - (progress / 100) * (TRACK_FAR_X - TRACK_NEAR_X);

const createDefenseScene = (
  PhaserLib: typeof import('phaser'),
  getVisualState: () => VisualState
) => {
  const sceneState: {
    towerSprite?: Phaser.GameObjects.Sprite;
    hpBarFill?: Phaser.GameObjects.Rectangle;
    enemySprites: Phaser.GameObjects.Sprite[];
    waveLabel?: Phaser.GameObjects.Text;
    rangeOverlay?: Phaser.GameObjects.Rectangle;
    rangeDivider?: Phaser.GameObjects.Line;
    previousAttackCooldown: number;
  } = {
    enemySprites: [],
    previousAttackCooldown: 0
  };

  return {
    key: 'DefenseScene',
    preload(this: Phaser.Scene) {
      // Usa sheets cropadas/reempacotadas para evitar bleed entre frames.
      this.load.spritesheet(KEY_TOWER_SHEET, '/assets/tower_cropped.png', {
        frameWidth: TOWER_FRAME,
        frameHeight: TOWER_FRAME_HEIGHT
      });
      this.load.spritesheet(KEY_ENEMY_SHEET, '/assets/enemy_cropped.png', {
        frameWidth: ENEMY_FRAME,
        frameHeight: ENEMY_FRAME_HEIGHT
      });
      this.load.spritesheet(KEY_SHOOT_SHEET, '/assets/shoot_cropped.png', {
        frameWidth: SHOOT_FRAME,
        frameHeight: SHOOT_FRAME_HEIGHT
      });
    },
    create(this: Phaser.Scene) {
      createPixelTextures(this);

      const hasTowerSheet = this.textures.exists(KEY_TOWER_SHEET);
      const hasEnemySheet = this.textures.exists(KEY_ENEMY_SHEET);
      const hasShootSheet = this.textures.exists(KEY_SHOOT_SHEET);
      const towerMaxFrame = hasTowerSheet
        ? Math.max(0, this.textures.get(KEY_TOWER_SHEET).frameTotal - 2)
        : 0;
      const enemyMaxFrame = hasEnemySheet
        ? Math.max(0, this.textures.get(KEY_ENEMY_SHEET).frameTotal - 2)
        : 0;
      const shootMaxFrame = hasShootSheet
        ? Math.max(0, this.textures.get(KEY_SHOOT_SHEET).frameTotal - 2)
        : 0;

      let towerIdleAnim = hasTowerSheet ? 'tower-idle-sheet' : 'tower-idle';
      let towerAttackAnim = hasTowerSheet ? 'tower-attack-sheet' : 'tower-idle';
      let enemyWalkAnim = hasEnemySheet ? 'enemy-walk-sheet' : 'enemy-walk';
      let enemyDeathAnim = hasEnemySheet ? 'enemy-death-sheet' : 'enemy-walk';
      let projectileFlyAnim = hasShootSheet ? 'projectile-fly-sheet' : 'projectile-fallback';
      let projectileImpactAnim = hasShootSheet ? 'projectile-impact-sheet' : 'projectile-fallback';

      if (hasTowerSheet && !this.anims.exists('tower-idle-sheet')) {
        const idleFrames = createSafeRange(0, 5, towerMaxFrame).map((frame) => ({
          key: KEY_TOWER_SHEET,
          frame
        }));

        this.anims.create({
          key: 'tower-idle-sheet',
          frames: idleFrames,
          frameRate: 8,
          repeat: -1
        });
      }

      if (hasTowerSheet && !this.anims.exists('tower-attack-sheet')) {
        const attackFrames = createSafeRange(6, 11, towerMaxFrame).map((frame) => ({
          key: KEY_TOWER_SHEET,
          frame
        }));

        if (attackFrames.length > 0) {
          this.anims.create({
            key: 'tower-attack-sheet',
            frames: attackFrames,
            frameRate: 16,
            repeat: 0
          });
        }
      }

      if (hasEnemySheet && !this.anims.exists('enemy-walk-sheet')) {
        const walkFrames = createSafeRange(0, 11, enemyMaxFrame).map((frame) => ({
          key: KEY_ENEMY_SHEET,
          frame
        }));

        this.anims.create({
          key: 'enemy-walk-sheet',
          frames: walkFrames,
          frameRate: 12,
          repeat: -1
        });
      }

      if (!this.anims.exists('tower-idle')) {
        this.anims.create({
          key: 'tower-idle',
          frames: [0, 1, 2, 3].map((frame) => ({ key: `tower-idle-${frame}` })),
          frameRate: 8,
          repeat: -1
        });
      }

      if (hasEnemySheet && !this.anims.exists('enemy-death-sheet')) {
        const deathFrames = createSafeRange(12, 23, enemyMaxFrame).map((frame) => ({
          key: KEY_ENEMY_SHEET,
          frame
        }));

        if (deathFrames.length > 0) {
          this.anims.create({
            key: 'enemy-death-sheet',
            frames: deathFrames,
            frameRate: 16,
            repeat: 0
          });
        }
      }

      if (!this.anims.exists('enemy-walk')) {
        this.anims.create({
          key: 'enemy-walk',
          frames: [0, 1, 2, 3, 4, 5].map((frame) => ({ key: `enemy-walk-${frame}` })),
          frameRate: 12,
          repeat: -1
        });
      }

      if (hasShootSheet && !this.anims.exists('projectile-fly-sheet')) {
        const projectileFrames = createSafeRange(0, 3, shootMaxFrame).map((frame) => ({
          key: KEY_SHOOT_SHEET,
          frame
        }));

        if (projectileFrames.length > 0) {
          this.anims.create({
            key: 'projectile-fly-sheet',
            frames: projectileFrames,
            frameRate: 16,
            repeat: -1
          });
        }
      }

      if (hasShootSheet && !this.anims.exists('projectile-impact-sheet')) {
        const impactFrames = createSafeRange(4, 7, shootMaxFrame).map((frame) => ({
          key: KEY_SHOOT_SHEET,
          frame
        }));

        if (impactFrames.length > 0) {
          this.anims.create({
            key: 'projectile-impact-sheet',
            frames: impactFrames,
            frameRate: 20,
            repeat: 0
          });
        }
      }

      if (!this.anims.exists(towerIdleAnim)) towerIdleAnim = 'tower-idle';
      if (!this.anims.exists(towerAttackAnim)) towerAttackAnim = towerIdleAnim;
      if (!this.anims.exists(enemyWalkAnim)) enemyWalkAnim = 'enemy-walk';
      if (!this.anims.exists(enemyDeathAnim)) enemyDeathAnim = enemyWalkAnim;
      if (!this.anims.exists(projectileFlyAnim)) projectileFlyAnim = 'projectile-fallback';
      if (!this.anims.exists(projectileImpactAnim)) projectileImpactAnim = projectileFlyAnim;

      this.add.rectangle(0, 0, WIDTH * 2, HEIGHT * 2, 0x0f172a).setOrigin(0, 0);
      this.add.rectangle(0, HEIGHT / 2, WIDTH, 66, 0x1e293b).setOrigin(0, 0.5);
      this.add.rectangle(0, HEIGHT / 2, WIDTH, 2, 0x334155).setOrigin(0, 0.5);
      this.add.rectangle(TRACK_NEAR_X, HEIGHT / 2, TRACK_FAR_X - TRACK_NEAR_X, 52, 0x172033)
        .setOrigin(0, 0.5)
        .setAlpha(0.45);

      this.add.rectangle(TRACK_NEAR_X - 2, HEIGHT / 2, 4, 70, 0x60a5fa).setAlpha(0.35);
      this.add.text(TRACK_NEAR_X - 24, HEIGHT / 2 + 44, 'CANHAO', {
        fontSize: '10px',
        color: '#7dd3fc'
      });

      sceneState.rangeOverlay = this.add.rectangle(TRACK_NEAR_X, HEIGHT / 2, 10, 56, 0x60a5fa, 0.11);
      sceneState.rangeOverlay.setOrigin(0, 0.5);
      sceneState.rangeDivider = this.add.line(
        0,
        0,
        TRACK_NEAR_X,
        HEIGHT / 2 - 33,
        TRACK_NEAR_X,
        HEIGHT / 2 + 33,
        0x7dd3fc,
        0.35
      );
      sceneState.rangeDivider.setOrigin(0, 0);

      sceneState.towerSprite = hasTowerSheet
        ? this.add.sprite(TOWER_X, TOWER_Y + 6, KEY_TOWER_SHEET, 0)
        : this.add.sprite(TOWER_X, TOWER_Y + 6, 'tower-idle-0');
      sceneState.towerSprite.play(towerIdleAnim);
      sceneState.towerSprite.setScale(hasTowerSheet ? TOWER_BASE_SCALE : 1);

      this.add.rectangle(32, 28, 118, 12, 0x1f2937).setOrigin(0, 0.5);
      sceneState.hpBarFill = this.add.rectangle(32, 28, 118, 12, 0x10b981).setOrigin(0, 0.5);

      sceneState.waveLabel = this.add.text(WIDTH - 18, 18, 'Wave 1', {
        fontSize: '16px',
        color: '#cbd5e1',
        fontStyle: '700'
      });
      sceneState.waveLabel.setOrigin(1, 0);

      this.add.text(32, 44, 'Torre', { fontSize: '12px', color: '#94a3b8' });
      this.add.text(170, HEIGHT - 34, 'Trilha de invasao', {
        fontSize: '12px',
        color: '#94a3b8'
      });

      // Guarda nomes de animacao para uso no update sem recalcular flags.
      this.registry.set('towerIdleAnim', towerIdleAnim);
      this.registry.set('towerAttackAnim', towerAttackAnim);
      this.registry.set('enemyWalkAnim', enemyWalkAnim);
      this.registry.set('enemyDeathAnim', enemyDeathAnim);
      this.registry.set('projectileFlyAnim', projectileFlyAnim);
      this.registry.set('projectileImpactAnim', projectileImpactAnim);
      this.registry.set('hasShootSheet', hasShootSheet);
    },
    update(this: Phaser.Scene) {
      const visualState = getVisualState();
      if (!sceneState.towerSprite || !sceneState.hpBarFill || !sceneState.waveLabel) return;

      const towerIdleAnim = this.registry.get('towerIdleAnim') as string;
      const towerAttackAnim = this.registry.get('towerAttackAnim') as string;
      const enemyWalkAnim = this.registry.get('enemyWalkAnim') as string;
      const enemyDeathAnim = this.registry.get('enemyDeathAnim') as string;
      const projectileFlyAnim = this.registry.get('projectileFlyAnim') as string;
      const projectileImpactAnim = this.registry.get('projectileImpactAnim') as string;
      const hasShootSheet = this.registry.get('hasShootSheet') as boolean;

      const hpRatio = Math.max(0, Math.min(1, visualState.tower.hp / visualState.tower.maxHp));
      sceneState.hpBarFill.width = 118 * hpRatio;

      if (hpRatio > 0.5) {
        sceneState.hpBarFill.fillColor = 0x10b981;
        sceneState.towerSprite.setTint(0xffffff);
      } else if (hpRatio > 0.25) {
        sceneState.hpBarFill.fillColor = 0xf59e0b;
        sceneState.towerSprite.setTint(0xffedd5);
      } else {
        sceneState.hpBarFill.fillColor = 0xef4444;
        sceneState.towerSprite.setTint(0xfecaca);
      }

      sceneState.towerSprite.rotation = Math.sin(this.time.now * 0.004) * 0.03;

      const enemies = visualState.combat.enemies;
      const rangeStartX = getEnemyX(visualState.tower.minTargetProgress);

      if (sceneState.rangeOverlay) {
        sceneState.rangeOverlay.width = Math.max(0, rangeStartX - TRACK_NEAR_X);
      }

      if (sceneState.rangeDivider) {
        sceneState.rangeDivider.setTo(rangeStartX, HEIGHT / 2 - 33, rangeStartX, HEIGHT / 2 + 33);
      }

      while (sceneState.enemySprites.length > enemies.length) {
        const sprite = sceneState.enemySprites.pop();
        sprite?.destroy();
      }

      while (sceneState.enemySprites.length < enemies.length) {
        const enemy = this.textures.exists(KEY_ENEMY_SHEET)
          ? this.add.sprite(0, HEIGHT / 2, KEY_ENEMY_SHEET, 0)
          : this.add.sprite(0, HEIGHT / 2, 'enemy-walk-0');
        enemy.play(enemyWalkAnim);
        enemy.setScale(this.textures.exists(KEY_ENEMY_SHEET) ? ENEMY_BASE_SCALE : 1);
        sceneState.enemySprites.push(enemy);
      }

      for (let i = 0; i < enemies.length; i += 1) {
        const enemy = enemies[i];
        const sprite = sceneState.enemySprites[i];
        const x = getEnemyX(enemy.progress);
        const wobble = Math.sin((this.time.now + i * 160) * 0.008) * 8;
        sprite.x = x;
        sprite.y = HEIGHT / 2 + wobble;

        const hpPercent = Math.max(0, enemy.hp / enemy.maxHp);
        if (hpPercent > 0.6) {
          sprite.setTint(0xffffff);
        } else if (hpPercent > 0.3) {
          sprite.setTint(0xffd7aa);
        } else {
          sprite.setTint(0xfca5a5);
        }

        const scalePulse = 1 + Math.sin((this.time.now + i * 80) * 0.01) * 0.05;
        const baseScale = this.textures.exists(KEY_ENEMY_SHEET) ? ENEMY_BASE_SCALE : 1;
        sprite.setScale(baseScale * scalePulse);
      }

      if (visualState.combat.isWaveActive) {
        sceneState.waveLabel.setText(`Wave ${visualState.combat.wave} - Invasao em curso`);
        sceneState.waveLabel.setColor('#fda4af');
      } else {
        sceneState.waveLabel.setText(`Wave ${visualState.combat.wave} - Pronta`);
        sceneState.waveLabel.setColor('#cbd5e1');
      }

      const firedShot = visualState.tower.attackCooldown > sceneState.previousAttackCooldown + 0.04;
      const targetEnemy = enemies
        .filter((enemy) => enemy.progress >= visualState.tower.minTargetProgress)
        .sort((a, b) => b.progress - a.progress)[0];

      if (firedShot && targetEnemy) {
        const targetX = getEnemyX(targetEnemy.progress);
        const targetY = HEIGHT / 2 + Math.sin(this.time.now * 0.008) * 6;
        const projectile = hasShootSheet
          ? this.add.sprite(TRACK_NEAR_X, TOWER_Y - 12, KEY_SHOOT_SHEET, 0)
          : this.add.sprite(TRACK_NEAR_X, TOWER_Y - 12, 'projectile-basic');

        if (hasShootSheet) {
          projectile.play(projectileFlyAnim);
          projectile.setScale(SHOOT_BASE_SCALE);
        } else {
          projectile.setScale(1);
        }

        projectile.setBlendMode(PhaserLib.BlendModes.ADD);

        const distance = PhaserLib.Math.Distance.Between(projectile.x, projectile.y, targetX, targetY);
        const duration = PhaserLib.Math.Clamp(distance * 1.2, 80, 220);

        this.tweens.add({
          targets: projectile,
          x: targetX,
          y: targetY,
          duration,
          ease: 'Sine.easeOut',
          onComplete: () => {
            if (hasShootSheet && projectileImpactAnim !== projectileFlyAnim) {
              const impact = this.add.sprite(targetX, targetY, KEY_SHOOT_SHEET, 4);
              impact.setScale(SHOOT_BASE_SCALE * 1.15);
              impact.play(projectileImpactAnim);
              impact.once(PhaserLib.Animations.Events.ANIMATION_COMPLETE, () => impact.destroy());
            } else {
              const blast = this.add.circle(targetX, targetY, 4, 0xffffff, 0.95);
              this.tweens.add({
                targets: blast,
                alpha: 0,
                scaleX: 2.8,
                scaleY: 2.8,
                duration: 90,
                onComplete: () => blast.destroy()
              });
            }
            projectile.destroy();
          }
        });

        if (towerAttackAnim !== towerIdleAnim) {
          sceneState.towerSprite.play(towerAttackAnim, true);
          sceneState.towerSprite.once(PhaserLib.Animations.Events.ANIMATION_COMPLETE, () => {
            if (sceneState.towerSprite) {
              sceneState.towerSprite.play(towerIdleAnim, true);
            }
          });
        }
      }

      // Toque de morte para inimigo mais proximo da base quando estiver sem vida.
      for (let i = 0; i < sceneState.enemySprites.length; i += 1) {
        const sprite = sceneState.enemySprites[i];
        const enemy = enemies[i];

        if (!enemy) continue;

        if (enemy.hp <= 0.01 && enemyDeathAnim !== enemyWalkAnim) {
          sprite.play(enemyDeathAnim, true);
        }
      }

      sceneState.previousAttackCooldown = visualState.tower.attackCooldown;
    }
  };
};

export const GameCanvas = ({ combat, tower }: GameCanvasProps) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const visualStateRef = useRef<VisualState>({ combat, tower });

  useEffect(() => {
    let isUnmounted = false;

    const boot = async () => {
      const PhaserModule = await import('phaser');
      const PhaserLib = PhaserModule;

      if (!mountRef.current || isUnmounted) return;

      const game = new PhaserLib.Game({
        type: PhaserLib.AUTO,
        width: WIDTH,
        height: HEIGHT,
        backgroundColor: '#0f172a',
        parent: mountRef.current,
        fps: {
          target: 60,
          forceSetTimeOut: true
        },
        render: {
          antialias: true,
          pixelArt: false
        },
        scene: createDefenseScene(PhaserLib, () => visualStateRef.current)
      });
      gameRef.current = game;
    };

    boot();

    return () => {
      isUnmounted = true;
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    visualStateRef.current = { combat, tower };
  }, [combat, tower]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950 shadow-2xl">
      <div ref={mountRef} className="w-full [&>canvas]:h-auto [&>canvas]:max-w-full" />
    </div>
  );
};
