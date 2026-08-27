import { useRef } from 'react';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { usePhotoUpload } from '../../hooks/usePhotoUpload';

interface Props {
  groupId: string;
  pinId: string;
  uid: string;
  onUploaded: () => void;
}

export function PhotoUploader({ groupId, pinId, uid, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { upload, uploading, error } = usePhotoUpload(groupId, pinId, uid);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    await upload(e.target.files);
    e.target.value = '';
    onUploaded();
  };

  return (
    <div className="flex flex-col gap-1">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleChange}
      />
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
      >
        {uploading ? (
          <>
            <Spinner size="sm" />
            アップロード中...
          </>
        ) : (
          <>
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
            </svg>
            写真を追加
          </>
        )}
      </Button>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
