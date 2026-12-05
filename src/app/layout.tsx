import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'After Demo — 공개 GitHub 근거 기반 개인 경험 카드 · 면접 답변 준비',
  description:
    '해커톤·팀 프로젝트의 공개 GitHub 기록과 본인 회고를 근거 중심으로 정리해 수정 가능한 개인 경험 카드, Markdown, 선택적 면접 답변 초안을 만드는 MVP입니다.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
