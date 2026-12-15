export function keepFresh({ load, retry }: { load: () => void; retry: () => void }): void {
  window.addEventListener("focus", retry);
  window.addEventListener("online", retry);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") load();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) load();
  });
}
