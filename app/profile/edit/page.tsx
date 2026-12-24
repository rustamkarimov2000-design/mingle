"use client";

import { useState, useEffect, ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PROMPT_QUESTIONS, ProfilePrompt } from "@/lib/prompts";
import { Button, buttonVariants, Icon } from "@/components/mingle-ui";
import { PeopleError } from "@/components/people";

interface Photo {
  id: string;
  url: string;
  position: number;
}

const ZODIAC_SIGNS = [
  "Овен",
  "Телец",
  "Близнецы",
  "Рак",
  "Лев",
  "Дева",
  "Весы",
  "Скорпион",
  "Стрелец",
  "Козерог",
  "Водолей",
  "Рыбы",
];

const DATING_GOALS = ["Свидания", "Дружба", "Общение", "Серьёзные отношения"];

const WORLDVIEWS = [
  "Не указано",
  "Православие",
  "Ислам",
  "Католицизм",
  "Иудаизм",
  "Буддизм",
  "Атеизм",
  "Агностицизм",
  "Другое",
];

const EDUCATION_LEVELS = [
  "Не указано",
  "Среднее",
  "Среднее специальное",
  "Незаконченное высшее",
  "Высшее",
  "Учёная степень",
];

const CHILDREN_OPTIONS = ["Не указано", "Нет", "Есть", "Хочу детей", "Не хочу детей"];
const HABIT_OPTIONS = ["Не указано", "Не употребляю", "Редко", "Нейтрально", "Часто"];
const GENDER_OPTIONS = ["Не указано", "Мужской", "Женский"];

const fieldClass =
  "w-full rounded-[var(--mingle-radius-md)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] px-3.5 py-2.5 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-primary)] placeholder:text-[color:var(--mingle-text-tertiary)] transition-colors focus-visible:outline-none focus-visible:border-[color:var(--mingle-accent)] focus-visible:ring-2 focus-visible:ring-[color:var(--mingle-accent)]/20 motion-reduce:transition-none";

const labelClass =
  "mb-1.5 block text-[length:var(--mingle-text-13)] font-medium text-[color:var(--mingle-text-secondary)]";

const cardClass =
  "rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-5 sm:p-6";

export default function EditProfilePage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [locationStatus, setLocationStatus] = useState<
    "idle" | "loading" | "done" | "error"
  >("idle");

  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const [profile, setProfile] = useState({
    id: "",
    name: "",
    age: "",
    bio: "",
    city: "",
    occupation: "",
    avatar_url: "",
    latitude: null as number | null,
    longitude: null as number | null,
    gender: "",
    dating_goal: "",
    worldview: "",
    zodiac_sign: "",
    height: "",
    education: "",
    children: "",
    languages: "",
    alcohol: "",
    smoking: "",
    interestsText: "",
  });

  const [prompts, setPrompts] = useState<ProfilePrompt[]>([
    { question: "", answer: "" },
    { question: "", answer: "" },
    { question: "", answer: "" },
  ]);

  const [photos, setPhotos] = useState<Photo[]>([]);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setLoadError(false);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/auth/login");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Ошибка при получении профиля:", error);
        setLoadError(true);
        setLoading(false);
        return;
      }

      if (data) {
        setProfile({
          id: user.id,
          name: data.name || "",
          age: data.age ? String(data.age) : "",
          bio: data.bio || "",
          city: data.city || "",
          occupation: data.occupation || "",
          avatar_url: data.avatar_url || data.avatar || "",
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          gender: data.gender || "",
          dating_goal: data.dating_goal || "",
          worldview: data.worldview || "",
          zodiac_sign: data.zodiac_sign || "",
          height: data.height ? String(data.height) : "",
          education: data.education || "",
          children: data.children || "",
          languages: Array.isArray(data.languages) ? data.languages.join(", ") : "",
          alcohol: data.alcohol || "",
          smoking: data.smoking || "",
          interestsText: Array.isArray(data.interests) ? data.interests.join(", ") : "",
        });

        const savedPrompts: ProfilePrompt[] = Array.isArray(data.prompts) ? data.prompts : [];
        const paddedPrompts: ProfilePrompt[] = [0, 1, 2].map(
          (i) => savedPrompts[i] || { question: "", answer: "" }
        );
        setPrompts(paddedPrompts);

        if (data.latitude != null && data.longitude != null) {
          setLocationStatus("done");
        }
      } else {
        setProfile((prev) => ({
          ...prev,
          id: user.id,
        }));
      }

      const { data: photosData } = await supabase
        .from("photos")
        .select("*")
        .eq("profile_id", user.id)
        .order("position", { ascending: true });

      setPhotos(photosData || []);
      setLoading(false);
    };

    fetchProfile();
  }, [router, supabase, reloadKey]);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setMessage({
        text: "Ваш браузер не поддерживает геолокацию",
        type: "error",
      });
      return;
    }

    setLocationStatus("loading");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setProfile((prev) => ({
          ...prev,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }));

        setLocationStatus("done");

        setMessage({
          text: "Местоположение определено! Не забудьте сохранить.",
          type: "success",
        });
      },
      () => {
        setLocationStatus("error");

        setMessage({
          text: "Не удалось определить местоположение. Разрешите доступ в браузере.",
          type: "error",
        });
      }
    );
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files ? e.target.files[0] : null;
    if (!file || !profile.id) return;

    try {
      setUploading(true);
      setMessage(null);

      const fileExt = file.name.split(".").pop();
      const filePath = profile.id + "/" + Math.random() + "." + fileExt;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(filePath);

      setProfile((prev) => ({ ...prev, avatar_url: publicUrl }));

      setMessage({
        text: "Фото загружено! Не забудьте сохранить.",
        type: "success",
      });
    } catch (err: any) {
      console.error("Ошибка загрузки фото:", err);
      const reason = err && err.message ? err.message : "Проверьте права бакета avatars";
      setMessage({ text: "Ошибка загрузки: " + reason, type: "error" });
    } finally {
      setUploading(false);
    }
  };

  const handleGalleryPhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files ? e.target.files[0] : null;
    if (!file || !profile.id) return;

    if (photos.length >= 5) {
      setMessage({ text: "Максимум 5 дополнительных фото", type: "error" });
      return;
    }

    try {
      setUploadingPhoto(true);
      setMessage(null);

      const fileExt = file.name.split(".").pop();
      const filePath = profile.id + "/" + Date.now() + "." + fileExt;

      const { error: uploadError } = await supabase.storage
        .from("photos")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("photos").getPublicUrl(filePath);

      const { data: newPhoto, error: insertError } = await supabase
        .from("photos")
        .insert({
          profile_id: profile.id,
          url: publicUrl,
          position: photos.length,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      setPhotos((prev) => [...prev, newPhoto]);
      setMessage({ text: "Фото добавлено в галерею!", type: "success" });
    } catch (err: any) {
      console.error("Ошибка загрузки фото в галерею:", err);
      const reason = err && err.message ? err.message : "Неизвестная ошибка";
      setMessage({ text: "Ошибка: " + reason, type: "error" });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    const { error } = await supabase.from("photos").delete().eq("id", photoId);
    if (error) {
      console.error("Ошибка удаления фото:", error);
      return;
    }
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const languagesArray = profile.languages
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const interestsArray = profile.interestsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const filledPrompts = prompts.filter(
      (p) => p.question.trim() && p.answer.trim()
    );

    const updates = {
      id: profile.id,
      name: profile.name,
      age: profile.age ? Number(profile.age) : null,
      bio: profile.bio,
      city: profile.city,
      occupation: profile.occupation,
      avatar_url: profile.avatar_url,
      avatar: profile.avatar_url,
      latitude: profile.latitude,
      longitude: profile.longitude,
      gender: profile.gender || null,
      dating_goal: profile.dating_goal || null,
      worldview: profile.worldview || null,
      zodiac_sign: profile.zodiac_sign || null,
      height: profile.height ? Number(profile.height) : null,
      education: profile.education || null,
      children: profile.children || null,
      languages: languagesArray,
      alcohol: profile.alcohol || null,
      smoking: profile.smoking || null,
      interests: interestsArray,
      prompts: filledPrompts,
    };

    const { error } = await supabase
      .from("profiles")
      .upsert(updates, { onConflict: "id" });

    if (error) {
      console.error("Ошибка сохранения профиля:", error);
      setMessage({
        text: "Ошибка при сохранении: " + error.message,
        type: "error",
      });
      setSaving(false);
      return;
    }

    setMessage({
      text: "Профиль сохранен! Возвращаемся...",
      type: "success",
    });

    setTimeout(() => {
      router.push("/profile");
    }, 1000);
  };

  const initials = (profile.name || "M").trim().slice(0, 2).toUpperCase();

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-5" aria-busy="true" aria-label="Загрузка редактирования">
        <div className="h-8 w-48 animate-pulse rounded-[var(--mingle-radius-md)] bg-[color:var(--mingle-surface)]" />
        <div className="h-44 animate-pulse rounded-[var(--mingle-radius-xl)] bg-[color:var(--mingle-surface)]" />
        <div className="h-80 animate-pulse rounded-[var(--mingle-radius-xl)] bg-[color:var(--mingle-surface)]" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <PeopleError
          title="Не удалось загрузить профиль"
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 pb-8">
      {/* Заголовок */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/profile"
            className="mb-2 inline-flex items-center gap-1.5 text-[length:var(--mingle-text-13)] font-medium text-[color:var(--mingle-text-secondary)] transition-colors hover:text-[color:var(--mingle-text-primary)]"
          >
            ← Назад в профиль
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-[color:var(--mingle-text-primary)]">
            Редактирование профиля
          </h1>
          <p className="mt-1 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
            Обновите фото, анкету и ответы на вопросы
          </p>
        </div>
      </div>

      {/* Сообщение о статусе */}
      {message && (
        <div
          role="status"
          className={
            "rounded-[var(--mingle-radius-lg)] border px-4 py-3 text-[length:var(--mingle-text-14)] font-medium " +
            (message.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300")
          }
        >
          {message.text}
        </div>
      )}

      {/* Секция 1: Фотографии */}
      <section className={cardClass + " space-y-5"}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)]">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.name || "Аватар"}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-pink-500/15 to-purple-500/15 text-2xl font-bold text-[color:var(--mingle-text-primary)]">
                {initials}
              </div>
            )}
            {uploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-xs font-semibold text-white">
                Загрузка…
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-[color:var(--mingle-text-primary)]">
              Главное фото
            </h2>
            <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
              Показывается первым в ленте знакомств и карточках
            </p>
            <label
              className={
                buttonVariants({ variant: "secondary", size: "sm" }) +
                " cursor-pointer"
              }
            >
              {uploading ? "Загружаем…" : "Изменить главное фото"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarUpload}
                disabled={uploading}
              />
            </label>
          </div>
        </div>

        <div className="border-t border-[color:var(--mingle-border)] pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-text-primary)]">
              Дополнительные фото ({photos.length}/5)
            </h3>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="group relative aspect-square overflow-hidden rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)]"
              >
                <img
                  src={photo.url}
                  alt="Фото профиля"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleDeletePhoto(photo.id)}
                  aria-label="Удалить фото"
                  className="absolute right-1.5 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/65 text-xs font-bold text-white transition hover:bg-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  ✕
                </button>
              </div>
            ))}

            {photos.length < 5 && (
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-[var(--mingle-radius-lg)] border-2 border-dashed border-[color:var(--mingle-border-strong)] bg-[color:var(--mingle-background)] text-[color:var(--mingle-text-secondary)] transition hover:border-[color:var(--mingle-accent)] hover:text-[color:var(--mingle-accent)]">
                <span className="text-2xl leading-none">
                  {uploadingPhoto ? "…" : "+"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleGalleryPhotoUpload}
                  disabled={uploadingPhoto}
                />
              </label>
            )}
          </div>
        </div>
      </section>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Секция 2: Основная информация */}
        <section className={cardClass + " space-y-4"}>
          <h2 className="text-base font-semibold text-[color:var(--mingle-text-primary)]">
            Основная информация
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="edit-name">
                Имя
              </label>
              <input
                id="edit-name"
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                placeholder="Ваше имя"
                className={fieldClass}
                required
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-gender">
                Пол
              </label>
              <select
                id="edit-gender"
                value={profile.gender}
                onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                className={fieldClass}
              >
                {GENDER_OPTIONS.map((opt) => (
                  <option key={opt} value={opt === "Не указано" ? "" : opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-age">
                Возраст
              </label>
              <input
                id="edit-age"
                type="number"
                value={profile.age}
                onChange={(e) => setProfile({ ...profile, age: e.target.value })}
                placeholder="Лет"
                min={18}
                max={100}
                className={fieldClass}
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-height">
                Рост, см
              </label>
              <input
                id="edit-height"
                type="number"
                value={profile.height}
                onChange={(e) => setProfile({ ...profile, height: e.target.value })}
                placeholder="Например, 170"
                min={100}
                max={250}
                className={fieldClass}
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-goal">
                Я здесь для
              </label>
              <select
                id="edit-goal"
                value={profile.dating_goal}
                onChange={(e) => setProfile({ ...profile, dating_goal: e.target.value })}
                className={fieldClass}
              >
                <option value="">Не указано</option>
                {DATING_GOALS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-city">
                Город
              </label>
              <input
                id="edit-city"
                type="text"
                value={profile.city}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                placeholder="Например, Челябинск"
                className={fieldClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="edit-occupation">
                Сфера работы
              </label>
              <input
                id="edit-occupation"
                type="text"
                value={profile.occupation}
                onChange={(e) => setProfile({ ...profile, occupation: e.target.value })}
                placeholder="Например, IT, дизайн, медицина…"
                className={fieldClass}
              />
            </div>
          </div>

          <div>
            <span className={labelClass}>Местоположение</span>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleDetectLocation}
                disabled={locationStatus === "loading"}
              >
                {locationStatus === "loading"
                  ? "Определяем…"
                  : locationStatus === "done"
                  ? "Местоположение обновлено (готово)"
                  : "Определить моё местоположение"}
              </Button>
              <span className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                Нужно, чтобы показывать расстояние до других людей
              </span>
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="edit-bio">
              О себе
            </label>
            <textarea
              id="edit-bio"
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              placeholder="Расскажите о себе…"
              rows={3}
              className={fieldClass + " resize-none"}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="edit-interests">
              Интересы (через запятую)
            </label>
            <input
              id="edit-interests"
              type="text"
              value={profile.interestsText}
              onChange={(e) => setProfile({ ...profile, interestsText: e.target.value })}
              placeholder="Например: Кофе, ИТ, Настолки"
              className={fieldClass}
            />
          </div>
        </section>

        {/* Секция 3: Подробнее о вас */}
        <section className={cardClass + " space-y-4"}>
          <h2 className="text-base font-semibold text-[color:var(--mingle-text-primary)]">
            Подробнее о вас
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="edit-worldview">
                Мировоззрение
              </label>
              <select
                id="edit-worldview"
                value={profile.worldview}
                onChange={(e) => setProfile({ ...profile, worldview: e.target.value })}
                className={fieldClass}
              >
                {WORLDVIEWS.map((opt) => (
                  <option key={opt} value={opt === "Не указано" ? "" : opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-zodiac">
                Знак зодиака
              </label>
              <select
                id="edit-zodiac"
                value={profile.zodiac_sign}
                onChange={(e) => setProfile({ ...profile, zodiac_sign: e.target.value })}
                className={fieldClass}
              >
                <option value="">Не указано</option>
                {ZODIAC_SIGNS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-education">
                Образование
              </label>
              <select
                id="edit-education"
                value={profile.education}
                onChange={(e) => setProfile({ ...profile, education: e.target.value })}
                className={fieldClass}
              >
                {EDUCATION_LEVELS.map((opt) => (
                  <option key={opt} value={opt === "Не указано" ? "" : opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-children">
                Дети
              </label>
              <select
                id="edit-children"
                value={profile.children}
                onChange={(e) => setProfile({ ...profile, children: e.target.value })}
                className={fieldClass}
              >
                {CHILDREN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt === "Не указано" ? "" : opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-alcohol">
                Алкоголь
              </label>
              <select
                id="edit-alcohol"
                value={profile.alcohol}
                onChange={(e) => setProfile({ ...profile, alcohol: e.target.value })}
                className={fieldClass}
              >
                {HABIT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt === "Не указано" ? "" : opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-smoking">
                Курение
              </label>
              <select
                id="edit-smoking"
                value={profile.smoking}
                onChange={(e) => setProfile({ ...profile, smoking: e.target.value })}
                className={fieldClass}
              >
                {HABIT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt === "Не указано" ? "" : opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="edit-languages">
                Языки (через запятую)
              </label>
              <input
                id="edit-languages"
                type="text"
                value={profile.languages}
                onChange={(e) => setProfile({ ...profile, languages: e.target.value })}
                placeholder="Например: Русский, Английский"
                className={fieldClass}
              />
            </div>
          </div>
        </section>

        {/* Секция 4: Prompts */}
        <section className={cardClass + " space-y-4"}>
          <div>
            <h2 className="text-base font-semibold text-[color:var(--mingle-text-primary)]">
              Prompts
            </h2>
            <p className="mt-1 text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
              Выберите до 3 вопросов и коротко ответьте — это увидят вместо голого «О себе», и людям будет проще написать вам первыми.
            </p>
          </div>

          <div className="space-y-3">
            {prompts.map((prompt, idx) => {
              const usedElsewhere = prompts
                .filter((_, i) => i !== idx)
                .map((p) => p.question);

              return (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] p-4"
                >
                  <label className={labelClass} htmlFor={`edit-prompt-${idx}`}>
                    Вопрос {idx + 1}
                  </label>
                  <select
                    id={`edit-prompt-${idx}`}
                    value={prompt.question}
                    onChange={(e) => {
                      const next = [...prompts];
                      next[idx] = { ...next[idx], question: e.target.value };
                      setPrompts(next);
                    }}
                    className={fieldClass}
                  >
                    <option value="">Не выбрано</option>
                    {PROMPT_QUESTIONS.filter((q) => !usedElsewhere.includes(q)).map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>

                  {prompt.question && (
                    <div className="space-y-1">
                      <textarea
                        value={prompt.answer}
                        onChange={(e) => {
                          const next = [...prompts];
                          next[idx] = { ...next[idx], answer: e.target.value };
                          setPrompts(next);
                        }}
                        placeholder="Ваш ответ…"
                        rows={2}
                        maxLength={150}
                        className={fieldClass + " resize-none"}
                      />
                      <p className="text-right text-[11px] text-[color:var(--mingle-text-secondary)]">
                        {prompt.answer.length}/150
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Действия */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href="/profile"
            className={buttonVariants({ variant: "secondary", size: "md" })}
          >
            Отмена
          </Link>
          <Button type="submit" size="md" disabled={saving}>
            <Icon name="edit" size={18} />
            {saving ? "Сохранение…" : "Сохранить профиль"}
          </Button>
        </div>
      </form>
    </div>
  );
}