export interface Producer {
  count: number;
  baseCost: number;
  baseProduction: number;
  rate: number;
}

export interface GameNotification {
  id: string;
  message: string;
  type: 'success' | 'info' | 'gold';
}

export interface GameState {
  gold: number;
  lastSavedAt: number;
  producers: {
    miner: Producer; // Se adicionares mais, coloca aqui
  };
  notifications: GameNotification[];
}

export const INITIAL_STATE: GameState = {
  gold: 10,
  lastSavedAt: Date.now(),
  producers: {
    miner: {
      count: 0,
      baseCost: 10,
      baseProduction: 2,
      rate: 1.15
    }
  },
  notifications: []
};