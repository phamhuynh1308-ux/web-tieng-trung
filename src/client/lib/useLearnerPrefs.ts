import { useCallback, useSyncExternalStore } from "react";
import { getAutoSpeak, setAutoSpeak, subscribeAutoSpeak } from "./audioPref";
import { getShowPinyin, setShowPinyinShared, subscribePinyin } from "./pinyinPref";

/** Công tắc Pinyin dùng chung: đổi ở một màn thì mọi màn đều đổi theo. */
export function useShowPinyin(): [boolean, (on?: boolean) => void] {
  const on = useSyncExternalStore(subscribePinyin, getShowPinyin, getShowPinyin);
  const set = useCallback((next?: boolean) => setShowPinyinShared(next ?? !getShowPinyin()), []);
  return [on, set];
}

/** Công tắc "Tự đọc đáp án" dùng chung. */
export function useAutoSpeak(): [boolean, (on?: boolean) => void] {
  const on = useSyncExternalStore(subscribeAutoSpeak, getAutoSpeak, () => true);
  const set = useCallback((next?: boolean) => setAutoSpeak(next ?? !getAutoSpeak()), []);
  return [on, set];
}
