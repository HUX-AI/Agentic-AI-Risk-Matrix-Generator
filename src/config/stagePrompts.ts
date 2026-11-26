import type { StageId } from '../types/workflow.ts';

export const STAGE_2_METADATA_FIELDS: string[] = [
  'Scenario ID ve Scenario Name',
  'Domain',
  'User',
  'Business Goal',
  'Agent Task',
  'Tools / Systems Available',
  'Data Accessed',
  'Possible Actions & Permissions',
  'Autonomy Level (L0–L5)',
  'Impact Level (I0–I3)',
  'Risk Level (ön değerlendirme)',
  'Probability of Risk (veri yoksa belirsiz)',
  'Action Reversibility',
  'Human Oversight',
  'Key Risks',
  'Required Controls',
  'Escalation Conditions',
  'Logging / Evidence',
  'Citation / Notes',
];

export const STAGE_3_RISK_REGISTER_COLUMNS: string[] = [
  'Risk ID',
  'Risk Kategorisi',
  'Risk Tanımı',
  'Olası Neden',
  'İş Etkisi',
  'Risk Artırıcı Faktörler',
  'Olasılık',
  'Etki',
];

export const STAGE_4_RISK_CONTROL_MATRIX_COLUMNS: string[] = [
  'Risk ID',
  'Risk Tanımı',
  'Olasılık',
  'Etki',
  'Mevcut Kontrol',
  'Önerilen Kontrol',
  'Kontrol Türü',
  'Aksiyon',
  'Önerilen Sorumlu',
  'Denetim Kanıtı',
  'Kontrol Durumu',
];

export const STAGE_5_VALIDATION_REPORT_COLUMNS: string[] = [
  'Bulgu ID',
  'İlgili Risk ID',
  'Tespit Edilen Eksiklik',
  'Önerilen Düzeltme',
  'Öncelik',
  'İnsan Doğrulaması Gerekli mi?',
];

export const STAGE_5_REVISED_MATRIX_COLUMNS: string[] = [
  ...STAGE_4_RISK_CONTROL_MATRIX_COLUMNS,
];

export interface StagePromptConfig {
  id: StageId;
  stepNumber: number;
  title: string;
  shortTitle: string;
  description: string;
  inputSourceLabel: string;
  /** Önceki aşamalardan otomatik olarak aktarılması gereken onaylı çıktıların aşama numaraları */
  requiredUpstreamStageIds: StageId[];
  /** Prompt içinde önceki aşama veya belge atfını otomatik değiştirecek yer tutucu metin */
  inputPlaceholderToken: string;
  outputSectionTitle: string;
  secondaryOutputSectionTitle?: string;
  isDualOutput: boolean;
  defaultOutputMode: 'text' | 'table';
  expectedColumns: string[];
  secondaryExpectedColumns?: string[];
  /** PDF dokümanındaki gerçek analiz promptu (birebir korunmuştur) */
  promptTemplate: string;
  promptPlaceholder: string;
  configKey: string;
}

export const STAGE_PROMPTS_CONFIG: Record<StageId, StagePromptConfig> = {
  1: {
    id: 1,
    stepNumber: 1,
    title: 'Senaryo Oluşturma',
    shortTitle: 'Senaryo',
    description:
      'Yüklenen kurumsal süreç haritasını inceleyerek 200–300 kelimelik Türkçe Agentic AI kullanım senaryosu oluşturur.',
    inputSourceLabel: 'Yüklenen Süreç Haritası Belgesi',
    requiredUpstreamStageIds: [],
    inputPlaceholderToken:
      '[1. Aşamada analiz edilecek kurumsal süreç haritasını veya süreç akışı dokümanını buraya ekleyin]',
    outputSectionTitle: 'Senaryo',
    isDualOutput: false,
    defaultOutputMode: 'text',
    expectedColumns: [],
    configKey: 'STAGE_1_SCENARIO_GENERATION_PROMPT',
    promptPlaceholder: 'Aşama 1 analiz promptu',
    promptTemplate: `Sen, kurumsal süreç analizi ve Agentic AI kullanım senaryoları geliştirme konusunda uzman bir analistsin.

Ekte veya aşağıda verilen kurumsal süreç haritasını incele.

Görevin:
1. Sürecin amacını, temel faaliyetlerini ve sorumlu ekipleri belirle.
2. Süreçte Agentic AI ile desteklenebilecek faaliyetleri tespit et.
3. Bu faaliyetler için gerçekçi bir AI ajanı kullanım senaryosu oluştur.
4. Ajanın görevlerini, erişeceği verileri, kullanabileceği araçları, otonomi sınırlarını ve insan onayı gerektiren işlemleri açıkla.

Çıktı: Senaryoyu 200–300 kelimelik, anlaşılır bir Türkçe metin olarak yaz.

Kurallar:
• Mevcut süreçte AI kullanıldığını varsayma.
• Süreç haritasında bulunmayan teknik bilgileri gerçekmiş gibi sunma.
• Önerilen AI yetenekleri ile mevcut iş sürecini ayır.
• Henüz metadata kartı veya risk matrisi oluşturma.

İNCELEME YAPILACAK SÜREÇ HARİTASI:
[1. Aşamada analiz edilecek kurumsal süreç haritasını veya süreç akışı dokümanını buraya ekleyin]`,
  },
  2: {
    id: 2,
    stepNumber: 2,
    title: 'Senaryo Metadata Kartı Oluşturma',
    shortTitle: 'Metadata Kartı',
    description:
      'Onaylanan senaryoyu analiz ederek 19 alandan oluşan iki sütunlu Türkçe Scenario Metadata Card tablosu oluşturur.',
    inputSourceLabel: 'Aşama 1 Onaylı Senaryo Çıktısı',
    requiredUpstreamStageIds: [1],
    inputPlaceholderToken:
      '[1. Aşamadan gelen onaylı Agentic AI kullanım senaryosu çıktısını buraya ekleyin]',
    outputSectionTitle: 'Scenario Metadata Card',
    isDualOutput: false,
    defaultOutputMode: 'table',
    expectedColumns: ['Alan', 'Değer'],
    configKey: 'STAGE_2_METADATA_CARD_PROMPT',
    promptPlaceholder: 'Aşama 2 analiz promptu',
    promptTemplate: `Sen, Agentic AI yönetişimi ve risk yönetimi konusunda uzman bir analistsin.

Aşağıda verilen onaylı Agentic AI kullanım senaryosunu analiz ederek yapılandırılmış bir Scenario Metadata Card oluştur.

Metadata kartı alanları:
1. Scenario ID ve Scenario Name
2. Domain
3. User
4. Business Goal
5. Agent Task
6. Tools / Systems Available
7. Data Accessed
8. Possible Actions & Permissions
9. Autonomy Level (L0–L5)
10. Impact Level (I0–I3)
11. Risk Level (ön değerlendirme)
12. Probability of Risk (veri yoksa belirsiz)
13. Action Reversibility
14. Human Oversight
15. Key Risks
16. Required Controls
17. Escalation Conditions
18. Logging / Evidence
19. Citation / Notes

Otonomi seviyeleri:
• L0: Yalnızca bilgi üretir.
• L1: Öneriler sunar, insan karar verir.
• L2: İşlem taslağı hazırlar, nihai eylemi insan gerçekleştirir.
• L3: İnsan onayından sonra işlem gerçekleştirir.
• L4: Tanımlı sınırlar içinde bağımsız iş akışları yürütür.
• L5: Yüksek etkili veya sınırlandırılmamış işlemleri bağımsız gerçekleştirebilir.

Etki seviyeleri:
• I0: İhmal edilebilir.
• I1: Sınırlı, geri alınabilir.
• I2: Önemli, düzeltilebilir.
• I3: Kritik, geri alınması güç sonuçlar.

Kurallar:
• Otonomi ve etki seviyelerini ayrı ayrı gerekçelendir.
• Senaryoda belirtilmeyen yetkileri veya sistemleri uydurma.
• Mevcut kontroller ile önerilen kontrolleri ayır.
• Risk puanlarını kesin sonuç olarak verme.
• Henüz Risk Control Matrix oluşturma.
• Çıktıyı Türkçe, iki sütunlu bir tablo olarak hazırla.

ANALİZ EDİLECEK ONAYLI SENARYO:
[1. Aşamadan gelen onaylı Agentic AI kullanım senaryosu çıktısını buraya ekleyin]`,
  },
  3: {
    id: 3,
    stepNumber: 3,
    title: 'Risk Tanımlama ve Sınıflandırma',
    shortTitle: 'Risk Tanımlama',
    description:
      'Onaylanan Scenario Metadata Card üzerinden senaryoya özgü en önemli 6–8 riski belirleyip Risk Register tablosu üretir.',
    inputSourceLabel: 'Aşama 2 Onaylı Scenario Metadata Card',
    requiredUpstreamStageIds: [2],
    inputPlaceholderToken:
      '[2. Aşamadan gelen onaylı Scenario Metadata Card tablosunu buraya ekleyin]',
    outputSectionTitle: 'Risk Register',
    isDualOutput: false,
    defaultOutputMode: 'table',
    expectedColumns: STAGE_3_RISK_REGISTER_COLUMNS,
    configKey: 'STAGE_3_RISK_IDENTIFICATION_PROMPT',
    promptPlaceholder: 'Aşama 3 analiz promptu',
    promptTemplate: `Sen, Agentic AI risk yönetimi ve iç kontrol konusunda uzman bir risk analistisin.

Önceki adımda oluşturulan onaylı Scenario Metadata Card üzerinden AI ajanının karşılaşabileceği riskleri belirle ve sınıflandır.

Görevlerin:
1. Ajanın amaçlarını, görevlerini, veri erişimini, araçlarını, yetkilerini ve insan gözetimini değerlendir.
2. Senaryoya özgü en önemli 6–8 riski belirle.
3. Riskleri aşağıdaki kategorilere göre sınıflandır:
   o Intent & Authority: Hedef, talimat ve yetki riskleri.
   o Execution & Interaction: Araç kullanımı, veri erişimi ve iş akışı riskleri.
   o Governance & Assurance: İnsan kontrolü, izlenebilirlik ve davranışsal değişim riskleri.
4. Her riski somut bir hata senaryosu olarak tanımla.
5. Her riskin olası nedenlerini ve iş üzerindeki etkilerini açıkla.
6. Risk artırıcı faktörleri (hassas veri, dış sistem erişimi, geri alınamaz işlemler, yüksek işlem hacmi vb.) belirt.
7. Olasılık ve etkiyi ayrı değerlendir. Yeterli bilgi yoksa kesin puan verme.

Çıktı formatı:
Aşağıdaki sütunları içeren bir Risk Register tablosu oluştur:
| Risk ID | Risk Kategorisi | Risk Tanımı | Olası Neden | İş Etkisi | Risk Artırıcı Faktörler | Olasılık | Etki |

Kurallar:
• Yalnızca senaryoyla ilişkili riskleri seç.
• Mevcut kontrolleri uygulanmış kabul etme.
• Varsayımlarını belirt.
• Henüz kontrol önerileri, aksiyon planı veya Risk Control Matrix oluşturma.
• Çıktıyı Türkçe hazırla.

ONAYLI SCENARIO METADATA CARD:
[2. Aşamadan gelen onaylı Scenario Metadata Card tablosunu buraya ekleyin]`,
  },
  4: {
    id: 4,
    stepNumber: 4,
    title: 'Risk Kontrol Matrisi Oluşturma',
    shortTitle: 'Kontrol Matrisi',
    description:
      'Onaylanan Scenario Metadata Card ve Risk Register çıktılarını kullanarak 11 sütunlu Risk–Control–Action Matrix oluşturur.',
    inputSourceLabel: 'Aşama 2 Scenario Metadata Card + Aşama 3 Risk Register',
    requiredUpstreamStageIds: [2, 3],
    inputPlaceholderToken:
      '[2. Aşamadan gelen onaylı Scenario Metadata Card ve 3. Aşamadan gelen onaylı Risk Register çıktılarını buraya ekleyin]',
    outputSectionTitle: 'Risk Control Matrix',
    isDualOutput: false,
    defaultOutputMode: 'table',
    expectedColumns: STAGE_4_RISK_CONTROL_MATRIX_COLUMNS,
    configKey: 'STAGE_4_RISK_CONTROL_MATRIX_PROMPT',
    promptPlaceholder: 'Aşama 4 analiz promptu',
    promptTemplate: `Sen, Agentic AI yönetişimi, kurumsal risk yönetimi ve iç kontrol alanlarında uzman bir analistsin.

Önceki adımlarda oluşturulan onaylı Scenario Metadata Card ve Risk Register çıktılarını kullanarak incelenen AI ajanı senaryosu için bir Risk Control Matrix oluştur.

Görevlerin:
1. Risk Register'daki tüm riskleri ve Risk ID'lerini koru.
2. Her risk için önleyici, tespit edici veya düzeltici kontrol mekanizmaları öner.
3. Kontrollerin hangi riski nasıl azaltmayı hedeflediğini açıkla.
4. Mevcut olduğu doğrulanan kontrollerle önerilen kontrolleri ayır.
5. Her kontrol için uygulanabilir bir aksiyon tanımla.
6. Kontrolün uygulanmasından sorumlu olabilecek ekip veya rolü öner.
7. Kontrolün etkinliğini doğrulamak için gerekli denetim kanıtlarını belirle.
8. Eksik kontrol alanlarını ve insan değerlendirmesi gerektiren noktaları işaretle.

Çıktı formatı:
Aşağıdaki sütunları içeren bir Risk–Control–Action Matrix oluştur:
| Risk ID | Risk Tanımı | Olasılık | Etki | Mevcut Kontrol | Önerilen Kontrol | Kontrol Türü | Aksiyon | Önerilen Sorumlu | Denetim Kanıtı | Kontrol Durumu |

Kontrol türleri:
• Önleyici (Preventive)
• Tespit edici (Detective)
• Düzeltici (Corrective)

Kontrol durumu:
• Doğrulanmış mevcut kontrol
• Önerilen kontrol
• Doğrulama bekliyor

Kurallar:
• Risk seviyelerini veya olasılık değerlerini kanıt olmadan değiştirme.
• Önerilen kontrolleri uygulanmış gibi gösterme.
• Sorumlu ekipleri kesin atama olarak değil, öneri olarak belirt.
• Bir risk için birden fazla kontrol gerekiyorsa ayrı satırlar kullan.
• Kontrolleri somut, uygulanabilir ve denetlenebilir biçimde tanımla.
• Nihai kontrol yeterliliği ve risk kabul kararını kurumun yetkili ekiplerine bırak.
• Çıktıyı Türkçe ve tablo formatında hazırla.

ONAYLI SCENARIO METADATA CARD VE RISK REGISTER:
[2. Aşamadan gelen onaylı Scenario Metadata Card ve 3. Aşamadan gelen onaylı Risk Register çıktılarını buraya ekleyin]`,
  },
  5: {
    id: 5,
    stepNumber: 5,
    title: 'Risk Kontrol Matrisini Gözden Geçirme ve Doğrulama',
    shortTitle: 'Doğrulama',
    description:
      'Onaylanan Scenario Metadata Card, Risk Register ve Risk Control Matrix çıktılarını inceleyerek Validation Report ve Revised Risk Control Matrix üretir.',
    inputSourceLabel:
      'Aşama 2 Scenario Metadata Card + Aşama 3 Risk Register + Aşama 4 Risk Control Matrix',
    requiredUpstreamStageIds: [2, 3, 4],
    inputPlaceholderToken:
      '[2. Aşamadan gelen Scenario Metadata Card, 3. Aşamadan gelen Risk Register ve 4. Aşamadan gelen onaylı Risk Control Matrix çıktılarını buraya ekleyin]',
    outputSectionTitle: 'Çıktı 1 — Validation Report',
    secondaryOutputSectionTitle: 'Çıktı 2 — Revised Risk Control Matrix',
    isDualOutput: true,
    defaultOutputMode: 'table',
    expectedColumns: STAGE_5_VALIDATION_REPORT_COLUMNS,
    secondaryExpectedColumns: STAGE_5_REVISED_MATRIX_COLUMNS,
    configKey: 'STAGE_5_REVIEW_AND_VALIDATION_PROMPT',
    promptPlaceholder: 'Aşama 5 analiz promptu',
    promptTemplate: `Sen, Agentic AI risk yönetimi, iç kontrol ve denetim alanlarında uzman bağımsız bir değerlendiricisin.

Önceki adımlarda oluşturulan onaylı Scenario Metadata Card, Risk Register ve Risk Control Matrix çıktılarını gözden geçir.

Görevlerin:
1. Risk kapsamı: Risk Register'daki tüm risklerin matriste yer aldığını ve doğru Risk ID ile eşleştirildiğini kontrol et.
2. Kontrol uygunluğu: Önerilen kontrollerin ilgili riskin nedenini veya etkisini gerçekten ele alıp almadığını değerlendir.
3. Kontrol boşlukları: Kontrolü bulunmayan riskleri, yetersiz kontrolleri ve eksik kontrol türlerini belirle.
4. Tutarlılık: Risk tanımları, olasılık ve etki değerlendirmeleri ile metadata kartı arasındaki çelişkileri tespit et.
5. Uygulanabilirlik: Önerilen aksiyonların, sorumlu rollerin ve denetim kanıtlarının yeterince somut olup olmadığını incele.
6. Varsayımlar: Doğrulanmamış kontrolleri, teknik entegrasyonları ve yetkileri belirle.
7. İyileştirme: Tespit ettiğin eksikliklere yönelik düzeltmeler öner.

Çıktı 1 — Validation Report
Aşağıdaki sütunları içeren bir tablo oluştur:
| Bulgu ID | İlgili Risk ID | Tespit Edilen Eksiklik | Önerilen Düzeltme | Öncelik | İnsan Doğrulaması Gerekli mi? |

Çıktı 2 — Revised Risk Control Matrix
Önceki matrisin bütün Risk ID'lerini koruyarak önerdiğin düzeltmeleri uygula. Eklenen veya değiştirilen kontrolleri açıkça işaretle.

Kurallar:
• Önceki çıktılarda bulunmayan bilgileri doğrulanmış kabul etme.
• Mevcut kontroller ile önerilen kontrolleri karıştırma.
• Risk seviyelerini gerekçesiz değiştirme.
• İncelemeyi bağımsız denetim veya resmî kontrol etkinliği testi olarak sunma.
• Yapay zeka tarafından yapılan bu kontrolün nihai insan doğrulamasının yerine geçmediğini açıkça belirt.
• Risk kabul kararını kurumun yetkili ekiplerine bırak.
• Çıktıyı Türkçe hazırla.

ONAYLI SCENARIO METADATA CARD, RISK REGISTER VE RISK CONTROL MATRIX:
[2. Aşamadan gelen Scenario Metadata Card, 3. Aşamadan gelen Risk Register ve 4. Aşamadan gelen onaylı Risk Control Matrix çıktılarını buraya ekleyin]`,
  },
};

export const ORDERED_STAGE_IDS: StageId[] = [1, 2, 3, 4, 5];
