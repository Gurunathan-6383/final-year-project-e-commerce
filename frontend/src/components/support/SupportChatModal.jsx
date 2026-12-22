import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, MessageCircle, ShieldCheck } from 'lucide-react';
import { supportAPI } from '../../services/api';
import SupportChat from './SupportChat';

const POLL_INTERVAL = 5000;

const SupportChatModal = ({ open, order, onClose, onRead }) => {
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const conversationRef = useRef(null);

  const projectId = order?.project_id;

  const loadConversation = useCallback(async () => {
    if (!projectId) return;
    try {
      const response = await supportAPI.openConversation(projectId);
      if (response.data?.success) {
        setConversation(response.data.conversation);
        setMessages(response.data.messages || []);
        conversationRef.current = response.data.conversation?.id;
        setError('');
        // Opening marks admin messages read server-side; clear the button badge.
        onRead?.(projectId);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to open project support.');
    } finally {
      setLoading(false);
    }
  }, [projectId, onRead]);

  useEffect(() => {
    if (!open || !projectId) return undefined;
    // The modal is mounted per order, so its initial loading state is already
    // correct here; no synchronous state reset is needed. The initial API load
    // must start on mount, so this effect is an external-system sync.
    // eslint-disable-next-line react/set-state-in-effect
    loadConversation();

    // Near-real-time: poll for the admin's replies while the chat is open.
    const timer = setInterval(async () => {
      const id = conversationRef.current;
      if (!id) return;
      try {
        const response = await supportAPI.getMessages(id);
        if (response.data?.success) {
          setMessages(response.data.messages || []);
          // getMessages also marks admin messages read, so any newly arrived
          // reply is cleared from the button badge while the chat stays open.
          onRead?.(projectId);
        }
      } catch {
        // A transient poll failure must not disrupt the conversation.
      }
    }, POLL_INTERVAL);

    return () => clearInterval(timer);
  }, [open, projectId, loadConversation, onRead]);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  const handleSend = async ({ content, file }) => {
    const id = conversationRef.current || conversation?.id;
    if (!id) throw new Error('Support conversation is not ready yet.');

    setSending(true);
    try {
      let response;
      if (file) {
        const payload = new FormData();
        if (content) payload.append('content', content);
        payload.append('attachment', file);
        response = await supportAPI.sendAttachment(id, payload);
      } else {
        response = await supportAPI.sendMessage(id, content);
      }
      if (response.data?.success && response.data.message) {
        setMessages((current) => [...current, response.data.message]);
      }
      setError('');
    } finally {
      setSending(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-brand-950/75 p-3 backdrop-blur-sm animate-fadeIn sm:p-6" onMouseDown={onClose}>
      <div
        className="flex max-h-full w-full max-w-2xl flex-col gap-3"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-1 text-white">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-black sm:text-base">
              <MessageCircle className="h-4 w-4 text-accent-400" /> Project Support Chat
            </p>
            <p className="truncate text-[11px] text-slate-300">
              {order?.project_title || 'Your purchased project'}
            </p>
          </div>
          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-bold text-emerald-300 sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5" /> Verified purchase only
          </span>
        </div>

        {error && !conversation && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
            <button
              type="button"
              onClick={() => { setLoading(true); loadConversation(); }}
              className="ml-auto shrink-0 font-black underline"
            >
              Retry
            </button>
          </div>
        )}

        <SupportChat
          messages={messages}
          title={order?.project_title || 'Project support'}
          subtitle={`Order ${conversation?.orderNumber || order?.order_number || ''} · S3-PRZ Support`}
          viewerRole="student"
          tokenKey="student"
          loading={loading}
          sending={sending}
          onSend={handleSend}
          onClose={onClose}
          headerExtra={conversation?.status === 'resolved' ? (
            <span className="rounded-full bg-emerald-400/15 px-2 py-1 text-[10px] font-bold text-emerald-300">Resolved</span>
          ) : null}
        />

        <p className="flex items-center justify-center gap-1.5 text-center text-[10px] text-slate-300">
          <Loader2 className="h-3 w-3" /> Messages refresh automatically while this window is open.
        </p>
      </div>
    </div>
  );
};

export default SupportChatModal;
