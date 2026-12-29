// All app state lives here (PRD sections 10 and 13).
// App.jsx calls useAppState() and passes { state, dispatch } to every tab.
import { useEffect, useReducer } from "react";

const STORAGE_KEY = "briefready";

export const initialState = {
  requestText: "",
  analysis: null, // the Analysis from shared/schema.js
  simulation: null, // result of simulateCouponCodes; only { supported: false } if not a store
  simulationAccepted: false,
  briefEdits: {}, // { sectionId: "user's text" }
  checked: {}, // { deliverableId: true }
  selectedNodeId: null,
  isSample: false,
};

// Returns the list with `changes` applied to the entry that has this id.
const updateById = (list, id, changes) => list.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry));

// Returns a copy of the object without one key.
function without(object, key) {
  const { [key]: removed, ...rest } = object;
  return rest;
}

// Fills in every field an item needs, so a form only has to send what the user typed.
function newUserItem(item, items) {
  const numbers = items.filter((i) => i.id.startsWith("user_")).map((i) => Number(i.id.slice(5)));
  return {
    kind: "requirement",
    title: "Untitled",
    description: "",
    status: "confirmed",
    reason: null,
    question: null,
    ...item,
    id: `user_${Math.max(0, ...numbers) + 1}`,
    tag: "other",
    evidence: null,
    needsReview: false,
    edited: false,
    answer: null,
    origin: "user",
  };
}

function deleteItem(state, id) {
  const { analysis, simulation } = state;
  const notLinked = (edge) => edge.source !== id && edge.target !== id;
  return {
    ...state,
    analysis: {
      ...analysis,
      items: analysis.items.filter((i) => i.id !== id),
      edges: analysis.edges.filter(notLinked),
      contradictions: analysis.contradictions.map((c) => ({ ...c, itemIds: c.itemIds.filter((itemId) => itemId !== id) })),
    },
    simulation: simulation?.supported ? { ...simulation, edges: simulation.edges.filter(notLinked) } : simulation,
    selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
  };
}

// The id can belong to an item, a contradiction or an accepted simulated item.
function setAnswer(state, id, text) {
  const answer = text?.trim() || null; // a blank answer clears it
  const { analysis, simulation, simulationAccepted } = state;
  return {
    ...state,
    analysis: {
      ...analysis,
      items: updateById(analysis.items, id, { answer }),
      contradictions: updateById(analysis.contradictions, id, { answer }),
    },
    simulation: simulationAccepted ? { ...simulation, items: updateById(simulation.items, id, { answer }) } : simulation,
  };
}

export function reducer(state, action) {
  const { analysis } = state;
  switch (action.type) {
    case "SET_TEXT":
      return { ...state, requestText: action.text };

    case "LOAD_ANALYSIS": // a new analysis replaces everything
      return {
        ...initialState,
        requestText: action.requestText,
        analysis: action.analysis,
        isSample: Boolean(action.isSample),
      };

    case "ADD_ITEM":
      return { ...state, analysis: { ...analysis, items: [...analysis.items, newUserItem(action.item, analysis.items)] } };

    case "EDIT_ITEM": {
      const item = analysis.items.find((i) => i.id === action.id);
      if (!item) return state;
      // Editing counts as reviewing. Only AI and rule items get the "Edited" label.
      const changes = { needsReview: false, ...action.changes, edited: item.origin !== "user" };
      return { ...state, analysis: { ...analysis, items: updateById(analysis.items, action.id, changes) } };
    }

    case "DELETE_ITEM":
      return deleteItem(state, action.id);

    case "SET_ANSWER":
      return setAnswer(state, action.id, action.answer);

    case "SELECT_NODE":
      return { ...state, selectedNodeId: action.id };

    case "PREVIEW_SIMULATION":
      return { ...state, simulation: action.simulation, simulationAccepted: false };

    case "ACCEPT_SIMULATION":
      return { ...state, simulationAccepted: Boolean(state.simulation?.supported) };

    case "CLEAR_SIMULATION": {
      const wasSelected = state.simulation?.items?.some((i) => i.id === state.selectedNodeId);
      return {
        ...state,
        simulation: null,
        simulationAccepted: false,
        selectedNodeId: wasSelected ? null : state.selectedNodeId,
      };
    }

    case "EDIT_BRIEF":
      return { ...state, briefEdits: { ...state.briefEdits, [action.sectionId]: action.text } };

    case "RESET_BRIEF":
      return { ...state, briefEdits: without(state.briefEdits, action.sectionId) };

    case "TOGGLE_DELIVERABLE":
      return {
        ...state,
        checked: state.checked[action.id] ? without(state.checked, action.id) : { ...state.checked, [action.id]: true },
      };

    case "RESET":
      return initialState;

    default:
      throw new Error(`Unknown action: ${action.type}`); // catches typing mistakes early
  }
}

// sessionStorage can be blocked or full. The app still works then, but a refresh loses the work.
function loadState() {
  try {
    return { ...initialState, ...JSON.parse(sessionStorage.getItem(STORAGE_KEY)) };
  } catch {
    return initialState;
  }
}

function saveState(state) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Nothing to do: see the note above loadState.
  }
}

export function useAppState() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  useEffect(() => saveState(state), [state]);
  return [state, dispatch];
}
