import { create } from "zustand";
import type { PromotionState } from "@/types/store";

export const usePromotionStore = create<PromotionState>((set) => ({
  ownerId: null,
  choices: {},
  setChoices: (ownerId, choices) => set((state) => ({
    ownerId,
    choices: { ...(state.ownerId === ownerId ? state.choices : {}), ...choices },
  })),
  reset: () => set({ ownerId: null, choices: {} }),
}));
