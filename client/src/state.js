import { useEffect, useReducer } from "react";

const STORAGE_KEY = "briefready_state_v1";

export const initialState = {
  requestText: "",
  analysis: null,
  simulation: null,
  simulationAccepted: false,
  briefEdits: {},
  checked: {},
  selectedNodeId: null,
  isSample: false,
};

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
      return {
        ...state,
        simulation: null,
        simulationAccepted: false,
        selectedNodeId: removedIds.has(state.selectedNodeId) ? null : state.selectedNodeId,
      };
    }

    case "EDIT_BRIEF":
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
  }
}

export function useAppState() {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);

  useEffect(() => {
    saveState(state);
  }, [state]);

  return [state, dispatch];
}
