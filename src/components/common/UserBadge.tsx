import styles from "./UserBadge.module.css";
import Avatar from "./Avatar";

type UserBadgeProps = {
  name: string;
  alias?: string;
  avatarUrl?: string;
};

const UserBadge = ({ name, alias, avatarUrl }: UserBadgeProps) => {
  return (
    <div className={styles.badge}>
      <div className={styles.avatar}>
        <Avatar name={name} src={avatarUrl} imageClassName={styles.avatarImg} />
      </div>
      <div className={styles.meta}>
        <span className={styles.name}>{name}</span>
        {alias ? <span className={styles.alias}>{alias}</span> : null}
      </div>
    </div>
  );
};

export default UserBadge;
