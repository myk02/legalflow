/**
 * Loads Paystack InlineJS v2 (Popup) from the official CDN.
 * https://paystack.com/docs/payments/accept-payments/#popup
 *
 * Failures are not cached permanently: if loading fails (blocked by an
 * extension, network hiccup, timeout), the next call retries with a fresh
 * script tag. Callers should also keep a redirect fallback ready.
 */

const PAYSTACK_INLINE_SRC = "https://js.paystack.co/v2/inline.js";
const LOAD_TIMEOUT_MS = 20_000;

let loaderPromise: Promise<PaystackPopConstructor> | null = null;

function injectScript(): Promise<PaystackPopConstructor> {
  return new Promise<PaystackPopConstructor>((resolve, reject) => {
    // Remove any dead script tag from a previous failed attempt.
    document
      .querySelectorAll<HTMLScriptElement>(`script[src="${PAYSTACK_INLINE_SRC}"]`)
      .forEach((el) => el.remove());

    const script = document.createElement("script");
    script.src = PAYSTACK_INLINE_SRC;
    script.async = true;

    const timer = window.setTimeout(() => {
      cleanup();
      script.remove();
      reject(new Error("Paystack is taking too long to load."));
    }, LOAD_TIMEOUT_MS);

    const cleanup = () => window.clearTimeout(timer);

    script.addEventListener(
      "load",
      () => {
        cleanup();
        if (window.PaystackPop) {
          resolve(window.PaystackPop);
        } else {
          reject(new Error("Paystack did not initialize correctly."));
        }
      },
      { once: true }
    );
    script.addEventListener(
      "error",
      () => {
        cleanup();
        reject(new Error("Could not reach Paystack. Check your connection or disable ad blockers for this site."));
      },
      { once: true }
    );

    document.body.appendChild(script);
  });
}

export function loadPaystack(): Promise<PaystackPopConstructor> {
  if (window.PaystackPop) return Promise.resolve(window.PaystackPop);
  if (!loaderPromise) {
    loaderPromise = injectScript().catch((error) => {
      // Allow a clean retry on the next call.
      loaderPromise = null;
      throw error;
    });
  }
  return loaderPromise;
}

/** Warm up the SDK early so checkout opens instantly. Errors are ignored here. */
export function preloadPaystack(): void {
  void loadPaystack().catch(() => undefined);
}
