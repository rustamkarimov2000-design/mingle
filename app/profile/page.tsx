"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ProfilePrompt } from "@/lib/prompts";
import { Button, buttonVariants, Icon } from "@/components/mingle-ui";
import { PeopleError } from "@/components/people";
import { ProfileOverview, ProfileSkeleton } from "@/components/profile";

interface Profile {
  id: string;
  name: string;
  is_verified?: boolean;
  age?: number;
  bio?: string;
  city?: string;
  occupation?: string;
  interests?: string[];
  avatar_url?: string;
  avatar?: string;
  // Новые поля анкеты
  dating_goal?: string; // "Я здесь для..."
  worldview?: string; // Мировоззрение
  zodiac_sign?: string; // Знак зодиака
  height?: number; // Рост, см
  education?: string; // Образование
  children?: string; // Дети
  languages?: string[]; // Языки
  alcohol?: string; // Алкоголь
  smoking?: string; // Курение
  prompts?: ProfilePrompt[]; // Prompts в стиле Hinge
}

export default function ProfilePage() {
  const router = useRouter();
  const supabase = createClient();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Только для интерфейса: «Не удалось загрузить» и кнопка «Повторить»
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true);
      setLoadError(false);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push("/auth/login");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error) {
        console.error("Ошибка при загрузке профиля:", error);
        setLoadError(true);
        setIsLoading(false);
        return;
      } else if (data) {
        setProfile(data);
      }

      // Загружаем дополнительные фото из таблицы photos
      const { data: photosData } = await supabase
        .from("photos")
        .select("url")
        .eq("profile_id", user.id)
        .order("position", { ascending: true });

      const mainAvatar = data?.avatar_url || data?.avatar;
      const additionalUrls = photosData?.map((p) => p.url) || [];

      const allPhotos = Array.from(
        new Set([...(mainAvatar ? [mainAvatar] : []), ...additionalUrls])
      );

      // Если фото нет совсем, галерея покажет аккуратную заглушку с инициалами
      setPhotos(allPhotos);

      setIsLoading(false);
    };

    loadProfile();
  }, [reloadKey]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/auth/login");
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      {isLoading ? (
        <ProfileSkeleton />
      ) : loadError ? (
        <PeopleError title="Не удалось загрузить профиль" onRetry={() => setReloadKey((k) => k + 1)} />
      ) : (
        <ProfileOverview
          profile={profile}
          photos={photos}
          showVerifyLink={!!profile && !profile.is_verified}
          actions={
            <>
              <Link href="/profile/edit" className={buttonVariants({ size: "md" }) + " sm:flex-1"}>
                <Icon name="edit" size={18} />
                Редактировать профиль
              </Link>
              <Button variant="secondary" size="md" onClick={handleSignOut} leftIcon={<Icon name="logout" size={18} />}>
                Выйти
              </Button>
            </>
          }
        />
      )}
    </div>
  );
}