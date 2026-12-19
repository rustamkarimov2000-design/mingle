"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { fetchBlockedUserIds } from "@/lib/blocking";
import { Avatar, Badge, Button, Card, Chip, EmptyState, Icon, Input, Modal, Spinner, Textarea } from "@/components/mingle-ui";

interface Attendee {
  user_id: string;
  name: string;
  avatar?: string;
}

interface EventItem {
  id: string;
  creator_id: string;
  title: string;
  description: string | null;
  category: string | null;
  city: string;
  location: string | null;
  event_date: string;
  image_url: string | null;
  creatorName: string;
  attendees: Attendee[];
}

const CATEGORIES: { value: string; label: string; emoji: string }[] = [
  { value: "party", label: "Вечеринка", emoji: "🎉" },
  { value: "sport", label: "Спорт", emoji: "⚽" },
  { value: "board_games", label: "Настолки", emoji: "🎲" },
  { value: "walk", label: "Прогулка", emoji: "🚶" },
  { value: "cafe", label: "Кафе / бар", emoji: "☕" },
  { value: "concert", label: "Концерт", emoji: "🎵" },
  { value: "other", label: "Другое", emoji: "✨" },
];

function categoryEmoji(value: string | null) {
  return CATEGORIES.find((c) => c.value === value)?.emoji || "✨";
}

function categoryLabel(value: string | null) {
  return CATEGORIES.find((c) => c.value === value)?.label || "Другое";
}

function formatEventDate(dateStr: string) {
  const d = new Date(dateStr);
  return (
    d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }) +
    " · " +
    d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })
  );
}

export default function EventsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [userId, setUserId] = useState<string | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cityFilter, setCityFilter] = useState("Все");
  const [busyEventId, setBusyEventId] = useState<string | null>(null);
  const [detailEventId, setDetailEventId] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "party",
    city: "",
    location: "",
    date: "",
    time: "",
  });

  const loadEvents = async () => {
    setIsLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/auth/login");
      return;
    }

    setUserId(user.id);

    const blockedIds = await fetchBlockedUserIds(supabase, user.id);

    const { data: eventsData, error } = await supabase
      .from("events")
      .select("*")
      .gte("event_date", new Date().toISOString())
      .order("event_date", { ascending: true });

    if (error) {
      console.error("Ошибка загрузки событий:", error);
      setIsLoading(false);
      return;
    }

    const visibleEvents = (eventsData || []).filter(
      (e) => !blockedIds.has(e.creator_id)
    );

    if (visibleEvents.length === 0) {
      setEvents([]);
      setIsLoading(false);
      return;
    }

    const eventIds = visibleEvents.map((e) => e.id);
    const creatorIds = Array.from(new Set(visibleEvents.map((e) => e.creator_id)));

    const [attendeesRes, creatorsRes] = await Promise.all([
      supabase.from("event_attendees").select("event_id, user_id").in("event_id", eventIds),
      supabase.from("profiles").select("id, name").in("id", creatorIds),
    ]);

    const attendeesData = attendeesRes.data || [];
    const creatorsMap = new Map((creatorsRes.data || []).map((p: any) => [p.id, p.name]));

    const attendeeUserIds = Array.from(
      new Set(attendeesData.map((a) => a.user_id).filter((id) => !blockedIds.has(id)))
    );

    const { data: attendeeProfiles } = attendeeUserIds.length
      ? await supabase.from("profiles").select("id, name, avatar_url, avatar").in("id", attendeeUserIds)
      : { data: [] as any[] };

    const attendeeProfileMap = new Map((attendeeProfiles || []).map((p: any) => [p.id, p]));

    const enriched: EventItem[] = visibleEvents.map((e) => {
      const eventAttendees = attendeesData
        .filter((a) => a.event_id === e.id && !blockedIds.has(a.user_id))
        .map((a) => {
          const p = attendeeProfileMap.get(a.user_id);
          return {
            user_id: a.user_id,
            name: p?.name || "Пользователь",
            avatar: p?.avatar_url || p?.avatar,
          };
        });

      return {
        ...e,
        creatorName: creatorsMap.get(e.creator_id) || "Пользователь",
        attendees: eventAttendees,
      };
    });

    setEvents(enriched);
    setIsLoading(false);
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const cityOptions = [
    "Все",
    ...Array.from(new Set(events.map((e) => e.city).filter(Boolean))),
  ];

  const filteredEvents =
    cityFilter === "Все" ? events : events.filter((e) => e.city === cityFilter);

  const handleJoinToggle = async (event: EventItem) => {
    if (!userId) return;

    const isJoined = event.attendees.some((a) => a.user_id === userId);
    setBusyEventId(event.id);

    if (isJoined) {
      const { error } = await supabase
        .from("event_attendees")
        .delete()
        .eq("event_id", event.id)
        .eq("user_id", userId);

      if (error) {
        console.error("Ошибка выхода из события:", error);
        alert("Не удалось отменить участие: " + error.message);
        setBusyEventId(null);
        return;
      }

      setEvents((prev) =>
        prev.map((e) =>
          e.id === event.id
            ? { ...e, attendees: e.attendees.filter((a) => a.user_id !== userId) }
            : e
        )
      );
    } else {
      const { error } = await supabase.from("event_attendees").insert({
        event_id: event.id,
        user_id: userId,
      });

      if (error) {
        console.error("Ошибка присоединения к событию:", error);
        alert("Не удалось присоединиться: " + error.message);
        setBusyEventId(null);
        return;
      }

      const { data: myProfile } = await supabase
        .from("profiles")
        .select("name, avatar_url, avatar")
        .eq("id", userId)
        .single();

      setEvents((prev) =>
        prev.map((e) =>
          e.id === event.id
            ? {
                ...e,
                attendees: [
                  ...e.attendees,
                  {
                    user_id: userId,
                    name: myProfile?.name || "Пользователь",
                    avatar: myProfile?.avatar_url || myProfile?.avatar,
                  },
                ],
              }
            : e
        )
      );
    }

    setBusyEventId(null);
  };

  const handleDeleteEvent = async (event: EventItem) => {
    if (!userId || event.creator_id !== userId) return;

    if (
      !confirm(
        "Удалить событие «" +
          event.title +
          "»? Все участники потеряют запись, отменить это нельзя."
      )
    ) {
      return;
    }

    setBusyEventId(event.id);

    const { data, error } = await supabase
      .from("events")
      .delete()
      .eq("id", event.id)
      .select();

    setBusyEventId(null);

    if (error) {
      console.error("Ошибка удаления события:", error);
      alert("Не удалось удалить событие: " + error.message);
      return;
    }

    if (!data || data.length === 0) {
      alert("Событие не удалено — вероятно, нет DELETE-политики (RLS).");
      return;
    }

    setEvents((prev) => prev.filter((e) => e.id !== event.id));
    setDetailEventId(null);
  };

  const handleCreateEvent = async () => {
    if (!userId || !form.title.trim() || !form.city.trim() || !form.date || !form.time) {
      alert("Заполните название, город, дату и время");
      return;
    }

    setIsCreating(true);

    const eventDateTime = new Date(form.date + "T" + form.time + ":00").toISOString();

    const { data, error } = await supabase
      .from("events")
      .insert({
        creator_id: userId,
        title: form.title.trim(),
        description: form.description.trim() || null,
        category: form.category,
        city: form.city.trim(),
        location: form.location.trim() || null,
        event_date: eventDateTime,
      })
      .select()
      .single();

    if (error) {
      console.error("Ошибка создания события:", error);
      alert("Не удалось создать событие: " + error.message);
      setIsCreating(false);
      return;
    }

    // Создатель автоматически участвует в своём событии
    await supabase.from("event_attendees").insert({
      event_id: data.id,
      user_id: userId,
    });

    setIsCreating(false);
    setShowCreateModal(false);
    setForm({
      title: "",
      description: "",
      category: "party",
      city: "",
      location: "",
      date: "",
      time: "",
    });

    await loadEvents();
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
        <Spinner size="lg" label="Загрузка событий" />
        Загрузка событий...
      </div>
    );
  }

  const detailEvent = detailEventId ? events.find((e) => e.id === detailEventId) : null;
  const detailJoined = detailEvent ? detailEvent.attendees.some((a) => a.user_id === userId) : false;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[length:var(--mingle-text-24)] font-extrabold leading-tight">События рядом</h1>
        <Button size="sm" onClick={() => setShowCreateModal(true)} leftIcon={<Icon name="plus" size={18} />}>
          Создать
        </Button>
      </div>

      <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1">
        {cityOptions.map((city) => (
          <Chip key={city} selected={cityFilter === city} onClick={() => setCityFilter(city)}>
            📍 {city}
          </Chip>
        ))}
      </div>

      {filteredEvents.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon="🗓️"
            title="Пока нет предстоящих событий"
            description="Будьте первым, кто организует встречу!"
            action={
              <Button variant="soft" onClick={() => setShowCreateModal(true)}>
                Создать событие
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {filteredEvents.map((event) => {
            const isJoined = userId ? event.attendees.some((a) => a.user_id === userId) : false;
            const isBusy = busyEventId === event.id;
            const isOwn = event.creator_id === userId;

            return (
              <Card
                key={event.id}
                as="article"
                interactive
                className="flex cursor-pointer flex-col gap-3"
                onClick={() => setDetailEventId(event.id)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="text-3xl" aria-hidden="true">
                      {categoryEmoji(event.category)}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[length:var(--mingle-text-16)] font-bold leading-tight">
                        <button
                          type="button"
                          onClick={() => setDetailEventId(event.id)}
                          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-focus-ring)] rounded-[var(--mingle-radius-xs)]"
                        >
                          {event.title}
                        </button>
                      </h3>
                      <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-muted)]">
                        {categoryLabel(event.category)}
                      </p>
                    </div>
                  </div>

                  {isOwn && (
                    <div className="flex shrink-0 items-center gap-1">
                      <Badge variant="primary">Ваше</Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Удалить событие"
                        title="Удалить событие"
                        disabled={isBusy}
                        className="text-[color:var(--mingle-danger)]"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteEvent(event);
                        }}
                      >
                        <Icon name="trash" size={20} />
                      </Button>
                    </div>
                  )}
                </div>

                <ul className="space-y-1.5 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
                  <li className="flex items-center gap-2">
                    <Icon name="calendar" size={16} className="shrink-0" />
                    {formatEventDate(event.event_date)}
                  </li>
                  <li className="flex items-center gap-2">
                    <Icon name="pin" size={16} className="shrink-0" />
                    <span className="min-w-0">
                      {event.city}
                      {event.location ? " · " + event.location : ""}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Icon name="profile" size={16} className="shrink-0" />
                    Организатор: {event.creatorName}
                  </li>
                </ul>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--mingle-border)] pt-3">
                  <div className="flex items-center">
                    <div className="flex -space-x-2">
                      {event.attendees.slice(0, 4).map((a) => (
                        <Avatar
                          key={a.user_id}
                          src={a.avatar}
                          name={a.name}
                          size="sm"
                          className="ring-2 ring-[color:var(--mingle-surface)] rounded-full"
                        />
                      ))}
                    </div>
                    <span className="pl-3 text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-muted)]">
                      {event.attendees.length} участник(ов)
                    </span>
                  </div>

                  <Button
                    size="sm"
                    variant={isJoined ? "secondary" : "primary"}
                    loading={isBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleJoinToggle(event);
                    }}
                  >
                    {isJoined ? "Не пойду" : "Присоединиться"}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ДЕТАЛИ СОБЫТИЯ */}
      <Modal
        open={!!detailEvent}
        onClose={() => setDetailEventId(null)}
        title={detailEvent?.title ?? ""}
        description={detailEvent ? categoryEmoji(detailEvent.category) + " " + categoryLabel(detailEvent.category) : undefined}
        footer={
          detailEvent && (
            <>
              {detailEvent.creator_id === userId && (
                <Button
                  variant="danger"
                  loading={busyEventId === detailEvent.id}
                  onClick={() => handleDeleteEvent(detailEvent)}
                  leftIcon={<Icon name="trash" size={18} />}
                >
                  Удалить событие
                </Button>
              )}
              <Button
                variant={detailJoined ? "secondary" : "primary"}
                loading={busyEventId === detailEvent.id}
                onClick={() => handleJoinToggle(detailEvent)}
              >
                {detailJoined ? "Отменить участие" : "Присоединиться"}
              </Button>
            </>
          )
        }
      >
        {detailEvent && (
          <div className="space-y-5 pb-3">
            <ul className="space-y-2 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
              <li className="flex items-center gap-2">
                <Icon name="calendar" size={16} className="shrink-0" />
                {formatEventDate(detailEvent.event_date)}
              </li>
              <li className="flex items-center gap-2">
                <Icon name="pin" size={16} className="shrink-0" />
                <span className="min-w-0">
                  {detailEvent.city}
                  {detailEvent.location ? " · " + detailEvent.location : ""}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Icon name="profile" size={16} className="shrink-0" />
                Организатор: {detailEvent.creatorName}
              </li>
            </ul>

            {detailEvent.description && (
              <section>
                <h4 className="mb-1.5 text-[length:var(--mingle-text-12)] font-bold uppercase tracking-wider text-[color:var(--mingle-text-muted)]">
                  Описание
                </h4>
                <p className="whitespace-pre-wrap text-[length:var(--mingle-text-15)] leading-relaxed text-[color:var(--mingle-text-primary)]">
                  {detailEvent.description}
                </p>
              </section>
            )}

            <section>
              <h4 className="mb-2 text-[length:var(--mingle-text-12)] font-bold uppercase tracking-wider text-[color:var(--mingle-text-muted)]">
                Участники ({detailEvent.attendees.length})
              </h4>
              {detailEvent.attendees.length === 0 ? (
                <p className="text-[length:var(--mingle-text-14)] italic text-[color:var(--mingle-text-muted)]">
                  Пока никто не записался
                </p>
              ) : (
                <ul className="space-y-2">
                  {detailEvent.attendees.map((a) => (
                    <li key={a.user_id} className="flex items-center gap-3">
                      <Avatar src={a.avatar} name={a.name} size="sm" />
                      <span className="text-[length:var(--mingle-text-15)] font-medium">{a.name}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </Modal>

      {/* СОЗДАНИЕ СОБЫТИЯ */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Новое событие"
        footer={
          <Button fullWidth loading={isCreating} onClick={handleCreateEvent}>
            {isCreating ? "Создание..." : "Создать событие"}
          </Button>
        }
      >
        <div className="space-y-4 pb-3">
          <Input
            label="Название"
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Например, Настолки в кафе"
            data-autofocus
          />

          <fieldset>
            <legend className="mb-1.5 text-[length:var(--mingle-text-14)] font-medium">Категория</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <Chip
                  key={cat.value}
                  size="sm"
                  selected={form.category === cat.value}
                  onClick={() => setForm({ ...form, category: cat.value })}
                >
                  {cat.emoji} {cat.label}
                </Chip>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
            <Input
              label="Город"
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="Челябинск"
            />
            <Input
              label="Место"
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Кафе «Central»"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
            <Input
              label="Дата"
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <Input
              label="Время"
              type="time"
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
            />
          </div>

          <Textarea
            label="Описание (необязательно)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Расскажите подробнее, что будет на встрече..."
            rows={3}
          />
        </div>
      </Modal>
    </div>
  );
}