import { getYouTubeVideoId } from "@/lib/youtube";
export function CourseIntroVideo({ url, title }: { url: string; title: string }) {
  let parsed: URL; try { parsed = new URL(url); } catch { return null; }
  if (!["https:", "http:"].includes(parsed.protocol)) return null;
  const id = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtu.be"].includes(parsed.hostname) ? getYouTubeVideoId(url) : null;
  if (id) return <iframe className="my-6 aspect-video w-full rounded-xl" title={`فيديو تعريفي: ${title}`} src={`https://www.youtube-nocookie.com/embed/${id}`} allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />;
  if (/\.(mp4|webm)(?:$|\?)/i.test(url)) return <video className="my-6 aspect-video w-full rounded-xl" controls preload="metadata" aria-label={`فيديو تعريفي: ${title}`} src={url} />;
  return <a className="my-6 block underline" href={url} target="_blank" rel="noopener noreferrer">شاهد الفيديو التعريفي — {title}</a>;
}
