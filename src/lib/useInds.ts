import { useMemo } from "react";
import { applySeries, isPro, useAppState } from "./store";
import { ANOS, FREE } from "./data";

export function useInds() {
  const st = useAppState();
  const inds = useMemo(() => applySeries(st.series), [st.series, st.dbSeries, st.authUser]);
  const byId = (id: string) => inds.find((i) => i.id === id)!;
  const pro = isPro();
  const lf = pro ? 0 : ANOS.indexOf(FREE[0]);
  return { st, inds, byId, pro, lf };
}
