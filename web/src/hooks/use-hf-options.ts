import { useState } from "react";
import type { HFOptions } from "@/lib/types";

const TOKEN_KEY = "aibomgen.hf_token";

/** HF settings; the token is kept in sessionStorage only when the user opts in. */
export function useHFOptions() {
  const [opts, setOpts] = useState<HFOptions>(() => ({
    hf_token: sessionStorage.getItem(TOKEN_KEY) ?? "",
    hf_base_url: "",
    hf_timeout: 10,
  }));
  const [remember, setRemember] = useState(() => sessionStorage.getItem(TOKEN_KEY) !== null);

  function update(next: HFOptions, rememberNext = remember) {
    setOpts(next);
    setRemember(rememberNext);
    if (rememberNext) sessionStorage.setItem(TOKEN_KEY, next.hf_token ?? "");
    else sessionStorage.removeItem(TOKEN_KEY);
  }
  return { opts, remember, update };
}
