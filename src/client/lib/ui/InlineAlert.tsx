import type { ReactNode } from "react";

import { cx } from "./cx";

type InlineAlertProps = {
  title: string;
  children?: ReactNode;
  tone?: "error" | "info" | "success";
};

const toneClasses = {
  error: "alert--error",
  info: "alert--info",
  success: "alert--success"
};

export const InlineAlert = ({ title, children, tone = "info" }: InlineAlertProps) => (
  <div
    className={cx("alert", toneClasses[tone])}
    role={tone === "error" ? "alert" : "status"}
  >
    <p className="font-semibold">{title}</p>
    {children ? <div className="mt-1 leading-6">{children}</div> : null}
  </div>
);
