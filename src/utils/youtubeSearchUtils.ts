import type { Song, YTVideoResult, SimilarityCandidate } from '../types';
import { parseYTDuration, formatDuration, calculateSimilarityScore, extractVersions } from './youtube';

export const fetchYouTubeVideos = async (
  youtubeApiKey: string,
  searchKeyword: string,
  minViews: number
): Promise<YTVideoResult[]> => {
  const searchRes = await fetch(
    `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=50&q=${encodeURIComponent(searchKeyword)}&type=video&key=${youtubeApiKey}`
  );
  const searchData = await searchRes.json();

  if (!searchData.items) {
    throw new Error(searchData.error?.message || '検索結果がありません');
  }

  const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',');
  const vidRes = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,statistics&id=${videoIds}&key=${youtubeApiKey}`
  );
  const vidData = await vidRes.json();

  const fetchedResults: YTVideoResult[] = [];

  vidData.items.forEach((item: any) => {
    const durationSeconds = parseYTDuration(item.contentDetails.duration);
    const views = parseInt(item.statistics.viewCount || '0');

    // 1分未満または8分以上を除外
    if (durationSeconds < 60 || durationSeconds >= 480) return;

    // 最低再生回数フィルタ
    if (minViews > 0) {
      if (minViews === 10000000 && views < 8000000) return;
      if (minViews === 100000000 && views < 80000000) return;
    }

    const snippet = searchData.items.find((si: any) => si.id.videoId === item.id).snippet;

    fetchedResults.push({
      id: item.id,
      title: snippet.title,
      url: `https://youtu.be/${item.id}`,
      views: views,
      publishedAt: snippet.publishedAt.split('T')[0],
      channelTitle: snippet.channelTitle,
      durationFormatted: formatDuration(durationSeconds),
      durationSeconds: durationSeconds,
    });
  });

  return fetchedResults;
};

export const buildSimilarityCandidates = (
  newResults: YTVideoResult[],
  songs: Song[],
  keyword: string
): SimilarityCandidate[] => {
  const existingVideos: YTVideoResult[] = songs.flatMap(s =>
    s.id.split(',').map(vidId => ({
      id: vidId,
      title: s.title,
      url: `https://youtu.be/${vidId}`,
      views: 0,
      publishedAt: '',
      channelTitle: '',
      durationFormatted: '',
      durationSeconds: 0,
    }))
  );

  const allComparePool = [...newResults, ...existingVideos];

  let groupIdCounter = 1;
  const candidates: SimilarityCandidate[] = newResults.map(r => {
    const v = extractVersions(r.title);
    return {
      ...r,
      similarityScore: 0,
      similarityReasons: [],
      isWarning: false,
      isCover: v.isCover,
      isLive: v.isLive,
      isRemix: v.isRemix,
      groupId: '',
      isAlreadyMerged: songs.some(s => s.id.includes(r.id))
    };
  });

  for (let i = 0; i < candidates.length; i++) {
    if (candidates[i].groupId !== '') continue;

    let foundSimilar = false;
    for (let j = 0; j < allComparePool.length; j++) {
      if (candidates[i].id === allComparePool[j].id) continue;

      const sim = calculateSimilarityScore(candidates[i], allComparePool[j], keyword);
      if (sim.score >= 70) {
        if (!foundSimilar) {
          candidates[i].groupId = `g${groupIdCounter}`;
          foundSimilar = true;
        }
        const matchIdx = candidates.findIndex(c => c.id === allComparePool[j].id);
        if (matchIdx !== -1) {
          candidates[matchIdx].groupId = `g${groupIdCounter}`;
          candidates[matchIdx].similarityScore = sim.score;
          candidates[matchIdx].similarityReasons = sim.reasons;
          candidates[matchIdx].isWarning = sim.isWarning;
        }
      }
    }
    if (foundSimilar) groupIdCounter++;
  }

  return candidates;
};

export const hasMergeWarning = (itemsToMerge: SimilarityCandidate[]): boolean => {
  let warningTriggered = false;
  itemsToMerge.forEach(i => {
    if (i.isCover || i.isRemix || i.isAlreadyMerged) warningTriggered = true;
    if (i.similarityScore < 85 && i.similarityScore > 0) warningTriggered = true;
  });

  const hasLive = itemsToMerge.some(i => i.isLive);
  const hasNormal = itemsToMerge.some(i => !i.isLive);
  if (hasLive && hasNormal) warningTriggered = true;

  const times = itemsToMerge.map(i => i.durationSeconds);
  const maxDiff = Math.max(...times) - Math.min(...times);
  if (maxDiff >= 60) warningTriggered = true;

  return warningTriggered;
};
