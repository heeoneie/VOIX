// 앞에서부터 브라우저가 지원하는 첫 형식을 쓴다. 구형 Safari는 webm 녹음을 지원하지 않는다
const CANDIDATES = ["audio/webm;codecs=opus", "audio/mp4"];

export function pickRecordingMimeType(
  isSupported: (type: string) => boolean
): string | undefined {
  return CANDIDATES.find(isSupported);
}
