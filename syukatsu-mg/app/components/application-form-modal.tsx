import type { FormEvent, MouseEvent } from "react";

import type { Application, ApplicationType, Stage } from "../domain/application";
import {
  applicationTypes,
  flowPosition,
  stagesFor,
} from "../domain/application";

type ApplicationFormModalProps = {
  application: Application;
  isEditing: boolean;
  confirmDelete: boolean;
  onChange: (application: Application) => void;
  onApplicationTypeChange: (type: ApplicationType) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onRequestDelete: () => void;
  onDelete: () => void;
};

export function ApplicationFormModal({
  application,
  isEditing,
  confirmDelete,
  onChange,
  onApplicationTypeChange,
  onClose,
  onSubmit,
  onRequestDelete,
  onDelete,
}: ApplicationFormModalProps) {
  const flow = flowPosition(application);

  function closeFromBackdrop(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) onClose();
  }

  function searchRecruitmentPage() {
    const companyName = application.name.trim();
    if (!companyName) return;
    const query = encodeURIComponent(`${companyName} 新卒採用 公式`);
    window.open(`https://www.google.com/search?q=${query}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={closeFromBackdrop}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="form-title">
        <div className="modal-header">
          <div>
            <p className="section-kicker">APPLICATION DETAILS</p>
            <h2 id="form-title">{isEditing ? "選考情報を編集" : "選考を追加"}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="閉じる">×</button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="form-grid">
            <label className="field full">
              <span>企業名 <b>*</b></span>
              <input
                autoFocus
                required
                value={application.name}
                onChange={(event) => onChange({ ...application, name: event.target.value })}
                placeholder="例：〇〇株式会社"
              />
            </label>
            <label className="field">
              <span>選考区分</span>
              <select
                value={application.applicationType}
                onChange={(event) => onApplicationTypeChange(event.target.value as ApplicationType)}
              >
                {applicationTypes.map((type) => <option value={type} key={type}>{type}</option>)}
              </select>
            </label>
            <label className="field">
              <span>業界</span>
              <input
                value={application.industry}
                onChange={(event) => onChange({ ...application, industry: event.target.value })}
                placeholder="例：金融"
              />
            </label>
            <div className="form-section-heading full">
              <div>
                <strong>企業情報</strong>
                <span>企業名から公式採用ページを検索して保存</span>
              </div>
              <button
                className="lookup-button"
                type="button"
                onClick={searchRecruitmentPage}
                disabled={!application.name.trim()}
              >
                採用ページを検索
              </button>
            </div>
            <label className="field full">
              <span>採用ページURL</span>
              <input
                type="url"
                inputMode="url"
                value={application.recruitmentUrl}
                onChange={(event) => onChange({ ...application, recruitmentUrl: event.target.value })}
                placeholder="https://example.com/recruit"
              />
              <small className="field-help">検索結果で確認した公式採用ページのURLを貼り付けてください。</small>
            </label>
            <label className="field full">
              <span>プログラム・コース名</span>
              <input
                value={application.programName}
                onChange={(event) => onChange({ ...application, programName: event.target.value })}
                placeholder={application.applicationType === "本選考" ? "例：デジタル企画職" : "例：データサイエンス Workshop 3days"}
              />
            </label>
            <label className="field full">
              <span>選考段階</span>
              <select
                value={application.stage}
                onChange={(event) => onChange({ ...application, stage: event.target.value as Stage })}
              >
                {stagesFor(application.applicationType).map((stage) => (
                  <option value={stage} key={stage}>{stage}</option>
                ))}
              </select>
              <div className="form-flow-hint">
                <span>現在 {flow.current} / {flow.total}</span>
                <span>{flow.next ? `次の想定段階：${flow.next}` : "フローの最終段階です"}</span>
              </div>
              <div className="flow-track form-flow-track"><span style={{ width: `${flow.percent}%` }} /></div>
            </label>
            <label className="field">
              <span>次のアクション</span>
              <input
                value={application.nextAction}
                onChange={(event) => onChange({ ...application, nextAction: event.target.value })}
                placeholder="例：Webテスト受検"
              />
            </label>
            <label className="field">
              <span>次回予定日</span>
              <input
                type="date"
                value={application.nextDate}
                onChange={(event) => onChange({ ...application, nextDate: event.target.value })}
              />
            </label>

            <div className="form-section-heading full">
              <div>
                <strong>企業マイページ</strong>
                <span>ログインに必要な情報を自分専用の領域で管理</span>
              </div>
              <span className="local-save-badge cloud-save-badge">クラウド保存</span>
            </div>
            <label className="field full">
              <span>マイページURL</span>
              <input
                type="url"
                inputMode="url"
                value={application.portalUrl}
                onChange={(event) => onChange({ ...application, portalUrl: event.target.value })}
                placeholder="https://example.com/mypage"
              />
            </label>
            <label className="field full">
              <span>個人ID・会員番号</span>
              <input
                value={application.personalId}
                onChange={(event) => onChange({ ...application, personalId: event.target.value })}
                placeholder="例：ABCD-123456"
                autoComplete="off"
                spellCheck={false}
              />
              <small className="field-help">一覧では末尾のみ表示され、ボタンから全文をコピーできます。</small>
            </label>

            <label className="field full">
              <span>メモ</span>
              <textarea
                value={application.notes}
                onChange={(event) => onChange({ ...application, notes: event.target.value })}
                placeholder="志望理由、面接で確認したいこと、参加後の学びなど"
                rows={4}
              />
            </label>
          </div>

          <p className="privacy-note">URLと個人IDはログイン中のアカウントに紐づき、他の利用者からは閲覧できません。</p>

          {confirmDelete && (
            <div className="delete-confirm" role="alert">
              <div><strong>本当に削除しますか？</strong><span>この選考データは元に戻せません。</span></div>
              <button className="danger-button solid" type="button" onClick={onDelete}>削除する</button>
            </div>
          )}

          <div className="form-actions">
            {isEditing && !confirmDelete && (
              <button className="danger-button" type="button" onClick={onRequestDelete}>削除</button>
            )}
            <span className="action-spacer" />
            <button className="secondary-button" type="button" onClick={onClose}>キャンセル</button>
            <button className="primary-button" type="submit">{isEditing ? "変更を保存" : "選考を追加"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
