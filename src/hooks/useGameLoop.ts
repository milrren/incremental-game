'use client';
import { useState, useEffect, useRef } from 'react';
import { GameState } from '../engine/state';
import {
  addGold,
  buyProducer,
  buyTowerUpgrade,
  dismissNotification,
  repairTower,
  startWave,
  tick
} from '../engine/logic';
import { saveGame, loadGame } from '../engine/storage';

export function useGameLoop() {
  // Inicializa com o save do localStorage
  const [state, setState] = useState<GameState>(loadGame);

  const requestRef = useRef<number | undefined>(undefined);
  const previousTimeRef = useRef<number | undefined>(undefined);
  const lastSaveRef = useRef<number>(0);
  const isResettingRef = useRef<boolean>(false);

  useEffect(() => {
    const animate = (time: number) => {
      if (previousTimeRef.current !== undefined) {
        const deltaTime = Math.min((time - previousTimeRef.current) / 1000, 0.25);

        setState((prevState) => {
          const newState = tick(deltaTime)(prevState);

          // Persistencia automatica: salva a cada 5 segundos
          if (!isResettingRef.current && time - lastSaveRef.current > 5000) {
            saveGame(newState);
            lastSaveRef.current = time;
          }

          return newState;
        });
      }

      previousTimeRef.current = time;
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current !== undefined) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!isResettingRef.current) {
        saveGame(state);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [state]); // Sincroniza com o estado atual

  useEffect(() => {
    // Pegamos apenas as notificações que ainda não têm um timer (se quiséssemos ser complexos)
    // Mas o jeito simples e eficaz é: sempre que a lista mudar, agendamos a limpeza da mais antiga.
    if (state.notifications.length > 0) {
      const firstNotif = state.notifications[0];

      const timer = setTimeout(() => {
        setState(prevState => dismissNotification(firstNotif.id)(prevState));
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [state.notifications]);

  return {
    state,
    actions: {
      dismissNotification: (id: string) => setState(dismissNotification(id)),
      buy: (type: keyof GameState['producers']) => setState(buyProducer(type)),
      buyTowerUpgrade: (type: 'damage' | 'attackSpeed' | 'maxHp') =>
        setState(buyTowerUpgrade(type)),
      startWave: () => setState(startWave()),
      repairTower: () => setState(repairTower()),
      manualClick: () => setState(addGold(1)),
      reset: () => {
        isResettingRef.current = true;
        localStorage.removeItem('idle_game_save_v2');
        localStorage.removeItem('idle_game_save_v1');
        window.location.reload();
      },
      clearCacheAndReset: async () => {
        isResettingRef.current = true;
        localStorage.clear();
        sessionStorage.clear();

        if ('caches' in window) {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map((name) => caches.delete(name)));
        }

        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map((registration) => registration.unregister()));
        }

        window.location.reload();
      }
    }
  };
}