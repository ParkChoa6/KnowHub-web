import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import MainHeader from "@/components/layout/MainHeader";
import CourseCard from "@/components/cards/CourseCard";
import LikeFavBar from "@/components/common/LikeFavBar";
import { CreateIcon } from "@/components/icons/Icon";
import { knowpostService } from "@/services/knowpostService";
import AuthStatus from "@/features/auth/AuthStatus";
import { useAuth } from "@/context/AuthContext";
import type { FeedItem } from "@/types/knowpost";
import styles from "./HomePage.module.css";

const HomePage = () => {
  const { tokens } = useAuth();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const resp = await knowpostService.feed(page, 12, tokens?.accessToken ?? null);
        if (!cancelled) {
          setItems(resp.items ?? []);
          setHasMore(resp.hasMore);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "加载失败";
        if (!cancelled) setError(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [page, tokens?.accessToken]);

  return (
    <AppLayout
      variant="cardless"
      header={
        <MainHeader
          headline="技术知识社区"
          subtitle="阅读技术笔记，分享项目实践"
          rightSlot={<AuthStatus />}
        />
      }
    >
      <section className={styles.feed} aria-labelledby="latest-posts">
        <div className={styles.feedHeading}>
          <h2 id="latest-posts">最新知文</h2>
          <Link className="primary-button" to="/create">
            <CreateIcon width={17} height={17} aria-hidden="true" />
            发布知文
          </Link>
        </div>
        {error ? <p className={styles.error} role="alert">{error}</p> : null}
        {items.length > 0 ? (
          <div className={styles.masonry}>
            {items.map(item => (
              <div key={item.id} className={styles.masonryItem}>
                <CourseCard
                  id={item.id}
                  title={item.title}
                  summary={item.description ?? ""}
                  tags={item.tags ?? []}
                  authorTags={(() => {
                    try {
                      return item.tagJson ? (JSON.parse(item.tagJson) as unknown[]).filter((t) => typeof t === "string") as string[] : [];
                    } catch {
                      return [];
                    }
                  })()}
                  teacher={{ name: item.authorNickname, avatarUrl: item.authorAvatar ?? item.authorAvator }}
                  coverImage={item.coverImage}
                  to={`/post/${item.id}`}
                  footerExtra={<LikeFavBar entityId={item.id} compact initialCounts={{ like: item.likeCount ?? 0, fav: item.favoriteCount ?? 0 }} initialState={{ liked: item.liked, faved: item.faved }} />}
                />
              </div>
            ))}
          </div>
        ) : null}
        {loading ? <p className={styles.status} role="status">正在加载知文…</p> : null}
        {!loading && !error && items.length === 0 ? <p className={styles.status}>这一页暂无知文</p> : null}
        <nav className={styles.pagination} aria-label="Feed 分页">
          <button type="button" className="ghost-button" disabled={page === 1 || loading}
            onClick={() => setPage(current => current - 1)}>上一页</button>
          <span>第 {page} 页</span>
          <button type="button" className="ghost-button" disabled={!hasMore || loading}
            onClick={() => setPage(current => current + 1)}>下一页</button>
        </nav>
      </section>
    </AppLayout>
  );
};

export default HomePage;
