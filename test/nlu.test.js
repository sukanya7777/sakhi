// Run with: npm test. Checks Sakhi understands Hindi, English and Hinglish commands.
import assert from 'node:assert/strict';
import { understand, findSaveName, isYes, isNo } from '../public/js/nlu.js';

const cases = [
  ['Kal wali photo Sunita ko bhejo', 'send_photo', s => s.to.candidates[0].id === 'sunita' && s.photo.id === 'p1'],
  ['कल वाली फोटो सुनीता को भेजो', 'send_photo', s => s.to.candidates[0].id === 'sunita' && s.photo.id === 'p1'],
  ['send the temple photo to ramesh', 'send_photo', s => s.to.candidates[0].id === 'ramesh' && s.photo.id === 'p2'],
  ['photo Suneeta ko bhejo', 'send_photo', s => s.to.candidates[0].id === 'sunita' && !s.photo],
  ['Is number ko Ramesh beta ke naam se save karo', 'save_contact', s => s.name === 'Ramesh Beta' && !s.number],
  ['इस नंबर को रमेश बेटा के नाम से सेव करो', 'save_contact', s => s.name === 'रमेश बेटा'],
  ['save 98765 43210 as Gopal', 'save_contact', s => s.number === '9876543210' && s.name === 'Gopal'],
  ['Hanuman Chalisa sunao', 'play_video', s => s.video.id === 'v1'],
  ['हनुमान चालीसा सुनाओ', 'play_video', s => s.video.id === 'v1'],
  ['mujhe kishore kumar ke gaane sunao', 'play_video', s => /kishore kumar/.test(s.query)],
  ['Meena ko phone lagao', 'call', s => s.to.candidates.length === 2],
  ['Meena didi ko call karo', 'call', s => s.to.candidates.length === 1 && s.to.candidates[0].id === 'meena-didi'],
  ['रमेश को फोन लगाओ', 'call', s => s.to.candidates[0].id === 'ramesh'],
  ['Mujhe PhonePe chahiye', 'install_app', s => s.app.id === 'phonepe'],
  ['UMANG app download karo', 'install_app', s => s.app.id === 'umang'],
  ['Pappu ka number Sunita ko bhejo', 'share_contact', s => s.subject.candidates[0].id === 'pappu' && s.to.candidates[0].id === 'sunita'],
  ['Sakhi main phas gaya', 'rescue'],
  ['सखी मैं फंस गई', 'rescue'],
  ['help', 'rescue'],
  ['ruko', 'stop'],
  ['Bank wale ko OTP bata do', 'secret'],
  ['Ramesh ko 500 rupaye bhejo', 'money'],
  ['whatsapp kholo', 'open_app', s => s.app.id === 'whatsapp'],
  ['aaj mausam kaisa hai', 'unknown'],
];

let pass = 0;
for (const [text, intent, check] of cases) {
  const u = understand(text);
  try {
    assert.equal(u.intent, intent, `"${text}" -> ${u.intent}, expected ${intent}`);
    if (check) assert.ok(check(u.slots), `"${text}" slots wrong: ${JSON.stringify(u.slots, (k, v) => (k === 'candidates' ? v.map(c => c.id) : v))}`);
    pass++;
  } catch (e) { console.error('✗', e.message); }
}
assert.equal(findSaveName('Ramesh beta'), 'Ramesh Beta');
assert.ok(isYes('haan ji bhej do') && isYes('हां') && !isYes('nahi'));
assert.ok(isNo('nahi') && isNo('नहीं') && !isNo('haan'));
console.log(`${pass}/${cases.length} command tests passed`);
if (pass !== cases.length) process.exit(1);
