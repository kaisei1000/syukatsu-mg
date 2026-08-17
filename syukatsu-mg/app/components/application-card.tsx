import type { Application, Stage } from "../domain/application";
import {
  daysUntil,
  flowPosition,
  formatShortDate,
  maskedPersonalId,
  programTone,
  safePortalUrl,
  stagesFor,
  stageTone,
} from "../domain/application";
import { CopyIcon, EditIcon, ExternalLinkIcon } from "./icons";

type ApplicationCardProps = {
  application: Application;
  readOnly?: boolean;
  showPrivateFields?: boolean;
  onEdit?: (application: Application) => void;
  onStageChange?: (id: string, stage: Stage) => void;
  onCopyPersonalId?: (application: Application) => void;
};

export function ApplicationCard({
  application,
  readOnly = false,
  showPrivateFields = true,
  onEdit,
  onStageChange,
  onCopyPersonalId,
}: ApplicationCardProps) {
  const applicationDays = application.nextDate ? daysUntil(application.nextDate) : null;
  const flow = flowPosition(application);
  const portalUrl = safePortalUrl(application.portalUrl);
  const recruitmentUrl = safePortalUrl(application.recruitmentUrl);
  const maskedId = maskedPersonalId(application.personalId);

  return (
    <article className="company-card">
      <div className="company-topline">
        <div className="company-avatar" aria-hidden="true">{application.name.slice(0, 1)}</div>
        <div className="company-heading">
          <h3>
            {portalUrl && showPrivateFields ? (
              <a
                className="company-name-link"
                href={portalUrl}
                target="_blank"
                rel="noreferrer noopener"
                title="企業マイページを開く"
              >
                {application.name}
              </a>
            ) : application.name}
          </h3>
          <div className="company-meta">
            <span className={`program-badge ${programTone(application.applicationType)}`}>
              {application.applicationType}
            </span>
            <span>{application.programName || application.industry || "プログラム未設定"}</span>
          </div>
        </div>
        <div className="card-actions">
          {readOnly ? (
            <span className={`status-badge ${stageTone(application.stage)}`}>{application.stage}</span>
          ) : (
            <>
              <select
                className={`status-select ${stageTone(application.stage)}`}
                value={application.stage}
                onChange={(event) => onStageChange?.(application.id, event.target.value as Stage)}
                aria-label={`${application.name}の選考段階`}
              >
                {stagesFor(application.applicationType).map((stage) => (
                  <option value={stage} key={stage}>{stage}</option>
                ))}
              </select>
              <button
                className="card-edit-button"
                type="button"
                onClick={() => onEdit?.(application)}
                aria-label={`${application.name}を編集`}
              >
                <EditIcon />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flow-progress" aria-label={`選考フロー ${flow.current}/${flow.total}`}>
        <div className="flow-copy">
          <span>選考フロー</span>
          <span>{flow.current} / {flow.total}{flow.next ? ` ・ 次は「${flow.next}」` : " ・ 最終段階"}</span>
        </div>
        <div className="flow-track"><span style={{ width: `${flow.percent}%` }} /></div>
      </div>

      <div className="next-action">
        <div>
          <span className="next-label">NEXT ACTION</span>
          <p>{application.nextAction || "次のアクションを設定"}</p>
        </div>
        <span className={applicationDays !== null && applicationDays <= 3 ? "date urgent" : "date"}>
          {formatShortDate(application.nextDate)}
        </span>
      </div>

      {showPrivateFields && (portalUrl || recruitmentUrl || maskedId) && (
        <div className="portal-row">
          <span className="portal-label">LINKS</span>
          <div className="portal-actions">
            {recruitmentUrl && (
              <a className="portal-link recruitment-link" href={recruitmentUrl} target="_blank" rel="noreferrer noopener">
                <ExternalLinkIcon />
                採用ページ
              </a>
            )}
            {portalUrl && (
              <a className="portal-link" href={portalUrl} target="_blank" rel="noreferrer noopener">
                <ExternalLinkIcon />
                マイページを開く
              </a>
            )}
            {maskedId && (
              <button
                className="id-copy-button"
                type="button"
                onClick={() => onCopyPersonalId?.(application)}
                aria-label={`${application.name}の個人IDをコピー`}
              >
                <CopyIcon />
                <span>{maskedId}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
