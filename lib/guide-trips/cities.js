// The guides' own routes as trips, city breaks. The format is read by ./index.js, and
// tools/guide-trips-check.js holds every line to it; the pins are checked against
// OpenStreetMap by tools/guide-trips/pins.js (workflow guide-pins).
module.exports = {
  rome: `
# 1 | קולוסיאום והפורום | רומא @ Rome, Italy
08:30 | הקולוסיאום | Colosseum | h | 41.8902,12.4922 | הכניסה הראשונה של היום, בכרטיס שמזמינים מראש
10:30 | הפורום הרומאי | Roman Forum | h | 41.8925,12.4853
12:00 | גבעת הפלטינו | Palatine Hill | h | 41.8894,12.4875
13:30 | צהריים בשכונת מונטי | Rione Monti | f | 41.8955,12.4925
17:30 | שקיעה מגבעת הקפיטול | Piazza del Campidoglio | v | 41.8933,12.4828 | התצפית על הפורום היא מאחורי בניין העירייה
# 2 | הוותיקן
08:30 | מוזיאוני הוותיקן והקפלה הסיסטינית | Vatican Museums | r | 41.9065,12.4536 | בהזמנה מראש, לשעה קבועה
12:30 | בזיליקת פטרוס הקדוש | St. Peter's Basilica | h | 41.9022,12.4539
14:00 | העלייה לכיפה | St. Peter's Square | v | 41.9022,12.4568
16:00 | קסטל סנט'אנג'לו | Castel Sant'Angelo | h | 41.9031,12.4663
17:30 | הליכה לאורך הטיבר | Ponte Sant'Angelo | v | 41.9018,12.4665
# 3 | המרכז הבארוקי
09:00 | הפנתאון | Pantheon | h | 41.8986,12.4769
10:30 | פיאצה נבונה | Piazza Navona | u | 41.8992,12.4731
12:00 | קמפו דה פיורי | Campo de' Fiori | f | 41.8956,12.4722
15:00 | מזרקת טרווי | Trevi Fountain | a | 41.9009,12.4833
16:30 | המדרגות הספרדיות | Spanish Steps | a | 41.9060,12.4828
# 4 | בורגזה וטרסטוורה
09:00 | גלריה בורגזה | Galleria Borghese | r | 41.9142,12.4921 | נכנסים רק בהזמנה מראש
11:30 | הגנים של וילה בורגזה | Villa Borghese | n | 41.9129,12.4852
13:00 | תצפית מהפינצ'ו | Terrazza del Pincio | v | 41.9110,12.4796
16:00 | סמטאות טרסטוורה | Trastevere | u | 41.8897,12.4697
18:30 | ערב בכיכר סנטה מריה | Piazza di Santa Maria in Trastevere | l | 41.8895,12.4699
`,
  milan: `
# 1 | הדואומו והמרכז | מילאנו @ Milan, Italy
09:00 | הדואומו והגג | Milan Cathedral | h | 45.4641,9.1919 | כרטיס לגג מזמינים מראש
11:30 | גלריה ויטוריו עמנואלה | Galleria Vittorio Emanuele II | a | 45.4657,9.1900
12:30 | לה סקאלה מבחוץ | Teatro alla Scala | c | 45.4674,9.1895
18:00 | אפריטיבו בנאוויליי | Naviglio Grande | l | 45.4513,9.1735
# 2 | לאונרדו ובררה
09:30 | הסעודה האחרונה | Santa Maria delle Grazie | r | 45.4660,9.1709 | רק בשעה שהוזמנה
11:30 | טירת ספורצה | Sforza Castle | h | 45.4705,9.1793
13:30 | פארק סמפיונה | Parco Sempione | n | 45.4735,9.1756
16:00 | פינקוטקה די בררה | Pinacoteca di Brera | r | 45.4720,9.1879
18:30 | ערב בסמטאות בררה | Via Fiori Chiari | l | 45.4726,9.1868
# 3 | אגם קומו
08:30 | רכבת לוורנה | Varenna-Esino railway station | t | 46.0125,9.2857
10:00 | ורנה והטיילת על המים | =Varenna, Lake Como, Italy | u | 46.0109,9.2838
12:00 | מעבורת לבלאג'ו | =Bellagio, Lake Como, Italy | u | 45.9870,9.2611
13:00 | צהריים על המים בבלאג'ו | =Lungolago Europa, Bellagio, Italy | f | 45.9880,9.2590
15:30 | גני וילה מלצי | =Giardini di Villa Melzi, Bellagio, Italy | n | 45.9797,9.2530
`,
  barcelona: `
# 1 | גאודי | ברצלונה @ Barcelona, Spain
09:00 | סגרדה פמיליה | Sagrada Familia | h | 41.4036,2.1744 | כרטיס לשעה, מוזמן מראש
11:30 | קאסה מילה | Casa Mila | r | 41.3953,2.1619
12:30 | קאסה באטיו | Casa Batllo | r | 41.3917,2.1649
16:00 | פארק גואל | Park Guell | a | 41.4145,2.1527 | גם כאן נכנסים לפי שעה
# 2 | העיר העתיקה
09:00 | שוק הבוקריה | Mercat de la Boqueria | f | 41.3817,2.1716
10:30 | הרובע הגותי | Barri Gotic | u | 41.3833,2.1767
11:30 | הקתדרלה של ברצלונה | Barcelona Cathedral | h | 41.3839,2.1762
15:00 | סנטה מריה דל מאר | Basilica of Santa Maria del Mar | h | 41.3837,2.1820
20:30 | ארוחת ערב בבורן | Passeig del Born | f | 41.3847,2.1829
# 3 | מונז'ואיק והנמל
09:30 | גבעת מונז'ואיק | Montjuic | v | 41.3636,2.1585
10:30 | מבצר מונז'ואיק | Montjuic Castle | h | 41.3634,2.1662
12:00 | הגנים של מונז'ואיק | Jardins de Mossen Costa i Llobera | n | 41.3665,2.1720
15:30 | פורט ולה | Port Vell | s | 41.3763,2.1836
18:30 | ערב בברסלונטה | La Barceloneta | l | 41.3797,2.1894
# 4 | חוף וגרסיה
10:00 | חוף ברסלונטה | Platja de la Barceloneta | s | 41.3784,2.1925
15:00 | כיכרות גרסיה | Placa de la Vila de Gracia | u | 41.3998,2.1577
18:30 | שקיעה בבונקרים של כרמל | Bunkers del Carmel | v | 41.4194,2.1618
`,
  lisbon: `
# 1 | אלפמה והמרכז | ליסבון @ Lisbon, Portugal
09:00 | טירת סאו ז'ורז' | Castelo de Sao Jorge | h | 38.7139,-9.1335
11:00 | תצפית סנטה לוזיה | Miradouro de Santa Luzia | v | 38.7116,-9.1303
12:00 | סמטאות אלפמה | Alfama | u | 38.7119,-9.1286
15:00 | באישה | Rua Augusta | u | 38.7103,-9.1374
17:00 | שיאדו | Largo do Chiado | k | 38.7106,-9.1421
# 2 | בלם
09:30 | מנזר ז'רונימוש | Jeronimos Monastery | h | 38.6979,-9.2068
11:30 | פסטל דה בלם | Pasteis de Belem | f | 38.6975,-9.2032
13:00 | אנדרטת המגלים | Padrao dos Descobrimentos | h | 38.6936,-9.2057
14:00 | מגדל בלם | Belem Tower | h | 38.6916,-9.2160
18:30 | ערב ב-LX Factory | LX Factory | l | 38.7035,-9.1789
# 3 | סינטרה
08:30 | רכבת לסינטרה | =Sintra railway station, Sintra, Portugal | t | 38.7990,-9.3860
09:30 | ארמון פנה | =Pena Palace, Sintra, Portugal | h | 38.7876,-9.3906 | כרטיס לשעה הראשונה
12:00 | טירת המורים | =Castelo dos Mouros, Sintra, Portugal | h | 38.7926,-9.3894
15:00 | קינטה דה רגליירה | =Quinta da Regaleira, Sintra, Portugal | a | 38.7963,-9.3960
# 4 | תצפיות ולילה
10:00 | תצפית סניורה דו מונטה | Miradouro da Senhora do Monte | v | 38.7191,-9.1329
15:00 | פרינסיפה ריאל | Jardim do Principe Real | u | 38.7164,-9.1487
17:30 | שקיעה בסאו פדרו דה אלקנטרה | Miradouro de Sao Pedro de Alcantara | v | 38.7152,-9.1442
20:00 | ערב בברייו אלטו | Bairro Alto | l | 38.7131,-9.1451
`,
  paris: `
# 1 | האיים והלובר | פריז @ Paris, France
09:00 | נוטרדאם | Notre-Dame de Paris | h | 48.8530,2.3499
10:30 | סנט שאפל | Sainte-Chapelle | h | 48.8554,2.3450
12:30 | גני הטואילרי | Jardin des Tuileries | n | 48.8635,2.3275
14:30 | הלובר | Louvre Museum | r | 48.8606,2.3376 | כרטיס לשעה. סגור בימי שלישי
# 2 | מגדל אייפל והגדה השמאלית
09:30 | מוזיאון אורסה | Musee d'Orsay | r | 48.8600,2.3266 | סגור בימי שני
12:30 | צהריים בסן ז'רמן | Saint-Germain-des-Pres | f | 48.8540,2.3333
15:00 | לה אנבליד | Les Invalides | h | 48.8566,2.3126
17:00 | מגדל אייפל | Eiffel Tower | a | 48.8584,2.2945
18:30 | שקיעה מהטרוקדרו | Place du Trocadero | v | 48.8629,2.2873
# 3 | המארה ולה הל
09:30 | פלאס דה ווז' | Place des Vosges | u | 48.8556,2.3655
11:00 | הרובע היהודי | Rue des Rosiers | u | 48.8573,2.3594
14:00 | מרכז פומפידו מבחוץ | Centre Pompidou | r | 48.8606,2.3522
16:00 | לה הל | Forum des Halles | k | 48.8623,2.3457
19:00 | ערב במארה | Le Marais | l | 48.8592,2.3621
# 4 | מונמרטר
08:30 | סקרה קר | Sacre-Coeur | h | 48.8867,2.3431 | בבוקר, לפני ההמון
10:00 | פלאס דו טרטר | Place du Tertre | r | 48.8865,2.3407
11:30 | הסמטאות של מונמרטר | Rue de l'Abreuvoir | u | 48.8882,2.3376
15:00 | קנאל סן מרטן | Canal Saint-Martin | u | 48.8720,2.3650
`,
  london: `
# 1 | וסטמינסטר והפארקים | לונדון @ London, United Kingdom
09:00 | ביג בן והפרלמנט | Big Ben | h | 51.5007,-0.1246
10:00 | מנזר וסטמינסטר | Westminster Abbey | h | 51.4994,-0.1273
12:00 | סנט ג'יימס פארק | St James's Park | n | 51.5025,-0.1348
13:00 | ארמון בקינגהאם | Buckingham Palace | h | 51.5014,-0.1419
17:00 | קובנט גארדן | Covent Garden | u | 51.5117,-0.1240
19:30 | ערב בסוהו | Soho | l | 51.5136,-0.1365
# 2 | הסיטי ומגדל לונדון
09:00 | מגדל לונדון | Tower of London | h | 51.5081,-0.0759
12:00 | גשר המגדל | Tower Bridge | a | 51.5055,-0.0754
14:30 | קתדרלת סנט פול | St Paul's Cathedral | h | 51.5138,-0.0984
18:00 | שקיעה מסקיי גארדן | Sky Garden | v | 51.5113,-0.0836 | הכניסה חינם, בהזמנה מראש
# 3 | דרום הנהר
10:00 | הטייט מודרן | Tate Modern | r | 51.5076,-0.0994
12:30 | צהריים בבורו מרקט | Borough Market | f | 51.5055,-0.0905
15:00 | טיילת סאות' בנק | Southbank Centre | u | 51.5058,-0.1167
17:30 | לונדון איי | London Eye | v | 51.5033,-0.1196
# 4 | מוזיאון ושכונה
10:00 | המוזיאון הבריטי | British Museum | c | 51.5194,-0.1270 | הכניסה חינם
14:30 | קמדן מרקט | Camden Market | k | 51.5415,-0.1465
17:00 | תעלת ריג'נט | Camden Lock | u | 51.5413,-0.1457
`,
  amsterdam: `
# 1 | המרכז והתעלות | אמסטרדם @ Amsterdam, Netherlands
10:00 | כיכר דאם | Dam Square | u | 52.3731,4.8926
11:30 | טבעת התעלות | Herengracht | u | 52.3702,4.8866
14:00 | בית אנה פרנק | Anne Frank House | h | 52.3752,4.8840 | רק בשעה שהוזמנה מראש באתר הרשמי
16:30 | סמטאות היורדן | Jordaan | u | 52.3745,4.8797
18:30 | שייט ערב בתעלות | Prinsengracht | a | 52.3740,4.8835
# 2 | כיכר המוזיאונים
09:00 | הרייקסמוזיאום | Rijksmuseum | r | 52.3600,4.8852
12:30 | צהריים בפארק וונדל | Vondelpark | n | 52.3580,4.8686
15:00 | מוזיאון ואן גוך | Van Gogh Museum | r | 52.3584,4.8811 | כרטיס לשעה, מוזמן מראש
19:00 | ערב בדה פייפ | De Pijp | l | 52.3547,4.8920
# 3 | שוק, הרובע היהודי והצפון
10:00 | שוק אלברט קאופ | Albert Cuyp Market | k | 52.3560,4.8950
12:30 | בית הכנסת הפורטוגזי | Portuguese Synagogue | h | 52.3676,4.9054
14:00 | הרובע היהודי | Jewish Museum | c | 52.3670,4.9041
16:30 | מעבורת חינם לצפון העיר | Buiksloterweg | t | 52.3823,4.9029
17:00 | צפון העיר על המים | EYE Filmmuseum | u | 52.3843,4.9008
`,
  berlin: `
# 1 | המרכז ההיסטורי | ברלין @ Berlin, Germany
09:00 | כיפת הרייכסטאג | Reichstag Building | h | 52.5186,13.3762 | חינם, בהרשמה מראש
11:00 | שער ברנדנבורג | Brandenburg Gate | h | 52.5163,13.3777
12:00 | אנדרטת השואה ומרכז המידע | Memorial to the Murdered Jews of Europe | h | 52.5139,13.3787
15:00 | טופוגרפיה של הטרור | Topography of Terror | h | 52.5067,13.3837
# 2 | החומה והמזרח
09:30 | אתר הזיכרון לחומת ברלין | Berlin Wall Memorial | h | 52.5351,13.3902
12:30 | אלכסנדרפלאץ | Alexanderplatz | u | 52.5219,13.4132
15:00 | גלריית איסט סייד | East Side Gallery | r | 52.5050,13.4397
19:00 | ערב בפרידריכסהיין | Boxhagener Platz | l | 52.5110,13.4595
# 3 | מוזיאונים
10:00 | אי המוזיאונים | Museum Island | r | 52.5169,13.4019
14:00 | שדרת אונטר דן לינדן | Unter den Linden | u | 52.5170,13.3889
16:00 | טיירגרטן | Tiergarten | n | 52.5145,13.3501
# 4 | קרויצברג ונויקלן
10:30 | שוק בקרויצברג | Markthalle Neun | f | 52.5021,13.4316
14:00 | פארק טמפלהוף | Tempelhofer Feld | n | 52.4751,13.4019
19:00 | ערב בנויקלן | Weserstrasse | l | 52.4868,13.4330
`,
  prague: `
# 1 | העיר העתיקה ויוזפוב | פראג @ Prague, Czech Republic
09:00 | כיכר העיר העתיקה | Old Town Square | u | 50.0875,14.4213
10:00 | השעון האסטרונומי | Prague Astronomical Clock | h | 50.0870,14.4207
11:30 | בית הקברות היהודי הישן | Old Jewish Cemetery | h | 50.0898,14.4170 | הרובע היהודי סגור בשבת
13:30 | בית הכנסת הספרדי | Spanish Synagogue | h | 50.0903,14.4210
18:00 | ערב בסמטאות העיר העתיקה | Karlova | l | 50.0858,14.4170
# 2 | הגשר והטירה
07:00 | גשר קארל בזריחה | Charles Bridge | v | 50.0865,14.4114
09:30 | טירת פראג | Prague Castle | h | 50.0900,14.4005
10:30 | קתדרלת ויטוס | St. Vitus Cathedral | h | 50.0909,14.4005
12:00 | הסמטה המוזהבת | Golden Lane | h | 50.0920,14.4039
15:00 | ירידה דרך מאלה סטראנה | Mala Strana | u | 50.0879,14.4040
# 3 | גבעות ושכונות
09:30 | גבעת פטרשין | Petrin Tower | v | 50.0835,14.3950
14:00 | מצודת וישהרד | Vysehrad | h | 50.0645,14.4180
18:00 | שקיעה בגן הבירה בלטנה | Letna Park | v | 50.0958,14.4200
`,
  budapest: `
# 1 | בודה | בודפשט @ Budapest, Hungary
09:00 | גשר השלשלאות | Szechenyi Chain Bridge | a | 47.4989,19.0436
10:00 | גבעת המצודה | Buda Castle | h | 47.4961,19.0396
12:00 | כנסיית מתיאש | Matthias Church | h | 47.5019,19.0342
13:00 | מבצר הדייגים | Fisherman's Bastion | v | 47.5022,19.0348
18:00 | שקיעה מגבעת גלרט | Gellert Hill | v | 47.4868,19.0467
# 2 | פשט
10:00 | סיור בפרלמנט | Hungarian Parliament Building | h | 47.5070,19.0456 | בהזמנה מראש
12:00 | אנדרטת הנעליים על הדנובה | Shoes on the Danube Bank | h | 47.5040,19.0447
14:00 | בזיליקת סטפן הקדוש | St. Stephen's Basilica | h | 47.5009,19.0540
19:00 | שייט ערב על הדנובה | Vigado ter | a | 47.4962,19.0479
# 3 | מרחצאות והרובע היהודי
09:00 | מרחצאות סצ'ני | Szechenyi Thermal Bath | a | 47.5186,19.0820
12:00 | כיכר הגיבורים | Heroes' Square | h | 47.5149,19.0779
15:00 | בית הכנסת דוהאני | Dohany Street Synagogue | h | 47.4958,19.0608 | סגור בשבת
19:00 | ערב בברי החורבות | Szimpla Kert | l | 47.4970,19.0634
`,
  vienna: `
# 1 | העיר הפנימית | וינה @ Vienna, Austria
09:30 | קתדרלת סנט סטפן | St. Stephen's Cathedral | h | 48.2085,16.3731
11:30 | ההופבורג ומוזיאון סיסי | Hofburg | h | 48.2065,16.3654
14:30 | בית קפה וינאי | Cafe Central | f | 48.2104,16.3654
18:00 | ערב באופרה | Vienna State Opera | c | 48.2030,16.3691 | כרטיסי העמידה נמכרים ביום המופע
# 2 | שנברון
09:30 | ארמון שנברון | Schonbrunn Palace | h | 48.1845,16.3119 | סיור בשעה שמזמינים מראש
12:30 | הגנים של שנברון | Schonbrunn Palace Park | n | 48.1820,16.3115
13:30 | הגלוריאטה | Gloriette | v | 48.1783,16.3086
18:00 | ערב בנאשמרקט | Naschmarkt | f | 48.1985,16.3645 | סגור בימי ראשון
# 3 | אמנות ופראטר
09:30 | הבלוודר העליון | Upper Belvedere | r | 48.1915,16.3809 | כאן תלויה הנשיקה של קלימט
14:00 | רובע המוזיאונים | MuseumsQuartier | c | 48.2033,16.3587
18:00 | הגלגל הענק בפראטר | Wiener Riesenrad | a | 48.2166,16.3959
`,
  athens: `
# 1 | האקרופוליס והגבעה | אתונה @ Athens, Greece
08:00 | האקרופוליס | Acropolis of Athens | h | 37.9715,23.7257 | כניסה בפתיחה, לפני החום וההמון
11:00 | מוזיאון האקרופוליס | Acropolis Museum | c | 37.9685,23.7285
13:30 | צהריים בפלאקה | Plaka | f | 37.9725,23.7303
17:30 | מונסטיראקי | Monastiraki Square | k | 37.9761,23.7256
20:00 | ערב בפסירי | Psyrri | l | 37.9784,23.7236
# 2 | העיר העתיקה והשווקים
09:00 | האגורה העתיקה | Ancient Agora of Athens | h | 37.9747,23.7219
10:45 | האגורה הרומית | Roman Agora | h | 37.9744,23.7256
12:30 | שוק ורבקיוס | Varvakios Agora | f | 37.9805,23.7268
15:30 | קוקאקי | Koukaki | u | 37.9640,23.7240
18:30 | שקיעה מליקבטוס | Mount Lycabettus | v | 37.9818,23.7432
# 3 | מוזיאון וים
09:30 | המוזיאון הארכאולוגי הלאומי | National Archaeological Museum | c | 37.9890,23.7327
13:00 | טראם לאתונה ריביירה | Glyfada | t | 37.8650,23.7470
14:00 | חוף בגלייפאדה | Glyfada Beach | s | 37.8705,23.7390
18:00 | ארוחת דגים על הים | Marina Glyfada | f | 37.8722,23.7335
# 4 | כף סוניון
14:00 | נסיעה לכף סוניון | =Sounio, Attica, Greece | t | 37.6580,24.0140
15:30 | חוף סוניון | =Sounio Beach, Attica, Greece | s | 37.6541,24.0248
17:00 | שקיעה במקדש פוסידון | =Temple of Poseidon, Cape Sounion, Greece | h | 37.6502,24.0246
`,
  dubai: `
# 1 | דאונטאון | דובאי @ Dubai, United Arab Emirates
11:00 | דובאי מול והאקווריום | The Dubai Mall | k | 25.1972,55.2796
16:30 | בורג' ח'ליפה בשקיעה | Burj Khalifa | v | 25.1972,55.2744 | את שעת השקיעה מזמינים מראש
18:30 | מופע המזרקות | The Dubai Fountain | a | 25.1957,55.2750
# 2 | דובאי הישנה
09:30 | שכונת אל פהידי | Al Fahidi Historical Neighbourhood | h | 25.2637,55.3003
11:30 | מעבר הנחל באברה | Bur Dubai Abra Station | t | 25.2647,55.293
12:00 | סוק התבלינים | Dubai Spice Souk | k | 25.2676,55.2975
13:00 | סוק הזהב | Dubai Gold Souk | k | 25.2697,55.2990
18:30 | ערב ליד הנחל | Al Seef | f | 25.2590,55.3072
# 3 | חוף ומדבר
09:00 | חוף ג'ומיירה | Jumeirah Public Beach | s | 25.1481,55.1941
10:30 | תצפית לבורג' אל ערב | Burj Al Arab | v | 25.1412,55.1853
15:00 | ספארי מדבר וארוחת ערב | Al Lahbab | a | 25.0370,55.5950 | האיסוף יוצא מהמלון אחר הצהריים
# 4 | המרינה והפאלם
10:00 | מוזיאון העתיד | Museum of the Future | c | 25.2192,55.2820 | בהזמנה מראש
14:00 | הפאלם | Palm Jumeirah | a | 25.1180,55.1330
17:30 | טיילת המרינה | Dubai Marina Walk | u | 25.0780,55.1390
19:00 | ערב ב-JBR | The Walk at JBR | l | 25.0790,55.1340
`,
  'new-york': `
# 1 | מידטאון | ניו יורק @ New York, USA
09:30 | טיימס סקוור | Times Square | a | 40.7580,-73.9855
11:00 | ברייאנט פארק | Bryant Park | n | 40.7536,-73.9832
11:45 | הספרייה הציבורית | New York Public Library | c | 40.7532,-73.9822
13:00 | גרנד סנטרל | Grand Central Terminal | h | 40.7527,-73.9772
17:00 | תצפית בשקיעה | Top of the Rock | v | 40.7593,-73.9794 | את שעת השקיעה מזמינים מראש
# 2 | סנטרל פארק והמוזיאונים
09:00 | הליכה בסנטרל פארק | Bethesda Terrace, Central Park | n | 40.7740,-73.9709
11:30 | המטרופוליטן | The Metropolitan Museum of Art | r | 40.7794,-73.9632
18:30 | ערב באפר ווסט סייד | Upper West Side | l | 40.7870,-73.9754
# 3 | דאונטאון
09:30 | אנדרטת 11 בספטמבר | 9/11 Memorial | h | 40.7115,-74.0134
11:30 | וול סטריט | Wall Street | u | 40.7069,-74.0113
14:00 | המעבורת לסטטן איילנד | Whitehall Terminal | s | 40.7013,-74.0132 | חינם, ועוברת מול פסל החירות
18:30 | ערב בגריניץ' וילג' | Washington Square Park | l | 40.7308,-73.9973
# 4 | ברוקלין
09:30 | גשר ברוקלין | Brooklyn Bridge | a | 40.7061,-73.9969
11:30 | דאמבו | =DUMBO, Brooklyn, New York, USA | u | 40.7033,-73.9881
13:00 | הטיילת של ברוקלין הייטס | =Brooklyn Heights Promenade, Brooklyn, New York, USA | v | 40.6960,-73.9977
16:30 | וויליאמסבורג | =Bedford Avenue, Williamsburg, Brooklyn, New York, USA | u | 40.7178,-73.9576
# 5 | ההיי ליין ושכונות
10:00 | צ'לסי מרקט | Chelsea Market | f | 40.7424,-74.0061
11:30 | ההיי ליין | High Line | n | 40.7480,-74.0048
13:00 | הדסון יארדס | Hudson Yards | u | 40.7538,-74.0021
15:00 | MoMA | Museum of Modern Art | r | 40.7614,-73.9776
`,
  bansko: `
# 1 | הגעה לבנסקו | בנסקו @ Bansko, Bulgaria
12:00 | הסעה מסופיה לבנסקו | Bansko Bus Station | t | 41.8435,23.4899
16:00 | השכרת ציוד ליד הגונדולה | Bansko Gondola | a | 41.8275,23.4785
19:00 | ערב בעיר העתיקה | Nikola Vaptsarov Square | f | 41.8380,23.4885
# 2 | יום גלישה ראשון
08:30 | גונדולה עם הפתיחה | Bansko Gondola | t | 41.8275,23.4785
09:30 | שיעור או מסלולים קלים | Banderishka Polyana | a | 41.7801,23.4377
16:30 | אפרה-סקי | Pirin Street | l | 41.8330,23.4850
# 3 | בנדריצה
09:00 | מסלולים ארוכים בבנדריצה | Banderitsa | a | 41.7690,23.4266
19:00 | ארוחת ערב במחנה | Pirin Street | f | 41.8345,23.4860
# 4 | יום מלא על ההר
09:00 | פסגת הסקי בטודורקה | Todorka Peak | a | 41.7527,23.4318
15:30 | ירידה במסלול לעיר | Bansko Gondola | a | 41.8275,23.4785 | רק אם המסלול פתוח
# 5 | רילה וסופיה
09:00 | החזרת ציוד | Bansko Gondola | a | 41.8275,23.4785
12:00 | מנזר רילה | =Rila Monastery, Rila, Bulgaria | h | 42.1335,23.3403
16:30 | טיסה מסופיה | =Sofia Airport, Sofia, Bulgaria | t | 42.6883,23.4162
`,
  madrid: `
# 1 | המרכז והארמון | מדריד @ Madrid, Spain
09:30 | פוארטה דל סול | Puerta del Sol | u | 40.4169,-3.7035
10:30 | פלאסה מאיור | Plaza Mayor | u | 40.4154,-3.7074
12:00 | שוק סן מיגל | Mercado de San Miguel | f | 40.4154,-3.7090
14:00 | הארמון המלכותי | Royal Palace of Madrid | h | 40.4180,-3.7143
18:00 | שקיעה במקדש דבוד | Temple of Debod | v | 40.4240,-3.7177
# 2 | משולש האמנות
10:00 | הפראדו | Museo del Prado | r | 40.4138,-3.6921
15:00 | ריינה סופיה | Museo Reina Sofia | r | 40.4080,-3.6946 | סגור בימי שלישי
20:00 | טאפס בליטראס | Barrio de las Letras | f | 40.4140,-3.6985
# 3 | הרטירו ולה לטינה
10:00 | פארק הרטירו | Parque del Buen Retiro | n | 40.4153,-3.6845
11:00 | האגם של הרטירו | Estanque Grande del Retiro | n | 40.4173,-3.6836
12:00 | ארמון הזכוכית | Palacio de Cristal | a | 40.4136,-3.6820
18:00 | ערב בלה לטינה | La Latina | l | 40.4113,-3.7090
# 4 | טולדו
09:00 | רכבת מהירה לטולדו | =Toledo railway station, Toledo, Spain | t | 39.8625,-4.0110
10:30 | הקתדרלה של טולדו | =Toledo Cathedral, Toledo, Spain | h | 39.8571,-4.0236
12:30 | בית הכנסת אל טרנסיטו | =Sinagoga del Transito, Toledo, Spain | h | 39.8557,-4.0291
14:30 | הרובע היהודי | =Sinagoga de Santa Maria la Blanca, Toledo, Spain | h | 39.8568,-4.0303
16:30 | תצפית על העיר | =Mirador del Valle, Toledo, Spain | v | 39.8500,-4.0215
`,
  florence: `
# 1 | הדואומו והמרכז | פירנצה @ Florence, Italy
09:00 | העלייה לכיפה | Florence Cathedral | h | 43.7731,11.2560 | רק בשעה שהוזמנה מראש
11:00 | הבפטיסטריון | Florence Baptistery | h | 43.7731,11.2549
15:00 | פיאצה דלה סיניוריה | Piazza della Signoria | u | 43.7696,11.2558
17:30 | פונטה וקיו לפנות ערב | Ponte Vecchio | v | 43.7680,11.2531
# 2 | אופיצי ואקדמיה
09:00 | גלריית אופיצי | Uffizi Gallery | r | 43.7678,11.2553 | בהזמנה מראש. סגור בימי שני
14:30 | הדוד בגלריה דל'אקדמיה | Galleria dell'Accademia | r | 43.7769,11.2588 | בהזמנה מראש. סגור בימי שני
16:30 | שוק סן לורנצו | Mercato Centrale | k | 43.7765,11.2532
# 3 | אולטרארנו
09:30 | ארמון פיטי | Palazzo Pitti | h | 43.7652,11.2500
11:30 | גני בובולי | Boboli Gardens | n | 43.7625,11.2484
15:00 | סנטו ספיריטו | Piazza Santo Spirito | u | 43.7669,11.2478
18:00 | שקיעה בפיאצלה מיכלאנג'לו | Piazzale Michelangelo | v | 43.7629,11.2650
`,
  venice: `
# 1 | סן מרקו | ונציה @ Venice, Italy
08:30 | כיכר סן מרקו | Piazza San Marco | u | 45.4342,12.3384
09:30 | בזיליקת סן מרקו | St. Mark's Basilica | h | 45.4346,12.3397
11:00 | ארמון הדוג'ים | Doge's Palace | h | 45.4337,12.3404
13:00 | גשר האנחות | Bridge of Sighs | a | 45.4341,12.3409
18:30 | ערב של בקארו | Fondamenta della Misericordia | f | 45.4457,12.3310
# 2 | התעלה הגדולה והגטו
09:00 | ואפורטו בתעלה הגדולה | Grand Canal | a | 45.4370,12.3320 | קו 1, מקצה לקצה
10:30 | שוק ריאלטו | Rialto Market | f | 45.4397,12.3346
13:30 | הגטו והמוזיאון היהודי | Museo Ebraico di Venezia | h | 45.4452,12.3265
18:00 | שקיעה בדורסודורו | Fondamenta Zattere | v | 45.4293,12.3270
# 3 | בוראנו ומוראנו
09:00 | ואפורטו לבוראנו | =Burano, Venice, Italy | u | 45.4853,12.4170
10:00 | הבתים הצבעוניים | =Piazza Galuppi, Burano, Venice, Italy | u | 45.4851,12.4190
13:30 | סדנאות הזכוכית במוראנו | =Museo del Vetro, Murano, Venice, Italy | c | 45.4566,12.3569
18:00 | חזרה לערב בעיר | Campo Santa Margherita | l | 45.4342,12.3237
`,
  bucharest: `
# 1 | הארמון והמרכז | בוקרשט @ Bucharest, Romania
10:00 | סיור בארמון הפרלמנט | Palace of the Parliament | h | 44.4275,26.0874 | בהזמנה מראש, עם דרכון
13:30 | בית הכנסת הכוראלי | Choral Temple | h | 44.4320,26.1075
17:00 | ערב בעיר העתיקה | Strada Lipscani | l | 44.4319,26.1010
# 2 | הצפון
09:30 | שדרת קאליה ויקטוריי | Calea Victoriei | u | 44.4405,26.0955
11:00 | האתנאום | Romanian Athenaeum | c | 44.4413,26.0973
13:30 | מוזיאון הכפר | Dimitrie Gusti National Village Museum | c | 44.4722,26.0769
16:00 | פארק הרסטראו | Herastrau Park | n | 44.4700,26.0830
# 3 | טרנסילבניה
09:30 | טירת פלש | =Peles Castle, Sinaia, Romania | h | 45.3600,25.5426 | יוצאים מבוקרשט מוקדם. כדאי לבדוק את ימי הסגירה
14:00 | כיכר המועצה בבראשוב | =Piata Sfatului, Brasov, Romania | u | 45.6421,25.5889
15:30 | הכנסייה השחורה | =Black Church, Brasov, Romania | h | 45.6409,25.5880
`,
  warsaw: `
# 1 | העיר העתיקה | ורשה @ Warsaw, Poland
09:30 | כיכר השוק של העיר העתיקה | Old Town Market Square | u | 52.2497,21.0122
11:00 | הטירה המלכותית | Royal Castle | h | 52.2480,21.0152
14:00 | הדרך המלכותית | Krakowskie Przedmiescie | u | 52.2411,21.0165
19:00 | ערב בעיר העתיקה | Castle Square | l | 52.2472,21.0136
# 2 | ורשה היהודית
10:00 | מוזיאון פולין | POLIN Museum | h | 52.2494,20.9929
13:00 | האנדרטה לגיבורי הגטו | Monument to the Ghetto Heroes | h | 52.2493,20.9940
14:00 | אומשלגפלאץ | Umschlagplatz | h | 52.2523,20.9891
15:30 | מסלול הגטו | Footbridge of Memory | h | 52.2377,20.9915
17:00 | בית הכנסת נוז'יק | Nozyk Synagogue | h | 52.2361,21.0010
# 3 | המרד והפארק
10:00 | מוזיאון מרד ורשה | Warsaw Uprising Museum | h | 52.2323,20.9810
14:00 | פארק לאז'ינקי | Lazienki Park | n | 52.2151,21.0355
18:00 | שקיעה מארמון התרבות | Palace of Culture and Science | v | 52.2318,21.0060
`,
  porto: `
# 1 | המרכז | פורטו @ Porto, Portugal
09:30 | תחנת סאו בנטו | Sao Bento railway station | h | 41.1456,-8.6103
10:30 | הקתדרלה של פורטו | Porto Cathedral | h | 41.1428,-8.6112
12:30 | ספריית לֵלו | Livraria Lello | c | 41.1469,-8.6149 | רק בשעה שהוזמנה מראש
14:00 | מגדל קלריגוש | Clerigos Tower | v | 41.1457,-8.6146
18:00 | ערב בריביירה | Cais da Ribeira | l | 41.1406,-8.6130
# 2 | גאיה והאוקיינוס
10:00 | הקומה העליונה של הגשר | Dom Luis I Bridge | v | 41.1399,-8.6094
11:30 | מרתף פורט וטעימות | =Cais de Gaia, Vila Nova de Gaia, Portugal | f | 41.1375,-8.6140
16:00 | חשמלית 1 לפוז | Infante tram stop | t | 41.1408,-8.6157
17:30 | שקיעה בפוז | Farol de Felgueiras | v | 41.1467,-8.6780
# 3 | עמק הדורו
09:00 | רכבת לפיניאו | =Pinhao railway station, Pinhao, Portugal | t | 41.1905,-7.5461
12:00 | יקב בכרמים | =Quinta do Bomfim, Pinhao, Portugal | f | 41.1880,-7.5390
15:00 | שייט קצר בנהר | =Cais do Pinhao, Pinhao, Portugal | a | 41.1890,-7.5455
`,
  krakow: `
# 1 | העיר העתיקה | קרקוב @ Krakow, Poland
09:30 | כיכר השוק | Main Market Square | u | 50.0617,19.9373
10:30 | אולם הבדים | Krakow Cloth Hall | h | 50.0617,19.9372
12:00 | בזיליקת מריה | St. Mary's Basilica | h | 50.0616,19.9394
15:00 | חומות העיר והברביקן | Krakow Barbican | h | 50.0655,19.9417
# 2 | ואוול וקז'ימייז'
09:30 | טירת ואוול | Wawel Royal Castle | h | 50.0540,19.9354
14:00 | בית הכנסת הישן | Old Synagogue | h | 50.0514,19.9487
15:00 | בית הכנסת הרמ"א | Remuh Synagogue | h | 50.0524,19.9470
17:00 | ערב בקז'ימייז' | Plac Nowy | l | 50.0518,19.9450
# 3 | אושוויץ-בירקנאו
08:00 | נסיעה לאושווינצ'ים | =Oswiecim, Poland | t | 50.0344,19.2098
10:00 | אושוויץ 1 | =Auschwitz-Birkenau Memorial and Museum, Oswiecim, Poland | h | 50.0266,19.2036 | ביקור עם מדריך, בהזמנה מראש
13:00 | בירקנאו | =Auschwitz II-Birkenau, Brzezinka, Poland | h | 50.0360,19.1783
# 4 | וייליצ'קה ומפעל שינדלר
09:00 | מכרה המלח וייליצ'קה | =Wieliczka Salt Mine, Wieliczka, Poland | a | 49.9832,20.0556
14:30 | מפעל שינדלר | Schindler's Factory | h | 50.0474,19.9617 | בהזמנה מראש
16:30 | כיכר גיבורי הגטו | Ghetto Heroes Square | h | 50.0469,19.9546
`,
  munich: `
# 1 | מרכז העיר | מינכן @ Munich, Germany
10:00 | מריינפלאץ | Marienplatz | u | 48.1374,11.5755
11:30 | פראואנקירכה | Frauenkirche | h | 48.1386,11.5736
12:30 | צהריים בוויקטואליין | Viktualienmarkt | f | 48.1351,11.5763
14:30 | הרזידנץ | Munich Residenz | h | 48.1417,11.5793
# 2 | הגן האנגלי ונימפנבורג
09:30 | הגולשים בנהר | Eisbachwelle | a | 48.1435,11.5878
10:30 | הגן האנגלי | Englischer Garten | n | 48.1520,11.5920
12:00 | צהריים בפגודה הסינית | Chinesischer Turm | f | 48.1525,11.5921
15:00 | ארמון נימפנבורג | Nymphenburg Palace | h | 48.1583,11.5033
# 3 | נוישוונשטיין
08:00 | רכבת לפיסן | =Fussen railway station, Fussen, Germany | t | 47.5703,10.6990
11:00 | טירת נוישוונשטיין | =Neuschwanstein Castle, Schwangau, Germany | h | 47.5576,10.7498 | כרטיס לשעה, מוזמן מראש
13:00 | גשר מריה | =Marienbrucke, Schwangau, Germany | v | 47.5555,10.7485
14:30 | טירת הוהנשוונגאו | =Hohenschwangau Castle, Schwangau, Germany | h | 47.5557,10.7361
# 4 | זלצבורג
08:30 | רכבת לזלצבורג | =Salzburg Hauptbahnhof, Salzburg, Austria | t | 47.8130,13.0459
11:00 | גני מיראבל | =Mirabell Gardens, Salzburg, Austria | n | 47.8056,13.0417
12:30 | העיר העתיקה של זלצבורג | =Getreidegasse, Salzburg, Austria | u | 47.8001,13.0437
14:30 | מבצר הוהנזלצבורג | =Hohensalzburg Fortress, Salzburg, Austria | h | 47.7950,13.0477
`,
  batumi: `
# 1 | הטיילת | בטומי @ Batumi, Georgia
10:30 | טיילת בטומי | Batumi Boulevard | u | 41.6536,41.6345
16:00 | מגדל האלפבית | Alphabetic Tower | a | 41.6561,41.6394
18:30 | עלי ונינו | Ali and Nino | r | 41.6568,41.6430
20:00 | ערב על הים | Miracle Park | l | 41.6555,41.6410
# 2 | העיר הישנה והגן הבוטני
09:30 | כיכר אירופה | Europe Square | u | 41.6508,41.6362
11:00 | רכבל ארגו | Argo Cable Car | v | 41.6489,41.6491
14:00 | הגן הבוטני | Batumi Botanical Garden | n | 41.6930,41.7070
16:30 | החוף שמתחת לגן | =Green Cape Beach, Batumi, Georgia | s | 41.6918,41.7052
# 3 | ההרים של אג'ריה
10:00 | מפל מחונצטי | =Makhuntseti Waterfall, Keda, Georgia | n | 41.5750,41.8580
11:30 | גשר המלכה תמר | =Makhuntseti Bridge, Keda, Georgia | h | 41.5710,41.8601
13:30 | יקב קטן בדרך | =Adjarian Wine House, Batumi, Georgia | f | 41.5483,41.7413
# 4 | גוניו והחוף
10:00 | מבצר גוניו | =Gonio Fortress, Gonio, Georgia | h | 41.5732,41.5736
12:30 | חוף גוניו | =Gonio Beach, Gonio, Georgia | s | 41.5650,41.5670
18:30 | שקיעה בקוואריאטי | =Kvariati Beach, Kvariati, Georgia | s | 41.5480,41.5620
`,
};
