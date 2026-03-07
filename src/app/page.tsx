'use client';
import { useGameLoop } from '../hooks/useGameLoop';
import { getProducerCost, getTowerDPS, getTowerUpgradeCost } from '../engine/math';
import { GameCanvas } from '../components/GameCanvas';
import { ToastContainer } from '../components/ToastContainer';

export default function IdleGame() {
  const { state, actions } = useGameLoop();

  const format = (n: number) => Math.floor(n).toLocaleString();
  const hpPercent = Math.max(0, (state.tower.hp / state.tower.maxHp) * 100);
  const repairCost = Math.ceil((state.tower.maxHp - state.tower.hp) * 0.5);

  return (
    <main className="min-h-screen bg-slate-900 text-white p-4 md:p-8">
      <ToastContainer
        notifications={state.notifications}
        onDismiss={actions.dismissNotification}
      />
      <div className="mx-auto w-full max-w-6xl space-y-4">
        <div className="rounded-xl border border-slate-700 bg-slate-800 p-6 shadow-2xl">
          <h1 className="text-xl font-black uppercase tracking-widest text-slate-300">Idle Defense MVP</h1>
          <p className="mt-1 text-sm text-slate-400">Acumule ouro, enfrente ondas e fortaleça a torre.</p>
        </div>

        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs uppercase tracking-widest text-slate-400">Campo de Batalha</h2>
            <p className="text-xs text-slate-500">Renderer: Phaser 3</p>
          </div>
          <GameCanvas combat={state.combat} tower={state.tower} />
        </section>

        <div className="grid gap-4 md:grid-cols-3">
          <section className="rounded-xl border border-slate-700 bg-slate-800 p-6">
            <h2 className="text-xs uppercase tracking-widest text-slate-400">Economia</h2>
            <p className="mt-2 text-4xl font-black text-yellow-400">{format(state.gold)}</p>
            <p className="mt-1 text-xs text-slate-400">Ouro total</p>

            <button
              onClick={actions.manualClick}
              className="mt-4 w-full rounded-lg border-b-4 border-yellow-800 bg-yellow-600 py-3 font-bold transition-all hover:bg-yellow-500 active:scale-95"
            >
              Minerar Ouro Manualmente
            </button>

            <div className="mt-4 rounded-lg border border-slate-600 bg-slate-700 p-3">
              <h3 className="font-bold">Mineiro Automatizado</h3>
              <p className="text-xs text-slate-400">Quantidade: {state.producers.miner.count}</p>
              <button
                onClick={() => actions.buy('miner')}
                disabled={state.gold < getProducerCost(state.producers.miner)}
                className="mt-3 w-full rounded bg-green-600 px-4 py-2 font-semibold transition-colors hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Comprar ({format(getProducerCost(state.producers.miner))})
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-slate-700 bg-slate-800 p-6">
            <h2 className="text-xs uppercase tracking-widest text-slate-400">Torre</h2>
            <p className="mt-2 text-sm text-slate-300">
              HP: {format(state.tower.hp)} / {format(state.tower.maxHp)}
            </p>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-700">
              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${hpPercent}%` }} />
            </div>
            <p className="mt-3 text-sm text-slate-300">Dano: {state.tower.damage}</p>
            <p className="text-sm text-slate-300">Velocidade de ataque: {state.tower.attackSpeed.toFixed(2)}/s</p>
            <p className="text-sm text-slate-300">DPS: {getTowerDPS(state).toFixed(1)}</p>
            <p className="text-sm text-slate-300">
              Alcance efetivo: {(100 - state.tower.minTargetProgress).toFixed(1)}% final da trilha
            </p>

            <button
              onClick={actions.repairTower}
              disabled={state.tower.hp >= state.tower.maxHp || state.gold < repairCost}
              className="mt-4 w-full rounded bg-sky-700 px-4 py-2 font-semibold transition-colors hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reparar Torre ({format(repairCost)})
            </button>
          </section>

          <section className="rounded-xl border border-slate-700 bg-slate-800 p-6">
            <h2 className="text-xs uppercase tracking-widest text-slate-400">Combate</h2>
            <p className="mt-2 text-sm text-slate-300">Onda: {state.combat.wave}</p>
            <p className="text-sm text-slate-300">Inimigos em campo: {state.combat.enemies.length}</p>
            <p className="text-sm text-slate-300">Abates totais: {state.combat.totalKills}</p>
            <p className="text-sm text-slate-300">
              Status: {state.combat.isWaveActive ? 'Em andamento' : 'Aguardando'}
            </p>

            <button
              onClick={actions.startWave}
              disabled={state.combat.isWaveActive}
              className="mt-4 w-full rounded bg-rose-700 px-4 py-2 font-semibold transition-colors hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {state.combat.isWaveActive ? 'Onda em andamento' : 'Iniciar Proxima Onda'}
            </button>
          </section>
        </div>

        <section className="rounded-xl border border-slate-700 bg-slate-800 p-6">
          <h2 className="text-xs uppercase tracking-widest text-slate-400">Melhorias da Torre</h2>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <button
              onClick={() => actions.buyTowerUpgrade('damage')}
              disabled={state.gold < getTowerUpgradeCost(state, 'damage')}
              className="rounded-lg border border-slate-600 bg-slate-700 p-4 text-left transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <p className="font-bold text-rose-300">Poder de Ataque</p>
              <p className="mt-1 text-xs text-slate-300">Nivel: {state.tower.upgrades.damage}</p>
              <p className="mt-1 text-xs text-slate-400">Custo: {format(getTowerUpgradeCost(state, 'damage'))}</p>
              <p className="mt-1 text-xs text-slate-500">+3 dano por compra</p>
            </button>

            <button
              onClick={() => actions.buyTowerUpgrade('attackSpeed')}
              disabled={state.gold < getTowerUpgradeCost(state, 'attackSpeed')}
              className="rounded-lg border border-slate-600 bg-slate-700 p-4 text-left transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <p className="font-bold text-sky-300">Velocidade de Disparo</p>
              <p className="mt-1 text-xs text-slate-300">Nivel: {state.tower.upgrades.attackSpeed}</p>
              <p className="mt-1 text-xs text-slate-400">Custo: {format(getTowerUpgradeCost(state, 'attackSpeed'))}</p>
              <p className="mt-1 text-xs text-slate-500">+0.15 ataques/s e alcance aumentado por compra</p>
            </button>

            <button
              onClick={() => actions.buyTowerUpgrade('maxHp')}
              disabled={state.gold < getTowerUpgradeCost(state, 'maxHp')}
              className="rounded-lg border border-slate-600 bg-slate-700 p-4 text-left transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <p className="font-bold text-emerald-300">Blindagem da Torre</p>
              <p className="mt-1 text-xs text-slate-300">Nivel: {state.tower.upgrades.maxHp}</p>
              <p className="mt-1 text-xs text-slate-400">Custo: {format(getTowerUpgradeCost(state, 'maxHp'))}</p>
              <p className="mt-1 text-xs text-slate-500">+30 HP maximo por compra</p>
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