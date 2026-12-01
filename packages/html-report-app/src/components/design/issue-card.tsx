import { SurfaceCard } from "./surfaces";
import { BodySm, LabelSm, TitleMd } from "./typography";

type IssueCardProps = {
  tag: string;
  title: string;
  copy: string;
};

export const IssueCard = ({ tag, title, copy }: IssueCardProps) => (
  <SurfaceCard className="p-5 shadow-none">
    <div className="mb-2 flex items-start justify-between">
      <LabelSm className="text-on-surface-variant">{tag}</LabelSm>
    </div>
    <TitleMd as="h3" className="mb-1 text-sm font-bold">
      {title}
    </TitleMd>
    <BodySm className="text-xs leading-relaxed">{copy}</BodySm>
  </SurfaceCard>
);
