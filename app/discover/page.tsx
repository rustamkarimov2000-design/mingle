"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { fetchBlockedUserIds } from "@/lib/blocking";
import { ProfilePrompt } from "@/lib/prompts";
import VerifiedBadge from "@/components/VerifiedBadge";
import { Button, buttonVariants, Chip } from "@/components/mingle-ui";
import { motion, useMotionValue, useTransform, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

interface Candidate {
  id: string;
  name: string;
  is_verified?: boolean;
  age: number;
  city: string;
  gender: string | null;
  bio: string;
  avatar: string;
  photos: string[];
  interests: string[];
  prompts: ProfilePrompt[];
  distanceKm: number | null;
}

const CANDIDATES_PAGE_SIZE = 60;
const DEFAULT_MIN_AGE = 18;
const DEFAULT_MAX_AGE = 99;

export default function DiscoverPage() {
  const [selectedCity, setSelectedCity] = useState("Все");
  const [selectedInterest, setSelectedInterest] = useState("Все");
  const [selectedGender, setSelectedGender] = useState("Все");
  const [minAge, setMinAge] = useState(DEFAULT_MIN_AGE);
  const [maxAge, setMaxAge] = useState(DEFAULT_MAX_AGE);
  const [showFilters, setShowFilters] = useState(false);

  const [showMatchModal, setShowMatchModal] = useState(false);
  const [matchedUser, setMatchedUser] = useState<Candidate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [photoIndex, setPhotoIndex] = useState(0);

  const [myAvatar, setMyAvatar] = useState(
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150"
  );

  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    loadCandidates();
  }, []);

  // Анкеты подгружаются порциями по CANDIDATES_PAGE_SIZE, а не все сразу
  const sessionRef = useRef<{
    userId: string;
    likedIds: Set<string>;
    blockedIds: Set<string>;
    myLat: number | null;
    myLon: number | null;
  } | null>(null);
  const nextOffsetRef = useRef(0);
  const isFetchingRef = useRef(false);
  const [hasMoreCandidates, setHasMoreCandidates] = useState(false);
  const [pagesLoaded, setPagesLoaded] = useState(0);

  async function loadCandidates() {
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setIsLoading(false);
      return;
    }

    const { data: myProfile } = await supabase
      .from("profiles")
      .select("avatar, latitude, longitude")
      .eq("id", user.id)
      .single();

    if (myProfile?.avatar) {
      setMyAvatar(myProfile.avatar);
    }

    // Кого мы уже лайкнули и кого нельзя показывать (блокировки, баны)
    const [{ data: alreadyLiked }, blockedIds] = await Promise.all([
      supabase.from("likes").select("to_user_id").eq("from_user_id", user.id),
      fetchBlockedUserIds(supabase, user.id),
    ]);

    sessionRef.current = {
      userId: user.id,
      likedIds: new Set((alreadyLiked || []).map((l) => l.to_user_id)),
      blockedIds,
      myLat: myProfile?.latitude ?? null,
      myLon: myProfile?.longitude ?? null,
    };
    nextOffsetRef.current = 0;

    await loadMoreCandidates();
    setIsLoading(false);
  }

  async function loadMoreCandidates() {
    const session = sessionRef.current;
    if (!session || isFetchingRef.current) return;

    isFetchingRef.current = true;
    const supabase = createClient();

    try {
      const from = nextOffsetRef.current;

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .neq("id", session.userId)
        .order("last_seen", { ascending: false, nullsFirst: false })
        .order("id", { ascending: true })
        .range(from, from + CANDIDATES_PAGE_SIZE - 1);

      if (error) {
        console.error("Ошибка загрузки анкет:", error);
        setHasMoreCandidates(false);
        return;
      }

      const rows = data || [];
      nextOffsetRef.current = from + rows.length;
      setHasMoreCandidates(rows.length === CANDIDATES_PAGE_SIZE);

      const fresh = rows.filter(
        (p) => !session.likedIds.has(p.id) && !session.blockedIds.has(p.id)
      );

      const candidateIds = fresh.map((p) => p.id);

      const { data: allPhotos } = candidateIds.length
        ? await supabase
            .from("photos")
            .select("profile_id, url")
            .in("profile_id", candidateIds)
            .order("position", { ascending: true })
        : { data: [] as { profile_id: string; url: string }[] };

      const myLat = session.myLat;
      const myLon = session.myLon;

      const people: Candidate[] = fresh.map((profile) => {
        const mainPhoto =
          profile.avatar ||
          "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600";

        const extraPhotos =
          allPhotos?.filter((p) => p.profile_id === profile.id).map((p) => p.url) || [];

        const uniquePhotos = Array.from(new Set([mainPhoto, ...extraPhotos]));

        const distanceKm =
          myLat && myLon && profile.latitude && profile.longitude
            ? calculateDistance(myLat, myLon, profile.latitude, profile.longitude)
            : null;

        const interests = Array.isArray(profile.interests)
          ? profile.interests.filter(Boolean)
          : [];

        const prompts: ProfilePrompt[] = Array.isArray(profile.prompts)
          ? profile.prompts.filter((p: any) => p?.question && p?.answer)
          : [];

        return {
          id: profile.id,
          name: profile.name || "Без имени",
          is_verified: !!profile.is_verified,
          age: profile.age || 18,
          city: profile.city || "Не указан",
          gender: profile.gender || null,
          bio: profile.bio || "Пока ничего не рассказал о себе 😊",
          avatar: mainPhoto,
          photos: uniquePhotos,
          interests,
          prompts,
          distanceKm,
        };
      });

      setCandidates((prev) => {
        const known = new Set(prev.map((c) => c.id));
        return [...prev, ...people.filter((c) => !known.has(c.id))];
      });
    } catch (err) {
      console.error("Системная ошибка при загрузке анкет:", err);
      setHasMoreCandidates(false);
    } finally {
      isFetchingRef.current = false;
      setPagesLoaded((n) => n + 1);
    }
  }

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const likeOpacity = useTransform(x, [10, 100], [0, 1]);
  const dislikeOpacity = useTransform(x, [-10, -100], [0, 1]);

  // Динамические списки фильтров на основе реально загруженных анкет
  const cityOptions = [
    "Все",
    ...Array.from(new Set(candidates.map((c) => c.city).filter(Boolean))),
  ];
  const interestOptions = [
    "Все",
    ...Array.from(new Set(candidates.flatMap((c) => c.interests))),
  ];
  const genderOptions = [
    "Все",
    ...Array.from(new Set(candidates.map((c) => c.gender).filter(Boolean) as string[])),
  ];

  const hasActiveFilters =
    selectedCity !== "Все" ||
    selectedInterest !== "Все" ||
    selectedGender !== "Все" ||
    minAge !== DEFAULT_MIN_AGE ||
    maxAge !== DEFAULT_MAX_AGE;

  const resetFilters = () => {
    setSelectedCity("Все");
    setSelectedInterest("Все");
    setSelectedGender("Все");
    setMinAge(DEFAULT_MIN_AGE);
    setMaxAge(DEFAULT_MAX_AGE);
    setCurrentIndex(0);
    setPhotoIndex(0);
  };

  const filteredCandidates = candidates.filter((user) => {
    const cityMatch = selectedCity === "Все" || user.city === selectedCity;
    const interestMatch =
      selectedInterest === "Все" || user.interests.includes(selectedInterest);
    const genderMatch = selectedGender === "Все" || user.gender === selectedGender;
    const ageMatch = user.age >= minAge && user.age <= maxAge;
    return cityMatch && interestMatch && genderMatch && ageMatch;
  });

  const currentCandidate = filteredCandidates[currentIndex];

  // Когда в колоде остаётся мало анкет — подгружаем следующую порцию
  useEffect(() => {
    if (isLoading || !hasMoreCandidates) return;

    if (filteredCandidates.length - currentIndex <= 5) {
      loadMoreCandidates();
    }
  }, [isLoading, hasMoreCandidates, filteredCandidates.length, currentIndex, pagesLoaded]);

  useEffect(() => {
    setPhotoIndex(0);
  }, [currentCandidate?.id]);

  const triggerConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#E02868", "#FF85A1", "#FFD166", "#06D6A0"],
    });
  };

  const nextCandidate = () => {
    x.set(0);
    setPhotoIndex(0);
    setCurrentIndex((prev) => prev + 1);
  };

  const handleSwipe = async (direction: "like" | "dislike") => {
    if (!currentCandidate) return;

    if (direction === "dislike") {
      nextCandidate();
      return;
    }

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      nextCandidate();
      return;
    }

    // 1. Проверяем, лайкал ли нас этот кандидат РАНЕЕ (встречный лайк)
    const { data: reciprocalLike } = await supabase
      .from("likes")
      .select("id")
      .eq("from_user_id", currentCandidate.id)
      .eq("to_user_id", user.id)
      .maybeSingle();

    // 2. Отправляем наш лайк
    const { error: likeError } = await supabase.from("likes").insert({
      from_user_id: user.id,
      to_user_id: currentCandidate.id,
    });

    if (likeError) {
      console.error("Ошибка сохранения лайка:", likeError);
      nextCandidate();
      return;
    }

    // 3. Если был встречный лайк, создаем запись в matches
    if (reciprocalLike) {
      await supabase
        .from("matches")
        .insert([{ user1_id: user.id, user2_id: currentCandidate.id }])
        .select()
        .maybeSingle();

      triggerConfetti();
      setMatchedUser(currentCandidate);
      setShowMatchModal(true);
    } else {
      nextCandidate();
    }
  };

  const handleDragEnd = (_: any, info: any) => {
    if (info.offset.x > 120) {
      handleSwipe("like");
    } else if (info.offset.x < -120) {
      handleSwipe("dislike");
    }
  };

  const nextPhoto = () => {
    if (!currentCandidate) return;
    setPhotoIndex((prev) =>
      prev < currentCandidate.photos.length - 1 ? prev + 1 : prev
    );
  };

  const prevPhoto = () => {
    setPhotoIndex((prev) => (prev > 0 ? prev - 1 : prev));
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 pb-6">
      {/* Заголовок и кнопка фильтров */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[color:var(--mingle-text-primary)]">
            Знакомиться
          </h1>
          <p className="mt-1 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
            Свайпайте вправо, если человек понравился
          </p>
        </div>

        <Button
          variant={showFilters || hasActiveFilters ? "primary" : "secondary"}
          size="sm"
          onClick={() => setShowFilters((v) => !v)}
        >
          {showFilters ? "Скрыть фильтры" : hasActiveFilters ? "Фильтры •" : "Фильтры"}
        </Button>
      </div>

      {/* Панель фильтров (сворачиваемая для экономии места на мобильном) */}
      {showFilters && (
        <section className="space-y-4 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-text-primary)]">
              Фильтры поиска
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="cursor-pointer text-[length:var(--mingle-text-13)] font-medium text-[color:var(--mingle-accent)] hover:underline"
              >
                Сбросить
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                Город
              </span>
              <div className="flex flex-wrap gap-2">
                {cityOptions.map((city) => (
                  <Chip
                    key={city}
                    size="sm"
                    selected={selectedCity === city}
                    onClick={() => {
                      setSelectedCity(city);
                      setCurrentIndex(0);
                      setPhotoIndex(0);
                    }}
                  >
                    {city}
                  </Chip>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                Пол
              </span>
              <div className="flex flex-wrap gap-2">
                {genderOptions.length > 1 ? (
                  genderOptions.map((gender) => (
                    <Chip
                      key={gender}
                      size="sm"
                      selected={selectedGender === gender}
                      onClick={() => {
                        setSelectedGender(gender);
                        setCurrentIndex(0);
                        setPhotoIndex(0);
                      }}
                    >
                      {gender}
                    </Chip>
                  ))
                ) : (
                  <span className="text-[length:var(--mingle-text-13)] italic text-[color:var(--mingle-text-secondary)]">
                    Нет данных о поле в анкетах
                  </span>
                )}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                Возраст: {minAge}–{maxAge}
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={DEFAULT_MIN_AGE}
                  max={maxAge}
                  value={minAge}
                  onChange={(e) => {
                    const val = Math.min(Number(e.target.value) || DEFAULT_MIN_AGE, maxAge);
                    setMinAge(val);
                    setCurrentIndex(0);
                    setPhotoIndex(0);
                  }}
                  className="w-20 rounded-[var(--mingle-radius-md)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] px-3 py-1.5 text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-primary)] focus-visible:border-[color:var(--mingle-accent)] focus-visible:outline-none"
                />
                <span className="text-[color:var(--mingle-text-secondary)]">—</span>
                <input
                  type="number"
                  min={minAge}
                  max={DEFAULT_MAX_AGE}
                  value={maxAge}
                  onChange={(e) => {
                    const val = Math.max(Number(e.target.value) || DEFAULT_MAX_AGE, minAge);
                    setMaxAge(val);
                    setCurrentIndex(0);
                    setPhotoIndex(0);
                  }}
                  className="w-20 rounded-[var(--mingle-radius-md)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] px-3 py-1.5 text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-primary)] focus-visible:border-[color:var(--mingle-accent)] focus-visible:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                Интерес
              </span>
              <div className="flex flex-wrap gap-2">
                {interestOptions.length > 1 ? (
                  interestOptions.map((tag) => (
                    <Chip
                      key={tag}
                      size="sm"
                      selected={selectedInterest === tag}
                      onClick={() => {
                        setSelectedInterest(tag);
                        setCurrentIndex(0);
                        setPhotoIndex(0);
                      }}
                    >
                      {tag === "Все" ? tag : "#" + tag}
                    </Chip>
                  ))
                ) : (
                  <span className="text-[length:var(--mingle-text-13)] italic text-[color:var(--mingle-text-secondary)]">
                    Нет данных об интересах в анкетах
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Колода с карточкой анкеты */}
      <div className="relative mx-auto flex h-[480px] w-full max-w-md items-center justify-center sm:h-[560px]">
        {isLoading ? (
          <div
            className="h-full w-full animate-pulse rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)]"
            aria-busy="true"
            aria-label="Загрузка анкет"
          />
        ) : (
          <AnimatePresence>
            {currentCandidate ? (
              <motion.div
                key={currentCandidate.id}
                style={{ x, rotate }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={handleDragEnd}
                whileTap={{ cursor: "grabbing" }}
                className="absolute h-full w-full cursor-grab touch-none select-none overflow-hidden rounded-[var(--mingle-radius-xl)] bg-gray-900 shadow-xl"
              >
                <motion.div
                  style={{ opacity: likeOpacity }}
                  className="absolute left-6 top-8 z-20 rotate-[-15deg] rounded-2xl border-4 border-emerald-400 px-4 py-1 text-2xl font-black uppercase tracking-wider text-emerald-400 sm:text-3xl"
                >
                  LIKE
                </motion.div>

                <motion.div
                  style={{ opacity: dislikeOpacity }}
                  className="absolute right-6 top-8 z-20 rotate-[15deg] rounded-2xl border-4 border-red-500 px-4 py-1 text-2xl font-black uppercase tracking-wider text-red-500 sm:text-3xl"
                >
                  NOPE
                </motion.div>

                {currentCandidate.photos.length > 1 && (
                  <div className="pointer-events-none absolute left-3 right-3 top-3 z-20 flex gap-1.5">
                    {currentCandidate.photos.map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1 flex-1 rounded-full transition-all ${
                          idx === photoIndex ? "bg-white" : "bg-white/35"
                        }`}
                      />
                    ))}
                  </div>
                )}

                {currentCandidate.photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        prevPhoto();
                      }}
                      className="absolute left-0 top-0 z-10 h-2/3 w-1/2 cursor-pointer"
                      aria-label="Предыдущее фото"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        nextPhoto();
                      }}
                      className="absolute right-0 top-0 z-10 h-2/3 w-1/2 cursor-pointer"
                      aria-label="Следующее фото"
                    />
                  </>
                )}

                <img
                  src={currentCandidate.photos[photoIndex] || currentCandidate.avatar}
                  alt={currentCandidate.name}
                  className="pointer-events-none h-full w-full object-cover"
                />

                <div className="pointer-events-none absolute inset-0 flex flex-col justify-end space-y-3 bg-gradient-to-t from-black/90 via-black/30 to-transparent p-5 text-white sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-2xl font-bold">
                      <span>
                        {currentCandidate.name}, {currentCandidate.age}
                      </span>
                      {currentCandidate.is_verified && (
                        <VerifiedBadge className="h-5 w-5 text-xs" />
                      )}
                    </h3>
                    <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-md">
                      📍 {currentCandidate.city}
                      {currentCandidate.distanceKm !== null &&
                        ` · ${currentCandidate.distanceKm} км`}
                    </span>
                  </div>

                  <p className="line-clamp-2 text-[length:var(--mingle-text-13)] leading-relaxed text-gray-200">
                    {currentCandidate.bio}
                  </p>

                  {currentCandidate.interests.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {currentCandidate.interests.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-xl border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-medium"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {currentCandidate.prompts.length > 0 && (
                    <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-2.5 backdrop-blur-md">
                      <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wide text-pink-200">
                        {currentCandidate.prompts[0].question}
                      </p>
                      <p className="text-[length:var(--mingle-text-13)] font-semibold leading-snug">
                        {currentCandidate.prompts[0].answer}
                      </p>
                    </div>
                  )}

                  <div className="pointer-events-auto flex items-center justify-center gap-6 pt-3">
                    <button
                      type="button"
                      onClick={() => handleSwipe("dislike")}
                      aria-label="Пропустить"
                      className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-white/95 text-2xl text-red-500 shadow-lg transition hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none"
                    >
                      ✕
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwipe("like")}
                      aria-label="Нравится"
                      className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-full bg-[color:var(--mingle-accent)] text-3xl text-white shadow-lg transition hover:scale-105 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none"
                    >
                      ❤️
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="w-full space-y-4 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-10 text-center">
                <span className="block text-5xl">🎉</span>
                <h3 className="text-lg font-bold text-[color:var(--mingle-text-primary)]">
                  Анкеты закончились
                </h3>
                <p className="text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-secondary)]">
                  Попробуйте сбросить фильтры или зайти позже.
                </p>
                <Button size="md" onClick={resetFilters}>
                  Сбросить фильтры ↺
                </Button>
              </div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Модалка взаимного мэтча */}
      {showMatchModal && matchedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="w-full max-w-sm space-y-6 rounded-[var(--mingle-radius-xl)] border border-white/20 bg-gradient-to-b from-pink-600 to-purple-700 p-8 text-center text-white shadow-2xl">
            <div className="space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-widest text-pink-200">
                Это взаимно!
              </span>
              <h2 className="text-4xl font-black italic tracking-wider">
                IT'S A MATCH!
              </h2>
            </div>

            <div className="flex items-center justify-center -space-x-4 py-2">
              <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-white shadow-lg">
                <img src={myAvatar} alt="Вы" className="h-full w-full object-cover" />
              </div>
              <div className="z-10 h-20 w-20 overflow-hidden rounded-full border-4 border-white shadow-lg">
                <img
                  src={matchedUser.avatar}
                  alt={matchedUser.name}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <p className="text-[length:var(--mingle-text-14)] text-pink-100">
              Вы понравились друг другу с{" "}
              <span className="font-bold text-white">{matchedUser.name}</span>!
            </p>

            <div className="space-y-2.5">
              <Link
                href="/messages"
                className={
                  buttonVariants({ variant: "secondary", size: "md" }) +
                  " w-full bg-white text-pink-600 hover:bg-pink-50"
                }
              >
                Написать сообщение
              </Link>
              <button
                type="button"
                onClick={() => {
                  setShowMatchModal(false);
                  nextCandidate();
                }}
                className="w-full cursor-pointer rounded-[var(--mingle-radius-lg)] bg-white/20 py-2.5 text-[length:var(--mingle-text-14)] font-semibold text-white transition hover:bg-white/30"
              >
                Продолжить свайпать
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}