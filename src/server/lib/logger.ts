type LogMeta = Record<string, string | number | boolean | undefined>;

const formatMeta = (meta?: LogMeta): string => {
  if (!meta) {
    return "";
  }

  const entries = Object.entries(meta)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${String(value)}`);

  return entries.length ? ` ${entries.join(" ")}` : "";
};

export const logger = {
  info(message: string, meta?: LogMeta) {
    console.info(`[info] ${message}${formatMeta(meta)}`);
  },
  warn(message: string, meta?: LogMeta) {
    console.warn(`[warn] ${message}${formatMeta(meta)}`);
  },
  error(message: string, meta?: LogMeta) {
    console.error(`[error] ${message}${formatMeta(meta)}`);
  }
};
