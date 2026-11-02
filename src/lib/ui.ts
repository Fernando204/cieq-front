import { useSyncExternalStore, type ReactNode } from "react";

/* toast */
let toastMsg = "";
let toastOn = false;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
const tl = new Set<() => void>();
let toastSnap = { msg: "", on: false };
export const toast = (msg: string) => {
  toastMsg = msg; toastOn = true; toastSnap = { msg: toastMsg, on: true };
  tl.forEach((l) => l());
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastOn = false; toastSnap = { msg: toastMsg, on: false }; tl.forEach((l) => l()); }, 2600);
};
export const useToast = () => useSyncExternalStore((fn) => { tl.add(fn); return () => { tl.delete(fn); }; }, () => toastSnap);
void toastOn;

/* gaveta do indicador */
interface DrawerSt { id: string | null; open: boolean }
let drawer: DrawerSt = { id: null, open: false };
let lastFocus: HTMLElement | null = null;
const dl = new Set<() => void>();
const setDrawer = (d: DrawerSt) => { drawer = d; dl.forEach((l) => l()); };
export const useDrawer = () => useSyncExternalStore((fn) => { dl.add(fn); return () => { dl.delete(fn); }; }, () => drawer);
export const drawerIsOpen = () => drawer.open;
export function openDrawer(id: string) {
  if (!drawer.open) lastFocus = document.activeElement as HTMLElement | null;
  document.body.style.overflow = "hidden";
  setDrawer({ id, open: true });
}
export function closeDrawer() {
  document.body.style.overflow = "";
  setDrawer({ id: drawer.id, open: false });
  if (lastFocus) lastFocus.focus();
}

/* janela modal */
interface ModalSt { title: string; body: ReactNode } 
let modalSt: ModalSt | null = null;
const ml = new Set<() => void>();
export const useModal = () => useSyncExternalStore((fn) => { ml.add(fn); return () => { ml.delete(fn); }; }, () => modalSt);
export const modalIsOpen = () => modalSt !== null;
export function openModal(title: string, body: ReactNode) { modalSt = { title, body }; ml.forEach((l) => l()); }
export function closeModal() { modalSt = null; ml.forEach((l) => l()); }

export async function copyText(text: string, ta?: HTMLTextAreaElement | null) {
  try { await navigator.clipboard.writeText(text); toast("Copiado para a área de transferência"); }
  catch { if (ta) { ta.focus(); ta.select(); } toast("Texto selecionado: use Ctrl+C para copiar"); }
}
