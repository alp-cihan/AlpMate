# AlpMate • React maç inceleme ekranı
AlpMate.html dosyasını tarayıcıda aç. Kurulum ve bağlantı gerekmez. “Veritabanı aç” ile kendi v0.5 alpmate.db dosyanı seç. Dosyanın bellekteki kopyası okunur. Analiz devam ediyorsa tamamlandığında dosyayı yeniden seç. Arka planda sunucu çalışmaz.

Sol ve sağ oklarla analiz edilen tarafın kararları arasında gez. Tahta oynanan hamleden sonraki konumu gösterir. Yeşil ok aynı başlangıç konumundaki motor alternatifidir. En iyi hamle düğmesi alternatif konumu açar. Grafikte analiz edilen oyuncunun hamle sonrası skorları yer alır. Yukarı o oyuncu lehine, merkez eşitlik. Görselleştirme için tanh(cp/360) kullanılır. Matlar ±1500 cp konumunda gösterilir ve ACPL hesabına girmez. Örnek veri Opera Partisi'nin siyah hamlelerinden Stockfish 17.1 Lite ile üretildi.

## Geliştirme
Node.js ile bu klasörde npm ci ve npm run build çalıştır. App.jsx arayüzü ve SQLite okuyucusunu, style.css tasarımı içerir. Bu sürüm JSX kullanır. Gelecekte FastAPI bağlamak için read fonksiyonunu aynı biçimde JSON dönen bir istekle değiştirebilirsin.

## Language / Dil
Use EN or TR in the header. English is the default. The preference is saved locally when browser storage is available. The database is read only. To edit translations see language.js.
Üst bardaki EN ve TR düğmeleriyle dil değişir. Tercih tarayıcıda saklanır. Veritabanı değişmez. Çeviriler language.js içindedir.

## Tahta göstergeleri
Dikey çubuk Stockfish skorunu avantajlı tarafın ucunda mutlak değer olarak gösterir. M1 bir hamlede mat anlamına gelir. Çubuk yüzdesi kazanma olasılığı değildir. Sağdaki işaretli puan her zaman analiz edilen taraf açısındandır.
Her oyuncu satırında o oyuncunun aldığı taşlar PGN geçmişinden okunur. Geçmiş eşleşmezse simgelerin yerinde çizgi görünür. Materyal farkı gösterilen konumdan hesaplanır (piyon 1, at ve fil 3, kale 5, vezir 9). Öneriyi açınca göstergeler de o hamleye göre güncellenir.

## AlpMate 0.6
React computes the selected side's move scores from v0.5 data. Arrow keys step through both players if the saved PGN matches the reviewed positions. When replay fails, only the analyzed moves are shown. Opponent moves are unscored. Chart points refer to analyzed moves only.

## Hesaplama
AlpMate doğruluk puanı deneysel bir ölçektir. Chess.com puanıyla karşılaştırma amacı taşımaz. Skor hamleyi yapan tarafın bakış açısındandır. advantage(cp) = 1/(1+exp(-cp/180)). Zorunlu mat lehine 1, aleyhine 0 kullanılır. Bu değer bir avantaj endeksidir. Mat mesafesi hesaba katılmaz. Kayıp = max(0, en iyi endeks - oynanan endeks). Hamle puanı = 100 × exp(-5 × kayıp). 180 ve 5 deneysel seçimlerdir. Oyun puanı, matlar dahil analiz edilmiş hamle puanlarının aritmetik ortalamasıdır. ACPL yalnızca sayısal hamleleri kapsar. Çok kısa oyunlar ve zaten sonuçlanmış pozisyonlar ortalamayı etkileyebilir.

## Kurulum
frontend klasörünü ve accuracy.py dosyasını alpmate.db yanına koy. Hazır frontend/AlpMate.html dosyasını aç ve veritabanını seç. Python 3.10+ ile python accuracy.py pashalp --depth 15 komutu tüm kayıtlı oyunları, --mode rapid --rated eklemek yalnızca dereceli Rapid sonuçlarını raporlar. Her oyun ve renk için seçilen derinlikte en son kaydedilen analiz kullanılır. Hamle ortalamasında her hamle, maç ortalamasında her maç eşit ağırlık taşır. Veritabanına yazılmaz.
