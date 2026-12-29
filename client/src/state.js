<<<<<<< HEAD
import { useEffect, useReducer } from "react";

const STORAGE_KEY = "briefready_state_v1";
=======
// All app state lives here (PRD sections 10 and 13).
// App.jsx calls useAppState() and passes { state, dispatch } to every tab.
import { useEffect, useReducer } from "react";

const STORAGE_KEY = "briefready";
>>>>>>> 9ab504352338fde6aa77b787e14ab6703eb69f32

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

<<<<<<< HEAD
function loadInitialState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return initialState;
    return {
      ...initialState,
      requestText: typeof saved.requestText === "string" ? saved.requestText : "",
      analysis: saved.analysis && typeof saved.analysis === "object" ? saved.analysis : null,
      simulation: saved.simulation && typeof saved.simulation === "object" ? saved.simulation : null,
      simulationAccepted: Boolean(saved.simulationAccepted),
      briefEdits: saved.briefEdits && typeof saved.briefEdits === "object" ? saved.briefEdits : {},
      checked: saved.checked && typeof saved.checked === "object" ? saved.checked : {},
      selectedNodeId: typeof saved.selectedNodeId === "string" ? saved.selectedNodeId : null,
      isSample: Boolean(saved.isSample),
    };
  } catch {
    return initialState;
  }
}

function saveState(state) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or privacy-mode storage errors.
  }
}

function makeUserId() {
  return `user_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function normaliseAnswer(answer) {
  if (typeof answer !== "string") return null;
  const trimmed = answer.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function hasUserEdits(state) {
  if (!state.analysis) return false;
  if (state.analysis.items?.some((item) => item.edited || item.origin === "user" || item.answer)) return true;
  if (state.analysis.contradictions?.some((c) => c.answer)) return true;
  if (state.simulationAccepted) return true;
  if (Object.keys(state.briefEdits ?? {}).length > 0) return true;
  if (Object.values(state.checked ?? {}).some(Boolean)) return true;
  return false;
}

export function reducer(state, action) {
  switch (action.type) {
    case "SET_TEXT":
      return { ...state, requestText: action.text ?? "" };

    case "LOAD_ANALYSIS":
      return {
        ...initialState,
        requestText: action.requestText ?? "",
        analysis: action.analysis ?? null,
        isSample: Boolean(action.isSample),
      };

    case "ADD_ITEM": {
      if (!state.analysis || !action.item) return state;
      const incoming = action.item;
      const title = (incoming.title ?? "").trim() || "Untitled";
      const status = ["confirmed", "unclear", "missing"].includes(incoming.status)
        ? incoming.status
        : "unclear";
      const kind = ["requirement", "constraint", "decision"].includes(incoming.kind)
        ? incoming.kind
        : "requirement";
      const item = {
        id: incoming.id || makeUserId(),
        kind,
        title,
        description: (incoming.description ?? "").trim(),
        tag: incoming.tag ?? "other",
        status,
        evidence: null,
        needsReview: false,
        edited: false,
        reason: normaliseAnswer(incoming.reason),
        question: incoming.question?.text?.trim()
          ? {
              text: incoming.question.text.trim(),
              priority: ["high", "medium", "low"].includes(incoming.question.priority)
                ? incoming.question.priority
                : "medium",
              reason: (incoming.question.reason ?? "").trim() || "Added by you.",
            }
          : null,
        answer: null,
        origin: "user",
      };
      return {
        ...state,
        analysis: {
          ...state.analysis,
          items: [...state.analysis.items, item],
        },
      };
    }

    case "EDIT_ITEM": {
      if (!state.analysis || !action.id || !action.changes) return state;
      const index = state.analysis.items.findIndex((item) => item.id === action.id);
      if (index === -1) return state;
      const updatedItems = state.analysis.items.map((item) => {
        if (item.id !== action.id) return item;
        return {
          ...item,
          ...action.changes,
          edited: item.origin === "user" ? item.edited : true,
        };
      });
      return {
        ...state,
        analysis: { ...state.analysis, items: updatedItems },
      };
    }

    case "DELETE_ITEM": {
      if (!state.analysis || !action.id) return state;
      const targetId = action.id;
      const items = state.analysis.items.filter((item) => item.id !== targetId);
      const edges = state.analysis.edges.filter(
        (edge) => edge.source !== targetId && edge.target !== targetId,
      );
      const contradictions = state.analysis.contradictions.map((c) => ({
        ...c,
        itemIds: c.itemIds.filter((itemId) => itemId !== targetId),
      }));
      const simulation = state.simulation?.edges
        ? {
            ...state.simulation,
            edges: state.simulation.edges.filter(
              (edge) => edge.source !== targetId && edge.target !== targetId,
            ),
          }
        : state.simulation;
      return {
        ...state,
        analysis: { ...state.analysis, items, edges, contradictions },
        simulation,
        selectedNodeId: state.selectedNodeId === targetId ? null : state.selectedNodeId,
      };
    }

    case "SET_ANSWER": {
      if (!state.analysis || !action.id) return state;
      const answer = normaliseAnswer(action.answer);

      if (state.analysis.items.some((item) => item.id === action.id)) {
        return {
          ...state,
          analysis: {
            ...state.analysis,
            items: state.analysis.items.map((item) =>
              item.id === action.id ? { ...item, answer } : item,
            ),
          },
        };
      }

      if (state.analysis.contradictions.some((c) => c.id === action.id)) {
        return {
          ...state,
          analysis: {
            ...state.analysis,
            contradictions: state.analysis.contradictions.map((c) =>
              c.id === action.id ? { ...c, answer } : c,
            ),
          },
        };
      }

      if (
        state.simulationAccepted &&
        state.simulation?.items?.some((item) => item.id === action.id)
      ) {
        return {
          ...state,
          simulation: {
            ...state.simulation,
            items: state.simulation.items.map((item) =>
              item.id === action.id ? { ...item, answer } : item,
            ),
          },
        };
      }

      return state;
    }

    case "SELECT_NODE":
      return { ...state, selectedNodeId: action.id ?? null };

    case "PREVIEW_SIMULATION":
      return {
        ...state,
        simulation: action.simulation ?? null,
        simulationAccepted: false,
      };

    case "ACCEPT_SIMULATION":
      if (!state.simulation?.supported) return state;
      return { ...state, simulationAccepted: true };

    case "CLEAR_SIMULATION": {
      const removedIds = new Set((state.simulation?.items ?? []).map((item) => item.id));
=======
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
>>>>>>> 9ab504352338fde6aa77b787e14ab6703eb69f32
      return {
        ...state,
        simulation: null,
        simulationAccepted: false,
<<<<<<< HEAD
        selectedNodeId: removedIds.has(state.selectedNodeId) ? null : state.selectedNodeId,
=======
        selectedNodeId: wasSelected ? null : state.selectedNodeId,
>>>>>>> 9ab504352338fde6aa77b787e14ab6703eb69f32
      };
    }

    case "EDIT_BRIEF":
<<<<<<< HEAD
      if (!action.sectionId) return state;
      return {
        ...state,
        briefEdits: { ...state.briefEdits, [action.sectionId]: action.text ?? "" },
      };

    case "RESET_BRIEF": {
      if (!action.sectionId || !Object.hasOwn(state.briefEdits, action.sectionId)) return state;
      const briefEdits = { ...state.briefEdits };
      delete briefEdits[action.sectionId];
      return { ...state, briefEdits };
    }

    case "TOGGLE_DELIVERABLE": {
      if (!action.id) return state;
      const checked = { ...state.checked };
      if (checked[action.id]) {
        delete checked[action.id];
      } else {
        checked[action.id] = true;
      }
      return { ...state, checked };
    }

    case "RESET":
      return { ...initialState };

    default:
      return state;
=======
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
>>>>>>> 9ab504352338fde6aa77b787e14ab6703eb69f32
  }
}

export function useAppState() {
<<<<<<< HEAD
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);

  useEffect(() => {
    saveState(state);
  }, [state]);

=======
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  useEffect(() => saveState(state), [state]);
>>>>>>> 9ab504352338fde6aa77b787e14ab6703eb69f32
  return [state, dispatch];
}
