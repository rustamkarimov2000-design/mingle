"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ReportBlockMenu from "@/components/ReportBlockMenu";
import { fetchBlockedUserIds } from "@/lib/blocking";
import { Button, Icon } from "@/components/mingle-ui";
import { PeopleView } from "@/components/people";
import { LikesEmpty, MatchBanner, formatRelativeTime } from "@/components/likes";

interface LikerProfile {
  id: string;
  name: string;
  age?: number;
  city?: string;
  bio?: string;
  interests?: string[];
  avatar_url?: string;
  avatar?: string;
  likeId: number;
  likedAt: string;
}

export default function LikesPage() {
  const router = useRouter();
  const supabase = createClient();

  const [likers, setLikers] = useState<LikerProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Только для интерфейса: показать «Не удалось загрузить» и кнопку «Повторить»
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [matchedName, setMatchedName] = useState<string | null>(null);

  // Детальный просмотр анкеты по тапу
  const [selectedLiker, setSelectedLiker] = useState<LikerProfile | null>(null);
  const [modalPhotos, setModalPhotos] = useState<string[]>([]);
  const [isLoadingModalPhotos, setIsLoadingModalPhotos] = useState(false);

  useEffect(() => {
    const loadLikes = async () => {
      setIsLoading(true);
      setLoadError(false);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/auth/login");
        return;
      }

      const { data: likesData, error: likesError } = await supabase
        .from("likes")
        .select("id, from_user_id, created_at")
        .eq("to_user_id", user.id)
        .order("created_at", { ascending: false });

      if (likesError) {
        console.error("Ошибка загрузки лайков:", likesError);
        setLoadError(true);
        setIsLoading(false);
        return;
      }

      if (!likesData || likesData.length === 0) {
        setLikers([]);
        setIsLoading(false);
        return;
      }

      const fromIds = likesData.map((l) => l.from_user_id);
      const blockedIds = await fetchBlockedUserIds(supabase, user.id);

      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("id, name, age, city, bio, interests, avatar_url, avatar")
        .in("id", fromIds);

      if (profilesError) {
        console.error("Ошибка загрузки профилей:", profilesError);
        setLoadError(true);
        setIsLoading(false);
        return;
      }

      const merged = likesData
        .filter((like) => !blockedIds.has(like.from_user_id))
        .map((like) => {
          const profile = profilesData?.find((p) => p.id === like.from_user_id);
          if (!profile) return null;
          return {
            ...profile,
            interests: Array.isArray((profile as any).interests)
              ? (profile as any).interests.filter(Boolean)
              : [],
            likeId: like.id,
            likedAt: like.created_at,
          } as LikerProfile;
        })
        .filter(Boolean) as LikerProfile[];

      setLikers(merged);
      setIsLoading(false);
    };

    loadLikes();
  }, [reloadKey]);

  // Подгружаем дополнительные фото при открытии детальной карточки
  useEffect(() => {
    if (!selectedLiker) {
      setModalPhotos([]);
      return;
    }

    const loadModalPhotos = async () => {
      setIsLoadingModalPhotos(true);

      const mainPhoto = selectedLiker.avatar_url || selectedLiker.avatar || "";

      const { data: photosData } = await supabase
        .from("photos")
        .select("url")
        .eq("profile_id", selectedLiker.id)
        .order("position", { ascending: true });

      const extra = (photosData || []).map((p) => p.url);
      // Пустые ссылки отбрасываем: если фото нет совсем, окно покажет инициалы
      const unique = Array.from(new Set([mainPhoto, ...extra])).filter(Boolean) as string[];

      setModalPhotos(unique);
      setIsLoadingModalPhotos(false);
    };

    loadModalPhotos();
  }, [selectedLiker]);

  const ensureMatchExists = async (myId: string, otherId: string) => {
    const { data: existing, error: findError } = await supabase
      .from("matches")
      .select("id")
      .or(
        "and(user1_id.eq." + myId + ",user2_id.eq." + otherId + ")," +
        "and(user1_id.eq." + otherId + ",user2_id.eq." + myId + ")"
      )
      .maybeSingle();

    if (findError) {
      console.error("Ошибка проверки существующего мэтча:", findError);
      return;
    }

    if (existing) return;

    const { error: insertError } = await supabase.from("matches").insert({
      user1_id: myId,
      user2_id: otherId,
    });

    if (insertError) {
      console.error("Ошибка создания мэтча:", insertError);
    }
  };

  const handleLikeBack = async (liker: LikerProfile) => {
    setRespondingId(liker.id);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase.from("likes").insert({
      from_user_id: user.id,
      to_user_id: liker.id,
    });

    if (error) {
      console.error("Ошибка отправки лайка:", error);
      setRespondingId(null);
      return;
    }

    await ensureMatchExists(user.id, liker.id);

    setLikers((prev) => prev.filter((l) => l.id !== liker.id));
    setMatchedName(liker.name);
    setRespondingId(null);
    if (selectedLiker?.id === liker.id) setSelectedLiker(null);
  };

  const handleSkip = async (liker: LikerProfile) => {
    setRespondingId(liker.id);

    const { error } = await supabase
      .from("likes")
      .delete()
      .eq("id", liker.likeId);

    if (error) {
      console.error("Ошибка при пропуске:", error);
    }

    setLikers((prev) => prev.filter((l) => l.id !== liker.id));
    setRespondingId(null);
    if (selectedLiker?.id === liker.id) setSelectedLiker(null);
  };

  // Две кнопки, как раньше: «Пропустить» (убирает лайк из списка) и «Лайк» (ответный лайк и мэтч).
  // На карточке (узкой) они стоят друг под другом, в окне анкеты — рядом.
  const renderButtons = (liker: LikerProfile, inModal: boolean) => {
    const busy = respondingId === liker.id;
    const skip = (
      <Button
        key="skip"
        variant="secondary"
        size={inModal ? "md" : "sm"}
        fullWidth
        disabled={busy}
        onClick={() => handleSkip(liker)}
      >
        Пропустить
      </Button>
    );
    const like = (
      <Button
        key="like"
        size={inModal ? "md" : "sm"}
        fullWidth
        loading={busy}
        onClick={() => handleLikeBack(liker)}
        leftIcon={<Icon name="likes" size={18} />}
      >
        {inModal ? "Лайкнуть в ответ" : "Лайк"}
      </Button>
    );
    return inModal ? (
      <div className="grid grid-cols-2 gap-2">
        {skip}
        {like}
      </div>
    ) : (
      <div className="flex flex-col gap-2">
        {like}
        {skip}
      </div>
    );
  };

  return (
    <PeopleView
      title="Лайки"
      subtitle="Эти люди лайкнули вас — ответьте взаимностью"
      errorTitle="Не удалось загрузить лайки"
      loadingLabel="Загружаем лайки…"
      countLabel="Лайков"
      state={isLoading ? "loading" : loadError ? "error" : "ready"}
      onRetry={() => setReloadKey((k) => k + 1)}
      onReset={() => {}}
      hasActiveFilters={false}
      hideFilters
      emptyNone={<LikesEmpty />}
      notice={
        matchedName ? <MatchBanner name={matchedName} onClose={() => setMatchedName(null)} /> : undefined
      }
      filters={{
        cityOptions: ["Все"],
        selectedCity: "Все",
        onCityChange: () => {},
        genderOptions: ["Все"],
        selectedGender: "Все",
        onGenderChange: () => {},
        interestOptions: ["Все"],
        selectedInterest: "Все",
        onInterestChange: () => {},
        minAge: 18,
        maxAge: 99,
        defaultMinAge: 18,
        defaultMaxAge: 99,
        onMinAgeInput: () => {},
        onMaxAgeInput: () => {},
        onReset: () => {},
        onResetAll: () => {},
        resultCount: likers.length,
      }}
      people={likers}
      remaining={0}
      onShowMore={() => {}}
      getPhotoUrl={(l) => l.avatar_url || l.avatar || null}
      badgeTone="neutral"
      captionIcon="likes"
      getBadge={(l) => formatRelativeTime(l.likedAt)}
      getCaption={(l) => "Лайкнул(а) вас " + formatRelativeTime(l.likedAt)}
      renderActions={(l) => renderButtons(l, false)}
      renderDetailsActions={(l) => renderButtons(l, true)}
      openedId={selectedLiker?.id ?? null}
      onOpenChange={(id) => setSelectedLiker(id ? likers.find((l) => l.id === id) ?? null : null)}
      detailsPhotos={modalPhotos}
      detailsPhotosLoading={isLoadingModalPhotos}
      renderMenu={(l) => (
        <ReportBlockMenu
          targetUserId={l.id}
          targetName={l.name}
          onBlocked={() => setLikers((prev) => prev.filter((x) => x.id !== l.id))}
        />
      )}
    />
  );
}