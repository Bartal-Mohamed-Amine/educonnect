import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SITUATION, situationSchema, type Situation } from '@educonnect/core';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Reste sur le téléphone. Aucune requête n'envoie ces réponses. */
interface State { situation: Situation; done: boolean; save: (s: Situation) => void; erase: () => void }
export const useSituation = create<State>()(persist(
  (set) => ({
    situation: DEFAULT_SITUATION, done: false,
    save: (situation) => set({ situation, done: true }), erase: () => set({ situation: DEFAULT_SITUATION, done: false }),
  }),
  {
    name: 'educonnect.situation', version: 3, migrate: () => ({}), storage: createJSONStorage(() => AsyncStorage),
    // Des réponses illisibles après une mise à jour font recommencer le questionnaire au lieu de planter.
    merge: (saved, current) => {
      const s = saved as Partial<State> | undefined;
      const parsed = situationSchema.safeParse(s?.situation);
      return parsed.success ? { ...current, situation: parsed.data, done: s?.done === true } : current;
    },
  },
));
