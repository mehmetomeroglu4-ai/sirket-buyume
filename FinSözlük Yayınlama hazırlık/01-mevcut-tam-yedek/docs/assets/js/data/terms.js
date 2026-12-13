export const TERMS = [
  {
    id: 'fcf',
    name: 'Serbest Nakit Akışı',
    abbr: 'FCF',
    cat: 'Nakit akışı',
    desc: 'Şirketin yatırım harcamalarını çıkardıktan sonra elinde kalan nakit. Temettü, hisse geri alımı ve borç ödemesi için kullanılabilir.',
    formula: 'FCF = İşletme nakit akışı − Capex',
    metric: r => (r.fcf ? r.fcf.fcf : null),
    fmt: 'money'
  },
  {
    id: 'netkar',
    name: 'Net Kâr',
    abbr: 'NK',
    cat: 'Kârlılık',
    desc: 'Tüm giderler, faiz ve vergiler düşüldükten sonra şirketin dönem içinde ürettiği kâr. Satırın en üstündeki rakam bu tanıma göre hesaplanır.',
    formula: 'Net kâr = Gelir − tüm giderler',
    metric: r => r.ttm,
    fmt: 'money'
  },
  {
    id: 'netmarj',
    name: 'Net Marj',
    abbr: 'NM',
    cat: 'Kârlılık',
    desc: 'Her 1 dolar gelirin ne kadarının net kâra dönüştüğünü gösterir. Aynı sektördeki şirketleri karşılaştırmanın en hızlı yoludur.',
    formula: 'Net marj = Net kâr / Gelir',
    metric: r => (r.rev ? r.rev.nm : null),
    fmt: 'pct'
  },
  {
    id: 'faaliyetmarji',
    name: 'Faaliyet Marjı',
    abbr: 'FM',
    cat: 'Kârlılık',
    desc: 'Esas faaliyetlerden kalan kârın gelire oranı. Vergi ve finansman etkisini dışarıda bırakır; operasyonel verimliliği gösterir.',
    formula: 'Faaliyet marjı = Faaliyet kârı / Gelir',
    metric: r => (r.rev ? r.rev.om : null),
    fmt: 'pct'
  },
  {
    id: 'capex',
    name: 'Capex',
    abbr: 'CX',
    cat: 'Nakit akışı',
    desc: 'Bina, makine ve teknoloji gibi uzun ömürlü varlıklara yapılan yatırım harcaması. FCF hesabından düşülür.',
    formula: 'Capex = Yatırım harcamaları',
    metric: r => (r.fcf ? Math.abs(r.fcf.capex) : null),
    fmt: 'money',
    note: 'mutlak değer'
  },
  {
    id: 'gelir',
    name: 'Gelir',
    abbr: 'GL',
    cat: 'Büyüme',
    desc: 'Şirketin mal ve hizmet satışlarından elde ettiği toplam tutar. Büyüme ve marj hesaplarının başlangıç noktasıdır.',
    formula: 'Gelir = Satışlar + hizmet gelirleri',
    metric: r => (r.rev ? r.rev.rev : null),
    fmt: 'money'
  },
  {
    id: 'ocf',
    name: 'İşletme Nakit Akışı',
    abbr: 'OCF',
    cat: 'Nakit akışı',
    desc: 'Esas faaliyetlerden üretilen nakit. Kârdan farklı olarak tahakkuk değil, gerçek nakit hareketini gösterir.',
    formula: 'OCF = Nakit girişleri − nakit çıkışları',
    metric: r => (r.fcf ? r.fcf.ocf : null),
    fmt: 'money'
  },
  {
    id: 'ttm',
    name: 'Son 12 Ay',
    abbr: 'TTM',
    cat: 'Dönem',
    desc: 'Son dört çeyreğin toplamı. Şirketlerin farklı mali yıl sonlarını aynı zemine taşır; güncel performansı gösterir.',
    formula: 'TTM = Q1 + Q2 + Q3 + Q4',
    metric: null,
    fmt: 'money'
  }
];

export const TERM_BY_ID = Object.fromEntries(TERMS.map(t => [t.id, t]));
export const TERM_IDS = {
  'net kâr': 'netkar',
  'faaliyet marjı': 'faaliyetmarji',
  'net marj': 'netmarj',
  'serbest nakit akışı': 'fcf'
};

export const RELATED = {
  fcf: ['capex', 'ocf', 'netkar'],
  netkar: ['netmarj', 'gelir', 'ttm'],
  netmarj: ['netkar', 'faaliyetmarji', 'gelir'],
  faaliyetmarji: ['netmarj', 'gelir', 'netkar'],
  capex: ['fcf', 'ocf'],
  gelir: ['netkar', 'netmarj', 'ttm'],
  ocf: ['fcf', 'capex', 'netkar'],
  ttm: ['gelir', 'netkar']
};
