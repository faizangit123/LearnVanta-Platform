/**
 * Video Service Layer
 * 
 * Handles watch history, favorites, and progress tracking.
 * Uses real Django REST API.
 */

import { apiRequest, safeArray } from "../config/api.js";

// ============================================
// NORMALIZERS
// ============================================

const normalizeLesson = item => ({
  ...item,
  videoId: item.video_id,
  chapterName: item.chapter_name,
});

const normalizeHistory = item => ({
  ...normalizeLesson(item),
  watchedAt: item.watched_at,
  progress: item.progress ?? 0,
});

const normalizeProgress = data => ({
  currentTime: data.currentTime ?? 0,
  duration: data.duration ?? 0,
  percentage: data.percentage ?? 0,
});

const normalizeFavorite = item => ({
  ...normalizeLesson(item),
  addedAt: item.added_at,
});

// ============================================
// WATCH HISTORY
// ============================================

export const getWatchHistory = async () => {
  const data = await apiRequest("/userdata/history/");
  return safeArray(data).map(normalizeHistory);
};

export const addToWatchHistory = async (video) => {
  await apiRequest("/userdata/history/", {
    method: "POST",
    body: JSON.stringify({
      video_id: video.id,   // correct key
    }),
  });
  return getWatchHistory();
};

export const removeFromWatchHistory = async (videoId) => {
  await apiRequest(`/userdata/history/${videoId}/`, {
    method: "DELETE",
  });

  return getWatchHistory();
};

export const clearWatchHistory = async () => {
  await apiRequest("/userdata/history/", { method: "DELETE" });
  return [];
};

// ============================================
// WATCH PROGRESS
// ============================================

export const getWatchProgress = async (videoId) => {
  try {
    const data = await apiRequest(`/userdata/progress/${videoId}/`);
    return normalizeProgress(data);
  } catch {
    return { currentTime: 0, duration: 0, percentage: 0 };
  }
};

export const updateWatchProgress = async (videoId, currentTime, duration, keepalive = false) => {
  const data = await apiRequest(`/userdata/progress/${videoId}/`, {
    method: "POST",
    keepalive,
    body: JSON.stringify({
      current_time: currentTime,   
      duration: duration,
    }),
  });

  return normalizeProgress(data);
};

// ============================================
// FAVORITES
// ============================================

export const getFavorites = async () => {
  const data = await apiRequest("/userdata/favorites/");
  return safeArray(data).map(normalizeFavorite);
};

export const toggleFavorite = async (video) => {
  const data = await apiRequest(
    `/userdata/favorites/${video.id}/toggle/`,
    { method: "POST" }
  );

  return safeArray(data).map(normalizeFavorite);
};


// ============================================
// FAVORITES (ADD / REMOVE — REQUIRED BY HOOKS)
// ============================================

export const addToFavorites = async (video) => {
  const data = await apiRequest(
    `/userdata/favorites/${video.id}/add/`,
    { method: "POST" }
  );
  return safeArray(data).map(normalizeFavorite);
};

export const removeFromFavorites = async (videoId) => {
  const data = await apiRequest(
    `/userdata/favorites/${videoId}/remove/`,
    { method: "DELETE" }
  );
  return safeArray(data).map(normalizeFavorite);
};
