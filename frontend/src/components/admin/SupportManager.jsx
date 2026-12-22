import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, CheckCircle2, Clock, Inbox, Loader2, Mail, MessageSquare,
  RotateCcw, Search, ShieldCheck, User,
} from 'lucide-react';
import { adminAPI } from '../../services/api';
import SupportChat from '../support/SupportChat';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'active', label: 'Active' },
  { id: 'resolved', label: 'Resolved' },
];

const formatWhen = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true });
};

const StatusPill = ({ status }) => (
  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
    status === 'resolved'
      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
      : 'bg-accent-50 text-accent-700 ring-1 ring-inset ring-accent-200'
  }`}>
    {status === 'resolved' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
    {status === 'resolved' ? 'Resolved' : 'Active'}
  </span>
);

const ConversationCard = ({ conversation, active, onSelect }) => {
  const unread = Number(conversation.unreadCount) > 0;
  const preview = conversation.lastMessage?.content
    || (conversation.lastMessage?.attachmentName ? `📎 ${conversation.lastMessage.attachmentName}` : 'No messages yet');

  return (
    <button
      type="button"
      onClick={() => onSelect(conversation.id)}
      className={`w-full rounded-xl border p-3 text-left transition-all ${
        active
          ? 'border-accent-300 bg-accent-50/70 shadow-sm'
          : unread
            ? 'border-sky-200 bg-sky-50/60 hover:border-sky-300'
            : 'border-slate-200 bg-white hover:border-accent-200 hover:bg-slate-50'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
          unread ? 'bg-sky-100 text-sky-700' : 'bg-brand-100 text-brand-700'
        }`}>
          {conversation.studentName?.[0]?.toUpperCase() || 'S'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className={`min-w-0 flex-1 truncate text-xs font-black text-brand-900 ${unread ? '' : ''}`}>
              {conversation.studentName || 'Student'}
            </p>
            {unread && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-500 px-1.5 text-[10px] font-black text-white">
                {conversation.unreadCount}
              </span>
            )}
          </div>
          <p className="truncate text-[10px] text-slate-500">{conversation.studentEmail}</p>
          <p className="mt-1 truncate text-[11px] font-semibold text-accent-700" title={conversation.projectTitle}>
            {conversation.projectTitle}
          </p>
          <p className={`mt-1 line-clamp-2 text-[11px] leading-5 ${unread ? 'font-semibold text-brand-800' : 'text-slate-500'}`}>
            {conversation.lastMessage?.senderRole === 'admin' && 'You: '}{preview}
          </p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <StatusPill status={conversation.status} />
            <span className="shrink-0 text-[10px] text-slate-400">{formatWhen(conversation.lastMessageAt)}</span>
          </div>
        </div>
      </div>
    </button>
  );
};

const SupportManager = ({ notify, onUnreadChange }) => {
  const [conversations, setConversations] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState('');

  const refreshUnread = useCallback(async () => {
    try {
      const response = await adminAPI.getSupportUnreadCount();
      if (response.data?.success) {
        onUnreadChange?.(Number(response.data.count) || 0);
      }
    } catch {
      // The dashboard also polls this endpoint; ignore a transient failure.
    }
  }, [onUnreadChange]);

  const loadList = useCallback(async (showLoader = false) => {
    if (showLoader) setLoadingList(true);
    try {
      const response = await adminAPI.getSupportConversations({ search, status: filter });
      if (response.data?.success) {
        const next = response.data.conversations || [];
        setConversations(next);
        // Selection stays explicit so an unread conversation is not silently
        // marked read just by visiting this page.
        refreshUnread();
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load support conversations.');
    } finally {
      setLoadingList(false);
    }
  }, [search, filter, refreshUnread]);

  useEffect(() => {
    const timer = setTimeout(() => loadList(true), 250);
    return () => clearTimeout(timer);
  }, [loadList]);

  useEffect(() => {
    const timer = setInterval(() => loadList(false), 8000);
    return () => clearInterval(timer);
  }, [loadList]);

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      const response = await adminAPI.getSupportConversation(id);
      if (response.data?.success) {
        setDetail(response.data);
        setError('');
        // Opening a conversation marks its student messages read; refresh both
        // the list and the global sidebar badge immediately.
        loadList(false);
        refreshUnread();
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to open this conversation.');
    } finally {
      setLoadingDetail(false);
    }
  }, [loadList, refreshUnread]);

  useEffect(() => {
    if (!selectedId) return undefined;
    const timer = setInterval(() => loadDetail(selectedId), 5000);
    return () => clearInterval(timer);
  }, [selectedId, loadDetail]);

  // Loading is started from the click that selects a conversation, not from an
  // effect, so visiting the inbox never silently changes selection or state.
  const handleSelect = (id) => {
    setLoadingDetail(true);
    setSelectedId(id);
    loadDetail(id);
  };

  const handleSend = async ({ content, file }) => {
    if (!selectedId) throw new Error('Select a conversation first.');
    let response;
    if (file) {
      const payload = new FormData();
      if (content) payload.append('content', content);
      payload.append('attachment', file);
      response = await adminAPI.sendSupportAttachment(selectedId, payload);
    } else {
      response = await adminAPI.replyToSupport(selectedId, content);
    }
    if (response.data?.success && response.data.message) {
      setDetail((current) => current ? { ...current, messages: [...current.messages, response.data.message] } : current);
      loadList(false);
    }
  };

  const handleStatus = async () => {
    if (!detail) return;
    const nextStatus = detail.conversation.status === 'resolved' ? 'active' : 'resolved';
    setUpdatingStatus(true);
    try {
      const response = await adminAPI.setSupportStatus(selectedId, nextStatus);
      if (response.data?.success) {
        notify?.(nextStatus === 'resolved' ? 'Conversation marked as resolved.' : 'Conversation reopened.');
        setDetail((current) => current ? {
          ...current,
          conversation: { ...current.conversation, status: nextStatus },
        } : current);
        loadList(false);
      }
    } catch (requestError) {
      notify?.(requestError.response?.data?.message || 'Unable to update conversation status.', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const selectedConversation = detail?.conversation;
  const unreadTotal = useMemo(
    () => conversations.reduce((total, item) => total + Number(item.unreadCount || 0), 0),
    [conversations]
  );

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(300px,360px)_minmax(0,1fr)]">
        {/* Conversation list */}
        <section className="surface flex min-h-[36rem] flex-col overflow-hidden">
          <div className="space-y-3 border-b border-slate-100 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-black text-brand-900">
                <MessageSquare className="h-4 w-4 text-accent-600" /> Conversations
              </h2>
              <span className="chip">{conversations.length}</span>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email or project…"
                className="input !py-2 !pl-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition-colors ${
                    filter === item.id
                      ? 'bg-accent-500 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {item.label}
                  {item.id === 'unread' && unreadTotal > 0 && (
                    <span className={`ml-1 rounded-full px-1.5 py-0.5 ${filter === 'unread' ? 'bg-white/25' : 'bg-sky-200 text-sky-800'}`}>
                      {unreadTotal}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="support-chat-scroll min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
            {loadingList ? (
              <div className="flex h-40 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-accent-600" /></div>
            ) : conversations.length === 0 ? (
              <div className="flex h-40 flex-col items-center justify-center gap-2 text-center text-slate-400">
                <Inbox className="h-7 w-7" />
                <p className="text-xs font-semibold">No conversations found.</p>
                <p className="text-[10px]">They appear here once a verified purchaser contacts support.</p>
              </div>
            ) : (
              conversations.map((conversation) => (
                <ConversationCard
                  key={conversation.id}
                  conversation={conversation}
                  active={conversation.id === selectedId}
                  onSelect={handleSelect}
                />
              ))
            )}
          </div>
        </section>

        {/* Conversation detail */}
        <section className="flex min-h-[36rem] flex-col gap-3">
          {!selectedId ? (
            <div className="surface flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-slate-400">
              <MessageSquare className="h-9 w-9" />
              <p className="text-sm font-bold text-brand-900">Select a conversation</p>
              <p className="text-xs">Choose a student conversation on the left to view and reply.</p>
            </div>
          ) : (
            <>
              <div className="surface flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                    <User className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-brand-900">
                      {selectedConversation?.studentName || 'Student'}
                      {selectedConversation && <span className="ml-2 font-medium text-slate-400">#{selectedConversation.studentId}</span>}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-slate-500">
                      <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" />{selectedConversation?.studentEmail}</span>
                      <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" />{selectedConversation?.orderNumber}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleStatus}
                  disabled={updatingStatus || !selectedConversation}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold text-white transition-colors disabled:opacity-50 ${
                    selectedConversation?.status === 'resolved'
                      ? 'bg-accent-500 hover:bg-accent-600'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {updatingStatus ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : selectedConversation?.status === 'resolved' ? <RotateCcw className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  {selectedConversation?.status === 'resolved' ? 'Reopen conversation' : 'Mark as resolved'}
                </button>
              </div>

              <SupportChat
                messages={detail?.messages || []}
                title={selectedConversation?.projectTitle || 'Project support'}
                subtitle={`${selectedConversation?.studentName || 'Student'} · ${selectedConversation?.projectCode || ''}`}
                viewerRole="admin"
                tokenKey="admin"
                loading={loadingDetail && !detail}
                onSend={handleSend}
                headerExtra={selectedConversation && <StatusPill status={selectedConversation.status} />}
                compact
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default SupportManager;
