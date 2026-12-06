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
      <div className="flex flex-col gap-3 border-b border-[#E7E1DD] bg-[#F7F2EF] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-extrabold tracking-tight text-[#211D1B] sm:text-lg">
            {copy.title}
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-[#5E5853]">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BB4D4D]/25 bg-[#F9ECEC] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#BB4D4D]">
            <Sparkles className="h-3 w-3" />
            <span>{copy.badge}</span>
          </span>

          <span className="rounded-md border border-[#E7E1DD] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5E5853]">
            {chapterCode} · {tissue.name[lang]}
          </span>
        </div>
      </div>

      {/* 4 Practical Sections (Balanced 2-column layout on Desktop) */}
      <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2 lg:items-stretch lg:gap-5">
        {/* Left Column: Palpation + Pain Signals + 1-Minute Screening Test */}
        <div className="flex flex-col gap-4">
          {/* 1. Surface Palpation */}
          <div className="rounded-lg border border-[#2E66B8]/20 bg-[#EAF1FB]/55 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2E66B8]">
              <Hand className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.palpationTitle}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#211D1B]">
              {card.palpation[lang]}
            </p>
          </div>

          {/* 2. Common Compensation / Pain Signals */}
          <div className="rounded-lg border border-[#BB4D4D]/20 bg-[#F9ECEC]/55 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#A33D3D]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.painSignalsTitle}</span>
            </div>
            <ul className="mt-2 space-y-1.5">
              {card.painSignals.map((signal, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs leading-relaxed text-[#211D1B]"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#BB4D4D]" />
                  <span>{signal[lang]}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. 1-Minute Screening Test */}
          <div className="flex-1 rounded-lg border border-[#C99A49]/30 bg-[#FBF4E6]/65 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9A7127]">
              <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.screeningTitle}</span>
            </div>
            <p className="mt-1.5 text-xs font-bold text-[#211D1B]">
              {card.screeningTest.name[lang]}
            </p>

            <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#211D1B]">
              <div>
                <span className="mr-1.5 inline-block rounded bg-white/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5E5853] ring-1 ring-[#E7E1DD]">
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

        {/* Right Column: Activation / Strengthening / Release Prescription */}
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2E8B57]">
            <Dumbbell className="h-3.5 w-3.5 shrink-0" />
            <span>{copy.prescriptionsTitle}</span>
          </div>

          <div className="mt-2 grid flex-1 grid-cols-1 gap-2.5">
            {card.prescriptions.map((drill, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-lg border border-[#2E8B57]/20 bg-[#EAF6EF]/45 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#211D1B]">
                    {idx + 1}. {drill.title[lang]}
                  </span>
                  <span className="rounded-full border border-[#2E8B57]/25 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#2E8B57]">
                    {drill.dosage[lang]}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5E5853]">
                  <span className="mr-1 font-semibold text-[#211D1B]">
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
