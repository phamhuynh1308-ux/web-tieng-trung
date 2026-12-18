import type { VocabCard } from "../../shared/types";

export type GameCardStatus = "wrong" | "mastered" | "new";
export type SessionCardStatus = "new" | "review";

export interface GameDeckCard extends VocabCard {
  sessionStatus: SessionCardStatus;
}

/** 1 lá từ mới trong mỗi NEW_EVERY lá. */
export const NEW_EVERY = 4;

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds one vocabulary session shared by every game.
 * A word that already exists in SRS is never selected as "new", regardless of
 * which game the learner saw it in.
 * Tỉ lệ ~75% ôn / 25% mới: lá đầu luôn là từ ôn, cứ 4 lá thì có 1 lá từ mới
 * (chỉ thiếu từ ôn mới phải dùng từ mới để lấp chỗ).
 */
export function buildGameSessionDeck(
  cards: VocabCard[],
  getCardStatus: (cardId: string) => GameCardStatus,
  limit = 60
): GameDeckCard[] {
  if (cards.length === 0 || limit <= 0) return [];

  const newCards = shuffle(cards.filter((card) => getCardStatus(card.id) === "new"));
  const wrongCards = cards.filter((card) => getCardStatus(card.id) === "wrong");
  const masteredCards = cards.filter((card) => getCardStatus(card.id) === "mastered");
  const reviewCards = shuffle([...shuffle(wrongCards), ...shuffle(masteredCards)]);

  const deck: GameDeckCard[] = [];
  let newIndex = 0;
  let reviewIndex = 0;

  while (
    deck.length < limit &&
    (newIndex < newCards.length || reviewIndex < reviewCards.length)
  ) {
    const wantsNew = deck.length % NEW_EVERY === NEW_EVERY - 1;
    const canTakeNew = newIndex < newCards.length;
    const canTakeReview = reviewIndex < reviewCards.length;

    if ((wantsNew && canTakeNew) || !canTakeReview) {
      const card = newCards[newIndex];
      newIndex += 1;
      deck.push({ ...card, sessionStatus: "new" });
    } else {
      const card = reviewCards[reviewIndex];
      reviewIndex += 1;
      deck.push({ ...card, sessionStatus: "review" });
    }
  }

  return deck;
}

export function sessionStatusLabel(status: SessionCardStatus): string {
  return status === "new" ? "Từ mới" : "Ôn lại";
}
