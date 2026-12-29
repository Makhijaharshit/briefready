// All app state lives here (PRD sections 10 and 13).
// App.jsx calls useAppState() and passes { state, dispatch } to every tab.
import { useEffect, useReducer } from "react";

const STORAGE_KEY = "briefready";
const VALID_KINDS = ["requirement", "constraint", "decision"];
const VALID_STATUSES = ["confirmed", "unclear", "missing"];
const VALID_PRIORITIES = ["high", "medium", "low"];

export const initialState = {
  requestText: "",
  analysis: null, // the Analysis from shared/schema.js
  simulation: null, // result of simulateCouponCodes; only { supported: false } if not a store
  simulationAccepted: false,
  briefEdits: {}, // { sectionId: "user's text" }
  checked: {}, // { deliverableId: true }
  answerDrafts: {}, // { questionId: "typed but not saved" }
  selectedNodeId: null,
  isSample: false,
};

// Returns the list with `changes` applied to the entry that has this id.
const updateById = (list, id, changes) =>
  list.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry));

// Returns a copy of the object without one key.
function without(object, key) {
  const { [key]: removed, ...rest } = object;
  return rest;
}

function normaliseAnswer(answer) {
  if (typeof answer !== "string") return null;
  const trimmed = answer.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normaliseQuestion(question) {
  if (!question || typeof question !== "object") return null;
  const text = typeof question.text === "string" ? question.text.trim() : "";
  if (!text) return null;
  return {
    text,
    priority: VALID_PRIORITIES.includes(question.priority) ? question.priority : "medium",
    reason: (typeof question.reason === "string" ? question.reason.trim() : "") || "Added by you.",
  };
}

// Fills in every field an item needs, so a form only has to send what the user typed.
function newUserItem(incoming, items) {
  const numbers = items
    .filter((i) => i.id.startsWith("user_"))
    .map((i) => Number(i.id.slice(5)))
    .filter((n) => Number.isFinite(n));
  const title = (incoming?.title ?? "").trim() || "Untitled";
  const description = (incoming?.description ?? "").trim();
  const kind = VALID_KINDS.includes(incoming?.kind) ? incoming.kind : "requirement";
  const status = VALID_STATUSES.includes(incoming?.status) ? incoming.status : "confirmed";

  return {
    id: `user_${Math.max(0, ...numbers) + 1}`,
    kind,
    title,
    description,
    tag: "other",
    status,
    evidence: null,
    needsReview: false,
    edited: false,
    reason: normaliseAnswer(incoming?.reason),
    question: normaliseQuestion(incoming?.question),
    answer: null,
    origin: "user",
  };
}

function deleteItem(state, id) {
  const { analysis, simulation } = state;
  if (!analysis || !id) return state;
  const notLinked = (edge) => edge.source !== id && edge.target !== id;
  return {
    ...state,
    analysis: {
      ...analysis,
      items: analysis.items.filter((i) => i.id !== id),
      edges: analysis.edges.filter(notLinked),
      contradictions: analysis.contradictions.map((c) => ({
        ...c,
        itemIds: c.itemIds.filter((itemId) => itemId !== id),
      })),
    },
    simulation: simulation?.supported
      ? { ...simulation, edges: (simulation.edges ?? []).filter(notLinked) }
      : simulation,
    selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
    answerDrafts: without(state.answerDrafts, id),
  };
}

// The id can belong to an item, a contradiction or an accepted simulated item.
function setAnswer(state, id, text) {
  if (!state.analysis || !id) return state;
  const answer = normaliseAnswer(text); // a blank answer clears it
  const { analysis, simulation, simulationAccepted } = state;
  return {
    ...state,
    analysis: {
      ...analysis,
      items: updateById(analysis.items, id, { answer }),
      contradictions: updateById(analysis.contradictions, id, { answer }),
    },
    simulation:
      simulationAccepted && simulation?.items
        ? { ...simulation, items: updateById(simulation.items, id, { answer }) }
        : simulation,
    answerDrafts: without(state.answerDrafts, id),
  };
}

export function hasUserEdits(state) {
  if (!state.analysis) return false;
  if (state.analysis.items?.some((item) => item.edited || item.origin === "user" || item.answer)) return true;
  if (state.analysis.contradictions?.some((c) => c.answer)) return true;
  if (state.simulationAccepted) return true;
  if (Object.keys(state.briefEdits ?? {}).length > 0) return true;
  if (Object.values(state.checked ?? {}).some(Boolean)) return true;
  if (Object.values(state.answerDrafts).some((draft) => draft.trim())) return true;
  return false;
}

export function reducer(state, action) {
  const { analysis } = state;
  switch (action.type) {
    case "SET_TEXT":
      return { ...state, requestText: action.text ?? "" };

    case "LOAD_ANALYSIS": // a new analysis replaces everything
      return {
        ...initialState,
        requestText: action.requestText ?? "",
        analysis: action.analysis ?? null,
        isSample: Boolean(action.isSample),
      };

    case "ADD_ITEM":
      if (!analysis || !action.item) return state;
      return {
        ...state,
        analysis: { ...analysis, items: [...analysis.items, newUserItem(action.item, analysis.items)] },
      };

    case "EDIT_ITEM": {
      if (!analysis || !action.id || !action.changes) return state;
      const item = analysis.items.find((i) => i.id === action.id);
      if (!item) return state;
      // Editing counts as reviewing unless explicitly kept. Only AI and rule items get "Edited".
      const changes = { needsReview: false, ...action.changes, edited: item.origin !== "user" };
      return {
        ...state,
        analysis: { ...analysis, items: updateById(analysis.items, action.id, changes) },
      };
    }

    case "DELETE_ITEM":
      return deleteItem(state, action.id);

    case "SET_ANSWER":
      return setAnswer(state, action.id, action.answer);

    case "DRAFT_ANSWER":
      if (!action.id) return state;
      return { ...state, answerDrafts: { ...state.answerDrafts, [action.id]: action.text ?? "" } };

    case "SELECT_NODE":
      return { ...state, selectedNodeId: action.id ?? null };

    case "PREVIEW_SIMULATION":
      return { ...state, simulation: action.simulation ?? null, simulationAccepted: false };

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
      if (!action.sectionId) return state;
      return { ...state, briefEdits: { ...state.briefEdits, [action.sectionId]: action.text ?? "" } };

    case "RESET_BRIEF":
      if (!action.sectionId) return state;
      return { ...state, briefEdits: without(state.briefEdits, action.sectionId) };

    case "TOGGLE_DELIVERABLE":
      if (!action.id) return state;
      return {
        ...state,
        checked: state.checked[action.id]
          ? without(state.checked, action.id)
          : { ...state.checked, [action.id]: true },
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
      answerDrafts: saved.answerDrafts && typeof saved.answerDrafts === "object" ? saved.answerDrafts : {},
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
    // Nothing to do: see the note above loadState.
  }
}

export function useAppState() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  useEffect(() => saveState(state), [state]);
  return [state, dispatch];
}
