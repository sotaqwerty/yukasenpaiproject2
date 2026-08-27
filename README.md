# メモリーマップ

友人グループで思い出の場所と写真を共有するPWAアプリです。

## 技術スタック

- **フロントエンド**: React 18 + Vite + TypeScript + Tailwind CSS
- **地図**: MapLibre GL JS + MapTiler
- **バックエンド**: Firebase (Auth / Firestore / Hosting)
- **画像ストレージ**: Cloudinary（unsigned upload）
- **PWA**: manifest.json + Service Worker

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

> 無料枠でクライアントから直接削除する仕組み（署名なし）は用意されていないため、
> アプリ内の「写真を削除」はFirestore上の参照のみを削除します
> （Cloudinary上の画像ファイル自体は残ります）。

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

> **注意**: デプロイ前に `inviteCodes` コレクションへのクライアント書き込みを許可するため、
> `firestore.rules` の `inviteCodes` セクションを以下に変更してください。
>
> ```
> match /inviteCodes/{code} {
>   allow read: if isSignedIn();
>   allow create: if isSignedIn();
>   allow update, delete: if false;
> }
> ```

### 7. 開発サーバーを起動

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:5173` を開いてください。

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

---

## ディレクトリ構成

```
src/
  components/
    map/          MapView（MapLibre GL JS ラッパー）
    pins/         PinCreateModal, PinDetailPanel, PhotoUploader, PhotoGallery
    groups/       GroupSwitcher, CreateGroupModal, JoinGroupModal
    ui/           Button, Modal, Input, Spinner（汎用UI）
  hooks/          useAuth, useGroups, usePins, usePhotoUpload
  lib/
    firebase.ts   初期化
    firestore.ts  CRUD 関数
    storage.ts    Cloudinaryへのアップロード / URL 取得
    imageResize.ts クライアント圧縮（長辺1600px, JPEG品質0.8）
  pages/          Login, GroupSelect, MapPage
  types/          index.ts（Group, Pin, Photo, User）
firestore.rules
firebase.json
.env.example
```

---

## データモデル

### Firestore

```
users/{uid}
  displayName, photoURL, groupIds, createdAt

groups/{groupId}
  name, inviteCode, memberIds, createdBy, createdAt

groups/{groupId}/pins/{pinId}
  lat, lng, title, memo, visitedDate, photos[], createdBy, createdAt, updatedBy, updatedAt

inviteCodes/{code}
  groupId  ← 公開コレクション（read: 認証済み, write: 禁止）
```

`photos[]` の各要素は `{ path, uploadedBy, uploadedAt }` で、`path` にはCloudinaryの直リンクURL（`secure_url`）を格納する。

### 画像ストレージ（Cloudinary）

```
groups/{groupId}/{pinId}/{photoId}
```

unsigned upload preset でクライアントから直接アップロードし、レスポンスの `secure_url` をFirestoreに保存する。無料枠では署名なし削除ができないため、写真削除はFirestore上の参照削除のみ（Cloudinary上のファイルは残る）。
