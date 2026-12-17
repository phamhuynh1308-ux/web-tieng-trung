export type GameDailyMissionId = "play2" | "review8" | "new5";

export interface GameDailyMission {
  id: GameDailyMissionId;
  title: string;
  description: string;
  goal: number;
  progress: number;
  rewardCoins: number;
  completed: boolean;
  claimed: boolean;
}

export interface GameMetaState {
  coins: number;
  dailyDate: string;
  dailyMissions: GameDailyMission[];
  achievements: string[];
  unlocked: string[];
}

export type GameMetaEvent =
  | { type: "game-start"; gameId: string }
  | {
      type: "correct";
      gameId: string;
      isNewWord: boolean;
      /** Từ đang nằm trong danh sách cần ôn (chỉ tính khi game đủ chắc, không phải game đoán). */
      isReview?: boolean;
      points: number;
      combo: number;
    }
  | { type: "wrong"; gameId: string }
  | {
      type: "game-end";
      gameId: string;
      victory?: boolean;
      /** Chơi hết một ván có tổng kết. */
      completed?: boolean;
      /** Ván không sai câu nào. */
      perfect?: boolean;
    };

export interface GameDailyMissionDef {
  id: GameDailyMissionId;
  title: string;
  description: string;
  goal: number;
  rewardCoins: number;
}

export interface GameAchievementDef {
  id: string;
  title: string;
  description: string;
}

export const GAME_DAILY_MISSION_DEFS: GameDailyMissionDef[] = [
  {
    id: "play2",
    title: "Khởi động",
    description: "Chơi 2 ván game bất kỳ",
    goal: 2,
    rewardCoins: 20,
  },
  {
    id: "review8",
    title: "Gỡ từ sai",
    description: "Trả lời đúng 8 từ trong Sổ lỗi",
    goal: 8,
    rewardCoins: 40,
  },
  {
    id: "new5",
    title: "Gặp từ mới",
    description: "Trả lời đúng 5 từ mới (game chọn đáp án)",
    goal: 5,
    rewardCoins: 40,
  },
];

export interface GameUnlockDef {
  id: string;
  title: string;
  description: string;
  cost: number;
}

export const GAME_UNLOCK_DEFS: GameUnlockDef[] = [
  {
    id: "speed-extra-life",
    title: "Khiên bền bỉ",
    description: "Mở khóa vĩnh viễn: Chạy Đua Tốc Độ bắt đầu với 4 mạng thay vì 3.",
    cost: 80,
  },
  {
    id: "extra-heart",
    title: "Trái tim dự phòng",
    description:
      "Mở khóa vĩnh viễn: Boss Thanh Điệu, Mưa Chữ, Bong Bóng và Phi Thuyền bắt đầu với 4 tim.",
    cost: 120,
  },
];

export const GAME_ACHIEVEMENT_DEFS: GameAchievementDef[] = [
  {
    id: "first-game",
    title: "Nhập môn",
    description: "Chơi ván game đầu tiên",
  },
  {
    id: "combo-10",
    title: "Bậc thầy combo",
    description: "Đạt combo 10 trong một ván",
  },
  {
    id: "new-5",
    title: "Nhà sưu tầm từ",
    description: "Học 5 từ mới trong ngày",
  },
  {
    id: "daily-clear",
    title: "Hoàn thành nhiệm vụ",
    description: "Hoàn thành cả 3 nhiệm vụ trong ngày",
  },
  {
    id: "perfect-round",
    title: "Ván hoàn hảo",
    description: "Hoàn thành một ván không sai câu nào",
  },
  {
    id: "review-clear",
    title: "Dọn Sổ lỗi",
    description: "Hoàn thành nhiệm vụ gỡ từ sai trong ngày",
  },
  {
    id: "battle-victory",
    title: "Chiến binh Hán Tự",
    description: "Thắng một trận Đấu Trường Hán Tự",
  },
  {
    id: "stick-victory",
    title: "Võ sĩ Người Que",
    description: "Hạ một đối thủ ở Võ Đài Người Que",
  },
];

export function getGameDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createMissionState(): GameDailyMission[] {
  return GAME_DAILY_MISSION_DEFS.map((def) => ({
    ...def,
    progress: 0,
    completed: false,
    claimed: false,
  }));
}

export function createDefaultGameMeta(dateKey: string = getGameDateKey()): GameMetaState {
  return {
    coins: 0,
    dailyDate: dateKey,
    dailyMissions: createMissionState(),
    achievements: [],
    unlocked: [],
  };
}

export function normalizeGameMeta(
  meta: Partial<GameMetaState> | null | undefined,
  dateKey: string = getGameDateKey()
): GameMetaState {
  if (!meta || meta.dailyDate !== dateKey) {
    return {
      ...createDefaultGameMeta(dateKey),
      coins: Number.isFinite(meta?.coins) ? Math.max(0, Number(meta?.coins)) : 0,
      achievements: Array.isArray(meta?.achievements) ? [...meta.achievements] : [],
      unlocked: Array.isArray(meta?.unlocked) ? [...meta.unlocked] : [],
    };
  }

  const previousById = new Map(
    (Array.isArray(meta.dailyMissions) ? meta.dailyMissions : []).map((mission) => [
      mission.id,
      mission,
    ])
  );

  const dailyMissions = GAME_DAILY_MISSION_DEFS.map((def) => {
    const previous = previousById.get(def.id);
    const progress = Math.max(0, Math.floor(Number(previous?.progress ?? 0)));
    return {
      ...def,
      progress: Math.min(progress, def.goal),
      completed: Boolean(previous?.completed) || progress >= def.goal,
      claimed: Boolean(previous?.claimed),
    };
  });

  return {
    coins: Number.isFinite(meta.coins) ? Math.max(0, Number(meta.coins)) : 0,
    dailyDate: dateKey,
    dailyMissions,
    achievements: Array.isArray(meta.achievements) ? [...meta.achievements] : [],
    unlocked: Array.isArray(meta.unlocked) ? [...meta.unlocked] : [],
  };
}

export function applyGameMetaEvent(
  current: Partial<GameMetaState> | null | undefined,
  event: GameMetaEvent,
  dateKey: string = getGameDateKey()
): GameMetaState {
  const next = normalizeGameMeta(current, dateKey);
  const achievements = new Set(next.achievements);
  const unlockAchievement = (id: string) => achievements.add(id);

  const bumpMission = (id: GameDailyMissionId, amount: number) => {
    const mission = next.dailyMissions.find((item) => item.id === id);
    if (!mission) return;
    mission.progress = Math.min(mission.goal, mission.progress + Math.max(0, amount));
    if (mission.progress >= mission.goal) mission.completed = true;
  };

  if (event.type === "game-start") {
    bumpMission("play2", 1);
    unlockAchievement("first-game");
  } else if (event.type === "correct") {
    if (event.isReview) bumpMission("review8", 1);
    if (event.isNewWord) bumpMission("new5", 1);
    if (event.points > 0) next.coins += 1;
    if (event.combo >= 10) unlockAchievement("combo-10");
  } else if (event.type === "game-end") {
    if (event.completed) next.coins += 3;
    if (event.perfect) {
      next.coins += 10;
      unlockAchievement("perfect-round");
    }
    if (event.victory) {
      next.coins += 5;
      if (event.gameId === "battle") unlockAchievement("battle-victory");
      if (event.gameId === "stick") unlockAchievement("stick-victory");
    }
  }

  // Auto-award daily missions the first time they reach their goal.
  for (const mission of next.dailyMissions) {
    if (mission.progress >= mission.goal) mission.completed = true;
    if (mission.completed && !mission.claimed) {
      mission.claimed = true;
      next.coins += mission.rewardCoins;
    }
  }

  if (next.dailyMissions.every((mission) => mission.completed)) {
    unlockAchievement("daily-clear");
  }
  if (next.dailyMissions.some((mission) => mission.id === "new5" && mission.completed)) {
    unlockAchievement("new-5");
  }
  if (next.dailyMissions.some((mission) => mission.id === "review8" && mission.completed)) {
    unlockAchievement("review-clear");
  }

  next.achievements = [...achievements];
  return next;
}

export function getAchievementDef(id: string): GameAchievementDef | undefined {
  return GAME_ACHIEVEMENT_DEFS.find((achievement) => achievement.id === id);
}
