'use client';
import { useGameLoop } from '../hooks/useGameLoop';
import { getProducerCost } from '../engine/math';
import { ToastContainer } from '../components/ToastContainer';

export default function IdleGame() {
  const { state, actions } = useGameLoop();

  // Formatamos os números para não aparecerem infinitas casas decimais
  const format = (n: number) => Math.floor(n).toLocaleString();

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white p-4">
      <ToastContainer
        notifications={state.notifications}
        onDismiss={actions.dismissNotification}
      />
      <div className="bg-slate-800 p-8 rounded-xl shadow-2xl border border-slate-700 w-full max-w-md">

        {/* Painel de Recursos */}
        <div className="text-center mb-8">
          <h2 className="text-sm uppercase tracking-widest text-slate-400">Ouro Total</h2>
          <p className="text-5xl font-black text-yellow-400 drop-shadow-sm">
            {format(state.gold)}
          </p>
        </div>

        {/* Botão de Clique Manual */}
        <button
          onClick={actions.manualClick}
          className="w-full py-4 mb-8 bg-yellow-600 hover:bg-yellow-500 active:scale-95 transition-all rounded-lg font-bold text-xl shadow-lg border-b-4 border-yellow-800"
        >
          ⛏️ Minerar Ouro
        </button>

        {/* Lista de Produtores */}
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-700 p-4 rounded-lg border border-slate-600">
            <div>
              <h3 className="font-bold">Mineiro Automatizado</h3>
              <p className="text-xs text-slate-400">Quantidade: {state.producers.miner.count}</p>
            </div>

            <button
              onClick={() => actions.buy('miner')}
              disabled={state.gold < getProducerCost(state.producers.miner)}
              className="bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 rounded font-semibold transition-colors"
            >
              Comprar ({format(getProducerCost(state.producers.miner))})
            </button>
          </div>
        </div>

      </div>
    </main>
  );
}