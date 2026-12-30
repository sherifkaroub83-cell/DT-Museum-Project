import type { LocalizedText } from './catalog.ts';

export type ArtistRole = 'painter' | 'sculptor' | 'both';

export interface ArtistWork {
  title: string;
  year: string;
  medium: string;
  place: string;
}

/** A real Egyptian artist. Texts are original and written from the listed sources. */
export interface ArtistItem {
  id: string;
  name: LocalizedText;
  alsoKnownAs: string[];
  role: ArtistRole;
  woman: boolean;
  bornYear: number;
  diedYear: number | null;
  born: LocalizedText;
  bornPlace: LocalizedText;
  died: LocalizedText;
  diedPlace: LocalizedText;
  style: LocalizedText;
  summary: LocalizedText;
  life: LocalizedText;
  art: LocalizedText;
  /** Titles stay as the sources write them. */
  works: ArtistWork[];
  awards: string[];
  whereToSee: LocalizedText[];
  sourcesDiffer: boolean;
  sources: string[];
}

export const ARTISTS: readonly ArtistItem[] = [
  {
    "id": "georges-sabbagh",
    "name": {
      "en": "Georges Hanna Sabbagh",
      "ar": "جورج حنا صباغ"
    },
    "alsoKnownAs": [],
    "role": "painter",
    "woman": false,
    "bornYear": 1887,
    "diedYear": 1951,
    "born": {
      "en": "August 1887",
      "ar": "أغسطس 1887"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "9 December 1951",
      "ar": "9 ديسمبر 1951"
    },
    "diedPlace": {
      "en": "Paris",
      "ar": "باريس"
    },
    "style": {
      "en": "School of Paris",
      "ar": "مدرسة باريس"
    },
    "summary": {
      "en": "Alexandria-born painter who built his career in Paris and became a link between Egyptian and French art.",
      "ar": "رسام وُلد في الإسكندرية وعاش معظم حياته الفنية في باريس، وكان حلقة وصل بين الفن المصري والفن الفرنسي."
    },
    "life": {
      "en": "He was sent to Paris in 1906 to study law, but chose art. He was a pupil of Maurice Denis and is described as the first Egyptian at the École du Louvre. He served in the British army in the First World War, taught at the Académie Ranson and at the School of Fine Arts in Cairo, and took French citizenship in 1930.",
      "ar": "أُرسل إلى باريس عام 1906 لدراسة القانون، لكنه اختار الفن. تتلمذ على يد موريس دوني، ويوصف بأنه أول مصري في مدرسة اللوفر. خدم في الجيش البريطاني في الحرب العالمية الأولى، ودرّس في أكاديمية رانسون وفي مدرسة الفنون الجميلة بالقاهرة، وحصل على الجنسية الفرنسية عام 1930."
    },
    "art": {
      "en": "He painted landscapes, seascapes and people. He also organised shows of French painting in Cairo and Alexandria in the late 1930s.",
      "ar": "رسم المناظر الطبيعية والبحرية والأشخاص. ونظم أيضًا معارض للرسم الفرنسي في القاهرة والإسكندرية في أواخر الثلاثينيات."
    },
    "works": [
      {
        "title": "Maternités arabes",
        "year": "",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [],
    "whereToSee": [],
    "sourcesDiffer": true,
    "sources": [
      "https://en.wikipedia.org/wiki/Georges_Hanna_Sabbagh",
      "https://dafbeirut.org/en/georges-hanna-sabbagh",
      "https://www.onefineart.com/artists/painters/Georges-Sabbagh"
    ]
  },
  {
    "id": "mohamed-naghi",
    "name": {
      "en": "Mohamed Naghi",
      "ar": "محمد ناجي"
    },
    "alsoKnownAs": [
      "Mohamed Nagy",
      "Mohamed Nagi",
      "Muhammad Naji"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1888,
    "diedYear": 1956,
    "born": {
      "en": "17 January 1888",
      "ar": "17 يناير 1888"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "5 April 1956",
      "ar": "5 أبريل 1956"
    },
    "diedPlace": {
      "en": "Giza",
      "ar": "الجيزة"
    },
    "style": {
      "en": "Impressionism, mural painting",
      "ar": "الانطباعية والجداريات"
    },
    "summary": {
      "en": "Painter and diplomat who made large murals about Egypt’s history and was the first Egyptian to lead the School of Fine Arts in Cairo.",
      "ar": "رسام ودبلوماسي رسم جداريات كبيرة عن تاريخ مصر، وكان أول مصري يدير مدرسة الفنون الجميلة في القاهرة."
    },
    "life": {
      "en": "He studied law in Lyon (1906–1910) and art in Florence (1910–1914), and worked with Claude Monet in Giverny. He joined the diplomatic service in 1924. He led the School of Fine Arts in Cairo from 1937, the Museum of Modern Art from 1939 to 1947, and the Egyptian Academy in Rome from 1947 to 1950. He founded artists’ studios, called ateliers, in Alexandria, Luxor and Cairo. The painter Effat Naghi was his sister.",
      "ar": "درس القانون في ليون بين 1906 و1910، ثم الفن في فلورنسا بين 1910 و1914، وعمل مع كلود مونيه في جيفرني. التحق بالسلك الدبلوماسي عام 1924. أدار مدرسة الفنون الجميلة بالقاهرة من عام 1937، ومتحف الفن الحديث من 1939 إلى 1947، والأكاديمية المصرية في روما من 1947 إلى 1950. وأسس مراسم للفنانين تُعرف بالأتيليه في الإسكندرية والأقصر والقاهرة. والرسامة عفت ناجي أخته."
    },
    "art": {
      "en": "He mixed the light of Impressionism with ideas from ancient Egyptian wall art. His most famous mural, The School of Alexandria, is about 7 by 3 metres.",
      "ar": "مزج ضوء الانطباعية بأفكار من جداريات مصر القديمة. وأشهر جدارياته «مدرسة الإسكندرية»، ومساحتها نحو 7 في 3 أمتار."
    },
    "works": [
      {
        "title": "The Renaissance of Egypt (Procession of Isis)",
        "year": "about 1919–1922",
        "medium": "Mural",
        "place": "Made for the Egyptian parliament, Cairo"
      },
      {
        "title": "The School of Alexandria",
        "year": "1939–1952",
        "medium": "Mural, about 7 × 3 m",
        "place": "Shown at the Venice Biennale, 1952"
      },
      {
        "title": "The Stick Players",
        "year": "1930s",
        "medium": "Painting",
        "place": "Museum of Fine Arts, Alexandria"
      },
      {
        "title": "Landscape with a Village",
        "year": "1920",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Jeune fille portant des fèves en fleur",
        "year": "1942",
        "medium": "Oil on wood",
        "place": "Mathaf, Doha"
      }
    ],
    "awards": [
      "Gold prize, Paris Salon, for The Renaissance of Egypt"
    ],
    "whereToSee": [
      {
        "en": "Mohamed Naghi Museum, Giza (opened 1968)",
        "ar": "متحف محمد ناجي، الجيزة (افتُتح عام 1968)"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/mohamed-naghi/",
      "https://en.wikipedia.org/wiki/Mohamed_Nagy_(artist)",
      "https://dafbeirut.org/en/mohamed-naghi",
      "https://books.openedition.org/inha/7194"
    ]
  },
  {
    "id": "ahmed-sabri",
    "name": {
      "en": "Ahmed Sabri",
      "ar": "أحمد صبري"
    },
    "alsoKnownAs": [
      "Ahmad Sabry"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1889,
    "diedYear": 1955,
    "born": {
      "en": "20 April 1889",
      "ar": "20 أبريل 1889"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "8 March 1955",
      "ar": "8 مارس 1955"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Impressionism, portraits",
      "ar": "الانطباعية ورسم الوجوه"
    },
    "summary": {
      "en": "One of the first great portrait painters of modern Egypt and the teacher of many later artists.",
      "ar": "من أوائل كبار رسامي الوجوه في مصر الحديثة، وأستاذ لعدد من أهم الفنانين بعده."
    },
    "life": {
      "en": "He was orphaned young and grew up in the Darb al-Ahmar area of Cairo. He graduated from the School of Fine Arts in 1914 and studied in Paris from 1919, at the Académie de la Grande Chaumière and the Académie Julian. He taught at the School of Fine Arts from 1929 and led its painting department until 1951. He lost his sight a few years before he died.",
      "ar": "فقد والديه صغيرًا ونشأ في الدرب الأحمر بالقاهرة. تخرج في مدرسة الفنون الجميلة عام 1914، ودرس في باريس من عام 1919 في أكاديميتي جراند شوميير وجوليان. درّس في مدرسة الفنون الجميلة من عام 1929 ورأس قسم التصوير حتى عام 1951. وفقد بصره قبل وفاته بسنوات قليلة."
    },
    "art": {
      "en": "He is known for calm, clear portraits with warm Egyptian light. Hussein Bicar, Salah Taher and Hamed Owais were his students.",
      "ar": "عُرف بلوحات وجوه هادئة وواضحة يغمرها ضوء مصري دافئ. ومن تلاميذه حسين بيكار وصلاح طاهر وحامد عويس."
    },
    "works": [
      {
        "title": "The Nun (Meditations)",
        "year": "shown 1929",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "After Reading",
        "year": "shown 1925",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "A Woman Plays the Oud",
        "year": "",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [
      "Prize of honour, French Society of Artists, 1929",
      "Gold medal, Paris Salon, 1929"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo (about 40 paintings)",
        "ar": "متحف الفن المصري الحديث، القاهرة (نحو 40 لوحة)"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://en.wikipedia.org/wiki/Ahmed_Sabri",
      "https://www.fineart.gov.eg/Eng/CV/print_my_cv.asp?IDS=1803"
    ]
  },
  {
    "id": "mahmoud-mokhtar",
    "name": {
      "en": "Mahmoud Mokhtar",
      "ar": "محمود مختار"
    },
    "alsoKnownAs": [
      "Mahmoud Mukhtar",
      "Mahmoud Moukhtar"
    ],
    "role": "sculptor",
    "woman": false,
    "bornYear": 1891,
    "diedYear": 1934,
    "born": {
      "en": "10 May 1891",
      "ar": "10 مايو 1891"
    },
    "bornPlace": {
      "en": "Tunbarah, Nile Delta",
      "ar": "طنبارة، دلتا النيل"
    },
    "died": {
      "en": "28 March 1934",
      "ar": "28 مارس 1934"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Neo-pharaonic, neoclassical",
      "ar": "الفرعونية الجديدة والكلاسيكية الجديدة"
    },
    "summary": {
      "en": "The father of modern Egyptian sculpture. He made Egypt’s Awakening, the famous statue at Cairo University.",
      "ar": "رائد النحت المصري الحديث وصاحب تمثال «نهضة مصر» الشهير أمام جامعة القاهرة."
    },
    "life": {
      "en": "He was the son of a village mayor and moved to Cairo as a child. He joined the School of Fine Arts when it opened in 1908 and finished first in his class. Prince Youssef Kamal paid for him to study at the École des Beaux-Arts in Paris from 1912. He stayed in Paris during the First World War and worked at the Musée Grévin wax museum. He held a solo show at the Galerie Bernheim-Jeune in 1930.",
      "ar": "كان ابن عمدة قرية وانتقل إلى القاهرة طفلًا. التحق بمدرسة الفنون الجميلة عند افتتاحها عام 1908 وكان الأول على دفعته. أرسله الأمير يوسف كمال على نفقته للدراسة في مدرسة الفنون الجميلة بباريس من عام 1912. وبقي في باريس خلال الحرب العالمية الأولى وعمل في متحف جريفان للشمع. وأقام معرضًا خاصًا في جاليري برنهايم جون عام 1930."
    },
    "art": {
      "en": "He joined the strong, simple forms of ancient Egypt with European technique. Peasant women are the heroes of many works. Egypt’s Awakening began as a small model in 1920, after the 1919 revolution. The large statue was unveiled in Cairo on 20 May 1928 and moved to Cairo University in 1955.",
      "ar": "جمع بين أشكال مصر القديمة القوية البسيطة والأسلوب الأوروبي. والفلاحة هي بطلة كثير من أعماله. بدأ تمثال «نهضة مصر» نموذجًا صغيرًا عام 1920 بعد ثورة 1919، وأُزيح الستار عن التمثال الكبير في القاهرة يوم 20 مايو 1928، ثم نُقل إلى جامعة القاهرة عام 1955."
    },
    "works": [
      {
        "title": "Egypt’s Awakening (Nahdat Misr)",
        "year": "1920–1928",
        "medium": "Granite",
        "place": "Cairo University, Giza"
      },
      {
        "title": "Al-Khamaseen",
        "year": "1929",
        "medium": "Sculpture",
        "place": ""
      },
      {
        "title": "Bride of the Nile (Arous al-Nil)",
        "year": "",
        "medium": "Stone",
        "place": "Centre Pompidou, Paris"
      },
      {
        "title": "On the Banks of the Nile",
        "year": "1930",
        "medium": "Bronze, 220 cm high",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Saad Zaghloul Pasha",
        "year": "1930–1933",
        "medium": "Bronze",
        "place": "Mathaf, Doha"
      }
    ],
    "awards": [
      "Honourable mention, Salon of French Artists, 1920",
      "Prize, Paris Salon, 1925",
      "Gold medal, Grand Palais, Paris, 1929"
    ],
    "whereToSee": [
      {
        "en": "Mahmoud Mokhtar Museum, Gezirah Island, Cairo",
        "ar": "متحف محمود مختار، الجزيرة، القاهرة"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/mahmoud-mokhtar/",
      "https://en.wikipedia.org/wiki/Mahmoud_Mokhtar",
      "https://commons.wikimedia.org/wiki/File:Mahmoud_Mukhtar,_Nahdat_Misr_(Egypt%27s_Reawakening),_1920-1928.jpg"
    ]
  },
  {
    "id": "youssef-kamel",
    "name": {
      "en": "Youssef Kamel",
      "ar": "يوسف كامل"
    },
    "alsoKnownAs": [
      "Yusuf Kamil"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1891,
    "diedYear": 1971,
    "born": {
      "en": "26 May 1891",
      "ar": "26 مايو 1891"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "12 December 1971",
      "ar": "12 ديسمبر 1971"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Impressionism",
      "ar": "الانطباعية"
    },
    "summary": {
      "en": "Painter of sunlit villages, animals and old Cairo streets, and a leading Egyptian Impressionist.",
      "ar": "رسام القرى المشمسة والحيوانات وشوارع القاهرة القديمة، وأحد أهم الانطباعيين المصريين."
    },
    "life": {
      "en": "He entered the School of Fine Arts in 1908 and graduated in 1911. He and Ragheb Ayad helped each other: in 1921 and 1922 each did the other’s teaching job, so both could spend a year in Italy. He then studied in Rome from 1925 to 1929. He led the painting section in Cairo from 1937, the Museum of Modern Art in 1948–1949 and the School of Fine Arts from 1950 to 1953.",
      "ar": "التحق بمدرسة الفنون الجميلة عام 1908 وتخرج عام 1911. تعاون مع راغب عياد في عامي 1921 و1922، فكان كل منهما يقوم بعمل الآخر في التدريس حتى يقضي كلاهما عامًا في إيطاليا. ثم درس في روما من 1925 إلى 1929. رأس قسم التصوير بالقاهرة من عام 1937، وأدار متحف الفن الحديث في 1948 و1949، ومدرسة الفنون الجميلة من 1950 إلى 1953."
    },
    "art": {
      "en": "He painted outdoors with quick, soft strokes and bright light.",
      "ar": "كان يرسم في الهواء الطلق بلمسات سريعة وناعمة وضوء ساطع."
    },
    "works": [
      {
        "title": "Egyptian Village",
        "year": "1930",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Al-Shahad",
        "year": "1928",
        "medium": "Oil on wood",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Roma",
        "year": "1926",
        "medium": "Oil on board",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Winter Sun (Soleil d’hiver)",
        "year": "1938",
        "medium": "Painting",
        "place": "Dalloul Art Foundation, Beirut"
      }
    ],
    "awards": [
      "State Merit Award, Egypt, 1960"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Agricultural Museum, Cairo",
        "ar": "المتحف الزراعي، القاهرة"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/youssef-kamel/",
      "https://dafbeirut.org/en/youssef-kamel",
      "https://english.ahram.org.eg/News/373300.aspx"
    ]
  },
  {
    "id": "habib-gorgi",
    "name": {
      "en": "Habib Gorgi",
      "ar": "حبيب جورجي"
    },
    "alsoKnownAs": [
      "Habib Georgy"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1892,
    "diedYear": 1965,
    "born": {
      "en": "1892",
      "ar": "1892"
    },
    "bornPlace": {
      "en": "",
      "ar": ""
    },
    "died": {
      "en": "1965",
      "ar": "1965"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Watercolour, art education",
      "ar": "الألوان المائية وتعليم الفن"
    },
    "summary": {
      "en": "Painter and teacher who believed that every child has a natural gift for art.",
      "ar": "رسام ومعلم آمن بأن كل طفل يملك موهبة فنية فطرية."
    },
    "life": {
      "en": "He first studied mathematics, then changed to art in 1915. A scholarship took him to England in 1920 to learn watercolour and teaching methods. He founded an art society in 1928 and a folk art school that ran from about 1938 to 1951. His son-in-law, Ramses Wissa Wassef, continued his ideas at the famous art centre in Harraniya, Giza.",
      "ar": "درس الرياضيات أولًا ثم تحول إلى الفن عام 1915. سافر في بعثة إلى إنجلترا عام 1920 لدراسة الألوان المائية وطرق التدريس. أسس جمعية فنية عام 1928، ومدرسة للفن الشعبي عملت من نحو 1938 إلى 1951. وواصل زوج ابنته رمسيس ويصا واصف أفكاره في مركز الفنون الشهير بالحرانية في الجيزة."
    },
    "art": {
      "en": "He painted Egyptian landscapes and desert monasteries in watercolour. In his school, children made sculpture and textiles freely, without copying.",
      "ar": "رسم المناظر المصرية وأديرة الصحراء بالألوان المائية. وفي مدرسته كان الأطفال ينحتون وينسجون بحرية من دون تقليد."
    },
    "works": [
      {
        "title": "Landscapes and desert monasteries",
        "year": "",
        "medium": "Watercolour",
        "place": ""
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Ramses Wissa Wassef Art Centre, Harraniya, Giza (his students’ sculptures)",
        "ar": "مركز رمسيس ويصا واصف للفنون، الحرانية، الجيزة (منحوتات تلاميذه)"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://en.wikipedia.org/wiki/Habib_Gorgi",
      "https://dafbeirut.org/en/ramses-younan"
    ]
  },
  {
    "id": "mohamed-hassan",
    "name": {
      "en": "Mohamed Hassan",
      "ar": "محمد حسن"
    },
    "alsoKnownAs": [
      "Mohamed Bey Hassan"
    ],
    "role": "both",
    "woman": false,
    "bornYear": 1892,
    "diedYear": 1961,
    "born": {
      "en": "4 May 1892",
      "ar": "4 مايو 1892"
    },
    "bornPlace": {
      "en": "Dakahlia",
      "ar": "الدقهلية"
    },
    "died": {
      "en": "13 December 1961",
      "ar": "13 ديسمبر 1961"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Pioneers, decorative arts",
      "ar": "جيل الرواد والفنون الزخرفية"
    },
    "summary": {
      "en": "Pioneer artist who worked in many forms and helped to build Egypt’s schools of applied and fine arts.",
      "ar": "فنان من جيل الرواد عمل في أكثر من مجال، وساهم في بناء مدارس الفنون التطبيقية والجميلة في مصر."
    },
    "life": {
      "en": "He entered the School of Fine Arts in 1908 and later studied in Rome, like Ragheb Ayad and Youssef Kamel. He became dean of the School of Applied Arts in 1937, led the School of Fine Arts from 1939 to 1941, directed the Egyptian Academy in Rome from 1952 and the Museum of Fine Arts in Alexandria from 1958.",
      "ar": "التحق بمدرسة الفنون الجميلة عام 1908 ثم درس في روما مثل راغب عياد ويوسف كامل. أصبح عميدًا لمدرسة الفنون التطبيقية عام 1937، وأدار مدرسة الفنون الجميلة من 1939 إلى 1941، والأكاديمية المصرية في روما من عام 1952، ومتحف الفنون الجميلة بالإسكندرية من عام 1958."
    },
    "art": {
      "en": "He made drawings, paintings and small bronzes.",
      "ar": "أنجز رسومًا ولوحات وتماثيل برونزية صغيرة."
    },
    "works": [
      {
        "title": "The Workshop (L’atelier)",
        "year": "1926",
        "medium": "Ink and watercolour",
        "place": "Museum of Modern Egyptian Art, Cairo"
      },
      {
        "title": "Three Horsemen (Les trois cavaliers)",
        "year": "1940",
        "medium": "Bronze",
        "place": "Museum of Modern Egyptian Art, Cairo"
      }
    ],
    "awards": [
      "State Merit Prize, Egypt (nominated 1961, given after his death)"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://www.fineart.gov.eg/Eng/CV/cv.asp?IDS=323",
      "https://rawi-publishing.com/articles/creating-a-new-world",
      "https://www.peterlang.com/view/9783034327039/fm_preface.xhtml"
    ]
  },
  {
    "id": "ragheb-ayad",
    "name": {
      "en": "Ragheb Ayad",
      "ar": "راغب عياد"
    },
    "alsoKnownAs": [
      "Ragheb Ayyad"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1892,
    "diedYear": 1982,
    "born": {
      "en": "1892",
      "ar": "1892"
    },
    "bornPlace": {
      "en": "Egypt",
      "ar": "مصر"
    },
    "died": {
      "en": "16 December 1982",
      "ar": "16 ديسمبر 1982"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Expressionism, folk life",
      "ar": "التعبيرية والحياة الشعبية"
    },
    "summary": {
      "en": "He painted cafés, markets, farms and folk dances with fast, lively lines inspired by ancient tomb walls.",
      "ar": "رسم المقاهي والأسواق والحقول والرقص الشعبي بخطوط سريعة حية مستوحاة من جدران المقابر القديمة."
    },
    "life": {
      "en": "He joined the School of Fine Arts in its first year, 1908, and graduated in 1911. He studied in Rome from 1925 and finished in 1928. He helped to reorganise the Coptic Museum in 1941 and directed the Museum of Modern Art from 1950 to 1955, where he made a section for the sculptor Mahmoud Mokhtar.",
      "ar": "التحق بمدرسة الفنون الجميلة في عامها الأول 1908 وتخرج عام 1911. درس في روما من عام 1925 وأنهى دراسته عام 1928. شارك في إعادة تنظيم المتحف القبطي عام 1941، وأدار متحف الفن الحديث من 1950 إلى 1955، وأنشأ فيه قسمًا للنحات محمود مختار."
    },
    "art": {
      "en": "He moved away from academic painting and arranged figures in rows, as in ancient Egyptian tombs. He also made church icons and wall decorations.",
      "ar": "ابتعد عن الرسم الأكاديمي ورتّب الأشخاص في صفوف كما في المقابر المصرية القديمة. ورسم أيضًا أيقونات وزخارف للكنائس."
    },
    "works": [
      {
        "title": "Women Washing",
        "year": "1922",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Man near a Palm",
        "year": "1923",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Café in Aswan",
        "year": "1933",
        "medium": "Painting, 60.5 × 69 cm",
        "place": "Museum of Modern Egyptian Art, Cairo"
      },
      {
        "title": "Al-Saka (The Water Carrier)",
        "year": "1948",
        "medium": "Acrylic on paper",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Aswan",
        "year": "1960s",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [
      "State Merit Award, Egypt, 1965"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/ragheb-ayad/",
      "https://barjeelartfoundation.org/artist/egypt/ragheb-ayad",
      "https://dubaicollection.ae/en/artist/ragheb-ayad"
    ]
  },
  {
    "id": "mahmoud-said",
    "name": {
      "en": "Mahmoud Said",
      "ar": "محمود سعيد"
    },
    "alsoKnownAs": [
      "Mahmoud Saïd",
      "Mahmoud Sa'id"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1897,
    "diedYear": 1964,
    "born": {
      "en": "8 April 1897",
      "ar": "8 أبريل 1897"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "8 April 1964",
      "ar": "8 أبريل 1964"
    },
    "diedPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "style": {
      "en": "Egyptian modernism",
      "ar": "الحداثة المصرية"
    },
    "summary": {
      "en": "A judge who became one of the most admired painters in the Arab world, known for glowing light and the people of Alexandria.",
      "ar": "قاضٍ أصبح من أشهر رسامي العالم العربي، وعُرف بالضوء الدافئ وبتصوير أهل الإسكندرية."
    },
    "life": {
      "en": "His father was Prime Minister of Egypt and his niece became Queen Farida. He studied law to please his family and graduated in 1918, but he also took art lessons with Amelia Casonato Daforno and Arturo Zanieri, and at the Académie Julian in Paris. He worked as a judge for many years and left the law in the late 1940s to paint full time. He died on his 67th birthday.",
      "ar": "كان والده رئيسًا لوزراء مصر، وأصبحت ابنة أخته الملكة فريدة. درس القانون إرضاءً لأسرته وتخرج عام 1918، وتلقى دروسًا في الفن على يد أميليا كازوناتو دافورنو وأرتورو زانييري، ثم في أكاديمية جوليان بباريس. عمل قاضيًا سنوات طويلة، وترك القضاء في أواخر الأربعينيات ليتفرغ للرسم. وتوفي يوم عيد ميلاده السابع والستين."
    },
    "art": {
      "en": "He painted portraits, women of Alexandria, festivals, prayer and boats, with deep colours and solid, rounded forms. In later years he painted landscapes.",
      "ar": "رسم الوجوه ونساء الإسكندرية والموالد والصلاة والمراكب بألوان عميقة وأشكال ممتلئة. وفي سنواته الأخيرة رسم المناظر الطبيعية."
    },
    "works": [
      {
        "title": "La Ville (The City)",
        "year": "1937",
        "medium": "Oil painting",
        "place": "Museum of Modern Egyptian Art, Cairo"
      },
      {
        "title": "The Whirling Dervishes",
        "year": "1929",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "Les Chadoufs",
        "year": "1934",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "El-Norag",
        "year": "1936",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "The Inauguration of the Suez Canal",
        "year": "1947",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [
      "Medal for Honorary Merit, France, 1951",
      "State Merit Award for Arts, Egypt, 1960"
    ],
    "whereToSee": [
      {
        "en": "Mahmoud Said Museum, Gianaclis, Alexandria (his family villa)",
        "ar": "متحف محمود سعيد، جناكليس، الإسكندرية (فيلا عائلته)"
      },
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://english.ahram.org.eg/News/532416.aspx",
      "https://prabook.com/web/mahmoud.said/3719919",
      "https://artsandculture.google.com/entity/m0jwymvk"
    ]
  },
  {
    "id": "amy-nimr",
    "name": {
      "en": "Amy Nimr",
      "ar": "إيمي نمر"
    },
    "alsoKnownAs": [
      "Amy Smart"
    ],
    "role": "painter",
    "woman": true,
    "bornYear": 1898,
    "diedYear": 1974,
    "born": {
      "en": "9 August 1898",
      "ar": "9 أغسطس 1898"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "24 January 1974",
      "ar": "24 يناير 1974"
    },
    "diedPlace": {
      "en": "Paris",
      "ar": "باريس"
    },
    "style": {
      "en": "Surrealism",
      "ar": "السريالية"
    },
    "summary": {
      "en": "Painter and writer who brought Egypt’s Surrealists together and later painted dark pictures about loss and war.",
      "ar": "رسامة وكاتبة ساندت السرياليين في مصر، ثم رسمت أعمالًا داكنة عن الفقد والحرب."
    },
    "life": {
      "en": "She studied at the Slade School in London from 1916 to 1920. She held her first solo show at the Bernheim-Jeune gallery in Paris in 1926. In the 1930s she joined the Art and Liberty group with her husband, Walter Smart. She left Egypt in the 1950s and settled in Paris.",
      "ar": "درست في مدرسة سليد بلندن من 1916 إلى 1920، وأقامت أول معرض خاص في جاليري برنهايم جون بباريس عام 1926. وفي الثلاثينيات انضمت إلى جماعة «الفن والحرية» مع زوجها والتر سمارت. وغادرت مصر في الخمسينيات واستقرت في باريس."
    },
    "art": {
      "en": "She first painted Nubians, Bedouins and still lifes. In the 1940s her pictures became dark and surreal, and in the 1950s abstract.",
      "ar": "رسمت أولًا أهل النوبة والبدو والطبيعة الصامتة. وفي الأربعينيات أصبحت لوحاتها داكنة وسريالية، ثم تجريدية في الخمسينيات."
    },
    "works": [],
    "awards": [
      "First prize for Painting from Life, Slade School, 1919"
    ],
    "whereToSee": [],
    "sourcesDiffer": true,
    "sources": [
      "https://en.wikipedia.org/wiki/Amy_Nimr"
    ]
  },
  {
    "id": "effat-naghi",
    "name": {
      "en": "Effat Naghi",
      "ar": "عفت ناجي"
    },
    "alsoKnownAs": [
      "Effat Nagy"
    ],
    "role": "painter",
    "woman": true,
    "bornYear": 1905,
    "diedYear": 1994,
    "born": {
      "en": "5 April 1905",
      "ar": "5 أبريل 1905"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "4 October 1994",
      "ar": "4 أكتوبر 1994"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Folk art, mixed media",
      "ar": "الفن الشعبي والخامات المختلطة"
    },
    "summary": {
      "en": "Painter who used folk magic, old manuscripts and archaeology in her art.",
      "ar": "رسامة استلهمت في فنها السحر الشعبي والمخطوطات القديمة والآثار."
    },
    "life": {
      "en": "Her first art teachers were a private tutor and her brother, Mohamed Naghi. She studied at the Arts Academy in Rome in 1947 and worked in Egypt with the French painter André Lhote. She married the artist and researcher Saad al-Khadem in 1945. In 1963 she was one of 64 artists asked to record the Nubian sites before the High Dam flooded them.",
      "ar": "تلقت دروس الفن الأولى على يد معلم خاص وأخيها محمد ناجي. درست في أكاديمية الفنون بروما عام 1947، وعملت في مصر مع الرسام الفرنسي أندريه لوت. تزوجت الفنان والباحث سعد الخادم عام 1945. وفي عام 1963 كانت من بين 64 فنانًا كُلفوا بتسجيل مواقع النوبة قبل أن تغمرها مياه السد العالي."
    },
    "art": {
      "en": "Egyptian archaeology and popular traditions are her main subjects. In 1956 her brother said that her work was better than his.",
      "ar": "آثار مصر وتقاليدها الشعبية هي أهم موضوعاتها. وقال أخوها عام 1956 إن أعمالها تفوق أعماله."
    },
    "works": [
      {
        "title": "Works on the Nubian sites",
        "year": "1963–1964",
        "medium": "Shown at the High Dam Exhibition",
        "place": ""
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Museum of Saad al-Khadem and Effat Naghi, Cairo (24 of her paintings)",
        "ar": "متحف سعد الخادم وعفت ناجي، القاهرة (24 من لوحاتها)"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://en.wikipedia.org/wiki/Effat_Nagy"
    ]
  },
  {
    "id": "mayo",
    "name": {
      "en": "Mayo (Antoine Malliarakis)",
      "ar": "مايو (أنطوان مالياراكيس)"
    },
    "alsoKnownAs": [
      "Antoine Mayo"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1905,
    "diedYear": 1990,
    "born": {
      "en": "15 February 1905",
      "ar": "15 فبراير 1905"
    },
    "bornPlace": {
      "en": "Port Said",
      "ar": "بورسعيد"
    },
    "died": {
      "en": "1 October 1990",
      "ar": "1 أكتوبر 1990"
    },
    "diedPlace": {
      "en": "Seine-Port, France",
      "ar": "سين بور، فرنسا"
    },
    "style": {
      "en": "Surrealism, stage and film design",
      "ar": "السريالية وتصميم المسرح والسينما"
    },
    "summary": {
      "en": "Painter from Port Said who worked in Paris among the Surrealists and also designed for stage and film.",
      "ar": "رسام من بورسعيد عمل في باريس بين السرياليين وصمم أيضًا للمسرح والسينما."
    },
    "life": {
      "en": "His father was Greek and his mother was French. He went to Paris in 1924. He exhibited with Giorgio de Chirico in 1929. He was made a Commander of the Order of Arts and Letters in France.",
      "ar": "كان والده يونانيًا ووالدته فرنسية. سافر إلى باريس عام 1924. وعرض أعماله مع جورجيو دي كيريكو عام 1929. ومُنح وسام الفنون والآداب برتبة قائد في فرنسا."
    },
    "art": {
      "en": "He painted crowds of strange, moving figures and scenes of Egypt.",
      "ar": "رسم حشودًا من شخصيات غريبة متحركة ومشاهد من مصر."
    },
    "works": [
      {
        "title": "Coups de bâtons",
        "year": "1937",
        "medium": "Oil on canvas, 167 × 243 cm",
        "place": "Kunstsammlung Nordrhein-Westfalen, Düsseldorf"
      },
      {
        "title": "Ismailia, the Arab Market",
        "year": "1934",
        "medium": "Oil on canvas",
        "place": ""
      }
    ],
    "awards": [
      "Commander of the Order of Arts and Letters, France"
    ],
    "whereToSee": [
      {
        "en": "Kunstsammlung Nordrhein-Westfalen, Düsseldorf",
        "ar": "متحف كونستزاملونغ، دوسلدورف"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://www.annexgalleries.com/artists/biography/4291",
      "https://kunstsammlung.de/en/collection/work/coups-de-batons-1937_EN",
      "https://www.sothebys.com/en/auctions/ecatalogue/2017/boundless-dubai-db1701/lot.55.html"
    ]
  },
  {
    "id": "hassan-mohamed-hassan",
    "name": {
      "en": "Hassan Mohamed Hassan",
      "ar": "حسن محمد حسن"
    },
    "alsoKnownAs": [
      "Hassan Mohamed Hassan el-Feky"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1906,
    "diedYear": 1990,
    "born": {
      "en": "1906",
      "ar": "1906"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "30 March 1990",
      "ar": "30 مارس 1990"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Classical painting, big ideas",
      "ar": "الرسم الكلاسيكي والقضايا الكبرى"
    },
    "summary": {
      "en": "He painted huge scenes about struggle, freedom and war, and critics called him the painter of epics.",
      "ar": "رسم مشاهد ضخمة عن الكفاح والحرية والحرب، ولقبه النقاد برسام الملاحم."
    },
    "life": {
      "en": "He graduated from the School of Arts and Decoration in 1926 and was sent to Europe in 1929, where he also took evening classes in Venice. He taught applied arts in Cairo from 1931 and stopped in 1966. He wrote four books about art.",
      "ar": "تخرج في مدرسة الفنون والزخارف عام 1926 وأُرسل إلى أوروبا عام 1929، وحضر هناك دروسًا مسائية في البندقية. درّس الفنون التطبيقية بالقاهرة من عام 1931 وتوقف عام 1966. وألّف أربعة كتب عن الفن."
    },
    "art": {
      "en": "He kept to classical drawing and brown colours, and mixed in ancient Egyptian, Islamic and folk signs.",
      "ar": "التزم بالرسم الكلاسيكي والألوان البنية، ومزج بها رموزًا مصرية قديمة وإسلامية وشعبية."
    },
    "works": [
      {
        "title": "Struggle of Life",
        "year": "",
        "medium": "Large painting",
        "place": "Artist’s family, Cairo"
      },
      {
        "title": "Nuclear Beast",
        "year": "",
        "medium": "Large painting",
        "place": ""
      },
      {
        "title": "Egypt Breaking Chains and Seeking Its Idol",
        "year": "",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Hassan_Mohamed_Hassan"
    ]
  },
  {
    "id": "seif-wanly",
    "name": {
      "en": "Seif Wanly",
      "ar": "سيف وانلي"
    },
    "alsoKnownAs": [
      "Seif Wanli"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1906,
    "diedYear": 1979,
    "born": {
      "en": "31 March 1906",
      "ar": "31 مارس 1906"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "15 February 1979",
      "ar": "15 فبراير 1979"
    },
    "diedPlace": {
      "en": "Stockholm",
      "ar": "ستوكهولم"
    },
    "style": {
      "en": "Modernism, theatre and circus",
      "ar": "الحداثة والمسرح والسيرك"
    },
    "summary": {
      "en": "Alexandria painter who, with his brother Adham, brought modern art, theatre and music onto the canvas.",
      "ar": "رسام سكندري نقل مع أخيه أدهم الفن الحديث والمسرح والموسيقى إلى اللوحة."
    },
    "life": {
      "en": "He trained in the studio of the Italian painter Otorino Becchi. In 1942 he opened a studio with his brother Adham. They took part in more than 17 exhibitions, including Venice and São Paulo. In the late 1950s he travelled to Nubia and painted its people before they had to move for the High Dam.",
      "ar": "تدرب في مرسم الرسام الإيطالي أوتورينو بيكي. وفي عام 1942 افتتح مرسمًا مع أخيه أدهم. شاركا في أكثر من 17 معرضًا، منها البندقية وساو باولو. وفي أواخر الخمسينيات سافر إلى النوبة ورسم أهلها قبل تهجيرهم بسبب السد العالي."
    },
    "art": {
      "en": "He tried many modern styles and is remembered for movement, colour and stage life.",
      "ar": "جرّب كثيرًا من الأساليب الحديثة، واشتهر بالحركة واللون وعالم المسرح."
    },
    "works": [
      {
        "title": "Paintings of Nubia",
        "year": "late 1950s",
        "medium": "Paintings and drawings",
        "place": ""
      }
    ],
    "awards": [
      "State Merit Award, Egypt, 1973"
    ],
    "whereToSee": [
      {
        "en": "Mahmoud Said Museum, Alexandria (a floor for the Wanly brothers)",
        "ar": "متحف محمود سعيد، الإسكندرية (طابق للأخوين وانلي)"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Seif_Wanly"
    ]
  },
  {
    "id": "ahmad-osman",
    "name": {
      "en": "Ahmad Osman",
      "ar": "أحمد عثمان"
    },
    "alsoKnownAs": [
      "Ahmed Osman"
    ],
    "role": "both",
    "woman": false,
    "bornYear": 1907,
    "diedYear": 1970,
    "born": {
      "en": "8 July 1907",
      "ar": "8 يوليو 1907"
    },
    "bornPlace": {
      "en": "Eneiba, Nubia",
      "ar": "عنيبة، النوبة"
    },
    "died": {
      "en": "13 November 1970",
      "ar": "13 نوفمبر 1970"
    },
    "diedPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "style": {
      "en": "Public sculpture",
      "ar": "النحت الميداني"
    },
    "summary": {
      "en": "Nubian-born sculptor who made the eagle on the Cairo Tower and founded the Faculty of Fine Arts in Alexandria.",
      "ar": "نحات من النوبة صنع نسر برج القاهرة وأسس كلية الفنون الجميلة في الإسكندرية."
    },
    "life": {
      "en": "He graduated from the School of Decorative Arts in Cairo in 1927 and studied sculpture in Rome, where he finished in 1932, and then in Florence. He led the sculpture section in Cairo from 1937 and founded the Alexandria faculty in 1957. In 1959 he joined the UNESCO campaign for Nubia and helped to plan how to cut and rebuild the temples of Abu Simbel.",
      "ar": "تخرج في مدرسة الفنون الزخرفية بالقاهرة عام 1927، ودرس النحت في روما وأنهى دراسته عام 1932، ثم في فلورنسا. رأس قسم النحت بالقاهرة من عام 1937، وأسس كلية الإسكندرية عام 1957. وفي عام 1959 شارك في حملة اليونسكو لإنقاذ النوبة، وساهم في وضع طريقة تقطيع معبدي أبو سمبل وإعادة بنائهما."
    },
    "art": {
      "en": "He is best known for public works and for bronze heads of peasant women.",
      "ar": "اشتهر بأعماله الميدانية وبرؤوس برونزية لفلاحات مصريات."
    },
    "works": [
      {
        "title": "Reliefs on the Giza Zoo gate (with Mansour Farag)",
        "year": "1936",
        "medium": "Relief",
        "place": "Giza"
      },
      {
        "title": "Reliefs on the Ibrahim Pasha monument",
        "year": "1947",
        "medium": "Bronze",
        "place": "Opera Square, Cairo"
      },
      {
        "title": "Eagle of the Cairo Tower",
        "year": "1961",
        "medium": "Bronze",
        "place": "Cairo Tower, Zamalek"
      }
    ],
    "awards": [
      "State Merit Award, Egypt, 1968"
    ],
    "whereToSee": [
      {
        "en": "Cairo Tower and Giza Zoo gate (outdoors)",
        "ar": "برج القاهرة وبوابة حديقة حيوان الجيزة (في الهواء الطلق)"
      },
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/ahmad-osman/",
      "https://english.ahram.org.eg/News/366333.aspx"
    ]
  },
  {
    "id": "daria-gamsaragan",
    "name": {
      "en": "Daria Gamsaragan",
      "ar": "داريا جامساراجان"
    },
    "alsoKnownAs": [
      "Daria Kamsaragan"
    ],
    "role": "sculptor",
    "woman": true,
    "bornYear": 1907,
    "diedYear": 1986,
    "born": {
      "en": "24 April 1907",
      "ar": "24 أبريل 1907"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "1 March 1986",
      "ar": "1 مارس 1986"
    },
    "diedPlace": {
      "en": "Paris",
      "ar": "باريس"
    },
    "style": {
      "en": "Sculpture and medals",
      "ar": "النحت والميداليات"
    },
    "summary": {
      "en": "Sculptor from Alexandria who also made medals for the Paris Mint and jewellery for famous fashion houses.",
      "ar": "نحاتة من الإسكندرية صممت أيضًا ميداليات لدار السك في باريس وحليًا لبيوت أزياء شهيرة."
    },
    "life": {
      "en": "She finished school in Alexandria in 1924 and studied art in Paris, where Antoine Bourdelle was one of her teachers. She made about fifteen medals for the Paris Mint from 1967 to 1982. She also wrote novels under the name Anne Sarag.",
      "ar": "أنهت دراستها في الإسكندرية عام 1924 ودرست الفن في باريس، وكان أنطوان بورديل من أساتذتها. وصممت نحو خمس عشرة ميدالية لدار السك في باريس من 1967 إلى 1982. وكتبت روايات أيضًا باسم آن ساراج."
    },
    "art": {
      "en": "She worked in sculpture, medals and jewellery. In 1966 she made a monument to Armenian writers and thinkers near Paris.",
      "ar": "عملت بالنحت والميداليات والحلي. وفي عام 1966 أقامت نصبًا لأدباء ومفكرين أرمن قرب باريس."
    },
    "works": [
      {
        "title": "Crucified",
        "year": "",
        "medium": "Sculpture",
        "place": ""
      },
      {
        "title": "Monument to Armenian intellectuals",
        "year": "1966",
        "medium": "Monument",
        "place": "Bagneux cemetery, near Paris"
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Museum of Fine Arts, Alexandria",
        "ar": "متحف الفنون الجميلة، الإسكندرية"
      },
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Musée d’Art Moderne de Paris",
        "ar": "متحف الفن الحديث، باريس"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://en.wikipedia.org/wiki/Daria_Gamsaragan"
    ]
  },
  {
    "id": "margo-veillon",
    "name": {
      "en": "Margo Veillon",
      "ar": "مارجو فيون"
    },
    "alsoKnownAs": [],
    "role": "painter",
    "woman": true,
    "bornYear": 1907,
    "diedYear": 2003,
    "born": {
      "en": "19 February 1907",
      "ar": "19 فبراير 1907"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "9 June 2003",
      "ar": "9 يونيو 2003"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Egyptian life and landscape",
      "ar": "الحياة والطبيعة في مصر"
    },
    "summary": {
      "en": "Swiss painter born in Cairo who drew Egypt and its people for more than seventy years.",
      "ar": "رسامة سويسرية وُلدت في القاهرة ورسمت مصر وأهلها أكثر من سبعين عامًا."
    },
    "life": {
      "en": "Her father was Swiss and her mother Austrian. She studied art in Paris from 1929 to 1932, then came back to Egypt and lived there for the rest of her life. Before she died, she gave her studio to the American University in Cairo.",
      "ar": "كان والدها سويسريًا ووالدتها نمساوية. درست الفن في باريس من 1929 إلى 1932، ثم عادت إلى مصر وعاشت فيها بقية حياتها. وقبل وفاتها أهدت مرسمها إلى الجامعة الأمريكية بالقاهرة."
    },
    "art": {
      "en": "She worked in oil, watercolour, drawing and print. She loved movement: markets, farmers, dancers and the Nile.",
      "ar": "عملت بالزيت والألوان المائية والرسم والطباعة. وأحبت الحركة: الأسواق والفلاحين والراقصين والنيل."
    },
    "works": [],
    "awards": [],
    "whereToSee": [
      {
        "en": "American University in Cairo",
        "ar": "الجامعة الأمريكية بالقاهرة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Margo_Veillon"
    ]
  },
  {
    "id": "adham-wanly",
    "name": {
      "en": "Adham Wanly",
      "ar": "أدهم وانلي"
    },
    "alsoKnownAs": [
      "Adham Wanli",
      "Ibrahim Adham Wanly"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1908,
    "diedYear": 1959,
    "born": {
      "en": "25 February 1908",
      "ar": "25 فبراير 1908"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "20 December 1959",
      "ar": "20 ديسمبر 1959"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Theatre, circus and ballet",
      "ar": "المسرح والسيرك والباليه"
    },
    "summary": {
      "en": "He painted dancers, clowns and opera singers under stage lights, and drew funny caricatures.",
      "ar": "رسم الراقصين والمهرجين ومغني الأوبرا تحت أضواء المسرح، وعُرف أيضًا برسومه الساخرة."
    },
    "life": {
      "en": "He trained with the Italian painter Otorino Becchi from 1932, then opened a studio with his brother Seif. He showed his work in Venice, São Paulo and at the Alexandria Biennale.",
      "ar": "تدرب على يد الرسام الإيطالي أوتورينو بيكي من عام 1932، ثم افتتح مرسمًا مع أخيه سيف. وعرض أعماله في البندقية وساو باولو وبينالي الإسكندرية."
    },
    "art": {
      "en": "Ballet, circus, theatre and opera were his favourite subjects. He liked fast movement and strong stage light. He also drew caricatures of himself and his friends.",
      "ar": "كان الباليه والسيرك والمسرح والأوبرا موضوعاته المفضلة، وأحب الحركة السريعة وضوء المسرح القوي. ورسم أيضًا صورًا ساخرة لنفسه ولأصدقائه."
    },
    "works": [
      {
        "title": "Scenes of ballet, circus and opera",
        "year": "",
        "medium": "Paintings",
        "place": ""
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Mahmoud Said Museum, Alexandria (a floor for the Wanly brothers)",
        "ar": "متحف محمود سعيد، الإسكندرية (طابق للأخوين وانلي)"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Adham_Wanly",
      "https://en.wikipedia.org/wiki/Seif_Wanly"
    ]
  },
  {
    "id": "marguerite-nakhla",
    "name": {
      "en": "Marguerite Nakhla",
      "ar": "مارجريت نخلة"
    },
    "alsoKnownAs": [
      "Margaret Nakhla"
    ],
    "role": "painter",
    "woman": true,
    "bornYear": 1908,
    "diedYear": 1977,
    "born": {
      "en": "10 December 1908",
      "ar": "10 ديسمبر 1908"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "1977",
      "ar": "1977"
    },
    "diedPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "style": {
      "en": "City life, Coptic art",
      "ar": "حياة المدينة والفن القبطي"
    },
    "summary": {
      "en": "A pioneer woman painter who showed crowds, markets and the stock exchange with sharp humour.",
      "ar": "رسامة رائدة صورت الزحام والأسواق والبورصة بروح ساخرة ودقيقة."
    },
    "life": {
      "en": "She studied at the École des Beaux-Arts in Paris from 1934 to 1939 and learned fresco there in 1951. She was one of the first teachers at the institute of fine arts for women teachers in Cairo.",
      "ar": "درست في مدرسة الفنون الجميلة بباريس من 1934 إلى 1939، وتعلمت فيها فن الفريسك عام 1951. وكانت من أوائل المدرسات في معهد الفنون الجميلة للمعلمات بالقاهرة."
    },
    "art": {
      "en": "She painted street life, public baths, weddings and trading halls. She also made church panels and Bible scenes in a Coptic style.",
      "ar": "رسمت حياة الشارع والحمامات العامة والأفراح وقاعات البورصة. ورسمت أيضًا لوحات للكنائس ومشاهد من الكتاب المقدس بأسلوب قبطي."
    },
    "works": [
      {
        "title": "Hammam (Le Bain turc)",
        "year": "1947",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "The Cairo Stock Exchange",
        "year": "1948",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "The Paris Stock Exchange (La Bourse de Paris)",
        "year": "1949",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "Women in the Life of Christ",
        "year": "1959",
        "medium": "Painted panels",
        "place": "St Mary’s Coptic Church, Zamalek, Cairo"
      }
    ],
    "awards": [
      "Silver medal, Agricultural and Industrial Exhibition, Cairo, 1931",
      "Bronze medal, International Exposition, Paris, 1937",
      "Honourable mention, Salon of French Artists, 1939"
    ],
    "whereToSee": [
      {
        "en": "St. Mark’s Coptic Museum, Toronto",
        "ar": "متحف القديس مرقس القبطي، تورونتو"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/marguerite-nakhla/",
      "https://en.wikipedia.org/wiki/Marguerite_Nakhla",
      "https://www.fineart.gov.eg/Eng/CV/CV.asp?IDS=322"
    ]
  },
  {
    "id": "salah-taher",
    "name": {
      "en": "Salah Taher",
      "ar": "صلاح طاهر"
    },
    "alsoKnownAs": [],
    "role": "painter",
    "woman": false,
    "bornYear": 1911,
    "diedYear": 2007,
    "born": {
      "en": "1911",
      "ar": "1911"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "6 February 2007",
      "ar": "6 فبراير 2007"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Abstract art",
      "ar": "الفن التجريدي"
    },
    "summary": {
      "en": "A very productive painter who moved from portraits to free, colourful abstract art.",
      "ar": "رسام غزير الإنتاج انتقل من رسم الوجوه إلى التجريد الحر المليء بالألوان."
    },
    "life": {
      "en": "He graduated from the School of Fine Arts in Cairo in 1934, where Ahmed Sabri was his teacher, and later taught there until 1954. He directed the Museum of Modern Art and, from 1962, the Cairo Opera House. In 1966 he joined Al-Ahram newspaper and later became its art adviser.",
      "ar": "تخرج في مدرسة الفنون الجميلة بالقاهرة عام 1934، وكان أحمد صبري أستاذه، ثم درّس فيها حتى عام 1954. أدار متحف الفن الحديث، ثم دار الأوبرا بالقاهرة من عام 1962. وفي عام 1966 التحق بجريدة الأهرام وأصبح لاحقًا مستشارها الفني."
    },
    "art": {
      "en": "He was called a philosopher of art. Wikipedia reports about 15,000 paintings and more than 80 solo shows.",
      "ar": "وُصف بأنه فيلسوف الفن. وتذكر ويكيبيديا أنه رسم نحو 15,000 لوحة وأقام أكثر من 80 معرضًا خاصًا."
    },
    "works": [
      {
        "title": "Metaphysic",
        "year": "",
        "medium": "Painting",
        "place": "Barjeel Art Foundation, Sharjah"
      },
      {
        "title": "More than 35 paintings for Al-Ahram",
        "year": "",
        "medium": "Paintings",
        "place": "Al-Ahram building, Cairo"
      }
    ],
    "awards": [
      "Guggenheim award, 1961"
    ],
    "whereToSee": [
      {
        "en": "Al-Ahram building, Cairo",
        "ar": "مبنى الأهرام، القاهرة"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://en.wikipedia.org/wiki/Salah_Taher",
      "https://findingaids.library.nyu.edu/arabartarchive/ad_mc_107/",
      "https://english.ahram.org.eg/NewsContentP/50/418357/AlAhram-Weekly/Salah-Taher-%E2%80%93-a-philosopher-of-art.aspx"
    ]
  },
  {
    "id": "clea-badaro",
    "name": {
      "en": "Clea Badaro",
      "ar": "كليا بدارو"
    },
    "alsoKnownAs": [],
    "role": "painter",
    "woman": true,
    "bornYear": 1913,
    "diedYear": 1968,
    "born": {
      "en": "1913",
      "ar": "1913"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "1968",
      "ar": "1968"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Portraits, circus and women",
      "ar": "الوجوه والسيرك والمرأة"
    },
    "summary": {
      "en": "Alexandria painter of sailors, circus horses and golden women. A character in Lawrence Durrell’s novels is based on her.",
      "ar": "رسامة سكندرية صورت البحارة وخيول السيرك والنساء بخلفيات ذهبية، واستوحى منها لورانس داريل إحدى شخصيات رواياته."
    },
    "life": {
      "en": "She grew up with her grandmother in Switzerland and studied art in Lausanne. She came back to Egypt and settled in Alexandria. In the 1940s she worked in hospitals and canteens for soldiers and painted what she saw. She had a studio at the Atelier of Alexandria.",
      "ar": "نشأت مع جدتها في سويسرا ودرست الفن في لوزان، ثم عادت إلى مصر واستقرت في الإسكندرية. وفي الأربعينيات عملت في مستشفيات ومطاعم الجنود ورسمت ما رأته. وكان لها مرسم في أتيليه الإسكندرية."
    },
    "art": {
      "en": "In 1963, after a trip to Ravenna in Italy, she painted groups of Egyptian women on gold, scratching the surface to look like mosaic.",
      "ar": "بعد رحلة إلى رافينا بإيطاليا عام 1963، رسمت مجموعات من النساء المصريات على خلفية ذهبية، وخدشت السطح ليشبه الفسيفساء."
    },
    "works": [
      {
        "title": "La Chatte (The Cat)",
        "year": "1958",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "Egyptian women on gold",
        "year": "from 1963",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [
      "Prize, Cairo Salon, for La Chatte, 1958"
    ],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Clea_Badaro"
    ]
  },
  {
    "id": "hussein-bicar",
    "name": {
      "en": "Hussein Bicar",
      "ar": "حسين بيكار"
    },
    "alsoKnownAs": [
      "Hussein Bikar"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1913,
    "diedYear": 2002,
    "born": {
      "en": "2 January 1913",
      "ar": "2 يناير 1913"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "16 November 2002",
      "ar": "16 نوفمبر 2002"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Illustration, portraits",
      "ar": "الرسم الصحفي والوجوه"
    },
    "summary": {
      "en": "Painter, poet and musician who made beautiful pictures for children’s magazines and newspapers.",
      "ar": "رسام وشاعر وموسيقي قدّم رسومًا جميلة لمجلات الأطفال والصحف."
    },
    "life": {
      "en": "He taught lute from about the age of nine. He studied in Cairo with Ahmed Sabri, taught in Morocco from 1939, and later led the painting department in Cairo. He illustrated the children’s magazine Sinbad from 1952 and worked for the newspaper Akhbar El Yom.",
      "ar": "بدأ يعلّم العزف على العود وهو في نحو التاسعة. درس في القاهرة على يد أحمد صبري، ودرّس في المغرب من عام 1939، ثم رأس قسم التصوير بالقاهرة. رسم لمجلة الأطفال «سندباد» من عام 1952، وعمل في جريدة أخبار اليوم."
    },
    "art": {
      "en": "His lines are simple and clear, like ancient Egyptian drawing. He painted peasants, Nubia and Alexandria. His paintings for the film The Eighth Wonder tell the story of Abu Simbel.",
      "ar": "خطوطه بسيطة وواضحة مثل الرسم المصري القديم. رسم الفلاحين والنوبة والإسكندرية. وتحكي لوحاته لفيلم «العجيبة الثامنة» قصة أبو سمبل."
    },
    "works": [
      {
        "title": "Paintings for the film The Eighth Wonder",
        "year": "about 1970–1972",
        "medium": "Paintings (54 on show)",
        "place": "Near Hurghada"
      },
      {
        "title": "Illustrations for The Days, by Taha Hussein",
        "year": "",
        "medium": "Book illustration",
        "place": ""
      },
      {
        "title": "Sinbad magazine",
        "year": "from 1952",
        "medium": "Illustration",
        "place": ""
      }
    ],
    "awards": [
      "Medal of Science and Arts, first class, 1967",
      "State Merit Award, Egypt, 1978",
      "Mubarak Prize for the arts, 2000"
    ],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Hussein_Bicar"
    ]
  },
  {
    "id": "mahmoud-moussa",
    "name": {
      "en": "Mahmoud Moussa",
      "ar": "محمود موسى"
    },
    "alsoKnownAs": [
      "Mahmoud Mousa"
    ],
    "role": "sculptor",
    "woman": false,
    "bornYear": 1913,
    "diedYear": 2003,
    "born": {
      "en": "16 May 1913",
      "ar": "16 مايو 1913"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "25 January 2003",
      "ar": "25 يناير 2003"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Neo-pharaonic, direct carving",
      "ar": "الفرعونية الجديدة والنحت المباشر"
    },
    "summary": {
      "en": "Self-made sculptor who carved peasants and animals straight into granite, basalt and marble.",
      "ar": "نحات عصامي نحت الفلاحين والحيوانات مباشرة في الجرانيت والبازلت والرخام."
    },
    "life": {
      "en": "He began in his father’s trade, making plaster decoration, and took evening art classes. He also trained with Mahmoud Mokhtar. He never studied in Europe. He taught direct carving at the Faculty of Fine Arts in Alexandria from 1957.",
      "ar": "بدأ بمهنة والده في صنع الزخارف الجصية، وحضر دروسًا مسائية في الفن، وتدرب أيضًا مع محمود مختار. ولم يدرس في أوروبا. ودرّس النحت المباشر في كلية الفنون الجميلة بالإسكندرية من عام 1957."
    },
    "art": {
      "en": "His forms are compact and quiet, like ancient Egyptian sculpture.",
      "ar": "أشكاله متماسكة وهادئة مثل النحت المصري القديم."
    },
    "works": [
      {
        "title": "The Cat and the Snake",
        "year": "1978",
        "medium": "Black marble",
        "place": ""
      },
      {
        "title": "Dove",
        "year": "1982",
        "medium": "Grey stone",
        "place": ""
      },
      {
        "title": "Egyptian Woman",
        "year": "1990",
        "medium": "Marble",
        "place": "Dalloul Art Foundation, Beirut"
      },
      {
        "title": "Reliefs at Alexandria railway station",
        "year": "1957",
        "medium": "Relief",
        "place": "Alexandria"
      }
    ],
    "awards": [
      "Second prize in sculpture, Alexandria Biennale, 1955",
      "First prize, Egyptian section, Alexandria Biennale, 1963",
      "First prize for sculpture, Alexandria Biennale, 1995"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Museum of Fine Arts, Alexandria",
        "ar": "متحف الفنون الجميلة، الإسكندرية"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://site.dafbeirut.org/en/mahmoud-moussa",
      "https://www.fineart.gov.eg/Eng/CV/CV.asp?IDS=284",
      "https://picassogalleryeg.com/?p=6180"
    ]
  },
  {
    "id": "ramses-younan",
    "name": {
      "en": "Ramses Younan",
      "ar": "رمسيس يونان"
    },
    "alsoKnownAs": [
      "Ramsès Younane"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1913,
    "diedYear": 1966,
    "born": {
      "en": "10 April 1913",
      "ar": "10 أبريل 1913"
    },
    "bornPlace": {
      "en": "Minya",
      "ar": "المنيا"
    },
    "died": {
      "en": "24 December 1966",
      "ar": "24 ديسمبر 1966"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Surrealism, abstract art",
      "ar": "السريالية والتجريد"
    },
    "summary": {
      "en": "Painter and writer who helped to start Egypt’s Surrealist movement, the Art and Liberty group.",
      "ar": "رسام وكاتب شارك في تأسيس جماعة «الفن والحرية» رائدة السريالية في مصر."
    },
    "life": {
      "en": "He studied at the School of Fine Arts in Cairo but left in 1933 to teach drawing. He published a book on modern painting in 1938 and edited a magazine from 1941 until the government closed it in 1944. He lived in Paris from 1947 to 1956 and worked for French radio.",
      "ar": "درس في مدرسة الفنون الجميلة بالقاهرة وتركها عام 1933 ليدرّس الرسم. نشر كتابًا عن الرسم الحديث عام 1938، ورأس تحرير مجلة من عام 1941 حتى أغلقتها الحكومة عام 1944. عاش في باريس من 1947 إلى 1956 وعمل في الإذاعة الفرنسية."
    },
    "art": {
      "en": "His early pictures are strange, dreamlike scenes. From 1960 he painted abstract works in thick earth colours.",
      "ar": "لوحاته الأولى مشاهد غريبة تشبه الأحلام. ومن عام 1960 رسم أعمالًا تجريدية بألوان ترابية كثيفة."
    },
    "works": [
      {
        "title": "Untitled",
        "year": "1946",
        "medium": "Painting",
        "place": "Dalloul Art Foundation, Beirut"
      },
      {
        "title": "Tajrid (Abstract)",
        "year": "1961",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Untitled",
        "year": "1965",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      }
    ],
    "awards": [
      "Artist grant, Ministry of Culture, Egypt, 1960"
    ],
    "whereToSee": [
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      },
      {
        "en": "Dalloul Art Foundation, Beirut",
        "ar": "مؤسسة دلول للفنون، بيروت"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/ramses-younan/",
      "https://en.wikipedia.org/wiki/Ramses_Younan",
      "https://dafbeirut.org/en/ramses-younan"
    ]
  },
  {
    "id": "saad-el-khadem",
    "name": {
      "en": "Saad El-Khadem",
      "ar": "سعد الخادم"
    },
    "alsoKnownAs": [
      "Saad al-Khadim"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1913,
    "diedYear": 1987,
    "born": {
      "en": "1913",
      "ar": "1913"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "1987",
      "ar": "1987"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Folk art",
      "ar": "الفن الشعبي"
    },
    "summary": {
      "en": "Painter and researcher who collected and studied Egypt’s folk arts.",
      "ar": "رسام وباحث جمع الفنون الشعبية المصرية ودرسها."
    },
    "life": {
      "en": "He was sent to England to study in 1936. He married the painter Effat Naghi in 1945. He wrote many studies of folk art, customs and beliefs, and he taught younger artists such as Mostafa El-Razzaz.",
      "ar": "أُرسل إلى إنجلترا للدراسة عام 1936، وتزوج الرسامة عفت ناجي عام 1945. كتب دراسات كثيرة عن الفن الشعبي والعادات والمعتقدات، وعلّم فنانين أصغر منه مثل مصطفى الرزاز."
    },
    "art": {
      "en": "He joined folk traditions with modern painting. The home he shared with Effat Naghi is now a museum.",
      "ar": "جمع بين التقاليد الشعبية والرسم الحديث. والبيت الذي عاش فيه مع عفت ناجي أصبح متحفًا."
    },
    "works": [],
    "awards": [],
    "whereToSee": [
      {
        "en": "Museum of Saad al-Khadem and Effat Naghi, Cairo (34 of his works)",
        "ar": "متحف سعد الخادم وعفت ناجي، القاهرة (34 من أعماله)"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://picassogalleryeg.com/?p=8250",
      "https://rawi-publishing.com/articles/museums-and-more?lang=en",
      "https://en.wikipedia.org/wiki/Effat_Nagy"
    ]
  },
  {
    "id": "khadiga-riad",
    "name": {
      "en": "Khadiga Riad",
      "ar": "خديجة رياض"
    },
    "alsoKnownAs": [
      "Khadiga Riaz",
      "Khadija Riyad"
    ],
    "role": "painter",
    "woman": true,
    "bornYear": 1914,
    "diedYear": 1981,
    "born": {
      "en": "18 January 1914",
      "ar": "18 يناير 1914"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "26 August 1981",
      "ar": "26 أغسطس 1981"
    },
    "diedPlace": {
      "en": "Helwan",
      "ar": "حلوان"
    },
    "style": {
      "en": "Abstract art",
      "ar": "الفن التجريدي"
    },
    "summary": {
      "en": "The first Egyptian woman to exhibit abstract paintings, and a granddaughter of the poet Ahmed Shawqi.",
      "ar": "أول مصرية تعرض لوحات تجريدية، وحفيدة الشاعر أحمد شوقي."
    },
    "life": {
      "en": "She studied from 1950 to 1955 with the Armenian painter Ashot Zorian. In 1959 she took part in the exhibitions that made abstract art known in Egypt. She won a state prize in 1962.",
      "ar": "درست من 1950 إلى 1955 على يد الرسام الأرمني أشود زوريان. وفي عام 1959 شاركت في المعارض التي عرّفت مصر بالفن التجريدي. ونالت جائزة من الدولة عام 1962."
    },
    "art": {
      "en": "She mixed sand and other natural materials into her paint. She also made jewellery from ancient “mummy beads”.",
      "ar": "خلطت الرمل ومواد طبيعية أخرى بألوانها. وصنعت أيضًا حليًا من «خرز المومياوات» القديم."
    },
    "works": [],
    "awards": [
      "State prize for painting, Egypt, 1962"
    ],
    "whereToSee": [
      {
        "en": "Barjeel Art Foundation, Sharjah",
        "ar": "مؤسسة بارجيل للفنون، الشارقة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/khadiga-riaz/",
      "https://en.wikipedia.org/wiki/Khadiga_Riad"
    ]
  },
  {
    "id": "kamel-telmissany",
    "name": {
      "en": "Kamel el-Telmissany",
      "ar": "كامل التلمساني"
    },
    "alsoKnownAs": [
      "Kamel Telmisany"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1915,
    "diedYear": 1972,
    "born": {
      "en": "15 May 1915",
      "ar": "15 مايو 1915"
    },
    "bornPlace": {
      "en": "Nawa, Qalyubia",
      "ar": "نوى، القليوبية"
    },
    "died": {
      "en": "March 1972",
      "ar": "مارس 1972"
    },
    "diedPlace": {
      "en": "Beirut",
      "ar": "بيروت"
    },
    "style": {
      "en": "Surrealism, expressionism",
      "ar": "السريالية والتعبيرية"
    },
    "summary": {
      "en": "Surrealist painter who left painting for the cinema and became a film director.",
      "ar": "رسام سريالي ترك الرسم واتجه إلى السينما وأصبح مخرجًا."
    },
    "life": {
      "en": "He left veterinary studies for art. He was one of the founders of the Art and Liberty group, with Georges Henein, Ramses Younan and Fouad Kamel. He also taught the young Inji Efflatoun. He stopped painting in the 1940s and worked in film.",
      "ar": "ترك دراسة الطب البيطري من أجل الفن. كان من مؤسسي جماعة «الفن والحرية» مع جورج حنين ورمسيس يونان وفؤاد كامل. وعلّم إنجي أفلاطون الرسم في شبابها. وتوقف عن الرسم في الأربعينيات وعمل في السينما."
    },
    "art": {
      "en": "His paintings are dark and full of feeling, about fear, poverty and freedom.",
      "ar": "لوحاته داكنة ومليئة بالمشاعر، عن الخوف والفقر والحرية."
    },
    "works": [],
    "awards": [],
    "whereToSee": [],
    "sourcesDiffer": true,
    "sources": [
      "https://en.wikipedia.org/wiki/Kamel_el-Telmissany",
      "https://muse.jhu.edu/article/848116/summary",
      "https://www.melusine-surrealisme.fr/surr-ts-pays/personnes/kamel-el-telmissany"
    ]
  },
  {
    "id": "abdel-badie",
    "name": {
      "en": "Abdel Badie Abdel Hay",
      "ar": "عبد البديع عبد الحي"
    },
    "alsoKnownAs": [
      "Abdel Badi Abdel Hay"
    ],
    "role": "sculptor",
    "woman": false,
    "bornYear": 1916,
    "diedYear": 2004,
    "born": {
      "en": "1916",
      "ar": "1916"
    },
    "bornPlace": {
      "en": "Egypt",
      "ar": "مصر"
    },
    "died": {
      "en": "5 July 2004",
      "ar": "5 يوليو 2004"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Direct carving in hard stone",
      "ar": "النحت المباشر في الأحجار الصلبة"
    },
    "summary": {
      "en": "Sculptor who came to art without formal training and mastered the hardest Egyptian stones.",
      "ar": "نحات بدأ من دون دراسة أكاديمية وبرع في نحت أصلب الأحجار المصرية."
    },
    "life": {
      "en": "He learned sculpture in free courses at an art school in Cairo. Egyptian writers called him the “sheikh of sculptors”.",
      "ar": "تعلم النحت في دروس حرة بمدرسة للفنون في القاهرة. وأطلق عليه كتّاب مصريون لقب «شيخ النحاتين»."
    },
    "art": {
      "en": "He carved granite and basalt, the stones of the ancient Egyptians.",
      "ar": "نحت الجرانيت والبازلت، وهما من أحجار المصريين القدماء."
    },
    "works": [
      {
        "title": "Mubaghata (Surprise)",
        "year": "1972",
        "medium": "Basalt",
        "place": "Private collection"
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Barjeel Art Foundation, Sharjah",
        "ar": "مؤسسة بارجيل للفنون، الشارقة"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://gate.ahram.org.eg/News/3464244.aspx",
      "https://www.masterworks.com/academy/artists/abdel-badie-abdel-hay"
    ]
  },
  {
    "id": "gamal-el-sagini",
    "name": {
      "en": "Gamal El-Sagini",
      "ar": "جمال السجيني"
    },
    "alsoKnownAs": [
      "Gamal al-Seguini"
    ],
    "role": "both",
    "woman": false,
    "bornYear": 1917,
    "diedYear": 1977,
    "born": {
      "en": "7 January 1917",
      "ar": "7 يناير 1917"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "November 1977",
      "ar": "نوفمبر 1977"
    },
    "diedPlace": {
      "en": "Barcelona",
      "ar": "برشلونة"
    },
    "style": {
      "en": "Symbolism, public sculpture",
      "ar": "الرمزية والنحت الميداني"
    },
    "summary": {
      "en": "Sculptor who showed Egypt as a strong woman. In 1969 he threw some of his own statues into the Nile in protest.",
      "ar": "نحات صوّر مصر امرأة قوية، وألقى بعض تماثيله في النيل عام 1969 احتجاجًا."
    },
    "life": {
      "en": "He was born in Bab El Shaaria, Cairo, and gained his sculpture diploma in 1938. He studied in Paris, and then in Rome, where he finished in 1950. In 1947 he helped to found the Group of Modern Art. He protested in 1969 because he felt that the state did not support artists. He died in Spain during an exhibition of his work.",
      "ar": "وُلد في باب الشعرية بالقاهرة وحصل على دبلوم النحت عام 1938. درس في باريس ثم في روما حيث أنهى دراسته عام 1950. وشارك عام 1947 في تأسيس جماعة الفن الحديث. واحتج عام 1969 لأنه رأى أن الدولة لا تدعم الفنانين. وتوفي في إسبانيا خلال معرض لأعماله."
    },
    "art": {
      "en": "He worked in bronze and beaten copper, and made medals and paintings. His statue of the poet Ahmed Shawqi stands in the Villa Borghese gardens in Rome.",
      "ar": "عمل بالبرونز والنحاس المطروق، وصنع الميداليات ورسم اللوحات. ويقف تمثاله للشاعر أحمد شوقي في حدائق فيلا بورجيزي بروما."
    },
    "works": [
      {
        "title": "The Will",
        "year": "1954",
        "medium": "Beaten copper",
        "place": ""
      },
      {
        "title": "Egypt, My Mother Land",
        "year": "1957",
        "medium": "Bronze",
        "place": ""
      },
      {
        "title": "The Nile",
        "year": "1958",
        "medium": "Bronze",
        "place": ""
      },
      {
        "title": "The Great Crossing of the Suez Canal",
        "year": "1973",
        "medium": "Bronze",
        "place": ""
      },
      {
        "title": "Egypt, the Future",
        "year": "1975",
        "medium": "Bronze",
        "place": ""
      },
      {
        "title": "Ahmed Shawqi",
        "year": "",
        "medium": "Statue",
        "place": "Villa Borghese gardens, Rome"
      }
    ],
    "awards": [
      "Mokhtar Trophy for Sculpture, 1937",
      "State award presented by President Nasser, 1962",
      "Medal of Honour, Italy, 1963"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://en.wikipedia.org/wiki/Gamal_El-Sagini",
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/hamed-owais/"
    ]
  },
  {
    "id": "hamed-abdalla",
    "name": {
      "en": "Hamed Abdalla",
      "ar": "حامد عبد الله"
    },
    "alsoKnownAs": [
      "Hamed Abdallah"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1917,
    "diedYear": 1985,
    "born": {
      "en": "10 August 1917",
      "ar": "10 أغسطس 1917"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "31 December 1985",
      "ar": "31 ديسمبر 1985"
    },
    "diedPlace": {
      "en": "Paris",
      "ar": "باريس"
    },
    "style": {
      "en": "Arabic letters in painting",
      "ar": "الحروف العربية في اللوحة"
    },
    "summary": {
      "en": "Self-taught painter from a farming family who turned Arabic words into human figures.",
      "ar": "رسام علّم نفسه، من أسرة فلاحين، حوّل الكلمات العربية إلى أشكال بشرية."
    },
    "life": {
      "en": "He learned ironwork at the School of Applied Arts but was not accepted at the School of Fine Arts. He held his first solo show in Cairo in 1941. He married the painter Tahia Halim in 1945. He moved to Denmark in 1956 and to Paris in 1966.",
      "ar": "تعلم أشغال الحديد في مدرسة الفنون التطبيقية، لكنه لم يُقبل في مدرسة الفنون الجميلة. أقام أول معرض خاص في القاهرة عام 1941، وتزوج الرسامة تحية حليم عام 1945. وانتقل إلى الدنمارك عام 1956 ثم إلى باريس عام 1966."
    },
    "art": {
      "en": "He first painted people in cafés. From 1958 he made “word-forms”, where a word such as “sleep” looks like a sleeping body.",
      "ar": "رسم أولًا رواد المقاهي. ومن عام 1958 ابتكر «الكلمة الشكل»، حيث تبدو كلمة مثل «نوم» كجسد نائم."
    },
    "works": [
      {
        "title": "Noum (Sleep)",
        "year": "1961",
        "medium": "Gouache on paper",
        "place": "Mathaf, Doha"
      },
      {
        "title": "United",
        "year": "1958",
        "medium": "Paper collage",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Harmony",
        "year": "1969",
        "medium": "Mixed media on board",
        "place": "Mathaf, Doha"
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      },
      {
        "en": "Barjeel Art Foundation, Sharjah",
        "ar": "مؤسسة بارجيل للفنون، الشارقة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/hamed-abdalla/"
    ]
  },
  {
    "id": "kamel-moustafa",
    "name": {
      "en": "Kamel Moustafa",
      "ar": "كامل مصطفى"
    },
    "alsoKnownAs": [
      "Kamel Mostafa"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1917,
    "diedYear": 1982,
    "born": {
      "en": "1917",
      "ar": "1917"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "1982",
      "ar": "1982"
    },
    "diedPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "style": {
      "en": "Impressionism",
      "ar": "الانطباعية"
    },
    "summary": {
      "en": "Alexandria painter of weddings, markets, boats and folk dances.",
      "ar": "رسام سكندري صوّر الأفراح والأسواق والمراكب والرقص الشعبي."
    },
    "life": {
      "en": "He learned first from Mahmoud Said in Alexandria. He studied in Cairo from 1936, graduated in 1941, and studied in Italy from 1946 to 1950.",
      "ar": "تعلم أولًا على يد محمود سعيد في الإسكندرية. درس في القاهرة من عام 1936 وتخرج عام 1941، ثم درس في إيطاليا من 1946 إلى 1950."
    },
    "art": {
      "en": "His soft, quick brushwork shows everyday life in the city and the countryside.",
      "ar": "تصور لمساته الناعمة السريعة الحياة اليومية في المدينة والريف."
    },
    "works": [
      {
        "title": "Cairo Street Scene",
        "year": "early 1950s",
        "medium": "Oil on board",
        "place": "Private collection"
      },
      {
        "title": "Palestinian Refugees",
        "year": "1968",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "Portrait of Ahmed Osman",
        "year": "1979",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Museum of Fine Arts, Alexandria",
        "ar": "متحف الفنون الجميلة، الإسكندرية"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://cleg.art/?p=72467",
      "https://picassogalleryeg.com/?p=1005",
      "https://www.artnet.com/artists/kamel-moustafa/"
    ]
  },
  {
    "id": "fouad-kamel",
    "name": {
      "en": "Fouad Kamel",
      "ar": "فؤاد كامل"
    },
    "alsoKnownAs": [
      "Fouad Kamil"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1919,
    "diedYear": 1973,
    "born": {
      "en": "28 April 1919",
      "ar": "28 أبريل 1919"
    },
    "bornPlace": {
      "en": "Beni Suef",
      "ar": "بني سويف"
    },
    "died": {
      "en": "25 June 1973",
      "ar": "25 يونيو 1973"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Surrealism, abstract art",
      "ar": "السريالية والتجريد"
    },
    "summary": {
      "en": "Rebel painter who went from Surrealism to wild abstract art and shared both with his students.",
      "ar": "رسام متمرد انتقل من السريالية إلى التجريد الجامح ونقلهما إلى تلاميذه."
    },
    "life": {
      "en": "He signed the manifesto “Long Live Degenerate Art” in 1938 and helped to found the Art and Liberty group in 1939. He worked as an art teacher in schools. He organised two important abstract exhibitions in 1959 and represented Egypt in São Paulo in 1961 and Venice in 1964.",
      "ar": "وقّع بيان «يحيا الفن المنحط» عام 1938 وشارك في تأسيس جماعة «الفن والحرية» عام 1939. عمل مدرسًا للرسم في المدارس. ونظم معرضين مهمين للتجريد عام 1959، ومثّل مصر في ساو باولو عام 1961 وفي البندقية عام 1964."
    },
    "art": {
      "en": "In the 1940s he drew dreamlike figures. By 1959 his work was fully abstract, with free, fast paint.",
      "ar": "رسم في الأربعينيات شخصيات تشبه الأحلام. وبحلول عام 1959 صار فنه تجريديًا بالكامل بألوان حرة وسريعة."
    },
    "works": [
      {
        "title": "Untitled",
        "year": "1941",
        "medium": "Mixed media on paper",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Composition no. 3",
        "year": "1962",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Formation",
        "year": "1969",
        "medium": "Oil on wood",
        "place": "Mathaf, Doha"
      }
    ],
    "awards": [
      "First prize for painting, Egyptian section, Alexandria Biennale, 1968"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/fouad-kamel/"
    ]
  },
  {
    "id": "hamed-owais",
    "name": {
      "en": "Hamed Owais",
      "ar": "حامد عويس"
    },
    "alsoKnownAs": [
      "Hamed Ewais",
      "Hamed Oweis"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1919,
    "diedYear": 2011,
    "born": {
      "en": "8 March 1919",
      "ar": "8 مارس 1919"
    },
    "bornPlace": {
      "en": "Kafr Mansour, Beni Suef",
      "ar": "كفر منصور، بني سويف"
    },
    "died": {
      "en": "30 September 2011",
      "ar": "30 سبتمبر 2011"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Social realism",
      "ar": "الواقعية الاجتماعية"
    },
    "summary": {
      "en": "He painted workers, fishermen and farmers as giants with strong hands.",
      "ar": "رسم العمال والصيادين والفلاحين كعمالقة ذوي أيدٍ قوية."
    },
    "life": {
      "en": "He came from a farming family and first worked as a metalworker. He graduated from the School of Fine Arts in 1944 and helped to found the Group of Modern Art in 1947. He taught at the Alexandria faculty from 1958 and led it from 1977 to 1979. He also studied in Madrid from 1967 to 1969.",
      "ar": "نشأ في أسرة من الفلاحين وعمل أولًا في المعادن. تخرج في مدرسة الفنون الجميلة عام 1944 وشارك في تأسيس جماعة الفن الحديث عام 1947. درّس في كلية الإسكندرية من عام 1958 ورأسها من 1977 إلى 1979. ودرس أيضًا في مدريد من 1967 إلى 1969."
    },
    "art": {
      "en": "His huge figures almost fill the canvas. He admired the Mexican mural painters Diego Rivera and David Alfaro Siqueiros, and Mahmoud Said.",
      "ar": "تكاد شخصياته الضخمة تملأ اللوحة. وأعجب برسامي الجداريات المكسيكيين دييجو ريفيرا ودافيد ألفارو سيكيروس، وبمحمود سعيد."
    },
    "works": [
      {
        "title": "The Barber",
        "year": "1955",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Nasser and the Nationalisation of the Canal",
        "year": "1957",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Love and Peace",
        "year": "1960",
        "medium": "Acrylic on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "The Protector of Life (Le gardien de la vie)",
        "year": "1967–1968",
        "medium": "Painting, 132 × 100 cm",
        "place": "Barjeel Art Foundation, Sharjah"
      }
    ],
    "awards": [
      "National winner, Guggenheim International Award, 1956",
      "State Merit Award, Egypt, 1982",
      "State Merit Award in Fine Arts, 2000"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Museum of Fine Arts, Alexandria",
        "ar": "متحف الفنون الجميلة، الإسكندرية"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/hamed-owais/",
      "https://dafbeirut.org/en/HAMED-OWAIS",
      "https://artsandculture.google.com/asset/LAHAN4bN9ujkcA"
    ]
  },
  {
    "id": "mounir-canaan",
    "name": {
      "en": "Mounir Canaan",
      "ar": "منير كنعان"
    },
    "alsoKnownAs": [
      "Munir Canaan"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1919,
    "diedYear": 1999,
    "born": {
      "en": "1919",
      "ar": "1919"
    },
    "bornPlace": {
      "en": "",
      "ar": ""
    },
    "died": {
      "en": "1999",
      "ar": "1999"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Abstract art, collage",
      "ar": "التجريد والكولاج"
    },
    "summary": {
      "en": "Self-taught pioneer of abstract art who made pictures from paper, wood and scrap.",
      "ar": "رائد عصامي للفن التجريدي صنع لوحاته من الورق والخشب والمخلفات."
    },
    "life": {
      "en": "He worked as a press illustrator and art adviser. He changed to abstract art in the mid-1940s and made his first collage in 1953. He showed with Ramses Younan and Fouad Kamel in the group “Towards the Unknown”.",
      "ar": "عمل رسامًا صحفيًا ومستشارًا فنيًا. تحول إلى التجريد في منتصف الأربعينيات وصنع أول كولاج له عام 1953. وعرض مع رمسيس يونان وفؤاد كامل ضمن جماعة «نحو المجهول»."
    },
    "art": {
      "en": "His art was ahead of its time in Egypt. He moved from geometric painting to collage with rough, everyday materials.",
      "ar": "سبق فنه عصره في مصر. وانتقل من الرسم الهندسي إلى الكولاج بخامات يومية خشنة."
    },
    "works": [
      {
        "title": "No. 13 and an Arrow",
        "year": "",
        "medium": "Mixed media",
        "place": ""
      }
    ],
    "awards": [],
    "whereToSee": [],
    "sourcesDiffer": true,
    "sources": [
      "https://almasargallery.com/mounir-canaan/",
      "https://hemag-eg.com/article/41",
      "https://v1.sharjahart.org/sharjah-art-foundation/projects/mounir-canaan-various-works-19451992",
      "https://www.metmuseum.org/en/essays/egyptian-modern-art"
    ]
  },
  {
    "id": "tahia-halim",
    "name": {
      "en": "Tahia Halim",
      "ar": "تحية حليم"
    },
    "alsoKnownAs": [
      "Tahia Mohamed Halim"
    ],
    "role": "painter",
    "woman": true,
    "bornYear": 1919,
    "diedYear": 2003,
    "born": {
      "en": "9 September 1919",
      "ar": "9 سبتمبر 1919"
    },
    "bornPlace": {
      "en": "Sudan",
      "ar": "السودان"
    },
    "died": {
      "en": "24 May 2003",
      "ar": "24 مايو 2003"
    },
    "diedPlace": {
      "en": "Egypt",
      "ar": "مصر"
    },
    "style": {
      "en": "Expressionism, Nubia",
      "ar": "التعبيرية والنوبة"
    },
    "summary": {
      "en": "She painted Nubia, the Nile and its boats with rough, earthy colours.",
      "ar": "رسمت النوبة والنيل ومراكبه بألوان ترابية خشنة ودافئة."
    },
    "life": {
      "en": "She was born in Sudan and grew up in the royal palace in Cairo. She studied with the painter Hamed Abdallah and married him in 1945. They studied together at the Académie Julian in Paris from 1949 to 1951, then taught in a studio in central Cairo.",
      "ar": "وُلدت في السودان ونشأت في القصر الملكي بالقاهرة. تعلمت على يد الرسام حامد عبد الله وتزوجته عام 1945. ودرسا معًا في أكاديمية جوليان بباريس من 1949 إلى 1951، ثم درّسا في مرسم بوسط القاهرة."
    },
    "art": {
      "en": "She is seen as a pioneer of expressive painting in Egypt in the 1960s.",
      "ar": "تُعد من رائدات الرسم التعبيري في مصر في الستينيات."
    },
    "works": [],
    "awards": [
      "Guggenheim International Competition, 1958",
      "Gold medal in painting, Knowledge Day, Egypt, 1960",
      "State Encouragement Prize, Egypt, 1969"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Barjeel Art Foundation, Sharjah",
        "ar": "مؤسسة بارجيل للفنون، الشارقة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Tahia_Halim"
    ]
  },
  {
    "id": "zeinab-abdel-hamid",
    "name": {
      "en": "Zeinab Abdel Hamid",
      "ar": "زينب عبد الحميد"
    },
    "alsoKnownAs": [
      "Zeinab Abd al-Hamid"
    ],
    "role": "painter",
    "woman": true,
    "bornYear": 1919,
    "diedYear": 2002,
    "born": {
      "en": "27 January 1919",
      "ar": "27 يناير 1919"
    },
    "bornPlace": {
      "en": "Qalyubia",
      "ar": "القليوبية"
    },
    "died": {
      "en": "9 November 2002",
      "ar": "9 نوفمبر 2002"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Cityscapes",
      "ar": "مناظر المدينة"
    },
    "summary": {
      "en": "Painter of busy Cairo streets, full of colour and tiny details.",
      "ar": "رسامة شوارع القاهرة المزدحمة، المليئة بالألوان والتفاصيل الدقيقة."
    },
    "life": {
      "en": "She graduated in 1945 and later studied at the San Fernando academy in Madrid. She joined the Group of Modern Art in 1947 and taught art education in Cairo from 1952. Her husband was the painter Ezzeldin Hamouda.",
      "ar": "تخرجت عام 1945 ثم درست في أكاديمية سان فرناندو بمدريد. انضمت إلى جماعة الفن الحديث عام 1947، ودرّست التربية الفنية بالقاهرة من عام 1952. وكان زوجها الرسام عز الدين حمودة."
    },
    "art": {
      "en": "She worked in watercolour and oil. In 1992 she was asked to make a large mural for the Al-Ahram building.",
      "ar": "عملت بالألوان المائية والزيتية. وفي عام 1992 كُلفت برسم جدارية كبيرة لمبنى الأهرام."
    },
    "works": [
      {
        "title": "Mural for Al-Ahram",
        "year": "1992",
        "medium": "Mural",
        "place": "Al-Ahram building, Cairo"
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Al-Ahram building, Cairo",
        "ar": "مبنى الأهرام، القاهرة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Zeinab_Abd_al-Hamid",
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/hamed-owais/"
    ]
  },
  {
    "id": "hassan-heshmat",
    "name": {
      "en": "Hassan Heshmat",
      "ar": "حسن حشمت"
    },
    "alsoKnownAs": [],
    "role": "sculptor",
    "woman": false,
    "bornYear": 1920,
    "diedYear": 2006,
    "born": {
      "en": "20 January 1920",
      "ar": "20 يناير 1920"
    },
    "bornPlace": {
      "en": "Menoufia",
      "ar": "المنوفية"
    },
    "died": {
      "en": "July 2006",
      "ar": "يوليو 2006"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Ceramics, porcelain",
      "ar": "الخزف والبورسلين"
    },
    "summary": {
      "en": "The first Egyptian artist to make porcelain sculpture, so that ordinary homes could own art.",
      "ar": "أول فنان مصري يصنع منحوتات من البورسلين ليدخل الفن إلى البيوت العادية."
    },
    "life": {
      "en": "He studied ceramics and graduated in 1938. He then studied porcelain design in Selb, Germany, until 1958. He gave his house and studio in Ain Shams to the Ministry of Culture as a museum.",
      "ar": "درس الخزف وتخرج عام 1938، ثم درس تصميم البورسلين في مدينة زيلب بألمانيا حتى عام 1958. وأهدى بيته ومرسمه في عين شمس إلى وزارة الثقافة ليصبحا متحفًا."
    },
    "art": {
      "en": "His subjects are mothers, families, farmers and the ordinary Egyptian.",
      "ar": "موضوعاته الأمهات والأسرة والفلاحون وابن البلد."
    },
    "works": [
      {
        "title": "Bride of the Red Sea",
        "year": "",
        "medium": "Sculpture, 8 m high",
        "place": "Red Sea Governorate"
      },
      {
        "title": "The Victory Leap",
        "year": "",
        "medium": "Sculpture",
        "place": "6th of October Panorama, Cairo"
      },
      {
        "title": "Motherhood",
        "year": "",
        "medium": "Sculpture",
        "place": "Hassan Heshmat Museum, Cairo"
      }
    ],
    "awards": [
      "Silver and gold medals, International Ceramics Competition, Italy, 1964 and 1965",
      "First prize, church memorial competition, Belgium, 1970",
      "State Appreciation Award, Egypt"
    ],
    "whereToSee": [
      {
        "en": "Hassan Heshmat Museum, Ain Shams, Cairo",
        "ar": "متحف حسن حشمت، عين شمس، القاهرة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Hassan_Heshmat"
    ]
  },
  {
    "id": "hamed-nada",
    "name": {
      "en": "Hamed Nada",
      "ar": "حامد ندا"
    },
    "alsoKnownAs": [],
    "role": "painter",
    "woman": false,
    "bornYear": 1924,
    "diedYear": 1990,
    "born": {
      "en": "19 November 1924",
      "ar": "19 نوفمبر 1924"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "27 May 1990",
      "ar": "27 مايو 1990"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Popular surrealism",
      "ar": "السريالية الشعبية"
    },
    "summary": {
      "en": "He filled his paintings with cats, lamps, music and folk magic from old Cairo.",
      "ar": "ملأ لوحاته بالقطط والمصابيح والموسيقى والسحر الشعبي من القاهرة القديمة."
    },
    "life": {
      "en": "He grew up in the old quarters near the Citadel. His teacher Hussein Youssef Amin encouraged free expression. He graduated from the School of Fine Arts in 1951, spent a year at the Luxor Atelier and studied mural painting in Madrid. He led the painting department in Cairo from 1977.",
      "ar": "نشأ في الأحياء القديمة قرب القلعة، وشجعه أستاذه حسين يوسف أمين على التعبير الحر. تخرج في مدرسة الفنون الجميلة عام 1951، وقضى عامًا في مرسم الأقصر، ودرس رسم الجداريات في مدريد. ورأس قسم التصوير بالقاهرة من عام 1977."
    },
    "art": {
      "en": "His early pictures show poor homes and silent people. From the 1960s his figures float, dance and stretch in bright colours.",
      "ar": "تُظهر لوحاته الأولى بيوتًا فقيرة وأناسًا صامتين. ومن الستينيات صارت شخصياته تطفو وترقص وتتمدد بألوان زاهية."
    },
    "works": [
      {
        "title": "Lamp of Gloom",
        "year": "1948",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "The Possessed",
        "year": "1952",
        "medium": "Oil on board",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Swimming",
        "year": "1975",
        "medium": "Oil on board",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Singing and Dancing",
        "year": "1986",
        "medium": "Oil on board",
        "place": "Mathaf, Doha"
      },
      {
        "title": "The Fortune Teller and the Cat",
        "year": "1989",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Museum of Fine Arts, Alexandria",
        "ar": "متحف الفنون الجميلة، الإسكندرية"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/hamed-nada/",
      "https://en.wikipedia.org/wiki/Hamed_Nada",
      "https://www.barjeelartfoundation.org/artist/egypt/hamed-nada/"
    ]
  },
  {
    "id": "inji-efflatoun",
    "name": {
      "en": "Inji Efflatoun",
      "ar": "إنجي أفلاطون"
    },
    "alsoKnownAs": [
      "Inji Aflatoun"
    ],
    "role": "painter",
    "woman": true,
    "bornYear": 1924,
    "diedYear": 1989,
    "born": {
      "en": "16 April 1924",
      "ar": "16 أبريل 1924"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "17 April 1989",
      "ar": "17 أبريل 1989"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Surrealism, realism",
      "ar": "السريالية والواقعية"
    },
    "summary": {
      "en": "Painter and fighter for women’s rights who kept painting during four years in prison.",
      "ar": "رسامة ومناضلة من أجل حقوق المرأة واصلت الرسم خلال أربع سنوات في السجن."
    },
    "life": {
      "en": "Her art teacher was Kamel el-Telmissany, and at 18 she was the youngest artist in the 1942 show of the Art and Liberty group. She wrote books on women’s rights in 1948 and 1949. She was arrested for her politics in 1959 and freed in July 1963.",
      "ar": "كان كامل التلمساني أستاذها، وفي الثامنة عشرة كانت أصغر المشاركين في معرض جماعة «الفن والحرية» عام 1942. ألّفت كتبًا عن حقوق المرأة في عامي 1948 و1949. واعتُقلت عام 1959 بسبب نشاطها السياسي وأُفرج عنها في يوليو 1963."
    },
    "art": {
      "en": "In prison she painted the women around her, and later the trees and boats she could see outside. After her release, her pictures became lighter, with white spaces between quick marks of colour.",
      "ar": "رسمت في السجن النساء من حولها، ثم الأشجار والمراكب التي كانت تراها في الخارج. وبعد خروجها أصبحت لوحاتها أكثر إشراقًا، بمساحات بيضاء بين لمسات سريعة من اللون."
    },
    "works": [
      {
        "title": "Girl and Monster",
        "year": "1942",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "The Girl of Port Said",
        "year": "1957",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Prison portraits and landscapes",
        "year": "1959–1963",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "We Will Not Forget",
        "year": "",
        "medium": "Painting",
        "place": "Given to Cairo University"
      },
      {
        "title": "White Light series",
        "year": "1970s",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [
      "First prize, landscape competition, Ministry of Culture"
    ],
    "whereToSee": [
      {
        "en": "Amir Taz Palace, Cairo",
        "ar": "قصر الأمير طاز، القاهرة"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      },
      {
        "en": "Barjeel Art Foundation, Sharjah",
        "ar": "مؤسسة بارجيل للفنون، الشارقة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Inji_Aflatoun",
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/inji-efflatoun/",
      "https://www.artforum.com/events/art-and-liberty-rupture-war-and-surrealism-in-egypt-1938-1948-226841/",
      "https://artsandculture.google.com/asset/veduta-di-opere/dwFPVZCVDTwdWA"
    ]
  },
  {
    "id": "abdel-hadi-el-gazzar",
    "name": {
      "en": "Abdel Hadi El-Gazzar",
      "ar": "عبد الهادي الجزار"
    },
    "alsoKnownAs": [
      "Abdel Hadi Al Gazzar"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1925,
    "diedYear": 1966,
    "born": {
      "en": "14 March 1925",
      "ar": "14 مارس 1925"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "8 March 1966",
      "ar": "8 مارس 1966"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Popular surrealism",
      "ar": "السريالية الشعبية"
    },
    "summary": {
      "en": "He painted the dreams, fears and folk beliefs of ordinary Egyptians, and died at only 40.",
      "ar": "رسم أحلام المصريين البسطاء ومخاوفهم ومعتقداتهم الشعبية، ورحل في الأربعين من عمره."
    },
    "life": {
      "en": "He moved to Sayyida Zaynab in Cairo in 1940. He started medical studies but changed to art, and graduated in 1950. He belonged to the Contemporary Art Group and was once arrested because of the message of his work. He studied art restoration in Rome and taught in Cairo.",
      "ar": "انتقل إلى السيدة زينب بالقاهرة عام 1940. بدأ دراسة الطب ثم تحول إلى الفن وتخرج عام 1950. انتمى إلى جماعة الفن المعاصر، واعتُقل مرة بسبب رسالة أعماله. ودرس ترميم الفنون في روما ودرّس في القاهرة."
    },
    "art": {
      "en": "His early work shows magic, amulets and poor people. In the 1960s he painted machines, space and the High Dam.",
      "ar": "تصور أعماله الأولى السحر والتمائم والفقراء. وفي الستينيات رسم الآلات والفضاء والسد العالي."
    },
    "works": [
      {
        "title": "The World of Shells",
        "year": "1948",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "The Green Fool",
        "year": "1951",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "An Ear of Mud, an Ear of Paste",
        "year": "1951",
        "medium": "Oil on paper",
        "place": "Metropolitan Museum of Art, New York"
      },
      {
        "title": "The Charter",
        "year": "1962",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "The High Dam",
        "year": "1964",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [
      "Bronze medal, São Paulo Biennial, 1957",
      "First prize for The Charter, 1962",
      "State Incentive Award for The High Dam, 1964"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Metropolitan Museum of Art, New York",
        "ar": "متحف المتروبوليتان، نيويورك"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Abdel_Hadi_Al_Gazzar"
    ]
  },
  {
    "id": "gazbia-sirry",
    "name": {
      "en": "Gazbia Sirry",
      "ar": "جاذبية سري"
    },
    "alsoKnownAs": [],
    "role": "painter",
    "woman": true,
    "bornYear": 1925,
    "diedYear": 2021,
    "born": {
      "en": "11 October 1925",
      "ar": "11 أكتوبر 1925"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "10 November 2021",
      "ar": "10 نوفمبر 2021"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "From figures to abstract cities",
      "ar": "من الشخوص إلى المدن التجريدية"
    },
    "summary": {
      "en": "One of Egypt’s most famous women painters, active for almost 70 years.",
      "ar": "من أشهر الرسامات المصريات، واستمرت في الإبداع قرابة سبعين عامًا."
    },
    "life": {
      "en": "She gained her diploma in 1948 and studied in Paris, Rome and at the Slade School in London. She joined the Group of Modern Art and taught at Helwan University and the American University in Cairo. She held more than 50 solo shows.",
      "ar": "حصلت على الدبلوم عام 1948 ودرست في باريس وروما وفي مدرسة سليد بلندن. انضمت إلى جماعة الفن الحديث، ودرّست في جامعة حلوان والجامعة الأمريكية بالقاهرة. وأقامت أكثر من 50 معرضًا خاصًا."
    },
    "art": {
      "en": "She began with strong women in thick outlines and bright colours. Later she painted deserts, pyramids and crowded, abstract cities.",
      "ar": "بدأت برسم نساء قويات بخطوط سميكة وألوان زاهية. ثم رسمت الصحراء والأهرامات ومدنًا تجريدية مزدحمة."
    },
    "works": [
      {
        "title": "Oum Ratiba",
        "year": "1952",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "Oum Antar",
        "year": "1953",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "Both Wives",
        "year": "1953",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [
      "Rome Prize, 1952",
      "Honorary prize, Venice Biennale, 1956",
      "First prize for painting, Alexandria Biennale, 1963",
      "State Merit Prize, Egypt, 2000"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "National Museum of Women in the Arts, Washington, D.C.",
        "ar": "المتحف الوطني للنساء في الفنون، واشنطن"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Gazbia_Sirry",
      "https://post.moma.org/?p=4827"
    ]
  },
  {
    "id": "menhat-helmy",
    "name": {
      "en": "Menhat Helmy",
      "ar": "منحة حلمي"
    },
    "alsoKnownAs": [],
    "role": "painter",
    "woman": true,
    "bornYear": 1925,
    "diedYear": 2004,
    "born": {
      "en": "11 July 1925",
      "ar": "11 يوليو 1925"
    },
    "bornPlace": {
      "en": "Helwan, Cairo",
      "ar": "حلوان، القاهرة"
    },
    "died": {
      "en": "10 May 2004",
      "ar": "10 مايو 2004"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Etching and printmaking",
      "ar": "الحفر والطباعة الفنية"
    },
    "summary": {
      "en": "A pioneer of etching in Egypt who went from scenes of working people to pictures of space.",
      "ar": "رائدة فن الحفر في مصر، انتقلت من مشاهد العمال إلى صور الفضاء."
    },
    "life": {
      "en": "She studied art teaching in Cairo and graduated in 1949, then studied at the Slade School in London from 1953 to 1955. She taught at Helwan University. She stopped making prints in the 1980s because the chemicals harmed her lungs.",
      "ar": "درست تعليم الفن بالقاهرة وتخرجت عام 1949، ثم درست في مدرسة سليد بلندن من 1953 إلى 1955. ودرّست في جامعة حلوان. وتوقفت عن الحفر في الثمانينيات لأن المواد الكيميائية أضرت برئتيها."
    },
    "art": {
      "en": "She engraved whole scenes of daily life on zinc plates. In the 1970s she made colourful abstract prints.",
      "ar": "حفرت مشاهد كاملة من الحياة اليومية على ألواح الزنك. وفي السبعينيات أنجزت أعمالًا مطبوعة تجريدية ملونة."
    },
    "works": [
      {
        "title": "Procession to Work",
        "year": "",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "Space Exploration",
        "year": "",
        "medium": "Painting",
        "place": "Barjeel Art Foundation, Sharjah"
      },
      {
        "title": "To the Point",
        "year": "",
        "medium": "Etching",
        "place": "Cairo University"
      }
    ],
    "awards": [
      "Slade School Prize for Etching, 1955",
      "Cairo Salon Prize, 1959 and 1960",
      "Honorary prize, Ljubljana, 1961",
      "National Merit Prize for Etching, Egypt, 1981"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Barjeel Art Foundation, Sharjah",
        "ar": "مؤسسة بارجيل للفنون، الشارقة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Menhat_Helmy"
    ]
  },
  {
    "id": "salah-abdel-kerim",
    "name": {
      "en": "Salah Abdel Kerim",
      "ar": "صلاح عبد الكريم"
    },
    "alsoKnownAs": [
      "Salah Abdel Karim"
    ],
    "role": "both",
    "woman": false,
    "bornYear": 1925,
    "diedYear": 1988,
    "born": {
      "en": "5 November 1925",
      "ar": "5 نوفمبر 1925"
    },
    "bornPlace": {
      "en": "Fayoum",
      "ar": "الفيوم"
    },
    "died": {
      "en": "20 November 1988",
      "ar": "20 نوفمبر 1988"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Scrap-metal sculpture",
      "ar": "نحت الحديد الخردة"
    },
    "summary": {
      "en": "He turned nails, bolts and old machine parts into wild iron animals.",
      "ar": "حوّل المسامير وقطع الآلات القديمة إلى حيوانات حديدية مدهشة."
    },
    "life": {
      "en": "Hussein Bicar taught him when he was 13. He graduated in 1947 and studied poster and stage design in Paris and Rome from 1952. He taught at the Faculty of Fine Arts in Cairo from 1958, and later became dean and vice president of Helwan University.",
      "ar": "تعلم على يد حسين بيكار وهو في الثالثة عشرة. تخرج عام 1947 ودرس تصميم الملصقات والمسرح في باريس وروما من عام 1952. ودرّس في كلية الفنون الجميلة بالقاهرة من عام 1958، ثم أصبح عميدًا ونائبًا لرئيس جامعة حلوان."
    },
    "art": {
      "en": "He was the first Egyptian to become famous for sculpture in scrap iron. He also painted and made ceramics, mosaics, stage sets and Egypt’s pavilions at world fairs.",
      "ar": "كان أول مصري يشتهر بالنحت في الحديد الخردة. وعمل أيضًا بالرسم والخزف والفسيفساء وديكور المسرح، وصمم أجنحة مصر في المعارض العالمية."
    },
    "works": [
      {
        "title": "Fighting Cocks",
        "year": "1960",
        "medium": "Oil painting",
        "place": ""
      },
      {
        "title": "The Bull (Le taureau)",
        "year": "1959",
        "medium": "Sculpture",
        "place": ""
      },
      {
        "title": "The Fish (Le poisson)",
        "year": "1959",
        "medium": "Sculpture",
        "place": ""
      },
      {
        "title": "Cry of the Beast",
        "year": "1961",
        "medium": "Scrap metal",
        "place": ""
      },
      {
        "title": "Mosaic mural",
        "year": "",
        "medium": "Mosaic",
        "place": "Maritime Station, Alexandria"
      }
    ],
    "awards": [
      "First prize for sculpture, Alexandria Biennale, 1959",
      "Honourable mention, São Paulo Biennale, 1959 and 1963",
      "Guggenheim national section award, 1960"
    ],
    "whereToSee": [],
    "sourcesDiffer": true,
    "sources": [
      "https://www.safarkhan.com/artists/45-salah-abdel-kerim/biography/",
      "https://dafbeirut.org/en/salah-abdel-kerim",
      "https://hemag-eg.com/article/43"
    ]
  },
  {
    "id": "samir-rafi",
    "name": {
      "en": "Samir Rafi",
      "ar": "سمير رافع"
    },
    "alsoKnownAs": [
      "Samir Rafea"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1926,
    "diedYear": 2004,
    "born": {
      "en": "15 August 1926",
      "ar": "15 أغسطس 1926"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "2004",
      "ar": "2004"
    },
    "diedPlace": {
      "en": "Paris",
      "ar": "باريس"
    },
    "style": {
      "en": "Surrealism, symbolism",
      "ar": "السريالية والرمزية"
    },
    "summary": {
      "en": "He painted mothers, wolves and fish in a private, dreamlike world.",
      "ar": "رسم الأمهات والذئاب والأسماك في عالم خاص يشبه الأحلام."
    },
    "life": {
      "en": "He won a gold prize at the Cairo Salon in 1942, when he was still at school. He graduated in 1948 and went to Paris in 1954 to study art history. He worked in Algeria in the 1960s and returned to Paris in 1969.",
      "ar": "فاز بجائزة ذهبية في صالون القاهرة عام 1942 وهو ما زال تلميذًا. تخرج عام 1948 وسافر إلى باريس عام 1954 لدراسة تاريخ الفن. وعمل في الجزائر في الستينيات ثم عاد إلى باريس عام 1969."
    },
    "art": {
      "en": "His pictures ask about birth, time and human life. The woman and the wolf return again and again.",
      "ar": "تتساءل لوحاته عن الميلاد والزمن وحياة الإنسان. وتتكرر فيها المرأة والذئب."
    },
    "works": [
      {
        "title": "Coquillage (Shell)",
        "year": "1942",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "Pêcheur au poisson rouge (Fisherman with a Red Fish)",
        "year": "1958",
        "medium": "Oil and pencil on board",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Anatomie d’un escargot (Anatomy of a Snail)",
        "year": "1959",
        "medium": "Mixed media on board",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Maternité (Motherhood)",
        "year": "1988",
        "medium": "Oil on board",
        "place": "Mathaf, Doha"
      }
    ],
    "awards": [
      "Gold prize, Cairo Salon, 1942"
    ],
    "whereToSee": [
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/samir-rafi/",
      "https://www.wikipedia.org/wiki/Samir_Rafi"
    ]
  },
  {
    "id": "hassan-soliman",
    "name": {
      "en": "Hassan Soliman",
      "ar": "حسن سليمان"
    },
    "alsoKnownAs": [
      "Hassan Sulayman"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1928,
    "diedYear": 2008,
    "born": {
      "en": "September 1928",
      "ar": "سبتمبر 1928"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "18 August 2008",
      "ar": "18 أغسطس 2008"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Still life, light and shadow",
      "ar": "الطبيعة الصامتة والضوء والظل"
    },
    "summary": {
      "en": "Quiet painter of jugs, streets and light, and the writer of books that taught Egyptians how to read a picture.",
      "ar": "رسام هادئ للأواني والشوارع والضوء، وصاحب كتب علّمت المصريين كيف تُقرأ الصورة."
    },
    "life": {
      "en": "He graduated from the School of Fine Arts in 1951 and lived for two years at the Luxor Atelier. He designed theatre sets and magazines, taught art and cinema students, and helped to start the magazine Galerie 68 in 1968.",
      "ar": "تخرج في مدرسة الفنون الجميلة عام 1951 وعاش عامين في مرسم الأقصر. صمم ديكورات المسرح والمجلات، ودرّس لطلاب الفن والسينما، وشارك في تأسيس مجلة «جاليري 68» عام 1968."
    },
    "art": {
      "en": "He used few colours, mostly greys, and soft light. Most of his subjects are simple objects, faces and Cairo streets.",
      "ar": "استخدم ألوانًا قليلة أغلبها رمادية وضوءًا ناعمًا. ومعظم موضوعاته أشياء بسيطة ووجوه وشوارع القاهرة."
    },
    "works": [
      {
        "title": "Still Life",
        "year": "1952",
        "medium": "Oil on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Work in the Field",
        "year": "1962",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "The Last Supper",
        "year": "1967",
        "medium": "Oil on panel",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Little Girl",
        "year": "1993",
        "medium": "Mixed media on paper",
        "place": "Mathaf, Doha"
      }
    ],
    "awards": [
      "Prize in the state competition on rural life, 1961–1962"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/hassan-soliman/",
      "https://www.fineart.gov.eg/Eng/CV/CV.asp?IDS=162"
    ]
  },
  {
    "id": "adam-henein",
    "name": {
      "en": "Adam Henein",
      "ar": "آدم حنين"
    },
    "alsoKnownAs": [],
    "role": "both",
    "woman": false,
    "bornYear": 1929,
    "diedYear": 2020,
    "born": {
      "en": "31 March 1929",
      "ar": "31 مارس 1929"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "22 May 2020",
      "ar": "22 مايو 2020"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Modern forms, ancient stone",
      "ar": "أشكال حديثة وأحجار قديمة"
    },
    "summary": {
      "en": "Sculptor of quiet birds and boats who helped to restore the Great Sphinx.",
      "ar": "نحات الطيور والمراكب الهادئة، وشارك في ترميم تمثال أبو الهول."
    },
    "life": {
      "en": "A school visit to the Egyptian Museum when he was eight made him love sculpture. He graduated in 1953 and lived in Paris from 1971 for almost 25 years. He joined the restoration of the Great Sphinx in 1989. In 1996 he founded the International Sculpture Symposium in Aswan, where artists still carve local granite.",
      "ar": "أحب النحت بعد زيارة مدرسية إلى المتحف المصري وهو في الثامنة. تخرج عام 1953 وعاش في باريس من عام 1971 قرابة 25 عامًا. انضم إلى ترميم أبو الهول عام 1989. وفي عام 1996 أسس سمبوزيوم أسوان الدولي للنحت، حيث ما زال الفنانون ينحتون الجرانيت المحلي."
    },
    "art": {
      "en": "He reduced people, birds and boats to simple, smooth shapes in bronze, granite and clay. He also painted on papyrus.",
      "ar": "اختصر الناس والطيور والمراكب في أشكال بسيطة ناعمة من البرونز والجرانيت والطين. ورسم أيضًا على البردي."
    },
    "works": [
      {
        "title": "The Ship (Al Safina)",
        "year": "2008–2010",
        "medium": "Granite, bronze and gold leaf",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Birds",
        "year": "1977",
        "medium": "Paint on papyrus",
        "place": "Mathaf, Doha"
      },
      {
        "title": "The Train",
        "year": "1985",
        "medium": "Watercolour on papyrus",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Dynastic Bird",
        "year": "by 1965",
        "medium": "Granite",
        "place": "Al-Ahram, Cairo"
      }
    ],
    "awards": [
      "Luxor Prize, 1954–1956",
      "State Award for the Arts, Egypt, 1998",
      "Mubarak Prize, 2004"
    ],
    "whereToSee": [
      {
        "en": "Adam Henein Museum, Harraniya, Giza (opened 2014)",
        "ar": "متحف آدم حنين، الحرانية، الجيزة (افتُتح عام 2014)"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/adam-henein/",
      "https://en.wikipedia.org/wiki/Adam_Henein",
      "https://www.theartnewspaper.com/news/adam-henein-obituary"
    ]
  },
  {
    "id": "sobhy-guirguis",
    "name": {
      "en": "Sobhy Guirguis",
      "ar": "صبحي جرجس"
    },
    "alsoKnownAs": [
      "Sobhi Girgis"
    ],
    "role": "sculptor",
    "woman": false,
    "bornYear": 1929,
    "diedYear": 2013,
    "born": {
      "en": "20 December 1929",
      "ar": "20 ديسمبر 1929"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "21 January 2013",
      "ar": "21 يناير 2013"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Modern figures in metal",
      "ar": "شخصيات حديثة من المعدن"
    },
    "summary": {
      "en": "Sculptor of thin, lonely metal figures that are both funny and sad.",
      "ar": "نحات صنع من المعدن شخصيات نحيلة وحيدة تجمع بين المرح والحزن."
    },
    "life": {
      "en": "He came from a family of musicians and studied music first. He finished his sculpture diploma in Cairo in 1958 and another in Florence in 1964. The Mahmoud Khalil Museum held a large show of his work in 2007.",
      "ar": "نشأ في أسرة موسيقية ودرس الموسيقى أولًا. حصل على دبلوم النحت بالقاهرة عام 1958 ودبلوم آخر من فلورنسا عام 1964. وأقام متحف محمود خليل معرضًا كبيرًا لأعماله عام 2007."
    },
    "art": {
      "en": "He made simple figures from bronze, brass and wire, with a childlike spirit.",
      "ar": "صنع شخصيات بسيطة من البرونز والنحاس والسلك بروح طفولية."
    },
    "works": [],
    "awards": [],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://arttalks.com/?p=324",
      "https://www.fineart.gov.eg/Eng/CV/CV.asp?IDS=675",
      "https://en.wataninet.com/?p=2309"
    ]
  },
  {
    "id": "ahmed-morsi",
    "name": {
      "en": "Ahmed Morsi",
      "ar": "أحمد مرسي"
    },
    "alsoKnownAs": [
      "Ahmed Morsy"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1930,
    "diedYear": 2026,
    "born": {
      "en": "30 March 1930",
      "ar": "30 مارس 1930"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "18 November 2026",
      "ar": "18 نوفمبر 2026"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Surrealism, symbolism",
      "ar": "السريالية والرمزية"
    },
    "summary": {
      "en": "Painter and poet whose dreamlike pictures of the sea, horses and birds remember Alexandria.",
      "ar": "رسام وشاعر تستعيد لوحاته الحالمة بحر الإسكندرية والخيول والطيور."
    },
    "life": {
      "en": "He published his first poems at 19 and studied English literature in Alexandria. He taught in Baghdad, then moved to Cairo in 1957 and designed sets and costumes for the National Theatre. He helped to start the magazine Galerie 68 in 1968. He moved to New York in 1974.",
      "ar": "نشر أولى قصائده في التاسعة عشرة ودرس الأدب الإنجليزي في الإسكندرية. درّس في بغداد، ثم انتقل إلى القاهرة عام 1957 وصمم ديكورات وأزياء للمسرح القومي. وشارك في تأسيس مجلة «جاليري 68» عام 1968. وانتقل إلى نيويورك عام 1974."
    },
    "art": {
      "en": "He painted, made prints and wrote about art. In 1995 he introduced “artist’s books” to Egypt.",
      "ar": "عمل بالرسم والطباعة الفنية وكتب عن الفن. وفي عام 1995 قدّم «كتاب الفنان» إلى مصر."
    },
    "works": [
      {
        "title": "Fishermen",
        "year": "1956",
        "medium": "Oil on wood",
        "place": "Mathaf, Doha"
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/ahmed-morsi/",
      "https://en.wikipedia.org/wiki/Ahmed_Morsi",
      "https://english.ahram.org.eg/UI/Front/Inner.aspx?NewsContentID=586331",
      "https://usaartnews.com/news/ahmed-morsi-egyptian-american-painter-and-poet-dies-at-96/"
    ]
  },
  {
    "id": "mariam-abdel-aleem",
    "name": {
      "en": "Mariam Abdel-Aleem",
      "ar": "مريم عبد العليم"
    },
    "alsoKnownAs": [
      "Mariam A. Aleem"
    ],
    "role": "painter",
    "woman": true,
    "bornYear": 1930,
    "diedYear": 2010,
    "born": {
      "en": "28 December 1930",
      "ar": "28 ديسمبر 1930"
    },
    "bornPlace": {
      "en": "",
      "ar": ""
    },
    "died": {
      "en": "26 April 2010",
      "ar": "26 أبريل 2010"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Printmaking",
      "ar": "الحفر والطباعة الفنية"
    },
    "summary": {
      "en": "A leading printmaker who taught generations of students in Alexandria.",
      "ar": "من رائدات فن الحفر والطباعة، وعلّمت أجيالًا من الطلاب في الإسكندرية."
    },
    "life": {
      "en": "She graduated in Cairo in 1954 and took a master’s degree in printing in California in 1957. She taught in Alexandria from 1958, led the printmaking department and became a full professor in 1975.",
      "ar": "تخرجت في القاهرة عام 1954 ونالت الماجستير في الطباعة من كاليفورنيا عام 1957. درّست في الإسكندرية من عام 1958 ورأست قسم الحفر وأصبحت أستاذة عام 1975."
    },
    "art": {
      "en": "She made prints and designs, and showed them in Venice in 1964 and in many other countries.",
      "ar": "أنجزت أعمالًا مطبوعة وتصميمات، وعرضتها في البندقية عام 1964 وفي بلاد كثيرة."
    },
    "works": [],
    "awards": [
      "National Order for Art and Science, first degree, Egypt, 1974",
      "First prize, Norwegian print biennial, 1984"
    ],
    "whereToSee": [
      {
        "en": "Barjeel Art Foundation, Sharjah",
        "ar": "مؤسسة بارجيل للفنون، الشارقة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Mariam_A._Aleem"
    ]
  },
  {
    "id": "omar-el-nagdi",
    "name": {
      "en": "Omar El-Nagdi",
      "ar": "عمر النجدي"
    },
    "alsoKnownAs": [
      "Omar El Nagdy"
    ],
    "role": "both",
    "woman": false,
    "bornYear": 1931,
    "diedYear": 2019,
    "born": {
      "en": "28 November 1931",
      "ar": "28 نوفمبر 1931"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "22 March 2019",
      "ar": "22 مارس 2019"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Arabic letters, folk life",
      "ar": "الحروف العربية والحياة الشعبية"
    },
    "summary": {
      "en": "Painter, sculptor and television presenter who made rhythm from repeated Arabic letters.",
      "ar": "رسام ونحات ومقدم برامج صنع إيقاعًا من تكرار الحروف العربية."
    },
    "life": {
      "en": "He studied fine arts in Cairo and graduated in 1953, then studied ceramics, mosaic and printing in the Soviet Union, Italy and the Netherlands. He taught applied arts in Cairo and in Riyadh from 1982 to 1988. He made television programmes about art in the 1970s.",
      "ar": "درس الفنون الجميلة بالقاهرة وتخرج عام 1953، ثم درس الخزف والفسيفساء والطباعة في الاتحاد السوفيتي وإيطاليا وهولندا. درّس الفنون التطبيقية بالقاهرة وفي الرياض من 1982 إلى 1988. وقدم برامج تلفزيونية عن الفن في السبعينيات."
    },
    "art": {
      "en": "He began with village life and old Cairo. In the 1960s Arabic letters became his main subject. He also worked in mosaic, ceramics, print and wood.",
      "ar": "بدأ برسم حياة القرية والقاهرة القديمة. وفي الستينيات أصبحت الحروف العربية موضوعه الأهم. وعمل أيضًا بالفسيفساء والخزف والطباعة والخشب."
    },
    "works": [
      {
        "title": "The Letter Heh",
        "year": "1960",
        "medium": "Oil and pencil on masonite",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Le Centaure",
        "year": "1960",
        "medium": "Wood",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Formation",
        "year": "1965",
        "medium": "Mixed media on wood",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Al-Kaaba",
        "year": "1965",
        "medium": "Acrylic on canvas",
        "place": "Mathaf, Doha"
      }
    ],
    "awards": [
      "First prize for sculpture, Alexandria Biennale, 1965",
      "State Merit Prize for the Arts, Egypt, 2008"
    ],
    "whereToSee": [
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/omar-el-nagdi/"
    ]
  },
  {
    "id": "george-bahgoury",
    "name": {
      "en": "George Bahgoury",
      "ar": "جورج البهجوري"
    },
    "alsoKnownAs": [
      "Georges Bahgory"
    ],
    "role": "both",
    "woman": false,
    "bornYear": 1932,
    "diedYear": null,
    "born": {
      "en": "1932",
      "ar": "1932"
    },
    "bornPlace": {
      "en": "Bahgora, Upper Egypt",
      "ar": "بهجورة، صعيد مصر"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Cubism, caricature",
      "ar": "التكعيبية والكاريكاتير"
    },
    "summary": {
      "en": "Cartoonist and painter, famous for his lively portraits of the singer Oum Kalthoum.",
      "ar": "رسام كاريكاتير ومصور اشتهر بلوحاته الحية لأم كلثوم."
    },
    "life": {
      "en": "He drew political cartoons for Rose al-Youssef and Sabah al-Khair from 1953. He graduated from the Faculty of Fine Arts in 1955 and moved to Paris in the early 1970s. He opened a private museum in Cairo in 2019.",
      "ar": "رسم الكاريكاتير السياسي لمجلتي روز اليوسف وصباح الخير من عام 1953. تخرج في كلية الفنون الجميلة عام 1955 وانتقل إلى باريس في أوائل السبعينيات. وافتتح متحفًا خاصًا في القاهرة عام 2019."
    },
    "art": {
      "en": "His figures are broken into colourful cubist shapes. He also makes sculpture and has written illustrated books about his life.",
      "ar": "تتجزأ شخصياته إلى أشكال تكعيبية ملونة. وهو نحات أيضًا، وله كتب مصورة عن حياته."
    },
    "works": [
      {
        "title": "A Face from Egypt",
        "year": "1999 or earlier",
        "medium": "Painting",
        "place": ""
      },
      {
        "title": "The Little Goalkeeper",
        "year": "1987",
        "medium": "Oil on canvas",
        "place": "Dalloul Art Foundation, Beirut"
      },
      {
        "title": "Oum Kalthoum and her orchestra",
        "year": "shown 2013",
        "medium": "Painting series",
        "place": ""
      }
    ],
    "awards": [
      "Prize, Biennial of Caricature, Italy, 1978",
      "Silver medal for A Face from Egypt, Paris, 1999",
      "Grand Merit Award, Farouk Hosny Foundation, 2022"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://dafbeirut.org/en/george-bahgory",
      "https://en.wikipedia.org/wiki/George_Bahgoury",
      "https://faroukhosnyfoundation.org/grand-merit-award/george-bahgoury"
    ]
  },
  {
    "id": "helmy-el-touni",
    "name": {
      "en": "Helmy El-Touni",
      "ar": "حلمي التوني"
    },
    "alsoKnownAs": [
      "Helmi El-Touni"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1934,
    "diedYear": 2024,
    "born": {
      "en": "30 April 1934",
      "ar": "30 أبريل 1934"
    },
    "bornPlace": {
      "en": "Beni Suef",
      "ar": "بني سويف"
    },
    "died": {
      "en": "7 September 2024",
      "ar": "7 سبتمبر 2024"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Folk art, book design",
      "ar": "الفن الشعبي وتصميم الكتب"
    },
    "summary": {
      "en": "He gave Arabic books, posters and children’s stories a joyful Egyptian look.",
      "ar": "منح الكتب العربية والملصقات وقصص الأطفال روحًا مصرية مرحة."
    },
    "life": {
      "en": "He graduated in stage design from the Faculty of Fine Arts in Cairo in 1958 and worked as an illustrator at Dar El Hilal. He moved to Beirut in 1973 and later returned to Cairo.",
      "ar": "تخرج في قسم الديكور المسرحي بكلية الفنون الجميلة بالقاهرة عام 1958 وعمل رسامًا في دار الهلال. وانتقل إلى بيروت عام 1973 ثم عاد إلى القاهرة."
    },
    "art": {
      "en": "He designed famous book covers and wrote and drew children’s books. His oil paintings show women, birds, fish and flowers from folk art.",
      "ar": "صمم أغلفة كتب شهيرة، وكتب كتبًا للأطفال ورسمها. وتظهر في لوحاته الزيتية النساء والطيور والأسماك والزهور من الفن الشعبي."
    },
    "works": [
      {
        "title": "Book covers and children’s books",
        "year": "",
        "medium": "Illustration",
        "place": ""
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://english.ahram.org.eg/News/531435.aspx",
      "https://www.fineart.gov.eg/Eng/CV/CV.asp?IDS=272",
      "https://egyptianstreets.com/?p=94635"
    ]
  },
  {
    "id": "hussein-el-gebaly",
    "name": {
      "en": "Hussein El Gebaly",
      "ar": "حسين الجبالي"
    },
    "alsoKnownAs": [
      "Hussein al-Jibali"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1934,
    "diedYear": 2014,
    "born": {
      "en": "18 May 1934",
      "ar": "18 مايو 1934"
    },
    "bornPlace": {
      "en": "Giza",
      "ar": "الجيزة"
    },
    "died": {
      "en": "18 January 2014",
      "ar": "18 يناير 2014"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Graphic art",
      "ar": "فن الجرافيك"
    },
    "summary": {
      "en": "Printmaker who helped to make graphic art a major field in Egypt.",
      "ar": "فنان حفر ساهم في جعل فن الجرافيك مجالًا مهمًا في مصر."
    },
    "life": {
      "en": "He gained his diploma in Cairo in 1958 and studied lithography in Urbino, Italy, in 1967. He led the graphic arts department in Cairo and was president of the artists’ union.",
      "ar": "حصل على الدبلوم من القاهرة عام 1958 ودرس الطباعة الحجرية في أوربينو بإيطاليا عام 1967. ورأس قسم الجرافيك بالقاهرة وكان نقيبًا للفنانين التشكيليين."
    },
    "art": {
      "en": "He worked in lithography, woodcut and silk screen.",
      "ar": "عمل بالطباعة الحجرية والحفر على الخشب والشاشة الحريرية."
    },
    "works": [],
    "awards": [
      "State Encouragement Prize, Egypt, 1979",
      "Prize, Ljubljana Biennial, 1987",
      "Cairo Triennial Prize, 1993"
    ],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Hussein_El_Gebaly"
    ]
  },
  {
    "id": "farouk-hosny",
    "name": {
      "en": "Farouk Hosny",
      "ar": "فاروق حسني"
    },
    "alsoKnownAs": [
      "Farouk Hosni"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1938,
    "diedYear": null,
    "born": {
      "en": "1938",
      "ar": "1938"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Abstract art",
      "ar": "الفن التجريدي"
    },
    "summary": {
      "en": "Abstract painter who was also Egypt’s Minister of Culture from 1987 to 2011.",
      "ar": "رسام تجريدي شغل منصب وزير الثقافة في مصر من 1987 إلى 2011."
    },
    "life": {
      "en": "He graduated from the Faculty of Fine Arts in Alexandria in 1964, ran the Anfoushi culture palace and later directed the Egyptian Academy in Rome. He started his own foundation for arts and culture in 2019.",
      "ar": "تخرج في كلية الفنون الجميلة بالإسكندرية عام 1964، وأدار قصر ثقافة الأنفوشي ثم الأكاديمية المصرية في روما. وأطلق مؤسسته للثقافة والفنون عام 2019."
    },
    "art": {
      "en": "His paintings use bright colour fields and bold black strokes. The Metropolitan Museum of Art in New York showed his work with Adam Henein’s in 1999.",
      "ar": "في لوحاته مساحات من الألوان الزاهية وضربات سوداء جريئة. وعرض متحف المتروبوليتان في نيويورك أعماله مع أعمال آدم حنين عام 1999."
    },
    "works": [],
    "awards": [],
    "whereToSee": [
      {
        "en": "Farouk Hosny Foundation, Zamalek, Cairo",
        "ar": "مؤسسة فاروق حسني، الزمالك، القاهرة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://faroukhosnyfoundation.org/about/about-farouk-hosny/",
      "https://en.wikipedia.org/wiki/Farouk_Hosny",
      "https://www.metmuseum.org/met-publications/farouk-hosny-adam-henein-contemporary-egyptian-artists-and-heirs-to-an-ancient-tradition"
    ]
  },
  {
    "id": "mostafa-abdel-moity",
    "name": {
      "en": "Mostafa Abdel Moity",
      "ar": "مصطفى عبد المعطي"
    },
    "alsoKnownAs": [
      "Mustafa Abdel-Moati"
    ],
    "role": "both",
    "woman": false,
    "bornYear": 1938,
    "diedYear": null,
    "born": {
      "en": "1938",
      "ar": "1938"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Abstract shapes and space",
      "ar": "الأشكال التجريدية والفضاء"
    },
    "summary": {
      "en": "He paints bold shapes that look like planets, pyramids and spaceships.",
      "ar": "يرسم أشكالًا جريئة تشبه الكواكب والأهرامات وسفن الفضاء."
    },
    "life": {
      "en": "He graduated in Alexandria in 1962 and formed the Experimental Group with Said El-Adawi and Mahmoud Abdallah. He also studied in Madrid. He helped to start the Cairo International Biennale in 1984 and led the Egyptian Academy in Rome from 1988.",
      "ar": "تخرج في الإسكندرية عام 1962 وكوّن جماعة التجريبيين مع سعيد العدوي ومحمود عبد الله. ودرس أيضًا في مدريد. وشارك في إطلاق بينالي القاهرة الدولي عام 1984، وأدار الأكاديمية المصرية في روما من عام 1988."
    },
    "art": {
      "en": "His paintings and sculptures use strong lines, flat colour and geometry.",
      "ar": "تعتمد لوحاته ومنحوتاته على خطوط قوية وألوان مسطحة وأشكال هندسية."
    },
    "works": [],
    "awards": [
      "Nile International Award for Arts, 2021"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Institut du Monde Arabe, Paris",
        "ar": "معهد العالم العربي، باريس"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://encyclopedia.com/international/encyclopedias-almanacs-transcripts-and-maps/abdel-moati-mustafa-1938",
      "https://dubaicollection.ae/en/artist/mostafa-abdel-moity",
      "https://english.ahram.org.eg/NewsContentP/50/414851/AlAhram-Weekly/Artist-Mustafa-AbdelMoaty,-winner-of-the--Nile-Int.aspx"
    ]
  },
  {
    "id": "said-el-adawi",
    "name": {
      "en": "Said El-Adawi",
      "ar": "سعيد العدوي"
    },
    "alsoKnownAs": [
      "Saeed Al-Adawy"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1938,
    "diedYear": 1973,
    "born": {
      "en": "3 September 1938",
      "ar": "3 سبتمبر 1938"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "13 October 1973",
      "ar": "13 أكتوبر 1973"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Calligraphy, surreal figures",
      "ar": "الخط العربي والشخصيات السريالية"
    },
    "summary": {
      "en": "A brilliant draughtsman from Alexandria who died at 35 and left a small, powerful body of work.",
      "ar": "رسام موهوب من الإسكندرية رحل في الخامسة والثلاثين وترك أعمالًا قليلة وقوية."
    },
    "life": {
      "en": "He joined the first class of the Faculty of Fine Arts in Alexandria in 1957 and graduated in 1962. He started the Experimental Group with Mostafa Abdel Moity and Mahmoud Abdallah. His only solo show was in February 1973.",
      "ar": "التحق بأول دفعة في كلية الفنون الجميلة بالإسكندرية عام 1957 وتخرج عام 1962. وأسس جماعة التجريبيين مع مصطفى عبد المعطي ومحمود عبد الله. وأقام معرضه الخاص الوحيد في فبراير 1973."
    },
    "art": {
      "en": "He mixed Arabic writing, crowds and strange creatures in fine black lines.",
      "ar": "مزج الكتابة العربية والحشود والكائنات الغريبة بخطوط سوداء دقيقة."
    },
    "works": [
      {
        "title": "Untitled",
        "year": "1972",
        "medium": "Painting",
        "place": "Private collection"
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Institut du Monde Arabe, Paris",
        "ar": "معهد العالم العربي، باريس"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://www.masterworks.com/academy/artists/said-el-adawi",
      "https://almasargallery.com/said-el-adawi/",
      "https://rawi-publishing.com/articles/dreamers-and-rebles-article"
    ]
  },
  {
    "id": "rabab-nemr",
    "name": {
      "en": "Rabab Nemr",
      "ar": "رباب نمر"
    },
    "alsoKnownAs": [
      "Rebab Nemr",
      "Rabab Nimer"
    ],
    "role": "painter",
    "woman": true,
    "bornYear": 1939,
    "diedYear": 2025,
    "born": {
      "en": "31 March 1939",
      "ar": "31 مارس 1939"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "28 February 2025",
      "ar": "28 فبراير 2025"
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Ink drawing",
      "ar": "الرسم بالحبر"
    },
    "summary": {
      "en": "She drew the fishermen of Alexandria with thousands of tiny ink lines.",
      "ar": "رسمت صيادي الإسكندرية بآلاف الخطوط الدقيقة من الحبر."
    },
    "life": {
      "en": "She graduated in Alexandria in 1963 and finished her studies in Madrid in 1977. She managed the fine arts office in Alexandria.",
      "ar": "تخرجت في الإسكندرية عام 1963 وأكملت دراستها في مدريد عام 1977. وأدارت مكتب الفنون الجميلة بالإسكندرية."
    },
    "art": {
      "en": "She worked with a fine pen, first only in black and white. In 2005 she began to add soft colour. Her people have big, quiet faces.",
      "ar": "عملت بقلم دقيق، بالأبيض والأسود فقط في البداية. وفي عام 2005 بدأت تضيف ألوانًا هادئة. ولشخصياتها وجوه كبيرة ساكنة."
    },
    "works": [
      {
        "title": "Drawings of fishermen",
        "year": "",
        "medium": "Ink on paper",
        "place": ""
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Barjeel Art Foundation, Sharjah",
        "ar": "مؤسسة بارجيل للفنون، الشارقة"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://www.fineart.gov.eg/Eng/CV/print_my_cv.asp?IDS=191",
      "https://www.dailynewsegypt.com/?p=107168",
      "https://nationalgallery.org/artist/rabab-nimer/"
    ]
  },
  {
    "id": "mostafa-el-razzaz",
    "name": {
      "en": "Mostafa El-Razzaz",
      "ar": "مصطفى الرزاز"
    },
    "alsoKnownAs": [
      "Mustafa al-Razzaz"
    ],
    "role": "both",
    "woman": false,
    "bornYear": 1942,
    "diedYear": null,
    "born": {
      "en": "12 March 1942",
      "ar": "12 مارس 1942"
    },
    "bornPlace": {
      "en": "Dakahlia",
      "ar": "الدقهلية"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Folk stories, horses",
      "ar": "الحكايات الشعبية والخيول"
    },
    "summary": {
      "en": "Painter, sculptor and teacher who brings folk heroes and horses to life.",
      "ar": "رسام ونحات ومعلم يعيد أبطال الحكايات الشعبية والخيول إلى الحياة."
    },
    "life": {
      "en": "He graduated from the Institute of Art Education in 1965, where Saad El-Khadem was his teacher. He became a dean at Helwan University and was head of Egypt’s culture palaces from 1997 to 1999.",
      "ar": "تخرج في معهد التربية الفنية عام 1965، وكان سعد الخادم أستاذه. أصبح عميدًا في جامعة حلوان ورأس هيئة قصور الثقافة من 1997 إلى 1999."
    },
    "art": {
      "en": "The horse, the bird and the hero Antarah appear often in his paintings, prints and sculpture.",
      "ar": "يظهر الحصان والطائر والبطل عنترة كثيرًا في لوحاته ومطبوعاته ومنحوتاته."
    },
    "works": [
      {
        "title": "Antara and Day Dreaming",
        "year": "",
        "medium": "Exhibition of paintings",
        "place": "Picasso Gallery, Cairo"
      }
    ],
    "awards": [],
    "whereToSee": [],
    "sourcesDiffer": true,
    "sources": [
      "https://www.fineart.gov.eg/Eng/CV/cv.asp?IDS=381",
      "https://en.majalla.com/node/37461",
      "https://nationalgallery.org/artist/moustafa-razzaz/",
      "https://en.wataninet.com/?p=16728"
    ]
  },
  {
    "id": "ahmed-nawar",
    "name": {
      "en": "Ahmed Nawar",
      "ar": "أحمد نوار"
    },
    "alsoKnownAs": [
      "Ahmad Nawar"
    ],
    "role": "both",
    "woman": false,
    "bornYear": 1945,
    "diedYear": null,
    "born": {
      "en": "3 June 1945",
      "ar": "3 يونيو 1945"
    },
    "bornPlace": {
      "en": "El-Shin, Gharbia",
      "ar": "الشين، الغربية"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Graphic art, war and peace",
      "ar": "الجرافيك والحرب والسلام"
    },
    "summary": {
      "en": "Artist and former soldier who turned pieces of bombs into sculpture and later built up Egypt’s museums.",
      "ar": "فنان وجندي سابق حوّل شظايا القنابل إلى منحوتات ثم ساهم في تطوير متاحف مصر."
    },
    "life": {
      "en": "He graduated in 1967 and served on the Suez front in the War of Attrition. He studied in Madrid from 1971 to 1975. He founded the Faculty of Fine Arts in Minya in 1982 and led the museums sector from 1994 to 1999.",
      "ar": "تخرج عام 1967 وخدم على جبهة السويس في حرب الاستنزاف. ودرس في مدريد من 1971 إلى 1975. وأسس كلية الفنون الجميلة بالمنيا عام 1982، ورأس قطاع المتاحف من 1994 إلى 1999."
    },
    "art": {
      "en": "He is known for exact prints and drawings where bodies, machines and plants join together.",
      "ar": "عُرف بمطبوعات ورسوم دقيقة تلتقي فيها الأجساد والآلات والنباتات."
    },
    "works": [
      {
        "title": "Judgment Day",
        "year": "1967",
        "medium": "Panels",
        "place": ""
      },
      {
        "title": "Egypt. The Nile. The Life",
        "year": "1992",
        "medium": "Acrylic and mixed media on canvas",
        "place": "Mathaf, Doha"
      },
      {
        "title": "Tahadi 2 (Challenge)",
        "year": "2010",
        "medium": "Bronze",
        "place": "Mathaf, Doha"
      }
    ],
    "awards": [
      "State Order of Arts and Science, first class, Egypt, 1979",
      "State Merit Prize, Egypt, 2013"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/ahmed-nawar/",
      "https://www.fineart.gov.eg/Eng/CV/CV.asp?IDS=580"
    ]
  },
  {
    "id": "anna-boghiguian",
    "name": {
      "en": "Anna Boghiguian",
      "ar": "آنا بوغيغيان"
    },
    "alsoKnownAs": [
      "Anna Boghighuian"
    ],
    "role": "both",
    "woman": true,
    "bornYear": 1946,
    "diedYear": null,
    "born": {
      "en": "1946",
      "ar": "1946"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Drawing, books, installation",
      "ar": "الرسم والكتب والتجهيز في الفراغ"
    },
    "summary": {
      "en": "Cairo artist who travels, draws and turns history into rooms full of paper figures.",
      "ar": "فنانة قاهرية تسافر وترسم وتحوّل التاريخ إلى قاعات مليئة بشخصيات من الورق."
    },
    "life": {
      "en": "She comes from an Armenian family in Cairo. She studied political science at the American University in Cairo, then art and music in Montreal. She was part of the Armenian pavilion that won the Golden Lion in Venice in 2015.",
      "ar": "تنتمي إلى أسرة أرمنية في القاهرة. درست العلوم السياسية في الجامعة الأمريكية بالقاهرة ثم الفن والموسيقى في مونتريال. وشاركت في جناح أرمينيا الذي فاز بالأسد الذهبي في البندقية عام 2015."
    },
    "art": {
      "en": "She writes and paints in notebooks and makes installations about trade, poets, salt and the sea.",
      "ar": "تكتب وترسم في دفاتر، وتقيم أعمالًا في الفراغ عن التجارة والشعراء والملح والبحر."
    },
    "works": [],
    "awards": [
      "Golden Lion for best national pavilion (Armenia), Venice Biennale, 2015",
      "Wolfgang Hahn Prize, Cologne, 2024"
    ],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://ocula.com/artists/anna-boghiguian/",
      "https://www.tate.org.uk/whats-on/tate-st-ives/anna-boghiguian/anna-boghiguian",
      "https://sharjahart.org/sharjah-art-foundation/people/boghiguian-anna1"
    ]
  },
  {
    "id": "evelyn-ashamallah",
    "name": {
      "en": "Evelyn Ashamallah",
      "ar": "إيفيلين عشم الله"
    },
    "alsoKnownAs": [],
    "role": "painter",
    "woman": true,
    "bornYear": 1948,
    "diedYear": null,
    "born": {
      "en": "1948",
      "ar": "1948"
    },
    "bornPlace": {
      "en": "Desouk, Kafr El-Sheikh",
      "ar": "دسوق، كفر الشيخ"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Folk fantasy",
      "ar": "الخيال الشعبي"
    },
    "summary": {
      "en": "She paints a playful world of genies, animals and plants from childhood stories.",
      "ar": "ترسم عالمًا مرحًا من الجنيات والحيوانات والنباتات من حكايات الطفولة."
    },
    "life": {
      "en": "She graduated in Alexandria in 1973 and wrote for the magazine Rose al-Yusuf. She directed the Mohamed Naghi Museum from 1993 to 1995 and the Museum of Modern Egyptian Art from 2000 to 2002.",
      "ar": "تخرجت في الإسكندرية عام 1973 وكتبت لمجلة روز اليوسف. أدارت متحف محمد ناجي من 1993 إلى 1995 ومتحف الفن المصري الحديث من 2000 إلى 2002."
    },
    "art": {
      "en": "Her bright, surreal pictures are inspired by village tales, and by El-Gazzar and Hamed Nada.",
      "ar": "تستوحي لوحاتها السريالية الزاهية من حكايات القرية ومن الجزار وحامد ندا."
    },
    "works": [
      {
        "title": "Mother Genie",
        "year": "1987",
        "medium": "Wax on paper",
        "place": ""
      },
      {
        "title": "The King and the Servant",
        "year": "1988",
        "medium": "Acrylic on paper",
        "place": ""
      },
      {
        "title": "A Child Playing",
        "year": "1998",
        "medium": "Gouache on paper",
        "place": ""
      }
    ],
    "awards": [
      "Faust International Prize, Germany, 1992"
    ],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Evelyn_Ashamallah",
      "https://post.moma.org/?p=14655"
    ]
  },
  {
    "id": "huda-lutfi",
    "name": {
      "en": "Huda Lutfi",
      "ar": "هدى لطفي"
    },
    "alsoKnownAs": [],
    "role": "both",
    "woman": true,
    "bornYear": 1948,
    "diedYear": null,
    "born": {
      "en": "1948",
      "ar": "1948"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Collage, found objects",
      "ar": "الكولاج والأشياء المعثور عليها"
    },
    "summary": {
      "en": "Historian who became an artist and makes art from things she finds in Cairo.",
      "ar": "مؤرخة أصبحت فنانة وتصنع أعمالها من أشياء تجدها في القاهرة."
    },
    "life": {
      "en": "She gained a PhD in Islamic culture and history from McGill University in 1983 and taught at the American University in Cairo until 2010. She taught herself art.",
      "ar": "حصلت على الدكتوراه في الثقافة والتاريخ الإسلامي من جامعة ماكجيل عام 1983، ودرّست في الجامعة الأمريكية بالقاهرة حتى عام 2010. وعلّمت نفسها الفن."
    },
    "art": {
      "en": "She uses dolls, photographs, shoe moulds and old writing in collage, sculpture and video. Her work speaks about women, memory and the city.",
      "ar": "تستخدم الدمى والصور وقوالب الأحذية والكتابات القديمة في الكولاج والنحت والفيديو. وتتحدث أعمالها عن المرأة والذاكرة والمدينة."
    },
    "works": [
      {
        "title": "Found in Cairo",
        "year": "2003",
        "medium": "Exhibition",
        "place": "Townhouse Gallery, Cairo"
      },
      {
        "title": "Healing Devices",
        "year": "2021",
        "medium": "Exhibition",
        "place": "Dallas Museum of Art"
      }
    ],
    "awards": [],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Huda_Lutfi"
    ]
  },
  {
    "id": "chant-avedissian",
    "name": {
      "en": "Chant Avedissian",
      "ar": "شانت أفيديسيان"
    },
    "alsoKnownAs": [
      "Shant Avedisian"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1951,
    "diedYear": 2018,
    "born": {
      "en": "1951",
      "ar": "1951"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "24 October 2018",
      "ar": "24 أكتوبر 2018"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Stencils, popular icons",
      "ar": "الاستنسل والرموز الشعبية"
    },
    "summary": {
      "en": "He made glittering stencil portraits of Oum Kalthoum and the stars of old Egypt.",
      "ar": "صنع بالاستنسل صورًا لامعة لأم كلثوم ونجوم مصر القديمة."
    },
    "life": {
      "en": "He was born to an Armenian family and studied art in Montreal and Paris. He returned to Egypt in 1980 and worked with the architect Hassan Fathy, who taught him to love simple local materials.",
      "ar": "وُلد لأسرة أرمنية ودرس الفن في مونتريال وباريس. عاد إلى مصر عام 1980 وعمل مع المعماري حسن فتحي الذي علّمه حب الخامات المحلية البسيطة."
    },
    "art": {
      "en": "He printed on recycled cardboard with natural colours. His series Icons of the Nile joins film stars, singers, leaders and old patterns.",
      "ar": "طبع على كرتون معاد استخدامه بألوان طبيعية. وتجمع سلسلته «أيقونات النيل» نجوم السينما والمطربين والزعماء والزخارف القديمة."
    },
    "works": [
      {
        "title": "Icons of the Nile",
        "year": "1991–2010",
        "medium": "Mixed media on cardboard, 120 parts",
        "place": ""
      },
      {
        "title": "You Are Love",
        "year": "2008",
        "medium": "Stencil",
        "place": "Barjeel Art Foundation, Sharjah"
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Barjeel Art Foundation, Sharjah",
        "ar": "مؤسسة بارجيل للفنون، الشارقة"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://www.artasiapacific.com/news/obituary-chant-avedissian-1951-2018",
      "https://www.sabrinaamrani.com/the-gallery/artists/Chant-Avedissian",
      "https://www.thenationalnews.com/arts-culture/art/2022/01/11/celebrating-chant-avedissian-the-artist-who-put-egypts-golden-age-in-the-spotlight"
    ]
  },
  {
    "id": "adel-el-siwi",
    "name": {
      "en": "Adel El-Siwi",
      "ar": "عادل السيوي"
    },
    "alsoKnownAs": [
      "Adel El Siwi"
    ],
    "role": "painter",
    "woman": false,
    "bornYear": 1952,
    "diedYear": null,
    "born": {
      "en": "1952",
      "ar": "1952"
    },
    "bornPlace": {
      "en": "Beheira",
      "ar": "البحيرة"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Large faces",
      "ar": "الوجوه الكبيرة"
    },
    "summary": {
      "en": "A doctor who became a painter of tall, mysterious faces.",
      "ar": "طبيب أصبح رسامًا للوجوه الطويلة الغامضة."
    },
    "life": {
      "en": "He studied medicine at Cairo University from 1970 to 1976 and also took art classes. He lived in Milan from 1980 for about ten years. He has translated books about art into Arabic, and he showed in Venice in 2009.",
      "ar": "درس الطب في جامعة القاهرة من 1970 إلى 1976 وحضر أيضًا دروسًا في الفن. وعاش في ميلانو نحو عشر سنوات من عام 1980. وترجم كتبًا عن الفن إلى العربية، وعرض في البندقية عام 2009."
    },
    "art": {
      "en": "He paints huge faces, film stars, singers and animals.",
      "ar": "يرسم وجوهًا ضخمة ونجوم سينما ومطربين وحيوانات."
    },
    "works": [
      {
        "title": "Untitled",
        "year": "2009",
        "medium": "Painting",
        "place": "Contemporary Art Platform, Kuwait"
      }
    ],
    "awards": [],
    "whereToSee": [
      {
        "en": "Dalloul Art Foundation, Beirut",
        "ar": "مؤسسة دلول للفنون، بيروت"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://dafbeirut.org/en/adel-el-siwi",
      "https://artsandculture.google.com/asset/AAFD59DdJrx7qA",
      "https://www.masterworks.com/academy/artists/adel-el-siwi"
    ]
  },
  {
    "id": "mohamed-abla",
    "name": {
      "en": "Mohamed Abla",
      "ar": "محمد عبلة"
    },
    "alsoKnownAs": [],
    "role": "both",
    "woman": false,
    "bornYear": 1953,
    "diedYear": null,
    "born": {
      "en": "1953",
      "ar": "1953"
    },
    "bornPlace": {
      "en": "Belqas, near Mansoura",
      "ar": "بلقاس، قرب المنصورة"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Landscape, graphics",
      "ar": "المناظر الطبيعية والجرافيك"
    },
    "summary": {
      "en": "Painter who founded an art centre and the first caricature museum in the Middle East, in Fayoum.",
      "ar": "فنان أسس مركزًا للفنون وأول متحف للكاريكاتير في الشرق الأوسط في الفيوم."
    },
    "life": {
      "en": "He graduated in Alexandria in 1977 and studied graphics and sculpture in Zürich, and graphics in Austria. He lost most of his work in a studio fire in 1998. He founded the Fayoum Art Center in 2007 and the caricature museum in 2009.",
      "ar": "تخرج في الإسكندرية عام 1977، ودرس الجرافيك والنحت في زيورخ والجرافيك في النمسا. وفقد معظم أعماله في حريق بمرسمه عام 1998. وأسس مركز الفيوم للفنون عام 2007 ومتحف الكاريكاتير عام 2009."
    },
    "art": {
      "en": "He is known for abstract views of the Egyptian landscape. His sculpture Sisyphus stands in Walsrode, Germany.",
      "ar": "عُرف بلوحات تجريدية لطبيعة مصر. ويقف تمثاله «سيزيف» في مدينة فالسروده بألمانيا."
    },
    "works": [
      {
        "title": "Sisyphus",
        "year": "",
        "medium": "Sculpture",
        "place": "Walsrode, Germany"
      }
    ],
    "awards": [
      "First prize, Kuwait Biennale, 1996",
      "Grand Prix, Alexandria Biennale, 1997",
      "Goethe Medal, 2022 (he returned it in 2024)"
    ],
    "whereToSee": [
      {
        "en": "Fayoum Art Center and Caricature Museum, Tunis village, Fayoum",
        "ar": "مركز الفيوم للفنون ومتحف الكاريكاتير، قرية تونس، الفيوم"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Mohamed_Abla",
      "https://commons.wikimedia.org/wiki/File:Sisyphus,_Walsrode,_Mohamed_Abla.jpg"
    ]
  },
  {
    "id": "moataz-nasr",
    "name": {
      "en": "Moataz Nasr",
      "ar": "معتز نصر"
    },
    "alsoKnownAs": [
      "Moataz Nasreldin"
    ],
    "role": "both",
    "woman": false,
    "bornYear": 1961,
    "diedYear": null,
    "born": {
      "en": "August 1961",
      "ar": "أغسطس 1961"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Installation, video",
      "ar": "التجهيز في الفراغ والفيديو"
    },
    "summary": {
      "en": "Self-taught artist who works in painting, ceramics and video, and runs an art centre in Old Cairo.",
      "ar": "فنان علّم نفسه بنفسه، يعمل بالرسم والخزف والفيديو ويدير مركزًا للفن في مصر القديمة."
    },
    "life": {
      "en": "He studied economics, not art. He won his first prize in 1995 and became known abroad from 2001. In 2008 he founded Darb 1718, a non-profit art centre in Fustat. He represented Egypt at the Venice Biennale in 2017 with a video installation.",
      "ar": "درس الاقتصاد لا الفن. نال جائزته الأولى عام 1995 وعُرف خارج مصر من عام 2001. وفي عام 2008 أسس «درب 1718»، وهو مركز فني غير ربحي في الفسطاط. ومثّل مصر في بينالي البندقية عام 2017 بعمل فيديو."
    },
    "art": {
      "en": "His work often speaks about people, society and tradition.",
      "ar": "تتحدث أعماله كثيرًا عن الناس والمجتمع والتقاليد."
    },
    "works": [
      {
        "title": "El Shaab (The People)",
        "year": "2012",
        "medium": "Painted ceramics",
        "place": ""
      }
    ],
    "awards": [
      "Grand Prize, Cairo Biennale, 2001",
      "Biennale Prize, Dakar, 2002",
      "Grand Prize, Sharjah Biennial, 2005"
    ],
    "whereToSee": [
      {
        "en": "Darb 1718, Fustat, Cairo",
        "ar": "درب 1718، الفسطاط، القاهرة"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Moataz_Nasr"
    ]
  },
  {
    "id": "susan-hefuna",
    "name": {
      "en": "Susan Hefuna",
      "ar": "سوزان حفونة"
    },
    "alsoKnownAs": [],
    "role": "both",
    "woman": true,
    "bornYear": 1962,
    "diedYear": null,
    "born": {
      "en": "1962",
      "ar": "1962"
    },
    "bornPlace": {
      "en": "Berlin",
      "ar": "برلين"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Drawing, mashrabiya",
      "ar": "الرسم والمشربية"
    },
    "summary": {
      "en": "German-Egyptian artist who turns the old wooden mashrabiya screen into drawings and sculpture.",
      "ar": "فنانة مصرية ألمانية تحوّل المشربية الخشبية القديمة إلى رسوم ومنحوتات."
    },
    "life": {
      "en": "Her father is Egyptian and her mother German. She lived in Egypt as a child and later studied new media in Frankfurt. She showed about 300 drawings at the Venice Biennale in 2009.",
      "ar": "والدها مصري ووالدتها ألمانية. عاشت في مصر في طفولتها ثم درست الوسائط الجديدة في فرانكفورت. وعرضت نحو 300 رسم في بينالي البندقية عام 2009."
    },
    "art": {
      "en": "Her layered drawings look like city maps and window screens. She also works with photography and video.",
      "ar": "تشبه رسومها متعددة الطبقات خرائط المدن والمشربيات. وتعمل أيضًا بالتصوير الفوتوغرافي والفيديو."
    },
    "works": [
      {
        "title": "Drawings on layered tracing paper",
        "year": "2009",
        "medium": "Ink and pencil",
        "place": "Shown at the Venice Biennale"
      }
    ],
    "awards": [
      "International Award, Cairo Biennial, 1998",
      "Contemporary Drawing Prize, Guerlain Foundation, Paris, 2013"
    ],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Susan_Hefuna"
    ]
  },
  {
    "id": "ghada-amer",
    "name": {
      "en": "Ghada Amer",
      "ar": "غادة عامر"
    },
    "alsoKnownAs": [],
    "role": "both",
    "woman": true,
    "bornYear": 1963,
    "diedYear": null,
    "born": {
      "en": "22 May 1963",
      "ar": "22 مايو 1963"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Embroidery on canvas",
      "ar": "التطريز على القماش"
    },
    "summary": {
      "en": "She “paints” with needle and thread, and is one of the best-known Egyptian artists in the world.",
      "ar": "ترسم بالإبرة والخيط، وهي من أشهر الفنانين المصريين في العالم."
    },
    "life": {
      "en": "She moved to France at the age of 11 and studied painting at Villa Arson in Nice. She has lived in New York since 1996 and often works with the artist Reza Farkhondeh.",
      "ar": "انتقلت إلى فرنسا في الحادية عشرة ودرست الرسم في فيلا أرسون بمدينة نيس. وتعيش في نيويورك منذ عام 1996، وتعمل كثيرًا مع الفنان رضا فرخنده."
    },
    "art": {
      "en": "She sews on painted canvas and also makes sculpture, ceramics and gardens. Much of her work is about how women are seen.",
      "ar": "تطرّز على قماش مرسوم، وتعمل أيضًا بالنحت والخزف والحدائق. ويتناول كثير من أعمالها نظرة المجتمع إلى المرأة."
    },
    "works": [
      {
        "title": "Cinq femmes au travail",
        "year": "1991",
        "medium": "Embroidery and gel on canvas",
        "place": ""
      },
      {
        "title": "Love Park",
        "year": "1999",
        "medium": "Outdoor work",
        "place": "Santa Fe, New Mexico"
      },
      {
        "title": "Encyclopedia of Pleasure",
        "year": "2001",
        "medium": "54 boxes with gold embroidery",
        "place": ""
      },
      {
        "title": "Women I Know, Part I",
        "year": "2021",
        "medium": "Ceramics and portraits",
        "place": "Shown in Berlin"
      }
    ],
    "awards": [
      "UNESCO Prize, Venice Biennale, 1999"
    ],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Ghada_Amer"
    ]
  },
  {
    "id": "khaled-hafez",
    "name": {
      "en": "Khaled Hafez",
      "ar": "خالد حافظ"
    },
    "alsoKnownAs": [],
    "role": "painter",
    "woman": false,
    "bornYear": 1963,
    "diedYear": null,
    "born": {
      "en": "1963",
      "ar": "1963"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Painting and video",
      "ar": "الرسم والفيديو"
    },
    "summary": {
      "en": "He mixes ancient Egyptian gods with comic-book heroes and adverts.",
      "ar": "يمزج آلهة مصر القديمة بأبطال القصص المصورة والإعلانات."
    },
    "life": {
      "en": "He studied medicine and took evening classes in fine arts in Cairo. He left medicine to become an artist and later took a master’s degree in new media. He showed at the Venice Biennale in 2015.",
      "ar": "درس الطب وحضر دروسًا مسائية في الفنون الجميلة بالقاهرة. ترك الطب ليصبح فنانًا، ثم نال الماجستير في الوسائط الجديدة. وعرض في بينالي البندقية عام 2015."
    },
    "art": {
      "en": "In painting and video he asks what it means to be Egyptian today.",
      "ar": "يسأل في لوحاته وأفلامه عن معنى أن تكون مصريًا اليوم."
    },
    "works": [
      {
        "title": "Berlin Angels",
        "year": "2013",
        "medium": "",
        "place": ""
      },
      {
        "title": "Moving Forward by the Day I",
        "year": "2013",
        "medium": "",
        "place": ""
      }
    ],
    "awards": [
      "Francophonie Prize, Dakar Biennale, 2004",
      "Fondation Blachère Video Prize, Bamako, 2011"
    ],
    "whereToSee": [
      {
        "en": "Barjeel Art Foundation, Sharjah",
        "ar": "مؤسسة بارجيل للفنون، الشارقة"
      },
      {
        "en": "British Museum, London",
        "ar": "المتحف البريطاني، لندن"
      },
      {
        "en": "Dalloul Art Foundation, Beirut",
        "ar": "مؤسسة دلول للفنون، بيروت"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://dafbeirut.org/en/khaled-hafez",
      "https://noyesmuseum.org/khaled-hafez",
      "https://africabokutalent.org/directory/talent/khaled-hafez"
    ]
  },
  {
    "id": "armen-agop",
    "name": {
      "en": "Armen Agop",
      "ar": "أرمن أجوب"
    },
    "alsoKnownAs": [
      "Armen Guerboyan"
    ],
    "role": "sculptor",
    "woman": false,
    "bornYear": 1969,
    "diedYear": null,
    "born": {
      "en": "1969",
      "ar": "1969"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Black granite, simple forms",
      "ar": "الجرانيت الأسود والأشكال البسيطة"
    },
    "summary": {
      "en": "He carves smooth black granite shapes that balance on one tiny point.",
      "ar": "ينحت أشكالًا ملساء من الجرانيت الأسود تتوازن على نقطة صغيرة واحدة."
    },
    "life": {
      "en": "He comes from an Armenian family in Cairo and began art lessons at 13. He studied and taught sculpture at Helwan University. He won the Prix de Rome in 2000 and lives in Pietrasanta, Italy.",
      "ar": "ينتمي إلى أسرة أرمنية في القاهرة وبدأ دروس الفن في الثالثة عشرة. درس النحت في جامعة حلوان ودرّسه فيها. وفاز بجائزة روما عام 2000 ويعيش في بيتراسانتا بإيطاليا."
    },
    "art": {
      "en": "Some of his heavy sculptures move gently when people touch them. He also paints with tiny dots of colour.",
      "ar": "تتحرك بعض منحوتاته الثقيلة برفق عندما يلمسها الناس. ويرسم أيضًا بنقاط لونية صغيرة."
    },
    "works": [
      {
        "title": "Touch series",
        "year": "",
        "medium": "Granite",
        "place": ""
      },
      {
        "title": "Sufic series",
        "year": "",
        "medium": "Sculpture",
        "place": ""
      },
      {
        "title": "Mantra series",
        "year": "",
        "medium": "Painting",
        "place": ""
      }
    ],
    "awards": [
      "Sculpture prize, Autumn Salon, Egypt, 1998",
      "Prix de Rome, Egypt, 2000",
      "Premio Sulmona, Italy, 2013"
    ],
    "whereToSee": [
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      },
      {
        "en": "Barjeel Art Foundation, Sharjah",
        "ar": "مؤسسة بارجيل للفنون، الشارقة"
      },
      {
        "en": "Aswan Open Air Museum",
        "ar": "متحف أسوان المفتوح"
      }
    ],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Armen_Agop"
    ]
  },
  {
    "id": "wael-shawky",
    "name": {
      "en": "Wael Shawky",
      "ar": "وائل شوقي"
    },
    "alsoKnownAs": [],
    "role": "both",
    "woman": false,
    "bornYear": 1971,
    "diedYear": null,
    "born": {
      "en": "1971",
      "ar": "1971"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Film, puppets, installation",
      "ar": "الأفلام والدمى والتجهيز في الفراغ"
    },
    "summary": {
      "en": "He retells history through films with puppets and music, and represented Egypt at the 2024 Venice Biennale.",
      "ar": "يعيد رواية التاريخ بأفلام من الدمى والموسيقى، ومثّل مصر في بينالي البندقية 2024."
    },
    "life": {
      "en": "He spent part of his childhood in Mecca and studied in Alexandria and at the University of Pennsylvania. He founded MASS Alexandria, a free-form studio school for young artists, in 2010. In November 2024 he was named the first artistic director of the Fire Station in Doha.",
      "ar": "قضى جزءًا من طفولته في مكة، ودرس في الإسكندرية وفي جامعة بنسلفانيا. أسس «ماس الإسكندرية»، وهي مدرسة ومرسم حر للفنانين الشباب، عام 2010. وفي نوفمبر 2024 اختير أول مدير فني لمطافئ الدوحة."
    },
    "art": {
      "en": "His best-known work, Cabaret Crusades, tells the story of the Crusades from Arab sources, using marionettes that speak classical Arabic.",
      "ar": "أشهر أعماله «كباريه الحروب الصليبية»، ويروي قصة هذه الحروب من مصادر عربية بدمى متحركة تتحدث العربية الفصحى."
    },
    "works": [
      {
        "title": "Cabaret Crusades",
        "year": "2010–2015",
        "medium": "Three films with marionettes",
        "place": ""
      },
      {
        "title": "Al Araba Al Madfuna",
        "year": "from 2012",
        "medium": "Films",
        "place": ""
      },
      {
        "title": "Drama 1882",
        "year": "2024",
        "medium": "Film",
        "place": "Egyptian Pavilion, Venice Biennale 2024"
      }
    ],
    "awards": [
      "Grand Prize, Alexandria Biennale, 2009",
      "Abraaj Capital Art Prize, 2012",
      "Mario Merz Prize, 2015"
    ],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Wael_Shawky"
    ]
  },
  {
    "id": "amal-kenawy",
    "name": {
      "en": "Amal Kenawy",
      "ar": "آمال قناوي"
    },
    "alsoKnownAs": [
      "Amal Qenawy"
    ],
    "role": "both",
    "woman": true,
    "bornYear": 1974,
    "diedYear": 2012,
    "born": {
      "en": "2 November 1974",
      "ar": "2 نوفمبر 1974"
    },
    "bornPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "died": {
      "en": "19 August 2012",
      "ar": "19 أغسطس 2012"
    },
    "diedPlace": {
      "en": "Cairo",
      "ar": "القاهرة"
    },
    "style": {
      "en": "Performance, video",
      "ar": "الأداء والفيديو"
    },
    "summary": {
      "en": "Brave artist of dreams, video and street performance who died at only 37.",
      "ar": "فنانة جريئة قدمت الأحلام والفيديو وعروض الشارع، ورحلت في السابعة والثلاثين."
    },
    "life": {
      "en": "She studied film and then sculpture in Cairo, and made her first works with her brother, Abdel Ghany. She won a UNESCO prize at the Cairo Biennale in 1998. Her street performance Silence of the Lambs caused a strong debate in Cairo in 2009.",
      "ar": "درست السينما ثم النحت بالقاهرة وأنجزت أعمالها الأولى مع أخيها عبد الغني. ونالت جائزة اليونسكو في بينالي القاهرة عام 1998. وأثار عرضها في الشارع «صمت الحملان» جدلًا كبيرًا في القاهرة عام 2009."
    },
    "art": {
      "en": "She used wax, sewing, drawing, animation and her own body to speak about fear, power and freedom.",
      "ar": "استخدمت الشمع والخياطة والرسم والتحريك وجسدها لتتحدث عن الخوف والسلطة والحرية."
    },
    "works": [
      {
        "title": "The Room",
        "year": "2002",
        "medium": "Performance and video",
        "place": ""
      },
      {
        "title": "You Will Be Killed",
        "year": "2006",
        "medium": "Animation and paintings",
        "place": ""
      },
      {
        "title": "Silence of the Lambs",
        "year": "2009",
        "medium": "Street performance",
        "place": "Cairo"
      }
    ],
    "awards": [
      "UNESCO Grand Prize, Cairo Biennale, 1998",
      "State National Prize, Egypt, 2004",
      "Sharjah Biennial Prize, 2007",
      "Grand Prize, Cairo Biennale, 2010"
    ],
    "whereToSee": [
      {
        "en": "Sharjah Art Foundation",
        "ar": "مؤسسة الشارقة للفنون"
      },
      {
        "en": "Museum of Modern Egyptian Art, Cairo",
        "ar": "متحف الفن المصري الحديث، القاهرة"
      },
      {
        "en": "Mathaf, Doha",
        "ar": "متحف: المتحف العربي للفن الحديث، الدوحة"
      }
    ],
    "sourcesDiffer": true,
    "sources": [
      "https://mathaf.org.qa/en/encyclopedia/artists-biographies/amal-kenawy/",
      "https://www.jadaliyya.com/Details/27003/Amal-Kenawy-1974-2012",
      "https://www.huffpost.com/entry/amal-kenawy-death_b_1856591"
    ]
  },
  {
    "id": "alaa-awad",
    "name": {
      "en": "Alaa Awad",
      "ar": "علاء عوض"
    },
    "alsoKnownAs": [],
    "role": "painter",
    "woman": false,
    "bornYear": 1981,
    "diedYear": null,
    "born": {
      "en": "1981",
      "ar": "1981"
    },
    "bornPlace": {
      "en": "Egypt",
      "ar": "مصر"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Murals, neo-pharaonic",
      "ar": "الجداريات والفرعونية الجديدة"
    },
    "summary": {
      "en": "He painted ancient Egyptian figures on the walls of Mohamed Mahmoud Street in Cairo during the revolution.",
      "ar": "رسم شخصيات مصرية قديمة على جدران شارع محمد محمود في القاهرة خلال الثورة."
    },
    "life": {
      "en": "He graduated from the Faculty of Fine Arts in Luxor in 2004 and later gained a master’s degree and a PhD. He teaches mural painting in Luxor.",
      "ar": "تخرج في كلية الفنون الجميلة بالأقصر عام 2004، ثم حصل على الماجستير والدكتوراه. ويدرّس رسم الجداريات في الأقصر."
    },
    "art": {
      "en": "He uses brush and acrylic, not spray paint. Many scenes come from the temples of Luxor, such as the Ramesseum.",
      "ar": "يستخدم الفرشاة وألوان الأكريليك لا البخاخ. وكثير من مشاهده من معابد الأقصر مثل الرامسيوم."
    },
    "works": [
      {
        "title": "Murals of Mohamed Mahmoud Street",
        "year": "2011–2013",
        "medium": "Acrylic on wall",
        "place": "Cairo"
      },
      {
        "title": "Victory",
        "year": "2017",
        "medium": "Mosaic, about 6 × 4.8 m",
        "place": "South Valley University, Qena"
      }
    ],
    "awards": [],
    "whereToSee": [],
    "sourcesDiffer": false,
    "sources": [
      "https://en.wikipedia.org/wiki/Alaa_Awad"
    ]
  },
  {
    "id": "aya-tarek",
    "name": {
      "en": "Aya Tarek",
      "ar": "آية طارق"
    },
    "alsoKnownAs": [],
    "role": "painter",
    "woman": true,
    "bornYear": 1989,
    "diedYear": null,
    "born": {
      "en": "14 November 1989",
      "ar": "14 نوفمبر 1989"
    },
    "bornPlace": {
      "en": "Alexandria",
      "ar": "الإسكندرية"
    },
    "died": {
      "en": "",
      "ar": ""
    },
    "diedPlace": {
      "en": "",
      "ar": ""
    },
    "style": {
      "en": "Street art",
      "ar": "فن الشارع"
    },
    "summary": {
      "en": "Street artist who started painting the walls of Alexandria at 18.",
      "ar": "فنانة شارع بدأت الرسم على جدران الإسكندرية في الثامنة عشرة."
    },
    "life": {
      "en": "She studied oil painting at Alexandria University but found the classes too strict. She began street art in 2008 and set up a group in her grandfather’s old studio. She also appeared in the film Microphone, about young artists in Alexandria.",
      "ar": "درست الرسم الزيتي في جامعة الإسكندرية لكنها وجدت الدراسة مقيدة. بدأت فن الشارع عام 2008 وأسست مجموعة في مرسم جدها القديم. وظهرت أيضًا في فيلم «ميكروفون» عن الفنانين الشباب في الإسكندرية."
    },
    "art": {
      "en": "She works with murals, graffiti and painting.",
      "ar": "تعمل بالجداريات والجرافيتي والرسم."
    },
    "works": [
      {
        "title": "Early murals in Alexandria",
        "year": "from 2008",
        "medium": "Street art",
        "place": "Alexandria"
      }
    ],
    "awards": [
      "UNESCO-Sharjah Prize for Arab Culture, 2024"
    ],
    "whereToSee": [],
    "sourcesDiffer": true,
    "sources": [
      "https://en.wikipedia.org/wiki/Aya_Tarek"
    ]
  }
];

export function getArtistById(id: string): ArtistItem | null {
  return ARTISTS.find((artist) => artist.id === id) ?? null;
}
