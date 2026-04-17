import { TablePlay, ComboType } from "./types";

const COMBO_RANK: Record<ComboType, number> = {
  single: 0, pair: 0, triple: 0,
  straight: 1, flush: 2, full_house: 3, four_of_a_kind: 4, straight_flush: 5,
};

export function isHigherPlay(newPlay: TablePlay, currentPlay: TablePlay): boolean {
  if (newPlay.comboLength !== currentPlay.comboLength) return false;
  if (newPlay.comboLength === 5) {
    const nr = COMBO_RANK[newPlay.comboType];
    const cr = COMBO_RANK[currentPlay.comboType];
    if (nr !== cr) return nr > cr;
    return newPlay.strengthKey > currentPlay.strengthKey;
  }
  if (newPlay.comboType !== currentPlay.comboType) return false;
  return newPlay.strengthKey > currentPlay.strengthKey;
}
