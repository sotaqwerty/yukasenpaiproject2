const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export async function uploadPhoto(
  groupId: string,
  pinId: string,
  photoId: string,
  blob: Blob
): Promise<string> {
  const formData = new FormData();
  formData.append('file', blob);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', `groups/${groupId}/${pinId}`);
  formData.append('public_id', photoId);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) throw new Error('Cloudinaryへのアップロードに失敗しました');
  const data = await res.json();
  return data.secure_url as string;
}

// Cloudinary 以外の URL（外部の追跡用画像など）は表示しない
export async function getPhotoURL(path: string): Promise<string> {
  try {
    const url = new URL(path);
    if (url.protocol === 'https:' && url.hostname === 'res.cloudinary.com') return path;
  } catch {
    // URL として不正
  }
  throw new Error('許可されていない画像URLです');
}

export async function deletePhoto(_path: string): Promise<void> {
  // Cloudinaryの削除はサーバーサイドの署名が必要なためスキップ
  // Firestoreからの参照のみ削除される
}
