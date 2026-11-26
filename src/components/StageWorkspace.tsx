import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  FileCheck2,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { STAGE_PROMPTS_CONFIG } from '../config/stagePrompts';
import type {
  DynamicTableData,
  StageId,
  StageOutputPayload,
  StageState,
  UploadedProcessDocument,
} from '../types/workflow';
import {
  exportMatrixToCsv,
  hasStageOutputContent,
  serializeOutputForNextStage,
} from '../utils/documentUtils';
import { DynamicOutputEditor } from './DynamicOutputEditor';

interface StageWorkspaceProps {
  stage: StageState;
  allStages: Record<StageId, StageState>;
  uploadedDocument: UploadedProcessDocument | null;
  onChangePrompt: (stageId: StageId, prompt: string) => void;
  onResetPromptToConfig: (stageId: StageId) => void;
  onRunStage: (stageId: StageId, isRegenerate: boolean) => void;
  onUpdateOutput: (stageId: StageId, nextOutput: StageOutputPayload) => void;
  onApproveAndContinue: (stageId: StageId) => void;
  onJumpToStage: (stageId: StageId) => void;
}

export function StageWorkspace({
  stage,
  allStages,
  uploadedDocument,
  onChangePrompt,
  onResetPromptToConfig,
  onRunStage,
  onUpdateOutput,
  onApproveAndContinue,
  onJumpToStage,
}: StageWorkspaceProps) {
  const config = STAGE_PROMPTS_CONFIG[stage.id];
  const [isEditingOutput, setIsEditingOutput] = useState(false);
  const [showFullInputPreview, setShowFullInputPreview] = useState(true);
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);

  useEffect(() => {
    setIsEditingOutput(false);
    setCsvFeedback(null);
  }, [stage.id]);

  // Check required upstream stages defined in STAGE_PROMPTS_CONFIG[stage.id].requiredUpstreamStageIds
  const unapprovedUpstreamIds = config.requiredUpstreamStageIds.filter((upId) => {
    const upStage = allStages[upId];
    return upStage.status !== 'approved' || !upStage.approvedOutput;
  });

  const isPrerequisiteMet =
    stage.id === 1
      ? Boolean(uploadedDocument)
      : unapprovedUpstreamIds.length === 0;

  const isRunning = stage.status === 'running';
  const hasPrompt = stage.prompt.trim().length > 0;
  const hasOutput = hasStageOutputContent(stage.output, config.isDualOutput);

  const handlePrimaryModeChange = (mode: 'text' | 'table') => {
    onUpdateOutput(stage.id, { ...stage.output, mode });
  };

  const handlePrimaryTextChange = (text: string) => {
    onUpdateOutput(stage.id, {
      ...stage.output,
      text,
      updatedAt: new Date().toISOString(),
    });
  };

  const handlePrimaryTableChange = (table: DynamicTableData) => {
    onUpdateOutput(stage.id, {
      ...stage.output,
      table,
      updatedAt: new Date().toISOString(),
    });
  };

  const handlePrimaryNotesChange = (notes: string) => {
    onUpdateOutput(stage.id, {
      ...stage.output,
      notes,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSecondaryModeChange = (secondaryMode: 'text' | 'table') => {
    onUpdateOutput(stage.id, { ...stage.output, secondaryMode });
  };

  const handleSecondaryTextChange = (secondaryText: string) => {
    onUpdateOutput(stage.id, {
      ...stage.output,
      secondaryText,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSecondaryTableChange = (secondaryTable: DynamicTableData) => {
    onUpdateOutput(stage.id, {
      ...stage.output,
      secondaryTable,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSecondaryNotesChange = (secondaryNotes: string) => {
    onUpdateOutput(stage.id, {
      ...stage.output,
      secondaryNotes,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleExportCsv = () => {
    const exported = exportMatrixToCsv(
      stage.output.secondaryTable ?? { columns: [], rows: [] },
      stage.output.secondaryText ?? '',
      'revised_risk_control_matrix'
    );
    if (!exported) {
      setCsvFeedback('Dışa aktarılacak matris verisi henüz bulunmuyor.');
    } else {
      setCsvFeedback('Revised Risk Control Matrix CSV olarak indirildi.');
    }
    setTimeout(() => setCsvFeedback(null), 4000);
  };

  return (
    <section
      aria-label={`Aşama ${config.stepNumber}: ${config.title}`}
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Navy Stage Header */}
      <div className="bg-[#0F2547] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 text-xs text-slate-300 font-mono tabular-nums">
            <span>AŞAMA 0{config.stepNumber} / 05</span>
            <span aria-hidden="true">·</span>
            <span>
              {stage.status === 'approved'
                ? 'Onaylandı'
                : stage.status === 'invalidated'
                  ? 'Onay Geçersiz Kılındı'
                  : stage.status === 'draft'
                    ? 'İnceleme ve Onay Bekliyor'
                    : stage.status === 'running'
                      ? 'Gemini Analizi Çalışıyor'
                      : stage.status === 'error'
                        ? 'Hata'
                        : 'Başlatılmadı'}
            </span>
          </div>
          <h2 className="text-lg font-bold text-white mt-0.5 tracking-tight">
            {config.title}
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-3xl">{config.description}</p>
        </div>

        {/* Approval timestamp if approved */}
        {stage.status === 'approved' && stage.approvedAt && (
          <div className="bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] rounded-lg px-3.5 py-2 text-xs font-medium flex items-center gap-2 shrink-0">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <div>
              <div>Kullanıcı Tarafından Onaylandı</div>
              <div className="font-mono text-[11px] tabular-nums opacity-85">
                {new Date(stage.approvedAt).toLocaleTimeString('tr-TR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Invalidation Banner */}
      {stage.status === 'invalidated' && (
        <div
          role="status"
          className="mx-6 mt-5 rounded-lg border border-[#FCD34D] bg-[#FEFCE8] px-4 py-3 flex items-start gap-3 text-sm text-[#854D0E]"
        >
          <AlertTriangle className="h-4 w-4 text-[#B45309] mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">Bu aşamanın önceki onayı geçersiz hale geldi</div>
            <p className="text-xs mt-0.5 leading-relaxed">
              {stage.invalidationReason ||
                'Önceki bir aşamanın çıktısı değiştirildiği veya yeniden oluşturulduğu için bu aşamanın yeniden çalıştırılması ve onaylanması gerekmektedir.'}
            </p>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {stage.status === 'error' && stage.errorMessage && (
        <div
          role="alert"
          className="mx-6 mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 flex items-start gap-3 text-sm text-rose-800"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold">Analiz Çalıştırılamadı</div>
            <p className="text-xs mt-0.5">{stage.errorMessage}</p>
          </div>
        </div>
      )}

      <div className="p-6 space-y-6">
        {/* 1. GİRDİ (INPUT) BÖLÜMÜ */}
        <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/40 overflow-hidden">
          <div className="px-4 py-3 bg-[#EFF6FF] border-b border-[#BFDBFE] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-[#1E3A8A]" />
              <h3 className="text-sm font-semibold text-[#0F2547]">
                Girdi — {config.inputSourceLabel}
              </h3>
            </div>
            {stage.id > 1 && isPrerequisiteMet && (
              <button
                type="button"
                onClick={() => setShowFullInputPreview((p) => !p)}
                className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0"
              >
                {showFullInputPreview ? 'Girdiyi Gizle' : 'Girdiyi Göster'}
              </button>
            )}
          </div>

          <div className="p-4">
            {stage.id === 1 ? (
              uploadedDocument ? (
                <div className="text-sm text-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-[#0F2547]">
                      {uploadedDocument.fileName}
                    </span>
                    <span className="text-slate-500 text-xs ml-2">
                      ({uploadedDocument.fileKind.toUpperCase()}
                      {uploadedDocument.pptxData
                        ? ` · ${uploadedDocument.pptxData.slideCount} slayt · diyagram ve ok bağlantıları hazır`
                        : ''}
                      )
                    </span>
                  </div>
                  <span className="text-xs font-medium text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] px-2.5 py-1 rounded">
                    Analize Hazır
                  </span>
                </div>
              ) : (
                <div className="rounded-md border border-[#FDE68A] bg-[#FEFCE8] px-3.5 py-2.5 text-xs text-[#854D0E] flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Henüz süreç haritası belgesi yüklenmedi. Yukarıdaki alandan PDF, PPTX, PNG veya JPG dosyası yükleyin.
                  </span>
                </div>
              )
            ) : isPrerequisiteMet ? (
              showFullInputPreview ? (
                <div className="space-y-3">
                  {config.requiredUpstreamStageIds.map((upId) => {
                    const upStage = allStages[upId];
                    const upConfig = STAGE_PROMPTS_CONFIG[upId];
                    const serialized = upStage.approvedOutput
                      ? serializeOutputForNextStage(upStage.approvedOutput)
                      : '';
                    return (
                      <div key={upId} className="space-y-1.5">
                        <div className="text-xs text-[#1E3A8A] font-semibold flex items-center justify-between gap-2">
                          <span>
                            Aşama {upId}: {upConfig.outputSectionTitle} (Kullanıcı Tarafından Onaylanmış Son Sürüm)
                          </span>
                          <span className="text-[11px] font-mono text-[#166534]">
                            Onaylı
                          </span>
                        </div>
                        <div className="bg-white border border-[#BFDBFE] rounded-md p-3.5 max-h-48 overflow-y-auto text-xs text-slate-800 whitespace-pre-wrap leading-relaxed font-mono">
                          {serialized || '(Boş onaylı çıktı)'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  {config.requiredUpstreamStageIds
                    .map((id) => `Aşama ${id} (${STAGE_PROMPTS_CONFIG[id].outputSectionTitle})`)
                    .join(' + ')}{' '}
                  onaylı çıktıları girdi olarak otomatik bağlandı.
                </p>
              )
            ) : (
              <div className="rounded-md border border-[#FDE68A] bg-[#FEFCE8] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-[#854D0E]">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold block">
                      Gerekli önceki aşama onayları bekleniyor
                    </span>
                    <span>
                      Bu aşamayı çalıştırabilmek için şu aşamaların onaylanması gerekir:{' '}
                      {unapprovedUpstreamIds
                        .map(
                          (id) =>
                            `Aşama ${id} (${STAGE_PROMPTS_CONFIG[id].title})`
                        )
                        .join(', ')}
                      .
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onJumpToStage(unapprovedUpstreamIds[0])}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md bg-white border border-[#FDE68A] text-[#854D0E] hover:bg-amber-50 whitespace-nowrap shrink-0"
                >
                  Aşama {unapprovedUpstreamIds[0]}&apos;e Git
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 2. PROMPT BÖLÜMÜ */}
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#0F2547]" />
              <h3 className="text-sm font-semibold text-[#0F2547]">
                Prompt — Yapay Zekâ Analiz Talimatı
              </h3>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] text-slate-500">
                {config.configKey}
              </span>
              {stage.prompt !== config.promptTemplate && (
                <button
                  type="button"
                  onClick={() => onResetPromptToConfig(stage.id)}
                  className="text-xs font-medium text-slate-600 hover:text-[#0F2547] underline whitespace-nowrap shrink-0"
                >
                  Yapılandırmaya Sıfırla
                </button>
              )}
            </div>
          </div>

          <div className="p-4 space-y-2.5">
            {!hasPrompt && (
              <div className="rounded-md border border-[#FDE68A] bg-[#FEFCE8] px-3.5 py-2 text-xs text-[#854D0E]">
                Bu aşama için analiz promptu boş görünüyor. Yapılandırmaya sıfırlayabilir veya düzenleyebilirsiniz.
              </div>
            )}
            <textarea
              value={stage.prompt}
              onChange={(e) => onChangePrompt(stage.id, e.target.value)}
              rows={9}
              placeholder={config.promptPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
            />
            <p className="text-[11px] text-slate-500">
              Prompt içindeki{' '}
              <span className="font-mono text-slate-700">{config.inputPlaceholderToken}</span>{' '}
              alanı çalıştırma sırasında otomatik olarak ilgili onaylı çıktılarla / yüklenen belgeyle eşleştirilir.
            </p>
          </div>
        </div>

        {/* AKSİYON BUTONLARI */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3 px-4 rounded-lg bg-slate-50 border border-slate-200">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onRunStage(stage.id, false)}
              disabled={isRunning || !isPrerequisiteMet}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-[#0F2547] text-white hover:bg-[#163360] disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              {isRunning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>Çalıştır</span>
            </button>

            <button
              type="button"
              onClick={() => onRunStage(stage.id, true)}
              disabled={isRunning || !isPrerequisiteMet}
              className="px-4 py-2 text-xs font-semibold rounded-md border border-slate-300 bg-white text-[#0F2547] hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Yeniden Oluştur</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEditingOutput((prev) => !prev)}
              disabled={isRunning}
              className={`px-4 py-2 text-xs font-semibold rounded-md border flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                isEditingOutput
                  ? 'bg-[#FEFCE8] border-[#F59E0B] text-[#854D0E]'
                  : 'bg-white border-slate-300 text-[#0F2547] hover:bg-slate-100'
              }`}
            >
              {isEditingOutput ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Düzenlemeyi Bitir</span>
                </>
              ) : (
                <>
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Düzenle</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsEditingOutput(false);
              onApproveAndContinue(stage.id);
            }}
            disabled={isRunning || !hasOutput}
            className="px-5 py-2 text-xs font-semibold rounded-md bg-[#166534] text-white hover:bg-[#14532D] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {stage.id === 5 ? 'Onayla ve Tamamla' : 'Onayla ve Devam Et'}
            </span>
          </button>
        </div>

        {/* 3. ÇIKTI (OUTPUT) BÖLÜMÜ */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[#0F2547]">
              Çıktı — Gemini Analiz Sonucu
            </h3>

            {stage.output.updatedAt && (
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                Son güncelleme:{' '}
                {new Date(stage.output.updatedAt).toLocaleTimeString('tr-TR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            )}
          </div>

          {isRunning ? (
            <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-8 flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-7 w-7 text-[#1E3A8A] animate-spin" />
              <div className="text-sm font-semibold text-[#0F2547]">
                Gemini API üzerinden aşama analizi yürütülüyor...
              </div>
              <p className="text-xs text-slate-600">
                Bu işlem belgenin karmaşıklığına göre birkaç saniye sürebilir.
              </p>
            </div>
          ) : config.isDualOutput ? (
            /* Aşama 5: Çıktı 1 — Validation Report & Çıktı 2 — Revised Risk Control Matrix */
            <div className="space-y-5">
              {csvFeedback && (
                <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-xs font-medium text-[#166534]">
                  {csvFeedback}
                </div>
              )}

              {/* Çıktı 1: Validation Report */}
              <DynamicOutputEditor
                title={config.outputSectionTitle}
                mode={stage.output.mode}
                text={stage.output.text}
                table={stage.output.table}
                notes={stage.output.notes}
                isEditing={isEditingOutput}
                emptyPlaceholder="Aşama 5 çalıştırıldığında Validation Report tablosu (Bulgu ID, İlgili Risk ID, Tespit Edilen Eksiklik, Önerilen Düzeltme, Öncelik, İnsan Doğrulaması Gerekli mi?) burada görüntülenecektir."
                onChangeMode={handlePrimaryModeChange}
                onChangeText={handlePrimaryTextChange}
                onChangeTable={handlePrimaryTableChange}
                onChangeNotes={handlePrimaryNotesChange}
              />

              {/* Çıktı 2: Revised Risk Control Matrix + CSV Export */}
              <DynamicOutputEditor
                title={
                  config.secondaryOutputSectionTitle ||
                  'Çıktı 2 — Revised Risk Control Matrix'
                }
                mode={stage.output.secondaryMode ?? 'table'}
                text={stage.output.secondaryText ?? ''}
                table={stage.output.secondaryTable ?? { columns: [], rows: [] }}
                notes={stage.output.secondaryNotes}
                isEditing={isEditingOutput}
                emptyPlaceholder="Aşama 5 çalıştırıldığında Revised Risk Control Matrix tablosu burada görüntülenecektir."
                onChangeMode={handleSecondaryModeChange}
                onChangeText={handleSecondaryTextChange}
                onChangeTable={handleSecondaryTableChange}
                onChangeNotes={handleSecondaryNotesChange}
                headerActionSlot={
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#0F2547] text-white hover:bg-[#163360] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>CSV Olarak Dışa Aktar</span>
                  </button>
                }
              />
            </div>
          ) : (
            /* Aşama 1–4: Tek Çıktı Bölümü */
            <DynamicOutputEditor
              title={config.outputSectionTitle}
              mode={stage.output.mode}
              text={stage.output.text}
              table={stage.output.table}
              notes={stage.output.notes}
              isEditing={isEditingOutput}
              emptyPlaceholder={
                stage.id === 1
                  ? 'Henüz senaryo üretilmedi. Süreç haritasını yükledikten sonra Çalıştır butonuna basarak 200–300 kelimelik senaryoyu oluşturabilirsiniz.'
                  : `Aşama ${stage.id} çalıştırıldığında ${config.outputSectionTitle} çıktısı burada görüntülenecektir.`
              }
              onChangeMode={handlePrimaryModeChange}
              onChangeText={handlePrimaryTextChange}
              onChangeTable={handlePrimaryTableChange}
              onChangeNotes={handlePrimaryNotesChange}
            />
          )}
        </div>
      </div>
    </section>
  );
}
