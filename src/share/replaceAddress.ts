/**
 * Changes the address of the page without leaving it. A page that is shown inside another one may not do that.
 * It then works on, and only its address stays behind.
 */
export function replaceAddress(next: string | URL): void {
  try {
    window.history.replaceState(null, "", next);
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
  }
}
