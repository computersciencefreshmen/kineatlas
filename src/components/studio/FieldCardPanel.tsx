import React from 'react';
import {
  AlertTriangle,
  ClipboardCheck,
  Dumbbell,
  Hand,
  Sparkles,
} from 'lucide-react';
import { UI_TEXT } from '../../data/i18n';
import type { Lang, TissueSpec } from '../../types/anatomy';

export interface FieldCardPanelProps {
  tissue: TissueSpec;
  lang: Lang;
}

export const FieldCardPanel: React.FC<FieldCardPanelProps> = ({ tissue, lang }) => {
  const copy = UI_TEXT[lang].fieldCard;
  const card = tissue.fieldCard;
  const chapterCode = `CH ${String(tissue.chapterId).padStart(2, '0')}`;

  return (
    <section
      id="field-card"
      aria-label={copy.title}
      className="scroll-mt-20 overflow-hidden rounded-xl border border-[#E7E1DD] bg-white shadow-[0_8px_24px_rgba(33,29,27,0.04)]"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#E7E1DD] bg-[#F7F2EF] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
        <div>
          <h3 className="text-base font-extrabold tracking-tight text-[#211D1B] sm:text-lg">
            {copy.title}
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-[#6E6761]">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BB4D4D]/25 bg-[#F9ECEC] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#A33D3D]">
            <Sparkles className="h-3 w-3" />
            <span>{copy.badge}</span>
          </span>

          <span className="rounded-md border border-[#E7E1DD] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5E5853]">
            {chapterCode} · {tissue.name[lang]}
          </span>
        </div>
      </div>

      {/* 4 Practical Sections (Balanced 2-column layout on Desktop) */}
      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-2 lg:items-stretch lg:gap-5">
        {/* Left Column: Palpation + Pain Signals + 1-Minute Screening Test */}
        <div className="flex flex-col gap-4">
          {/* 01. Surface Palpation */}
          <div className="rounded-lg border border-[#2E66B8]/20 bg-[#EAF1FB]/55 p-3.5 sm:p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#2E66B8]">
              <span className="inline-flex h-5 min-w-[24px] items-center justify-center rounded bg-[#2E66B8] px-1.5 font-mono text-[10px] font-bold text-white">
                01
              </span>
              <Hand className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.palpationTitle}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#211D1B] sm:text-[13px]">
              {card.palpation[lang]}
            </p>
          </div>

          {/* 02. Common Compensation / Pain Signals */}
          <div className="rounded-lg border border-[#BB4D4D]/20 bg-[#F9ECEC]/55 p-3.5 sm:p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#A33D3D]">
              <span className="inline-flex h-5 min-w-[24px] items-center justify-center rounded bg-[#A33D3D] px-1.5 font-mono text-[10px] font-bold text-white">
                02
              </span>
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.painSignalsTitle}</span>
            </div>
            <ul className="mt-2 space-y-1.5">
              {card.painSignals.map((signal, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs leading-relaxed text-[#211D1B] sm:text-[13px]"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#BB4D4D]" />
                  <span>{signal[lang]}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 03. 1-Minute Screening Test */}
          <div className="flex-1 rounded-lg border border-[#C99A49]/35 bg-[#FBF4E6]/65 p-3.5 sm:p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#9A7127]">
              <span className="inline-flex h-5 min-w-[24px] items-center justify-center rounded bg-[#9A7127] px-1.5 font-mono text-[10px] font-bold text-white">
                03
              </span>
              <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.screeningTitle}</span>
            </div>
            <p className="mt-2 text-xs font-bold text-[#211D1B] sm:text-[13px]">
              {card.screeningTest.name[lang]}
            </p>

            <div className="mt-2 space-y-2 text-xs leading-relaxed text-[#211D1B] sm:text-[13px]">
              <div>
                <span className="mr-1.5 inline-block rounded bg-white/95 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6E6761] ring-1 ring-[#E7E1DD]">
                  {copy.screeningProcedureLabel}
                </span>
                <span>{card.screeningTest.procedure[lang]}</span>
              </div>
              <div>
                <span className="mr-1.5 inline-block rounded bg-[#F9ECEC] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#A33D3D] ring-1 ring-[#BB4D4D]/25">
                  {copy.screeningPositiveLabel}
                </span>
                <span>{card.screeningTest.positiveSign[lang]}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: 04. Activation / Strengthening / Release Prescription */}
        <div className="flex flex-col">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#1E6B4B]">
            <span className="inline-flex h-5 min-w-[24px] items-center justify-center rounded bg-[#1E6B4B] px-1.5 font-mono text-[10px] font-bold text-white">
              04
            </span>
            <Dumbbell className="h-3.5 w-3.5 shrink-0" />
            <span>{copy.prescriptionsTitle}</span>
          </div>

          <div className="mt-2.5 grid flex-1 grid-cols-1 gap-3">
            {card.prescriptions.map((drill, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-2 rounded-lg border border-[#2E8B57]/25 bg-[#EAF6EF]/45 p-3.5 sm:p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="text-xs font-bold leading-snug text-[#211D1B] sm:text-[13px]">
                    <span className="mr-1.5 font-mono text-[11px] text-[#1E6B4B]">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    {drill.title[lang]}
                  </span>
                  <span className="shrink-0 rounded-full border border-[#2E8B57]/30 bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#1E6B4B]">
                    {drill.dosage[lang]}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#5E5853] sm:text-[13px]">
                  <span className="mr-1.5 font-semibold text-[#211D1B]">
                    {copy.cueLabel}:
                  </span>
                  {drill.cue[lang]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
