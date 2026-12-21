import { useState } from 'react';
import { Timestamp } from 'firebase/firestore';
import { resizeImage } from '../lib/imageResize';
import { uploadPhoto } from '../lib/storage';
import { addPhotoToPin } from '../lib/firestore';
import type { Photo } from '../types';

interface UploadResult {
  path: string;
}

export function usePhotoUpload(groupId: string, pinId: string, uid: string) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (files: FileList): Promise<UploadResult[]> => {
    setUploading(true);
    setError(null);
    const results: UploadResult[] = [];
    try {
      for (const file of Array.from(files)) {
        const resized = await resizeImage(file);
        // 写真の URL は知っていれば誰でも開けるため、推測できない乱数（UUID）を ID にする
        const photoId = crypto.randomUUID();
        const path = await uploadPhoto(groupId, pinId, photoId, resized);
        const photo: Photo = {
          path,
          uploadedBy: uid,
          uploadedAt: Timestamp.now(),
        };
        await addPhotoToPin(groupId, pinId, photo, uid);
        results.push({ path });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'アップロードに失敗しました');
    } finally {
      setUploading(false);
    }
    return results;
  };

  return { upload, uploading, error };
}
