import Link from "next/link";
import { Card, EmptyState, Icon, buttonVariants } from "@/components/mingle-ui";

/** Пока никто не лайкнул */
export default function LikesEmpty() {
  return (
    <Card padding="none">
      <EmptyState
        className="py-14"
        icon={<Icon name="likes" size={28} />}
        title="Пока никто не лайкнул"
        description="Возвращайтесь позже или посмотрите анкеты сами."
        action={
          <Link href="/discover" className={buttonVariants({ size: "md" })}>
            Смотреть анкеты
          </Link>
        }
      />
    </Card>
  );
}