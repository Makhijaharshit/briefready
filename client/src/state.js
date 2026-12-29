// Placeholder. Nishita builds this in step 6 (PRD sections 10 and 13).
// App.jsx calls useAppState() and passes { state, dispatch } to every tab.
import { useReducer } from "react";

const initialState = {
  requestText: "",
  analysis: null,
  simulation: null,
  simulationAccepted: false,
  briefEdits: {},
  checked: {},
  selectedNodeId: null,
  isSample: false,
};

const reducer = (state) => state;

export const useAppState = () => useReducer(reducer, initialState);
