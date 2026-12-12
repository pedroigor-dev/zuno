import { decodeWorkspace } from "./model";
type StoragePort = Pick<Storage, "getItem" | "setItem">;
export const ARCHIVE_KEY = "zuno.workspace.archive.before-shared.v1";
const KEY = "zuno.workspace.v1",
  MARK = "zuno.communities.shared-reset.v1";
/** Archive first; never overwrite the original, even after a partial storage failure. */
export function archiveLocalCommunities(storage: StoragePort) {
  const raw = storage.getItem(KEY);
  if (storage.getItem(MARK)) return raw;
  if (raw) {
    const workspace = decodeWorkspace(raw);
    if (!workspace) return raw;
    if (!storage.getItem(ARCHIVE_KEY)) storage.setItem(ARCHIVE_KEY, raw);
    const clean = JSON.stringify({ ...workspace, communities: [], joined: [], messages: {} });
    storage.setItem(KEY, clean);
    storage.setItem(MARK, "done");
    return clean;
  }
  storage.setItem(MARK, "done");
  return null;
}
