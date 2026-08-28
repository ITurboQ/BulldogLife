/**
 * The one place the UI reads and changes the bulldog.
 *
 * Screens never touch a repository directly. They call `care('walk')` or `buy(item)` and re-render
 * from the state this provider holds, which means the coin balance in the header, the wardrobe
 * grid and the quest list cannot disagree about how many coins there are — a class of bug that is
 * otherwise guaranteed the moment two screens each load their own copy.
 *
 * The care log is small by construction (a few rows a day), so it is held whole rather than paged.
 * The Diary loads its own window straight from the repositories instead, because it is the screen
 * that has to prove its loading and error states.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { catalog, findItem, slotSiblings } from '@/content/catalog';
import { itemRepository } from '@/data/repositories/itemRepository';
import { logRepository } from '@/data/repositories/logRepository';
import { moodRepository } from '@/data/repositories/moodRepository';
import { petRepository } from '@/data/repositories/petRepository';
import { questRepository } from '@/data/repositories/questRepository';
import { settingsRepository } from '@/data/repositories/settingsRepository';
import { resetAll } from '@/data/db';
import { toDay } from '@/domain/dates';
import {
  CARE_REWARD,
  cooldownUntil,
  isOnCooldown,
  levelFromXp,
  XP_PER_ACTION,
} from '@/domain/economy';
import { DAILY_QUESTS, questProgress } from '@/domain/quests';
import { currentStreak } from '@/domain/stats';
import type {
  CareKind,
  CatalogItem,
  ItemState,
  LogEntry,
  MoodEntry,
  Pet,
  QuestProgress,
  WardrobeItem,
} from '@/domain/types';

export type PetStatus = 'loading' | 'ready' | 'error';

export interface PetContextValue {
  status: PetStatus;
  error: string | null;
  /** `null` once loading finishes means the first-run flow has not been completed. */
  pet: Pet | null;
  onboarded: boolean;
  entries: LogEntry[];
  todayMood: MoodEntry | null;
  wardrobe: WardrobeItem[];
  quests: QuestProgress[];

  level: number;
  streak: number;
  /** ISO timestamp per care kind, or null when the action is available now. */
  cooldowns: Record<CareKind, string | null>;

  createPet: (name: string, variant: string) => Promise<void>;
  care: (kind: CareKind) => Promise<boolean>;
  setMood: (rating: number) => Promise<void>;
  buy: (item: CatalogItem) => Promise<boolean>;
  toggleEquip: (item: CatalogItem) => Promise<void>;
  toggleFavorite: (item: CatalogItem) => Promise<void>;
  claimQuest: (questId: string) => Promise<boolean>;
  reset: () => Promise<void>;
  reload: () => void;
}

const PetContext = createContext<PetContextValue | null>(null);

function joinWardrobe(states: Map<string, ItemState>): WardrobeItem[] {
  return catalog.map((item) => {
    const state = states.get(item.id);
    return {
      ...item,
      owned: state?.owned ?? false,
      favorite: state?.favorite ?? false,
      equipped: state?.equipped ?? false,
    };
  });
}

export function PetProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [status, setStatus] = useState<PetStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [pet, setPet] = useState<Pet | null>(null);
  const [onboarded, setOnboarded] = useState(false);
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [todayMood, setTodayMood] = useState<MoodEntry | null>(null);
  const [itemStates, setItemStates] = useState<Map<string, ItemState>>(new Map());
  const [claimed, setClaimed] = useState<string[]>([]);
  const [nonce, setNonce] = useState(0);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const today = toDay();
    setStatus('loading');

    Promise.all([
      petRepository.get(),
      settingsRepository.isOnboarded(),
      logRepository.all(),
      moodRepository.forDay(today),
      itemRepository.all(),
      questRepository.claimedFor(today),
    ])
      .then(([loadedPet, isOnboarded, log, mood, items, claims]) => {
        if (cancelled || !mounted.current) return;
        setPet(loadedPet);
        setOnboarded(isOnboarded);
        setEntries(log);
        setTodayMood(mood);
        setItemStates(items);
        setClaimed(claims);
        setError(null);
        setStatus('ready');
      })
      .catch((cause: unknown) => {
        if (cancelled || !mounted.current) return;
        setError(cause instanceof Error ? cause.message : 'Could not open your bulldog.');
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [nonce]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  const createPet = useCallback(async (name: string, variant: string) => {
    const created = await petRepository.create(name.trim(), variant);
    await settingsRepository.setOnboarded();
    if (!mounted.current) return;
    setPet(created);
    setOnboarded(true);
  }, []);

  /**
   * Logs one care action.
   *
   * Returns false when the action is still cooling down, so the button can stay honest instead of
   * paying out twice. The cooldown is recomputed from the entries in state rather than trusted
   * from a timer, because state is what the rest of the screen is drawn from.
   */
  const care = useCallback(
    async (kind: CareKind): Promise<boolean> => {
      if (isOnCooldown(cooldownUntil(entries, kind))) return false;

      const entry = await logRepository.add(kind);
      await petRepository.reward(CARE_REWARD[kind], XP_PER_ACTION);
      const updated = await petRepository.get();

      if (!mounted.current) return true;
      setEntries((current) => [...current, entry]);
      setPet(updated);
      return true;
    },
    [entries],
  );

  const setMood = useCallback(async (rating: number) => {
    const saved = await moodRepository.set(toDay(), rating);
    if (mounted.current) setTodayMood(saved);
  }, []);

  const buy = useCallback(
    async (item: CatalogItem): Promise<boolean> => {
      const paid = await petRepository.spend(item.cost);
      if (!paid) return false;

      await itemRepository.markOwned(item.id);
      const [updated, states] = await Promise.all([petRepository.get(), itemRepository.all()]);

      if (!mounted.current) return true;
      setPet(updated);
      setItemStates(states);
      return true;
    },
    [],
  );

  const toggleEquip = useCallback(
    async (item: CatalogItem) => {
      const state = itemStates.get(item.id);
      if (!state?.owned) return;

      if (state.equipped) {
        await itemRepository.unequip(item.id);
      } else {
        await itemRepository.equip(item.id, slotSiblings(item));
      }

      const states = await itemRepository.all();
      if (mounted.current) setItemStates(states);
    },
    [itemStates],
  );

  const toggleFavorite = useCallback(
    async (item: CatalogItem) => {
      const state = itemStates.get(item.id);
      await itemRepository.setFavorite(item.id, !(state?.favorite ?? false));
      const states = await itemRepository.all();
      if (mounted.current) setItemStates(states);
    },
    [itemStates],
  );

  const claimQuest = useCallback(async (questId: string): Promise<boolean> => {
    const today = toDay();
    const firstClaim = await questRepository.claim(today, questId);
    // `claim` returning false means the row already existed — somebody double tapped, and paying
    // again would mint coins out of nothing.
    if (!firstClaim) return false;

    const quest = DAILY_QUESTS.find((entry) => entry.id === questId);
    if (!quest) return false;
    await petRepository.reward(quest.reward, 0);

    const [updated, claims] = await Promise.all([
      petRepository.get(),
      questRepository.claimedFor(today),
    ]);

    if (!mounted.current) return true;
    setPet(updated);
    setClaimed(claims);
    return true;
  }, []);

  const reset = useCallback(async () => {
    await resetAll();
    if (!mounted.current) return;
    setPet(null);
    setOnboarded(false);
    setEntries([]);
    setTodayMood(null);
    setItemStates(new Map());
    setClaimed([]);
  }, []);

  const wardrobe = useMemo(() => joinWardrobe(itemStates), [itemStates]);

  const todayEntries = useMemo(() => {
    const today = toDay();
    return entries.filter((entry) => entry.day === today);
  }, [entries]);

  const quests = useMemo(
    () => questProgress(todayEntries, todayMood, claimed),
    [todayEntries, todayMood, claimed],
  );

  const cooldowns = useMemo(
    () => ({
      feed: cooldownUntil(entries, 'feed'),
      walk: cooldownUntil(entries, 'walk'),
      play: cooldownUntil(entries, 'play'),
      rest: cooldownUntil(entries, 'rest'),
    }),
    [entries],
  );

  const value = useMemo<PetContextValue>(
    () => ({
      status,
      error,
      pet,
      onboarded,
      entries,
      todayMood,
      wardrobe,
      quests,
      level: levelFromXp(pet?.xp ?? 0),
      streak: currentStreak(entries),
      cooldowns,
      createPet,
      care,
      setMood,
      buy,
      toggleEquip,
      toggleFavorite,
      claimQuest,
      reset,
      reload,
    }),
    [
      status,
      error,
      pet,
      onboarded,
      entries,
      todayMood,
      wardrobe,
      quests,
      cooldowns,
      createPet,
      care,
      setMood,
      buy,
      toggleEquip,
      toggleFavorite,
      claimQuest,
      reset,
      reload,
    ],
  );

  return <PetContext.Provider value={value}>{children}</PetContext.Provider>;
}

export function usePet(): PetContextValue {
  const value = useContext(PetContext);
  if (!value) throw new Error('usePet must be used inside a PetProvider.');
  return value;
}

/** The items currently on the dog, keyed by slot — what the mascot component draws. */
export function useEquipped(): Partial<Record<CatalogItem['slot'], WardrobeItem>> {
  const { wardrobe } = usePet();

  return useMemo(() => {
    const equipped: Partial<Record<CatalogItem['slot'], WardrobeItem>> = {};
    for (const item of wardrobe) {
      if (item.equipped && findItem(item.id)) equipped[item.slot] = item;
    }
    return equipped;
  }, [wardrobe]);
}
