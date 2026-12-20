import Link from "next/link";
import { Card, EmptyState, Icon, buttonVariants } from "@/components/mingle-ui";

/** Пока нет ни одного мэтча */
export default function MatchesEmpty() {
  return (
    <Card padding="none">
      <EmptyState
        className="py-14"
        icon={<Icon name="matches" size={28} />}
        title="Пока нет мэтчей"
        description="Лайкайте анкеты на странице «Смотреть людей». Как только кто-то лайкнёт вас в ответ, здесь появится мэтч."
        action={
          <Link href="/discover" className={buttonVariants({ size: "md" })}>
            Смотреть анкеты
          </Link>
        }
      />
    </Card>
  );
}