export const applicationTypes = [
  "本選考",
  "夏インターン",
  "秋インターン",
  "冬インターン",
] as const;

export type ApplicationType = (typeof applicationTypes)[number];

export const mainSelectionStages = [
  "興味あり",
  "ES準備中",
  "応募済み",
  "ES・書類選考",
  "Webテスト",
  "GD",
  "一次面接",
  "二次面接",
  "最終面接",
  "本選考落ち",
  "内定",
  "終了",
] as const;

export const internshipStages = [
  "情報収集中",
  "エントリー準備",
  "エントリー済み",
  "ES選考",
  "Webテスト",
  "GD",
  "面接",
  "参加決定",
  "参加前",
  "参加中",
  "参加済み",
  "優遇案内",
  "本選考案内",
  "インターン落ち",
  "終了",
] as const;

export type MainStage = (typeof mainSelectionStages)[number];
export type InternshipStage = (typeof internshipStages)[number];
export type Stage = MainStage | InternshipStage;

export type Application = {
  id: string;
  name: string;
  industry: string;
  applicationType: ApplicationType;
  programName: string;
  stage: Stage;
  nextAction: string;
  nextDate: string;
  recruitmentUrl: string;
  portalUrl: string;
  personalId: string;
  notes: string;
};

export const phaseFilters = [
  "すべて",
  "準備・応募",
  "選考中",
  "面接",
  "参加決定",
  "参加済み",
  "優遇・本選考案内",
  "内定",
  "不通過",
  "終了",
] as const;

export type ProgramFilter = ApplicationType | "すべて";
export type PhaseFilter = (typeof phaseFilters)[number];

export type FlowPosition = {
  current: number;
  total: number;
  percent: number;
  next: Stage | null;
};

export function stagesFor(type: ApplicationType): readonly Stage[] {
  return type === "本選考" ? mainSelectionStages : internshipStages;
}

export function createEmptyApplication(): Application {
  return {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `application-${Date.now()}`,
    name: "",
    industry: "",
    applicationType: "本選考",
    programName: "",
    stage: "興味あり",
    nextAction: "",
    nextDate: "",
    recruitmentUrl: "",
    portalUrl: "",
    personalId: "",
    notes: "",
  };
}

function tokyoIsoDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

function isoDateAfter(days: number) {
  const [year, month, day] = tokyoIsoDate().split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export function createSampleApplications(): Application[] {
  return [
    {
      id: "sample-alpha-main",
      name: "アルファコンサルティング",
      industry: "コンサルティング",
      applicationType: "本選考",
      programName: "ビジネスコンサルタント職",
      stage: "一次面接",
      nextAction: "ケース面接対策を仕上げる",
      nextDate: isoDateAfter(3),
      recruitmentUrl: "https://example.com/recruit",
      portalUrl: "https://example.com/",
      personalId: "ALPHA-2026-1048",
      notes: "志望動機と過去問を見直す",
    },
    {
      id: "sample-mirai-summer",
      name: "みらい銀行",
      industry: "金融",
      applicationType: "夏インターン",
      programName: "デジタル金融 Workshop",
      stage: "参加決定",
      nextAction: "事前課題を提出する",
      nextDate: isoDateAfter(7),
      recruitmentUrl: "https://example.com/careers",
      portalUrl: "https://example.com/",
      personalId: "MIRAI-8291",
      notes: "当日の質問を3つ準備する",
    },
    {
      id: "sample-next-autumn",
      name: "ネクストテクノロジー",
      industry: "IT・通信",
      applicationType: "秋インターン",
      programName: "AI・Analytics 3days",
      stage: "GD",
      nextAction: "GD選考に参加",
      nextDate: isoDateAfter(10),
      recruitmentUrl: "",
      portalUrl: "",
      personalId: "",
      notes: "結論から話すことを意識する",
    },
    {
      id: "sample-toto-winter",
      name: "東都エナジー",
      industry: "インフラ",
      applicationType: "冬インターン",
      programName: "DX事業体験 2days",
      stage: "ES選考",
      nextAction: "ESを提出する",
      nextDate: isoDateAfter(14),
      recruitmentUrl: "",
      portalUrl: "",
      personalId: "",
      notes: "データ分析経験を盛り込む",
    },
    {
      id: "sample-urban-main",
      name: "アーバンシステムズ",
      industry: "IT・通信",
      applicationType: "本選考",
      programName: "デジタル企画職",
      stage: "内定",
      nextAction: "内定者面談の日程を回答",
      nextDate: isoDateAfter(18),
      recruitmentUrl: "",
      portalUrl: "",
      personalId: "",
      notes: "",
    },
  ];
}

export function normalizeApplication(value: unknown): Application | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.name !== "string" || !raw.name.trim()) return null;

  const applicationType = applicationTypes.some((type) => type === raw.applicationType)
    ? raw.applicationType as ApplicationType
    : "本選考";
  const options = stagesFor(applicationType);
  const migratedStage = raw.stage === "書類選考" ? "ES・書類選考" : raw.stage;
  const stage = options.some((option) => option === migratedStage)
    ? migratedStage as Stage
    : options[0];

  return {
    id: typeof raw.id === "string" ? raw.id : `application-${Date.now()}-${Math.random()}`,
    name: raw.name.trim(),
    industry: typeof raw.industry === "string" ? raw.industry : "",
    applicationType,
    programName: typeof raw.programName === "string" ? raw.programName : "",
    stage,
    nextAction: typeof raw.nextAction === "string" ? raw.nextAction : "",
    nextDate: typeof raw.nextDate === "string" ? raw.nextDate : "",
    recruitmentUrl: typeof raw.recruitmentUrl === "string" ? raw.recruitmentUrl : "",
    portalUrl: typeof raw.portalUrl === "string" ? raw.portalUrl : "",
    personalId: typeof raw.personalId === "string" ? raw.personalId : "",
    notes: typeof raw.notes === "string" ? raw.notes : "",
  };
}

export function stageTone(stage: Stage) {
  if (["内定", "参加決定", "参加済み", "優遇案内", "本選考案内"].includes(stage)) return "green";
  if (["一次面接", "二次面接", "最終面接", "面接", "参加前", "参加中"].includes(stage)) return "orange";
  if (["ES・書類選考", "ES選考", "Webテスト", "GD", "応募済み", "エントリー済み"].includes(stage)) return "blue";
  if (["本選考落ち", "インターン落ち", "終了"].includes(stage)) return "rose";
  if (["ES準備中", "エントリー準備"].includes(stage)) return "purple";
  return "gray";
}

export function programTone(type: ApplicationType) {
  if (type === "夏インターン") return "summer";
  if (type === "秋インターン") return "autumn";
  if (type === "冬インターン") return "winter";
  return "main";
}

export function matchesPhase(stage: Stage, filter: PhaseFilter) {
  if (filter === "すべて") return true;
  if (filter === "準備・応募") {
    return ["興味あり", "情報収集中", "ES準備中", "エントリー準備", "応募済み", "エントリー済み"].includes(stage);
  }
  if (filter === "選考中") {
    return ["ES・書類選考", "ES選考", "Webテスト", "GD"].includes(stage);
  }
  if (filter === "面接") {
    return ["一次面接", "二次面接", "最終面接", "面接"].includes(stage);
  }
  if (filter === "参加決定") return ["参加決定", "参加前", "参加中"].includes(stage);
  if (filter === "参加済み") return stage === "参加済み";
  if (filter === "優遇・本選考案内") return ["優遇案内", "本選考案内"].includes(stage);
  if (filter === "不通過") return ["本選考落ち", "インターン落ち"].includes(stage);
  return stage === filter;
}

export function flowPosition(application: Application): FlowPosition {
  const options = stagesFor(application.applicationType);
  const index = Math.max(0, options.findIndex((stage) => stage === application.stage));
  const isTerminal = ["本選考落ち", "インターン落ち", "終了"].includes(application.stage);
  return {
    current: index + 1,
    total: options.length,
    percent: isTerminal ? 100 : Math.max(5, ((index + 1) / options.length) * 100),
    next: isTerminal ? null : options[index + 1] ?? null,
  };
}

export function isTerminalStage(stage: Stage) {
  return ["内定", "参加済み", "本選考落ち", "インターン落ち", "終了"].includes(stage);
}

export function safePortalUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export function maskedPersonalId(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 4) return "登録済み";
  return `•••• ${trimmed.slice(-4)}`;
}

export function formatShortDate(value: string) {
  if (!value) return "未設定";
  const date = new Date(`${value}T12:00:00`);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatLongDate(date: Date) {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function daysUntil(value: string) {
  const today = new Date(`${tokyoIsoDate()}T00:00:00Z`);
  const target = new Date(`${value}T00:00:00Z`);
  return Math.ceil((target.getTime() - today.getTime()) / 86_400_000);
}
