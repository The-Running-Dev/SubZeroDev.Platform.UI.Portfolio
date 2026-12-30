import type { ReactElement } from "react";
import type { CVBadgeV1, CVCareerPeriodV1, CVContributionV1, CVEducationV1, CVProjectV1, CVRoleV1, CVTextV1, CVViewModelV1, EducationTitleFieldV1, IconRenderer, LinkRenderer, PortfolioViewModelV1, ProjectCardViewModelV1, ProjectsActionV1, ProjectsLabelsV1, ProjectsResultsV1, ProjectsViewModelV1, RichTextSlot } from "./index.js";

export interface BlockProps {
  readonly id?: string;
  readonly className?: string;
  readonly heading?: string;
  readonly headingLevel?: 1 | 2 | 3 | 4;
  readonly renderLink?: LinkRenderer;
  readonly renderIcon?: IconRenderer;
}
export interface CVBlockProps extends BlockProps {
  readonly richTextSlots?: readonly RichTextSlot[];
}

// CV
export function CVHeader(props: BlockProps & { readonly header: CVViewModelV1["header"] }): ReactElement;
export function SectionNav(props: BlockProps & {
  readonly label: string;
  readonly items: readonly { readonly targetId: string; readonly label: string }[];
}): ReactElement;
export function TechOverview(props: BlockProps & {
  readonly badges: readonly CVBadgeV1[]; readonly chips: readonly string[];
}): ReactElement;
export function RoleTimeline(props: CVBlockProps & { readonly roles: readonly CVRoleV1[] }): ReactElement;
export function RoleEntry(props: Omit<CVBlockProps, "heading"> & { readonly role: CVRoleV1 }): ReactElement;
export function EducationList(props: BlockProps & {
  readonly items: readonly CVEducationV1[]; readonly titleField?: EducationTitleFieldV1;
}): ReactElement;
export function EducationEntry(props: Omit<BlockProps, "heading"> & {
  readonly item: CVEducationV1; readonly titleField?: EducationTitleFieldV1;
}): ReactElement;
export function CVSummary(props: CVBlockProps & { readonly body: CVTextV1 }): ReactElement;
export function AchievementList(props: CVBlockProps & { readonly items: readonly CVTextV1[] }): ReactElement;
export function ContributionList(props: CVBlockProps & { readonly items: readonly CVContributionV1[] }): ReactElement;
export function CareerTimeline(props: BlockProps & { readonly periods: readonly CVCareerPeriodV1[] }): ReactElement;
export function ProjectList(props: CVBlockProps & { readonly projects: readonly CVProjectV1[] }): ReactElement;
export function Quote(props: CVBlockProps & { readonly body: CVTextV1 }): ReactElement;

// Projects
export function ProjectHeader(props: BlockProps & { readonly title: string; readonly subtitle?: string }): ReactElement;
export function ProjectStats(props: BlockProps & { readonly items: PortfolioViewModelV1["statistics"] }): ReactElement;
export function SearchBox(props: BlockProps & {
  readonly value: string; readonly label: string; readonly clearLabel: string;
  readonly onChange: (value: string) => void;
}): ReactElement;
export function FilterBar(props: BlockProps & {
  readonly results: ProjectsResultsV1;
  readonly onAction: (action: ProjectsActionV1) => void;
  readonly controls?: readonly ("category" | "subcategory" | "tag" | "updated" | "sort" | "clear-all")[];
  readonly sort?: { readonly value: string; readonly choices: ProjectsViewModelV1["sortChoices"] };
  readonly labels?: Partial<ProjectsLabelsV1>;
}): ReactElement;
export function ResultsHeader(props: BlockProps & {
  readonly visibleCount: number; readonly totalCount: number;
  readonly search?: string; readonly labels?: Partial<ProjectsLabelsV1>;
  readonly unmatchedFacet?: ProjectsResultsV1["unmatchedFacet"];
  readonly backToFilters?: { readonly label: string; readonly onClick: () => void };
}): ReactElement;
export function ProjectCard(props: BlockProps & {
  readonly project: ProjectCardViewModelV1;
  readonly tagLabels?: Readonly<Record<string, string>>;
  readonly collapsedTagCount?: number;
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
  readonly activeTags?: readonly string[];
  readonly tagsDisabled?: boolean;
  readonly onTagSelect?: (tag: string) => void;
  readonly age?: { readonly label: string; readonly recent: boolean };
  readonly labels?: Partial<ProjectsLabelsV1>;
}): ReactElement;

// Home
export function Hero(props: BlockProps & { readonly title: string; readonly summary?: string }): ReactElement;
export function StatGrid(props: BlockProps & { readonly items: PortfolioViewModelV1["statistics"] }): ReactElement;
export function CategoryGrid(props: BlockProps & { readonly categories: PortfolioViewModelV1["categories"] }): ReactElement;
export function TechStack(props: BlockProps & { readonly technologies: PortfolioViewModelV1["technologies"] }): ReactElement;
export function RecentProjects(props: BlockProps & {
  readonly projects: readonly ProjectCardViewModelV1[]; readonly collapsedTagCount?: number;
}): ReactElement;

// Reading settings. The host keeps the value and saves it.
/** One button that asks for the other theme. Its text is `labels[value]`. */
export function ThemeToggle(props: BlockProps & {
  readonly value: "light" | "dark";
  readonly labels: { readonly light: string; readonly dark: string };
  readonly onChange: (value: "light" | "dark") => void;
}): ReactElement;
export { ReaderModeControl, TextSizeControl } from "./index.js";
