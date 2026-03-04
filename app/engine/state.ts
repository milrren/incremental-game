// Removido import * as R from 'ramda';

export interface GameState {
  gold: number;
  producers: {
    miner: { 
      count: number; 
      baseCost: number; 
      baseProduction: number; 
      rate: number 
    };
  };
}

export const INITIAL_STATE: GameState = {
  gold: 10,
  producers: {
    miner: {
      count: 0,
      baseCost: 10,
      baseProduction: 2,
      rate: 1.15
    }
  }
};
