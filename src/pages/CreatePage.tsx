import AppLayout from "@/components/layout/AppLayout";
import MainHeader from "@/components/layout/MainHeader";
import SectionHeader from "@/components/common/SectionHeader";
import TagInput from "@/components/common/TagInput";
import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { knowpostService, uploadToPresigned, computeSha256 } from "@/services/knowpostService";
import AuthStatus from "@/features/auth/AuthStatus";
import { useAuth } from "@/context/AuthContext";
import styles from "./CreatePage.module.css";

const optionalAi = import.meta.env.VITE_ENABLE_OPTIONAL_AI === "true";

const CreatePage = () => {
  const { user, tokens, isLoading } = useAuth();
  const navigate = useNavigate();
  const [tags, setTags] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [visiblePublic, setVisiblePublic] = useState(true);
  const [summary, setSummary] = useState("");
  const [aiSummaryEnabled, setAiSummaryEnabled] = useState(false);
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [postId, setPostId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // 图片直传相关
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<Array<{ url: string; preview: string }>>([]);
  const previewObjects = useRef<string[]>([]);
  const MAX_IMAGES = 15;

  useEffect(() => () => {
    previewObjects.current.forEach(url => URL.revokeObjectURL(url));
  }, []);

  const ensureDraft = async (): Promise<string> => {
    if (postId) return postId;
    const resp = await knowpostService.createDraft();
    const idStr = String(resp.id);
    setPostId(idStr);
    setMessage(`草稿已创建：${idStr}`);
    return idStr;
  };

  const handleSelectImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setMessage(null);
    setImageUploading(true);
    try {
      const id = await ensureDraft();
      const currentCount = uploadedImages.length;
      const remaining = Math.max(0, MAX_IMAGES - currentCount);
      if (remaining <= 0) {
        setError(`最多可选择 ${MAX_IMAGES} 张图片`);
        return;
      }
      const allSelected = Array.from(files);
      const arr = allSelected.slice(0, remaining);
      for (const f of arr) {
        const match = f.name.match(/\.[^.]+$/);
        const ext = match ? match[0] : ".jpg";
        const contentType = f.type;
        const presign = await knowpostService.presign({
          scene: "knowpost_image",
          postId: id,
          contentType,
          ext
        });
        await uploadToPresigned(presign.putUrl, presign.headers, f, tokens?.accessToken);
        const preview = URL.createObjectURL(f);
        previewObjects.current.push(preview);
        setUploadedImages(prev => [...prev, { url: presign.putUrl.split("?")[0], preview }]);
      }
      const ignored = allSelected.length - arr.length;
      setMessage(`图片上传成功：${arr.length} 张${ignored > 0 ? `（已超过上限，忽略 ${ignored} 张）` : ""}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "图片上传失败";
      setError(msg);
    } finally {
      setImageUploading(false);
    }
  };

  const handlePublish = async () => {
    if (!tokens?.accessToken || submitting || imageUploading) return;
    setMessage(null);
    setError(null);
    if (!title.trim()) {
      setError("请填写标题");
      return;
    }
    if (!content.trim()) {
      setError("请填写内容正文");
      return;
    }
    if (summary.trim().length > 50) {
      setError("摘要不能超过50字");
      return;
    }
    setSubmitting(true);
    try {
      // 1) 创建或复用草稿
      const id = await ensureDraft();

      // 2) 预签名上传正文（将文本作为 Markdown 文件上传）
      const file = new File([content], "content.md", { type: "text/markdown" });
      const size = file.size;
      const sha256 = await computeSha256(file);
      const presign = await knowpostService.presign({
        scene: "knowpost_content",
        postId: id,
        contentType: "text/markdown",
        ext: ".md"
      });
      const { etag } = await uploadToPresigned(presign.putUrl, presign.headers, file, tokens.accessToken);

      // 3) 确认正文
      await knowpostService.confirmContent(id, {
        objectKey: presign.objectKey,
        etag,
        size,
        sha256
      });

      // 4) 生成/使用摘要并保存元数据（标题、标签、摘要等）
      const description = summary.trim();
      await knowpostService.update(id, {
        title: title.trim(),
        tags: tags.length ? tags : undefined,
        imgUrls: uploadedImages.map(image => image.url),
        visible: visiblePublic ? "public" : "private",
        isTop: false,
        description: description || undefined
      });

      // 5) 发布
      await knowpostService.publish(id);
      navigate(`/post/${id}`, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "发布失败";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };
  const handleToggleAiSummary = async () => {
    // 切换开关；开启时触发生成
    if (!aiSummaryEnabled) {
      if (!tokens?.accessToken) {
        setError("请先登录以使用 AI 摘要");
        return;
      }
      if (!content.trim()) {
        setError("正文为空，无法生成摘要");
        return;
      }
      setAiSummaryLoading(true);
      setMessage(null);
      setError(null);
      try {
        const resp = await knowpostService.suggestDescription(content, tokens.accessToken);
        const desc = (resp.description ?? "").slice(0, 50);
        setSummary(desc);
        setAiSummaryEnabled(true);
        setMessage("AI 摘要已生成");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "生成失败";
        setError(msg);
      } finally {
        setAiSummaryLoading(false);
      }
    } else {
      setAiSummaryEnabled(false);
    }
  };

  if (!isLoading && !user) return <Navigate to="/login" state={{ from: "/create" }} replace />;

  return (
    <AppLayout
      header={
        <MainHeader
          headline="创建新内容"
          subtitle="分享你的知识，让更多人受益"
          rightSlot={<AuthStatus />}
        />
      }
    >
      <div className={styles.formCard}>
        <SectionHeader title="基本信息" subtitle="精准描述你的内容，帮助同学快速了解" />
        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="title">
              标题 *
            </label>
            <input
              id="title"
              className={styles.input}
              placeholder="输入内容标题"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>
          <div className={`${styles.field} ${styles.fullWidth}`}>
            <label className={styles.label}>配图（可选，可多选）</label>
            <div
              className={styles.uploadBox}
              role="button"
              tabIndex={0}
              onClick={() => {
                if (uploadedImages.length >= MAX_IMAGES) {
                  setError(`最多可选择 ${MAX_IMAGES} 张图片`);
                  return;
                }
                fileInputRef.current?.click();
              }}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click(); }}
            >
              <span>{imageUploading ? "正在上传…" : "点击上传图片"}</span>
              <small>支持 JPEG、PNG、WebP、GIF，最多 {MAX_IMAGES} 张，每张不超过 10 MB（已选 {uploadedImages.length} 张）</small>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className={styles.fileInputHidden}
                onChange={e => handleSelectImages(e.target.files)}
              />
            </div>
            {uploadedImages.length > 0 ? (
              <div className={styles.thumbGrid}>
                {uploadedImages.map(image => (
                  <img key={image.url} src={image.preview} alt="" className={styles.thumb} onClick={() => setPreviewUrl(image.preview)} />
                ))}
              </div>
            ) : null}
          </div>
          <div className={`${styles.field} ${styles.fullWidth}`}>
            <label className={styles.label} htmlFor="content">
              内容正文 *
            </label>
            <textarea
              id="content"
              className={styles.textarea}
              placeholder="写下你的知识内容..."
              value={content}
              onChange={e => setContent(e.target.value)}
            />
          </div>
          <div className={`${styles.field} ${styles.fullWidth}`}>
            <div className={styles.fieldHeader}>
              <label className={styles.label} htmlFor="summary">知识摘要</label>
              {optionalAi ? <div className={styles.headActions}>
                <span>AI 摘要</span>
                <div
                  className={`${styles.inlineSwitch} ${aiSummaryEnabled ? styles.inlineSwitchOn : ""}`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={aiSummaryEnabled}
                  aria-label="AI 摘要开关"
                  onClick={handleToggleAiSummary}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") handleToggleAiSummary(); }}
                />
                {aiSummaryLoading ? <small className={styles.muted}>生成中…</small> : null}
              </div> : null}
            </div>
            <textarea
              id="summary"
              className={styles.textarea}
              placeholder="填写内容摘要（50字以内）"
              value={summary}
              onChange={e => setSummary(e.target.value)}
            />
            <small className={summary.trim().length > 50 ? styles.charCountOver : styles.charCount}>
              {summary.trim().length} / 50
            </small>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="tags">
              标签
            </label>
            <TagInput
              id="tags"
              value={tags}
              onChange={setTags}
              placeholder="输入标签后按回车"
            />
          </div>
          <div className={`${styles.field} ${styles.fullWidth}`}>
            <div
              className={styles.toggle}
              role="button"
              tabIndex={0}
              onClick={() => setVisiblePublic(prev => !prev)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setVisiblePublic(prev => !prev); }}
            >
              <div>
                <div className={styles.label}>可见范围</div>
                <small>{visiblePublic ? "公开" : "私密"}</small>
              </div>
              <div className={`${styles.switch} ${visiblePublic ? styles.switchOn : ""}`} aria-hidden="true" />
            </div>
          </div>
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.submit} onClick={handlePublish} disabled={submitting || imageUploading || !user}>
            {submitting ? "发布中…" : "发布"}
          </button>
        </div>
        {error ? <div className={styles.error}>{error}</div> : null}
        {message ? <div className={styles.success}>{message}</div> : null}
        {previewUrl ? (
          <div className={styles.previewOverlay} onClick={() => setPreviewUrl(null)}>
            <img src={previewUrl} className={styles.previewImage} alt="预览" />
          </div>
        ) : null}
      </div>
    </AppLayout>
  );
};

export default CreatePage;
