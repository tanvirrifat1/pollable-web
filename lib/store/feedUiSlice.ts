import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** Client-only feed state that has no backend counterpart. */
type FeedUiState = {
  /** Polls the user hid ("Not interested" / reported) during this session. */
  hiddenPollIds: number[];
};

const initialState: FeedUiState = { hiddenPollIds: [] };

const feedUiSlice = createSlice({
  name: "feedUi",
  initialState,
  reducers: {
    pollHidden(state, action: PayloadAction<number>) {
      if (!state.hiddenPollIds.includes(action.payload)) state.hiddenPollIds.push(action.payload);
    },
  },
});

export const { pollHidden } = feedUiSlice.actions;
export default feedUiSlice.reducer;
