export const noticeKinds = [
  "loadFailed",
  "signedOut",
  "artifactUpdated",
  "libraryUpdated",
  "attemptSwitched",
  "startedOver",
] as const;

type NoticeKind = (typeof noticeKinds)[number];

export interface NoticeSource {
  readonly notices: Partial<Record<NoticeKind, boolean>> & {
    readonly lostAnswers?: readonly string[];
  };
  readonly questions?: readonly { id: string; number: number }[];
  retry(): void;
  undoStartOver?(): void;
  subscribe(listener: () => void): () => void;
}

let pageSource: NoticeSource | undefined;
const waitingForSource: ((source: NoticeSource) => void)[] = [];

export function publishNoticeSource(source: NoticeSource): void {
  pageSource = source;
  for (const connect of waitingForSource.splice(0)) connect(source);
}

export function whenNoticeSourceStarts(connect: (source: NoticeSource) => void): void {
  if (pageSource === undefined) waitingForSource.push(connect);
  else connect(pageSource);
}
