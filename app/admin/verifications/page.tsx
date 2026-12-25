"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, buttonVariants } from "@/components/mingle-ui";

interface VerificationItem {
  id: string;
  user_id: string;
  photo_path: string | null;
  created_at: string;
  name: string;
  age?: number | null;
  city?: string | null;
  profilePhotos: string[];
  selfieUrl: string | null;
}

export default function AdminVerificationsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [items, setItems] = useState<VerificationItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/auth/login");
        return;
      }

      setMyId(user.id);

      const { data: me } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .single();

      if (!me?.is_admin) {
        setIsAdmin(false);
        setIsLoading(false);
        return;
      }

      setIsAdmin(true);

      const { data: requests, error } = await supabase
        .from("verification_requests")
        .select("id, user_id, photo_path, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Ошибка загрузки заявок:", error);
        setIsLoading(false);
        return;
      }

      const rows = requests || [];
      const userIds = Array.from(new Set(rows.map((r) => r.user_id)));

      const [{ data: profiles }, { data: photos }] = userIds.length
        ? await Promise.all([
            supabase
              .from("profiles")
              .select("id, name, age, city, avatar_url, avatar")
              .in("id", userIds),
            supabase.from("photos").select("profile_id, url").in("profile_id", userIds),
          ])
        : [{ data: [] as any[] }, { data: [] as any[] }];

      const enriched: VerificationItem[] = await Promise.all(
        rows.map(async (r) => {
          const profile = (profiles || []).find((p: any) => p.id === r.user_id);
          const extra = (photos || [])
            .filter((p: any) => p.profile_id === r.user_id)
            .map((p: any) => p.url);

          const profilePhotos = Array.from(
            new Set([profile?.avatar_url || profile?.avatar, ...extra].filter(Boolean))
          ).slice(0, 4) as string[];

          let selfieUrl: string | null = null;
          if (r.photo_path) {
            const { data: signed } = await supabase.storage
              .from("verifications")
              .createSignedUrl(r.photo_path, 600);
            selfieUrl = signed?.signedUrl || null;
          }

          return {
            id: r.id,
            user_id: r.user_id,
            photo_path: r.photo_path,
            created_at: r.created_at,
            name: profile?.name || "Без имени",
            age: profile?.age,
            city: profile?.city,
            profilePhotos,
            selfieUrl,
          };
        })
      );

      setItems(enriched);
      setIsLoading(false);
    };

    load();
  }, []);

  const handleDecision = async (item: VerificationItem, approve: boolean) => {
    if (!myId) return;

    setBusyId(item.id);

    if (approve) {
      const { data, error } = await supabase
        .from("profiles")
        .update({ is_verified: true })
        .eq("id", item.user_id)
        .select("id");

      if (error || !data || data.length === 0) {
        alert(
          "Не удалось выдать значок: " +
            (error?.message || "нет прав (RLS) — проверьте, что выполнен step9_verification.sql")
        );
        setBusyId(null);
        return;
      }
    }

    const { error: statusError } = await supabase
      .from("verification_requests")
      .update({
        status: approve ? "approved" : "rejected",
        reviewed_at: new Date().toISOString(),
        reviewed_by: myId,
        photo_path: null,
      })
      .eq("id", item.id);

    if (statusError) {
      alert("Не удалось обновить заявку: " + statusError.message);
      setBusyId(null);
      return;
    }

    // Селфи после проверки удаляем — оно больше не нужно
    if (item.photo_path) {
      await supabase.storage.from("verifications").remove([item.photo_path]);
    }

    setItems((prev) => prev.filter((x) => x.id !== item.id));
    setBusyId(null);
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4" aria-busy="true" aria-label="Загрузка заявок">
        <div className="h-9 w-52 animate-pulse rounded-[var(--mingle-radius-md)] bg-[color:var(--mingle-surface)]" />
        <div className="h-72 animate-pulse rounded-[var(--mingle-radius-xl)] bg-[color:var(--mingle-surface)]" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto flex w-full max-w-md items-center justify-center py-12">
        <div className="w-full space-y-4 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-8 text-center">
          <p className="text-base font-bold text-[color:var(--mingle-text-primary)]">
            Доступ только для администраторов
          </p>
          <Link href="/" className={buttonVariants({ variant: "secondary", size: "sm" })}>
            ← На главную
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[color:var(--mingle-text-primary)]">
            Проверка фото
          </h1>
          <p className="mt-1 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
            Сверка селфи с фотографиями профиля для выдачи значка верификации
          </p>
        </div>

        <Link href="/admin" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          ← В админку
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="space-y-2 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-12 text-center">
          <span className="block text-4xl">🎉</span>
          <p className="text-base font-bold text-[color:var(--mingle-text-primary)]">
            Новых заявок нет
          </p>
          <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
            Все отправленные селфи уже проверены.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="space-y-4 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-5 sm:p-6"
            >
              <div>
                <h2 className="text-base font-bold text-[color:var(--mingle-text-primary)]">
                  {item.name}
                  {item.age ? ", " + item.age : ""}
                </h2>
                <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                  {item.city ? item.city + " · " : ""}
                  заявка от{" "}
                  {new Date(item.created_at).toLocaleString("ru-RU", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--mingle-text-secondary)]">
                    Селфи с жестом 👍
                  </p>
                  {item.selfieUrl ? (
                    <img
                      src={item.selfieUrl}
                      alt="Селфи"
                      className="max-h-80 w-full rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] object-contain"
                    />
                  ) : (
                    <p className="text-[length:var(--mingle-text-13)] text-rose-600 dark:text-rose-400">
                      Не удалось загрузить фото
                    </p>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--mingle-text-secondary)]">
                    Фото из профиля
                  </p>
                  {item.profilePhotos.length === 0 ? (
                    <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                      В профиле нет фото
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {item.profilePhotos.map((url) => (
                        <img
                          key={url}
                          src={url}
                          alt=""
                          className="aspect-square w-full rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] object-cover"
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button
                  type="button"
                  size="md"
                  disabled={busyId === item.id}
                  onClick={() => handleDecision(item, true)}
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  ✓ Одобрить
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={busyId === item.id}
                  onClick={() => handleDecision(item, false)}
                >
                  Отклонить
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}