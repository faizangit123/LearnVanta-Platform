


/**
 * Watch Progress Hook
 * 
 * Manages video watch progress using Django API.
 */

import { useState, useCallback, useRef, useEffect } from "react";
import * as videoService from "../services/videoService";
import { useAuth } from "../context/AuthContext.jsx"; 

export const useWatchProgress = (videoId) => {
  const { isAuthenticated } = useAuth();

  const [progress, setProgress] = useState({
    currentTime: 0,
    duration: 0,
    percentage: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const lastUpdateRef = useRef(0);

  // ============================================
  // NORMALIZER (backend → frontend)
  // ============================================
  const normalizeProgress = (data = {}) => {
    const currentTime = data.current_time ?? data.currentTime ?? 0;
    const duration = data.duration ?? 0;
    const percentage =
      data.percentage ??
      (duration > 0 ? Math.round((currentTime / duration) * 100) : 0);

    return { currentTime, duration, percentage };
  };

  // ============================================
  // LOAD PROGRESS
  // ============================================
  useEffect(() => {
    let active = true;
    lastUpdateRef.current = 0;
    setIsLoading(true);
    setProgress(normalizeProgress());
    if (!videoId || !isAuthenticated) {
      setIsLoading(false);
      return;
    }
    videoService.getWatchProgress(videoId)
      .then(data => { if (active) setProgress(normalizeProgress(data)); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [videoId, isAuthenticated]);

  const updateProgress = useCallback(
    async (currentTime, duration) => {
      if (!videoId || !isAuthenticated) return;

      const now = Date.now();
      if (now - lastUpdateRef.current < 5000) return;
      lastUpdateRef.current = now;

      try {
        const updated = await videoService.updateWatchProgress(
          videoId,
          currentTime,
          duration
        );
        setProgress(normalizeProgress(updated));
      } catch (error) {
        console.error("Failed to update watch progress:", error);
      }
    },
    [videoId, isAuthenticated]
  );

  // ============================================
  // FORCE UPDATE (on exit/end)
  // ============================================
  const forceUpdateProgress = useCallback((currentTime, duration) => {
    if (videoId && isAuthenticated) {
      return videoService.updateWatchProgress(videoId, currentTime, duration, true)
        .catch(error => console.error("Failed to save progress", error));
    }
  }, [videoId, isAuthenticated]);

  return {
    progress,
    isLoading,

    updateProgress,
    forceUpdateProgress,
  };
};

export default useWatchProgress;
