import { logger } from '../../utils/logger.js';

export function parseRobotsTxt(rawText = '', userAgent = 'WebAccessBot') {
  const lines = rawText.split(/\r?\n/);
  const groups = [];
  let currentAgents = [];
  let currentRules = [];

  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;

    const directive = line.slice(0, colonIndex).trim().toLowerCase();
    const value = line.slice(colonIndex + 1).trim();

    if (directive === 'user-agent') {
      if (currentRules.length > 0 && currentAgents.length > 0) {
        groups.push({ agents: currentAgents, rules: currentRules });
        currentAgents = [];
        currentRules = [];
      }
      currentAgents.push(value.toLowerCase());
    } else if (directive === 'disallow' || directive === 'allow') {
      currentRules.push({ type: directive, path: value });
    } else if (directive === 'crawl-delay') {
      const sec = Number(value);
      if (Number.isFinite(sec) && sec > 0) {
        currentRules.push({ type: 'crawl-delay', seconds: sec });
      }
    }
  }

  if (currentAgents.length > 0) {
    groups.push({ agents: currentAgents, rules: currentRules });
  }

  const uaLower = userAgent.toLowerCase();
  const specific = groups.filter((g) => g.agents.some((a) => uaLower.includes(a) && a !== '*'));
  const wildcard = groups.filter((g) => g.agents.includes('*'));
  const activeGroups = specific.length > 0 ? specific : wildcard;

  const pathRules = [];
  let crawlDelayMs = 0;

  for (const group of activeGroups) {
    for (const rule of group.rules) {
      if (rule.type === 'crawl-delay') {
        crawlDelayMs = Math.max(crawlDelayMs, Math.min(rule.seconds * 1000, 5000));
      } else if (rule.path !== '') {
        pathRules.push(rule);
      }
    }
  }

  return {
    crawlDelayMs,
    isAllowed(targetUrl) {
      let pathname = '/';
      try {
        const parsed = new URL(targetUrl);
        pathname = parsed.pathname + parsed.search;
      } catch {
        pathname = targetUrl;
      }

      let bestMatch = null;
      for (const rule of pathRules) {
        if (pathname.startsWith(rule.path)) {
          if (!bestMatch || rule.path.length > bestMatch.path.length) {
            bestMatch = rule;
          }
        }
      }

      if (!bestMatch) return true;
      return bestMatch.type === 'allow';
    },
  };
}

export async function fetchRobotsPolicy(origin, userAgent = 'WebAccessBot') {
  const robotsUrl = `${origin}/robots.txt`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetch(robotsUrl, {
      headers: { 'User-Agent': `${userAgent}/1.0` },
      signal: controller.signal,
    });
    if (!response.ok) {
      return parseRobotsTxt('', userAgent);
    }
    const text = await response.text();
    return parseRobotsTxt(text, userAgent);
  } catch (err) {
    logger.info(`robots.txt unavailable for ${origin} (${err.message}); proceeding with rate limit.`);
    return parseRobotsTxt('', userAgent);
  } finally {
    clearTimeout(timer);
  }
}
