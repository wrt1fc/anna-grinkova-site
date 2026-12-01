// A published edition stays immutable so a receipt can reconstruct the exact text
// across deployments. Add a new edition to the registry before changing the copy.
import * as firstEdition from './day-card-edition-1.js';

export const currentDayCardEdition = 1;
const editions = new Map([[1, firstEdition]]);
export function renderDayCardReceipt(edition, number, length, stage, filtered = false) {
  const texts = editions.get(edition);
  return filtered ? texts.filteredAnswer : texts.dayCardAnswerAtStage(number, length, stage);
}

export const { dayCardAnswer, cardFromDayCardAnswer, nextDayCardStage } = firstEdition;
