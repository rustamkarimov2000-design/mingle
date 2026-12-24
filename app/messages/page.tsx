"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import IcebreakerButton from "@/components/IcebreakerButton";
import VerifiedBadge from "@/components/VerifiedBadge";
import { Button, buttonVariants } from "@/components/mingle-ui";

interface Profile {
  id: string;
  name: string;
  avatar_url?: string;
  avatar?: string;
  last_seen?: string;
  is_verified?: boolean;
}

interface MatchInfo {
  profile: Profile;
  matchId: string;
  conversationId: string;
  unreadCount: number;
  isNew: boolean;
}

interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  is_read: boolean;
}

export default function MessagesPage() {
  const router = useRouter();
  const supabase = createClient();

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchInfo[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<MatchInfo | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoadingMatches, setIsLoadingMatches] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const getAvatar = (p?: Profile) => p?.avatar_url || p?.avatar || null;

  const getInitials = (name?: string) =>
    (name || "M").trim().slice(0, 2).toUpperCase();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Presence: кто прямо сейчас находится на странице сообщений
  useEffect(() => {
    if (!currentUserId) return;

    const channel = supabase.channel("online-users");

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const activeIds = Object.values(state)
          .flat()
          .map((p: any) => p.user_id);
        setOnlineUserIds(activeIds);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            user_id: currentUserId,
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId]);

  // Heartbeat: периодически обновляем last_seen, пока страница открыта
  useEffect(() => {
    if (!currentUserId) return;

    const updateLastSeen = async () => {
      await supabase
        .from("profiles")
        .update({ last_seen: new Date().toISOString() })
        .eq("id", currentUserId);
    };

    updateLastSeen();

    // Раз в 2 минуты и только когда вкладка видна — так меньше записей в базу
    const intervalId = setInterval(() => {
      if (!document.hidden) updateLastSeen();
    }, 120000);

    const handleBeforeUnload = () => {
      updateLastSeen();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      updateLastSeen();
    };
  }, [currentUserId]);

  const loadMatchesWithCounts = async (currentId: string) => {
    const { data: matches1 } = await supabase
      .from("matches")
      .select("id, user2_id")
      .eq("user1_id", currentId);

    const { data: matches2 } = await supabase
      .from("matches")
      .select("id, user1_id")
      .eq("user2_id", currentId);

    const matchRows = [
      ...(matches1 || []).map((m) => ({ matchId: m.id, otherUserId: m.user2_id })),
      ...(matches2 || []).map((m) => ({ matchId: m.id, otherUserId: m.user1_id })),
    ];

    if (matchRows.length === 0) {
      setMatches([]);
      return [];
    }

    const matchIds = matchRows.map((m) => m.matchId);
    const otherUserIds = matchRows.map((m) => m.otherUserId);

    const { data: conversations } = await supabase
      .from("conversations")
      .select("id, match_id")
      .in("match_id", matchIds);

    const { data: profiles } = await supabase
      .from("profiles")
      .select("*")
      .in("id", otherUserIds);

    const conversationIds = conversations?.map((c) => c.id) || [];

    const { data: unreadMessages } = await supabase
      .from("messages")
      .select("conversation_id, sender_id, is_read")
      .in(
        "conversation_id",
        conversationIds.length > 0
          ? conversationIds
          : ["00000000-0000-0000-0000-000000000000"]
      );

    const combined: MatchInfo[] = matchRows
      .map((row) => {
        const conversation = conversations?.find((c) => c.match_id === row.matchId);
        const profile = profiles?.find((p) => p.id === row.otherUserId);

        if (!conversation || !profile) return null;

        const msgsInConv =
          unreadMessages?.filter((m) => m.conversation_id === conversation.id) || [];
        const unreadCount = msgsInConv.filter(
          (m) => !m.is_read && m.sender_id !== currentId
        ).length;
        const isNew = msgsInConv.length === 0;

        return {
          profile,
          matchId: row.matchId,
          conversationId: conversation.id,
          unreadCount,
          isNew,
        };
      })
      .filter((m): m is MatchInfo => m !== null);

    setMatches(combined);
    return combined;
  };

  useEffect(() => {
    const init = async () => {
      setIsLoadingMatches(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/auth/login");
        return;
      }

      setCurrentUserId(user.id);
      const combined = await loadMatchesWithCounts(user.id);

      if (combined && combined.length > 0) {
        setSelectedMatch(combined[0]);
      }

      setIsLoadingMatches(false);
    };

    init();
  }, []);

  // Обновляем профиль выбранного собеседника каждые 60с (свежий last_seen)
  useEffect(() => {
    if (!selectedMatch) return;

    const refreshSelectedProfile = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", selectedMatch.profile.id)
        .single();

      if (data) {
        setSelectedMatch((prev) => (prev ? { ...prev, profile: data } : prev));
        setMatches((prev) =>
          prev.map((m) =>
            m.matchId === selectedMatch.matchId ? { ...m, profile: data } : m
          )
        );
      }
    };

    const intervalId = setInterval(() => {
      if (!document.hidden) refreshSelectedProfile();
    }, 60000);

    return () => clearInterval(intervalId);
  }, [selectedMatch?.matchId]);

  const markAsRead = async (conversationId: string, currentId: string) => {
    await supabase
      .from("messages")
      .update({ is_read: true })
      .eq("conversation_id", conversationId)
      .eq("is_read", false)
      .neq("sender_id", currentId);

    setMatches((prev) =>
      prev.map((m) =>
        m.conversationId === conversationId ? { ...m, unreadCount: 0, isNew: false } : m
      )
    );

    setMessages((prev) =>
      prev.map((m) => (m.sender_id !== currentId ? { ...m, is_read: true } : m))
    );
  };

  const handleSelectMatch = (match: MatchInfo) => {
    setSelectedMatch(match);
    if (currentUserId && match.unreadCount > 0) {
      markAsRead(match.conversationId, currentUserId);
    }
  };

  useEffect(() => {
    if (!currentUserId || !selectedMatch) return;

    const conversationId = selectedMatch.conversationId;

    const loadMessages = async () => {
      setIsLoadingMessages(true);
      setSendError(null);

      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Ошибка при загрузке сообщений:", error);
      } else {
        setMessages(data || []);
      }

      setIsLoadingMessages(false);

      if (selectedMatch.unreadCount > 0) {
        markAsRead(conversationId, currentUserId);
      }
    };

    loadMessages();

    const channel = supabase
      .channel(`chat_${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });

          if (newMsg.sender_id !== currentUserId) {
            markAsRead(conversationId, currentUserId);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const updatedMsg = payload.new as Message;
          setMessages((prev) =>
            prev.map((m) => (m.id === updatedMsg.id ? updatedMsg : m))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId, selectedMatch?.conversationId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError(null);

    if (!newMessage.trim() || !currentUserId || !selectedMatch) return;

    const textToSend = newMessage.trim();
    setNewMessage("");

    const tempId = Math.random().toString();
    const tempMsg: Message = {
      id: tempId,
      conversation_id: selectedMatch.conversationId,
      sender_id: currentUserId,
      content: textToSend,
      created_at: new Date().toISOString(),
      is_read: false,
    };

    setMessages((prev) => [...prev, tempMsg]);

    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: selectedMatch.conversationId,
        sender_id: currentUserId,
        content: textToSend,
      })
      .select()
      .single();

    if (error) {
      console.error("Ошибка отправки сообщения:", error);
      setSendError(`Ошибка: ${error.message}`);
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    } else if (data) {
      setMessages((prev) => prev.map((m) => (m.id === tempId ? data : m)));

      setMatches((prev) =>
        prev.map((m) =>
          m.conversationId === selectedMatch.conversationId ? { ...m, isNew: false } : m
        )
      );
    }
  };

  const formatLastSeen = (dateString?: string) => {
    if (!dateString) return "Был(а) недавно";
    const date = new Date(dateString);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);

    if (diffMinutes < 5) return "Был(а) только что";
    if (diffMinutes < 60) return `Был(а) ${diffMinutes} мин. назад`;
    if (diffMinutes < 60 * 24) {
      return `Был(а) в ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    }
    return `Был(а) ${date.toLocaleDateString([], { day: "2-digit", month: "2-digit" })}`;
  };

  const isSelectedUserOnline = selectedMatch
    ? onlineUserIds.includes(selectedMatch.profile.id)
    : false;

  const renderAvatar = (profile: Profile, sizeClass: string, textClass: string) => {
    const src = getAvatar(profile);
    if (src) {
      return (
        <img
          src={src}
          alt={profile.name || "Анкета"}
          className={sizeClass + " rounded-full object-cover"}
        />
      );
    }
    return (
      <div
        className={
          sizeClass +
          " flex items-center justify-center rounded-full bg-gradient-to-br from-pink-500/20 to-purple-500/20 font-bold text-[color:var(--mingle-text-primary)] " +
          textClass
        }
      >
        {getInitials(profile.name)}
      </div>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[color:var(--mingle-text-primary)]">
          Сообщения
        </h1>
        <p className="mt-1 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
          Ваши диалоги с взаимными мэтчами
        </p>
      </div>

      <div className="flex min-h-[600px] flex-col overflow-hidden rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] lg:grid lg:grid-cols-12">
        {/* Список мэтчей (сверху на мобильных, слева на десктопе) */}
        <aside className="border-b border-[color:var(--mingle-border)] p-4 lg:col-span-4 lg:border-b-0 lg:border-r">
          <h2 className="mb-3 text-[length:var(--mingle-text-13)] font-semibold text-[color:var(--mingle-text-secondary)]">
            Взаимные мэтчи ({matches.length})
          </h2>

          {isLoadingMatches ? (
            <div className="space-y-3" aria-busy="true" aria-label="Загрузка мэтчей">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-[var(--mingle-radius-lg)] bg-[color:var(--mingle-background)]"
                />
              ))}
            </div>
          ) : matches.length === 0 ? (
            <div className="space-y-3 rounded-[var(--mingle-radius-lg)] border border-dashed border-[color:var(--mingle-border-strong)] p-5 text-center">
              <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                Пока нет мэтчей. Начните знакомиться, чтобы открыть первый чат.
              </p>
              <Link
                href="/discover"
                className={buttonVariants({ size: "sm" })}
              >
                Знакомиться
              </Link>
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-1 lg:flex-col lg:gap-1.5 lg:overflow-x-visible lg:pb-0">
              {matches.map((match) => {
                const isSelected = selectedMatch?.matchId === match.matchId;
                const isOnline = onlineUserIds.includes(match.profile.id);

                return (
                  <button
                    key={match.matchId}
                    type="button"
                    onClick={() => handleSelectMatch(match)}
                    className={
                      "flex shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-[var(--mingle-radius-lg)] p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-accent)] motion-reduce:transition-none lg:w-full lg:flex-row lg:gap-3 lg:p-2.5 lg:text-left " +
                      (isSelected
                        ? "bg-pink-500/10 text-[color:var(--mingle-text-primary)]"
                        : "hover:bg-[color:var(--mingle-background)] text-[color:var(--mingle-text-secondary)]")
                    }
                  >
                    <div className="relative shrink-0">
                      <div
                        className={
                          "rounded-full p-0.5 transition " +
                          (isSelected ? "ring-2 ring-[color:var(--mingle-accent)]" : "")
                        }
                      >
                        {renderAvatar(match.profile, "h-12 w-12", "text-sm")}
                      </div>

                      {isOnline && (
                        <span
                          title="В сети"
                          className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-[color:var(--mingle-surface)] bg-emerald-500"
                        />
                      )}

                      {match.unreadCount > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-[color:var(--mingle-surface)] bg-[color:var(--mingle-accent)] px-1 text-[10px] font-bold text-white">
                          {match.unreadCount > 9 ? "9+" : match.unreadCount}
                        </span>
                      )}

                      {match.isNew && match.unreadCount === 0 && (
                        <span
                          title="Новый мэтч"
                          className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-[color:var(--mingle-surface)] bg-emerald-500"
                        />
                      )}
                    </div>

                    <div className="min-w-0 lg:flex-1">
                      <div className="flex items-center gap-1">
                        <span
                          className={
                            "max-w-[76px] truncate text-[length:var(--mingle-text-13)] lg:max-w-none lg:text-[length:var(--mingle-text-14)] " +
                            (isSelected
                              ? "font-semibold text-[color:var(--mingle-text-primary)]"
                              : "font-medium text-[color:var(--mingle-text-primary)]")
                          }
                        >
                          {match.profile.name || "Анкета"}
                        </span>
                        {match.profile.is_verified && (
                          <VerifiedBadge className="hidden lg:inline-flex" />
                        )}
                      </div>
                      <p className="hidden truncate text-xs text-[color:var(--mingle-text-secondary)] lg:block">
                        {isOnline
                          ? "В сети"
                          : match.isNew
                          ? "Новый мэтч"
                          : formatLastSeen(match.profile.last_seen)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Область чата */}
        <section className="flex flex-1 flex-col overflow-hidden lg:col-span-8">
          {!selectedMatch ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
              Выберите мэтч, чтобы открыть переписку
            </div>
          ) : (
            <>
              {/* Шапка чата */}
              <div className="flex items-center justify-between gap-3 border-b border-[color:var(--mingle-border)] px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative shrink-0">
                    {renderAvatar(selectedMatch.profile, "h-10 w-10", "text-xs")}
                    <span
                      className={
                        "absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[color:var(--mingle-surface)] " +
                        (isSelectedUserOnline ? "bg-emerald-500" : "bg-gray-300 dark:bg-gray-600")
                      }
                    />
                  </div>

                  <div className="min-w-0">
                    <h3 className="flex items-center gap-1.5 truncate text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-text-primary)]">
                      {selectedMatch.profile.name}
                      {selectedMatch.profile.is_verified && <VerifiedBadge />}
                    </h3>
                    <span
                      className={
                        "text-xs font-medium " +
                        (isSelectedUserOnline
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-[color:var(--mingle-text-secondary)]")
                      }
                    >
                      {isSelectedUserOnline
                        ? "● В сети"
                        : formatLastSeen(selectedMatch.profile.last_seen)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Лента сообщений */}
              <div className="flex-1 space-y-3.5 overflow-y-auto bg-[color:var(--mingle-background)]/60 p-4 sm:p-6">
                {sendError && (
                  <div
                    role="alert"
                    className="rounded-[var(--mingle-radius-md)] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-center text-[length:var(--mingle-text-13)] font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    {sendError}
                  </div>
                )}

                {isLoadingMessages ? (
                  <div className="space-y-3 py-4" aria-busy="true">
                    <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-[color:var(--mingle-surface)]" />
                    <div className="ml-auto h-10 w-1/2 animate-pulse rounded-2xl bg-[color:var(--mingle-surface)]" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-16 text-center text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
                    Начните диалог первым 👋
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.sender_id === currentUserId;
                    return (
                      <div
                        key={msg.id}
                        className={"flex flex-col " + (isMe ? "items-end" : "items-start")}
                      >
                        <div
                          className={
                            "max-w-[80%] rounded-2xl px-4 py-2.5 text-[length:var(--mingle-text-14)] leading-relaxed sm:max-w-[70%] " +
                            (isMe
                              ? "rounded-br-sm bg-gradient-to-r from-pink-500 to-rose-500 text-white"
                              : "rounded-bl-sm border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] text-[color:var(--mingle-text-primary)]")
                          }
                        >
                          {msg.content}
                        </div>

                        <div className="mt-1 flex items-center gap-1 px-1 text-[11px] text-[color:var(--mingle-text-secondary)]">
                          <span>
                            {new Date(msg.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {isMe && (
                            <span className="font-bold">
                              {msg.is_read ? (
                                <span className="text-[color:var(--mingle-accent)]" title="Прочитано">
                                  ✓✓
                                </span>
                              ) : (
                                <span className="opacity-50" title="Отправлено">
                                  ✓
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Icebreaker */}
              <div className="border-t border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] px-4 pt-3">
                <IcebreakerButton
                  key={selectedMatch.profile.id}
                  targetUserId={selectedMatch.profile.id}
                  onPick={(text) => setNewMessage(text)}
                  recentMessages={messages.slice(-8).map((m) => ({
                    mine: m.sender_id === currentUserId,
                    text: m.content,
                  }))}
                />
              </div>

              {/* Ввод сообщения */}
              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-2.5 bg-[color:var(--mingle-surface)] p-4 pt-2"
              >
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder={`Сообщение для ${selectedMatch.profile.name}…`}
                  className="flex-1 rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] px-4 py-2.5 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-primary)] placeholder:text-[color:var(--mingle-text-secondary)] focus-visible:border-[color:var(--mingle-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-accent)]/20"
                />
                <Button type="submit" size="md" disabled={!newMessage.trim()}>
                  Отправить
                </Button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}