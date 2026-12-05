'use client';

import { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { GEMINI_MODEL_OPTIONS, type GeminiModelId } from '@/lib/types';

interface ByokPanelProps {
  apiKey: string;
  onApiKeyChange: (next: string) => void;
  onClearKey: () => void;
  model: GeminiModelId;
  onModelChange: (next: GeminiModelId) => void;
}

export function ByokPanel({
  apiKey,
  onApiKeyChange,
  onClearKey,
  model,
  onModelChange,
}: ByokPanelProps) {
  const [showKey, setShowKey] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);
  const hasKey = apiKey.trim().length > 0;

  const handleClear = () => {
    onClearKey();
    setShowKey(false);
    setClearedNotice(true);
    setTimeout(() => setClearedNotice(false), 3000);
  };

  return (
    <section
      aria-label="Gemini BYOK 설정"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <KeyRound className="h-4 w-4 text-indigo-600" />
            Gemini API 키 (선택 · BYOK)
          </span>
          {hasKey ? (
            <span
              data-testid="ai-mode-badge"
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Gemini BYOK 연결 준비 (세션 메모리 전용)
            </span>
          ) : (
            <span
              data-testid="ai-mode-badge"
              className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200"
            >
              AI 미실행 (규칙 기반 정리·편집 모드)
            </span>
          )}
          {clearedNotice && (
            <span
              data-testid="key-cleared-notice"
              className="text-xs font-medium text-slate-600"
            >
              세션 메모리에서 키를 지웠습니다.
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex items-center">
            <input
              id="gemini-api-key-input"
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => onApiKeyChange(e.target.value)}
              placeholder="Gemini API 키 입력 (없으면 규칙 기반 체험)"
              autoComplete="off"
              spellCheck={false}
              aria-label="Gemini API 키"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 py-1.5 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-64"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? 'API 키 숨기기' : 'API 키 보기'}
              className="absolute right-2 rounded p-1 text-slate-500 hover:text-slate-700"
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <select
            id="gemini-model-select"
            aria-label="Gemini 모델 선택"
            value={model}
            onChange={(e) => onModelChange(e.target.value as GeminiModelId)}
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            {GEMINI_MODEL_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label} ({opt.id})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleClear}
            disabled={!hasKey}
            data-testid="clear-api-key-btn"
            className="inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" />
            키 지우기
          </button>
        </div>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
        입력한 키는 현재 브라우저 세션 메모리에서만 유지되며{' '}
        <strong className="font-medium text-slate-700">
          저장소·로컬 스토리지·쿠키·URL·서버 로그·오류 응답·Markdown 결과에 절대 저장하거나 노출하지 않습니다.
        </strong>{' '}
        서버 API 라우트 호출 시 요청 처리 중에만 일회성으로 사용하고 즉시 폐기합니다. 키가 없어도 모든
        핵심 정리·편집·내보내기 기능을 규칙 기반 모드로 체험할 수 있습니다.
      </p>
    </section>
  );
}
