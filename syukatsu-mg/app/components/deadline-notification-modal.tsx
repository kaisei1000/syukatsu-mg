"use client";

import type { Application } from "../domain/application";
import { formatShortDate } from "../domain/application";
import type { DeadlineNotificationSettings } from "../hooks/use-deadline-notifications";

type DueItem = { application: Application; days: number };

type DeadlineNotificationModalProps = {
  settings: DeadlineNotificationSettings;
  permission: string;
  dueSoon: DueItem[];
  onClose: () => void;
  onEnable: () => Promise<boolean>;
  onDisable: () => Promise<void>;
  onDownloadCalendar: () => void;
};

export function DeadlineNotificationModal({
  settings,
  permission,
  dueSoon,
  onClose,
  onEnable,
  onDisable,
  onDownloadCalendar,
}: DeadlineNotificationModalProps) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="modal-card notification-modal" role="dialog" aria-modal="true" aria-labelledby="notification-title">
        <div className="modal-header">
          <div>
            <p className="section-kicker">DEADLINE ALERTS</p>
            <h2 id="notification-title">締切通知</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="閉じる">×</button>
        </div>

        <div className="notification-option">
          <div>
            <strong>ブラウザ通知</strong>
            <span>7日前・3日前・1日前・当日に、このサイトを開いている端末へ通知します。</span>
          </div>
          {settings.browserEnabled ? (
            <button className="secondary-button" type="button" onClick={() => void onDisable()}>オフにする</button>
          ) : (
            <button className="primary-button" type="button" onClick={() => void onEnable()}>通知を許可</button>
          )}
        </div>
        {permission === "denied" && (
          <p className="notification-warning">ブラウザ側で通知が拒否されています。ブラウザのサイト設定から許可してください。</p>
        )}
        {permission === "unsupported" && (
          <p className="notification-warning">このブラウザは通知機能に対応していません。</p>
        )}

        <div className="notification-option calendar-option">
          <div>
            <strong>カレンダー通知</strong>
            <span>締切を一括登録し、サイトを閉じている間も端末のカレンダーから通知を受け取れます。</span>
          </div>
          <button className="secondary-button" type="button" onClick={onDownloadCalendar}>カレンダーを書き出す</button>
        </div>

        <div className="free-plan-note">
          <strong>無料構成について</strong>
          <span>自動メール送信と、サイトを閉じた状態でのWebプッシュはサーバーの定期実行が必要なため、現在は利用していません。</span>
        </div>

        <div className="upcoming-deadlines">
          <div className="upcoming-heading"><strong>7日以内の締切</strong><span>{dueSoon.length}件</span></div>
          {dueSoon.length ? dueSoon.map(({ application, days }) => (
            <div className="upcoming-row" key={application.id}>
              <div><strong>{application.name}</strong><span>{application.nextAction || application.stage}</span></div>
              <div><b>{days === 0 ? "今日" : `あと${days}日`}</b><span>{formatShortDate(application.nextDate)}</span></div>
            </div>
          )) : <p className="upcoming-empty">7日以内の締切はありません。</p>}
        </div>
      </section>
    </div>
  );
}

