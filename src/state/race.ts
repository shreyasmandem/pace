import { create } from 'zustand';

/** Whether the race card is open. It can be opened from the sidebar and from the home page. */
export const useRaceCard = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
