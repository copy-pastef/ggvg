import { YouTubeSearchResult, AudioSearchResult } from '../types';

// Helper to extract YouTube Video ID from any format (URL, embed, shorts, plain ID)
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  const match = trimmed.match(
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

// Client-side YouTube search with API fallback & direct URL handler
export async function searchYouTubeClient(query: string): Promise<YouTubeSearchResult[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  // 1. Direct YouTube URL or Video ID check
  const extractedId = extractYouTubeVideoId(cleanQuery);
  if (extractedId) {
    let title = `YouTube Video (${extractedId})`;
    let channel = 'YouTube';

    try {
      const oembedRes = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${extractedId}&format=json`);
      if (oembedRes.ok) {
        const oembedData = await oembedRes.json();
        if (oembedData.title) title = oembedData.title;
        if (oembedData.author_name) channel = oembedData.author_name;
      }
    } catch {
      // Fallback to default title
    }

    return [{
      videoId: extractedId,
      audioUrl: `https://www.youtube.com/watch?v=${extractedId}`,
      title,
      artist: channel,
      channel,
      duration: 'Video',
      thumbnail: `https://img.youtube.com/vi/${extractedId}/hqdefault.jpg`,
      coverUrl: `https://img.youtube.com/vi/${extractedId}/hqdefault.jpg`
    }];
  }

  // 2. Try Express server API endpoint if available
  try {
    const apiRes = await fetch('/api/youtube/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: cleanQuery })
    });

    const contentType = apiRes.headers.get('content-type') || '';
    if (apiRes.ok && contentType.includes('application/json')) {
      const data = await apiRes.json();
      if (data.success && Array.isArray(data.results) && data.results.length > 0) {
        return data.results.map((r: any) => ({
          ...r,
          audioUrl: r.audioUrl || (r.videoId ? `https://www.youtube.com/watch?v=${r.videoId}` : ''),
          artist: r.artist || r.channel || 'YouTube Artist'
        }));
      }
    }
  } catch {
    // API unavailable (e.g. static hosting on Vercel)
  }

  // 3. Fallback: Public Invidious / Piped search for YouTube results
  try {
    const invRes = await fetch(`https://inv.tux.pizza/api/v1/search?q=${encodeURIComponent(cleanQuery)}&type=video`);
    if (invRes.ok) {
      const invData = await invRes.json();
      if (Array.isArray(invData) && invData.length > 0) {
        return invData.slice(0, 10).map((v: any) => ({
          videoId: v.videoId,
          audioUrl: `https://www.youtube.com/watch?v=${v.videoId}`,
          title: v.title || 'Untitled Track',
          artist: v.author || 'YouTube Channel',
          channel: v.author || 'YouTube Channel',
          duration: v.lengthSeconds ? `${Math.floor(v.lengthSeconds / 60)}:${(v.lengthSeconds % 60).toString().padStart(2, '0')}` : '3:30',
          thumbnail: v.videoThumbnails?.[0]?.url || `https://img.youtube.com/vi/${v.videoId}/hqdefault.jpg`,
          coverUrl: v.videoThumbnails?.[0]?.url || `https://img.youtube.com/vi/${v.videoId}/hqdefault.jpg`
        }));
      }
    }
  } catch {
    // Invidious fallback failed
  }

  // 4. Fallback: iTunes Music Search API (works on Vercel without API keys)
  try {
    const itunesRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&entity=song&limit=10`);
    if (itunesRes.ok) {
      const itunesData = await itunesRes.json();
      if (itunesData.results && itunesData.results.length > 0) {
        return itunesData.results.map((track: any) => ({
          videoId: `itunes_${track.trackId}`,
          audioUrl: track.previewUrl || 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3',
          title: track.trackName || cleanQuery,
          artist: track.artistName || 'Artist',
          channel: track.artistName || 'Artist',
          duration: track.trackTimeMillis ? `${Math.floor(track.trackTimeMillis / 60000)}:${Math.floor((track.trackTimeMillis % 60000) / 1000).toString().padStart(2, '0')}` : '3:15',
          thumbnail: track.artworkUrl100?.replace('100x100bb', '300x300bb') || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80',
          coverUrl: track.artworkUrl100?.replace('100x100bb', '300x300bb') || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80'
        }));
      }
    }
  } catch {
    // iTunes fallback failed
  }

  return [];
}

// Client-side Audio Music Search with API fallback, direct audio URL handler & iTunes search
export async function searchAudioClient(query: string): Promise<AudioSearchResult[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  // 1. Direct audio file URL or YouTube URL
  if (cleanQuery.startsWith('http://') || cleanQuery.startsWith('https://')) {
    const ytId = extractYouTubeVideoId(cleanQuery);
    if (ytId) {
      return [{
        audioUrl: `https://www.youtube.com/watch?v=${ytId}`,
        videoId: ytId,
        title: `YouTube Track (${ytId})`,
        artist: 'YouTube Audio',
        duration: 'Live / Audio',
        genre: 'YouTube Stream',
        coverUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
      }];
    }

    return [{
      audioUrl: cleanQuery,
      title: cleanQuery.split('/').pop()?.replace(/\?.*$/, '') || 'Direct Audio Track',
      artist: 'Custom Stream',
      duration: '3:30',
      genre: 'Direct Stream',
      coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80'
    }];
  }

  // 2. Try Express server API endpoint if available
  try {
    const apiRes = await fetch('/api/audio/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: cleanQuery })
    });

    const contentType = apiRes.headers.get('content-type') || '';
    if (apiRes.ok && contentType.includes('application/json')) {
      const data = await apiRes.json();
      if (data.success && Array.isArray(data.results) && data.results.length > 0) {
        return data.results.map((r: any) => ({
          ...r,
          audioUrl: r.audioUrl || '',
          artist: r.artist || r.channel || 'Music Artist'
        }));
      }
    }
  } catch {
    // API unavailable
  }

  // 3. iTunes Search API (returns real music previews and high resolution artwork, client-side allowed)
  try {
    const itunesRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&media=music&limit=12`);
    if (itunesRes.ok) {
      const itunesData = await itunesRes.json();
      if (itunesData.results && itunesData.results.length > 0) {
        return itunesData.results.map((track: any) => ({
          audioUrl: track.previewUrl || `https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3`,
          title: track.trackName || cleanQuery,
          artist: track.artistName || 'Artist',
          duration: track.trackTimeMillis ? `${Math.floor(track.trackTimeMillis / 60000)}:${Math.floor((track.trackTimeMillis % 60000) / 1000).toString().padStart(2, '0')}` : '0:30',
          genre: track.primaryGenreName || 'Music',
          coverUrl: track.artworkUrl100?.replace('100x100bb', '300x300bb') || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80'
        }));
      }
    }
  } catch {
    // iTunes search error
  }

  // 4. Default fallback tracks if search returns no matches
  return [
    {
      audioUrl: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3',
      title: `${cleanQuery} (Chill Beats)`,
      artist: 'Lofi Producer',
      duration: '2:30',
      genre: 'Lofi',
      coverUrl: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400&auto=format&fit=crop&q=80'
    }
  ];
}
