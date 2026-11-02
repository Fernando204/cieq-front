import { useMemo } from "react";
import { applySeries, useAppState } from "./store";
import { ANOS, FREE } from "./data";

export function useInds() {
  const st = useAppState();
  const inds = useMemo(() => applySeries(st.series), [st.series]);
  const byId = (id: string) => inds.find((i) => i.id === id)!;
  const pro = st.plano === "pro";
  const lf = pro ? 0 : ANOS.indexOf(FREE[0]);
  return { st, inds, byId, pro, lf };
}
