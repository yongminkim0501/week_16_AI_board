import { useEffect, useRef, useState } from "react";
import {
  type AIInput,
  type AIMode,
  type AIResponse,
  requestAI,
} from "@/lib/ai-api";
import { errorMessage } from "@/lib/board-api";

type State = {
  pending: boolean;
  result?: AIResponse;
  error?: string;
};

export function useAIRequest() {
  const active = useRef<AbortController | null>(null);
  const [state, setState] = useState<State>({ pending: false });

  useEffect(() => () => active.current?.abort(), []);

  function clear() {
    active.current?.abort();
    active.current = null;
    setState({ pending: false });
  }

  async function run(input: AIInput, mode: AIMode = "agent") {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setState({ pending: true });
    try {
      const result = await requestAI(mode, input, controller.signal);
      if (!controller.signal.aborted) setState({ pending: false, result });
    } catch (error) {
      if (!controller.signal.aborted) {
        setState({ pending: false, error: errorMessage(error) });
      }
    } finally {
      if (active.current === controller) active.current = null;
    }
  }

  return { ...state, run, clear };
}
