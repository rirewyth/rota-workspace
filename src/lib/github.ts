import type { GitHubActivity } from '../types/workspace';

const GH_TOKEN_KEY = 'rota_workspace_gh_token';

export function getSavedGitHubToken(): string {
  try {
    return sessionStorage.getItem(GH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function saveGitHubToken(token: string): void {
  try {
    if (token.trim()) sessionStorage.setItem(GH_TOKEN_KEY, token.trim());
    else sessionStorage.removeItem(GH_TOKEN_KEY);
  } catch {
    // ignore
  }
}

function extractTaskKey(text: string): string | undefined {
  const match = text.match(/\b([A-Z]{2,5}-\d{1,5})\b/);
  return match?.[1];
}

function relativeTime(iso?: string): string {
  if (!iso) return '';
  const diffMin = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (diffMin < 60) return `${diffMin} dk önce`;
  const hrs = Math.round(diffMin / 60);
  if (hrs < 24) return `${hrs} saat önce`;
  return `${Math.round(hrs / 24)} gün önce`;
}

export async function fetchGitHubActivities(
  repoName: string,
  token?: string
): Promise<{ items: GitHubActivity[]; error?: string }> {
  const cleanRepo = repoName.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '');
  if (!cleanRepo || !cleanRepo.includes('/')) {
    return { items: [], error: 'Geçerli bir GitHub depo adı tanımlanmamış (ör. sahip/depo).' };
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  const activeToken = (token || getSavedGitHubToken()).trim();
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  try {
    const [commitsRes, pullsRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${cleanRepo}/commits?per_page=8`, { headers }),
      fetch(`https://api.github.com/repos/${cleanRepo}/pulls?state=all&per_page=6`, { headers }),
    ]);

    if (commitsRes.status === 404 || commitsRes.status === 401 || commitsRes.status === 403) {
      return {
        items: [],
        error:
          'Depo gizli (private) veya GitHub API limitinde. Gizli repo akışını görmek için aşağıdan salt-okunur GitHub token bağlayabilirsin.',
      };
    }

    const commits = commitsRes.ok ? ((await commitsRes.json()) as Array<Record<string, unknown>>) : [];
    const pulls = pullsRes.ok ? ((await pullsRes.json()) as Array<Record<string, unknown>>) : [];

    const items: GitHubActivity[] = [];

    if (Array.isArray(pulls)) {
      for (const pr of pulls) {
        const title = String(pr.title || '');
        const user = (pr.user || {}) as { login?: string; avatar_url?: string };
        const head = (pr.head || {}) as { ref?: string };
        items.push({
          id: `pr-${String(pr.id)}`,
          repo: cleanRepo,
          type: 'PR',
          ref: `#${String(pr.number)}`,
          branch: head.ref || 'main',
          title,
          authorName: user.login || 'GitHub',
          authorAvatar: user.avatar_url,
          status: pr.merged_at ? 'Merged' : pr.state === 'open' ? 'Open PR' : 'Closed',
          url: String(pr.html_url || '#'),
          taskKey: extractTaskKey(title),
          time: relativeTime(String(pr.updated_at || pr.created_at || '')),
        });
      }
    }

    if (Array.isArray(commits)) {
      for (const cm of commits) {
        const commitObj = (cm.commit || {}) as {
          message?: string;
          author?: { name?: string; date?: string };
        };
        const authorObj = (cm.author || {}) as { login?: string; avatar_url?: string };
        const firstLine = String(commitObj.message || '').split('\n')[0];
        items.push({
          id: `cm-${String(cm.sha)}`,
          repo: cleanRepo,
          type: 'Commit',
          ref: String(cm.sha || '').slice(0, 7),
          branch: 'main',
          title: firstLine,
          authorName: authorObj.login || commitObj.author?.name || 'Geliştirici',
          authorAvatar: authorObj.avatar_url,
          status: 'Committed',
          url: String(cm.html_url || '#'),
          taskKey: extractTaskKey(firstLine),
          time: relativeTime(commitObj.author?.date),
        });
      }
    }

    return { items };
  } catch (err) {
    return {
      items: [],
      error: `GitHub API bağlantısı kurulamadı: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
