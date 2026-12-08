export interface ActivityItem {
  id: string;
  kind: 'repo' | 'release';
  repo: string;
  url: string;
  title: string;
  body: string;
  date: string;
}

export interface Owner {
  kind: 'users' | 'orgs';
  name: string;
}

export const OWNERS: Owner[] = [
  { kind: 'users', name: 'Emulator000' },
  { kind: 'orgs', name: 'drftrun' },
  { kind: 'orgs', name: 'turnframe-rs' },
];

interface Repo {
  id: number;
  full_name: string;
  html_url: string;
  description: string | null;
  private: boolean;
  fork: boolean;
  created_at: string;
  pushed_at: string;
}

interface Release {
  id: number;
  name: string | null;
  tag_name: string;
  html_url: string;
  body: string | null;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
}

/** New public repositories and new releases since a date, nothing already drafted. */
export async function fetchActivity(
  since: Date,
  options: { owners?: Owner[]; fetchImpl?: typeof fetch; seen: Set<string>; token?: string },
): Promise<ActivityItem[]> {
  const get = async <T>(path: string): Promise<T> => {
    const response = await (options.fetchImpl ?? fetch)(`https://api.github.com${path}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
    });
    if (!response.ok) throw new Error(`GitHub ${path}: HTTP ${response.status}`);
    return (await response.json()) as T;
  };
  const items: ActivityItem[] = [];
  for (const owner of options.owners ?? OWNERS) {
    const repos = await get<Repo[]>(
      `/${owner.kind}/${owner.name}/repos?per_page=100&sort=pushed&type=public`,
    );
    for (const repo of repos) {
      if (repo.private || repo.fork) continue;
      if (new Date(repo.created_at) >= since) {
        items.push({
          id: `repo:${repo.id}`,
          kind: 'repo',
          repo: repo.full_name,
          url: repo.html_url,
          title: repo.full_name.split('/')[1] ?? repo.full_name,
          body: repo.description ?? '',
          date: repo.created_at.slice(0, 10),
        });
      }
      if (new Date(repo.pushed_at) < since) continue;
      const releases = await get<Release[]>(`/repos/${repo.full_name}/releases?per_page=5`);
      for (const release of releases) {
        if (release.draft || release.prerelease || !release.published_at) continue;
        if (new Date(release.published_at) < since) continue;
        items.push({
          id: `release:${release.id}`,
          kind: 'release',
          repo: repo.full_name,
          url: release.html_url,
          title: `${repo.full_name.split('/')[1]} ${release.name ?? release.tag_name}`,
          body: release.body ?? '',
          date: release.published_at.slice(0, 10),
        });
      }
    }
  }
  return items.filter((item) => !options.seen.has(item.id));
}
