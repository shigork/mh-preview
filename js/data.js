/* All business data in one place.
   Source: merkazahlakot.co.il home page (fetched 28.12.2026), unless marked PLACEHOLDER.
   PLACEHOLDER items are not on the current site and must be confirmed with the owner. */
window.MH = {
  name: 'רשת מרכז ההחלקות',
  tagline: 'מומחים בהחלקות ושיקום השיער',
  price: 499, // "החלקה לשיער עם חומרים מובילים ובריאים לשיער במחיר של 499"
  phone: { show: '072-397-4391', tel: '0723974391' }, // the live site's tel: link points to 077-700-5610 - confirm which is right
  wa: '972508338330', // the general WhatsApp button

  // lat/lng are approximate city centres, used only to sort by distance
  branches: [
    { id: 'netanya',  city: 'נתניה',        addr: 'הנוטע 4',           wa: '972508338330', region: 'north',  lat: 32.329, lng: 34.857 },
    { id: 'holon',    city: 'חולון',        addr: 'צבי ש״ץ 74',        wa: '972508338330', region: 'center', lat: 32.011, lng: 34.774 },
    { id: 'beersheva',city: 'באר שבע',      addr: 'חיים יחיל 18',      wa: '972503133833', region: 'south',  lat: 31.252, lng: 34.791 },
    { id: 'yehud',    city: 'יהוד',         addr: 'אשכנזי 21',         wa: '972508338330', region: 'center', lat: 32.033, lng: 34.890 },
    { id: 'rehovot',  city: 'רחובות',       addr: 'דרך ירושלים 15',    wa: '972508338330', region: 'south',  lat: 31.894, lng: 34.811 },
    { id: 'rishon',   city: 'ראשון לציון',  addr: 'הרצל 59',           wa: '972508338330', region: 'center', lat: 31.964, lng: 34.804 },
    { id: 'ramla',    city: 'רמלה',         addr: 'הרצל 81',           wa: '972524144731', region: 'south',  lat: 31.929, lng: 34.866 },
    { id: 'ashdod',   city: 'אשדוד',        addr: 'עצמאות 93',         wa: '972508338330', region: 'south',  lat: 31.801, lng: 34.643 },
    { id: 'telaviv',  city: 'תל אביב',      addr: 'בוסל 2',            wa: '972508338330', region: 'center', lat: 32.085, lng: 34.781 },
    { id: 'hadera',   city: 'חדרה',         addr: 'הנשיא 68',          wa: '972508338330', region: 'north',  lat: 32.434, lng: 34.919 },
    { id: 'ashkelon', city: 'אשקלון',       addr: 'גבעון 10',          wa: '972508338330', region: 'south',  lat: 31.669, lng: 34.571 },
    { id: 'ramatgan', city: 'רמת גן',       addr: 'שדרות ירושלים 26',  wa: '972508338330', region: 'center', lat: 32.068, lng: 34.824 },
    { id: 'kfarsaba', city: 'כפר סבא',      addr: 'ויצמן 34',          wa: '972524144731', region: 'north',  lat: 32.178, lng: 34.907 },
    { id: 'petahtikva',city: 'פתח תקווה',   addr: 'פינסקר 12',         wa: '972508338330', region: 'center', lat: 32.087, lng: 34.887 },
    { id: 'kiryatata',city: 'קריית אתא',    addr: 'עצמאות 14',         wa: '972508338330', region: 'north',  lat: 32.809, lng: 35.107 },
    { id: 'jerusalem',city: 'ירושלים',      addr: 'יפה נוף 17',        wa: '972524144731', region: 'jlm',    lat: 31.773, lng: 35.198 }
  ],
  regions: [
    { id: 'all', name: 'כל הסניפים' },
    { id: 'north', name: 'צפון והשרון' },
    { id: 'center', name: 'מרכז' },
    { id: 'south', name: 'שפלה ודרום' },
    { id: 'jlm', name: 'ירושלים' }
  ],

  // PLACEHOLDER: the current site lists no opening hours. Day 0 = Sunday.
  hours: {
    0: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
    1: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
    2: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
    3: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
    4: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
    5: ['08:00', '09:00', '10:00', '11:00'],
    6: []
  },

  // verbatim excerpts from the testimonials on the current site
  reviews: [
    { name: 'שירן לוי', branch: 'ראשון לציון', text: 'אחרי שנים של ניסיונות עם כל סוגי ההחלקות, מצאתי את המקום המושלם!' },
    { name: 'מאיה בן חמו', branch: 'רמלה', text: 'תמיד חלמתי על שיער חלק בלי להתעסק עם פן כל יום וזה בדיוק מה שקיבלתי!' },
    { name: 'לירון דנינו', branch: 'תל אביב', text: 'וואו! ההחלקה יצאה מעבר לציפיות שלי...' },
    { name: 'דניאל מזרחי', branch: 'רחובות', text: 'השירות היה מקצועי, האווירה נעימה, והתוצאה מדהימה!' },
    { name: 'דניאל רז', branch: 'תל אביב', text: 'אחרי שנים של ניסיונות עם החלקות שונות, סוף סוף מצאתי מקום שמבין בדיוק...' },
    { name: 'שיר כהן', branch: 'רחובות', text: 'אני לא מאמינה כמה ההחלקה הזאת שינתה לי את השיער.' }
  ]
};
