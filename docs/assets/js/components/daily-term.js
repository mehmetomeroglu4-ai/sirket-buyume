// Ana sayfa ve sözlük sayfası aynı UTC günlük terim seçimini kullanır.
const T=(c,tr,en,ab,d,f,r,rel)=>({c,tr,en,ab,d,f,r,rel:rel||[]});
const CATS=["Piyasa ve hisse","Değerleme","Gelir tablosu","Marjlar","Bilanço","Nakit akışı","Getiri ve verimlilik","Sermaye dağıtımı","Büyüme ve dönemler","Standartlar ve kurumlar"];
const D=[
// Piyasa ve hisse
T(0,"Piyasa Değeri","Market Capitalization","Market Cap","Borsanın bir şirketin tamamına verdiği toplam değer.","Hisse fiyatı × dolaşımdaki hisse sayısı","Şirketin büyüklüğünü gösterir, ucuz veya pahalı olduğunu göstermez. Şirket büyüklüğü sınıfları için kullanılan eşikler kaynağa ve piyasa koşullarına göre değişir.",["Kurumsal Değer","Dolaşımdaki Hisse"]),
T(0,"Dolaşımdaki Hisse","Shares Outstanding","","Yatırımcıların elinde bulunan toplam hisse sayısı.","—","Geri alımlar bu sayıyı azaltır, hisse bazlı ödemeler ve yeni ihraçlar artırır.",["Seyrelme","Hisse Geri Alımı"]),
T(0,"Halka Açık Oran","Free Float","","Fiilen borsada işlem görebilen hisselerin payı. Kurucu, yönetici ve stratejik ortakların sahip olduğu paylar hariçtir.","Halka açık hisse / toplam hisse","Düşük float, fiyatın daha oynak olmasına yol açabilir.",["Dolaşımdaki Hisse"]),
T(0,"Beta","Beta","β","Hissenin piyasaya göre oynaklığını ölçer.","Hisse getirisinin piyasa getirisiyle kovaryansı / piyasa varyansı","1'in üstü piyasadan daha oynak, altı daha az oynaktır. Geçmiş veriye dayanır.",[]),
T(0,"Endeks","Index","","Belirli bir hisse grubunun performansını izleyen sepet. Örnekler: S&P 500, Nasdaq-100, BIST 100.","—","Şirket büyümesi, ait olduğu endeksin büyümesiyle kıyaslanabilir.",[]),
// Değerleme
T(1,"Kurumsal Değer","Enterprise Value","EV","Bir şirketin faaliyetlerini devralmak için ödenen toplam değere yaklaşık bir ölçüdür; borç ve nakdi de hesaba katar.","Piyasa değeri + finansal borçlar + (varsa) imtiyazlı paylar ve azınlık payları − nakit ve nakit benzerleri","Farklı borç yapısındaki şirketleri kıyaslamak için piyasa değerinden daha doğrudur.",["Net Borç","FD/FAVÖK"]),
T(1,"Fiyat/Kazanç Oranı","Price-to-Earnings","F/K (P/E)","Hisse fiyatının, hisse başına yıllık kâra oranı.","Hisse fiyatı / EPS  (ya da piyasa değeri / net kâr)","Yüksek F/K genelde yüksek büyüme beklentisini yansıtır. Negatif kârda anlamsızdır. Sektörler arası kıyas yanıltabilir.",["EPS","İleriye Dönük F/K","PEG"]),
T(1,"İleriye Dönük F/K","Forward P/E","Forward F/K","Gelecek 12 ay için beklenen kâra göre hesaplanan F/K.","Hisse fiyatı / tahmini EPS","Analist tahminlerine dayanır, tahmin yanlışsa oran da yanlış olur.",["F/K","Konsensüs"]),
T(1,"PEG Oranı","Price/Earnings-to-Growth","PEG","F/K'yı kâr büyüme hızıyla birlikte değerlendirir.","F/K / yıllık kâr büyüme oranı (%)","Kabaca 1 civarı büyümeye göre makul, çok üstü pahalı sayılır. Büyüme tahmini hassastır.",["F/K","CAGR"]),
T(1,"Fiyat/Satış Oranı","Price-to-Sales","F/S (P/S)","Piyasa değerinin yıllık hasılata oranı.","Piyasa değeri / TTM hasılat","Henüz kâr etmeyen büyüme şirketlerinde kullanılır. Kârlılığı hesaba katmaz.",["Hasılat","Net Marj"]),
T(1,"Fiyat/Defter Değeri","Price-to-Book","PD/DD (P/B)","Piyasa değerinin özkaynağa (defter değerine) oranı.","Piyasa değeri / özkaynak","Bankalar ve sermaye yoğun sektörlerde sık kullanılır. Teknoloji gibi varlıksız işlerde sınırlı bilgi verir.",["Özkaynak"]),
T(1,"FD/FAVÖK","EV/EBITDA","EV/EBITDA","Kurumsal değerin FAVÖK'e oranı. Borç yapısı ve amortisman politikasından bağımsız kıyas sağlar.","Kurumsal değer / FAVÖK","Şirket satın almalarında ve sektör kıyaslarında yaygındır.",["Kurumsal Değer","FAVÖK"]),
T(1,"FD/Satışlar","EV/Sales","EV/Sales","Kurumsal değerin hasılata oranı.","Kurumsal değer / hasılat","F/S'nin borcu da hesaba katan versiyonudur.",["Kurumsal Değer","F/S"]),
T(1,"Kâr Verimi","Earnings Yield","","F/K'nın tersi. Fiyatın yüzde kaçının yıllık kâr olarak geri döndüğünü gösterir.","EPS / hisse fiyatı","Tahvil faiziyle kıyaslamak için kullanışlıdır.",["F/K"]),
T(1,"Serbest Nakit Akışı Verimi","FCF Yield","","Piyasa değerine göre üretilen serbest nakit akışı.","FCF / piyasa değeri","Kâr yerine nakde dayandığı için muhasebe etkilerinden daha az etkilenir.",["FCF"]),
T(1,"Hisse Başına Kâr","Earnings Per Share","EPS","Net kârın hisse başına düşen payı.","Net kâr / ağırlıklı ortalama hisse sayısı","Geri alımlar EPS'yi net kâr artmadan da yükseltebilir.",["Seyreltilmiş EPS","Net Kâr"]),
T(1,"Seyreltilmiş EPS","Diluted EPS","","Opsiyon, RSU ve dönüştürülebilir tahvillerin hisseye dönüştüğü varsayılarak hesaplanan EPS.","Net kâr / (hisse sayısı + potansiyel yeni hisseler)","Temel EPS'den küçüktür ve daha temkinli bir ölçüdür.",["EPS","Seyrelme"]),
T(1,"Hisse Başına Defter Değeri","Book Value Per Share","BVPS","Özkaynağın hisse başına düşen payı.","Özkaynak / dolaşımdaki hisse","P/B ile birlikte okunur.",["PD/DD"]),
// Gelir tablosu
T(2,"Hasılat (Gelir)","Revenue / Sales","","Şirketin ürün ve hizmet satışından elde ettiği toplam gelir. Gelir tablosunun en üst satırıdır.","—","Büyümenin ilk göstergesidir, ama kârlılık hakkında bilgi vermez.",["Brüt Kâr","YoY"]),
T(2,"Satışların Maliyeti","Cost of Revenue / COGS","COGS","Satılan ürün ve hizmeti üretmenin doğrudan maliyeti.","—","Hasılattan düşülür, geriye brüt kâr kalır.",["Brüt Kâr"]),
T(2,"Brüt Kâr","Gross Profit","","Hasılat ile satışların maliyeti arasındaki fark.","Hasılat − satışların maliyeti","Çekirdek işin ne kadar kârlı olduğunu gösterir.",["Brüt Marj"]),
T(2,"Faaliyet Giderleri","Operating Expenses","OpEx","Ar-Ge, satış, pazarlama ve genel yönetim giderleri gibi üretimin dışındaki işletme maliyetleri.","—","Gelire göre oranı, ölçek avantajını gösterir.",["Ar-Ge","SG&A"]),
T(2,"Araştırma ve Geliştirme","Research & Development","Ar-Ge (R&D)","Yeni ürün ve teknoloji geliştirme harcamaları.","—","Teknoloji ve ilaç şirketlerinde geleceğe yatırımın göstergesidir.",["Faaliyet Giderleri"]),
T(2,"Satış, Genel ve Yönetim Giderleri","Selling, General & Administrative","SG&A","Pazarlama, satış, maaş ve genel idari giderler.","—","Hasılata oranı düşüyorsa şirket ölçek kazanıyor olabilir.",["Faaliyet Giderleri"]),
T(2,"FAVÖK","EBITDA","EBITDA","Faiz, vergi, amortisman ve itfa öncesi kâr.","Faaliyet kârı + amortisman ve itfa","Nakit üretim gücüne yaklaşık bir ölçüdür. Capex'i dikkate almaz, bu yüzden abartılı görünebilir.",["FVÖK","Amortisman"]),
T(2,"Faaliyet Kârı","Operating Income / EBIT","FVÖK (EBIT)","Faiz ve vergi öncesi, ana faaliyetlerden elde edilen kâr.","Brüt kâr − faaliyet giderleri","Finansman yapısından bağımsız, çekirdek kârlılığı gösterir.",["Faaliyet Marjı"]),
T(2,"Amortisman ve İtfa","Depreciation & Amortization","D&A","Maddi ve maddi olmayan duran varlıkların amortismana tabi maliyetinin faydalı ömür boyunca giderleştirilmesidir; dönem içinde doğrudan nakit çıkışı yaratmaz.","—","Nakit akışı tablosunda net kâra geri eklenir.",["FAVÖK","Capex"]),
T(2,"Faiz Gideri","Interest Expense","","Borçlar için ödenen faiz.","—","Borçlu şirketlerde kârı belirgin biçimde aşındırabilir.",["Faiz Karşılama Oranı"]),
T(2,"Vergi Öncesi Kâr","Pre-Tax Income","EBT","Faiz dahil tüm giderlerden sonra, vergiden önceki kâr.","FVÖK − net faiz gideri ± diğer gelir/gider","—",[]),
T(2,"Efektif Vergi Oranı","Effective Tax Rate","","Şirketin fiilen ödediği verginin vergi öncesi kâra oranı.","Vergi gideri / vergi öncesi kâr","Yasal orandan sapma, teşvik ve ertelenmiş vergilerden kaynaklanabilir.",[]),
T(2,"Net Kâr","Net Income","","Tüm giderler, faiz ve vergiler düşüldükten sonra hissedarlara kalan kâr. Gelir tablosunun alt satırıdır.","Hasılat − tüm giderler − faiz − vergi","Tek seferlik kalemler yüzünden dalgalanabilir. Nakit akışıyla birlikte okunmalıdır.",["Net Marj","Tek Seferlik Kalemler"]),
T(2,"Tek Seferlik Kalemler","One-Time Items","","Varlık satışı, dava, yeniden yapılandırma gibi sürekli olmayan kâr veya zarar kalemleri.","—","Bu kalemler net kârı çarpıtabilir. Düzeltilmiş kâr bunları ayıklar.",["Düzeltilmiş Kâr"]),
// Marjlar
T(3,"Brüt Marj","Gross Margin","","Her 1 $ hasılatın ne kadarının brüt kâr olarak kaldığı.","Brüt kâr / hasılat","Fiyatlama gücünü ve maliyet yapısını gösterir. Yazılım şirketlerinde yüksek, perakendede düşüktür.",["Brüt Kâr"]),
T(3,"Faaliyet Marjı","Operating Margin","","Hasılatın yüzde kaçının faaliyet kârı olduğu.","Faaliyet kârı / hasılat","Operasyonel verimliliğin en iyi göstergelerinden biridir.",["Faaliyet Kârı"]),
T(3,"FAVÖK Marjı","EBITDA Margin","","FAVÖK'ün hasılata oranı.","FAVÖK / hasılat","Farklı vergi ve borç yapısındaki şirketleri kıyaslamada kullanılır.",["FAVÖK"]),
T(3,"Net Marj","Net Profit Margin","","Hasılatın yüzde kaçının net kâr olduğu.","Net kâr / hasılat","Sürekli artan net marj, ölçek ekonomisi ve maliyet kontrolüne işaret eder.",["Net Kâr","Hasılat"]),
T(3,"FCF Marjı","FCF Margin","","Hasılatın yüzde kaçının serbest nakde dönüştüğü.","FCF / hasılat","Net marjdan düşükse kâr kalitesi sorgulanabilir.",["FCF"]),
// Bilanço
T(4,"Varlıklar","Assets","","Şirketin kontrol ettiği ve gelecekte ekonomik fayda sağlaması beklenen kaynaklar. Nakit, stok, alacak, tesis ve ekipman gibi.","Varlıklar = Yükümlülükler + Özkaynak","—",["Yükümlülükler","Özkaynak"]),
T(4,"Dönen Varlıklar","Current Assets","","Bir yıl içinde nakde dönmesi beklenen varlıklar: nakit, alacak, stok.","—","Kısa vadeli ödeme gücünün ilk bileşenidir.",["Cari Oran"]),
T(4,"Yükümlülükler","Liabilities","","Şirketin üçüncü kişilere olan borçları ve ödeme yükümlülükleri.","—","Kısa ve uzun vadeli olarak ayrılır.",["Net Borç"]),
T(4,"Özkaynak","Shareholders' Equity","","Varlıklar ile yükümlülükler arasındaki fark. Hissedarlara ait kısım.","Varlıklar − yükümlülükler","Geri alımlar ve birikmiş zararlar negatife çevirebilir. Bu tek başına kötü değildir.",["ROE","PD/DD"]),
T(4,"Nakit ve Nakit Benzerleri","Cash & Equivalents","","Kasadaki nakit ile vadesi çok kısa, kolayca nakde çevrilebilen yatırımlar.","—","Net borç hesabının temelidir.",["Net Borç"]),
T(4,"Net Borç","Net Debt","","Toplam borcun nakitten fazlası.","Toplam borç − nakit ve nakit benzerleri","Negatifse şirketin net nakit pozisyonu vardır.",["Net Borç/FAVÖK","Kurumsal Değer"]),
T(4,"Borç/Özkaynak Oranı","Debt-to-Equity","D/E","Şirketin borçla finanse edilme düzeyi.","Toplam borç / özkaynak","Sektöre göre değişir. Finans ve altyapı şirketlerinde doğal olarak yüksektir.",["Özkaynak"]),
T(4,"Net Borç/FAVÖK","Net Debt / EBITDA","","Şirketin net borcunu kaç yılda faaliyet kârıyla kapatabileceğine dair kaba bir ölçü.","Net borç / FAVÖK","Kaba bir kaldıraç göstergesidir; FAVÖK pozitif değilse anlamlı değildir. Eşikler sektöre, nakit akışının istikrarına ve borç vadesine göre değişir.",["Net Borç","FAVÖK"]),
T(4,"Cari Oran","Current Ratio","","Kısa vadeli borçların kısa vadeli varlıklarla karşılanma düzeyi.","Dönen varlıklar / kısa vadeli yükümlülükler","1'in altı kısa vadeli likidite baskısına işaret edebilir.",["Dönen Varlıklar"]),
T(4,"Asit-Test Oranı","Quick Ratio","","Stoklar hariç, daha sıkı bir likidite ölçüsü.","(Dönen varlıklar − stoklar − (varsa) peşin ödenmiş giderler) / kısa vadeli yükümlülükler","Stokların hızlı nakde dönmediği işlerde cari orandan daha güvenilirdir.",["Cari Oran"]),
T(4,"Faiz Karşılama Oranı","Interest Coverage","","Faaliyet kârının faiz giderini kaç kez karşıladığı.","FVÖK / faiz gideri","3'ün altı zayıf sayılır. 1'in altı faizin kârdan karşılanamadığı anlamına gelir.",["Faiz Gideri"]),
T(4,"Şerefiye","Goodwill","","Satın alma bedelinin, edinilen tanımlanabilir net varlıkların gerçeğe uygun değerini aşan kısmıdır.","Satın alma bedeli − tanımlanabilir net varlıkların gerçeğe uygun değeri","Değer düşüklüğü testinde silinirse net kârı bir seferde düşürür.",["Tek Seferlik Kalemler"]),
T(4,"Çalışma Sermayesi","Working Capital","","Günlük faaliyeti sürdürmek için gereken net kısa vadeli kaynak.","Dönen varlıklar − kısa vadeli yükümlülükler","Hızlı büyüyen şirketlerde nakit akışını tüketebilir.",["Cari Oran"]),
T(4,"Ertelenmiş Gelir","Deferred Revenue","","Müşteriye karşı henüz yerine getirilmemiş mal veya hizmet yükümlülükleri nedeniyle ertelenen, tahsil edilmiş ya da faturalandırılmış tutardır. Abonelik işlerinde yaygındır.","—","Artışı, gelecekteki hasılat için olumlu bir sinyaldir.",["Hasılat"]),
// Nakit akışı
T(5,"İşletme Nakit Akışı","Operating Cash Flow","OCF (CFO)","Şirketin esas faaliyetlerinden sağlanan nakit akışıdır; net kârı nakit dışı kalemler ve işletme sermayesi değişimleriyle uzlaştırır.","Net kâr + nakit dışı giderler/gelirler ± işletme sermayesi ve diğer düzeltmeler (dolaylı yöntem)","Net kârdan sürekli düşükse kâr kalitesi sorgulanmalıdır.",["FCF","Net Kâr"]),
T(5,"Yatırım Harcamaları","Capital Expenditures","Capex","Tesis, ekipman, veri merkezi ve bazı aktifleştirilen yazılım gibi uzun ömürlü varlıklar için yapılan sermaye harcamasıdır.","Nakit akışı tablosundaki maddi duran varlık ve ilgili uzun vadeli varlık alımlarına ilişkin nakit çıkışları (raporlama sınıflaması değişebilir)","Capex yükselişi büyüme yatırımını da maliyet baskısını da gösterebilir.",["FCF","Amortisman ve İtfa"]),
T(5,"Serbest Nakit Akışı","Free Cash Flow","FCF","Yatırım harcamaları düşüldükten sonra şirketin elinde kalan nakit. Temettü, geri alım ve borç ödemesi için kullanılabilir.","İşletme nakit akışı − capex","Net kârdan farklı bir nakit perspektifi sunar; ancak işletme sermayesi zamanlaması, yatırım harcamaları ve sınıflandırma tercihleri FCF'yi etkileyebilir. Sürdürülebilir FCF şirket değerlemesinde önemli bir girdidir.",["FCF Marjı","FCF Verimi"]),
T(5,"Nakit Dönüşüm Oranı","Cash Conversion","","Muhasebe kârının işletme nakit akışına veya serbest nakit akışına ne ölçüde dönüştüğünü gösterir; kullanılan tanım belirtilmelidir.","Yaygın tanım: işletme nakit akışı / net kâr. Alternatif analizlerde: FCF / net kâr","Uzun vadede 1 civarı ya da üstü sağlıklıdır.",["FCF","Net Kâr"]),
T(5,"Hisse Bazlı Ödeme","Stock-Based Compensation","SBC","Çalışanlara hisse, kısıtlı hisse veya opsiyon olarak verilen ücret. Genellikle verildiği anda nakit çıkışı yaratmaz; ancak hissedarlar açısından ekonomik maliyeti ve seyrelme etkisi vardır.","—","Dolaylı nakit akışı yönteminde net kâra geri eklenen nakit dışı giderlerden biridir. Bu nedenle SBC yüksekse FCF, hissedar seyrelmesini tek başına yansıtmayabilir.",["Seyrelme","FCF"]),
// Getiri ve verimlilik
T(6,"Özkaynak Kârlılığı","Return on Equity","ROE","Hissedar sermayesinin ne kadar kâr ürettiği.","Net kâr / ortalama özkaynak","Borçla şişirilebilir ve özkaynak küçüldüğünde anlamsız yükselebilir.",["Özkaynak","DuPont"]),
T(6,"Aktif Kârlılığı","Return on Assets","ROA","Toplam varlıkların ne kadar kâr ürettiği.","Net kâr / ortalama toplam varlık","Bankalar ve sermaye yoğun sektörlerde kıyas için uygundur.",["Varlıklar"]),
T(6,"Yatırılan Sermaye Getirisi","Return on Invested Capital","ROIC","Şirketin faaliyetleri için kullanılan borç ve özkaynak sermayesinin verimliliğini ölçer.","Vergi sonrası net faaliyet kârı (NOPAT) / ortalama yatırılan sermaye (tanım; borç, özkaynak, nakit ve diğer düzeltmeler yönteme göre değişebilir)","Sermaye maliyetinin üstü değer yaratır. Şirket kalitesinin en iyi ölçülerinden biridir.",["ROE","ROA"]),
T(6,"Varlık Devir Hızı","Asset Turnover","","Varlıkların hasılat üretme verimliliği.","Hasılat / ortalama toplam varlık","Perakendede yüksek, ağır sanayide düşüktür.",["DuPont"]),
T(6,"DuPont Analizi","DuPont Analysis","","ROE'yi üç parçaya ayırarak kaynağını gösterir: marj, devir hızı ve kaldıraç.","ROE = net marj × varlık devir hızı × (varlık/özkaynak)","ROE'nin kârlılıktan mı yoksa borçtan mı geldiğini ayırt eder.",["ROE","Net Marj"]),
// Sermaye dağıtımı
T(7,"Temettü","Dividend","","Şirketin kârından hissedarlara yaptığı nakit dağıtımı.","—","Düzenli ve artan temettü olgun, nakit üreten işe işaret eder.",["Temettü Verimi"]),
T(7,"Temettü Verimi","Dividend Yield","","Yıllık temettünün hisse fiyatına oranı.","Yıllık hisse başı temettü / hisse fiyatı","Çok yüksek verim, fiyat düşüşünün işareti olabilir.",["Dağıtım Oranı"]),
T(7,"Temettü Dağıtım Oranı","Payout Ratio","","Net kârın ne kadarının temettü olarak dağıtıldığını gösterir. FCF'ye oranı ayrı bir nakit temettü karşılama ölçüsüdür.","Toplam nakit temettü / net kâr. Alternatif FCF ödeme oranı: toplam nakit temettü / FCF","Çok yüksekse temettü sürdürülemeyebilir.",["Temettü"]),
T(7,"Hisse Geri Alımı","Share Buyback","","Şirketin kendi hissesini piyasadan satın alması.","—","Dolaşımdaki hisse sayısını azaltır ve EPS'yi destekler.",["Dolaşımdaki Hisse","Seyrelme"]),
T(7,"Seyrelme","Dilution","","Yeni hisse ihracının mevcut hissedarların payını küçültmesi.","—","Yıllık net hisse sayısı artışı seyrelmenin hızını gösterir.",["Seyreltilmiş EPS","SBC"]),
T(7,"Toplam Hissedar Getirisi","Total Shareholder Return","TSR","Hissedarın fiyat değişimi ve temettülerden elde ettiği toplam dönemsel getiridir; hesaplamada temettülerin yeniden yatırılması varsayımı kullanılabilir.","(Son fiyat − ilk fiyat + dönem içi hisse başı temettüler) / ilk fiyat; temettülerin yeniden yatırıldığı toplam getiri hesabı farklı sonuç verebilir.","Yalnızca fiyat getirisinden daha eksiksiz bir ölçüdür.",["Temettü"]),
// Büyüme ve dönemler
T(8,"Yıllık Bazda Değişim","Year-over-Year","YoY","Bir dönemin bir yıl önceki aynı dönemle karşılaştırılması.","(Bu dönem − geçen yıl aynı dönem) / geçen yıl aynı dönem","Aynı mevsimsel dönemi karşılaştırdığı için mevsimsellik etkisini azaltır; ancak tüm dönemsel etkileri ortadan kaldırmaz.",["QoQ","Bazı Etkisi"]),
T(8,"Çeyreklik Bazda Değişim","Quarter-over-Quarter","QoQ","Bir çeyreğin bir önceki çeyrekle karşılaştırılması.","(Bu çeyrek − önceki çeyrek) / önceki çeyrek","Hızlanma ve yavaşlamayı erken yakalar. Mevsimsel işlerde yanıltabilir.",["YoY"]),
T(8,"Bileşik Yıllık Büyüme Oranı","Compound Annual Growth Rate","CAGR","Birden fazla yıl boyunca ortalama yıllık büyüme hızı.","(Son değer / ilk değer)^(1/yıl sayısı) − 1","Dalgalanmaları düzleştirir. Başlangıç ve bitiş noktasına duyarlıdır.",["YoY"]),
T(8,"Son 12 Ay","Trailing Twelve Months","TTM / LTM","Gelir tablosu ve nakit akışı gibi dönem boyunca biriken akım kalemlerinde son dört çeyreğin toplamıdır. Bilanço kalemleri ise belirli bir tarihte ölçülür, dört çeyrek toplanmaz.","Son 4 çeyreğin toplamı","Her çeyrek yenilenir, bu yüzden güncel kıyas için idealdir.",["MRQ","FY"]),
T(8,"En Son Çeyrek","Most Recent Quarter","MRQ","Açıklanan en yeni çeyreklik dönem.","—","Bilanço verileri (borç, nakit) çoğunlukla MRQ'dan alınır.",["TTM"]),
T(8,"Mali Yıl","Fiscal Year","FY","Şirketin muhasebe yılı. Takvim yılıyla aynı olmayabilir.","—","Apple Eylül'de, Microsoft Haziran'da, Nvidia Ocak'ta kapatır. Kıyas yaparken dönem uyumuna bakın.",["TTM"]),
T(8,"Bazı Etkisi","Base Effect","","Geçen yılın çok düşük ya da çok yüksek olmasının büyüme oranını çarpıtması.","—","Düşük bazdan gelen %200 büyüme, mutlak olarak küçük olabilir.",["YoY"]),
T(8,"Organik Büyüme","Organic Growth","","Satın alma ve kur etkisi hariç büyüme.","—","Şirketin kendi işinin gerçek büyümesini gösterir.",["YoY"]),
T(8,"Tahmin (Guidance)","Guidance","","Yönetimin gelecek dönem veya yıl için açıkladığı hasılat, kâr, marj, yatırım harcaması ya da başka operasyonel göstergelere ilişkin beklentidir.","—","Tahminin altında kalmak çoğu zaman fiyata sert yansır.",["Konsensüs"]),
T(8,"Konsensüs Beklentisi","Consensus Estimate","","Analist tahminlerinin derlenmiş ortak beklentisidir; ortalama veya medyan gibi farklı yöntemlerle hesaplanabilir.","—","Fiyat, rakamın kendisinden çok konsensüse göre sürprize tepki verir.",["Beklenti Sürprizi"]),
T(8,"Beklenti Sürprizi","Earnings Surprise","","Açıklanan sonucun konsensüsten sapması.","(Gerçekleşen sonuç − konsensüs) / |konsensüs|; konsensüs sıfır veya negatifse yüzde sürpriz yanıltıcı olabilir.","Pozitif sürpriz olumlu fiyat tepkisi getirebilir ama kesin değildir.",["Konsensüs"]),
T(8,"40 Kuralı","Rule of 40","","Yazılım şirketleri için büyüme ve kârlılık dengesi ölçüsü.","Hasılat büyümesi % + FCF marjı % ≥ 40","Büyüme ile kârlılığı birlikte izler. Eşik ve kârlılık bileşeni (FCF marjı, FAVÖK marjı vb.) kaynaklara göre değişebilir.",["FCF Marjı"]),
T(8,"Bilanço Dönemi","Earnings Season","","Şirketlerin çeyreklik sonuçlarını açıkladığı yoğun dönem.","—","ABD'de çeyrek sona erdikten yaklaşık 2 ila 6 hafta içinde açıklanır.",["MRQ"]),
// Standartlar ve kurumlar
T(9,"GAAP","Generally Accepted Accounting Principles","US GAAP","ABD yerli ihraççıları için geçerli muhasebe standartlarıdır (US GAAP).","—","ABD yerli ihraççıları genellikle US GAAP kullanır; yabancı özel ihraççılar belirli koşullarda IASB tarafından yayımlanan IFRS ile raporlama yapabilir.",["Non-GAAP","SEC"]),
T(9,"Non-GAAP","Non-GAAP","","GAAP dışı, şirketin kendi tanımladığı düzeltilmiş ölçüler.","—","Bazı giderleri dışarıda bıraktığı için GAAP ile mutlaka karşılaştırılmalıdır.",["Düzeltilmiş Kâr"]),
T(9,"Düzeltilmiş Kâr","Adjusted Earnings","","Tek seferlik kalemler ve bazen SBC gibi giderler çıkarılmış kâr.","—","Şirketler arası tanım farkı vardır. Neyin çıkarıldığına bakın.",["Non-GAAP","Tek Seferlik Kalemler"]),
T(9,"UFRS / TFRS","International Financial Reporting Standards","IFRS","Avrupa, Türkiye ve birçok ülkede kullanılan uluslararası muhasebe standardı. Türkiye'de TFRS adıyla uygulanır.","—","GAAP ile bazı kalemler (ör. Ar-Ge aktifleştirme) farklı işlenir.",["GAAP"]),
T(9,"SEC","U.S. Securities and Exchange Commission","SEC","ABD sermaye piyasası düzenleyicisi. Şirket raporları EDGAR sisteminde yayımlanır.","—","Bu sitenin birincil veri kaynağıdır.",["10-K","10-Q"]),
T(9,"10-K","Annual Report (Form 10-K)","10-K","ABD yerli ihraççılarının yıllık denetlenmiş raporudur.","—","Yıllık verilerin en güvenilir kaynağıdır.",["10-Q","SEC"]),
T(9,"10-Q","Quarterly Report (Form 10-Q)","10-Q","Çeyreklik rapordur; yıllık rapor gibi denetlenmez, ara dönem finansalları genellikle bağımsız denetçi incelemesinden geçer. Yıl sonu çeyreği için ayrı 10-Q sunulmaz; yıllık 10-K içinde yer alır.","—","Dördüncü çeyrek = yıllık − ilk üç çeyrek şeklinde hesaplanır.",["10-K"]),
T(9,"8-K","Current Report (Form 8-K)","8-K","Önemli gelişmelerin (sonuç açıklaması, satın alma, yönetici değişimi vb.) çoğunlukla olaydan itibaren dört iş günü içinde bildirildiği güncel rapordur; bazı olaylarda farklı süreler geçerlidir.","—","Bilanço sonuçları genelde 8-K ekiyle duyurulur.",["SEC"]),
T(9,"20-F","Form 20-F","20-F","ABD'de yabancı özel ihraççı (foreign private issuer) statüsündeki şirketlerin yıllık raporlama formudur.","—","TSMC gibi yabancı şirketlerde 10-K yerine bu form görülür.",["10-K"]),
T(9,"XBRL","eXtensible Business Reporting Language","XBRL","Finansal verilerin makine tarafından okunabilir etiketlerle sunulduğu standart.","—","SEC verisini otomatik çekmeyi mümkün kılar.",["SEC"]),
T(9,"KAP","Kamuyu Aydınlatma Platformu","KAP","Türkiye'de halka açık şirketlerin finansal rapor ve olay bildirimlerini yayımladığı resmi platform.","—","Borsa İstanbul şirketleri için birincil kaynaktır.",["SPK"]),
T(9,"SPK","Sermaye Piyasası Kurulu","SPK","Türkiye'de sermaye piyasasını düzenleyen ve denetleyen kurum.","—","ABD'deki SEC'in karşılığıdır.",["KAP","SEC"]),
T(9,"Bağımsız Denetim","Independent Audit","","Finansal tabloların bağımsız denetçi tarafından denetlenmesi ve denetçinin bu tablolar hakkında görüş bildirmesidir.","—","Olumlu görüş yaygındır. Şartlı görüş, olumsuz görüş veya görüş bildirmekten kaçınma önemli uyarılardır; denetçi raporunun gerekçesi ve süreklilik değerlendirmesi de okunmalıdır.",["10-K"])
].map((x,i)=>{x.id=i;x.cat=CATS[x.c];return x});

// Gün değişimi Türkiye saatine (Europe/Istanbul) göre hesaplanır.
const EN_DESC = {
  "Market Capitalization":"The total market value of a company's outstanding shares.",
  "Shares Outstanding":"The total number of shares currently held by all shareholders.",
  "Free Float":"The portion of a company's shares available for public trading.",
  "Beta":"A measure of a stock's volatility relative to the overall market.",
  "Index":"A basket of securities used to track the performance of a market or segment.",
  "Enterprise Value":"A measure of a company's total operating value, including debt and subtracting cash.",
  "Price-to-Earnings":"The share price relative to the company's earnings per share.",
  "Forward P/E":"The share price relative to forecast earnings per share.",
  "Price/Earnings-to-Growth":"The P/E ratio adjusted for the expected earnings growth rate.",
  "Price-to-Sales":"A company's market value relative to its annual revenue.",
  "Price-to-Book":"A company's market value relative to its shareholders' equity.",
  "EV/EBITDA":"Enterprise value divided by earnings before interest, taxes, depreciation and amortization.",
  "EV/Sales":"Enterprise value divided by revenue.",
  "Earnings Yield":"The inverse of the P/E ratio, expressed as earnings relative to share price.",
  "FCF Yield":"Free cash flow expressed as a percentage of market capitalization.",
  "Earnings Per Share":"The portion of a company's net income attributable to each share.",
  "Diluted EPS":"Earnings per share assuming potentially dilutive securities become shares.",
  "Book Value Per Share":"Shareholders' equity attributable to each outstanding share.",
  "Revenue / Sales":"The total income a company earns from selling goods and services.",
  "Cost of Revenue / COGS":"The direct costs associated with producing goods or delivering services.",
  "Gross Profit":"Revenue remaining after subtracting the cost of revenue.",
  "Operating Expenses":"Costs of running the business, such as research, sales and administration.",
  "Research & Development":"Spending on developing new products, services and technologies.",
  "Selling, General & Administrative":"Sales, marketing, payroll and general administrative expenses.",
  "EBITDA":"Earnings before interest, taxes, depreciation and amortization.",
  "Operating Income / EBIT":"Profit from core operations before interest and income taxes.",
  "Depreciation & Amortization":"The allocation of long-lived asset costs over their useful lives.",
  "Interest Expense":"The cost a company incurs for borrowing money.",
  "Pre-Tax Income":"A company's profit after expenses and interest but before income taxes.",
  "Effective Tax Rate":"Income tax expense as a share of pre-tax income.",
  "Net Income":"The profit remaining after all expenses, interest and taxes.",
  "One-Time Items":"Non-recurring gains or losses that can distort reported earnings.",
  "Gross Margin":"The percentage of revenue remaining after direct production costs.",
  "Operating Margin":"Operating income expressed as a percentage of revenue.",
  "EBITDA Margin":"EBITDA expressed as a percentage of revenue.",
  "Net Profit Margin":"The percentage of revenue that remains as net income.",
  "FCF Margin":"Free cash flow expressed as a percentage of revenue.",
  "Assets":"Resources controlled by a company that are expected to provide economic benefits.",
  "Current Assets":"Assets expected to be converted into cash within one year.",
  "Liabilities":"A company's debts and other obligations to third parties.",
  "Shareholders' Equity":"The residual value of assets after subtracting liabilities.",
  "Cash & Equivalents":"Cash and highly liquid short-term investments.",
  "Net Debt":"Total debt minus cash and cash equivalents.",
  "Debt-to-Equity":"Total debt relative to shareholders' equity.",
  "Net Debt / EBITDA":"Net debt relative to EBITDA, a broad measure of leverage.",
  "Current Ratio":"Current assets divided by current liabilities.",
  "Quick Ratio":"Liquid current assets relative to current liabilities, excluding inventory.",
  "Interest Coverage":"Operating income divided by interest expense.",
  "Goodwill":"The premium paid in an acquisition above the fair value of identifiable net assets.",
  "Working Capital":"Current assets minus current liabilities.",
  "Deferred Revenue":"Amounts billed or collected for goods and services not yet delivered.",
  "Operating Cash Flow":"Cash generated by a company's core business operations.",
  "Capital Expenditures":"Cash spent on long-lived assets such as facilities, equipment and technology.",
  "Free Cash Flow":"Cash generated from operations after capital expenditures.",
  "Cash Conversion":"A measure of how effectively accounting profit turns into operating cash flow.",
  "Stock-Based Compensation":"Employee compensation paid in shares, restricted stock or stock options.",
  "Return on Equity":"Net income relative to average shareholders' equity.",
  "Return on Assets":"Net income relative to average total assets.",
  "Return on Invested Capital":"After-tax operating profit relative to the capital invested in the business.",
  "Asset Turnover":"Revenue generated for each unit of average assets.",
  "DuPont Analysis":"A breakdown of return on equity into margin, asset turnover and leverage.",
  "Dividend":"A distribution of company earnings or cash to shareholders.",
  "Dividend Yield":"Annual dividends per share relative to the share price.",
  "Payout Ratio":"The share of net income distributed to shareholders as dividends.",
  "Share Buyback":"A company's purchase of its own shares from the market.",
  "Dilution":"The reduction in existing shareholders' ownership percentage when new shares are issued.",
  "Total Shareholder Return":"The total return from share-price changes and dividends over a period.",
  "Year-over-Year":"A comparison of a period with the same period one year earlier.",
  "Quarter-over-Quarter":"A comparison of one quarter with the immediately preceding quarter.",
  "Compound Annual Growth Rate":"The annualized rate at which a value grows over multiple years.",
  "Trailing Twelve Months":"The total results for the most recent twelve-month period.",
  "Most Recent Quarter":"The latest reported three-month financial period.",
  "Fiscal Year":"A company's twelve-month accounting and reporting period.",
  "Base Effect":"A change in the comparison baseline that can make growth rates appear unusually high or low.",
  "Organic Growth":"Growth generated by existing operations, excluding acquisitions and disposals.",
  "Guidance":"Management's outlook for future financial or operating performance.",
  "Consensus Estimate":"The average or combined forecast from analysts covering a company.",
  "Earnings Surprise":"The difference between reported earnings and analyst expectations.",
  "Rule of 40":"A software-company benchmark combining revenue growth and profit margin.",
  "Earnings Season":"The period when public companies report quarterly or annual results.",
  "Generally Accepted Accounting Principles":"The accounting standards used for financial reporting in the United States.",
  "Non-GAAP":"A financial measure adjusted to exclude or reclassify items under a company's chosen definition.",
  "Adjusted Earnings":"Reported earnings modified to exclude selected items considered non-recurring or non-core.",
  "International Financial Reporting Standards":"International accounting standards used in many countries.",
  "U.S. Securities and Exchange Commission":"The U.S. federal agency that oversees securities markets and public-company disclosures.",
  "Annual Report (Form 10-K)":"A public company's comprehensive annual filing with the SEC.",
  "Quarterly Report (Form 10-Q)":"A public company's periodic quarterly filing with the SEC.",
  "Current Report (Form 8-K)":"An SEC filing used to disclose significant events between periodic reports.",
  "Form 20-F":"The annual report form generally used by foreign private issuers listed in the United States.",
  "eXtensible Business Reporting Language":"A structured data format used to make business and financial reports machine-readable.",
  "Kamuyu Aydınlatma Platformu":"Turkey's public disclosure platform for companies and capital-market announcements.",
  "Sermaye Piyasası Kurulu":"Turkey's Capital Markets Board, which regulates the country's capital markets.",
  "Independent Audit":"An independent examination of financial statements and related disclosures."
};
function istanbulDayKey() {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const v = Object.fromEntries(parts.map(p => [p.type,p.value]));
  return v.year + '-' + v.month + '-' + v.day;
}
function currentLanguage() {
  return document.documentElement.dataset.language === 'en' || document.documentElement.lang === 'en' ? 'en' : 'tr';
}
function renderDailyTerm(card, dayKey) {
  const day = Math.floor(Date.parse(dayKey + 'T00:00:00Z') / 864e5);
  const term = D[((day % D.length) + D.length) % D.length];
  const en = currentLanguage() === 'en';
  card.href = 'sozluk/index.html#t' + term.id;
  const name = card.querySelector('#dailyTermName');
  const desc = card.querySelector('#dailyTermDesc');
  const formula = card.querySelector('#dailyTermFormula');
  const title = en ? term.en : term.tr;
  if (name) name.textContent = title || term.tr;
  if (desc) desc.textContent = en ? (EN_DESC[term.en] || 'A financial concept used to analyze company performance and financial statements.') : term.d;
  if (formula) formula.textContent = en ? 'See the glossary entry for the definition and calculation.' : term.f;
  card.setAttribute('aria-label', (en ? 'Term of the day: ' : 'Günün terimi: ') + title + (en ? '. Read in the glossary.' : '. Sözlükte oku.'));
}
export function mountDailyTerm() {
  const card = document.getElementById('dailyTermCard');
  if (!card || !D.length) return;
  let dayKey = istanbulDayKey();
  renderDailyTerm(card, dayKey);
  window.addEventListener('fsz:language', () => renderDailyTerm(card, dayKey));
  // Sayfa gece yarısı açık kalırsa da yeni terimi otomatik göster.
  window.setInterval(() => {
    const nextDay = istanbulDayKey();
    if (nextDay !== dayKey) {
      dayKey = nextDay;
      renderDailyTerm(card, dayKey);
    }
  }, 30000);
}
