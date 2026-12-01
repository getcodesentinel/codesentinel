import type { ReactNode } from "react";
import { BodyMd, LabelSm } from "./typography";
import { cn } from "../../lib/utils";

type PageIntroProps = {
  label: string;
  title: string;
  description: ReactNode;
  aside?: ReactNode;
  meta?: ReactNode;
  className?: string;
  contentClassName?: string;
  labelClassName?: string;
};

export const PageIntro = ({
  label,
  title,
  description,
  aside,
  meta,
  className,
  contentClassName,
  labelClassName,
}: PageIntroProps) => (
  <section className={cn("flex flex-col gap-6 lg:flex-row lg:items-end", className)}>
    <div className={cn("max-w-3xl", contentClassName)}>
      <LabelSm as="p" className={cn("mb-1 tracking-[0.1em]", labelClassName)}>
        {label}
      </LabelSm>
      <h1 className="text-3xl font-semibold tracking-tight text-on-surface">{title}</h1>
      <BodyMd className="mt-2">{description}</BodyMd>
      {meta === undefined ? null : (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-[0.8125rem] text-on-surface-variant">
          {meta}
        </div>
      )}
    </div>
    {aside === undefined ? null : <div className="flex gap-4">{aside}</div>}
  </section>
);
