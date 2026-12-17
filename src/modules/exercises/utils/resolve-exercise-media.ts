import { StorageService } from 'src/modules/storage/storage.service';

interface ResolveExerciseMediaOptions {
  storage: StorageService;
  exerciseId: string;
  ownerId: string | null;
  userId: string;
}

export const resolveExerciseMediaUrl = async (
  url: string | null,
  options: ResolveExerciseMediaOptions,
): Promise<string | null> => {
  if (!url) return null;

  if (!url.startsWith('private://')) {
    return url;
  }

  const { storage, exerciseId, ownerId, userId } = options;

  // Only the exercise owner can access private media.
  if (!ownerId || ownerId !== userId) {
    return null;
  }

  const key = storage.getKeyFromUrl(url);

  const prefix = `custom-exercises/${ownerId}/${exerciseId}/`;

  if (!key || !key.startsWith(prefix)) {
    return null;
  }

  return storage.getPrivateUrl(key);
};
