# 就活ボード

本選考と夏・秋・冬インターンの進捗、締切、企業マイページ情報を管理するWebアプリです。

公開サイト：<https://syukatsu-mg.web.app/>

## 主な画面

- `/`：個人情報を含まない閲覧専用のデモ一覧
- `/login`：メールアドレス／Googleによるログイン・新規登録
- `/dashboard`：ログイン必須の個人用ダッシュボード
- `/admin`：指定した管理者だけが閲覧できる匿名集計ダッシュボード

## データと認証

- Firebase Authenticationでユーザーを識別します。
- Cloud Firestoreの`users/{uid}/applications/{applicationId}`に選考データを保存します。
- 通知設定は`users/{uid}/settings/deadlineNotifications`に保存します。
- 管理者向けには個人名・メール・企業マイページ情報を含まない`userMetrics/{uid}`だけを集計します。
- `firestore.rules`で、ログイン中のユーザー本人だけに読み書きを許可します。
- 旧版の端末内データがある場合、初回ログイン時にサンプル以外を自動移行します。

Firebase Consoleでは、メール／パスワードとGoogleのログインプロバイダを有効化し、`firestore.rules`を公開してください。公開サイトのホスト名もAuthenticationの承認済みドメインへ追加します。

## 追加機能

- 締切の7日前・3日前・1日前・当日に、サイトを開いている間のブラウザ通知
- サイトを閉じている間の無料代替として、端末カレンダー用`.ics`ファイルの一括書き出し
- 一覧／業界別表示の切り替え
- 企業名から公式採用ページを検索し、確認したURLを保存
- 企業名クリックで登録済みの企業マイページを直接開く
- 管理者アカウント`ksts579e@gmail.com`向けの利用状況・業界分布

無料構成では、サーバーの定期実行を伴う自動メール送信と、サイトを閉じた状態でのWebプッシュは利用していません。

## 拡張しやすい構成

- `app/domain/application.ts`：データ型、選考区分、選考フロー
- `app/components/`：一覧、カード、入力フォームなどの画面部品
- `app/hooks/use-firestore-applications.ts`：Firestoreとの同期と旧データ移行
- `app/hooks/use-deadline-notifications.ts`：無料構成の締切通知
- `app/hooks/use-user-metrics.ts`：匿名集計データの更新
- `app/providers/auth-provider.tsx`：ログイン状態の共有
- `app/lib/firebase.ts`：Firebase初期化

選考段階の追加はドメイン定義、入力項目の追加は型・フォーム・保存データを中心に変更できます。

## 開発

```bash
npm install
npm run dev
```

品質確認：

```bash
npm run lint
npm run build
```

## Firebase Hostingへの公開

Firebase CLIへログイン後、次のコマンドを実行します。

```bash
npm install
npm run build:firebase
firebase deploy --only hosting,firestore:rules
```

Firebase Authenticationでは、メール／パスワードとGoogleログインを有効化し、公開サイトのドメインを承認済みドメインへ追加してください。
