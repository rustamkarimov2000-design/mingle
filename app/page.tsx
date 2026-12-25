"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AIAssistantModal from "@/components/AIAssistantModal";
import ReportBlockMenu from "@/components/ReportBlockMenu";
import { fetchBlockedUserIds } from "@/lib/blocking";
import { compressImage } from "@/lib/compressImage";
import { Button, buttonVariants, Chip } from "@/components/mingle-ui";

interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  authorName: string;
  parent_comment_id: string | null;
  image_url?: string | null;
}

interface Post {
  id: string;
  user_id: string;
  content: string;
  category: string;
  created_at: string;
  image_url?: string | null;
  profiles?: { name: string };
  post_likes?: { user_id: string; reaction_type?: string; authorName?: string }[];
}

interface StoryItem {
  id: string;
  user_id: string;
  media_url: string;
  media_type: string;
  created_at: string;
}

interface StoryGroup {
  userId: string;
  name: string;
  avatar: string;
  stories: StoryItem[];
}

interface RepostTarget {
  matchId: string;
  conversationId: string;
  name: string;
  avatar: string;
}

const STORY_DURATION_MS = 5000;
const POSTS_PAGE_SIZE = 10;
const POST_CATEGORIES = ["Дружба", "Свидания", "Общение", "Интересы"];
const FEED_FILTERS = [
  { name: "Все", icon: "✨" },
  { name: "Дружба", icon: "🤝" },
  { name: "Свидания", icon: "❤️" },
  { name: "Общение", icon: "💬" },
  { name: "Интересы", icon: "🎨" },
];
const REACTION_OPTIONS: { type: string; emoji: string }[] = [
  { type: "love", emoji: "💖" },
  { type: "fire", emoji: "🔥" },
  { type: "haha", emoji: "😂" },
  { type: "wow", emoji: "😮" },
  { type: "like", emoji: "👍" },
];

export default function HomePage() {
  const router = useRouter();
  const supabase = createClient();

  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [postText, setPostText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Общение");
  const [feedCategory, setFeedCategory] = useState("Все");

  const [displayName, setDisplayName] = useState("Гость");
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [isLoadingMorePosts, setIsLoadingMorePosts] = useState(false);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const loadedRawCountRef = useRef(0);
  const postsCursorRef = useRef<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [commentsByPost, setCommentsByPost] = useState<Record<string, Comment[]>>({});
  const [commentLikes, setCommentLikes] = useState<Record<string, string[]>>({});
  const [openComments, setOpenComments] = useState<Set<string>>(new Set());
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [submittingComment, setSubmittingComment] = useState<Set<string>>(new Set());
  const [replyingTo, setReplyingTo] = useState<Record<string, string | null>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submittingReply, setSubmittingReply] = useState<Set<string>>(new Set());

  const [postImageFile, setPostImageFile] = useState<File | null>(null);
  const [postImagePreview, setPostImagePreview] = useState<string | null>(null);
  const postImageInputRef = useRef<HTMLInputElement>(null);

  const [commentImageFiles, setCommentImageFiles] = useState<Record<string, File | null>>({});
  const [commentImagePreviews, setCommentImagePreviews] = useState<Record<string, string>>({});

  const [openReactionPickerId, setOpenReactionPickerId] = useState<string | null>(null);
  const [reactionsListPostId, setReactionsListPostId] = useState<string | null>(null);
  const [reactionsListFilter, setReactionsListFilter] = useState<string>("all");

  const [repostPostId, setRepostPostId] = useState<string | null>(null);
  const [repostTargets, setRepostTargets] = useState<RepostTarget[]>([]);
  const [isLoadingRepostTargets, setIsLoadingRepostTargets] = useState(false);
  const [sendingRepostTo, setSendingRepostTo] = useState<string | null>(null);
  const [repostSentTo, setRepostSentTo] = useState<Set<string>>(new Set());

  const [storyGroups, setStoryGroups] = useState<StoryGroup[]>([]);
  const [isUploadingStory, setIsUploadingStory] = useState(false);
  const storyFileInputRef = useRef<HTMLInputElement>(null);

  const [viewerGroupIndex, setViewerGroupIndex] = useState<number | null>(null);
  const [viewerStoryIndex, setViewerStoryIndex] = useState(0);
  const [viewerProgress, setViewerProgress] = useState(0);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const telegramWidgetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadUser = async () => {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!authUser) {
        setDisplayName("Гость");
        setUserId(null);
        setIsLoaded(true);
        return;
      }

      setUserId(authUser.id);
      const { data: profile } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", authUser.id)
        .single();

      setDisplayName(profile?.name || authUser.email?.split("@")[0] || "Пользователь");
      setIsLoaded(true);
    };

    loadUser();
    const { data: listener } = supabase.auth.onAuthStateChange(() => loadUser());
    return () => listener.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (!userId) {
      setUnreadCount(0);
      return;
    }

    let conversationIds: string[] = [];

    const loadUnreadCount = async () => {
      const [{ data: m1 }, { data: m2 }] = await Promise.all([
        supabase.from("matches").select("id").eq("user1_id", userId),
        supabase.from("matches").select("id").eq("user2_id", userId),
      ]);
      const matchIds = [...(m1 || []).map((m) => m.id), ...(m2 || []).map((m) => m.id)];
      if (!matchIds.length) {
        setUnreadCount(0);
        return;
      }

      const { data: convs } = await supabase
        .from("conversations")
        .select("id")
        .in("match_id", matchIds);
      conversationIds = (convs || []).map((c) => c.id);
      if (!conversationIds.length) {
        setUnreadCount(0);
        return;
      }

      const { count } = await supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .in("conversation_id", conversationIds)
        .eq("is_read", false)
        .neq("sender_id", userId);

      setUnreadCount(count || 0);
    };

    loadUnreadCount();

    const channel = supabase
      .channel("home_unread_messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const msg = payload.new as { conversation_id: string; sender_id: string };
          if (msg.sender_id !== userId && conversationIds.includes(msg.conversation_id)) {
            setUnreadCount((prev) => prev + 1);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, userId]);

  const loadStories = useCallback(async () => {
    const { data: storiesData, error } = await supabase
      .from("stories")
      .select("id, user_id, media_url, media_type, created_at")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });

    if (error || !storiesData?.length) {
      setStoryGroups([]);
      return;
    }

    const userIds = Array.from(new Set(storiesData.map((s) => s.user_id)));
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, name, avatar_url, avatar")
      .in("id", userIds);

    const profilesMap = new Map((profilesData || []).map((p) => [p.id, p]));
    const groupsMap = new Map<string, StoryGroup>();

    storiesData.forEach((story) => {
      const profile = profilesMap.get(story.user_id);
      if (!profile) return;
      if (!groupsMap.has(story.user_id)) {
        groupsMap.set(story.user_id, {
          userId: story.user_id,
          name: profile.name || "Пользователь",
          avatar: profile.avatar_url || profile.avatar || "",
          stories: [],
        });
      }
      groupsMap.get(story.user_id)!.stories.push(story);
    });

    groupsMap.forEach((g) =>
      g.stories.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    );
    setStoryGroups(Array.from(groupsMap.values()));
  }, [supabase]);

  useEffect(() => {
    if (isLoaded) loadStories();
  }, [isLoaded, loadStories]);

  const loadPostsBatch = useCallback(
    async (limit: number, cursor: string | null) => {
      let query = supabase
        .from("posts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (feedCategory !== "Все") query = query.eq("category", feedCategory);
      if (cursor) query = query.lt("created_at", cursor);

      const { data: postsData, error } = await query;
      if (error) throw error;

      const rawPosts = postsData || [];
      const rawCount = rawPosts.length;
      const lastCursor = rawCount > 0 ? rawPosts[rawCount - 1].created_at : cursor;
      if (rawCount === 0) {
        return { formatted: [] as Post[], comments: {}, commentLikes: {}, rawCount, lastCursor };
      }

      const blockedIds = userId ? await fetchBlockedUserIds(supabase, userId) : new Set<string>();
      const visiblePosts = rawPosts.filter((p) => !blockedIds.has(p.user_id));
      if (!visiblePosts.length) {
        return { formatted: [] as Post[], comments: {}, commentLikes: {}, rawCount, lastCursor };
      }

      const userIds = Array.from(new Set(visiblePosts.map((p) => p.user_id)));
      const postIds = visiblePosts.map((p) => p.id);

      const [profilesRes, likesRes, commentsRes] = await Promise.all([
        supabase.from("profiles").select("id, name").in("id", userIds),
        supabase.from("post_likes").select("post_id, user_id, reaction_type").in("post_id", postIds),
        supabase
          .from("post_comments")
          .select("id, post_id, user_id, content, created_at, parent_comment_id, image_url")
          .in("post_id", postIds)
          .order("created_at", { ascending: true }),
      ]);

      const profilesMap = new Map((profilesRes.data || []).map((p) => [p.id, p.name]));
      const likesData = likesRes.data || [];
      const commentsData = commentsRes.data || [];

      const extraIds = Array.from(
        new Set([...likesData.map((l) => l.user_id), ...commentsData.map((c) => c.user_id)])
      ).filter((id) => !profilesMap.has(id));

      if (extraIds.length) {
        const { data: extraProfiles } = await supabase
          .from("profiles")
          .select("id, name")
          .in("id", extraIds);
        (extraProfiles || []).forEach((p) => profilesMap.set(p.id, p.name));
      }

      const commentIds = commentsData.map((c) => c.id);
      const { data: commentLikesData } = commentIds.length
        ? await supabase.from("comment_likes").select("comment_id, user_id").in("comment_id", commentIds)
        : { data: [] as { comment_id: string; user_id: string }[] };

      const commentLikesMap: Record<string, string[]> = {};
      (commentLikesData || []).forEach((l) => {
        (commentLikesMap[l.comment_id] ||= []).push(l.user_id);
      });

      const commentsMap: Record<string, Comment[]> = {};
      commentsData.forEach((c) => {
        (commentsMap[c.post_id] ||= []).push({
          ...c,
          authorName: profilesMap.get(c.user_id) || "Пользователь",
        });
      });

      const formatted: Post[] = visiblePosts.map((post) => ({
        ...post,
        profiles: { name: profilesMap.get(post.user_id) || "Пользователь" },
        post_likes: likesData
          .filter((l) => l.post_id === post.id)
          .map((l) => ({ ...l, authorName: profilesMap.get(l.user_id) || "Пользователь" })),
      }));

      return { formatted, comments: commentsMap, commentLikes: commentLikesMap, rawCount, lastCursor };
    },
    [feedCategory, supabase, userId]
  );

  const fetchPosts = useCallback(async () => {
    setIsLoadingPosts(true);
    try {
      const limit = Math.max(POSTS_PAGE_SIZE, loadedRawCountRef.current);
      const { formatted, comments, commentLikes: map, rawCount, lastCursor } = await loadPostsBatch(
        limit,
        null
      );
      loadedRawCountRef.current = rawCount;
      postsCursorRef.current = lastCursor;
      setHasMorePosts(rawCount >= limit);
      setCommentsByPost(comments);
      setCommentLikes(map);
      setPosts(formatted);
    } catch (err) {
      console.error("Ошибка загрузки постов:", err);
    } finally {
      setIsLoadingPosts(false);
    }
  }, [loadPostsBatch]);

  const loadMorePosts = async () => {
    if (isLoadingMorePosts || !hasMorePosts) return;
    setIsLoadingMorePosts(true);
    try {
      const { formatted, comments, commentLikes: map, rawCount, lastCursor } = await loadPostsBatch(
        POSTS_PAGE_SIZE,
        postsCursorRef.current
      );
      loadedRawCountRef.current += rawCount;
      postsCursorRef.current = lastCursor;
      setHasMorePosts(rawCount >= POSTS_PAGE_SIZE);
      setCommentsByPost((prev) => ({ ...prev, ...comments }));
      setCommentLikes((prev) => ({ ...prev, ...map }));
      setPosts((prev) => {
        const known = new Set(prev.map((p) => p.id));
        return [...prev, ...formatted.filter((p) => !known.has(p.id))];
      });
    } finally {
      setIsLoadingMorePosts(false);
    }
  };

  useEffect(() => {
    loadedRawCountRef.current = 0;
    postsCursorRef.current = null;
  }, [feedCategory]);

  useEffect(() => {
    if (isLoaded) fetchPosts();
  }, [isLoaded, fetchPosts]);

  // Telegram Login Widget
  useEffect(() => {
    (window as any).onTelegramAuth = async (tgUser: any) => {
      try {
        const res = await fetch("/api/auth/telegram", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            telegram_id: tgUser.id,
            first_name: tgUser.first_name,
            last_name: tgUser.last_name || "",
            username: tgUser.username || "",
            photo_url: tgUser.photo_url || "",
            auth_date: tgUser.auth_date,
            hash: tgUser.hash,
          }),
        });
        const result = await res.json();
        if (!result.success) return alert("Не удалось войти через Telegram: " + result.message);
        const { error } = await supabase.auth.verifyOtp({
          email: result.email,
          token: result.token,
          type: "magiclink",
        });
        if (error) alert("Не удалось завершить вход через Telegram");
      } catch {
        alert("Не удалось войти через Telegram");
      }
    };
    return () => {
      delete (window as any).onTelegramAuth;
    };
  }, [supabase]);

  useEffect(() => {
    if (!isLoaded || displayName !== "Гость" || !telegramWidgetRef.current) return;
    telegramWidgetRef.current.innerHTML = "";
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.async = true;
    script.setAttribute("data-telegram-login", "MingleRuBot");
    script.setAttribute("data-size", "medium");
    script.setAttribute("data-request-access", "write");
    script.setAttribute("data-userpic", "false");
    script.setAttribute("data-onauth", "onTelegramAuth");
    script.setAttribute("data-radius", "10");
    telegramWidgetRef.current.appendChild(script);
  }, [isLoaded, displayName]);

  const uploadImageToBucket = async (bucket: string, originalFile: File, folder: string) => {
    const file = await compressImage(originalFile);
    const ext = file.name.split(".").pop();
    const path = `${folder}/${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file);
    if (error) throw error;
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  };

  const handleStoryFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    const isVideo = file.type.startsWith("video/");
    try {
      setIsUploadingStory(true);
      const uploadFile = isVideo ? file : await compressImage(file);
      const ext = uploadFile.name.split(".").pop();
      const path = `${userId}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("stories").upload(path, uploadFile);
      if (error) throw error;
      const publicUrl = supabase.storage.from("stories").getPublicUrl(path).data.publicUrl;
      await supabase
        .from("stories")
        .insert({ user_id: userId, media_url: publicUrl, media_type: isVideo ? "video" : "image" });
      await loadStories();
    } catch (err: any) {
      alert("Не удалось загрузить историю: " + (err?.message || "неизвестная ошибка"));
    } finally {
      setIsUploadingStory(false);
      if (storyFileInputRef.current) storyFileInputRef.current.value = "";
    }
  };

  const closeViewer = () => {
    setViewerGroupIndex(null);
    setViewerStoryIndex(0);
    setViewerProgress(0);
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
  };

  const goToNextStory = useCallback(() => {
    if (viewerGroupIndex === null) return;
    const group = storyGroups[viewerGroupIndex];
    if (!group) return;
    if (viewerStoryIndex < group.stories.length - 1) {
      setViewerStoryIndex((i) => i + 1);
      setViewerProgress(0);
    } else if (viewerGroupIndex < storyGroups.length - 1) {
      setViewerGroupIndex((g) => (g !== null ? g + 1 : null));
      setViewerStoryIndex(0);
      setViewerProgress(0);
    } else {
      closeViewer();
    }
  }, [viewerGroupIndex, viewerStoryIndex, storyGroups]);

  const goToPrevStory = () => {
    if (viewerGroupIndex === null) return;
    if (viewerStoryIndex > 0) {
      setViewerStoryIndex((i) => i - 1);
      setViewerProgress(0);
    } else if (viewerGroupIndex > 0) {
      const prevGroup = storyGroups[viewerGroupIndex - 1];
      setViewerGroupIndex((g) => (g !== null ? g - 1 : null));
      setViewerStoryIndex(prevGroup.stories.length - 1);
      setViewerProgress(0);
    }
  };

  useEffect(() => {
    if (viewerGroupIndex === null) return;
    const story = storyGroups[viewerGroupIndex]?.stories[viewerStoryIndex];
    if (!story || story.media_type === "video") return;
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    let step = 0;
    const steps = STORY_DURATION_MS / 100;
    progressIntervalRef.current = setInterval(() => {
      step += 1;
      const pct = (step / steps) * 100;
      setViewerProgress(pct);
      if (pct >= 100) {
        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        goToNextStory();
      }
    }, 100);
    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
  }, [viewerGroupIndex, viewerStoryIndex, storyGroups, goToNextStory]);

  const handleCreatePost = async () => {
    if ((!postText.trim() && !postImageFile) || isSubmitting) return;
    if (!userId) return router.push("/auth/login");
    setIsSubmitting(true);
    try {
      let imageUrl: string | null = null;
      if (postImageFile) {
        imageUrl = await uploadImageToBucket("post-images", postImageFile, userId);
      }
      const { error } = await supabase.from("posts").insert({
        user_id: userId,
        content: postText.trim(),
        category: selectedCategory,
        image_url: imageUrl,
      });
      if (error) throw error;
      setPostText("");
      setPostImageFile(null);
      setPostImagePreview(null);
      if (postImageInputRef.current) postImageInputRef.current.value = "";
      await fetchPosts();
    } catch (err: any) {
      alert("Не удалось опубликовать пост: " + (err?.message || "неизвестная ошибка"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm("Удалить этот пост? Это действие нельзя отменить.")) return;
    const previousPosts = posts;
    setPosts((prev) => prev.filter((p) => p.id !== postId));

    const { data, error } = await supabase.from("posts").delete().eq("id", postId).select();
    if (error) {
      alert("Не удалось удалить пост: " + error.message);
      setPosts(previousPosts);
      return;
    }
    if (!data || data.length === 0) {
      alert("Пост не был удалён. Похоже, в Supabase на таблице posts нет DELETE-политики.");
      setPosts(previousPosts);
    }
  };

  const handleReact = async (postId: string, reactionType: string) => {
    if (!userId) return router.push("/auth/login");
    const post = posts.find((p) => p.id === postId);
    const removing = post?.post_likes?.find((l) => l.user_id === userId)?.reaction_type === reactionType;

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const others = (p.post_likes || []).filter((l) => l.user_id !== userId);
        return {
          ...p,
          post_likes: removing
            ? others
            : [...others, { user_id: userId, reaction_type: reactionType, authorName: displayName }],
        };
      })
    );
    setOpenReactionPickerId(null);

    try {
      if (removing) {
        const { error } = await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", userId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("post_likes")
          .upsert(
            { post_id: postId, user_id: userId, reaction_type: reactionType },
            { onConflict: "post_id,user_id" }
          )
          .select();
        if (error) throw error;
        if (!data?.length) {
          alert("Реакция не сохранилась — проверьте RLS-политику UPDATE на post_likes.");
          fetchPosts();
        }
      }
    } catch {
      fetchPosts();
    }
  };

  const handleOpenRepost = async (postId: string) => {
    if (!userId) return router.push("/auth/login");
    setRepostPostId(postId);
    setRepostSentTo(new Set());
    if (repostTargets.length > 0) return;

    setIsLoadingRepostTargets(true);
    try {
      const [{ data: m1 }, { data: m2 }] = await Promise.all([
        supabase.from("matches").select("id, user2_id").eq("user1_id", userId),
        supabase.from("matches").select("id, user1_id").eq("user2_id", userId),
      ]);
      const rows = [
        ...(m1 || []).map((m) => ({ matchId: m.id, otherId: m.user2_id })),
        ...(m2 || []).map((m) => ({ matchId: m.id, otherId: m.user1_id })),
      ];
      if (!rows.length) {
        setRepostTargets([]);
        return;
      }

      const [{ data: convs }, { data: profiles }] = await Promise.all([
        supabase.from("conversations").select("id, match_id").in("match_id", rows.map((r) => r.matchId)),
        supabase
          .from("profiles")
          .select("id, name, avatar_url, avatar")
          .in("id", rows.map((r) => r.otherId)),
      ]);
      const targets: RepostTarget[] = rows
        .map((r) => {
          const conv = convs?.find((c) => c.match_id === r.matchId);
          const prof = profiles?.find((p) => p.id === r.otherId);
          if (!conv || !prof) return null;
          return {
            matchId: r.matchId,
            conversationId: conv.id,
            name: prof.name || "Пользователь",
            avatar: prof.avatar_url || prof.avatar || "",
          };
        })
        .filter((x): x is RepostTarget => Boolean(x));
      setRepostTargets(targets);
    } finally {
      setIsLoadingRepostTargets(false);
    }
  };

  const handleSendRepost = async (target: RepostTarget, post: Post) => {
    if (!userId) return;
    setSendingRepostTo(target.matchId);
    try {
      const excerpt = post.content.length > 120 ? post.content.slice(0, 120) + "..." : post.content;
      const authorName = post.profiles?.name || "Пользователь";
      const { error } = await supabase.from("messages").insert({
        conversation_id: target.conversationId,
        sender_id: userId,
        content: `📤 Поделился(-ась) постом от ${authorName}:\n"${excerpt}"`,
      });
      if (error) {
        alert("Не удалось отправить: " + error.message);
        return;
      }
      setRepostSentTo((prev) => new Set(prev).add(target.matchId));
    } finally {
      setSendingRepostTo(null);
    }
  };

  const handleCommentImageSelect = (postId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCommentImageFiles((prev) => ({ ...prev, [postId]: file }));
    setCommentImagePreviews((prev) => ({ ...prev, [postId]: URL.createObjectURL(file) }));
  };

  const handleRemoveCommentImage = (postId: string) => {
    setCommentImageFiles((prev) => ({ ...prev, [postId]: null }));
    setCommentImagePreviews((prev) => {
      const next = { ...prev };
      delete next[postId];
      return next;
    });
  };

  const handleAddComment = async (postId: string) => {
    if (!userId) return router.push("/auth/login");
    const text = (commentDrafts[postId] || "").trim();
    const imageFile = commentImageFiles[postId];
    if (!text && !imageFile) return;

    setSubmittingComment((prev) => new Set(prev).add(postId));
    try {
      let imageUrl: string | null = null;
      if (imageFile) imageUrl = await uploadImageToBucket("comment-images", imageFile, userId);

      const { data, error } = await supabase
        .from("post_comments")
        .insert({
          post_id: postId,
          user_id: userId,
          content: text,
          parent_comment_id: null,
          image_url: imageUrl,
        })
        .select()
        .single();
      if (error) {
        alert("Не удалось добавить комментарий: " + error.message);
        return;
      }
      if (data) {
        setCommentsByPost((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || []), { ...data, authorName: displayName }],
        }));
        setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
        handleRemoveCommentImage(postId);
      }
    } finally {
      setSubmittingComment((prev) => {
        const next = new Set(prev);
        next.delete(postId);
        return next;
      });
    }
  };

  const handleAddReply = async (postId: string, parentCommentId: string) => {
    if (!userId) return router.push("/auth/login");
    const text = (replyDrafts[parentCommentId] || "").trim();
    if (!text) return;

    setSubmittingReply((prev) => new Set(prev).add(parentCommentId));
    try {
      const { data, error } = await supabase
        .from("post_comments")
        .insert({
          post_id: postId,
          user_id: userId,
          content: text,
          parent_comment_id: parentCommentId,
        })
        .select()
        .single();
      if (error) {
        alert("Не удалось добавить ответ: " + error.message);
        return;
      }
      if (data) {
        setCommentsByPost((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || []), { ...data, authorName: displayName }],
        }));
        setReplyDrafts((prev) => ({ ...prev, [parentCommentId]: "" }));
        setReplyingTo((prev) => ({ ...prev, [parentCommentId]: null }));
      }
    } finally {
      setSubmittingReply((prev) => {
        const next = new Set(prev);
        next.delete(parentCommentId);
        return next;
      });
    }
  };

  const handleToggleCommentLike = async (commentId: string) => {
    if (!userId) return;
    const current = commentLikes[commentId] || [];
    const liked = current.includes(userId);
    setCommentLikes((prev) => ({
      ...prev,
      [commentId]: liked ? current.filter((id) => id !== userId) : [...current, userId],
    }));
    const { error } = liked
      ? await supabase.from("comment_likes").delete().eq("comment_id", commentId).eq("user_id", userId)
      : await supabase.from("comment_likes").insert({ comment_id: commentId, user_id: userId });
    if (error) {
      setCommentLikes((prev) => ({ ...prev, [commentId]: current }));
    }
  };

  if (!isLoaded) return null;

  const activeGroup = viewerGroupIndex !== null ? storyGroups[viewerGroupIndex] : null;
  const activeStory = activeGroup ? activeGroup.stories[viewerStoryIndex] : null;
  const activeReactionsPost = posts.find((p) => p.id === reactionsListPostId) || null;
  const activeRepostPost = posts.find((p) => p.id === repostPostId) || null;

  return (
    <div className="mx-auto w-full max-w-6xl pb-10">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
        <div className="min-w-0 space-y-5">
          {/* Плашка непрочитанных сообщений */}
          {userId && unreadCount > 0 && (
            <Link
              href="/messages"
              className="flex items-center justify-between gap-3 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-accent)]/40 bg-pink-500/10 px-4 py-3 text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-text-primary)] transition hover:bg-pink-500/15"
            >
              <span>
                💬 {unreadCount === 1 ? "Вам пришло 1 новое сообщение" : `У вас ${unreadCount} непрочитанных сообщений`}
              </span>
              <span className="rounded-full bg-[color:var(--mingle-accent)] px-2.5 py-0.5 text-xs font-bold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            </Link>
          )}

          {/* Баннер для гостя */}
          {!userId && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-4">
              <div>
                <p className="text-[length:var(--mingle-text-14)] font-semibold text-[color:var(--mingle-text-primary)]">
                  Войдите, чтобы публиковать посты и общаться
                </p>
                <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                  Лента открыта для просмотра, но реакции и сообщения требуют аккаунта.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div ref={telegramWidgetRef} />
                <Link href="/auth/login" className={buttonVariants({ size: "sm" })}>
                  Войти
                </Link>
              </div>
            </section>
          )}

          {/* Сторис */}
          <section className="space-y-3 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[color:var(--mingle-text-secondary)]">
                Истории
              </h2>
              <span className="text-xs text-[color:var(--mingle-text-secondary)]">Свежее</span>
            </div>

            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              <input
                ref={storyFileInputRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={handleStoryFileSelected}
              />
              <button
                type="button"
                disabled={!userId || isUploadingStory}
                onClick={() => storyFileInputRef.current?.click()}
                className="flex shrink-0 cursor-pointer flex-col items-center gap-1.5 disabled:opacity-50"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-[color:var(--mingle-accent)] bg-pink-500/10 text-lg font-bold text-[color:var(--mingle-accent)]">
                  {isUploadingStory ? "…" : "+"}
                </div>
                <span className="max-w-[68px] truncate text-[11px] font-medium text-[color:var(--mingle-text-secondary)]">
                  Создать
                </span>
              </button>

              {storyGroups.map((group, idx) => (
                <button
                  key={group.userId}
                  type="button"
                  onClick={() => {
                    setViewerGroupIndex(idx);
                    setViewerStoryIndex(0);
                    setViewerProgress(0);
                  }}
                  className="flex shrink-0 cursor-pointer flex-col items-center gap-1.5"
                >
                  <div className="h-14 w-14 rounded-full bg-gradient-to-tr from-pink-500 to-purple-500 p-0.5">
                    {group.avatar ? (
                      <img
                        src={group.avatar}
                        alt={group.name}
                        className="h-full w-full rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center rounded-full bg-[color:var(--mingle-surface)] text-xs font-bold text-[color:var(--mingle-text-primary)]">
                        {group.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <span className="max-w-[68px] truncate text-[11px] font-medium text-[color:var(--mingle-text-primary)]">
                    {group.name}
                  </span>
                </button>
              ))}

              {storyGroups.length === 0 && (
                <span className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                  Пока никто не опубликовал историю
                </span>
              )}
            </div>
          </section>

          {/* Создание поста */}
          <section className="space-y-3 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--mingle-accent)] text-xs font-bold text-white">
                {displayName.slice(0, 2).toUpperCase()}
              </div>
              <input
                type="text"
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreatePost()}
                placeholder="О чём хотите рассказать?"
                className="min-w-0 flex-1 rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] px-4 py-2.5 text-[length:var(--mingle-text-14)] text-[color:var(--mingle-text-primary)] placeholder:text-[color:var(--mingle-text-secondary)] focus-visible:border-[color:var(--mingle-accent)] focus-visible:outline-none"
              />
              <input
                ref={postImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setPostImageFile(f);
                  setPostImagePreview(URL.createObjectURL(f));
                }}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => postImageInputRef.current?.click()}
              >
                Фото
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsAIModalOpen(true)}
              >
                ИИ
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSubmitting || (!postText.trim() && !postImageFile)}
                onClick={handleCreatePost}
              >
                {isSubmitting ? "…" : "Опубликовать"}
              </Button>
            </div>

            {postImagePreview && (
              <div className="relative inline-block">
                <img
                  src={postImagePreview}
                  alt="Превью фото"
                  className="h-24 w-24 rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setPostImageFile(null);
                    setPostImagePreview(null);
                    if (postImageInputRef.current) postImageInputRef.current.value = "";
                  }}
                  className="absolute -right-2 -top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/75 text-xs text-white"
                >
                  ✕
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[color:var(--mingle-text-secondary)]">Категория:</span>
              {POST_CATEGORIES.map((cat) => (
                <Chip
                  key={cat}
                  size="sm"
                  selected={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </Chip>
              ))}
            </div>
          </section>

          {/* Фильтры ленты */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {FEED_FILTERS.map((f) => (
              <Chip
                key={f.name}
                size="sm"
                selected={feedCategory === f.name}
                onClick={() => setFeedCategory(f.name)}
              >
                {f.icon} {f.name}
              </Chip>
            ))}
          </div>

          {/* Лента постов */}
          {isLoadingPosts ? (
            <div className="space-y-4" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-44 animate-pulse rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)]"
                />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="space-y-1 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-10 text-center">
              <p className="text-sm font-semibold text-[color:var(--mingle-text-primary)]">
                В этой категории пока нет постов
              </p>
              <p className="text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-secondary)]">
                Будьте первым, кто поделится чем-то интересным.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => {
                const postReactions = post.post_likes || [];
                const myReaction = postReactions.find((l) => l.user_id === userId)?.reaction_type;
                const totalReactions = postReactions.length;

                const reactionCounts: Record<string, number> = {};
                postReactions.forEach((l) => {
                  const t = l.reaction_type || "like";
                  reactionCounts[t] = (reactionCounts[t] || 0) + 1;
                });

                const allPostComments = commentsByPost[post.id] || [];
                const topLevelComments = allPostComments.filter((c) => !c.parent_comment_id);
                const isCommentsOpen = openComments.has(post.id);
                const isCommentSubmitting = submittingComment.has(post.id);
                const isOwnPost = post.user_id === userId;

                const getReplies = (commentId: string) =>
                  allPostComments.filter((c) => c.parent_comment_id === commentId);

                return (
                  <article
                    key={post.id}
                    className="space-y-3.5 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-4 sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-600 text-xs font-bold uppercase text-white">
                          {(post.profiles?.name || "П").slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/profile/${post.user_id}`}
                            className="truncate text-[length:var(--mingle-text-14)] font-bold text-[color:var(--mingle-text-primary)] hover:underline"
                          >
                            {post.profiles?.name || "Пользователь"}
                          </Link>
                          <p className="text-xs text-[color:var(--mingle-text-secondary)]">
                            {new Date(post.created_at).toLocaleDateString("ru-RU", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}{" "}
                            ·{" "}
                            {new Date(post.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          {post.category}
                        </span>
                        {isOwnPost ? (
                          <button
                            type="button"
                            onClick={() => handleDeletePost(post.id)}
                            title="Удалить пост"
                            className="cursor-pointer rounded-[var(--mingle-radius-md)] px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                          >
                            Удалить
                          </button>
                        ) : (
                          <ReportBlockMenu
                            targetUserId={post.user_id}
                            targetName={post.profiles?.name}
                            onBlocked={() =>
                              setPosts((prev) => prev.filter((p) => p.user_id !== post.user_id))
                            }
                          />
                        )}
                      </div>
                    </div>

                    {post.content && (
                      <p className="whitespace-pre-wrap text-[length:var(--mingle-text-14)] leading-relaxed text-[color:var(--mingle-text-primary)]">
                        {post.content}
                      </p>
                    )}

                    {post.image_url && (
                      <img
                        src={post.image_url}
                        alt=""
                        className="max-h-[460px] w-full rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] object-cover"
                      />
                    )}

                    <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--mingle-border)] pt-3 text-xs font-medium text-[color:var(--mingle-text-secondary)]">
                      <div className="relative flex flex-wrap items-center gap-1.5">
                        {REACTION_OPTIONS.filter((opt) => reactionCounts[opt.type] > 0).map((opt) => (
                          <button
                            key={opt.type}
                            type="button"
                            onClick={() => handleReact(post.id, opt.type)}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setReactionsListFilter(opt.type);
                              setReactionsListPostId(post.id);
                            }}
                            className={`flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold transition ${
                              myReaction === opt.type
                                ? "border-[color:var(--mingle-accent)] bg-pink-500/10 text-[color:var(--mingle-accent)]"
                                : "border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] text-[color:var(--mingle-text-primary)]"
                            }`}
                          >
                            <span>{opt.emoji}</span>
                            <span>{reactionCounts[opt.type]}</span>
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() =>
                            setOpenReactionPickerId((prev) => (prev === post.id ? null : post.id))
                          }
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] text-sm text-[color:var(--mingle-text-secondary)]"
                        >
                          {totalReactions === 0 ? "🤍" : "+"}
                        </button>

                        {openReactionPickerId === post.id && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setOpenReactionPickerId(null)}
                            />
                            <div className="absolute bottom-full left-0 z-20 mb-2 flex items-center gap-1 rounded-full border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] px-2.5 py-1.5 shadow-lg">
                              {REACTION_OPTIONS.map((opt) => (
                                <button
                                  key={opt.type}
                                  type="button"
                                  onClick={() => handleReact(post.id, opt.type)}
                                  className="cursor-pointer text-lg transition hover:scale-125"
                                >
                                  {opt.emoji}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenComments((prev) => {
                              const next = new Set(prev);
                              next.has(post.id) ? next.delete(post.id) : next.add(post.id);
                              return next;
                            })
                          }
                          className="cursor-pointer rounded-[var(--mingle-radius-md)] px-3 py-1.5 hover:bg-[color:var(--mingle-background)] hover:text-[color:var(--mingle-text-primary)]"
                        >
                          💬 {isCommentsOpen ? "Скрыть" : "Комментировать"}
                          {allPostComments.length > 0 && ` (${allPostComments.length})`}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenRepost(post.id)}
                          className="cursor-pointer rounded-[var(--mingle-radius-md)] px-3 py-1.5 hover:bg-[color:var(--mingle-background)] hover:text-[color:var(--mingle-text-primary)]"
                        >
                          📤 В ЛС
                        </button>
                      </div>
                    </div>

                    {isCommentsOpen && (
                      <div className="space-y-3 border-t border-[color:var(--mingle-border)] pt-3">
                        {topLevelComments.map((comment) => {
                          const replies = getReplies(comment.id);
                          const cLikes = commentLikes[comment.id] || [];
                          const isCLiked = userId ? cLikes.includes(userId) : false;
                          const isReplying = Boolean(replyingTo[comment.id]);

                          return (
                            <div key={comment.id} className="space-y-2">
                              <div className="rounded-[var(--mingle-radius-md)] bg-[color:var(--mingle-background)] p-3">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-[color:var(--mingle-text-primary)]">
                                    {comment.authorName}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleCommentLike(comment.id)}
                                    className="cursor-pointer text-[color:var(--mingle-text-secondary)]"
                                  >
                                    {isCLiked ? "♥" : "♡"} {cLikes.length || ""}
                                  </button>
                                </div>
                                {comment.content && (
                                  <p className="mt-1 text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-primary)]">
                                    {comment.content}
                                  </p>
                                )}
                                {comment.image_url && (
                                  <img
                                    src={comment.image_url}
                                    alt=""
                                    className="mt-2 max-h-48 rounded-[var(--mingle-radius-md)] object-cover"
                                  />
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReplyingTo((prev) => ({
                                      ...prev,
                                      [comment.id]: isReplying ? null : comment.id,
                                    }))
                                  }
                                  className="mt-1 cursor-pointer text-[11px] font-medium text-[color:var(--mingle-accent)]"
                                >
                                  {isReplying ? "Отмена" : "Ответить"}
                                </button>
                              </div>

                              {replies.map((reply) => (
                                <div
                                  key={reply.id}
                                  className="ml-6 rounded-[var(--mingle-radius-md)] border-l-2 border-[color:var(--mingle-border-strong)] bg-[color:var(--mingle-background)]/70 p-2.5"
                                >
                                  <p className="text-xs font-semibold text-[color:var(--mingle-text-primary)]">
                                    {reply.authorName}
                                  </p>
                                  <p className="mt-0.5 text-[length:var(--mingle-text-13)] text-[color:var(--mingle-text-primary)]">
                                    {reply.content}
                                  </p>
                                </div>
                              ))}

                              {isReplying && (
                                <div className="ml-6 flex gap-2">
                                  <input
                                    type="text"
                                    value={replyDrafts[comment.id] || ""}
                                    onChange={(e) =>
                                      setReplyDrafts((prev) => ({
                                        ...prev,
                                        [comment.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Написать ответ…"
                                    className="flex-1 rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] px-3 py-1.5 text-xs text-[color:var(--mingle-text-primary)] focus-visible:border-[color:var(--mingle-accent)] focus-visible:outline-none"
                                  />
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={submittingReply.has(comment.id)}
                                    onClick={() => handleAddReply(post.id, comment.id)}
                                  >
                                    Ответить
                                  </Button>
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {commentImagePreviews[post.id] && (
                          <div className="relative inline-block">
                            <img
                              src={commentImagePreviews[post.id]}
                              alt=""
                              className="h-16 w-16 rounded-[var(--mingle-radius-md)] object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveCommentImage(post.id)}
                              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-black/75 text-[10px] text-white"
                            >
                              ✕
                            </button>
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={commentDrafts[post.id] || ""}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                            placeholder="Написать комментарий…"
                            className="flex-1 rounded-[var(--mingle-radius-lg)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] px-3.5 py-2 text-xs text-[color:var(--mingle-text-primary)] focus-visible:border-[color:var(--mingle-accent)] focus-visible:outline-none"
                          />
                          <label className="cursor-pointer rounded-[var(--mingle-radius-md)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-background)] px-2.5 py-2 text-xs text-[color:var(--mingle-text-secondary)] hover:text-[color:var(--mingle-text-primary)]">
                            📷
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleCommentImageSelect(post.id, e)}
                            />
                          </label>
                          <Button
                            type="button"
                            size="sm"
                            disabled={isCommentSubmitting}
                            onClick={() => handleAddComment(post.id)}
                          >
                            Отправить
                          </Button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}

              {hasMorePosts && (
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  className="w-full"
                  disabled={isLoadingMorePosts}
                  onClick={loadMorePosts}
                >
                  {isLoadingMorePosts ? "Загрузка…" : "Показать ещё"}
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Правая колонка с ИИ-ассистентом (как раньше, на десктопе) */}
        <aside className="hidden space-y-4 xl:sticky xl:top-20 xl:block">
          <section className="space-y-3 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[color:var(--mingle-text-primary)]">
                ✨ ИИ-ассистент
              </h2>
              <span className="text-xs text-[color:var(--mingle-text-secondary)]">Посты</span>
            </div>
            <p className="text-[length:var(--mingle-text-13)] leading-relaxed text-[color:var(--mingle-text-secondary)]">
              Поможет набросать текст для публикации, идею для знакомства или тему обсуждения.
            </p>
            <Button
              type="button"
              size="sm"
              className="w-full"
              onClick={() => setIsAIModalOpen(true)}
            >
              Открыть ассистента
            </Button>
          </section>
        </aside>
      </div>

      {/* Просмотрщик сторис */}
      {activeStory && activeGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="w-full max-w-md space-y-3">
            <div className="flex gap-1">
              {activeGroup.stories.map((s, idx) => (
                <div key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
                  <div
                    className="h-full bg-white"
                    style={{
                      width:
                        idx < viewerStoryIndex
                          ? "100%"
                          : idx === viewerStoryIndex
                          ? `${viewerProgress}%`
                          : "0%",
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between text-white">
              <span className="text-sm font-bold">{activeGroup.name}</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={goToPrevStory} className="cursor-pointer px-2 text-sm">
                  ←
                </button>
                <button type="button" onClick={goToNextStory} className="cursor-pointer px-2 text-sm">
                  →
                </button>
                <button type="button" onClick={closeViewer} className="cursor-pointer px-2 text-lg">
                  ✕
                </button>
              </div>
            </div>
            {activeStory.media_type === "video" ? (
              <video
                src={activeStory.media_url}
                controls
                autoPlay
                onEnded={goToNextStory}
                className="max-h-[75vh] w-full rounded-2xl object-contain"
              />
            ) : (
              <img
                src={activeStory.media_url}
                alt=""
                className="max-h-[75vh] w-full rounded-2xl object-contain"
              />
            )}
          </div>
        </div>
      )}

      {/* Список реакций */}
      {activeReactionsPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setReactionsListPostId(null)}
        >
          <div
            className="w-full max-w-sm space-y-3 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[color:var(--mingle-text-primary)]">Реакции</h3>
              <button
                type="button"
                onClick={() => setReactionsListPostId(null)}
                className="cursor-pointer text-sm text-[color:var(--mingle-text-secondary)]"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Chip
                size="sm"
                selected={reactionsListFilter === "all"}
                onClick={() => setReactionsListFilter("all")}
              >
                Все
              </Chip>
              {REACTION_OPTIONS.map((o) => (
                <Chip
                  key={o.type}
                  size="sm"
                  selected={reactionsListFilter === o.type}
                  onClick={() => setReactionsListFilter(o.type)}
                >
                  {o.emoji}
                </Chip>
              ))}
            </div>
            <div className="max-h-60 space-y-2 overflow-y-auto">
              {(activeReactionsPost.post_likes || [])
                .filter(
                  (l) => reactionsListFilter === "all" || l.reaction_type === reactionsListFilter
                )
                .map((l) => (
                  <div
                    key={l.user_id}
                    className="flex items-center justify-between text-xs text-[color:var(--mingle-text-primary)]"
                  >
                    <span>{l.authorName || "Пользователь"}</span>
                    <span>
                      {REACTION_OPTIONS.find((o) => o.type === l.reaction_type)?.emoji || "💖"}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Переслать в ЛС */}
      {activeRepostPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setRepostPostId(null)}
        >
          <div
            className="w-full max-w-sm space-y-3 rounded-[var(--mingle-radius-xl)] border border-[color:var(--mingle-border)] bg-[color:var(--mingle-surface)] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[color:var(--mingle-text-primary)]">
                Переслать в чат
              </h3>
              <button
                type="button"
                onClick={() => setRepostPostId(null)}
                className="cursor-pointer text-sm text-[color:var(--mingle-text-secondary)]"
              >
                ✕
              </button>
            </div>
            {isLoadingRepostTargets ? (
              <p className="text-xs text-[color:var(--mingle-text-secondary)]">Загрузка…</p>
            ) : repostTargets.length === 0 ? (
              <p className="text-xs text-[color:var(--mingle-text-secondary)]">Нет мэтчей</p>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {repostTargets.map((t) => {
                  const sent = repostSentTo.has(t.matchId);
                  return (
                    <div
                      key={t.matchId}
                      className="flex items-center justify-between gap-2 rounded-[var(--mingle-radius-md)] bg-[color:var(--mingle-background)] p-2.5"
                    >
                      <span className="truncate text-xs font-semibold text-[color:var(--mingle-text-primary)]">
                        {t.name}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant={sent ? "secondary" : "primary"}
                        disabled={sent || sendingRepostTo === t.matchId}
                        onClick={() => handleSendRepost(t, activeRepostPost)}
                      >
                        {sent ? "Отправлено" : "Отправить"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <AIAssistantModal
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
      />
    </div>
  );
}