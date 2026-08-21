"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";

import { BriefcaseIcon } from "../components/icons";
import { useEsLibrary } from "../hooks/use-es-library";
import { isAdminEmail } from "../lib/admin";
import { useAuth } from "../providers/auth-provider";

function countCharacters(value: string) {
  return Array.from(value).length;
}

export default function EsLibraryPage() {
  const router = useRouter();
  const { user, loading: authLoading, signOutUser } = useAuth();
  const library = useEsLibrary(user);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login?next=/es");
  }, [authLoading, router, user]);

  const totalCharacters = useMemo(
    () => library.entries.reduce((total, entry) => total + countCharacters(entry.content), 0),
    [library.entries],
  );

  if (authLoading || !user) {
    return <main className="auth-loading"><span className="spinner" />ログイン状態を確認しています</main>;
  }

  const saveLabel = library.saveState === "saving"
    ? "保存中…"
    : library.saveState === "error"
      ? "保存エラー"
      : "クラウドに自動保存";

  return (
    <main className="app-shell es-shell">
      <header className="topbar">
        <Link className="brand brand-link" href="/dashboard">
          <span className="brand-mark"><BriefcaseIcon /></span>
          <div><p className="brand-name">就活ボード</p><p className="brand-caption">選考を、迷わず前へ。</p></div>
        </Link>
        <div className="topbar-actions">
          <Link className="admin-link" href="/dashboard">選考管理</Link>
          <Link className="section-nav-link active" href="/es">ES保管</Link>
          {isAdminEmail(user.email) && <Link className="admin-link" href="/admin">管理者</Link>}
          <span className="account-label" title={user.displayName || user.email || ""}>{user.displayName || user.email}</span>
          <button className="text-button" type="button" onClick={async () => {
            await signOutUser();
            router.replace("/");
          }}>ログアウト</button>
        </div>
      </header>

      <section className="es-dashboard" aria-labelledby="es-page-title">
        {library.error && <div className="error-banner" role="alert">{library.error}</div>}

        <div className="es-hero">
          <div>
            <p className="eyebrow">ENTRY SHEET LIBRARY</p>
            <h1 id="es-page-title">ESを、書くたび<br />自分の資産に。</h1>
            <p className="intro-copy">ガクチカや志望動機を整理し、いつでも使える文章として保管できます。</p>
          </div>
          <div className="es-summary">
            <div><span>保存項目</span><strong>{library.entries.length}</strong><b>件</b></div>
            <div><span>合計文字数</span><strong>{totalCharacters.toLocaleString("ja-JP")}</strong><b>文字</b></div>
            <p className={library.saveState === "error" ? "save-status error" : "save-status"}>
              <span aria-hidden="true">●</span>{saveLabel}
            </p>
          </div>
        </div>

        <div className="es-list-heading">
          <div><p className="section-kicker">MY STORIES</p><h2>ESストック</h2></div>
          <button className="primary-button" type="button" onClick={library.addEntry}>
            <span aria-hidden="true">＋</span> ES項目を追加
          </button>
        </div>

        {library.loading ? (
          <div className="loading-state"><span className="spinner" />ESを読み込んでいます</div>
        ) : library.entries.length ? (
          <div className="es-card-grid">
            {library.entries.map((entry, index) => (
              <article className="es-card" key={entry.id}>
                <div className="es-card-header">
                  <span className="es-card-number">{String(index + 1).padStart(2, "0")}</span>
                  <input
                    aria-label={`${index + 1}件目の項目名`}
                    className="es-title-input"
                    value={entry.title}
                    maxLength={60}
                    onChange={(event) => library.updateEntry(entry.id, { title: event.target.value })}
                  />
                  <button
                    aria-label={`${entry.title || "無題のES"}を削除`}
                    className="es-delete-button"
                    type="button"
                    onClick={() => {
                      if (window.confirm(`「${entry.title || "無題のES"}」を削除しますか？`)) library.removeEntry(entry.id);
                    }}
                  >削除</button>
                </div>
                <textarea
                  aria-label={`${entry.title || "無題のES"}の本文`}
                  value={entry.content}
                  placeholder="ここに文章を入力してください。自動でクラウドに保存されます。"
                  onChange={(event) => library.updateEntry(entry.id, { content: event.target.value })}
                />
                <div className="es-card-footer">
                  <span>リアルタイム文字数</span>
                  <strong>{countCharacters(entry.content).toLocaleString("ja-JP")}<b>文字</b></strong>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="es-empty">
            <strong>保管中のESはありません</strong>
            <span>＋ボタンから最初の項目を追加してください。</span>
            <button className="primary-button" type="button" onClick={library.addEntry}>＋ ES項目を追加</button>
          </div>
        )}
      </section>
    </main>
  );
}
