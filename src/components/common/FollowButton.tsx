import { useEffect, useState } from "react";
import { relationService } from "@/services/relationService";
import { useAuth } from "@/context/AuthContext";
import styles from "./FollowButton.module.css";

type FollowButtonProps = {
  targetUserId?: number | string;
  compact?: boolean;
};

const FollowButton = ({ targetUserId, compact }: FollowButtonProps) => {
  const { tokens } = useAuth();
  const [loading, setLoading] = useState(false);
  const [following, setFollowing] = useState(false);
  const [mutual, setMutual] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      if (!targetUserId || !tokens?.accessToken) return;
      try {
        const s = await relationService.status(targetUserId, tokens.accessToken);
        setFollowing(s.following);
        setMutual(s.mutual);
      } catch (e) {
        // 静默失败
      }
    };
    run();
  }, [targetUserId, tokens?.accessToken]);

  if (!targetUserId) return null;
  // 未登录不显示关注按钮
  if (!tokens?.accessToken) return null;

  const onClick = async () => {
    if (!tokens?.accessToken) return;
    setLoading(true);
    setError(null);
    try {
      if (following) {
        await relationService.unfollow(targetUserId, tokens.accessToken);
      } else {
        await relationService.follow(targetUserId, tokens.accessToken);
      }
      const status = await relationService.status(targetUserId, tokens.accessToken);
      setFollowing(status.following);
      setMutual(status.mutual);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : "关注操作失败");
    } finally {
      setLoading(false);
    }
  };

  const className = `${styles.btn} ${following ? styles.following : ""}`;
  const label = following ? "已关注" : "关注";

  return (
    <><button type="button" className={className} onClick={onClick} disabled={loading} aria-pressed={following}>
      <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {following ? (
          <path d="M20 6L9 17l-5-5" />
        ) : (
          <path d="M12 5v14M5 12h14" />
        )}
      </svg>
      {label}
      {mutual ? <span className={styles.mutualBadge}>互关</span> : null}
    </button>{error ? <span role="alert">{error}</span> : null}</>
  );
};

export default FollowButton;
