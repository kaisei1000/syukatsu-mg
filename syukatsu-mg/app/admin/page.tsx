"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { collection, onSnapshot } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";

import { BriefcaseIcon } from "../components/icons";
import { isAdminEmail } from "../lib/admin";
import { firestore } from "../lib/firebase";
import { useAuth } from "../providers/auth-provider";

type UserMetric = {
  applicationCount: number;
  activeApplicationCount: number;
  internshipCount: number;
  industryCounts: Record<string, number>;
  notificationEnabled: boolean;
  lastActiveAt?: { toMillis?: () => number };
};

function normalizeMetric(value: Record<string, unknown>): UserMetric {
  return {
    applicationCount: typeof value.applicationCount === "number" ? value.applicationCount : 0,
    activeApplicationCount: typeof value.activeApplicationCount === "number" ? value.activeApplicationCount : 0,
    internshipCount: typeof value.internshipCount === "number" ? value.internshipCount : 0,
    industryCounts: value.industryCounts && typeof value.industryCounts === "object"
      ? value.industryCounts as Record<string, number>
      : {},
    notificationEnabled: value.notificationEnabled === true,
    lastActiveAt: value.lastActiveAt as UserMetric["lastActiveAt"],
  };
}

export default function AdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [metrics, setMetrics] = useState<UserMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadedAt] = useState(() => Date.now());
  const isAdmin = isAdminEmail(user?.email);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login?next=/admin");
  }, [authLoading, router, user]);

  useEffect(() => {
    if (!isAdmin) return;
    return onSnapshot(
      collection(firestore, "userMetrics"),
      (snapshot) => {
        setMetrics(snapshot.docs.map((metricDoc) => normalizeMetric(metricDoc.data())));
        setLoading(false);
      },
      () => {
        setError("利用状況を読み込めませんでした。Firestoreルールを確認してください。");
        setLoading(false);
      },
    );
  }, [isAdmin]);

  const summary = useMemo(() => {
    const activeWithin = (days: number) => metrics.filter((metric) => {
      const lastActive = metric.lastActiveAt?.toMillis?.() ?? 0;
      return lastActive >= loadedAt - days * 24 * 60 * 60 * 1000;
    }).length;
    const industries = metrics.reduce<Record<string, number>>((totals, metric) => {
      Object.entries(metric.industryCounts).forEach(([industry, count]) => {
        if (typeof count === "number") totals[industry] = (totals[industry] ?? 0) + count;
      });
      return totals;
    }, {});

    return {
      users: metrics.length,
      active7: activeWithin(7),
      active30: activeWithin(30),
      applications: metrics.reduce((total, metric) => total + metric.applicationCount, 0),
      activeApplications: metrics.reduce((total, metric) => total + metric.activeApplicationCount, 0),
      notifications: metrics.filter((metric) => metric.notificationEnabled).length,
      industries: Object.entries(industries).sort(([, a], [, b]) => b - a),
    };
  }, [loadedAt, metrics]);

  if (authLoading || (!user && !isAdmin)) {
    return <main className="auth-loading"><span className="spinner" />ログイン状態を確認しています</main>;
  }

  if (!isAdmin) {
    return (
      <main className="access-denied">
        <span className="brand-mark"><BriefcaseIcon /></span>
        <h1>管理者のみ閲覧できます</h1>
        <p>このページには管理者アカウントでログインしてください。</p>
        <Link className="primary-button" href="/dashboard">ダッシュボードへ戻る</Link>
      </main>
    );
  }

  const maxIndustry = Math.max(1, ...summary.industries.map(([, count]) => count));

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <Link className="brand brand-link" href="/dashboard">
          <span className="brand-mark"><BriefcaseIcon /></span>
          <div><p className="brand-name">就活ボード</p><p className="brand-caption">管理者ダッシュボード</p></div>
        </Link>
        <Link className="secondary-button" href="/dashboard">利用者画面へ</Link>
      </header>

      <div className="admin-content">
        <div className="admin-title-row">
          <div><p className="eyebrow">ADMIN ANALYTICS</p><h1>利用状況</h1></div>
          <p>個人名・メールアドレス・企業マイページ情報を含まない集計です。</p>
        </div>

        {error && <div className="error-banner" role="alert">{error}</div>}
        {loading ? (
          <div className="loading-state"><span className="spinner" />集計データを読み込んでいます</div>
        ) : (
          <>
            <section className="admin-stats" aria-label="利用状況の概要">
              <article><span>集計ユーザー</span><strong>{summary.users}</strong><b>人</b></article>
              <article><span>7日以内に利用</span><strong>{summary.active7}</strong><b>人</b></article>
              <article><span>登録選考</span><strong>{summary.applications}</strong><b>件</b></article>
              <article><span>進行中</span><strong>{summary.activeApplications}</strong><b>件</b></article>
              <article><span>通知を有効化</span><strong>{summary.notifications}</strong><b>人</b></article>
            </section>

            <section className="analytics-panel">
              <div className="analytics-heading">
                <div><p className="section-kicker">INDUSTRIES</p><h2>登録企業の業界分布</h2></div>
                <span>30日以内の利用者 {summary.active30}人</span>
              </div>
              {summary.industries.length ? (
                <div className="industry-bars">
                  {summary.industries.map(([industry, count]) => (
                    <div className="industry-bar-row" key={industry}>
                      <span>{industry}</span>
                      <div><i style={{ width: `${Math.max(4, count / maxIndustry * 100)}%` }} /></div>
                      <b>{count}</b>
                    </div>
                  ))}
                </div>
              ) : <p className="analytics-empty">集計できる業界データはまだありません。</p>}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
