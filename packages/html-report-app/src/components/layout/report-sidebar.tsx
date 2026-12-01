import { screens } from "../../app/report-data";
import type { ScreenId } from "../../app/report-data";
import { LabelSm, NavText } from "../design/typography";
import { Icon } from "../design/icon";
import { cn } from "../../lib/utils";

type ReportSidebarProps = {
  activeScreen: ScreenId;
  repositoryName: string;
  isMobileMenuOpen: boolean;
  onNavigate: () => void;
};

const visibleScreens = screens.filter((screen) => screen.visible !== false);

export const ReportSidebar = ({
  activeScreen,
  repositoryName,
  isMobileMenuOpen,
  onNavigate,
}: ReportSidebarProps) => (
  <aside
    className={cn(
      "fixed left-0 top-0 z-50 flex h-screen flex-col bg-[#f2f4f6] py-6 transition-transform duration-300 md:translate-x-0 md:w-[4.5rem] lg:w-64",
      isMobileMenuOpen ? "translate-x-0 w-64" : "-translate-x-full w-64",
    )}
  >
    <a
      className="mb-10 flex items-center gap-3 overflow-hidden px-4 lg:px-6"
      href="#executive-overview"
      onClick={onNavigate}
    >
      <div className="flex h-8 w-8 min-w-[2rem] items-center justify-center rounded-lg bg-primary text-on-primary">
        <Icon className="h-5 w-5" name="security" />
      </div>
      <div className="block md:hidden lg:block">
        <span className="whitespace-nowrap text-lg font-semibold tracking-tight text-[#2d3338]">
          CodeSentinel
        </span>
        <LabelSm as="p" className="tracking-widest">
          Engineering Intelligence
        </LabelSm>
      </div>
    </a>

    <nav className="flex-1 space-y-1 px-2 lg:px-3">
      {visibleScreens.map((screen) => (
        <a
          className={
            screen.id === activeScreen
              ? "flex items-center gap-3 border-r-2 border-[#5f5e60] bg-white/50 px-3 py-2.5 font-semibold text-[#2d3338] transition-all duration-200 ease-in-out md:justify-center lg:justify-start"
              : "flex items-center gap-3 px-3 py-2.5 font-medium text-[#596065] transition-colors hover:bg-white/30 md:justify-center lg:justify-start"
          }
          href={`#${screen.id}`}
          key={screen.id}
          onClick={onNavigate}
        >
          <Icon className="h-5 w-5 shrink-0" name={screen.icon} />
          <NavText as="span" className="text-inherit md:hidden lg:inline">
            {screen.label}
          </NavText>
        </a>
      ))}
    </nav>

    <div className="mt-auto px-2 lg:px-6 md:hidden lg:block">
      <LabelSm as="p">Repository</LabelSm>
      <p className="break-all text-xs font-medium text-on-surface">{repositoryName}</p>
    </div>
  </aside>
);
