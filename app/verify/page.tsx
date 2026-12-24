"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/compressImage";
import VerifiedBadge from "@/components/VerifiedBadge";
import { Button, buttonVariants } from "@/components/mingle-ui";
import { PeopleError } from "@/components/people";

type RequestStatus = "pending" | "approved" | "rejected";

const cardClass =
  "rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-5 sm:p-6";

export default function VerifyPage() {
  const router = useRouter();
  const supabase = createClient();

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [lastStatus, setLastStatus] = useState<RequestStatus | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setLoadError(false);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/auth/login");
      return;
    }

    setUserId(user.id);

    const [{ data: profile, error: profileErr }, { data: requests, error: reqErr }] =
      await Promise.all([
        supabase.from("profiles").select("is_verified").eq("id", user.id).single(),
        supabase
          .from("verification_requests")
          .select("status, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1),
      ]);

    if (profileErr || reqErr) {
      console.error("Ошибка загрузки статуса верификации:", profileErr || reqErr);
      setLoadError(true);
      setIsLoading(false);
      return;
    }

    setIsVerified(!!profile?.is_verified);
    setLastStatus((requests?.[0]?.status as RequestStatus) || null);
    setIsLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      setError("Выберите фото (JPG или PNG).");
      return;
    }

    setError(null);
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const handleSubmit = async () => {
    if (!file || !userId) return;

    setIsSending(true);
    setError(null);

    try {
      const compressed = await compressImage(file, { maxSize: 1200 });
      const ext = compressed.name.split(".").pop() || "jpg";
      const path = userId + "/" + Date.now() + "." + ext;

      const { error: uploadError } = await supabase.storage
        .from("verifications")
        .upload(path, compressed);

      if (uploadError) throw uploadError;

      const { error: insertError } = await supabase
        .from("verification_requests")
        .insert({ user_id: userId, photo_path: path, status: "pending" });

      if (insertError) {
        // не оставляем лишний файл, если заявку не удалось создать
        await supabase.storage.from("verifications").remove([path]);
        throw insertError;
      }

      setFile(null);
      setPreview(null);
      await load();
    } catch (err: any) {
      console.error("Ошибка отправки заявки на проверку:", err);
      setError(
        "Не удалось отправить: " +
          (err?.message || "неизвестная ошибка") +
          (String(err?.message || "").includes("duplicate")
            ? " (заявка уже на рассмотрении)"
            : "")
      );
    }

    setIsSending(false);
  };

  const canSend = !isVerified && lastStatus !== "pending";

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 pb-8">
      <div>
        <Link
          href="/profile"
          className="mb-2 inline-flex items-center gap-1.5 text-[length:var(--mingle-text-13)] font-medium text-[color:var(--mingle-text-secondary)] transition-colors hover:text-[color:var(--mingle-text-primary)] motion-reduce:transition-none"
        >
          ← Назад в профиль
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[color:var(--mingle-text-primary)]">
          Подтверждение профиля
        </h1>
        <p className="mt-1 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
          Получите значок доверия рядом с вашим именем
        </p>
      </div>

      {isLoading ? (
        <div
          className="h-64 animate-pulse rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)]"
          aria-busy="true"
          aria-label="Загрузка статуса проверки"
        />
      ) : loadError ? (
        <PeopleError
          title="Не удалось загрузить статус проверки"
          onRetry={load}
        />
      ) : (
        <section className={cardClass + " space-y-5"}>
          {isVerified ? (
            <div className="flex flex-col items-center space-y-3 py-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-3xl">
                ✅
              </div>
              <h2 className="flex items-center justify-center gap-2 text-lg font-bold text-[color:var(--mingle-text-primary)]">
                Ваш профиль подтверждён <VerifiedBadge />
              </h2>
              <p className="max-w-sm text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
                Синий значок виден всем пользователям рядом с вашим именем.
              </p>
              <Link
                href="/profile"
                className={buttonVariants({ variant: "secondary", size: "sm" }) + " mt-2"}
              >
                Вернуться в профиль
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <h2 className="flex items-center gap-2 text-base font-semibold text-[color:var(--mingle-text-primary)]">
                  Получите значок <VerifiedBadge /> рядом с именем
                </h2>
                <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                  Проверенным профилям доверяют больше. Это занимает минуту.
                </p>
              </div>

              {lastStatus === "pending" && (
                <div
                  role="status"
                  className="rounded-[var(--mingle-radius-lg)] border border-amber-200 bg-amber-50 p-4 text-[length:var(--mingle-text-14)] text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  ⏳ Ваша заявка на рассмотрении. Мы пришлём уведомление, когда проверим фото.
                </div>
              )}

              {lastStatus === "rejected" && (
                <div
                  role="status"
                  className="rounded-[var(--mingle-radius-lg)] border border-rose-200 bg-rose-50 p-4 text-[length:var(--mingle-text-14)] text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  Прошлое фото не подошло. Попробуйте ещё раз по правилам ниже.
                </div>
              )}

              {canSend && (
                <div className="space-y-5">
                  <div className="rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] p-4">
                    <ol className="list-decimal space-y-2 pl-5 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-primary)]">
                      <li>Сделайте селфи при хорошем свете, лицо хорошо видно.</li>
                      <li>Покажите жест 👍 (большой палец вверх) рядом с лицом.</li>
                      <li>
                        Без очков, масок и фильтров. Это должен быть тот же человек, что на фото в профиле.
                      </li>
                    </ol>
                  </div>

                  <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                    🔒 Селфи видят только администраторы и только для проверки. Сразу после проверки фото удаляется.
                  </p>

                  {preview && (
                    <div className="overflow-hidden rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] sm:w-56">
                      <img
                        src={preview}
                        alt="Ваше селфи для проверки"
                        className="aspect-square w-full object-cover"
                      />
                    </div>
                  )}

                  {error && (
                    <p
                      role="alert"
                      className="rounded-[var(--mingle-radius-md)] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[length:var(--mingle-text-13)] font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                    >
                      {error}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <label
                      className={
                        buttonVariants({ variant: "secondary", size: "md" }) +
                        " cursor-pointer"
                      }
                    >
                      {preview ? "Выбрать другое" : "Выбрать фото"}
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        className="hidden"
                        onChange={handleSelect}
                      />
                    </label>

                    <Button
                      type="button"
                      size="md"
                      onClick={handleSubmit}
                      disabled={!file || isSending}
                    >
                      {isSending ? "Отправка…" : "Отправить на проверку"}
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}