import { useRef, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import MainHeader from "@/components/layout/MainHeader";
import SectionHeader from "@/components/common/SectionHeader";
import SearchBar from "@/components/common/SearchBar";
import AuthStatus from "@/features/auth/AuthStatus";
import styles from "./SearchPage.module.css";
import { searchService } from "@/services/searchService";
import type { FeedItem } from "@/types/knowpost";
import CourseCard from "@/components/cards/CourseCard";
import LikeFavBar from "@/components/common/LikeFavBar";
import feedStyles from "./HomePage.module.css";

const SearchPage = () => {
  const [q, setQ] = useState("");
  const [tags] = useState(""); // 逗号分隔
  const [size] = useState<number>(20);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [after, setAfter] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const debounceRef = useRef<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const executeSearch = async (keyword: string) => {
    const text = keyword.trim();
    if (!text) return;
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    setSuggestions([]);
    setError(null);
    setSearched(true);
    setQ(text);
    setLoading(true);
    try {
      const resp = await searchService.query({ q: text, size, tags: tags.trim() || undefined });
      setItems(resp.items ?? []);
      setAfter(resp.nextAfter ?? null);
      setHasMore(!!resp.hasMore);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : "搜索暂不可用");
      setItems([]);
      setAfter(null);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout
      header={
        <MainHeader
          headline="搜索社区知文"
          subtitle="按标题、摘要或标签查找公开内容"
          rightSlot={<AuthStatus />}
        >
          <SearchBar
            placeholder="搜索你想学习的知识..."
            value={q}
            suggestions={suggestions}
            suggestLoading={suggestLoading}
            onSuggestionClick={(s) => {
              executeSearch(s);
            }}
            onChange={(val) => {
              setQ(val);
              // 前缀联想：300ms 防抖
              if (debounceRef.current) window.clearTimeout(debounceRef.current);
              debounceRef.current = window.setTimeout(async () => {
                if (!val.trim()) { setSuggestions([]); return; }
                try {
                  setSuggestLoading(true);
                  const resp = await searchService.suggest(val.trim(), 10);
                  setSuggestions(resp.items ?? []);
                } catch {
                  setSuggestions([]);
                } finally {
                  setSuggestLoading(false);
                }
              }, 300);
            }}
            onSubmit={() => executeSearch(q)}
          />
        </MainHeader>
      }
    >
      <>
        {error ? <p role="alert">{error}</p> : null}
        <SectionHeader title="搜索结果" subtitle={loading ? "加载中…" : items.length ? `已加载 ${items.length} 条` : searched ? "没有找到匹配的知文" : "请输入关键词后搜索"} />
        <div className={feedStyles.masonry}>
          {items.map(item => (
            <div key={item.id} className={feedStyles.masonryItem}>
              <CourseCard
                id={item.id}
                title={item.title}
                summary={item.description ?? ""}
                tags={item.tags ?? []}
                isTop={item.isTop}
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
        {hasMore ? (
          <button
            className={styles.loadMoreBtn}
            type="button"
            onClick={async () => {
              if (!q.trim() || !after) return;
              setLoading(true);
              try {
                const resp = await searchService.query({ q: q.trim(), size, tags: tags.trim() || undefined, after });
                setItems(prev => [...prev, ...(resp.items ?? [])]);
                setAfter(resp.nextAfter ?? null);
                setHasMore(!!resp.hasMore);
              } catch {
                // 保持已有数据
              } finally {
                setLoading(false);
              }
            }}
          >加载更多</button>
        ) : null}
      </>
    </AppLayout>
  );
};

export default SearchPage;
