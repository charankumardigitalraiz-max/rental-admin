'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DataTable, { Column } from '@/components/ui/DataTable';
import GradientCard from '@/components/ui/GradientCard';
import SmartAvatar from '@/components/ui/SmartAvatar';
import { useToast } from '@/context/ToastContext';
import {
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Eye,
  Inbox,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  PhoneCall,
  RefreshCw,
  Send,
  Ticket,
  X,
} from 'lucide-react';

interface TicketMessage {
  id: string;
  sender: 'customer' | 'admin';
  senderName: string;
  text: string;
  createdAt: string;
}

interface SupportTicket {
  id: string;
  ticketId: string;
  name: string;
  email: string;
  phone: string;
  category: string;
  subject: string;
  message: string;
  bookingId?: string;
  priority: 'Normal' | 'High' | 'Urgent';
  status: 'Open' | 'In Review' | 'Resolved' | 'Closed';
  messages: TicketMessage[];
  createdAt: string;
  updatedAt?: string;
}

interface SupportStats {
  total: number;
  open: number;
  inReview: number;
  resolved: number;
  closed: number;
  resolvedToday: number;
  resolutionRate: number;
}

const PRIORITY_BADGE: Record<string, string> = {
  Urgent: 'bg-[#ef4444]/10 text-[#ef4444]',
  High: 'bg-[#f59e0b]/10 text-[#f59e0b]',
  Normal: 'bg-[#6366f1]/10 text-[#6366f1]',
};

const STATUS_BADGE: Record<string, string> = {
  Open: 'bg-[#ef4444]/10 text-[#ef4444]',
  'In Review': 'bg-[#3b82f6]/10 text-[#3b82f6]',
  Resolved: 'bg-[#10b981]/10 text-[#10b981]',
  Closed: 'bg-[#f3f4f6] text-[#374151]',
};

function formatTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDay(iso?: string): string {
  if (!iso) return 'Today';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return 'Today';
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function SupportDeskView() {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [stats, setStats] = useState<SupportStats>({
    total: 0,
    open: 0,
    inReview: 0,
    resolved: 0,
    closed: 0,
    resolvedToday: 0,
    resolutionRate: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchTickets = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setIsLoading(true);
        else setIsRefreshing(true);

        const res = await fetch('/api/admin/support-tickets', {
          cache: 'no-store',
          credentials: 'include',
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to load support tickets');
        }
        setTickets(Array.isArray(json.data) ? json.data : []);
        if (json.stats) setStats(json.stats);
      } catch (err: any) {
        toast.error('Error', err?.message || 'Could not load support tickets.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    fetchTickets(false);
  }, [fetchTickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
      const matchesSearch =
        !q ||
        t.ticketId.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.bookingId || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [tickets, statusFilter, searchQuery]);

  const activeTicket = tickets.find((t) => t.id === activeTicketId) || null;

  const threadMessages = useMemo(() => {
    if (!activeTicket) return [];
    const initial: TicketMessage = {
      id: `init-${activeTicket.id}`,
      sender: 'customer',
      senderName: activeTicket.name,
      text: activeTicket.message,
      createdAt: activeTicket.createdAt,
    };
    return [initial, ...(activeTicket.messages || [])];
  }, [activeTicket]);

  useEffect(() => {
    if (scrollRef.current && activeTicket) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [activeTicketId, threadMessages.length, activeTicket]);

  const handleUpdateField = async (
    ticket: SupportTicket,
    updates: { status?: SupportTicket['status']; priority?: SupportTicket['priority'] }
  ) => {
    setIsUpdating(true);
    try {
      const res = await fetch('/api/admin/support-tickets', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id: ticket.id, ...updates }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to update ticket');
      }
      setTickets((prev) =>
        prev.map((t) => (t.id === ticket.id ? { ...t, ...updates } : t))
      );
      toast.success('Updated', `${ticket.ticketId} updated.`);
      fetchTickets(true);
    } catch (err: any) {
      toast.error('Update Failed', err?.message || 'Could not update ticket.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSendReply = async () => {
    const text = draft.trim();
    if (!activeTicket || !text || isSending) return;

    setIsSending(true);
    try {
      const res = await fetch('/api/admin/support-tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id: activeTicket.id, text }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to send reply');
      }
      const savedReply: TicketMessage = json.data.reply;
      const nextStatus: SupportTicket['status'] = json.data.status || activeTicket.status;

      setTickets((prev) =>
        prev.map((t) =>
          t.id === activeTicket.id
            ? { ...t, status: nextStatus, messages: [...(t.messages || []), savedReply] }
            : t
        )
      );
      setDraft('');
    } catch (err: any) {
      toast.error('Send Failed', err?.message || 'Could not send reply.');
    } finally {
      setIsSending(false);
    }
  };

  const statusTabs = [
    { id: 'All', label: 'All', count: stats.total, dot: 'bg-[#6b7280]' },
    { id: 'Open', label: 'Open', count: stats.open, dot: 'bg-[#ef4444]' },
    { id: 'In Review', label: 'In Review', count: stats.inReview, dot: 'bg-[#3b82f6]' },
    { id: 'Resolved', label: 'Resolved', count: stats.resolved, dot: 'bg-[#10b981]' },
    { id: 'Closed', label: 'Closed', count: stats.closed, dot: 'bg-[#9ca3af]' },
  ];

  const columns: Column<SupportTicket>[] = [
    {
      key: 'ticketId',
      header: 'Ticket',
      className: 'min-w-[140px] whitespace-nowrap',
      render: (t) => (
        <div>
          <button
            type="button"
            onClick={() => setActiveTicketId(t.id)}
            className="font-semibold text-[#111827] hover:text-[#6366f1] transition-colors cursor-pointer"
          >
            {t.ticketId}
          </button>
          <p className="text-xs text-[#6b7280] mt-0.5">{formatDate(t.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'name',
      header: 'Customer',
      className: 'min-w-[200px] whitespace-nowrap',
      render: (t) => (
        <div className="flex items-center gap-2.5">
          <SmartAvatar name={t.name} gradient="sky" fallback="C" />
          <div className="min-w-0">
            <p className="truncate font-medium text-[#111827]">{t.name}</p>
            <p className="truncate text-xs text-[#6b7280]">{t.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'subject',
      header: 'Subject',
      className: 'min-w-[220px]',
      render: (t) => (
        <div className="max-w-[280px]">
          <p className="truncate font-medium text-[#111827]" title={t.subject}>
            {t.subject}
          </p>
          <p className="truncate text-xs text-[#6b7280] mt-0.5">
            {t.category}
            {t.bookingId ? ` · ${t.bookingId}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      className: 'min-w-[100px] whitespace-nowrap',
      render: (t) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${PRIORITY_BADGE[t.priority] || PRIORITY_BADGE.Normal}`}
        >
          {t.priority}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'min-w-[115px] whitespace-nowrap',
      render: (t) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[t.status] || STATUS_BADGE.Open}`}
        >
          {t.status}
        </span>
      ),
    },
    {
      key: 'messages',
      header: 'Replies',
      align: 'center',
      className: 'min-w-[90px] whitespace-nowrap',
      render: (t) => (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6b7280] tabular-nums">
          <MessageSquare className="h-3.5 w-3.5" />
          {t.messages?.length || 0}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (t) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setActiveTicketId(t.id)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#6366f1]/10 px-2.5 text-xs font-medium text-[#6366f1] hover:bg-[#6366f1]/20 transition-colors cursor-pointer"
            title="Open Chat View"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>View</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#111827]">
            Support Tickets
          </h1>
          <p className="mt-0.5 text-sm text-[#6b7280]">
            Track customer support tickets and click View to open the chat conversation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchTickets(true)}
          disabled={isRefreshing}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3.5 text-sm font-medium text-[#374151] hover:bg-[#f3f4f6] transition-colors cursor-pointer disabled:opacity-60 self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-[#6366f1]' : 'text-[#6b7280]'}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* 4 GradientCard KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GradientCard
          title="Total Tickets"
          value={stats.total}
          subtext="All submitted queries"
          variant="primary"
          icon={<Ticket className="h-4 w-4" />}
        />
        <GradientCard
          title="Open Tickets"
          value={stats.open}
          subtext="Awaiting first response"
          variant="danger"
          icon={<Inbox className="h-4 w-4" />}
        />
        <GradientCard
          title="In Review"
          value={stats.inReview}
          subtext="Active conversations"
          variant="info"
          icon={<Clock className="h-4 w-4" />}
        />
        <GradientCard
          title="Resolved"
          value={stats.resolved + stats.closed}
          subtext={`${stats.resolutionRate}% resolution rate`}
          variant="success"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      {/* Status Filter Tabs (matching ecommerce/orders) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {statusTabs.map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#6366f1] text-white'
                  : 'text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : tab.dot}`} />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 text-[11px] font-semibold ${
                  active ? 'bg-white/20 text-white' : 'bg-[#f3f4f6] text-[#374151]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tickets List DataTable */}
      <DataTable<SupportTicket>
        columns={columns}
        data={filteredTickets}
        keyExtractor={(t) => t.id}
        pageSize={10}
        isLoading={isLoading}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search ticket ID, customer, subject, booking..."
        emptyMessage="No support tickets found matching your filter."
      />

      {/* Full Chat View Modal when clicking "View" (matching dropx-admin /app/chat) */}
      {activeTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-6"
          onClick={() => setActiveTicketId(null)}
        >
          <div
            className="flex h-[88vh] w-full max-w-5xl overflow-hidden rounded-xl border border-[#e5e7eb] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left: Chat Window */}
            <section className="flex min-w-0 flex-1 flex-col">
              {/* Header */}
              <header className="flex items-center gap-3 border-b border-[#e5e7eb] px-4 py-3 bg-white">
                <SmartAvatar name={activeTicket.name} gradient="sky" size="md" fallback="C" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-[#111827]">
                      {activeTicket.name}
                    </p>
                    <span className="font-mono text-xs text-[#6b7280]">
                      {activeTicket.ticketId}
                    </span>
                  </div>
                  <p className="flex items-center gap-1.5 text-xs text-[#6b7280] truncate">
                    <span
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                        activeTicket.status === 'Open'
                          ? 'bg-[#ef4444]'
                          : activeTicket.status === 'In Review'
                            ? 'bg-[#3b82f6]'
                            : 'bg-[#10b981]'
                      }`}
                    />
                    <span className="truncate">{activeTicket.subject}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={`tel:${activeTicket.phone}`}
                    aria-label="Call customer"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                  <a
                    href={`mailto:${activeTicket.email}`}
                    aria-label="Email customer"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]"
                  >
                    <Mail className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveTicketId(null)}
                    aria-label="Close chat"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </header>

              {/* Messages */}
              <div
                ref={scrollRef}
                className="flex-1 space-y-4 overflow-y-auto bg-gradient-to-b from-[#f3f4f6]/50 to-transparent px-4 py-4"
              >
                {threadMessages.map((msg, i) => {
                  const isMine = msg.sender === 'admin';
                  const day = formatDay(msg.createdAt);
                  const prevDay = i > 0 ? formatDay(threadMessages[i - 1].createdAt) : '';
                  const isDayStart = i === 0 || prevDay !== day;
                  const isGroupEnd =
                    i === threadMessages.length - 1 ||
                    threadMessages[i + 1].sender !== msg.sender;

                  return (
                    <div key={msg.id} className="flex flex-col gap-1.5">
                      {isDayStart && (
                        <div className="my-2 flex justify-center">
                          <span className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[#6b7280] shadow-[0_1px_3px_0_rgb(0_0_0/0.05)] border border-[#e5e7eb]/60">
                            {day}
                          </span>
                        </div>
                      )}
                      <div className={`flex gap-2.5 ${isMine ? 'flex-row-reverse' : ''}`}>
                        {!isMine && (
                          <div className={`self-end ${isGroupEnd ? '' : 'opacity-0'}`}>
                            <SmartAvatar name={activeTicket.name} gradient="sky" fallback="C" />
                          </div>
                        )}
                        <div className={`max-w-[75%] sm:max-w-[68%] ${isMine ? 'text-right' : 'text-left'}`}>
                          <div
                            className={`inline-block rounded-2xl px-3.5 py-2 text-left text-sm leading-relaxed shadow-[0_1px_3px_0_rgb(0_0_0/0.05)] ${
                              isMine
                                ? 'rounded-br-md bg-[#6366f1] text-white'
                                : 'rounded-bl-md bg-white text-[#111827] border border-[#e5e7eb]/60'
                            }`}
                          >
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                            <span
                              className={`mt-1 flex items-center justify-end gap-1 text-[11px] ${
                                isMine ? 'text-white/75' : 'text-[#6b7280]'
                              }`}
                            >
                              {formatTime(msg.createdAt)}
                              {isMine &&
                                (i === threadMessages.length - 1 ? (
                                  <>
                                    <CheckCheck className="h-3 w-3" />
                                    Sent
                                  </>
                                ) : (
                                  <Check className="h-3 w-3" />
                                ))}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Composer */}
              <div className="border-t border-[#e5e7eb] p-3 bg-white">
                <div className="flex items-end gap-2">
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendReply();
                      }
                    }}
                    rows={1}
                    placeholder="Type a reply..."
                    className="max-h-36 min-h-10 flex-1 resize-none rounded-lg border border-[#e5e7eb] bg-transparent px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#6366f1]"
                  />
                  <button
                    type="button"
                    onClick={handleSendReply}
                    disabled={!draft.trim() || isSending}
                    aria-label="Send message"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#6366f1] text-white hover:bg-[#4f46e5] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-[#6b7280]">
                  Press Enter to send · Shift+Enter for a new line
                </p>
              </div>
            </section>

            {/* Right: Ticket Details Sidebar */}
            <aside className="hidden w-72 shrink-0 flex-col overflow-y-auto border-l border-[#e5e7eb] bg-[#f9fafb]/50 md:flex">
              <div className="border-b border-[#e5e7eb] bg-white px-4 py-3">
                <h3 className="text-sm font-semibold text-[#111827]">Ticket Details</h3>
              </div>

              <div className="flex flex-col items-center gap-3 px-4 py-5 bg-white border-b border-[#e5e7eb]">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-base font-semibold text-white">
                  {activeTicket.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() || '')
                    .join('') || 'C'}
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-[#111827]">{activeTicket.name}</p>
                  <p className="text-xs text-[#6b7280] mt-0.5">{activeTicket.email}</p>
                </div>
                <div className="flex gap-2">
                  <a
                    href={`tel:${activeTicket.phone}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 text-xs font-medium text-[#374151] hover:bg-[#f3f4f6]"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    Call
                  </a>
                  <a
                    href={`mailto:${activeTicket.email}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 text-xs font-medium text-[#374151] hover:bg-[#f3f4f6]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </a>
                </div>
              </div>

              <div className="px-4 py-4 space-y-3.5 text-xs">
                <div>
                  <span className="text-[#6b7280]">Subject</span>
                  <p className="mt-0.5 font-medium text-[#111827] leading-snug">
                    {activeTicket.subject}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6b7280]">Ticket ID</span>
                  <span className="font-mono font-medium text-[#111827]">
                    {activeTicket.ticketId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6b7280]">Category</span>
                  <span className="rounded-full bg-[#6366f1]/10 px-2 py-0.5 font-medium text-[#6366f1]">
                    {activeTicket.category}
                  </span>
                </div>
                {activeTicket.bookingId && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#6b7280]">Booking</span>
                    <span className="font-mono font-medium text-[#111827]">
                      {activeTicket.bookingId}
                    </span>
                  </div>
                )}

                <div className="space-y-2.5 pt-3 border-t border-[#e5e7eb]">
                  <div>
                    <label className="text-xs font-medium text-[#6b7280] block mb-1">
                      Priority
                    </label>
                    <select
                      value={activeTicket.priority}
                      disabled={isUpdating}
                      onChange={(e) =>
                        handleUpdateField(activeTicket, {
                          priority: e.target.value as SupportTicket['priority'],
                        })
                      }
                      className="h-9 w-full rounded-lg border border-[#e5e7eb] bg-white px-2.5 text-xs font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#6366f1]"
                    >
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[#6b7280] block mb-1">
                      Status
                    </label>
                    <select
                      value={activeTicket.status}
                      disabled={isUpdating}
                      onChange={(e) =>
                        handleUpdateField(activeTicket, {
                          status: e.target.value as SupportTicket['status'],
                        })
                      }
                      className="h-9 w-full rounded-lg border border-[#e5e7eb] bg-white px-2.5 text-xs font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#6366f1]"
                    >
                      <option value="Open">Open</option>
                      <option value="In Review">In Review</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
