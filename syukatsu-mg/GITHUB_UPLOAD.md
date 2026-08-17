# GitHubへ手動で提出する方法

1. <https://github.com/new> を開きます。
2. Repository nameに `syukatsu-mg` と入力します。
3. 提出先から閲覧できるよう、Publicを選びます。
4. 「Add a README file」などは選択せず、Create repositoryを押します。
5. このフォルダでPowerShellを開き、GitHubに表示されたリポジトリURLを使って次を実行します。

```powershell
git init
git add .
git commit -m "Initial commit: 就活ボード"
git branch -M main
git remote add origin https://github.com/あなたのユーザー名/syukatsu-mg.git
git push -u origin main
```

Gitが未インストールの場合は、作成したリポジトリで「uploading an existing file」を選択し、このフォルダ内のファイルをドラッグ＆ドロップして提出できます。
