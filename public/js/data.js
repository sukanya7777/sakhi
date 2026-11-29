// Sample data for the Sakhi prototype. Everything here is fictional demo data.

export const CONTACTS = [
  { id: 'sunita', name: 'Sunita', hi: 'सुनीता', rel: 'Beti', relHi: 'बेटी', phone: '9876501234', color: '#e76f51',
    aliases: ['sunita', 'suneeta', 'sunitha', 'sunitaa', 'सुनीता', 'सुनिता'] },
  { id: 'ramesh', name: 'Ramesh', hi: 'रमेश', rel: 'Beta', relHi: 'बेटा', phone: '9811122233', color: '#2a9d8f',
    aliases: ['ramesh', 'ramesh beta', 'rames', 'रमेश'] },
  { id: 'meena-didi', name: 'Meena Didi', hi: 'मीना दीदी', rel: 'Behen', relHi: 'बहन', phone: '9922003344', color: '#8e5ad7',
    aliases: ['meena', 'mina', 'मीना'], tag: ['didi', 'दीदी', 'behen', 'बहन', 'pehli', 'पहली', 'first'] },
  { id: 'meena-aunty', name: 'Meena Aunty', hi: 'मीना आंटी', rel: 'Padosan', relHi: 'पड़ोसन', phone: '9933004455', color: '#d4a017',
    aliases: ['meena', 'mina', 'मीना'], tag: ['aunty', 'auntie', 'आंटी', 'padosan', 'पड़ोसन', 'doosri', 'dusri', 'दूसरी', 'second'] },
  { id: 'pappu', name: 'Pappu', hi: 'पप्पू', rel: 'Pota', relHi: 'पोता', phone: '9700112233', color: '#e63946',
    aliases: ['pappu', 'papu', 'पप्पू', 'पप्पु'] },
  { id: 'verma', name: 'Dr. Verma', hi: 'डॉक्टर वर्मा', rel: 'Doctor', relHi: 'डॉक्टर', phone: '9810098100', color: '#457b9d',
    aliases: ['verma', 'doctor', 'dr verma', 'वर्मा', 'डॉक्टर', 'डॉक्टर साहब'] },
];

// An unknown number that called today: "is number ko save karo" refers to this.
export const RECENT_CALL = { phone: '9123456780', when: 'Aaj, 11:42 am', whenHi: 'आज, सुबह 11:42' };

export const PHOTOS = [
  { id: 'p1', title: "Pappu's birthday", hi: 'पप्पू का जन्मदिन', when: 'kal', emoji: '🎂', bg: ['#ff9a9e', '#fad0c4'],
    tags: ['birthday', 'janamdin', 'janmdin', 'जन्मदिन', 'cake', 'केक', 'pappu', 'पप्पू'] },
  { id: 'p2', title: 'Temple visit', hi: 'मंदिर दर्शन', when: 'aaj', emoji: '🛕', bg: ['#f6d365', '#fda085'],
    tags: ['mandir', 'temple', 'मंदिर', 'darshan', 'दर्शन'] },
  { id: 'p3', title: 'Family photo', hi: 'परिवार की फोटो', when: 'purani', emoji: '👨‍👩‍👧‍👦', bg: ['#a1c4fd', '#c2e9fb'],
    tags: ['family', 'parivar', 'परिवार', 'sab', 'सब'] },
  { id: 'p4', title: 'Garden flowers', hi: 'बगीचे के फूल', when: 'purani', emoji: '🌸', bg: ['#d4fc79', '#96e6a1'],
    tags: ['phool', 'flower', 'फूल', 'bagicha', 'बगीचा', 'garden'] },
  { id: 'p5', title: 'Wedding', hi: 'शादी', when: 'purani', emoji: '💐', bg: ['#fbc2eb', '#a6c1ee'],
    tags: ['shaadi', 'shadi', 'wedding', 'शादी', 'byah', 'ब्याह'] },
  { id: 'p6', title: 'Sunrise', hi: 'सूर्योदय', when: 'purani', emoji: '🌅', bg: ['#fccb90', '#d57eeb'],
    tags: ['suraj', 'sunrise', 'सूरज', 'subah', 'सुबह'] },
];

export const VIDEOS = [
  { id: 'v1', title: 'Hanuman Chalisa', hi: 'हनुमान चालीसा', q: 'Hanuman Chalisa', emoji: '🙏',
    aliases: ['hanuman', 'chalisa', 'हनुमान', 'चालीसा'] },
  { id: 'v2', title: 'Gayatri Mantra', hi: 'गायत्री मंत्र', q: 'Gayatri Mantra', emoji: '🕉️',
    aliases: ['gayatri', 'गायत्री', 'mantra', 'मंत्र'] },
  { id: 'v3', title: 'Old Hindi songs', hi: 'पुराने गाने', q: 'purane hindi gaane', emoji: '🎵',
    aliases: ['purane', 'purana', 'पुराने', 'पुराना', 'old songs'] },
  { id: 'v4', title: 'Ramayan', hi: 'रामायण', q: 'Ramayan', emoji: '🏹',
    aliases: ['ramayan', 'ramayana', 'रामायण'] },
  { id: 'v5', title: 'Aaj ki khabar', hi: 'आज की खबर', q: 'aaj ki taaza khabar hindi', emoji: '📰',
    aliases: ['khabar', 'news', 'samachar', 'खबर', 'समाचार', 'न्यूज़', 'न्यूज'] },
  { id: 'v6', title: 'Cricket highlights', hi: 'क्रिकेट', q: 'cricket highlights', emoji: '🏏',
    aliases: ['cricket', 'match', 'क्रिकेट', 'मैच'] },
];

// Real Play Store package ids, so "real phone" mode opens the genuine app page.
export const APPS = [
  { id: 'whatsapp', name: 'WhatsApp', pkg: 'com.whatsapp', emoji: '💬', color: '#25d366', aliases: ['whatsapp', 'whats app', 'व्हाट्सएप', 'व्हाट्सऐप', 'वॉट्सऐप'] },
  { id: 'phonepe', name: 'PhonePe', pkg: 'com.phonepe.app', emoji: '💜', color: '#5f259f', aliases: ['phonepe', 'phone pe', 'फोनपे', 'फ़ोनपे', 'फोन पे'], money: true },
  { id: 'gpay', name: 'Google Pay', pkg: 'com.google.android.apps.nbu.paisa.user', emoji: '💳', color: '#4285f4', aliases: ['google pay', 'gpay', 'गूगल पे'], money: true },
  { id: 'umang', name: 'UMANG', pkg: 'in.gov.umang.negd.g2c', emoji: '🇮🇳', color: '#ff9933', aliases: ['umang', 'उमंग'] },
  { id: 'digilocker', name: 'DigiLocker', pkg: 'com.digilocker.android', emoji: '🗂️', color: '#1f4e9c', aliases: ['digilocker', 'digi locker', 'डिजिलॉकर', 'डिजी लॉकर'] },
  { id: 'youtube', name: 'YouTube', pkg: 'com.google.android.youtube', emoji: '▶️', color: '#ff0000', aliases: ['youtube', 'you tube', 'यूट्यूब'] },
  { id: 'facebook', name: 'Facebook', pkg: 'com.facebook.katana', emoji: '📘', color: '#1877f2', aliases: ['facebook', 'फेसबुक'] },
  { id: 'truecaller', name: 'Truecaller', pkg: 'com.truecaller', emoji: '📞', color: '#0087ff', aliases: ['truecaller', 'true caller', 'ट्रूकॉलर'] },
];

export const HOME_APPS = [
  { id: 'phone', label: 'Phone', hi: 'फ़ोन', emoji: '📞', color: '#34a853' },
  { id: 'contacts', label: 'Contacts', hi: 'संपर्क', emoji: '👥', color: '#1a73e8' },
  { id: 'whatsapp', label: 'WhatsApp', hi: 'व्हाट्सएप', emoji: '💬', color: '#25d366' },
  { id: 'gallery', label: 'Gallery', hi: 'फ़ोटो', emoji: '🖼️', color: '#f4b400' },
  { id: 'youtube', label: 'YouTube', hi: 'यूट्यूब', emoji: '▶️', color: '#ff0000' },
  { id: 'playstore', label: 'Play Store', hi: 'प्ले स्टोर', emoji: '🛍️', color: '#00a173' },
];
