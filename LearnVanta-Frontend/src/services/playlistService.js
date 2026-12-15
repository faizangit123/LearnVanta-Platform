// Staff-curated playlists are separate from personal /userdata/playlists/.
import { apiRequest } from "../config/api.js";

export const getAllPlaylists = () => apiRequest("/content/playlists/");

const savePlaylist = (path, method, input) => apiRequest(path, {
  method,
  body: JSON.stringify({
    title: input.title.trim(),
    description: input.description?.trim() || "",
    thumbnail: input.thumbnail || "",
    chapterId: input.chapterId || null,
    videoIds: input.videoIds || [],
    isPublic: input.isPublic !== false,
  }),
});

export const createPlaylist = data => savePlaylist("/content/playlists/create/", "POST", data);
export const updatePlaylist = (id, data) => savePlaylist("/content/playlists/" + id + "/", "PATCH", data);
export const deletePlaylist = id => apiRequest("/content/playlists/" + id + "/delete/", { method: "DELETE" });
