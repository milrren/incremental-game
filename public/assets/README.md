# Game Assets

Arquivos originais (input):

- `tower.png`
- `enemy.png`
- `shoot.png`

Arquivos processados (usados no jogo):

- `tower_cropped.png` -> frame 224x208, grid 6x2
- `enemy_cropped.png` -> frame 264x160, grid 7x4
- `shoot_cropped.png` -> frame 328x200, grid 4x2

Mapeamento de animacoes:

- torre idle: frames 0-5
- torre ataque: frames 6-11
- inimigo andar: frames 0-13
- inimigo morte: frames 14-27
- projetil voo: frames 0-3
- impacto do projetil: frames 4-7

Se os sheets processados nao existirem, o jogo cai para fallback procedural.

Pipeline automatizado:

- Comando: `npm run assets:repack`
- Script: `scripts/repack_assets.py`
- Dependencia Python: `Pillow`
