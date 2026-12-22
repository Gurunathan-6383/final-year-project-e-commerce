import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, Check, CheckCheck, Download, FileText, Image as ImageIcon,
  Loader2, MessageCircle, Paperclip, Send, ShieldCheck, Sparkles, X,
} from 'lucide-react';
import { downloadFile, fetchAuthBlobUrl, previewAuthFile } from '../../services/api';

const MAX_ATTACHMENT_SIZE = 20 * 1024 * 1024;

const formatDay = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (sameDay(date, today)) return 'Today';
  if (sameDay(date, yesterday)) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
};

const buildGroups = (messages) => {
  const groups = [];
  let currentDay = null;
  (messages || []).forEach((message) => {
    const day = formatDay(message.createdAt);
    if (day !== currentDay) {
      groups.push({ type: 'date', key: `date-${day}-${message.id}`, label: day });
      currentDay = day;
    }
    groups.push({ type: 'message', key: `message-${message.id}`, message });
  });
  return groups;
};

const AttachmentBubble = ({ attachment, own, tokenKey, onError }) => {
  const isImage = attachment?.mime?.startsWith('image/');
  const [thumbnail, setThumbnail] = useState(null);
  const [busy, setBusy] = useState(Boolean(isImage && attachment?.url));

  useEffect(() => {
    if (!isImage || !attachment?.url) return undefined;
    let cancelled = false;
    let objectUrl = null;
    fetchAuthBlobUrl(attachment.url, tokenKey)
      .then((url) => {
        objectUrl = url;
        if (!cancelled) {
          setThumbnail(url);
          setBusy(false);
        } else {
          URL.revokeObjectURL(url);
        }
      })
      .catch(() => { if (!cancelled) setBusy(false); });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment?.url, isImage, tokenKey]);

  const open = async () => {
    try {
      if (isImage) {
        await previewAuthFile(attachment.url, tokenKey, attachment.name);
      } else {
        await downloadFile(attachment.url, attachment.name, tokenKey);
      }
    } catch (error) {
      onError?.(error.message || 'Unable to open this attachment.');
    }
  };

  return (
    <div className={`mt-2 overflow-hidden rounded-xl border ${own ? 'border-white/25 bg-white/10' : 'border-slate-200 bg-white'}`}>
      <button
        type="button"
        onClick={open}
        className="flex w-full items-center gap-2 p-2 text-left transition-colors hover:bg-black/5"
        title={isImage ? 'Preview image' : 'Download file'}
      >
        {isImage ? (
          thumbnail ? (
            <img src={thumbnail} alt={attachment.name} className="h-24 w-full rounded-lg object-cover" />
          ) : (
            <div className="flex h-20 w-full items-center justify-center rounded-lg bg-slate-100">
              {busy ? <Loader2 className="h-5 w-5 animate-spin text-slate-400" /> : <ImageIcon className="h-5 w-5 text-slate-400" />}
            </div>
          )
        ) : (
          <>
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${own ? 'bg-white/20 text-white' : 'bg-accent-50 text-accent-600'}`}>
              <FileText className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[11px] font-bold">{attachment.name}</span>
              <span className={`block text-[10px] ${own ? 'text-white/70' : 'text-slate-400'}`}>
                {attachment.size ? `${(attachment.size / 1024).toFixed(0)} KB` : 'File'}
              </span>
            </span>
            <Download className="h-4 w-4 shrink-0 opacity-70" />
          </>
        )}
      </button>
    </div>
  );
};

/**
 * Shared WhatsApp-style conversation view. The student and the admin use the
 * same component; `viewerRole` decides which side is "own" (right-aligned).
 */
const SupportChat = ({
  messages = [],
  title,
  subtitle,
  viewerRole = 'student',
  tokenKey = 'student',
  loading = false,
  sending = false,
  onSend,
  onClose,
  headerExtra,
  compact = false,
}) => {
  const [draft, setDraft] = useState('');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showJump, setShowJump] = useState(false);

  const scrollRef = useRef(null);
  const previewRef = useRef(null);
  const fileInputRef = useRef(null);
  const groups = useMemo(() => buildGroups(messages), [messages]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
  }, [messages.length, loading]);

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  const clearFile = () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreviewUrl(null);
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFile = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (selected.size > MAX_ATTACHMENT_SIZE) {
      setError('Attachment must be 20 MB or smaller.');
      event.target.value = '';
      return;
    }
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = URL.createObjectURL(selected);
    previewRef.current = url;
    setPreviewUrl(url);
    setFile(selected);
    setError('');
  };

  const submit = async (event) => {
    event?.preventDefault();
    if (busy || sending) return;
    const content = draft.trim();
    if (!content && !file) return;
    setBusy(true);
    setError('');
    try {
      await onSend({ content, file });
      setDraft('');
      clearFile();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Unable to send. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    setShowJump(element.scrollHeight - element.scrollTop - element.clientHeight > 140);
  };

  const jumpToLatest = () => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTo({ top: element.scrollHeight, behavior: 'smooth' });
  };

  const isSending = busy || sending;

  return (
    <div className={`support-chat flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${compact ? 'h-full' : 'h-[min(78vh,44rem)]'}`}>
      {/* Header */}
      <div className="flex shrink-0 items-center gap-3 bg-gradient-to-r from-slate-900 via-brand-900 to-slate-900 px-4 py-3 text-white">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-accent-500 to-accent-400 shadow-lg">
          <MessageCircle className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-black">{title || 'Project support'}</p>
          <p className="truncate text-[11px] text-slate-300">{subtitle || 'S3-PRZ Support Team'}</p>
        </div>
        {headerExtra}
        <span className="hidden items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-300 ring-1 ring-inset ring-emerald-400/30 sm:inline-flex">
          <ShieldCheck className="h-3 w-3" /> Secure
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="support-chat-scroll h-full overflow-y-auto bg-[#eef2f5] px-3 py-4 sm:px-5"
        >
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-accent-600" />
            </div>
          ) : groups.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-slate-400">
              <MessageCircle className="h-8 w-8" />
              <p className="text-xs font-semibold">No messages yet. Start the conversation.</p>
            </div>
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-1">
              {groups.map((group) => group.type === 'date' ? (
                <div key={group.key} className="my-3 flex items-center justify-center">
                  <span className="rounded-full bg-slate-200/80 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    {group.label}
                  </span>
                </div>
              ) : (
                <ChatBubble
                  key={group.key}
                  message={group.message}
                  own={group.message.senderRole === viewerRole}
                  tokenKey={tokenKey}
                  onError={setError}
                />
              ))}
            </div>
          )}
        </div>
        {showJump && (
          <button
            type="button"
            onClick={jumpToLatest}
            aria-label="Jump to latest message"
            className="absolute bottom-3 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-600 shadow-lg ring-1 ring-slate-200 transition-colors hover:text-accent-600"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Composer */}
      <form onSubmit={submit} className="shrink-0 border-t border-slate-100 bg-white p-3 sm:p-4">
        {error && (
          <p className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">{error}</p>
        )}

        {file && (
          <div className="mb-2 flex items-center gap-2 rounded-xl border border-accent-200 bg-accent-50 p-2">
            {previewUrl && file.type?.startsWith('image/') ? (
              <img src={previewUrl} alt="Attachment preview" className="h-12 w-12 rounded-lg object-cover" />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-white text-accent-600">
                <FileText className="h-5 w-5" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-bold text-brand-900">{file.name}</p>
              <p className="text-[10px] text-slate-500">{(file.size / 1024).toFixed(0)} KB · ready to send</p>
            </div>
            <button type="button" onClick={clearFile} aria-label="Remove attachment" className="rounded-lg p-1 text-slate-500 hover:bg-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/jpeg,image/png,image/webp,image/gif,.pdf,.txt,.md,.log,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.zip,.sql,.json"
            onChange={handleFile}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSending}
            aria-label="Attach image or file"
            title="Attach screenshot, image or file"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-accent-300 hover:bg-accent-50 hover:text-accent-600 disabled:opacity-50"
          >
            <Paperclip className="h-4 w-4" />
          </button>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit(event);
              }
            }}
            rows={1}
            maxLength={5000}
            placeholder="Type your message…"
            className="support-chat-input max-h-28 min-h-[2.5rem] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-brand-900 outline-none transition-colors placeholder:text-slate-400 focus:border-accent-400 focus:bg-white focus:ring-2 focus:ring-accent-100"
          />
          <button
            type="submit"
            disabled={isSending || (!draft.trim() && !file)}
            className="flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent-500 px-3 text-xs font-bold text-white shadow-md shadow-accent-500/25 transition-colors hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
          >
            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span className="hidden sm:inline">{isSending ? 'Sending' : 'Send'}</span>
          </button>
        </div>
        <p className="mt-2 text-center text-[10px] text-slate-400">
          Press Enter to send · Shift + Enter for a new line · Images and files up to 20 MB
        </p>
      </form>
    </div>
  );
};

const ChatBubble = ({ message, own, tokenKey, onError }) => {
  const isSystem = message.senderRole === 'system';

  if (isSystem) {
    return (
      <div className="my-2 flex justify-center">
        <div className="max-w-[92%] rounded-2xl border border-emerald-100 bg-emerald-50/80 px-4 py-3 text-center sm:max-w-[75%]">
          <div className="mb-1 flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-emerald-700">
            <Sparkles className="h-3 w-3" /> S3-PRZ Support
          </div>
          <p className="text-[11px] leading-6 text-emerald-900/90">{message.content}</p>
          <p className="mt-1.5 text-[10px] text-emerald-600/70">{formatTime(message.createdAt)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`mb-1 flex ${own ? 'justify-end' : 'justify-start'}`}>
      <div className={`chat-bubble ${own ? 'chat-bubble-own' : 'chat-bubble-other'}`}>
        {message.content && (
          <p className="whitespace-pre-wrap break-words text-[12px] leading-6">{message.content}</p>
        )}
        {message.attachment && (
          <AttachmentBubble attachment={message.attachment} own={own} tokenKey={tokenKey} onError={onError} />
        )}
        <div className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${own ? 'text-white/75' : 'text-slate-400'}`}>
          <span>{formatTime(message.createdAt)}</span>
          {own && (
            message.isRead
              ? <CheckCheck className="h-3.5 w-3.5 text-sky-200" title="Seen" />
              : <Check className="h-3.5 w-3.5" title="Sent" />
          )}
        </div>
      </div>
    </div>
  );
};

export default SupportChat;
