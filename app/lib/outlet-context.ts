import type { TwoDueState } from "~/types/todo";

export interface AppOutletContext {
  state: TwoDueState;
  quickCreateRequest: { listId: string; nonce: number } | null;
  clearQuickCreateRequest: () => void;
  openCreateListDialog: () => void;
}
