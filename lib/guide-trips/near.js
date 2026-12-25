// The guides' own routes as trips: islands, coasts and countries a flight of a few hours
// away. Format: ./index.js.
module.exports = {
  santorini: `
# 1 | פירה | סנטוריני @ Santorini, Greece
11:00 | הסמטאות על הצוק | Fira | u | 36.4168,25.4322
13:30 | מוזיאון התרה הפרהיסטורית | Museum of Prehistoric Thera | c | 36.4172,25.4329
18:00 | ערב בפירוסטפני | Firostefani | v | 36.4245,25.4290
# 2 | ההליכה לאיה
08:30 | יוצאים ברגל מפירה | Three Bells of Fira | n | 36.4225,25.4300 | כובע ומים, אין צל בדרך
10:00 | אימרוביגלי וסקארוס | Skaros Rock | v | 36.4317,25.4180
13:30 | סמטאות איה | Oia | u | 36.4618,25.3753
18:00 | שקיעה באיה | Oia Castle | v | 36.4606,25.3728
# 3 | הקלדרה
10:00 | שייט להר הגעש | Nea Kameni | a | 36.4040,25.3960
12:00 | המעיינות החמים | Palea Kameni | s | 36.3990,25.3830
17:00 | טעימות ביקב | Santo Wines | f | 36.3888,25.4367
# 4 | דרום וחופים
09:00 | אקרוטירי העתיקה | Akrotiri Archaeological Site | h | 36.3515,25.4035
11:00 | תצפית לחוף האדום | Red Beach | v | 36.3485,25.3945
13:00 | החול השחור בפריסה | Perissa Beach | s | 36.3570,25.4745
`,
  crete: `
# 1 | לחניה | חניה @ Chania, Crete, Greece
15:00 | נסיעה מערבה לחניה | Chania Bus Station | t | 35.5117,24.0168
18:00 | הנמל הוונציאני | Old Venetian Harbour | u | 35.5182,24.0170
20:00 | ארוחת ערב בעיר העתיקה | Halidon Street | f | 35.5155,24.0178
# 2 | באלוס
09:00 | שייט מקיסמוס | =Kissamos Port, Kissamos, Crete, Greece | t | 35.5165,23.6380
12:00 | הלגונה של באלוס | =Balos Beach, Crete, Greece | s | 35.5800,23.5885
# 3 | אלפונסי ופלסרנה
10:30 | חוף אלפונסי | =Elafonissi Beach, Crete, Greece | s | 35.2715,23.5410
18:00 | שקיעה בפלסרנה | =Falassarna Beach, Crete, Greece | s | 35.4935,23.5790
# 4 | ערוץ סמריה
07:30 | הכניסה לערוץ | =Xyloskalo, Omalos, Crete, Greece | t | 35.3080,23.9185
08:00 | הליכה בערוץ סמריה | =Samaria Gorge, Crete, Greece | n | 35.2700,23.9620 | יום הליכה מלא, בירידה
15:30 | סירה מאגיה רומלי | =Agia Roumeli, Crete, Greece | s | 35.2310,23.9600
# 5 | רתימנו | רתימנו @ Rethymno, Crete, Greece
09:30 | נסיעה לרתימנו | Rethymno Bus Station | t | 35.3680,24.4690
11:30 | המבצר | Fortezza of Rethymno | h | 35.3722,24.4712
15:00 | העיר העתיקה | Rimondi Fountain | u | 35.3697,24.4735
19:00 | ערב בנמל הוונציאני | Rethymno Venetian Harbour | f | 35.3710,24.4770
# 6 | הרקליון וקנוסוס | הרקליון @ Heraklion, Crete, Greece
10:30 | המוזיאון הארכאולוגי | Heraklion Archaeological Museum | c | 35.3388,25.1367
15:00 | ארמון קנוסוס | =Knossos, Crete, Greece | h | 35.2980,25.1631
19:00 | ערב ליד מבצר הנמל | Koules Fortress | v | 35.3447,25.1367
# 7 | ספינלונגה
09:30 | סירה מפלאקה | =Plaka, Lasithi, Crete, Greece | t | 35.2985,25.7270
10:30 | האי ספינלונגה | =Spinalonga, Crete, Greece | h | 35.2975,25.7380
18:00 | ערב באגיוס ניקולאוס | =Lake Voulismeni, Agios Nikolaos, Crete, Greece | u | 35.1915,25.7175
`,
  rhodes: `
# 1 | העיר העתיקה | רודוס @ Rhodes, Greece
09:30 | רחוב האבירים | Street of the Knights | h | 36.4452,28.2262
10:30 | ארמון המאסטר הגדול | Palace of the Grand Master of the Knights of Rhodes | h | 36.4456,28.2242
14:00 | בית הכנסת קהל שלום | Kahal Shalom Synagogue | h | 36.4421,28.2305 | המוזיאון היהודי באותו מתחם. סגור בשבת
19:00 | ערב בחצרות | Hippocrates Square | l | 36.4437,28.2285
# 2 | לינדוס
09:00 | האקרופוליס של לינדוס | =Acropolis of Lindos, Lindos, Rhodes, Greece | h | 36.0915,28.0882
12:30 | צהריים בכפר | =Lindos, Rhodes, Greece | f | 36.0918,28.0855
14:30 | מפרץ פאולוס הקדוש | =Saint Paul's Bay, Lindos, Rhodes, Greece | s | 36.0868,28.0880
# 3 | החוף המזרחי
09:30 | מעיינות קליתאה | =Kallithea Springs, Rhodes, Greece | s | 36.3785,28.2365
12:30 | מפרץ אנתוני קווין | =Anthony Quinn Bay, Rhodes, Greece | s | 36.3230,28.2100 | להביא שנורקל
16:00 | חוף צמביקה | =Tsambika Beach, Rhodes, Greece | s | 36.2310,28.1500
# 4 | הדרום
11:00 | פרסוניסי ברוח | =Prasonisi, Rhodes, Greece | s | 35.8880,27.7680
17:00 | שקיעה ממבצר מונוליתוס | =Monolithos Castle, Rhodes, Greece | v | 36.1235,27.7265
`,
  cyprus: `
# 1 | פאפוס | פאפוס @ Paphos, Cyprus
09:30 | הפארק הארכיאולוגי והפסיפסים | Paphos Archaeological Park | h | 34.7580,32.4080
13:00 | קברי המלכים | Tombs of the Kings | h | 34.7752,32.4070
17:30 | שקיעה בסלע אפרודיטה | =Petra tou Romiou, Cyprus | v | 34.6640,32.6270
# 2 | אקמאס
09:30 | סירה מלאצי | =Latchi Harbour, Polis, Cyprus | t | 35.0410,32.3950
11:00 | הלגונה הכחולה | =Blue Lagoon, Akamas, Cyprus | s | 35.0790,32.3090
19:00 | ערב בנמל פאפוס | Paphos Harbour | f | 34.7545,32.4085
# 3 | טרודוס ולימסול | לימסול @ Limassol, Cyprus
09:30 | מנזר קיקוס | =Kykkos Monastery, Cyprus | h | 34.9839,32.7413
12:30 | הכפר אומודוס | =Omodos, Cyprus | u | 34.8480,32.8090
15:30 | קוריון העתיקה | =Kourion, Cyprus | h | 34.6643,32.8877
19:00 | ערב במרינה | Limassol Marina | l | 34.6700,33.0400
# 4 | המזרח | איה נאפה @ Ayia Napa, Cyprus
10:00 | ניסי ביץ' | Nissi Beach | s | 34.9875,33.9710
12:30 | מערות הים | Sea Caves | s | 34.9680,34.0510
14:00 | כף גרקו | Cape Greco | v | 34.9630,34.0780
17:30 | טיילת לרנקה | =Finikoudes Beach, Larnaca, Cyprus | u | 34.9120,33.6380
`,
  tenerife: `
# 1 | הדרום | דרום טנריף @ Tenerife, Spain
14:00 | חוף בלוס כריסטיאנוס | =Playa de Los Cristianos, Arona, Tenerife, Spain | s | 28.0500,-16.7170
18:00 | טיילת קוסטה אדחה | =Playa de las Vistas, Arona, Tenerife, Spain | u | 28.0520,-16.7240
# 2 | הר טיידה
09:30 | הרכבל לטיידה | =Teleferico del Teide, Tenerife, Spain | a | 28.2545,-16.6255 | בהזמנה מראש, ורק ביום בהיר
12:30 | שביל סלעי גרסיה | =Roques de Garcia, Tenerife, Spain | n | 28.2230,-16.6310
20:30 | תצפית כוכבים | =Parador de Las Canadas del Teide, Tenerife, Spain | v | 28.2247,-16.6270 | להביא מעיל, קר בלילה
# 3 | המערב
10:00 | שייט לווייתנים | =Puerto de Los Gigantes, Tenerife, Spain | s | 28.2480,-16.8415
15:30 | הכפר מסקה | =Masca, Tenerife, Spain | n | 28.3045,-16.8405
# 4 | לה לגונה | לה לגונה @ San Cristobal de La Laguna, Tenerife, Spain
10:30 | העיר העתיקה של לה לגונה | Plaza del Adelantado | u | 28.4870,-16.3130
12:30 | הקתדרלה | La Laguna Cathedral | h | 28.4889,-16.3165
18:00 | שקיעה בתצפיות אנאגה | =Mirador Pico del Ingles, Tenerife, Spain | v | 28.5330,-16.2640
# 5 | אנאגה
09:30 | שביל בין העננים | =Cruz del Carmen, Anaga, Tenerife, Spain | n | 28.5315,-16.2800
14:00 | חוף שחור בבניחו | =Playa de Benijo, Tenerife, Spain | s | 28.5740,-16.1890 | הזרמים חזקים, נכנסים בזהירות
# 6 | פוארטו דה לה קרוז | פוארטו דה לה קרוז @ Puerto de la Cruz, Tenerife, Spain
10:00 | המרכז והנמל הישן | Plaza del Charco | u | 28.4170,-16.5510
12:00 | הבריכות על הים | Lago Martianez | s | 28.4180,-16.5430
15:30 | הגן הבוטני | Jardin Botanico | n | 28.4110,-16.5360
# 7 | יום של כלום בדרום | דרום טנריף @ Tenerife, Spain
10:30 | חוף אל דוקה | =Playa del Duque, Costa Adeje, Tenerife, Spain | s | 28.0930,-16.7430
17:00 | נסיעה לשדה הדרומי | =Tenerife South Airport, Tenerife, Spain | t | 28.0445,-16.5725
`,
  montenegro: `
# 1 | קוטור | קוטור @ Kotor, Montenegro
15:00 | העיר העתיקה | Kotor Old Town | u | 42.4247,18.7712
16:30 | קתדרלת טריפון הקדוש | Cathedral of Saint Tryphon | h | 42.4243,18.7716
20:00 | ערב בסמטאות | Square of Arms | l | 42.4251,18.7703 | אחרי שאוניות הקרוז עוזבות
# 2 | החומות ופרסט
08:00 | העלייה לחומות | Kotor Fortress | v | 42.4236,18.7760 | מוקדם, לפני החום
14:00 | פרסט | =Perast, Montenegro | u | 42.4870,18.6990
15:30 | סירה לגבירת הסלעים | =Our Lady of the Rocks, Perast, Montenegro | h | 42.4866,18.6888
# 3 | לובצ'ן ובודווה | בודווה @ Budva, Montenegro
09:30 | כביש הפניות ללובצ'ן | =Kotor Serpentine, Montenegro | v | 42.4090,18.7820
11:30 | המאוזוליאום של נייגוש | =Njegos Mausoleum, Lovcen, Montenegro | h | 42.3995,18.8378
18:00 | ערב בבודווה | Budva Old Town | u | 42.2780,18.8375
# 4 | החופים
10:00 | חוף מוגרן | Mogren Beach | s | 42.2755,18.8325
15:30 | תצפית על סווטי סטפן | =Sveti Stefan, Montenegro | v | 42.2560,18.8960
19:30 | ערב בעיר העתיקה | Budva Citadel | l | 42.2773,18.8383
# 5 | לצפון | ז'בליאק @ Zabljak, Montenegro
09:00 | נסיעה דרך הקניונים | =Piva Lake, Pluzine, Montenegro | v | 43.1530,18.8450
17:00 | ז'בליאק | Zabljak | u | 43.1547,19.1230
# 6 | דורמיטור
09:30 | האגם השחור | Black Lake | n | 43.1470,19.0920
12:00 | מסלול הליכה בפארק | =Durmitor National Park, Zabljak, Montenegro | n | 43.1500,19.0800
# 7 | קניון טארה
09:30 | גשר ג'ורג'ביץ' | =Djurdjevica Tara Bridge, Montenegro | a | 43.1503,19.2952
11:00 | רפטינג בטארה | =Tara River Canyon, Montenegro | a | 43.1600,19.2900
16:00 | חזרה לשדה בפודגוריצה | =Podgorica Airport, Podgorica, Montenegro | t | 42.3594,19.2519
`,
  albania: `
# 1 | טירנה | טירנה @ Tirana, Albania
11:00 | כיכר סקנדרבג | Skanderbeg Square | u | 41.3275,19.8187
13:00 | בונקארט 2 | Bunk'Art 2 | h | 41.3270,19.8205
18:30 | ערב בבלוקו | Blloku | l | 41.3200,19.8150
# 2 | דאייטי
10:00 | רכבל לדאייטי | Dajti Ekspres Cable Car | a | 41.3410,19.8640
11:00 | תצפית מההר | =Mount Dajt, Tirana, Albania | v | 41.3650,19.9080
15:30 | בונקארט 1 | Bunk'Art 1 | h | 41.3500,19.8620
# 3 | ברט | ברט @ Berat, Albania
09:30 | נסיעה לברט | Berat Bus Terminal | t | 40.7290,19.9350
13:00 | שכונת מנגלם | Mangalem | u | 40.7060,19.9470
18:00 | הטיילת וגשר גוריצה | Gorica Bridge | v | 40.7027,19.9440
# 4 | המבצר והיקב
09:30 | מבצר ברט | Berat Castle | h | 40.7080,19.9457
11:00 | מוזיאון אונופרי | Onufri Iconographic Museum | r | 40.7085,19.9465
15:30 | יקב באזור | Cobo Winery | f | 40.7900,19.9200
# 5 | ג'ירוקסטר | ג'ירוקסטר @ Gjirokaster, Albania
09:30 | נסיעה לג'ירוקסטר | Gjirokaster | t | 40.0830,20.1430
14:00 | הבזאר הישן | Gjirokaster Bazaar | k | 40.0745,20.1385
17:00 | המבצר | Gjirokaster Castle | h | 40.0738,20.1408
# 6 | הבתים העות'מאניים
10:00 | בית סקנדולי | Skenduli House | h | 40.0745,20.1355
12:00 | בית זקאטה | Zekate House | h | 40.0770,20.1345
# 7 | העין הכחולה וקסמיל | סרנדה @ Sarande, Albania
10:00 | העין הכחולה | =Blue Eye, Muzine, Albania | n | 39.9237,20.1930
14:00 | חופי קסמיל | =Ksamil Beach, Ksamil, Albania | s | 39.7690,19.9990
19:30 | ערב בטיילת של סרנדה | Sarande Promenade | l | 39.8740,20.0060
# 8 | בוטרינט
09:30 | בוטרינט | =Butrint National Park, Albania | h | 39.7460,20.0205
14:30 | איי קסמיל | =Ksamil Islands, Ksamil, Albania | s | 39.7700,19.9930
# 9 | חופים שמגיעים אליהם מהים
10:00 | שייט לחופים הנסתרים | Port of Sarande | s | 39.8725,20.0050
18:00 | שקיעה ממבצר לקורסי | Lekuresi Castle | v | 39.8660,20.0270
# 10 | הימארה ולוגארה | הימארה @ Himare, Albania
10:00 | חוף אחרון בהימארה | =Livadi Beach, Himare, Albania | s | 40.1080,19.7280
14:00 | מעבר לוגארה | =Llogara Pass, Albania | v | 40.1990,19.5920
18:30 | חזרה לטירנה | =Skanderbeg Square, Tirana, Albania | t | 41.3275,19.8187
`,
  georgia: `
# 1 | טביליסי העתיקה | טביליסי @ Tbilisi, Georgia
10:30 | העיר העתיקה | Tbilisi Old Town | u | 41.6910,44.8075
12:00 | רובע המרחצאות | Abanotubani | a | 41.6880,44.8110
16:30 | רכבל לנריקלה | Narikala Fortress | v | 41.6879,44.8087
20:00 | גשר השלום | Bridge of Peace | l | 41.6930,44.8083
# 2 | מצחטה ושוק הגשר היבש
09:30 | קתדרלת סבטיצחובלי | =Svetitskhoveli Cathedral, Mtskheta, Georgia | h | 41.8422,44.7210
11:00 | מנזר ג'ווארי | =Jvari Monastery, Mtskheta, Georgia | v | 41.8383,44.7333
15:00 | שוק הגשר היבש | Dry Bridge Market | k | 41.7010,44.8030
19:00 | ערב בפבריקה | Fabrika | l | 41.7095,44.8025
# 3 | הדרך הצבאית | קזבגי @ Stepantsminda, Georgia
09:00 | מבצר אננורי | =Ananuri Fortress, Ananuri, Georgia | h | 42.1640,44.7030
12:30 | תצפית גודאורי | =Russia-Georgia Friendship Monument, Gudauri, Georgia | v | 42.4925,44.4530
16:00 | סטפנצמינדה | Stepantsminda | u | 42.6570,44.6410
# 4 | כנסיית גרגטי
08:30 | כנסיית השילוש בגרגטי | Gergeti Trinity Church | h | 42.6625,44.6205
12:30 | מפלי גווולטי | =Gveleti Waterfall, Kazbegi, Georgia | n | 42.7060,44.6210
16:00 | חזרה לטביליסי | =Tbilisi, Georgia | t | 41.7151,44.8271
# 5 | קאחתי | קאחתי @ Kakheti, Georgia
10:30 | סיגנאגי | =Sighnaghi, Georgia | u | 41.6190,45.9220
12:00 | מנזר בודבה | =Bodbe Monastery, Sighnaghi, Georgia | h | 41.6065,45.9330
15:00 | יקב קוורי וארוחה ארוכה | =Telavi, Kakheti, Georgia | f | 41.9190,45.4740
# 6 | לכיוון סוונטי | סוונטי @ Mestia, Georgia
08:00 | נסיעה למסטיה | Mestia | t | 43.0450,42.7290 | יום שלם בדרך, או טיסה קטנה מטביליסי כשהיא יוצאת
19:00 | ערב בכיכר של מסטיה | Seti Square | f | 43.0455,42.7275
# 7 | מסטיה
09:30 | מוזיאון סוונטי | Svaneti Museum of History and Ethnography | c | 43.0430,42.7330
11:30 | המגדלים המבוצרים | Margiani House Museum | h | 43.0490,42.7330
13:30 | שביל לקרחון צ'לאדי | =Chalaadi Glacier, Mestia, Georgia | n | 43.1190,42.7430
# 8 | אושגולי
09:00 | ג'יפ לאושגולי | =Ushguli, Georgia | u | 42.9170,43.0150
11:30 | כנסיית למריה | =Lamaria Church, Ushguli, Georgia | h | 42.9200,43.0220
17:00 | חזרה למסטיה | Mestia | t | 43.0450,42.7290
`,
  iceland: `
# 1 | רייקיאוויק | רייקיאוויק @ Reykjavik, Iceland
14:00 | כנסיית הלגרימסקירקיה | Hallgrimskirkja | h | 64.1417,-21.9266
15:30 | הרחוב הראשי | Laugavegur | u | 64.1450,-21.9220
17:30 | הנמל הישן | Old Harbour | u | 64.1510,-21.9430
# 2 | מעגל הזהב | הדרום @ South Iceland, Iceland
09:30 | תינגווליר | =Thingvellir National Park, Iceland | n | 64.2559,-21.1300
12:30 | הגייזר | =Strokkur, Geysir, Iceland | n | 64.3127,-20.3008
14:30 | גולפוס | =Gullfoss, Iceland | n | 64.3271,-20.1199
18:00 | לינה בדרום | =Hvolsvollur, Iceland | t | 63.7530,-20.2240
# 3 | החוף הדרומי
09:30 | סליאלנדספוס | =Seljalandsfoss, Iceland | n | 63.6156,-19.9886
11:30 | סקוגאפוס | =Skogafoss, Iceland | n | 63.5321,-19.5114
15:00 | חוף החול השחור | =Reynisfjara, Vik, Iceland | s | 63.4044,-19.0450 | הגלים מסוכנים, לא מתקרבים למים
17:30 | הכפר ויק | =Vik i Myrdal, Iceland | u | 63.4186,-19.0060
# 4 | לגונת הקרחונים | דרום מזרח @ Southeast Iceland, Iceland
10:00 | שביל בסקפטאפל | =Svartifoss, Skaftafell, Iceland | n | 64.0275,-16.9753
14:00 | יוקולסרלון | =Jokulsarlon, Iceland | n | 64.0484,-16.1790
16:00 | חוף היהלומים | =Diamond Beach, Iceland | s | 64.0440,-16.1777
# 5 | הפיורדים המזרחיים | המזרח @ East Iceland, Iceland
10:00 | הופן | =Hofn, Iceland | u | 64.2539,-15.2082
14:00 | דיופיבוגור | =Djupivogur, Iceland | u | 64.6570,-14.2850
17:00 | אגילסטאדיר | =Egilsstadir, Iceland | t | 65.2670,-14.3940
# 6 | סיידיספיורדור
10:00 | סיידיספיורדור | =Seydisfjordur, Iceland | u | 65.2600,-14.0100
14:30 | מפל הנגיפוס | =Hengifoss, Iceland | n | 65.0950,-14.8890
# 7 | מיוואטן | הצפון @ North Iceland, Iceland
09:30 | מפל דטיפוס | =Dettifoss, Iceland | n | 65.8147,-16.3846
13:00 | השדות הגעשיים של הבריר | =Hverir, Myvatn, Iceland | n | 65.6410,-16.8090
15:00 | שדות הלבה של דימובורגיר | =Dimmuborgir, Myvatn, Iceland | n | 65.5910,-16.9120
17:00 | המעיין החם של מיוואטן | =Myvatn Nature Baths, Iceland | a | 65.6309,-16.8478
# 8 | הוסאוויק
10:00 | שייט לווייתנים | =Husavik Harbour, Husavik, Iceland | s | 66.0460,-17.3430
14:30 | מוזיאון הלווייתנים | =Husavik Whale Museum, Husavik, Iceland | c | 66.0468,-17.3436
# 9 | אקוריירי ומערב
09:30 | מפל גודאפוס | =Godafoss, Iceland | n | 65.6828,-17.5502
11:30 | אקוריירי | =Akureyri, Iceland | u | 65.6826,-18.0907
14:00 | נסיעה מערבה | =Borgarnes, Iceland | t | 64.5383,-21.9200
# 10 | סנייפלסנס | המערב @ West Iceland, Iceland
09:30 | הר קירקיופל | =Kirkjufell, Grundarfjordur, Iceland | v | 64.9417,-23.3060
12:00 | הצוקים בארנרסטאפי | =Arnarstapi, Iceland | n | 64.7690,-23.6240
17:00 | נסיעה לשדה בקפלאוויק | =Keflavik International Airport, Iceland | t | 63.9850,-22.6056
`,
  croatia: `
# 1 | דוברובניק | דוברובניק @ Dubrovnik, Croatia
10:00 | סטרדון והעיר העתיקה | Stradun | u | 42.6410,18.1085
12:00 | ארמון הרקטור | Rector's Palace | h | 42.6405,18.1107
18:30 | הרכבל בשקיעה | Dubrovnik Cable Car | v | 42.6430,18.1115
# 2 | החומות
08:00 | הליכה על החומות | Walls of Dubrovnik | h | 42.6418,18.1070 | בפתיחה, לפני החום
11:30 | מבצר לובריאנץ | Fort Lovrijenac | h | 42.6410,18.1040
15:30 | חוף באניה | Banje Beach | s | 42.6420,18.1170
# 3 | לוקרום
10:00 | סירה לאי לוקרום | =Lokrum, Dubrovnik, Croatia | n | 42.6270,18.1220
19:00 | ערב בנמל הישן | Old Port Dubrovnik | f | 42.6408,18.1122
# 4 | קורצ'ולה | קורצ'ולה @ Korcula, Croatia
09:00 | קטמרן לקורצ'ולה | Korcula Ferry Port | t | 42.9620,17.1370
12:00 | העיר העתיקה של קורצ'ולה | Korcula Old Town | u | 42.9622,17.1362
16:30 | יקב בלומברדה | =Lumbarda, Korcula, Croatia | f | 42.9230,17.1710
# 5 | הוואר | הוואר @ Hvar, Croatia
09:30 | קטמרן להוואר | Hvar Ferry Port | t | 43.1715,16.4415
12:00 | כיכר סטפן הקדוש | St. Stephen's Square | u | 43.1726,16.4430
17:30 | המבצר בשקיעה | Fortica Fortress | v | 43.1750,16.4430
# 6 | איי פאקלני
10:00 | שייט לאיי פאקלני | =Pakleni Islands, Hvar, Croatia | s | 43.1620,16.3900
19:30 | ערב על המזח | Hvar Harbour | l | 43.1718,16.4410
# 7 | ספליט | ספליט @ Split, Croatia
09:30 | מעבורת לספליט | Split Ferry Port | t | 43.5030,16.4420
12:00 | ארמון דיוקלטיאנוס | Diocletian's Palace | h | 43.5081,16.4402
17:30 | גבעת מרג'אן | Marjan Hill | v | 43.5095,16.4270
# 8 | טרוגיר
10:00 | העיר העתיקה של טרוגיר | =Trogir Old Town, Trogir, Croatia | u | 43.5170,16.2510
12:00 | מבצר קמרלנגו | =Kamerlengo Castle, Trogir, Croatia | h | 43.5158,16.2475
19:00 | ערב בטיילת של ספליט | Riva | l | 43.5075,16.4390
# 9 | פליטביצה | פליטביצה @ Plitvice Lakes, Croatia
08:30 | נסיעה צפונה לפליטביצה | =Plitvice Lakes National Park, Croatia | t | 44.9040,15.6110
12:00 | האגמים העליונים | =Upper Lakes, Plitvice Lakes National Park, Croatia | n | 44.8780,15.6090
# 10 | האגמים וזאגרב | זאגרב @ Zagreb, Croatia
08:00 | המפל הגדול בבוקר | =Veliki Slap, Plitvice Lakes National Park, Croatia | n | 44.9020,15.6100
16:00 | העיר העליונה של זאגרב | St. Mark's Church | u | 45.8164,15.9736
19:00 | ערב ברחוב טקלצ'יצ'בה | Tkalciceva Street | l | 45.8163,15.9767
`,
  corfu: `
# 1 | העיר העתיקה | קורפו @ Corfu, Greece
11:00 | הליסטון | Liston | u | 39.6245,19.9225
12:30 | סמטאות העיר העתיקה | Corfu Old Town | u | 39.6243,19.9217
17:00 | המבצר הישן | Old Fortress | h | 39.6238,19.9295
# 2 | האכיליאון והדרום
09:30 | ארמון האכיליאון | =Achilleion Palace, Gastouri, Corfu, Greece | h | 39.5620,19.9040 | כדאי לבדוק לפני שהוא פתוח
13:30 | חוף איסוס | =Issos Beach, Corfu, Greece | s | 39.4360,19.9270
# 3 | פלאיוקסטריצה
09:30 | המפרצים של פלאיוקסטריצה | =Paleokastritsa Beach, Corfu, Greece | s | 39.6745,19.7060
11:00 | סירה למערות | =Agios Spyridon Beach, Paleokastritsa, Corfu, Greece | s | 39.6732,19.7085
16:30 | המנזר על הגבעה | =Paleokastritsa Monastery, Corfu, Greece | h | 39.6735,19.7015
# 4 | הצפון
10:00 | קסיופי | =Kassiopi, Corfu, Greece | u | 39.7890,19.9220
13:00 | קולורה וקלאמי | =Kouloura, Corfu, Greece | s | 39.7455,19.9420
17:00 | תצפית מפנטוקרטור | =Mount Pantokrator, Corfu, Greece | v | 39.7480,19.8720
# 5 | פקסוס ואנטיפקסוס
09:00 | שייט מהעיר | New Port of Corfu | t | 39.6290,19.9040
11:30 | גאיוס בפקסוס | =Gaios, Paxos, Greece | u | 39.1960,20.1850
14:00 | חוף ווריקה באנטיפקסוס | =Voutoumi Beach, Antipaxos, Greece | s | 39.1620,20.2270
# 6 | החוף המערבי
11:00 | חוף גליפאדה | =Glyfada Beach, Corfu, Greece | s | 39.5930,19.8070
18:00 | שקיעה אחרונה בפלקאס | =Kaiser's Throne, Pelekas, Corfu, Greece | v | 39.5900,19.8190
`,
  mykonos: `
# 1 | חורה | מיקונוס @ Mykonos, Greece
12:00 | הסמטאות של חורה | Matoyianni Street | u | 37.4463,25.3283
17:00 | טחנות הרוח | Windmills of Mykonos | v | 37.4437,25.3263
18:30 | שקיעה בוונציה הקטנה | Little Venice | l | 37.4452,25.3262
# 2 | חופי הדרום
10:00 | פלטיס גיאלוס | Platis Gialos Beach | s | 37.4147,25.3460
11:30 | פסארו | Psarou Beach | s | 37.4160,25.3380
15:00 | סירה לפראדייס | Paradise Beach | s | 37.4100,25.3560
# 3 | דלוס
09:00 | שייט לדלוס | Old Port of Mykonos | t | 37.4480,25.3280
10:00 | האתר העתיק בדלוס | =Archaeological Site of Delos, Delos, Greece | h | 37.3965,25.2680 | כדאי לבדוק באילו ימים האתר סגור
15:30 | חוף אורנוס | Ornos Beach | s | 37.4235,25.3235
# 4 | הצפון ואנו מרה
10:30 | חוף אגיוס סוסטיס | Agios Sostis Beach | s | 37.4870,25.3910
14:30 | הכפר אנו מרה | Ano Mera | f | 37.4480,25.4010
15:30 | מנזר פנאגיה טורליאני | Monastery of Panagia Tourliani | h | 37.4483,25.4005
`,
  'amalfi-coast': `
# 1 | אמלפי | אמלפי @ Amalfi, Italy
13:00 | הגעה מנאפולי לחוף | Amalfi | t | 40.6333,14.6027
17:00 | הקתדרלה של אמלפי | Amalfi Cathedral | h | 40.6343,14.6030
19:00 | ערב בנמל | Porto di Amalfi | f | 40.6320,14.6010
# 2 | פוזיטנו
09:30 | מעבורת לפוזיטנו | =Spiaggia Grande, Positano, Italy | t | 40.6275,14.4875
10:30 | הסמטאות של פוזיטנו | =Chiesa di Santa Maria Assunta, Positano, Italy | u | 40.6281,14.4876
14:00 | חוף פורנילו | =Fornillo Beach, Positano, Italy | s | 40.6270,14.4810
# 3 | שביל האלים וראוולו
08:30 | שביל האלים | =Bomerano, Agerola, Italy | n | 40.6260,14.5420 | מתחילים בבומראנו ויורדים לנוצ'לה
12:30 | סוף השביל בנוצ'לה | =Nocelle, Positano, Italy | v | 40.6310,14.5020
16:00 | גני וילה רופולו | =Villa Rufolo, Ravello, Italy | n | 40.6490,14.6118
17:30 | וילה צ'ימברונה | =Villa Cimbrone, Ravello, Italy | v | 40.6440,14.6110
# 4 | קאפרי
09:00 | שייט לקאפרי | =Marina Grande, Capri, Italy | t | 40.5560,14.2400
11:00 | אנאקאפרי | =Anacapri, Capri, Italy | u | 40.5550,14.2160
12:00 | רכבל להר סולארו | =Monte Solaro, Anacapri, Italy | v | 40.5450,14.2230
15:30 | גני אוגוסטוס | =Gardens of Augustus, Capri, Italy | n | 40.5473,14.2430
# 5 | פומפיי
09:30 | האתר של פומפיי | =Pompeii Archaeological Park, Pompei, Italy | h | 40.7497,14.4869
15:00 | נסיעה לשדה בנאפולי | =Naples International Airport, Naples, Italy | t | 40.8860,14.2908
`,
  sicily: `
# 1 | פלרמו | פלרמו @ Palermo, Sicily, Italy
09:30 | שוק בלארו | Mercato di Ballaro | f | 38.1115,13.3605
11:00 | הקתדרלה של פלרמו | Palermo Cathedral | h | 38.1145,13.3561
12:30 | קואטרו קנטי | Quattro Canti | u | 38.1157,13.3614
18:00 | שוק הווצ'יריה | Mercato della Vucciria | l | 38.1186,13.3640
# 2 | מונריאלה והארמון
09:30 | הקתדרלה של מונריאלה | =Monreale Cathedral, Monreale, Sicily, Italy | h | 38.0820,13.2923
14:00 | ארמון הנורמנים והקפלה הפלטינית | Palazzo dei Normanni | h | 38.1109,13.3535
16:30 | שוק הקאפו | Mercato del Capo | f | 38.1185,13.3570
# 3 | צפלו | צפלו @ Cefalu, Sicily, Italy
10:30 | סמטאות צפלו | Cefalu | u | 38.0395,14.0225
12:00 | החוף של צפלו | Spiaggia di Cefalu | s | 38.0370,14.0190
16:30 | השביל אל הסלע | Rocca di Cefalu | v | 38.0385,14.0270
# 4 | אגריג'נטו | אגריג'נטו @ Agrigento, Sicily, Italy
11:30 | עמק המקדשים | Valley of the Temples | h | 37.2900,13.5920
18:00 | סקאלה דיי טורקי בשקיעה | =Scala dei Turchi, Realmonte, Sicily, Italy | v | 37.2900,13.4730
# 5 | סירקוזה | סירקוזה @ Syracuse, Sicily, Italy
12:00 | האתר העתיק של סירקוזה | Neapolis Archaeological Park | h | 37.0760,15.2750
16:00 | הקתדרלה באורטיג'ה | Cathedral of Syracuse | h | 37.0597,15.2935
19:00 | ערב באורטיג'ה | Piazza Archimede | l | 37.0623,15.2935
# 6 | נוטו ואורטיג'ה
09:30 | הקתדרלה של נוטו | =Noto Cathedral, Noto, Sicily, Italy | h | 36.8913,15.0703
11:00 | הרחוב הראשי של נוטו | =Corso Vittorio Emanuele, Noto, Sicily, Italy | u | 36.8908,15.0690
16:30 | מעיין ארתוזה | Fonte Aretusa | v | 37.0573,15.2930
# 7 | אתנה | אתנה @ Catania, Sicily, Italy
09:30 | עלייה לאתנה | =Rifugio Sapienza, Etna, Sicily, Italy | a | 37.7000,14.9990
11:00 | מכתשי סילבסטרי | =Crateri Silvestri, Etna, Sicily, Italy | n | 37.6990,15.0030 | לחלק העליון עולים רק עם מדריך
19:00 | ערב בקטניה | Piazza del Duomo | l | 37.5025,15.0873
# 8 | טאורמינה | טאורמינה @ Taormina, Sicily, Italy
09:30 | התיאטרון היווני | Ancient Theatre of Taormina | h | 37.8523,15.2920
11:30 | קורסו אומברטו | Corso Umberto | u | 37.8520,15.2865
16:00 | נסיעה לשדה בקטניה | =Catania-Fontanarossa Airport, Catania, Sicily, Italy | t | 37.4668,15.0664
`,
  switzerland: `
# 1 | לוצרן | לוצרן @ Lucerne, Switzerland
12:00 | רכבת ללוצרן | Lucerne railway station | t | 47.0502,8.3102
15:00 | גשר הקפלה | Chapel Bridge | a | 47.0517,8.3075
16:30 | אנדרטת האריה | Lion Monument | h | 47.0584,8.3107
18:30 | ערב בעיר העתיקה | Weinmarkt | u | 47.0526,8.3055
# 2 | פילאטוס
09:30 | רכבת השיניים לפילאטוס | =Alpnachstad, Switzerland | t | 46.9550,8.2770
11:00 | פסגת פילאטוס | =Pilatus Kulm, Switzerland | v | 46.9790,8.2550
16:00 | שייט באגם לוצרן | Lucerne Schiffstation | s | 47.0515,8.3120
# 3 | ריגי | אינטרלאקן @ Interlaken, Switzerland
09:30 | פסגת ריגי | =Rigi Kulm, Switzerland | v | 47.0567,8.4853
11:30 | שביל ריגי קלטבאד | =Rigi Kaltbad, Switzerland | n | 47.0440,8.4660
17:00 | מעבר לאינטרלאקן | Interlaken Ost railway station | t | 46.6905,7.8690
# 4 | לאוטרברונן
09:30 | מפל שטאובבאך | =Staubbach Falls, Lauterbrunnen, Switzerland | n | 46.5890,7.9070
11:30 | מפלי טרומלבאך | =Trummelbach Falls, Lauterbrunnen, Switzerland | n | 46.5690,7.9130
15:00 | הכפר מירן | =Murren, Switzerland | v | 46.5590,7.8925
# 5 | הפסגה הגבוהה
08:00 | יונגפראויוך | =Jungfraujoch, Switzerland | v | 46.5475,7.9854 | רק ביום בהיר. בודקים מצלמה חיה לפני שקונים כרטיס
15:30 | גרינדלוולד | =Grindelwald, Switzerland | u | 46.6242,8.0414
# 6 | צרמט | צרמט @ Zermatt, Switzerland
12:00 | רכבת לצרמט | Zermatt railway station | t | 46.0240,7.7480
15:00 | תצפית על המטרהורן | Kirchbrucke | v | 46.0190,7.7470
17:00 | הרחוב הראשי | Bahnhofstrasse | u | 46.0215,7.7480
# 7 | גורנרגרט
09:00 | רכבת לגורנרגרט | =Gornergrat, Zermatt, Switzerland | v | 45.9835,7.7847
11:30 | אגם ריפל | =Riffelsee, Zermatt, Switzerland | n | 45.9838,7.7620
15:00 | שביל בעמק | =Gorner Gorge, Zermatt, Switzerland | n | 46.0100,7.7400
# 8 | חזרה
09:30 | רכבת לשדה | =Zurich Airport, Zurich, Switzerland | t | 47.4504,8.5620
`,
  'black-forest': `
# 1 | פרייבורג | פרייבורג @ Freiburg im Breisgau, Germany
12:30 | הקתדרלה של פרייבורג | Freiburg Minster | h | 47.9956,7.8528
13:30 | כיכר השוק | Munsterplatz | f | 47.9960,7.8535
16:00 | תעלות המים | Gerberau | u | 47.9925,7.8510
# 2 | טיטיזה ופלדברג
09:30 | אגם טיטיזה | =Titisee, Titisee-Neustadt, Germany | n | 47.8940,8.1490
14:00 | רכבל לפלדברג | =Feldbergbahn, Feldberg, Germany | v | 47.8610,8.0360
# 3 | טריברג | היער השחור @ Black Forest, Germany
10:00 | מפלי טריברג | =Triberg Waterfalls, Triberg, Germany | n | 48.1280,8.2280
12:30 | שעוני הקוקייה | =Triberg im Schwarzwald, Germany | k | 48.1305,8.2325
17:00 | מעבר לבסיס במרכז | =Gengenbach, Germany | t | 48.4040,8.0150
# 4 | גנגנבך והכפרים
09:30 | העיר העתיקה של גנגנבך | =Marktplatz, Gengenbach, Germany | u | 48.4045,8.0140
12:30 | מוזיאון הכפר הפתוח | =Vogtsbauernhof, Gutach, Germany | c | 48.2700,8.2000
16:00 | הכפר שילטאך | =Schiltach, Germany | u | 48.2900,8.3420
# 5 | כביש הנוף
10:00 | תצפית שליפקופף | =Schliffkopf, Germany | v | 48.5360,8.2160
12:30 | אגם מומלזה | =Mummelsee, Seebach, Germany | n | 48.5975,8.2010
14:30 | הליכה להורניסגרינדה | =Hornisgrinde, Germany | n | 48.6060,8.2030
# 6 | באדן באדן | באדן באדן @ Baden-Baden, Germany
10:00 | המרחצאות | Caracalla Spa | a | 48.7635,8.2425
14:00 | טיילת ליכטנטאלר | Lichtentaler Allee | n | 48.7560,8.2390
16:30 | נסיעה לשדה | =Karlsruhe/Baden-Baden Airport, Rheinmunster, Germany | t | 48.7794,8.0805
`,
  dolomites: `
# 1 | אורטיסיי | ואל גרדנה @ Ortisei, Italy
15:00 | נסיעה צפונה לאורטיסיי | Ortisei | t | 46.5745,11.6720
18:00 | ערב במרכז אורטיסיי | Piazza Sant'Antonio | u | 46.5750,11.6715
# 2 | סצ'דה
09:00 | רכבל לסצ'דה | =Seceda, Ortisei, Italy | v | 46.5990,11.7240
11:00 | שבילים על הרכס | =Rifugio Firenze, Selva di Val Gardena, Italy | n | 46.5880,11.7560
# 3 | אלפה די סיוזי
09:30 | רכבל לאלפה די סיוזי | =Mont Seuc, Ortisei, Italy | t | 46.5560,11.6560
10:30 | שבילים בין הבקתות | =Alpe di Siusi, Italy | n | 46.5420,11.6250
13:00 | צהריים בהרים | =Compatsch, Alpe di Siusi, Italy | f | 46.5410,11.6170
# 4 | ואל די פונס ואגם קרצה | קורטינה @ Cortina d'Ampezzo, Italy
09:00 | הכנסייה מול הצוקים | =Santa Maddalena, Val di Funes, Italy | v | 46.6430,11.7150
13:00 | אגם קרצה | =Lago di Carezza, Nova Levante, Italy | n | 46.4095,11.5750
17:30 | מעבר לבסיס במזרח | Cortina d'Ampezzo | t | 46.5405,12.1357
# 5 | טרה צ'ימה
08:30 | השביל סביב הצוקים | =Rifugio Auronzo, Tre Cime di Lavaredo, Italy | n | 46.6125,12.2955 | הכניסה ברכב בהזמנה מראש בעונה
15:00 | אגם מיזורינה | =Lago di Misurina, Italy | n | 46.5825,12.2540
# 6 | אגם בראייס
08:00 | אגם בראייס | =Lago di Braies, Braies, Italy | n | 46.6943,12.0854 | בקיץ מזמינים חניה מראש
15:30 | המרכז של קורטינה | Corso Italia | u | 46.5383,12.1373
# 7 | חזרה דרך מעבר הרים
09:30 | מעבר ג'אאו | =Passo Giau, Italy | v | 46.4830,12.0530
15:00 | נסיעה לשדה בוונציה | =Venice Marco Polo Airport, Venice, Italy | t | 45.5053,12.3519
`,
  malta: `
# 1 | ולטה | ולטה @ Valletta, Malta
10:00 | הקתדרלה של סנט ג'ון | St John's Co-Cathedral | h | 35.8977,14.5125
12:00 | גני בארקה העליונים | Upper Barrakka Gardens | v | 35.8947,14.5122
15:00 | הנמל הגדול | Grand Harbour | s | 35.8950,14.5170
18:30 | ערב בסמטאות ולטה | Strait Street | l | 35.8990,14.5125
# 2 | שלוש הערים ומרסשלוק
09:30 | סירה לשלוש הערים | =Birgu Waterfront, Birgu, Malta | t | 35.8875,14.5205
10:30 | פורט סנט אנג'לו | =Fort St. Angelo, Birgu, Malta | h | 35.8920,14.5185
15:00 | מרסשלוק | =Marsaxlokk, Malta | f | 35.8415,14.5440
# 3 | מדינה והמערה הכחולה
09:30 | מדינה, העיר השקטה | =Mdina, Malta | u | 35.8860,14.4030
11:30 | הקטקומבות ברבאט | =St. Paul's Catacombs, Rabat, Malta | h | 35.8795,14.3975
14:00 | המערה הכחולה | =Blue Grotto, Zurrieq, Malta | s | 35.8210,14.4560 | הסירות יוצאות רק כשהים שקט
# 4 | קומינו
09:00 | הלגונה הכחולה | =Blue Lagoon, Comino, Malta | s | 36.0140,14.3235 | מוקדם, לפני הסירות הגדולות
12:30 | שייט במערות | =Santa Marija Caves, Comino, Malta | s | 36.0200,14.3390
# 5 | גוזו | גוזו @ Gozo, Malta
10:00 | המצודה של ויקטוריה | =Cittadella, Victoria, Gozo, Malta | h | 36.0465,14.2395
12:30 | דווירה | =Dwejra Bay, San Lawrenz, Gozo, Malta | n | 36.0510,14.1905
15:30 | מפרץ ראמלה | =Ramla Bay, Xaghra, Gozo, Malta | s | 36.0615,14.2840
`,
};
