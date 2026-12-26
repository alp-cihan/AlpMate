AlpMate 0.9 | Windows
ZIP içindeki AlpMate09 klasörünü alpmate.db ile aynı dizine koy.
Start.cmd dosyasını çalıştır. İlk açılışta FastAPI ve Uvicorn için internet gerekir.
Önce üst klasörlerdeki .venv, bulunamazsa PATH üzerindeki Python kullanılır.
Tarayıcı otomatik açılmazsa http://127.0.0.1:8765 adresine git.
Sunucuyu kapatmak için terminalde Ctrl+C kullan.
Python 3.10+ gerekir. Node kurulumu yalnızca arayüzü yeniden derlemek için gerekli.

Önce üst dizindeki alpmate.db, yoksa server.py yanındaki alpmate.db okunur.
Mevcut veriler değişmez. Yeni analizler sonrasında sayfayı yenile.
Önceden kaydedilmiş maçlar tarayıcıya yerel ağ geri döngüsü üzerinden iletilir.
Bu arayüz kişisel bilgisayarda yerel kullanım içindir.
Analiz olmayan veya sonucu belirsiz oyunlar toplama girmez.
İlk filtre tüm modlar, varsa pashalp ve derinlik 15. Aynı maç, renk ve derinlikte en son analiz kullanılır.
10+ seçeneği, analiz edilen oyuncunun en az 10 hamle yaptığı oyunları gösterir.
Kaynak kodlar frontend altında. Çift tıklanan HTML sürümü için elle dosya seçimi gerekir.
Puan grafiği yalnızca seçili türdeki dereceli maçların kayıtlı puanlarını maç sırasıyla gösterir. Grafik türü sağdaki sonuç dağılımını değiştirmez. Sonuçlar üst filtrelerdeki tüm analizlere aittir.

Antrenman / Practice
Etkin filtrelerde 90 cp üstü kayıplar, kaçırılan matlar ve mata izin veren hamleler taranır. Aynı konum bir turda bir defa gösterilir. En fazla 10 soru seçilir. Önce taşı, sonra hedefi seç. Terfi sırasında Q/R/B/N düğmeleri vezir/kale/fil/at seçer.
Puan, ilk denemede ipucusuz motor önerisiyle eşleşen hamleleri ve doğrudan matları sayar. Eşdeğer alternatifler yeniden hesaplanmaz. Tur sonucu kalıcı olarak saklanmaz. Kapatmak için Esc kullan.
