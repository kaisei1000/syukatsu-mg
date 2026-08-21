"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";

import type {
  Application,
  ApplicationType,
  PhaseFilter,
  ProgramFilter,
  Stage,
} from "../domain/application";
import {
  applicationTypes,
  createEmptyApplication,
  daysUntil,
  formatLongDate,
  formatShortDate,
  isTerminalStage,
  matchesPhase,
  phaseFilters,
  stagesFor,
} from "../domain/application";
import type { DeadlineNotificationSettings } from "../hooks/use-deadline-notifications";
import { downloadDeadlineCalendar } from "../lib/deadline-calendar";
import { ApplicationCard } from "./application-card";
import { ApplicationFormModal } from "./application-form-modal";
import { DeadlineNotificationModal } from "./deadline-notification-modal";
import { BriefcaseIcon, CalendarIcon, SearchIcon } from "./icons";

type DueItem = { application: Application; days: number };

type ApplicationBoardProps = {
  applications: Application[];
  readOnly?: boolean;
  loading?: boolean;
  error?: string;
  migrationCount?: number;
  userLabel?: string;
  onSignOut?: () => Promise<void>;
  onAdd?: (application: Application) => Promise<void>;
  onUpdate?: (application: Application) => Promise<void>;
  onDelete?: (applicationId: string) => Promise<void>;
  onStageChange?: (applicationId: string, stage: Stage) => Promise<void>;
  notificationSettings?: DeadlineNotificationSettings;
  notificationPermission?: string;
  dueSoon?: DueItem[];
  onEnableNotifications?: () => Promise<boolean>;
  onDisableNotifications?: () => Promise<void>;
  isAdmin?: boolean;
};

export function ApplicationBoard({
  applications,
  readOnly = false,
  loading = false,
  error = "",
  migrationCount = 0,
  userLabel,
  onSignOut,
  onAdd,
  onUpdate,
  onDelete,
  onStageChange,
  notificationSettings = { browserEnabled: false, leadDays: [7, 3, 1, 0] },
  notificationPermission = "default",
  dueSoon = [],
  onEnableNotifications,
  onDisableNotifications,
  isAdmin = false,
}: ApplicationBoardProps) {
  const [query, setQuery] = useState("");
  const [programFilter, setProgramFilter] = useState<ProgramFilter>("すべて");
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>("すべて");
  const [draft, setDraft] = useState<Application | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "industry">("list");
  const [notificationOpen, setNotificationOpen] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!draft) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmDelete(false);
        setDraft(null);
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [draft]);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    if (migrationCount) announce(`端末内の選考${migrationCount}件をクラウドへ移行しました`);
  }, [migrationCount]);

  const visibleApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("ja");
    return applications
      .filter((application) => (
        programFilter === "すべて" || application.applicationType === programFilter
      ))
      .filter((application) => matchesPhase(application.stage, phaseFilter))
      .filter((application) => {
        if (!normalizedQuery) return true;
        return [
          application.name,
          application.industry,
          application.applicationType,
          application.programName,
          application.nextAction,
        ]
          .join(" ")
          .toLocaleLowerCase("ja")
          .includes(normalizedQuery);
      })
      .sort((a, b) => {
        if (!a.nextDate) return 1;
        if (!b.nextDate) return -1;
        return a.nextDate.localeCompare(b.nextDate);
      });
  }, [applications, phaseFilter, programFilter, query]);

  const industryGroups = useMemo(() => {
    const grouped = new Map<string, Application[]>();
    visibleApplications.forEach((application) => {
      const industry = application.industry.trim() || "業界未設定";
      grouped.set(industry, [...(grouped.get(industry) ?? []), application]);
    });
    return [...grouped.entries()].sort(([a], [b]) => {
      if (a === "業界未設定") return 1;
      if (b === "業界未設定") return -1;
      return a.localeCompare(b, "ja");
    });
  }, [visibleApplications]);

  const activeCount = applications.filter((application) => !isTerminalStage(application.stage)).length;
  const internshipCount = applications.filter((application) => (
    ["参加決定", "参加前", "参加中", "参加済み"].includes(application.stage)
  )).length;
  const offerCount = applications.filter((application) => application.stage === "内定").length;
  const nextDeadline = applications
    .filter((application) => application.nextDate && !isTerminalStage(application.stage))
    .sort((a, b) => a.nextDate.localeCompare(b.nextDate))[0];
  const deadlineDays = nextDeadline ? daysUntil(nextDeadline.nextDate) : null;
  const isEditing = draft
    ? applications.some((application) => application.id === draft.id)
    : false;

  function announce(message: string) {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2800);
  }

  function openAddForm() {
    if (readOnly) return;
    setConfirmDelete(false);
    setDraft(createEmptyApplication());
  }

  function openEditForm(application: Application) {
    if (readOnly) return;
    setConfirmDelete(false);
    setDraft({ ...application });
  }

  function closeForm() {
    if (saving) return;
    setConfirmDelete(false);
    setDraft(null);
  }

  function changeApplicationType(type: ApplicationType) {
    if (!draft) return;
    const options = stagesFor(type);
    const stage = options.some((option) => option === draft.stage)
      ? draft.stage
      : options[0];
    setDraft({ ...draft, applicationType: type, stage });
  }

  async function saveApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !draft.name.trim() || saving) return;

    const cleaned: Application = {
      ...draft,
      name: draft.name.trim(),
      industry: draft.industry.trim(),
      programName: draft.programName.trim(),
      nextAction: draft.nextAction.trim(),
      recruitmentUrl: draft.recruitmentUrl.trim(),
      portalUrl: draft.portalUrl.trim(),
      personalId: draft.personalId.trim(),
      notes: draft.notes.trim(),
    };

    setSaving(true);
    try {
      if (isEditing) await onUpdate?.(cleaned);
      else await onAdd?.(cleaned);
      setDraft(null);
      setConfirmDelete(false);
      announce(isEditing ? "選考情報を更新しました" : "選考を追加しました");
    } catch {
      announce("保存できませんでした。接続状態を確認してください");
    } finally {
      setSaving(false);
    }
  }

  async function deleteApplication() {
    if (!draft || saving) return;
    setSaving(true);
    try {
      await onDelete?.(draft.id);
      setDraft(null);
      setConfirmDelete(false);
      announce("選考を削除しました");
    } catch {
      announce("削除できませんでした。接続状態を確認してください");
    } finally {
      setSaving(false);
    }
  }

  async function updateStage(applicationId: string, stage: Stage) {
    try {
      await onStageChange?.(applicationId, stage);
      announce("選考段階を更新しました");
    } catch {
      announce("選考段階を更新できませんでした");
    }
  }

  async function copyPersonalId(application: Application) {
    if (!application.personalId) return;
    try {
      await navigator.clipboard.writeText(application.personalId);
      announce("個人IDをコピーしました");
    } catch {
      announce("個人IDをコピーできませんでした");
    }
  }

  function countForProgram(target: ProgramFilter) {
    if (target === "すべて") return applications.length;
    return applications.filter((application) => application.applicationType === target).length;
  }

  function countForPhase(target: PhaseFilter) {
    return applications
      .filter((application) => (
        programFilter === "すべて" || application.applicationType === programFilter
      ))
      .filter((application) => matchesPhase(application.stage, target)).length;
  }

  function clearFilters() {
    setQuery("");
    setProgramFilter("すべて");
    setPhaseFilter("すべて");
  }

  function exportCalendar() {
    const downloaded = downloadDeadlineCalendar(applications);
    announce(downloaded ? "締切カレンダーを書き出しました" : "登録できる締切がありません");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand brand-link" href={readOnly ? "/" : "/dashboard"}>
          <span className="brand-mark"><BriefcaseIcon /></span>
          <div>
            <p className="brand-name">就活ボード</p>
            <p className="brand-caption">選考を、迷わず前へ。</p>
          </div>
        </Link>
        <div className="topbar-actions">
          {readOnly ? (
            <Link className="secondary-button login-link" href="/login">ログイン</Link>
          ) : (
            <>
              <button
                className="notification-button"
                type="button"
                onClick={() => setNotificationOpen(true)}
              >
                <span aria-hidden="true">🔔</span>
                通知
                {dueSoon.length > 0 && <b>{dueSoon.length}</b>}
              </button>
              <Link className="section-nav-link" href="/es">ES保管</Link>
              {isAdmin && <Link className="admin-link" href="/admin">管理者</Link>}
              {userLabel && <span className="account-label" title={userLabel}>{userLabel}</span>}
              <button className="text-button" type="button" onClick={() => void onSignOut?.()}>ログアウト</button>
              <button className="primary-button" type="button" onClick={openAddForm}>
                <span aria-hidden="true">＋</span> 選考を追加
              </button>
            </>
          )}
        </div>
      </header>

      <section className="dashboard" aria-labelledby="page-title">
        {readOnly && (
          <div className="demo-banner">
            <div><strong>デモ一覧を表示中</strong><span>ログインすると、自分専用の選考データを登録・編集できます。</span></div>
            <Link href="/login">無料で利用を開始</Link>
          </div>
        )}
        {error && <div className="error-banner" role="alert">{error}</div>}

        <div className="intro-row">
          <div>
            <p className="eyebrow">MY JOB HUNTING</p>
            <h1 id="page-title">本選考もインターンも、<br />次の一手が見える。</h1>
            <p className="intro-copy">
              夏・秋・冬インターンから本選考まで、進捗・締切・企業マイページをひとつに。
            </p>
          </div>
          <div className="today-card">
            <span className="today-icon"><CalendarIcon /></span>
            <div>
              <span className="today-label">TODAY</span>
              <strong>{formatLongDate(new Date())}</strong>
            </div>
          </div>
        </div>

        <section className="stats-grid stats-grid--five" aria-label="選考状況の概要">
          <article className="stat-card stat-card--wide">
            <span className="stat-label">登録選考</span>
            <div className="stat-value-row"><strong>{applications.length}</strong><span>件</span></div>
            <span className="stat-note">{readOnly ? "デモデータ" : "クラウドに自動保存"}</span>
          </article>
          <article className="stat-card">
            <span className="stat-dot blue" />
            <span className="stat-label">進行中</span>
            <div className="stat-value-row"><strong>{activeCount}</strong><span>件</span></div>
          </article>
          <article className="stat-card">
            <span className="stat-dot orange" />
            <span className="stat-label">インターン参加</span>
            <div className="stat-value-row"><strong>{internshipCount}</strong><span>件</span></div>
          </article>
          <article className="stat-card">
            <span className="stat-dot green" />
            <span className="stat-label">内定</span>
            <div className="stat-value-row"><strong>{offerCount}</strong><span>社</span></div>
          </article>
          <article className="stat-card deadline-card">
            <span className="stat-label">次の締切</span>
            <strong>{nextDeadline ? formatShortDate(nextDeadline.nextDate) : "未設定"}</strong>
            {deadlineDays !== null && (
              <span className={`deadline-tag ${deadlineDays < 0 ? "overdue" : ""}`}>
                {deadlineDays < 0
                  ? `${Math.abs(deadlineDays)}日超過`
                  : deadlineDays === 0
                    ? "今日"
                    : `あと${deadlineDays}日`}
              </span>
            )}
          </article>
        </section>

        <section className="list-section" aria-labelledby="applications-title">
          <div className="list-header">
            <div>
              <p className="section-kicker">APPLICATIONS</p>
              <h2 id="applications-title">企業・選考一覧</h2>
            </div>
            <label className="search-box">
              <SearchIcon />
              <span className="sr-only">選考を検索</span>
              <input
                type="search"
                placeholder="企業名・プログラム名で検索"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <button
                  className="search-clear"
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="検索をクリア"
                >
                  ×
                </button>
              )}
            </label>
          </div>

          <div className="filter-stack">
            <div className="filter-group">
              <span className="filter-label">選考区分</span>
              <div className="filter-row program-filter-row" aria-label="選考区分で絞り込み">
                {(["すべて", ...applicationTypes] as ProgramFilter[]).map((item) => (
                  <button
                    className={`filter-chip program-chip ${programFilter === item ? "active" : ""}`}
                    type="button"
                    key={item}
                    onClick={() => setProgramFilter(item)}
                    aria-pressed={programFilter === item}
                  >
                    {item} <span>{countForProgram(item)}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="filter-group">
              <span className="filter-label">現在の段階</span>
              <div className="filter-row" aria-label="選考段階で絞り込み">
                {phaseFilters.map((item) => (
                  <button
                    className={`filter-chip ${phaseFilter === item ? "active" : ""}`}
                    type="button"
                    key={item}
                    onClick={() => setPhaseFilter(item)}
                    aria-pressed={phaseFilter === item}
                  >
                    {item} <span>{countForPhase(item)}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="view-mode-row">
              <span className="filter-label">表示方法</span>
              <div className="view-toggle" aria-label="一覧の表示方法">
                <button
                  type="button"
                  className={viewMode === "list" ? "active" : ""}
                  onClick={() => setViewMode("list")}
                  aria-pressed={viewMode === "list"}
                >
                  一覧
                </button>
                <button
                  type="button"
                  className={viewMode === "industry" ? "active" : ""}
                  onClick={() => setViewMode("industry")}
                  aria-pressed={viewMode === "industry"}
                >
                  業界別
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="loading-state" aria-live="polite"><span className="spinner" />選考データを読み込んでいます</div>
          ) : visibleApplications.length && viewMode === "industry" ? (
            <div className="industry-groups">
              {industryGroups.map(([industry, groupedApplications]) => (
                <section className="industry-group" key={industry} aria-labelledby={`industry-${industry}`}>
                  <div className="industry-heading">
                    <h3 id={`industry-${industry}`}>{industry}</h3>
                    <span>{groupedApplications.length}社</span>
                  </div>
                  <div className="company-grid">
                    {groupedApplications.map((application) => (
                      <ApplicationCard
                        key={application.id}
                        application={application}
                        readOnly={readOnly}
                        showPrivateFields={!readOnly}
                        onEdit={openEditForm}
                        onStageChange={updateStage}
                        onCopyPersonalId={copyPersonalId}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : visibleApplications.length ? (
            <div className="company-grid">
              {visibleApplications.map((application) => (
                <ApplicationCard
                  key={application.id}
                  application={application}
                  readOnly={readOnly}
                  showPrivateFields={!readOnly}
                  onEdit={openEditForm}
                  onStageChange={updateStage}
                  onCopyPersonalId={copyPersonalId}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon"><BriefcaseIcon /></span>
              <h3>{applications.length ? "条件に合う選考がありません" : "最初の選考を登録しましょう"}</h3>
              <p>
                {applications.length
                  ? "検索条件や選考区分を変更してください。"
                  : "本選考やインターンの進捗を、プログラムごとに登録できます。"}
              </p>
              {applications.length ? (
                <button className="secondary-button" type="button" onClick={clearFilters}>条件をクリア</button>
              ) : readOnly ? (
                <Link className="primary-button" href="/login">ログインして利用を開始</Link>
              ) : (
                <button className="primary-button" type="button" onClick={openAddForm}>＋ 選考を追加</button>
              )}
            </div>
          )}
        </section>
      </section>

      {draft && !readOnly && (
        <ApplicationFormModal
          application={draft}
          isEditing={isEditing}
          confirmDelete={confirmDelete}
          onChange={setDraft}
          onApplicationTypeChange={changeApplicationType}
          onClose={closeForm}
          onSubmit={saveApplication}
          onRequestDelete={() => setConfirmDelete(true)}
          onDelete={deleteApplication}
        />
      )}

      {notificationOpen && !readOnly && (
        <DeadlineNotificationModal
          settings={notificationSettings}
          permission={notificationPermission}
          dueSoon={dueSoon}
          onClose={() => setNotificationOpen(false)}
          onEnable={async () => {
            const enabled = await onEnableNotifications?.() ?? false;
            announce(enabled ? "ブラウザ通知を有効にしました" : "通知を有効にできませんでした");
            return enabled;
          }}
          onDisable={async () => {
            await onDisableNotifications?.();
            announce("ブラウザ通知をオフにしました");
          }}
          onDownloadCalendar={exportCalendar}
        />
      )}

      <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast}</div>
    </main>
  );
}
