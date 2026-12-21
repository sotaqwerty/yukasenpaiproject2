import { useEffect, useState } from 'react';
import { getPhotoURL, deletePhoto } from '../../lib/storage';
import { removePhotoFromPin } from '../../lib/firestore';
import type { Photo } from '../../types';

interface Props {
  photos: Photo[];
  groupId: string;
  pinId: string;
  uid: string;
  onChanged: () => void;
}

export function PhotoGallery({ photos, groupId, pinId, uid, onChanged }: Props) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [lightbox, setLightbox] = useState<string | null>(null);

  useEffect(() => {
    photos.forEach(async (p) => {
      if (urls[p.path]) return;
      try {
        const url = await getPhotoURL(p.path);
        setUrls((prev) => ({ ...prev, [p.path]: url }));
      } catch {
        // 取得失敗時はスキップ
      }
    });
  }, [photos]);

  const handleDelete = async (photo: Photo) => {
    if (!confirm('この写真を削除しますか？')) return;
    try {
      await deletePhoto(photo.path);
      await removePhotoFromPin(groupId, pinId, photo, uid);
      onChanged();
    } catch {
      alert('削除に失敗しました');
    }
  };

  if (photos.length === 0) return null;

  return (
    <>
      <div className="grid grid-cols-3 gap-1.5">
        {photos.map((photo) => (
          <div key={photo.path} className="group relative aspect-square overflow-hidden rounded-lg bg-gray-100">
            {urls[photo.path] ? (
              <img
                src={urls[photo.path]}
                alt=""
                className="h-full w-full cursor-pointer object-cover transition-transform group-hover:scale-105"
                onClick={() => setLightbox(urls[photo.path])}
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <svg className="h-6 w-6 animate-pulse text-gray-300" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
              </div>
            )}
            <button
              onClick={() => handleDelete(photo)}
              className="btn-press btn-icon absolute right-1 top-1 hidden rounded-full bg-black/60 p-0.5 text-white group-hover:flex"
              aria-label="削除"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
          onClick={() => setLightbox(null)}
        >
          <img src={lightbox} alt="" className="max-h-screen max-w-screen object-contain p-4" />
          <button
            className="btn-press btn-icon absolute right-4 top-4 rounded-full bg-white/20 p-2 text-white hover:bg-white/30"
            onClick={() => setLightbox(null)}
            aria-label="閉じる"
          >
            <svg className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
