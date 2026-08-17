"use client";

import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { BriefcaseIcon } from "../components/icons";
import { firebaseAuth } from "../lib/firebase";
import { useAuth } from "../providers/auth-provider";

type Mode = "login" | "register";

function authErrorMessage(error: unknown) {
  const code = typeof error === "object" && error && "code" in error
    ? String((error as { code: unknown }).code)
    : "";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) {
    return "メールアドレスまたはパスワードが正しくありません。";
  }
  if (code.includes("email-already-in-use")) return "このメールアドレスはすでに登録されています。";
  if (code.includes("weak-password")) return "パスワードは6文字以上で設定してください。";
  if (code.includes("invalid-email")) return "メールアドレスの形式を確認してください。";
  if (code.includes("popup-closed-by-user")) return "Googleログインがキャンセルされました。";
  if (code.includes("unauthorized-domain")) return "このサイトのドメインがFirebaseで許可されていません。";
  if (code.includes("operation-not-allowed")) return "このログイン方法がFirebaseで有効になっていません。";
  if (code.includes("too-many-requests")) return "試行回数が多すぎます。時間を置いて再度お試しください。";
  return "ログイン処理に失敗しました。時間を置いて再度お試しください。";
}

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && user) router.replace("/dashboard");
  }, [authLoading, router, user]);

  async function preparePersistence() {
    await setPersistence(firebaseAuth, browserLocalPersistence);
  }

  async function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await preparePersistence();
      if (mode === "register") {
        const credential = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
        if (name.trim()) await updateProfile(credential.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      }
      router.replace("/dashboard");
    } catch (caughtError) {
      setError(authErrorMessage(caughtError));
    } finally {
      setBusy(false);
    }
  }

  async function loginWithGoogle() {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await preparePersistence();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(firebaseAuth, provider);
      router.replace("/dashboard");
    } catch (caughtError) {
      setError(authErrorMessage(caughtError));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!email.trim()) {
      setError("先にメールアドレスを入力してください。");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
      setMessage("パスワード再設定メールを送信しました。");
    } catch (caughtError) {
      setError(authErrorMessage(caughtError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-aside" aria-label="就活ボードの特徴">
        <Link className="brand brand-link login-brand" href="/">
          <span className="brand-mark"><BriefcaseIcon /></span>
          <div>
            <p className="brand-name">就活ボード</p>
            <p className="brand-caption">選考を、迷わず前へ。</p>
          </div>
        </Link>
        <div className="login-aside-copy">
          <p className="eyebrow">ALL IN ONE</p>
          <h1>就活の現在地を、<br />ひとつの画面に。</h1>
          <p>本選考、夏・秋・冬インターン、締切、企業マイページまで。ログインすれば、どの端末からでも自分のデータを確認できます。</p>
          <ul>
            <li><span>01</span>ユーザーごとにデータを分離</li>
            <li><span>02</span>選考状況をリアルタイム保存</li>
            <li><span>03</span>個人IDは一覧で末尾のみ表示</li>
          </ul>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-heading">
            <p className="section-kicker">WELCOME</p>
            <h2>{mode === "login" ? "ログイン" : "アカウントを作成"}</h2>
            <p>{mode === "login" ? "保存した選考データを確認します。" : "自分専用の就活ボードを始めます。"}</p>
          </div>

          <button className="google-button" type="button" disabled={busy} onClick={() => void loginWithGoogle()}>
            <span aria-hidden="true" className="google-mark">G</span>
            Googleで続ける
          </button>

          <div className="login-divider"><span>または</span></div>

          <form className="login-form" onSubmit={submitEmail}>
            {mode === "register" && (
              <label className="field">
                <span>表示名</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  placeholder="例：山田 太郎"
                />
              </label>
            )}
            <label className="field">
              <span>メールアドレス</span>
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="name@example.com"
              />
            </label>
            <label className="field">
              <span>パスワード</span>
              <input
                required
                minLength={6}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder="6文字以上"
              />
            </label>

            {error && <p className="auth-message auth-message--error" role="alert">{error}</p>}
            {message && <p className="auth-message auth-message--success" role="status">{message}</p>}

            {mode === "login" && (
              <button className="forgot-button" type="button" disabled={busy} onClick={() => void resetPassword()}>
                パスワードを忘れた方
              </button>
            )}
            <button className="primary-button login-submit" type="submit" disabled={busy}>
              {busy ? "処理中…" : mode === "login" ? "メールアドレスでログイン" : "アカウントを作成"}
            </button>
          </form>

          <p className="mode-switch">
            {mode === "login" ? "初めて利用しますか？" : "すでにアカウントをお持ちですか？"}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
                setMessage("");
              }}
            >
              {mode === "login" ? "新規登録" : "ログイン"}
            </button>
          </p>
          <Link className="back-link" href="/">← デモ一覧に戻る</Link>
        </div>
      </section>
    </main>
  );
}

