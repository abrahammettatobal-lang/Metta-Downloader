export type DownloadFormat = "mp3" | "mp4";

export type JobStatus =
  | "idle"
  | "fetching_metadata"
  | "downloading"
  | "converting"
  | "ready"
  | "error"
  | "expired";

export interface VideoMetadata {
  id: string;
  title: string;
  thumbnail: string;
  duration: number;
  channel: string;
  url: string;
  isLive: boolean;
}

export interface DownloadJob {
  id: string;
  ip: string;
  status: JobStatus;
  progress: number;
  format: DownloadFormat;
  metadata: VideoMetadata;
  input: string;
  filePath: string | null;
  fileName: string | null;
  fileSize: number | null;
  logs: string[];
  error: string | null;
  providerUsed: string | null;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

export interface ApiError {
  error: string;
  code?: string;
}

export interface MetadataResponse {
  results: VideoMetadata[];
}

export interface DownloadStartResponse {
  jobId: string;
}

export interface ProgressResponse {
  id: string;
  status: JobStatus;
  progress: number;
  logs: string[];
  error: string | null;
  fileName: string | null;
  fileSize: number | null;
  savePath: string | null;
  providerUsed: string | null;
}

export interface DownloadRequest {
  format: DownloadFormat;
  metadata: VideoMetadata;
}

export interface MetadataRequest {
  input: string;
}

export interface HistoryItem {
  id: string;
  videoId: string;
  title: string;
  thumbnail: string;
  channel: string;
  duration: number;
  format: DownloadFormat;
  timestamp: number;
}
