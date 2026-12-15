import { useEffect, useMemo, useRef, useState } from "react";
import type { VocabCard } from "../../shared/types";
import type { GameCardStatus, GameDeckCard } from "../lib/gameDeck";
import { buildGameSessionDeck } from "../lib/gameDeck";

export interface BattleGameFrameProps {
  pool: VocabCard[];
  getCardStatus: (cardId: string) => GameCardStatus;
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
  onResult?: (victory: boolean) => void;
}

function toBridgeWord(card: GameDeckCard) {
  return {
    id: card.id,
    hanzi: card.hanzi,
    pinyin: card.pinyin,
    meaning: card.vietnamese,
    topic: card.topic,
    sessionStatus: card.sessionStatus,
  };
}

export default function BattleGameFrame({
  pool,
  getCardStatus,
  onCorrect,
  onWrong,
  onResult,
}: BattleGameFrameProps) {
  const [deck] = useState(() => buildGameSessionDeck(pool, getCardStatus, 60));
  const cardMap = useMemo(() => new Map(deck.map((card) => [card.id, card])), [deck]);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const initSentRef = useRef(false);

  const sendInit = () => {
    if (initSentRef.current || !iframeRef.current?.contentWindow) return;
    initSentRef.current = true;
    iframeRef.current.contentWindow.postMessage(
      {
        type: "battle-init",
        words: deck.map(toBridgeWord),
        autoStart: true,
      },
      "*"
    );
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const data = event.data;
      if (!data || typeof data !== "object") return;

      if (data.type === "battle-ready") {
        sendInit();
        return;
      }

      if (data.type === "battle-answer") {
        const card = cardMap.get(String(data.wordId));
        if (!card) return;
        if (data.correct) {
          onCorrect(card, 6, `Đấu Trường · ${card.hanzi}`);
        } else {
          onWrong(card);
        }
        return;
      }

      if (data.type === "battle-result") {
        onResult?.(Boolean(data.victory));
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
    // `sendInit` intentionally uses the session deck frozen at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardMap, onCorrect, onWrong, onResult]);

  return (
    <div className="relative h-[calc(100dvh-132px)] min-h-[560px] w-full overflow-hidden rounded-3xl border-2 border-black/8 bg-white shadow-sm">
      <iframe
        ref={iframeRef}
        src="/battle-game/index.html?embed=1"
        title="Đấu Trường Hán Tự"
        onLoad={() => sendInit()}
        className="h-full w-full border-0"
      />
    </div>
  );
}
