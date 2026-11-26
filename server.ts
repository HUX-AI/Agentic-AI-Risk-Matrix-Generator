import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import type { AnalyzeStageRequest, SupportedFileKind } from './src/types/workflow.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT =
  process.env.NODE_ENV === 'production'
    ? Number(process.env.PORT) || 3000
    : 3000;
const MAX_FILE_SIZE_BYTES = 35 * 1024 * 1024; // 35 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

function resolveUtf8FileName(rawName: string, bodyFileName?: string): string {
  if (typeof bodyFileName === 'string' && bodyFileName.trim().length > 0) {
    return bodyFileName.trim();
  }
  try {
    // Multer/busboy often decodes multipart filenames as latin1
    const decoded = Buffer.from(rawName, 'latin1').toString('utf8');
    return decoded;
  } catch {
    return rawName;
  }
}

function detectFileKind(fileName: string, mimeType: string): SupportedFileKind | null {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === '.pdf' || mimeType === 'application/pdf') return 'pdf';
  if (
    ext === '.pptx' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ) {
    return 'pptx';
  }
  if (ext === '.png' || mimeType === 'image/png') return 'png';
  if (ext === '.jpg' || ext === '.jpeg' || mimeType === 'image/jpeg') return 'jpg';
  return null;
}

function mapErrorToTurkish(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);

  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('403') || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        'Gemini API anahtarı geçersiz veya yetkisiz. Lütfen AI Studio Settings > Secrets panelinden API anahtarınızı kontrol edin.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini API kullanım kotası aşıldı. Lütfen kısa bir süre sonra tekrar deneyin veya faturalandırma ayarlarınızı kontrol edin.',
    };
  }
  if (rawMessage.includes('NOT_FOUND') || rawMessage.includes('404')) {
    return {
      status: 404,
      message: 'İstenen Gemini modeli bulunamadı veya şu anda kullanılamıyor.',
    };
  }

  return {
    status: 500,
    message: rawMessage || 'Sunucu tarafında beklenmeyen bir hata oluştu.',
  };
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.post('/api/parse-document', (req, res) => {
    upload.single('file')(req, res, async (uploadErr) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            error: 'Dosya boyutu 35 MB sınırını aşıyor. Lütfen daha küçük bir dosya yükleyin.',
          });
        }
        return res.status(400).json({
          error: `Dosya yükleme hatası: ${uploadErr.message}`,
        });
      }

      if (!req.file) {
        return res.status(400).json({
          error: 'Yüklenecek dosya bulunamadı. Lütfen PDF, PPTX, PNG veya JPG dosyası seçin.',
        });
      }

      const utf8Name = resolveUtf8FileName(req.file.originalname, req.body?.utf8FileName);
      const fileKind = detectFileKind(utf8Name, req.file.mimetype);

      if (!fileKind) {
        return res.status(400).json({
          error:
            'Desteklenmeyen dosya türü. Yalnızca PDF, PPTX, PNG, JPG ve JPEG dosyaları yüklenebilir.',
        });
      }

      try {
        if (fileKind === 'pptx') {
          const { parsePptxBuffer } = await import('./server/pptxParser.ts');
          const pptxData = await parsePptxBuffer(req.file.buffer);
          if (pptxData.slideCount === 0) {
            return res.status(400).json({
              error: 'PPTX dosyasında çözümlenebilir bir slayt bulunamadı.',
            });
          }
          return res.json({
            fileName: utf8Name,
            fileKind,
            mimeType:
              'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            sizeBytes: req.file.size,
            pptxData,
          });
        }

        const base64Data = req.file.buffer.toString('base64');
        const normalizedMime =
          fileKind === 'pdf'
            ? 'application/pdf'
            : fileKind === 'png'
              ? 'image/png'
              : 'image/jpeg';

        return res.json({
          fileName: utf8Name,
          fileKind,
          mimeType: normalizedMime,
          sizeBytes: req.file.size,
          base64Data,
        });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Belge çözümlenirken beklenmeyen bir hata oluştu.';
        return res.status(400).json({
          error: `Belge işlenemedi: ${msg}`,
        });
      }
    });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const payload = req.body as AnalyzeStageRequest;
      if (!payload || ![1, 2, 3, 4, 5].includes(payload.stageId)) {
        return res.status(400).json({
          error: 'Geçersiz aşama numarası gönderildi.',
        });
      }

      if (!payload.prompt || !payload.prompt.trim()) {
        return res.status(400).json({
          error:
            'Bu aşama için analiz promptu henüz tanımlanmamış. Gerçek prompt girilmeden analiz çalıştırılamaz.',
        });
      }

      const { analyzeStageWithGemini } = await import('./server/geminiService.ts');
      const result = await analyzeStageWithGemini(payload);
      return res.json(result);
    } catch (err) {
      const mapped = mapErrorToTurkish(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  let vitePromise: Promise<any> | null = null;

  if (process.env.NODE_ENV !== 'production') {
    if (!process.env.DISABLE_HMR) {
      process.env.DISABLE_HMR = 'true';
    }
    if (process.env.DISABLE_HMR === 'true') {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay {}
`);
      });
    }
    app.use(async (req, res, next) => {
      try {
        if (!vitePromise) {
          vitePromise = import('vite').then(({ createServer: createViteServer }) =>
            createViteServer({
              server: {
                middlewareMode: true,
                hmr: false,
                ws: false,
              },
              appType: 'spa',
            })
          );
        }
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Agentic AI Risk Matrix Generator sunucusu port ${PORT} üzerinde çalışıyor.`);
    if (process.env.NODE_ENV !== 'production' && !vitePromise) {
      vitePromise = import('vite').then(({ createServer: createViteServer }) =>
        createViteServer({
          server: {
            middlewareMode: true,
            hmr: false,
            ws: false,
          },
          appType: 'spa',
        })
      );
    }
  });
}

startServer();
