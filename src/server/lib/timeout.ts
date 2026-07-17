export type LinkedTimeoutSignal = {
  signal: AbortSignal;
  clear: () => void;
  timedOut: () => boolean;
};

export const createLinkedTimeoutSignal = (
  timeoutMs: number,
  parentSignal?: AbortSignal
): LinkedTimeoutSignal => {
  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error("Timed out"));
  }, timeoutMs);

  const abortFromParent = () => {
    controller.abort(parentSignal?.reason ?? new Error("Aborted"));
  };

  if (parentSignal) {
    if (parentSignal.aborted) {
      abortFromParent();
    } else {
      parentSignal.addEventListener("abort", abortFromParent, { once: true });
    }
  }

  return {
    signal: controller.signal,
    timedOut: () => timedOut,
    clear: () => {
      clearTimeout(timeoutId);
      parentSignal?.removeEventListener("abort", abortFromParent);
    }
  };
};

export const sleep = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new Error("Aborted"));
      return;
    }

    const timeoutId = setTimeout(resolve, ms);

    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timeoutId);
        reject(signal.reason ?? new Error("Aborted"));
      },
      { once: true }
    );
  });
