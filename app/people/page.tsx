"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ReportBlockMenu from "@/components/ReportBlockMenu";
import { fetchBlockedUserIds } from "@/lib/blocking";
import { PeopleView } from "@/components/people";

interface Person {
  id: string;
  name: string;
  is_verified?: boolean;
  age?: number;
  city?: string;
  gender?: string;
  interests?: string[];
  bio?: string;
  avatar_url?: string;
  avatar?: string;
  last_seen?: string;
}

type RelationStatus = "none" | "liked" | "matched";

const DEFAULT_MIN_AGE = 18;
const DEFAULT_MAX_AGE = 99;

const PEOPLE_LIMIT = 500;
const PEOPLE_PAGE_SIZE = 24;

export default function PeoplePage() {
  const router = useRouter();
  const supabase = createClient();

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [relations, setRelations] = useState<Record<string, RelationStatus>>({});
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  // Сколько анкет показано сейчас; остальные подгружаются кнопкой «Показать ещё»
  const [visibleCount, setVisibleCount] = useState(PEOPLE_PAGE_SIZE);
  const [busyId, setBusyId] = useState<string | null>(null);
  // Только для интерфейса: показать «Не удалось загрузить» и кнопку «Повторить»
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedCity, setSelectedCity] = useState("Все");
  const [selectedGender, setSelectedGender] = useState("Все");
  const [selectedInterest, setSelectedInterest] = useState("Все");
  const [minAge, setMinAge] = useState(DEFAULT_MIN_AGE);
  const [maxAge, setMaxAge] = useState(DEFAULT_MAX_AGE);

  // Если у человека нет фото, карточка сама рисует заглушку с инициалами
  const getAvatar = (p: Person) => p.avatar_url || p.avatar || null;

  const isOnline = (lastSeen?: string) => {
    if (!lastSeen) return false;
    const diffMinutes = (Date.now() - new Date(lastSeen).getTime()) / 60000;
    return diffMinutes < 5;
  };

  useEffect(() => {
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

      setCurrentUserId(user.id);

      const blockedIds = await fetchBlockedUserIds(supabase, user.id);

      // Берём только нужные поля и не больше PEOPLE_LIMIT анкет —
      // сначала самые недавно активные
      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select(
          "id, name, is_verified, age, city, gender, interests, bio, avatar_url, avatar, last_seen"
        )
        .neq("id", user.id)
        .order("last_seen", { ascending: false, nullsFirst: false })
        .limit(PEOPLE_LIMIT);

      if (profilesError) {
        console.error("Ошибка загрузки людей:", profilesError);
        setLoadError(true);
        setIsLoading(false);
        return;
      }

      const normalized: Person[] = (profilesData || [])
        .filter((p: any) => !blockedIds.has(p.id))
        .map((p: any) => ({
          id: p.id,
          name: p.name,
          is_verified: !!p.is_verified,
          age: p.age,
          city: p.city,
          gender: p.gender || undefined,
          interests: Array.isArray(p.interests) ? p.interests.filter(Boolean) : [],
          bio: p.bio,
          avatar_url: p.avatar_url,
          avatar: p.avatar,
          last_seen: p.last_seen,
        }));

      setPeople(normalized);

      const [matches1Res, matches2Res, likesRes] = await Promise.all([
        supabase.from("matches").select("user2_id").eq("user1_id", user.id),
        supabase.from("matches").select("user1_id").eq("user2_id", user.id),
        supabase.from("likes").select("to_user_id").eq("from_user_id", user.id),
      ]);

      const matchedIds = new Set<string>([
        ...(matches1Res.data || []).map((m) => m.user2_id),
        ...(matches2Res.data || []).map((m) => m.user1_id),
      ]);

      const likedIds = new Set<string>(
        (likesRes.data || []).map((l) => l.to_user_id)
      );

      const relationMap: Record<string, RelationStatus> = {};
      normalized.forEach((p) => {
        if (matchedIds.has(p.id)) {
          relationMap[p.id] = "matched";
        } else if (likedIds.has(p.id)) {
          relationMap[p.id] = "liked";
        } else {
          relationMap[p.id] = "none";
        }
      });

      setRelations(relationMap);
      setIsLoading(false);
    };

    load();
  }, [reloadKey]);

  const handleLike = async (person: Person) => {
    if (!currentUserId) return;
    setBusyId(person.id);

    const { error } = await supabase.from("likes").insert({
      from_user_id: currentUserId,
      to_user_id: person.id,
    });

    if (error) {
      console.error("Ошибка отправки лайка:", error);
      setBusyId(null);
      return;
    }

    const { data: theyLikedMe } = await supabase
      .from("likes")
      .select("id")
      .eq("from_user_id", person.id)
      .eq("to_user_id", currentUserId)
      .maybeSingle();

    if (theyLikedMe) {
      const { error: matchError } = await supabase.from("matches").insert({
        user1_id: currentUserId,
        user2_id: person.id,
      });

      if (matchError) {
        console.error("Ошибка создания мэтча:", matchError);
      }

      setRelations((prev) => ({ ...prev, [person.id]: "matched" }));
    } else {
      setRelations((prev) => ({ ...prev, [person.id]: "liked" }));
    }

    setBusyId(null);
  };

  const handleOpenChat = (person: Person) => {
    router.push(`/messages?userId=${person.id}`);
  };

  // Динамические списки фильтров на основе реально загруженных анкет
  const cityOptions = [
    "Все",
    ...Array.from(new Set(people.map((p) => p.city).filter(Boolean) as string[])),
  ];
  const genderOptions = [
    "Все",
    ...Array.from(new Set(people.map((p) => p.gender).filter(Boolean) as string[])),
  ];
  const interestOptions = [
    "Все",
    ...Array.from(new Set(people.flatMap((p) => p.interests || []))),
  ];

  const resetFilters = () => {
    setSelectedCity("Все");
    setSelectedGender("Все");
    setSelectedInterest("Все");
    setMinAge(DEFAULT_MIN_AGE);
    setMaxAge(DEFAULT_MAX_AGE);
  };

  // Полный сброс для пустого состояния и ссылки «Сбросить всё»: фильтры и поисковая строка.
  // (Раньше «Сбросить фильтры» не очищал поиск, и при пустом результате из-за поиска кнопка ничего не меняла.)
  const resetAll = () => {
    resetFilters();
    setSearch("");
  };

  // При смене фильтров или поиска возвращаемся к первой порции
  useEffect(() => {
    setVisibleCount(PEOPLE_PAGE_SIZE);
  }, [search, selectedCity, selectedGender, selectedInterest, minAge, maxAge]);

  const filteredPeople = people.filter((person) => {
    const searchMatch =
      (person.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (person.city || "").toLowerCase().includes(search.toLowerCase());
    const cityMatch = selectedCity === "Все" || person.city === selectedCity;
    const genderMatch = selectedGender === "Все" || person.gender === selectedGender;
    const interestMatch =
      selectedInterest === "Все" || (person.interests || []).includes(selectedInterest);
    const ageMatch = !person.age || (person.age >= minAge && person.age <= maxAge);

    return searchMatch && cityMatch && genderMatch && interestMatch && ageMatch;
  });

  const hasActiveFilters =
    search !== "" ||
    selectedCity !== "Все" ||
    selectedGender !== "Все" ||
    selectedInterest !== "Все" ||
    minAge !== DEFAULT_MIN_AGE ||
    maxAge !== DEFAULT_MAX_AGE;

  return (
    <PeopleView
      state={isLoading ? "loading" : loadError ? "error" : "ready"}
      onRetry={() => setReloadKey((k) => k + 1)}
      onReset={resetAll}
      hasActiveFilters={hasActiveFilters}
      filters={{
        search,
        onSearchChange: setSearch,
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
        onResetAll: resetAll,
        resultCount: filteredPeople.length,
      }}
      people={filteredPeople.slice(0, visibleCount)}
      remaining={Math.max(filteredPeople.length - visibleCount, 0)}
      onShowMore={() => setVisibleCount((prev) => prev + PEOPLE_PAGE_SIZE)}
      getPhotoUrl={getAvatar}
      isOnline={(person) => isOnline(person.last_seen)}
      getStatus={(person) => relations[person.id] || "none"}
      isBusy={(person) => busyId === person.id}
      onLike={handleLike}
      onChat={handleOpenChat}
      renderMenu={(person) => (
        <ReportBlockMenu
          targetUserId={person.id}
          targetName={person.name}
          onBlocked={() => setPeople((prev) => prev.filter((p) => p.id !== person.id))}
        />
      )}
    />
  );
}