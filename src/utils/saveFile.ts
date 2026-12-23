interface HostDownloads {
  save: (file: { filename: string; data: Blob }) => Promise<unknown>;
}
interface HostWindow {
  claude?: { use?: (name: string) => Promise<unknown> };
}

/** Trao một file văn bản cho người chơi. Trả về false nếu trang chủ quản không cho tải hoặc người chơi từ chối. */
export async function saveTextFile(filename: string, text: string): Promise<boolean> {
  const data = new Blob([text], { type: 'application/json' });
  const host = (window as unknown as HostWindow).claude;
  if (host?.use) {
    try {
      const downloads = (await host.use('downloads')) as HostDownloads | null;
      if (!downloads) return false;
      await downloads.save({ filename, data });
      return true;
    } catch {
      return false;
    }
  }
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
