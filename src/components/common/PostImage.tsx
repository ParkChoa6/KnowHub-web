import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { fetchPostAsset, isLocalAsset } from "@/services/knowpostService";

type PostImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string;
  accessToken?: string;
};

const PostImage = ({ src, accessToken, ...props }: PostImageProps) => {
  const [resolved, setResolved] = useState<{ source: string; blob: string } | null>(null);
  const authenticated = !!accessToken && isLocalAsset(src);

  useEffect(() => {
    if (!authenticated) return;
    const controller = new AbortController();
    let objectUrl: string | undefined;
    fetchPostAsset(src, accessToken, controller.signal)
      .then(response => {
        if (!response.ok) throw new Error("图片暂不可读取");
        return response.blob();
      })
      .then(blob => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setResolved({ source: src, blob: objectUrl });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResolved(null);
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [accessToken, authenticated, src]);

  if (authenticated && resolved?.source !== src) return null;
  return <img {...props} src={authenticated ? resolved?.blob : src} />;
};

export default PostImage;
