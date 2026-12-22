import React from 'react';
import { X } from 'lucide-react';
const VideoModal = ({ isOpen, onClose, videoUrl, title }) => {
  if (!isOpen || !videoUrl) return null;
  const isLocalVideo = /^\/uploads\//i.test(videoUrl) || /\.(mp4|webm|ogg|mov)(\?|$)/i.test(videoUrl);
  const getEmbedUrl = (url) => {
    try {
      const parsed = new URL(url, window.location.origin);
      const host = parsed.hostname.toLowerCase();
      if (host.includes('youtube.com')) {
        const videoId = parsed.searchParams.get('v') || parsed.pathname.split('/').filter(Boolean).pop();
        if (videoId) return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`;
      }
      if (host === 'youtu.be') {
        const videoId = parsed.pathname.split('/').filter(Boolean)[0];
        if (videoId) return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`;
      }
      if (host.includes('vimeo.com')) {
        const videoId = parsed.pathname.split('/').filter(Boolean).pop();
        if (videoId) return `https://player.vimeo.com/video/${videoId}?autoplay=1`;
      }
      return url;
    } catch {
      return url;
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 p-4">
          <h3 className="max-w-md truncate text-sm font-bold text-white">
            Demo Video: {title || 'Project Execution Walkthrough'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video"
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="relative aspect-video w-full bg-black">
          {isLocalVideo ? (
            <video
              src={videoUrl}
              title={title || 'Project Demo Video'}
              className="h-full w-full"
              controls
              autoPlay
              playsInline
            />
          ) : (
            <iframe
              src={getEmbedUrl(videoUrl)}
              title={title || 'Project Demo Video'}
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
        <div className="flex items-center justify-between bg-slate-950 p-3 text-xs text-slate-400">
          <span>S3-PRZ Research &amp; Publications • Project demo walkthrough</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-800 px-3 py-1 text-slate-200 transition-colors hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
export default VideoModal;
