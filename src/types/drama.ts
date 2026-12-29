export type DramaCategory = 'all' | 'short_vertical' | 'kdrama' | 'cdrama' | 'indonesia';

export type DramaGenre = 
  | 'Romantis'
  | 'Balas Dendam'
  | 'CEO & Pewaris'
  | 'Pernikahan Kontrak'
  | 'Keluarga & Rahasia'
  | 'Fantasi & Reinkarnasi'
  | 'Misteri & Thriller'
  | 'Komedi';

export interface DanmakuComment {
  id: string;
  timeSec: number;
  text: string;
  color?: string;
  senderName?: string;
}

export interface StoryChoice {
  id: string;
  prompt: string;
  options: {
    label: string;
    description: string;
    outcomeSummary: string;
    nextEpisodeId?: string;
  }[];
}

export interface Episode {
  id: string;
  episodeNumber: number;
  title: string;
  duration: string;
  durationSec: number;
  thumbnail: string;
  videoUrl: string;
  isVip: boolean;
  costCoins: number;
  synopsis: string;
  choices?: StoryChoice;
  danmaku: DanmakuComment[];
  localVideoId?: string;
  isLocalOnly?: boolean;
  isUserUploaded?: boolean;
}

export interface CastMember {
  name: string;
  role: string;
  avatar: string;
}

export interface UserReview {
  id: string;
  userName: string;
  userAvatar: string;
  rating: number;
  date: string;
  comment: string;
  likes: number;
}

export interface Drama {
  id: string;
  title: string;
  originalTitle?: string;
  tagline: string;
  synopsis: string;
  category: DramaCategory;
  genres: DramaGenre[];
  posterUrl: string;
  backdropUrl: string;
  rating: number;
  views: string;
  totalEpisodes: number;
  status: 'Tamat' | 'On-going' | 'Baru';
  releaseYear: number;
  country: string;
  matchScore: number;
  isTrending?: boolean;
  isTop10?: number; // 1-10 rank
  episodes: Episode[];
  cast: CastMember[];
  reviews: UserReview[];
  isUserUploaded?: boolean;
  isPublic?: boolean;
  createdAt?: number;
  ownerId?: string;
}
