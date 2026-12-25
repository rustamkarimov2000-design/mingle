"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, buttonVariants, Chip } from "@/components/mingle-ui";

interface Report {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
  reporterName: string;
  reportedName: string;
  reportedAvatar?: string;
}

type FilterTab = "pending" | "actioned" | "dismissed" | "all";

export default function AdminReportsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [filter, setFilter] = useState<FilterTab>("pending");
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

      const { data: myProfile } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .single();

      if (!myProfile?.is_admin) {
        setIsAdmin(false);
        setIsLoading(false);
        return;
      }

      setIsAdmin(true);

      const { data: reportsData, error } = await supabase
        .from("reports")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Ошибка загрузки жалоб:", error);
        setIsLoading(false);
        return;
      }

      const userIds = Array.from(
        new Set(
          (reportsData || []).flatMap((r) => [r.reporter_id, r.reported_user_id])
        )
      );

      const { data: profilesData } = userIds.length
        ? await supabase
            .from("profiles")
            .select("id, name, avatar_url, avatar")
            .in("id", userIds)
        : { data: [] as any[] };

      const profilesMap = new Map((profilesData || []).map((p: any) => [p.id, p]));

      const enriched: Report[] = (reportsData || []).map((r) => ({
        ...r,
        reporterName: profilesMap.get(r.reporter_id)?.name || "Пользователь",
        reportedName: profilesMap.get(r.reported_user_id)?.name || "Пользователь",
        reportedAvatar:
          profilesMap.get(r.reported_user_id)?.avatar_url ||
          profilesMap.get(r.reported_user_id)?.avatar,
      }));

      setReports(enriched);
      setIsLoading(false);
    };

    load();
  }, []);

  const handleBan = async (report: Report) => {
    if (
      !confirm(
        "Забанить " +
          report.reportedName +
          "? Пользователь исчезнет из ленты, поиска, мэтчей и лайков у всех."
      )
    ) {
      return;
    }

    setBusyId(report.id);

    const { error: banError } = await supabase
      .from("profiles")
      .update({ is_banned: true })
      .eq("id", report.reported_user_id);

    if (banError) {
      console.error("Ошибка бана:", banError);
      alert("Не удалось забанить: " + banError.message);
      setBusyId(null);
      return;
    }

    const { error: statusError } = await supabase
      .from("reports")
      .update({ status: "actioned" })
      .eq("id", report.id);

    if (statusError) {
      console.error("Ошибка обновления статуса жалобы:", statusError);
    }

    setReports((prev) =>
      prev.map((r) => (r.id === report.id ? { ...r, status: "actioned" } : r))
    );

    setBusyId(null);
  };

  const handleDismiss = async (report: Report) => {
    setBusyId(report.id);

    const { error } = await supabase
      .from("reports")
      .update({ status: "dismissed" })
      .eq("id", report.id);

    setBusyId(null);

    if (error) {
      console.error("Ошибка отклонения жалобы:", error);
      alert("Не удалось отклонить: " + error.message);
      return;
    }

    setReports((prev) =>
      prev.map((r) => (r.id === report.id ? { ...r, status: "dismissed" } : r))
    );
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4" aria-busy="true" aria-label="Загрузка жалоб">
        <div className="h-9 w-48 animate-pulse rounded-[var(--mingle-radius-md)] bg-[color:var(--mingle-surface)]" />
        <div className="h-44 animate-pulse rounded-[var(--mingle-radius-xl)] bg-[color:var(--mingle-surface)]" />
      </div>
    );
  }

  if (isAdmin === false) {
    return (
      <div className="mx-auto flex w-full max-w-md items-center justify-center py-12">
        <div className="w-full space-y-4 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-8 text-center">
          <span className="block text-4xl">🔒</span>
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

  const filteredReports =
    filter === "all" ? reports : reports.filter((r) => r.status === filter);

  const tabs: { key: FilterTab; label: string }[] = [
    { key: "pending", label: "В ожидании" },
    { key: "actioned", label: "Забанены" },
    { key: "dismissed", label: "Отклонены" },
    { key: "all", label: "Все" },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[color:var(--mingle-text-primary)]">
            Жалобы
          </h1>
          <p className="mt-1 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
            Обращения пользователей и блокировка нарушителей
          </p>
        </div>

        <Link href="/admin" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          ← В админку
        </Link>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <Chip
            key={tab.key}
            size="sm"
            selected={filter === tab.key}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
            {tab.key !== "all" && (
              <span className="ml-1 opacity-70">
                ({reports.filter((r) => r.status === tab.key).length})
              </span>
            )}
          </Chip>
        ))}
      </div>

      {filteredReports.length === 0 ? (
        <div className="rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-10 text-center text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
          Жалоб в этой категории нет
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReports.map((report) => {
            const isBusy = busyId === report.id;

            return (
              <article
                key={report.id}
                className="space-y-3 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-pink-500/15 to-purple-500/15 text-xs font-bold uppercase text-[color:var(--mingle-text-primary)]">
                      {report.reportedAvatar ? (
                        <img
                          src={report.reportedAvatar}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        report.reportedName.slice(0, 2)
                      )}
                    </div>

                    <div>
                      <p className="text-[length:var(--mingle-text-14)] font-bold text-[color:var(--mingle-text-primary)]">
                        На: {report.reportedName}
                      </p>
                      <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                        От: {report.reporterName} ·{" "}
                        {new Date(report.created_at).toLocaleDateString("ru-RU", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      report.status === "pending"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        : report.status === "actioned"
                        ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                        : "bg-[color:var(--mingle-background)] text-[color:var(--mingle-text-secondary)]"
                    }`}
                  >
                    {report.status === "pending"
                      ? "Ожидает"
                      : report.status === "actioned"
                      ? "Забанен"
                      : "Отклонена"}
                  </span>
                </div>

                <div className="space-y-1 rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] p-3.5">
                  <p className="text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-text-primary)]">
                    {report.reason}
                  </p>
                  {report.details && (
                    <p className="whitespace-pre-wrap text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                      {report.details}
                    </p>
                  )}
                </div>

                {report.status === "pending" && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      disabled={isBusy}
                      onClick={() => handleDismiss(report)}
                      className="flex-1"
                    >
                      Отклонить
                    </Button>
                    <Button
                      type="button"
                      size="md"
                      disabled={isBusy}
                      onClick={() => handleBan(report)}
                      className="flex-1 bg-rose-600 text-white hover:bg-rose-700"
                    >
                      {isBusy ? "…" : "Забанить пользователя"}
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}