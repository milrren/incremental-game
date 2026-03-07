'use client';
import { useGameLoop } from '../hooks/useGameLoop';
import { getProducerCost, getTowerDPS, getTowerUpgradeCost } from '../engine/math';
import { GameCanvas } from '../components/GameCanvas';
import { ToastContainer } from '../components/ToastContainer';

export default function IdleGame() {
  const { state, actions } = useGameLoop();

  const format = (n: number) => Math.floor(n).toLocaleString();
  const formatOne = (n: number) => n.toFixed(1);
  const hpPercent = Math.max(0, (state.tower.hp / state.tower.maxHp) * 100);
  const repairCost = Math.ceil((state.tower.maxHp - state.tower.hp) * 0.5);
  const minerCost = getProducerCost(state.producers.miner);
  const dmgCost = getTowerUpgradeCost(state, 'damage');
  const spdCost = getTowerUpgradeCost(state, 'attackSpeed');
  const hpCost = getTowerUpgradeCost(state, 'maxHp');

  return (
    <main className="min-h-screen bg-slate-900 text-white p-4 md:p-8">
      <ToastContainer
        notifications={state.notifications}
        onDismiss={actions.dismissNotification}
      />
      <div className="mx-auto w-full max-w-6xl space-y-4">
        <div className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-4 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-lg font-black uppercase tracking-wider text-slate-300">Idle Defense</h1>
            <p className="text-xs uppercase tracking-wider text-slate-500">Wave {state.combat.wave}</p>
          </div>
        </div>

        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs uppercase tracking-widest text-slate-400">Campo de Batalha</h2>
            <p className="text-xs text-slate-500">Renderer: Phaser 3</p>
          </div>
          <GameCanvas combat={state.combat} tower={state.tower} />
        </section>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Ouro</p>
            <p className="text-2xl font-black text-yellow-400">{format(state.gold)}</p>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Torre HP</p>
            <p className="text-sm font-semibold text-slate-200">{format(state.tower.hp)} / {format(state.tower.maxHp)}</p>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-700">
              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${hpPercent}%` }} />
            </div>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Poder</p>
            <p className="text-sm text-slate-200">Dano {state.tower.damage} • DPS {formatOne(getTowerDPS(state))}</p>
            <p className="text-xs text-slate-400">Vel. {state.tower.attackSpeed.toFixed(2)}/s</p>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Combate</p>
            <p className="text-sm text-slate-200">Inimigos {state.combat.enemies.length} • Abates {state.combat.totalKills}</p>
            <p className="text-xs text-slate-400">Alcance {formatOne(100 - state.tower.minTargetProgress)}%</p>
          </div>
        </div>

        <section className="rounded-xl border border-slate-700 bg-slate-800 p-4">
          <h2 className="text-xs uppercase tracking-widest text-slate-500">Acoes Rapidas</h2>
          <div className="mt-3 grid gap-2 md:grid-cols-2 lg:grid-cols-4">
            <button
              onClick={actions.manualClick}
              className="rounded bg-yellow-600 px-3 py-2 text-sm font-semibold transition-colors hover:bg-yellow-500"
            >
              Minerar +1
            </button>
            <button
              onClick={() => actions.buy('miner')}
              disabled={state.gold < minerCost}
              className="rounded bg-green-600 px-3 py-2 text-sm font-semibold transition-colors hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Mineiro ({format(minerCost)})
            </button>
            <button
              onClick={actions.repairTower}
              disabled={state.tower.hp >= state.tower.maxHp || state.gold < repairCost}
              className="rounded bg-sky-700 px-3 py-2 text-sm font-semibold transition-colors hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reparar ({format(repairCost)})
            </button>
            <button
              onClick={actions.startWave}
              disabled={state.combat.isWaveActive}
              className="rounded bg-rose-700 px-3 py-2 text-sm font-semibold transition-colors hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {state.combat.isWaveActive ? 'Onda em curso' : 'Iniciar Onda'}
            </button>
          </div>
        </section>

        <section className="rounded-xl border border-slate-700 bg-slate-800 p-4">
          <h2 className="text-xs uppercase tracking-widest text-slate-500">Melhorias da Torre</h2>

          <div className="mt-3 grid gap-2 md:grid-cols-3">
            <button
              onClick={() => actions.buyTowerUpgrade('damage')}
              disabled={state.gold < dmgCost}
              className="rounded-lg border border-slate-700 bg-slate-700 p-3 text-left transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <p className="text-sm font-bold text-rose-300">Ataque</p>
              <p className="text-xs text-slate-300">Nv {state.tower.upgrades.damage} • +3 dano</p>
              <p className="text-xs text-slate-400">{format(dmgCost)} ouro</p>
            </button>

            <button
              onClick={() => actions.buyTowerUpgrade('attackSpeed')}
              disabled={state.gold < spdCost}
              className="rounded-lg border border-slate-700 bg-slate-700 p-3 text-left transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <p className="text-sm font-bold text-sky-300">Velocidade</p>
              <p className="text-xs text-slate-300">Nv {state.tower.upgrades.attackSpeed} • +0.15/s</p>
              <p className="text-xs text-slate-400">{format(spdCost)} ouro</p>
            </button>

            <button
              onClick={() => actions.buyTowerUpgrade('maxHp')}
              disabled={state.gold < hpCost}
              className="rounded-lg border border-slate-700 bg-slate-700 p-3 text-left transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <p className="text-sm font-bold text-emerald-300">Blindagem</p>
              <p className="text-xs text-slate-300">Nv {state.tower.upgrades.maxHp} • +30 HP</p>
              <p className="text-xs text-slate-400">{format(hpCost)} ouro</p>
            </button>
          </div>
        </section>

        <div className="flex justify-end gap-2">
          <button
            onClick={actions.clearCacheAndReset}
            className="rounded bg-rose-800 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-rose-100 hover:bg-rose-700"
          >
            Limpar Cache e Zerar
          </button>
          <button
            onClick={actions.reset}
            className="rounded bg-slate-700 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-300 hover:bg-slate-600"
          >
            Resetar Progresso
          </button>
        </div>
      </div>
    </main>
  );
}