"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ReportBlockMenu from "@/components/ReportBlockMenu";
import { fetchBlockedUserIds } from "@/lib/blocking";
import { PeopleView } from "@/components/people";
import { MatchesEmpty, formatMatchDate, isNewMatch } from "@/components/matches";

interface MatchProfile {
  matchId: string;
  userId: string;
  name: string;
  is_verified?: boolean;
  age?: number;
  city?: string;
  gender?: string;
  interests?: string[];
  avatar_url?: string;
  avatar?: string;
  createdAt: string | null;
}

const DEFAULT_MIN_AGE = 18;
const DEFAULT_MAX_AGE = 99;

export default function MatchesPage() {
  const router = useRouter();
  const supabase = createClient();

  const [matches, setMatches] = useState<MatchProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Только для интерфейса: показать «Не удалось загрузить» и кнопку «Повторить»
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedCity, setSelectedCity] = useState("Все");
  const [selectedGender, setSelectedGender] = useState("Все");
  const [selectedInterest, setSelectedInterest] = useState("Все");
  const [minAge, setMinAge] = useState(DEFAULT_MIN_AGE);
  const [maxAge, setMaxAge] = useState(DEFAULT_MAX_AGE);

  useEffect(() => {
    const loadMatches = async () => {
      setIsLoading(true);
      setLoadError(false);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/auth/login");
        return;
      }

      const { data: matchesData, error: matchesError } = await supabase
        .from("matches")
        .select("id, user1_id, user2_id, created_at")
        .or("user1_id.eq." + user.id + ",user2_id.eq." + user.id)
        .order("created_at", { ascending: false });

      if (matchesError) {
        console.error("Ошибка загрузки мэтчей:", matchesError);
        setLoadError(true);
        setIsLoading(false);
        return;
      }

      if (!matchesData || matchesData.length === 0) {
        setMatches([]);
        setIsLoading(false);
        return;
      }

      const otherIds = matchesData.map((m) =>
        m.user1_id === user.id ? m.user2_id : m.user1_id
      );

      const blockedIds = await fetchBlockedUserIds(supabase, user.id);

      // select("*") — берём все поля профиля, чтобы не сломать запрос,
      // если в таблице ещё нет колонок gender/interests
      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .in("id", otherIds);

      if (profilesError) {
        console.error("Ошибка загрузки профилей мэтчей:", profilesError);
        setLoadError(true);
        setIsLoading(false);
        return;
      }

      const merged = matchesData
        .map((m) => {
          const otherId = m.user1_id === user.id ? m.user2_id : m.user1_id;
          if (blockedIds.has(otherId)) return null;

          const profile = profilesData?.find((p: any) => p.id === otherId);
          if (!profile) return null;

          return {
            matchId: m.id,
            userId: otherId,
            name: profile.name,
            is_verified: !!profile.is_verified,
            age: profile.age,
            city: profile.city,
            gender: profile.gender || undefined,
            interests: Array.isArray(profile.interests)
              ? profile.interests.filter(Boolean)
              : [],
            avatar_url: profile.avatar_url,
            avatar: profile.avatar,
            createdAt: m.created_at,
          } as MatchProfile;
        })
        .filter(Boolean) as MatchProfile[];

      setMatches(merged);
      setIsLoading(false);
    };

    loadMatches();
  }, [reloadKey]);

  // Динамические списки фильтров на основе реально загруженных мэтчей
  const cityOptions = [
    "Все",
    ...Array.from(new Set(matches.map((m) => m.city).filter(Boolean) as string[])),
  ];
  const genderOptions = [
    "Все",
    ...Array.from(new Set(matches.map((m) => m.gender).filter(Boolean) as string[])),
  ];
  const interestOptions = [
    "Все",
    ...Array.from(new Set(matches.flatMap((m) => m.interests || []))),
  ];

  const resetFilters = () => {
    setSelectedCity("Все");
    setSelectedGender("Все");
    setSelectedInterest("Все");
    setMinAge(DEFAULT_MIN_AGE);
    setMaxAge(DEFAULT_MAX_AGE);
  };

  const filteredMatches = matches.filter((m) => {
    const cityMatch = selectedCity === "Все" || m.city === selectedCity;
    const genderMatch = selectedGender === "Все" || m.gender === selectedGender;
    const interestMatch =
      selectedInterest === "Все" || (m.interests || []).includes(selectedInterest);
    const ageMatch = !m.age || (m.age >= minAge && m.age <= maxAge);

    return cityMatch && genderMatch && interestMatch && ageMatch;
  });

  const filtersActive =
    selectedCity !== "Все" ||
    selectedGender !== "Все" ||
    selectedInterest !== "Все" ||
    minAge !== DEFAULT_MIN_AGE ||
    maxAge !== DEFAULT_MAX_AGE;

  return (
    <PeopleView
      title="Мэтчи"
      subtitle="Здесь те, кто лайкнул вас в ответ"
      errorTitle="Не удалось загрузить мэтчи"
      loadingLabel="Загружаем мэтчи…"
      countLabel="Мэтчей"
      state={isLoading ? "loading" : loadError ? "error" : "ready"}
      onRetry={() => setReloadKey((k) => k + 1)}
      onReset={resetFilters}
      hasActiveFilters={filtersActive}
      hideFilters={matches.length === 0}
      emptyNone={<MatchesEmpty />}
      filters={{
        cityOptions,
        selectedCity,
        onCityChange: setSelectedCity,
        genderOptions,
        selectedGender,
        onGenderChange: setSelectedGender,
        interestOptions,
        selectedInterest,
        onInterestChange: setSelectedInterest,
        minAge,
        maxAge,
        defaultMinAge: DEFAULT_MIN_AGE,
        defaultMaxAge: DEFAULT_MAX_AGE,
        onMinAgeInput: (raw) => setMinAge(Math.min(Number(raw) || DEFAULT_MIN_AGE, maxAge)),
        onMaxAgeInput: (raw) => setMaxAge(Math.max(Number(raw) || DEFAULT_MAX_AGE, minAge)),
        onReset: resetFilters,
        onResetAll: resetFilters,
        resultCount: filteredMatches.length,
      }}
      // id для карточки — id мэтча (как раньше key={match.matchId})
      people={filteredMatches.map((m) => ({ ...m, id: m.matchId }))}
      remaining={0}
      onShowMore={() => {}}
      getPhotoUrl={(m) => m.avatar_url || m.avatar || null}
      isOnline={() => false}
      getStatus={() => "matched"}
      isBusy={() => false}
      onChat={(m) => router.push("/messages?userId=" + m.userId)}
      getChatHref={(m) => "/messages?userId=" + m.userId}
      getCaption={(m) => formatMatchDate(m.createdAt)}
      getBadge={(m) => (isNewMatch(m.createdAt) ? "Новый" : undefined)}
      renderMenu={(m) => (
        <ReportBlockMenu
          targetUserId={m.userId}
          targetName={m.name}
          onBlocked={() =>
            setMatches((prev) => prev.filter((x) => x.matchId !== m.matchId))
          }
        />
      )}
    />
  );
}