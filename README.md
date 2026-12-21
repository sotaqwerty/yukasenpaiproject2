# メモリーマップ

友人グループで思い出の場所と写真を共有するPWAアプリです。

## 技術スタック

- **フロントエンド**: React 19 + Vite 8 + TypeScript 6 + Tailwind CSS 4 + React Router 7
- **地図**: MapLibre GL JS 6 + MapTiler（streets-v2）
- **バックエンド**: Firebase (Auth / Firestore / Hosting)
- **画像ストレージ**: Cloudinary（unsigned upload）
- **PWA**: manifest.json + Service Worker
- **Lint**: oxlint

---

## セットアップ手順

### 1. Firebase プロジェクトを作成する

1. [Firebase コンソール](https://console.firebase.google.com/) にアクセスし、新しいプロジェクトを作成
2. **Authentication** を有効化 → サインイン方法 → Google を有効にする
3. **Firestore Database** を作成（本番モードで開始）
4. **Hosting** を有効化（省略可）
5. プロジェクトの設定 → マイアプリ → Web アプリを追加 → 設定値をコピー

> **注意**: Firebase Storageは2024年10月以降、無料のSparkプランでは使用できず、
> Blazeプラン（従量課金）へのアップグレードが必要です。本プロジェクトでは
> 写真アップロードにCloudinaryを使うため、Storageは有効化不要です。

### 2. MapTiler API キーを取得する

1. [MapTiler Cloud](https://cloud.maptiler.com/) でアカウント作成
2. API キー → 新しいキーを作成（または既存のキーを使用）

### 3. Cloudinary アカウントを作成する

1. [Cloudinary](https://cloudinary.com/) でアカウント作成（無料枠、クレジットカード不要）
2. ダッシュボード上部の **Cloud Name** をメモ
3. 左メニュー **Settings → Upload → Upload presets → Add upload preset**
4. **Signing Mode** を `Unsigned` に変更して保存し、生成された **Preset名** をメモ
5. 同じプリセットで、悪用を減らすために次も設定する（項目名は Cloudinary の画面の版によって少し違うことがあります）
   - **Allowed formats**：`jpg,png,webp` に限定する（画像以外を置かせない）
   - **Overwrite**：オフ（既存の写真を同じ ID で上書きさせない）
   - **Incoming transformation**：`c_limit,w_1600,h_1600` などで大きさの上限を決める
   - プリセット名とクラウド名はアプリに埋め込まれて公開されるため、使わなくなったプリセットは削除する

> 無料枠でクライアントから直接削除する仕組み（署名なし）は用意されていないため、
> アプリ内の「写真を削除」はFirestore上の参照のみを削除します
> （Cloudinary上の画像ファイル自体は残ります）。
> また、写真は URL を知っていれば誰でも開けます。写真 ID は推測できない乱数（UUID）にしていますが、
> URL を外に貼らないでください。消したい写真は Cloudinary の Media Library から手で削除してください。

### 4. 環境変数を設定する

```bash
cp .env.example .env.local
```

`.env.local` を開き、取得した値を入力してください。

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_MAPTILER_KEY=...
VITE_CLOUDINARY_CLOUD_NAME=...
VITE_CLOUDINARY_UPLOAD_PRESET=...
```

### 5. Firebase CLI をインストールしてログイン

```bash
npm install -g firebase-tools
firebase login
firebase use --add   # プロジェクトを選択
```

### 6. Firestore のセキュリティルールをデプロイ

```bash
firebase deploy --only firestore:rules
```

> **補足**: グループ作成時にクライアントから招待コードを書き込むため、
> `firestore.rules` では `inviteCodes` の `create` をログイン済みユーザーに許可しています
> （`update` / `delete` は禁止）。セキュリティを強化する場合は Cloud Functions に移行し、
> `write: if false` に戻してください。

### 7. 開発サーバーを起動

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:5173` を開いてください。

その他のスクリプト:

```bash
npm run lint      # oxlint
npm run preview   # ビルド結果のローカル確認
```

---

## 本番デプロイ (Firebase Hosting)

```bash
npm run build
firebase deploy
```

---

## アプリの使い方

1. Google アカウントでログイン
2. 「グループを作成」でグループを作る（6桁の招待コードが発行されます）
3. 招待コードを友人に共有し、「コードで参加」から参加してもらう
4. 地図上の好きな場所をタップ → ピンを追加
5. ピンをタップ → 詳細表示・写真追加・編集・削除
6. グループ選択画面の設定アイコン → メインカラーを変更（全ユーザーに反映）

### 画面とルーティング

| パス | 画面 | 備考 |
|---|---|---|
| `/login` | Login | ログイン済みなら `/` へリダイレクト |
| `/` | GroupSelect | 要ログイン。グループ一覧・作成・参加・テーマ設定 |
| `/map/:groupId` | MapPage | 要ログイン。地図・ピン操作・グループ切替・招待コード表示 |

---

## ディレクトリ構成

```
src/
  components/
    map/          MapView（MapLibre GL JS ラッパー）
    pins/         PinCreateModal, PinDetailPanel, PhotoUploader, PhotoGallery
    groups/       GroupSwitcher, CreateGroupModal, JoinGroupModal
    settings/     ThemeSettingsModal（メインカラー設定）
    ui/           Button, Modal, Input, Spinner（汎用UI）
  hooks/          useAuth, useGroups, usePins, usePhotoUpload, useTheme
  lib/
    firebase.ts   初期化
    firestore.ts  CRUD 関数
    storage.ts    Cloudinaryへのアップロード / URL 取得
    imageResize.ts クライアント圧縮（長辺1600px, JPEG品質0.8）
    theme.ts      テーマ設定の購読・保存（settings/appearance）
  pages/          Login, GroupSelect, MapPage
  types/          index.ts（Group, Pin, Photo, User, InviteCode）
public/
  manifest.json, sw.js          PWA
  maplibre-gl-worker.mjs        MapLibre のワーカー（後述）
  maplibre-gl-shared.mjs
firestore.rules
firebase.json
.env.example
```

---

## UI / アニメーション

ボタンの操作感は `src/index.css` のユーティリティクラスで統一しています。

| クラス | 効果 |
|---|---|
| `btn-press` | 押下時にわずかに縮む（scale 0.96）。色・影の変化をなめらかにする |
| `btn-icon` | `btn-press` と併用。小さいアイコンボタン向けに縮みを大きめ（0.88）にする |
| `btn-lift` | ポインタ端末で hover 時に 2px 浮く（タッチ端末では無効） |
| `ripple` | `Button` コンポーネントが押した位置に波紋を表示する |

`prefers-reduced-motion: reduce` が有効な環境では、これらのアニメーションは無効になります。
新しくボタンを追加する場合は `Button` コンポーネントを使うか、上記クラスを付けてください。

---

## データモデル

### Firestore

```
users/{uid}
  displayName, photoURL, groupIds, createdAt, primaryColor?  ← 本人だけ読み書き。primaryColor は本人の画面のメインカラー

groups/{groupId}
  name, inviteCode, memberIds, createdBy, createdAt

groups/{groupId}/joins/{uid}
  code  ← 参加時に入力した招待コードの控え（本人だけ書ける・誰も読めない）

groups/{groupId}/pins/{pinId}
  lat, lng, title, memo, visitedDate, photos[], createdBy, createdAt, updatedBy, updatedAt

inviteCodes/{code}
  groupId  ← get: 認証済み, create: グループ作成者, delete: 作り直し時のグループ作成者, update: 禁止

settings/appearance
  （使用終了。以前のアプリ全体のテーマ色。ルールで読み書きを禁止）
```

グループへの参加は、`joins/{uid}` への招待コードの書き込みと `memberIds` への追加を 1 つのバッチで行う。
ルールは書き込み後の `joins/{uid}.code` がグループの今の `inviteCode` と一致するときだけ参加を認めるため、
groupId を知っているだけでは参加できない。

`photos[]` の各要素は `{ path, uploadedBy, uploadedAt }` で、`path` にはCloudinaryの直リンクURL（`secure_url`）を格納する。

### 画像ストレージ（Cloudinary）

```
groups/{groupId}/{pinId}/{photoId}
```

unsigned upload preset でクライアントから直接アップロードし、レスポンスの `secure_url` をFirestoreに保存する。無料枠では署名なし削除ができないため、写真削除はFirestore上の参照削除のみ（Cloudinary上のファイルは残る）。

---

## 既知の注意点

- **MapLibre ワーカーの手動配置**: Vite / Rolldown が maplibre-gl 内部のワーカー参照を正しくバンドルできないため、
  `node_modules/maplibre-gl` の `maplibre-gl-worker.mjs` と `maplibre-gl-shared.mjs` を `public/` にコピーし、
  `setWorkerUrl` で明示しています。**maplibre-gl を更新したら 2 ファイルを再コピーしてください。**
  また `vite.config.ts` では dev サーバー時のみ `optimizeDeps.exclude: ['maplibre-gl']` を適用しています。
- **テーマ設定は各ユーザーごと**: メインカラーは `users/{uid}.primaryColor` に保存し、本人の画面にだけ反映されます。
- **グループ情報の読み取り**: `groups` はメンバーだけが読めます。参加前のユーザーは、招待コードで参加してから読みます。
  ピン・写真（`pins` サブコレクション）もメンバーのみアクセス可能です。
- **招待コード**: 紛らわしい文字（0/O/1/I）を除いた英大文字＋数字 8 桁を暗号学的乱数（`crypto.getRandomValues`）で生成します。
  以前に作ったグループには 6 桁のコードが残っており、そのまま使えます。
  グループの作成者は地図画面の「作り直す」でコードを新しくでき、古いコードはその時点で使えなくなります。
- **ピンの色**: 地図上のマーカーは青（選択中は赤）固定で、テーマカラーには連動しません。
