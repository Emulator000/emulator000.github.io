export interface LinkedInPost {
  url: string;
  text: string;
  date: string;
}

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/** Reads the text of a public LinkedIn post from its page. Nothing that needs a login. */
export async function fetchPublicPost(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<LinkedInPost> {
  const parsed = new URL(url);
  if (parsed.hostname !== 'www.linkedin.com' && parsed.hostname !== 'linkedin.com') {
    throw new Error('only LinkedIn addresses are accepted');
  }
  if (!/^\/(posts|feed\/update)\//.test(parsed.pathname))
    throw new Error('the address is not a LinkedIn post');
  const response = await fetchImpl(parsed.toString(), {
    headers: { 'User-Agent': 'Mozilla/5.0 (site draft pipeline)' },
  });
  if (!response.ok) throw new Error(`LinkedIn: HTTP ${response.status}`);
  const page = await response.text();
  const meta = (name: string) =>
    new RegExp(`<meta[^>]+(?:property|name)="${name}"[^>]+content="([^"]*)"`, 'i').exec(page)?.[1];
  const text = meta('og:description');
  if (!text) throw new Error('the post has no public text');
  const published = meta('article:published_time') ?? /"datePublished":"([^"]+)"/.exec(page)?.[1];
  return {
    url: parsed.toString(),
    text: decode(text),
    date: (published ?? new Date().toISOString()).slice(0, 10),
  };
}
