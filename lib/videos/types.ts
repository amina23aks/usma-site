export type PublicVideo = { id: string; title: string; youtubeId: string };
export type AdminVideo = PublicVideo & {
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
};
export type VideoPage = {
  videos: AdminVideo[];
  total: number;
  page: number;
  pages: number;
  featuredIds: string[];
};
