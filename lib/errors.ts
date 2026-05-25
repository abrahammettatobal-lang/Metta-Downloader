export class YtDlpError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: string
  ) {
    super(message);
    this.name = "YtDlpError";
  }
}
