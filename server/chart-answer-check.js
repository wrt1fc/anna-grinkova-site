import { SIGN_PREPOSITIONAL } from './anna-method.js';
import { QUALITIES, HOUSE_THEMES } from './relationship-context.js';
import { POINT_NAMES } from './astro-chart.js';
import {applicationClarification, asksForMeaning, isElaborationFollowUp, isExampleFollowUp, isNatalOverview, isSimplificationRequest, wantsNoAstroTerms} from './chat-topics.js';

const FORMS = { sun: 'Солнц[еауем]+', moon: 'Лун(?:а|ы|е|у|ой)', mercury: 'Меркури[йяюем]+', venus: 'Венер(?:а|ы|е|у|ой)',
  mars: 'Марс(?:а|у|ом|е)?', jupiter: 'Юпитер(?:а|у|ом|е)?', saturn: 'Сатурн(?:а|у|ом|е)?', uranus: 'Уран(?:а|у|ом|е)?',
  neptune: 'Нептун(?:а|у|ом|е)?', pluto: 'Плутон(?:а|у|ом|е)?', node: 'Северн\\p{L}*\\s+узл\\p{L}*', lilith: 'Лилит\\p{L}*',
  asc: '(?:Асцендент(?:а|у|ом|е)?|ASC|АСЦ)', mc: '(?:MC|МС)' };
const PLANET = `(?:${Object.values(FORMS).join('|')})`;
export function namedChartPoints(text) {
  return Object.keys(FORMS).filter(key=>new RegExp(`(?<!\\p{L})(?:${FORMS[key]})(?!\\p{L})`,'iu').test(text));
}
const keyFor = (text) => Object.keys(FORMS).find((key) => new RegExp(`^(?:${FORMS[key]})$`, 'iu').test(text));
const signFor = (text) => Object.entries(SIGN_PREPOSITIONAL).find(([base, form]) => base.toLowerCase() === text.toLowerCase() || form.toLowerCase() === text.toLowerCase())?.[0];
const SIGN = `(?:${[...new Set([...Object.keys(SIGN_PREPOSITIONAL), ...Object.values(SIGN_PREPOSITIONAL)])].sort((a,b)=>b.length-a.length).join('|')})`;
const SOLAR_GENITIVE = {Овен:'Овна',Телец:'Тельца',Близнецы:'Близнецов',Рак:'Рака',Лев:'Льва',Дева:'Девы',Весы:'Весов',Скорпион:'Скорпиона',Стрелец:'Стрельца',Козерог:'Козерога',Водолей:'Водолея',Рыбы:'Рыб'};
const SOLAR_SIGN = `(?:${[...Object.keys(SOLAR_GENITIVE), ...Object.values(SOLAR_GENITIVE)].sort((a,b)=>b.length-a.length).join('|')})`;

function wrongOwnerSolarSign(answer, expected, uncertain=false) {
  if (!expected) return false;
  answer = answer.replace(/‘[^’]*’|'[^'\n]*'/gu, ' ');
  const claims = new RegExp(`(?<!\\p{L})(?:(?:ты|вы)\\s+родил(?:ась|ся|ись)\\s+под\\s+знаком|(?:твой|ваш|у тебя|у вас)\\s+(?:солнечный\\s+знак|знак\\s+зодиака)\\s*[—–:-]?|(?:ты|вы)\\s*[—–:-]?)\\s*(${SOLAR_SIGN})(?!\\p{L})`, 'giu');
  for (const match of answer.matchAll(claims)) {
    const start = Math.max(...['.','!','?',';','\n'].map(separator => answer.lastIndexOf(separator,match.index - 1))) + 1;
    const before = answer.slice(start,match.index);
    const after = answer.slice(match.index + match[0].length);
    if (/^\s+по\s+(?:асцендент\p{L}*|Лун\p{L}*)/iu.test(after)) continue;
    // A conditional, a question or a rejected/reported claim is not a fact about
    // this chart's owner. Subjectless and third-person phrases never match.
    if (/(?<!\p{L})(?:если|когда бы|допустим|предположим|возможно|неверно|неправда|не факт|не означает|не значит|сказал\p{L}*|говорил\p{L}*)(?!\p{L})/iu.test(before)
      || /(?:нельзя|нет оснований|не следует|не стоит)\s+(?:уверенно\s+)?(?:утверждать|считать|говорить|думать)[^.!?;\n]{0,40}$/iu.test(before)
      || /(?<!\p{L})не\s*$/iu.test(before)
      || /^[^.!?;\n]*\?/u.test(after)
      || /^[^.!?;\n]*?(?<!\p{L})если(?!\p{L})/iu.test(after)) continue;
    if (uncertain || ![expected,SOLAR_GENITIVE[expected]].filter(Boolean).some(sign => sign.toLowerCase() === match[1].toLowerCase())) return true;
  }
  return false;
}
const ORDINALS = { первом:1, втором:2, третьем:3, четвертом:4, четвёртом:4, пятом:5, шестом:6, седьмом:7, восьмом:8, девятом:9, десятом:10, одиннадцатом:11, двенадцатом:12 };
const HOUSE_GENITIVES = {первого:1,второго:2,третьего:3,четвертого:4,четвёртого:4,пятого:5,шестого:6,седьмого:7,восьмого:8,девятого:9,десятого:10,одиннадцатого:11,двенадцатого:12};
// Singular masculine forms cover house subjects and transitions as well as
// genitive ruler labels: «седьмой дом», «к седьмому дому», «седьмым домом».
const HOUSE_OTHER_CASES = [
  ['первый','первому','первым'], ['второй','второму','вторым'], ['третий','третьему','третьим'],
  ['четвертый','четвертому','четвертым','четвёртый','четвёртому','четвёртым'],
  ['пятый','пятому','пятым'], ['шестой','шестому','шестым'], ['седьмой','седьмому','седьмым'],
  ['восьмой','восьмому','восьмым'], ['девятый','девятому','девятым'], ['десятый','десятому','десятым'],
  ['одиннадцатый','одиннадцатому','одиннадцатым'], ['двенадцатый','двенадцатому','двенадцатым'],
];
const HOUSE_FORMS = {...ORDINALS,...HOUSE_GENITIVES,...Object.fromEntries(HOUSE_OTHER_CASES.flatMap((forms,i)=>forms.map(form=>[form,i+1])))};
const RULER_HOUSE = `(?:\\d{1,2}(?:-?(?:го|й|м|ом|х))?|${Object.keys(HOUSE_FORMS).join('|')})`;
const houseNumber = text => HOUSE_FORMS[text.toLowerCase()] ?? parseInt(text,10);
const HOUSE = `(?:\\d{1,2}(?:-?(?:м|ом))?|${Object.keys(ORDINALS).join('|')})`;
const ASPECT = '(?:соедин[её]н[а-яё]*|соединени[а-яё]*|трин[а-яё]*|тригон[а-яё]*|квадрат[а-яё]*|секстил[а-яё]*|оппозици[а-яё]*)';
const aspectFor = (text) => /соедин/iu.test(text)?'conjunction':/квадрат/iu.test(text)?'square':/секстил/iu.test(text)?'sextile':/оппозици/iu.test(text)?'opposition':'trine';

// A hypothesis may qualify a placement ("возможно, в твоей карте Венера…")
// or just its interpretation ("возможно, тебе поможет аспект…"). In the latter
// case the placement/aspect is still being asserted as evidence.
const hypothesisLead = '(?:если(?:\\s+бы)?|допустим|предположим|возможно|неверно|неправда|не\\s+факт|(?:нельзя|нет оснований|не следует|не стоит)\\s+(?:уверенно\\s+)?(?:утверждать|считать|говорить))';
const chartLead = '(?:(?:в|на|по)\\s+(?:(?:твоей|вашей|его|е[её]|этой|такой|натальной|выбранной|нашем|этом|таком)\\s+){0,2}(?:карте|примере|расч[её]ту)|у\\s+(?:тебя|вас|него|не[её])|есть|действительно|именно)';
const hypotheticalFactPrefix = new RegExp(`(?<!\\p{L})${hypothesisLead}(?!\\p{L})\\s*[,—–:]?\\s*(?:что\\s+)?(?:${chartLead}\\s+)*(?:(?:со)?управитель\\s+(?:${RULER_HOUSE}|денежного)\\s+дома\\s*[,—–:-]\\s*)?(?:${PLANET}\\s*(?:,|и)\\s*)*$`,'iu');
const hypotheticalFinding = /(?<!\p{L})если(?:\s+бы)?\s+[^,;.!?\n]{0,100}(?:выяснилось|выяснится|окажется|оказалось|предположить|допустить),?\s+что\s*$/iu;

// Only asserted facts count. Preserve separators while removing quoted examples and
// direct negated assertions, so unrelated negation cannot hide an incorrect fact.
export function assertedNatalText(answer) {
  return String(answer)
    .replace(/«[^»]*»|“[^”]*”|"[^"\n]*"/gu, ' ')
    .replace(new RegExp(`(${PLANET})\\s+(?:(?:у тебя|у вас)\\s+)?не\\s+(?:(?:стоит|находится|расположен\\p{L}*)\\s+)?(?:в|во)\\s+(?:${SIGN}\\s*)?(?:${HOUSE}\\s+доме)?`, 'giu'), ' ')
    .replace(/(?:другой|второй)\s+управитель\s+не\s+(?:нужен|указан|рассчитан)/giu, ' ');
}

// Conservative checks of explicit natal claims, not of every possible Russian paraphrase.
export function wrongCalculatedClaim(answer, chart) {
  const facts = chart?.calculated;
  if (!facts || chart.partner) return false; // A comparison needs subject-aware parsing; don't mix the two owners.
  answer = assertedNatalText(answer);
  const uncertain=new Set([...(chart.uncertainPositions??[]),...(chart.solarSignUncertain?['sun']:[])]);
  if (wrongOwnerSolarSign(answer, facts.positions?.sun?.sign,uncertain.has('sun'))) return true;
  const timed = (index) => {
    const start=Math.max(answer.lastIndexOf('.',index),answer.lastIndexOf('!',index),answer.lastIndexOf('?',index),answer.lastIndexOf('\n',index))+1;
    const end=answer.slice(index).search(/[.!?\n]/u);
    return /транзит|дирекц|прогресс/iu.test(answer.slice(start,end<0?undefined:index+end));
  };
  const point = (name) => { const key=keyFor(name); return facts.positions[key] ?? facts.angles?.[key]; };
  const wrongSign=(name,sign)=>uncertain.has(keyFor(name))||point(name)?.sign!==signFor(sign);
  const planetList = `${PLANET}(?:\\s*(?:,|и)\\s*${PLANET}){1,11}`;
  const signList = `${SIGN}(?:\\s*(?:,|и)\\s*${SIGN}){0,11}`;
  const unassertedGroup = m => {
    const before=answer.slice(0,m.index).split(/[.!?;\n]/u).at(-1);
    const after=answer.slice(m.index+m[0].length);
    return hypotheticalFactPrefix.test(before)||hypotheticalFinding.test(before)
      || /^\s+не\s+(?:стоят|находятся|собраны)(?!\p{L})/iu.test(after);
  };
  const grouped = new RegExp(`(${planetList})\\s*[,—–:]?\\s+(?:(?:стоят|находятся|собраны)\\s+)?(?:в|во)\\s+(${signList})(?:\\s+(?:и\\s+)?(?:в|во)\\s+(${HOUSE})\\s+доме)?`, 'giu');
  const groupedSpans=[];
  for (const m of answer.matchAll(grouped)) {
    if (timed(m.index) || unassertedGroup(m)) continue;
    groupedSpans.push([m.index,m.index+m[0].length]);
    const signs = [...m[2].matchAll(new RegExp(SIGN,'giu'))].map(value=>signFor(value[0]));
    for (const name of m[1].matchAll(new RegExp(PLANET,'giu'))) {
      const p=point(name[0]);
      if (uncertain.has(keyFor(name[0]))||!signs.includes(p?.sign) || (m[3] && p?.house!==houseNumber(m[3]))) return true;
    }
  }
  const houseGroup = new RegExp(`(?:в|во)\\s+(${HOUSE})\\s+доме\\s*(?:[—–:-]\\s*)?(?:(?:стоят|находятся|собраны)\\s+)?(${planetList})`, 'giu');
  for (const m of answer.matchAll(houseGroup)) if (!timed(m.index) && !unassertedGroup(m)) {
    for (const name of m[2].matchAll(new RegExp(PLANET,'giu'))) if (point(name[0])?.house!==houseNumber(m[1])) return true;
  }
  // The model often inserts a ruler label or uses the planet as an apposition.
  // Only accept that bounded label between a planet and its own position.
  const location = `(?:\\s*,\\s*(?:со)?управитель\\s+(?:${RULER_HOUSE}|денежного)\\s+дома)?\\s*(?:[,—–:-]\\s*)?(?:(?:стоит|стоят|находится|находятся|расположен[аоы]?)\\s+)?(?:в|во)\\s+`;
  const subject = `(?<!\\p{L})(${PLANET})(?!\\p{L})(?: и (${PLANET}))?(?: у тебя)?`;
  const claimSign = new RegExp(`${subject}${location}(${SIGN})(?!\\p{L})`, 'giu');
  for (const m of answer.matchAll(claimSign)) if (!timed(m.index) && !unassertedGroup(m) && !groupedSpans.some(([start,end])=>m.index>=start&&m.index<end)) for (const name of [m[1],m[2]].filter(Boolean)) if (wrongSign(name,m[3])) return true;
  const signLabel=new RegExp(`знак\\p{L}*\\s+(${PLANET})\\s*(?:у тебя\\s*)?(?:[—–:]\\s*)?(${SIGN})(?!\\p{L})`,'giu');
  for(const m of answer.matchAll(signLabel))if(!timed(m.index)&&!unassertedGroup(m)&&wrongSign(m[1],m[2]))return true;
  const sharedHouse=new RegExp(`(${planetList})\\s*[,—–:]?\\s+(?:(?:оба\\s+)?(?:стоят|находятся|расположены)\\s+)?(?:в\\s+соединении\\s+)?(?:в|во)\\s+(${HOUSE})\\s+доме`,'giu');
  for(const m of answer.matchAll(sharedHouse))if(!timed(m.index)&&!unassertedGroup(m))for(const name of m[1].matchAll(new RegExp(PLANET,'giu')))if(point(name[0])?.house!==houseNumber(m[2]))return true;
  const claimHouse = new RegExp(`${subject}${location}(?:${SIGN}\\s*,?\\s+(?:в|во)\\s+)?(${HOUSE})\\s+доме`, 'giu');
  for (const m of answer.matchAll(claimHouse)) if (!timed(m.index) && !unassertedGroup(m)) for (const name of [m[1],m[2]].filter(Boolean)) if (point(name)?.house !== houseNumber(m[3])) return true;
  // Keep the named subject across a short description, but never cross another
  // named point: «Марс в ... соединён с ним и стоит во 2 доме».
  const sameSubject = `(?:(?!(?<!\\p{L})${PLANET}(?!\\p{L})|,\\s*(?:а|но|однако)(?!\\p{L})|(?<!\\p{L})управител)[^.!?;\\n]){0,100}?`;
  const delayedHouse = new RegExp(`(?<!\\p{L})(${PLANET})\\s+(?:в|во)\\s+${SIGN}(?!\\p{L})${sameSubject}(?:,\\s*|\\s+и\\s+)(?:стоит|находится|расположен[ао]?)\\s+(?:в|во)\\s+(${HOUSE})\\s+доме`,'giu');
  for(const m of answer.matchAll(delayedHouse))if(!timed(m.index)&&!unassertedGroup(m)&&point(m[1])?.house!==houseNumber(m[2]))return true;
  const locatedRulers = new RegExp(`(?:в|во)\\s+(${HOUSE})\\s+доме\\s+(?:(?:стоят|находятся)\\s+)?управители\\s+(?:дома\\s+${RULER_HOUSE}|${RULER_HOUSE}\\s+дома)\\s*[—–:-]?\\s*(${planetList})`,'giu');
  for(const m of answer.matchAll(locatedRulers)){
    const before=answer.slice(0,m.index).split(/[.!?;\n]/u).at(-1);
    if(timed(m.index)||unassertedGroup(m)||/(?<!\p{L})не\s*$/iu.test(before))continue;
    for(const name of m[2].matchAll(new RegExp(PLANET,'giu')))if(point(name[0])?.house!==houseNumber(m[1]))return true;
  }
  const checkAspect = (a,b,aspect) => facts.aspects?.some(f=> (!aspect||f.aspect===aspectFor(aspect))
    && ((f.first===keyFor(a)&&f.second===keyFor(b))||(f.first===keyFor(b)&&f.second===keyFor(a))));
  const genericAspect = 'аспект(?:а|е|ом|ы)?';
  for (const pattern of [
    `${genericAspect}\\s+(?:между\\s+)?(${PLANET})\\s+(?:и|к|с)\\s+(${PLANET})`,
    `(${PLANET})\\s+(?:стоит\\s+)?в\\s+аспекте\\s+(?:с|к)\\s+(${PLANET})`,
    `между\\s+(${PLANET})\\s+и\\s+(${PLANET})\\s+(?:есть\\s+)?${genericAspect}`,
  ]) {
    for (const m of answer.matchAll(new RegExp(`(?<!\\p{L})${pattern}(?!\\p{L})`,'giu'))) {
      const before=answer.slice(0,m.index).split(/[.!?;\n]/u).at(-1);
      const after=answer.slice(m.index+m[0].length).split(/[.!?;\n]/u)[0];
      if (timed(m.index)||unassertedGroup(m)||/(?:нет|без|есть\s+ли|не\s+вижу|нет\s+такого|отсутствует|не\s+подтвержд[её]н|не\s+факт,\s*что)\s*$/iu.test(before)
        || /^\s*(?:отсутствует|нет|не\s+(?:обнаружен|подтвержд[её]н|рассчитан|найден))/iu.test(after)
        || /^[^.!?;\n]*\?/u.test(answer.slice(m.index+m[0].length))) continue;
      if (!checkAspect(m[1],m[2])) return true;
    }
  }
  const consumed=[];
  const compound = new RegExp(`(${ASPECT}) (${PLANET}) и (${PLANET}) к (${PLANET})`, 'giu');
  for (const m of answer.matchAll(compound)) { if(!timed(m.index)&&!unassertedGroup(m)&&(!checkAspect(m[2],m[4],m[1])||!checkAspect(m[3],m[4],m[1])))return true;consumed.push([m.index,m.index+m[0].length]); }
  for (const re of [
    new RegExp(`(${ASPECT}) (${PLANET}) (?:и|к|с|—) (${PLANET})`, 'giu'),
    new RegExp(`(${PLANET}) и (${PLANET}) (?:у тебя )?(${ASPECT})`, 'giu'),
    new RegExp(`(${PLANET}) (?:у тебя )?(?:в )?(${ASPECT}) (?:к|с) (${PLANET})`, 'giu'),
  ]) {
    for(const m of answer.matchAll(re)) {
      if(timed(m.index)||unassertedGroup(m)||consumed.some(([a,b])=>m.index>=a&&m.index<b))continue;
      const at= m[1].match(new RegExp(`^${ASPECT}$`,'iu'))?0: m[2].match(new RegExp(`^${ASPECT}$`,'iu'))?1:2;
      const values=m.slice(1);const aspect=values.splice(at,1)[0];if(!checkAspect(values[0],values[1],aspect))return true;
    }
  }
  // Ruler claims are checked against the calculated table for all twelve houses, not only the 2nd and 7th.
  const rulerFacts = facts.houseRulers;
  if (Array.isArray(rulerFacts)) {
    // This parser is intentionally bounded to named ruler assertions. House
    // positions in the intervening explanation are not new ruler declarations.
    const rulerAnswer = answer.replace(/‘[^’]*’|'[^'\n]*'/gu, quoted => quoted.replace(/[^\r\n]/g,' ')).replace(/[^.!?;\n]+/gu, sentence => {
      // Framing «если говорить о личности» does not make the preceding ruler
      // assertion hypothetical; a real «если бы куспид...» still does.
      const assertion = sentence.replace(/(?<!\p{L})если\s+(?:говорить|смотреть|сказать\s+проще)(?!\p{L})/giu,' ');
      return /(?<!\p{L})(?:если|допустим|предположим|неверно|неправда|не факт)(?!\p{L})|(?:не|нельзя)\s+(?:считать|утверждать|говорить)|(?<!\p{L})не\s+управител/iu.test(assertion) ? sentence.replace(/[^\r\n]/g,' ') : sentence;
    });
    // A collective placement asserts the house of every ruler. Do not apply
    // this to named lists where each planet has its own separate placement.
    const collective = new RegExp(`управители\\s+(${RULER_HOUSE})\\s+дома\\s+(?:у тебя\\s+)?(?:стоят|находятся|расположены)\\s+(?:в|во)\\s+(${HOUSE})\\s+доме`,'giu');
    for (const m of rulerAnswer.matchAll(collective)) {
      if (timed(m.index)) continue;
      const entry=rulerFacts.find(item=>item.house===houseNumber(m[1]));
      if(entry&&entry.rulers.some(ruler=>ruler.house!==houseNumber(m[2]))) return true;
    }
    const rulerName = new RegExp(`управител\\p{L}*\\s+(${RULER_HOUSE})\\s*дома\\s*(?:—|–|-|:|,)?\\s*(?:это\\s+)?(${PLANET})(?:\\s*(?:,|и)\\s*(${PLANET}))?`, 'giu');
    for (const m of rulerAnswer.matchAll(rulerName)) {
      const entry = rulerFacts.find((item) => item.house === houseNumber(m[1]));
      if (entry && [m[2],m[3]].filter(Boolean).some(name => !entry.rulers.some(ruler => ruler.planet === keyFor(name)))) return true;
    }
    const moneyRulerName = new RegExp(`управител\\p{L}*\\s+денежного\\s+дома\\s*(?:—|–|-|:|,)?\\s*(${PLANET})`, 'giu');
    for (const m of rulerAnswer.matchAll(moneyRulerName)) {
      const entry = rulerFacts.find(item => item.house === 2);
      if (entry && !entry.rulers.some(ruler => ruler.planet === keyFor(m[1]))) return true;
    }
    const rulerPlace = new RegExp(`управител\\p{L}*\\s+(${RULER_HOUSE})\\s*дома[^.!?\\n]{0,80}?(?:^|\\s|[,;—–-])в\\s+(${RULER_HOUSE})\\s+доме`,'giu');
    for (const m of rulerAnswer.matchAll(rulerPlace)) {
      const entry = rulerFacts.find((item) => item.house === houseNumber(m[1]));
      if (entry && !entry.rulers.some((ruler) => ruler.house === houseNumber(m[2]))) return true;
    }
    // Claims without a house number («В 11 доме у тебя Лев. Его управители Солнце и Плутон.») are attributed
    // to the house last mentioned in the answer before the claim; without any house mention they cannot be checked.
    // A cusp followed by its own named ruler establishes the same discourse topic
    // as «управитель второго дома». The ruler's placement is not a topic switch.
    const cuspDeclarations=[...rulerAnswer.matchAll(new RegExp(`(?:куспид\\p{L}*|начало)\\s+(${RULER_HOUSE})\\s+дома([^.!?;\\n]{0,90}?)(?<!\\p{L})(?:его|её|ее)\\s+управител\\p{L}*\\s*(?:[—–,:-]\\s*)?(${PLANET})`,'giu'))]
      .filter(m=>!new RegExp(PLANET,'iu').test(m[2])&&!new RegExp(`${RULER_HOUSE}\\s+дом`,'iu').test(m[2]));
    const implicit = new RegExp(`(?:(второй|третий|четвёртый|четвертый|другой|ещ[её] один)\\s+)?управител\\p{L}*(?:\\s+(?:его|её|этого дома|этой темы|дома))?\\s*(?:—|–|-|:|,)?\\s*(?:это\\s+)?(${PLANET})(?:\\s*(?:,|и)\\s*(${PLANET}))?`, 'giu');
    for (const m of rulerAnswer.matchAll(implicit)) {
      if (new RegExp(`^управител\\p{L}*\\s+\\d`, 'iu').test(m[0])) continue; // explicit claims are checked above
      const before = rulerAnswer.slice(Math.max(0, m.index - 2000), m.index);
      // «Управитель Нептуна — Юпитер» describes a planet's dispositor,
      // not another ruler of the previously discussed house.
      if (new RegExp(`^управител\\p{L}*\\s+${PLANET}\\s*[,—–:-]\\s*${PLANET}`,'iu').test(rulerAnswer.slice(m.index))) continue;
      const declared = [...before.matchAll(new RegExp(`управител\\p{L}*\\s+(${RULER_HOUSE}|денежного)\\s+дома`,'giu'))].at(-1);
      const cusp=cuspDeclarations.filter(c=>c.index+c[0].length<=m.index).at(-1);
      const cuspOffset=cusp?cusp.index-Math.max(0,m.index-2000):-1;
      const declaration=cusp&&cuspOffset>=0&&(!declared||cuspOffset>declared.index)?{index:cuspOffset,text:cusp[0],house:houseNumber(cusp[1]),cusp:true}
        :declared?{index:declared.index,text:declared[0],house:declared[1].toLowerCase()==='денежного'?2:houseNumber(declared[1])}:null;
      const mentioned = [...before.matchAll(new RegExp(`(${RULER_HOUSE})\\s+дом`,'giu'))];
      if (!mentioned.length) continue;
      let house = houseNumber(mentioned.at(-1)[1]);
      if (m[1] && declaration) {
        const afterDeclaration = before.slice(declaration.index + declaration.text.length);
        const newTopic = [...afterDeclaration.matchAll(new RegExp(`(?:(?:теперь|далее)(?:\\s+(?:о|про|у))?|перейд[её]м к|что касается|куспид\\p{L}*|начало|у|для|[.!?;\\n])\\s*(${RULER_HOUSE})\\s+дом`,'giu'))].at(-1);
        const dispositor=declaration.cusp?[...afterDeclaration.matchAll(new RegExp(`(?:управител\\p{L}*\\s+${PLANET}\\s*[,—–:-]\\s*${PLANET}|диспозитор\\p{L}*)`,'giu'))].at(-1):null;
        if(dispositor&&(!newTopic||dispositor.index>newTopic.index))continue;
        house = newTopic ? houseNumber(newTopic[1]) : declaration.house;
      } else if (!m[1] && !/управители|управител\p{L}*\s+дома/iu.test(m[0])) {
        // Singular «его управитель» after a planet is ambiguous; only
        // accept this implicit form immediately after an explicit house topic.
        const afterHouse = before.slice(mentioned.at(-1).index + mentioned.at(-1)[0].length);
        const beforeHouse = before.slice(Math.max(0,mentioned.at(-1).index - 90),mentioned.at(-1).index).split(/[.!?;\n]/u).at(-1);
        if (new RegExp(PLANET,'iu').test(afterHouse) || new RegExp(PLANET,'iu').test(beforeHouse)) continue;
      }
      const entry = rulerFacts.find((item) => item.house === house);
      if (!entry) continue;
      for (const name of [m[2], m[3]].filter(Boolean)) {
        if (!entry.rulers.some((ruler) => ruler.planet === keyFor(name))) return true;
      }
    }
  }
  return false;
}

const MEANINGS = { sun:'Солнце связывают с тем, как человек проявляет себя и выбирает важные цели', moon:'Луну связывают с эмоциональными потребностями и ощущением опоры',
  mercury:'Меркурий связывают с общением и способом учиться', venus:'Венеру связывают с симпатиями, ценностями и способом проявлять чувства',
  mars:'Марс связывают с инициативой и тем, как человек действует', jupiter:'Юпитер связывают с поиском смысла и расширением кругозора',
  saturn:'Сатурн связывают с ответственностью, границами и навыками, которые растут с практикой', uranus:'Уран связывают с самостоятельностью и готовностью пробовать новое',
  neptune:'Нептун связывают с воображением, восприимчивостью и поиском смысла', pluto:'Плутон связывают с глубокими переменами и отношением к контролю' };
export function uncertainNatalAnswer(chart, question) {
  if (!chart?.calculated || chart.partner) return null;
  const keys = namedChartPoints(question);
  const uncertain = new Set([...(chart.uncertainPositions ?? []), ...(chart.solarSignUncertain ? ['sun'] : [])]);
  const names = keys.filter(key => uncertain.has(key)).map(key => POINT_NAMES[key]);
  const missingAngle = keys.some(key => ['asc','mc'].includes(key) && !chart.calculated.angles?.[key]);
  if (!names.length && !missingAngle) return null;
  return [missingAngle ? 'Без времени рождения нельзя определить асцендент, середину неба и дома карты.' : '',
    names.length ? `${names.join(', ')}: знак может меняться в течение этого дня. Без времени рождения не буду называть одно точное положение.` : '',
    'Уточни время рождения в личном кабинете, если оно известно.'].filter(Boolean).join(' ');
}
export function groundedNatalAnswer(chart, message, length='medium', illustration='') {
  const facts=chart?.calculated;
  if (!facts?.positions) return 'Заполни дату, время (если известно) и место рождения в личном кабинете — тогда можно будет разобрать твою карту.';
  const uncertain = new Set([...(chart.uncertainPositions ?? []), ...(chart.solarSignUncertain ? ['sun'] : [])]);
  const safeFacts = {...facts, positions:Object.fromEntries(Object.entries(facts.positions).filter(([key]) => !uncertain.has(key)))};
  if (/сильн\p{L}*\s+сторон|талант|способност/iu.test(message)) return groundedStrengths(safeFacts, length, chart.subject?.kind==='selected', illustration);
  if (/тревог|тревож|выгор|устал|восстанов|отдых/iu.test(message)) return groundedSupport(safeFacts);
  const keys=Object.keys(MEANINGS).filter(key=>new RegExp(FORMS[key],'iu').test(message));
  if (length==='detailed' && keys.length===1 && keys[0]==='moon' && safeFacts.positions.moon) {
    return detailedMoonAnswer(safeFacts.positions.moon,chart.subject?.kind==='selected');
  }
  const selected=[...new Set([...(keys.length?keys:['sun','moon']), ...(length==='detailed'?['sun','moon','mercury','venus']:[])])]
    .filter(key=>safeFacts.positions[key]).slice(0,length==='short'?1:length==='detailed'?4:2);
  if (!selected.length) return 'Без времени рождения нельзя уверенно назвать эти положения. Уточни время в личном кабинете, если оно известно.';
  if (length === 'detailed') {
    return selected.map(key => {
      const p = facts.positions[key];
      return `${POINT_NAMES[key]} в ${SIGN_PREPOSITIONAL[p.sign]}${p.house ? `, в ${p.house}-м доме` : ''}. ${MEANINGS[key]}.`;
    }).join('\n\n') + '\n\nЭти показатели описывают разные стороны карты: цели, привычные реакции и способы взаимодействовать с людьми нужно сопоставлять, а не заменять одним солнечным знаком. Это ориентиры для размышления; по ним нельзя гарантировать конкретное событие или решение другого человека.';
  }
  const positions=selected.map(key=>{const p=facts.positions[key];return `${POINT_NAMES[key]} в ${SIGN_PREPOSITIONAL[p.sign]}${p.house?`, в ${p.house}-м доме`:''}`;});
  const meaning=selected.map(key=>MEANINGS[key]).join('. ');
  return `В твоей карте ${positions.join('; ')}. ${meaning}.${length==='short'?'':' Это опоры для разбора твоего вопроса, а не готовый приговор: проявление этих качеств зависит и от твоего опыта.'}`;
}

function detailedMoonAnswer(moon, selected) {
  const who = selected ? 'этому человеку' : 'тебе';
  const subject = selected ? 'этот человек' : 'ты';
  const placement = `Луна в ${SIGN_PREPOSITIONAL[moon.sign]}${moon.house ? `, в ${moon.house}-м доме` : ''}.`;
  const qualities = QUALITIES[moon.sign];
  const area = HOUSE_THEMES[moon.house];
  const scene = moon.house===3
    ? 'Допустим, день вышел суматошным. Одному человеку помогает рассказать близкому, что произошло, другому — записать мысли и уже потом обсудить их. Это два простых способа понять, что именно возвращает спокойствие.'
    : 'Допустим, день вышел суматошным. Можно сразу взяться за новые дела, а можно дать себе время и заметить, что сейчас нужнее всего: разговор, привычный ритм или немного тишины. Такие ситуации хорошо показывают, на что человек опирается.';
  return [
    `Здесь интересно посмотреть, что помогает ${who} успокоиться и почувствовать себя в безопасности. ${placement} Знак в этой трактовке задаёт оттенок реакции${qualities ? `, например один из ориентиров — ${qualities}` : ''}.`,
    area ? `А дом подсказывает, в какой части жизни это искать. В этой карте можно обратить внимание на такие темы, как ${area}. ${scene}` : scene,
    selected
      ? `Вспомни, что ${subject} обычно делает после трудного дня. Возможно, в этом примере уже видно, какой вид поддержки работает лучше всего.`
      : `Вспомни, что ${subject} обычно делаешь после трудного дня. Возможно, в этом примере уже видно, какая поддержка помогает именно тебе.`,
  ].join('\n\n');
}

export function personalSolarSignAnswer(chart) {
  const sign = chart?.calculated?.positions?.sun?.sign;
  if (!sign) return 'Чтобы назвать твой солнечный знак, заполни дату и место рождения в личном кабинете. Время укажи, если оно известно: на границе знаков оно может понадобиться.';
  if (chart.solarSignUncertain) return 'Дата рождения близка к переходу Солнца в другой знак, а время рождения не указано. По сохранённым данным нельзя уверенно назвать один солнечный знак. Уточни время рождения в личном кабинете.';
  return `Твой знак зодиака — ${sign}. В рассчитанной карте Солнце в ${SIGN_PREPOSITIONAL[sign]}.`;
}

export function plainNatalAnswer(chart,question,length='medium') {
 const facts=chart?.calculated;
 if(!facts?.positions?.sun||chart.solarSignUncertain)return personalSolarSignAnswer(chart);
 const clarification=uncertainNatalAnswer(chart,question);
 if(clarification)return clarification;
 const point=key=>facts.positions[key]??facts.angles?.[key];
 const key=namedChartPoints(question).find(k=>point(k))??'sun';
 const p=point(key);
 const meaning=calculatedPointMeaning(chart,key);
 const detail=length==='detailed'?' Например, выбери недавнюю обычную ситуацию и вспомни, какими были твои действия, что помогло и каким получился результат. Не нужно искать подтверждение каждому описанию: часть может не совпасть с твоим опытом. Можно оставить только то, что помогает сформулировать вопрос о себе, и проверить выводы на реальных поступках. Знак сам по себе не определяет профессию, поведение другого человека или будущее событие.':'';
 return wantsNoAstroTerms(question)?`${meaning}${detail}`:`${POINT_NAMES[key]} в ${SIGN_PREPOSITIONAL[p.sign]}. ${meaning}${detail}`;
}

export function calculatedPointMeaning(chart,key){
 const p=chart?.calculated?.positions?.[key]??chart?.calculated?.angles?.[key];
 if(!p)return null;
 const basic=MEANINGS[key]??({asc:'Асцендент — начало первого дома; в трактовке его связывают с первым впечатлением и способом вступать в контакт',mc:'MC — середина неба, один из углов карты; его используют при обсуждении профессиональных целей'}[key]??'Это отдельный показатель карты, который рассматривают вместе с другими данными');
 const uncertain=chart?.uncertainPositions?.includes(key)||(key==='sun'&&chart?.solarSignUncertain);
 if(uncertain)return null;
 return key==='sun'&&STRENGTHS[p.sign]
  ? `Возможно, тебе хорошо удаётся ${STRENGTHS[p.sign]}. Вспомни, есть ли такой пример в твоём опыте.`
  : `${basic}. Это тема для разговора, а не точное описание твоего характера.`;
}

// Practical hypotheses tied to the calculated element, never diagnoses or guarantees.
const STRENGTHS = {
  Овен: 'начинать дело и проверять идеи действием', Лев: 'представлять свои идеи и брать ответственность за результат', Стрелец: 'видеть перспективу и связывать работу с понятной целью',
  Телец: 'последовательно доводить дело до осязаемого результата', Дева: 'замечать детали и улучшать рабочий процесс', Козерог: 'планировать долгую работу и выстраивать последовательные шаги',
  Близнецы: 'собирать сведения и объяснять их другим', Весы: 'сопоставлять разные позиции и искать договорённость', Водолей: 'находить новые подходы и обмениваться идеями',
  Рак: 'замечать потребности людей и создавать поддерживающую среду', Скорпион: 'внимательно исследовать сложный вопрос', Рыбы: 'использовать воображение и замечать оттенки переживаний',
};

const STRENGTH_EXAMPLES = {
  Овен: 'Друзья уже неделю обсуждают поездку. Кто-то берёт и узнаёт, когда отходит электричка и сколько стоит ночлег. Теперь есть конкретный маршрут, который можно обсудить.',
  Телец: 'На балконе давно лежат доски для полки. Сначала можно замерить нишу, завтра подогнать доски, а в выходные всё закрепить. В конце на полку уже можно поставить книги.',
  Близнецы: 'Родные запутались в расписаниях трёх автобусов. Можно сверить остановки и написать в семейный чат две понятные строки о том, где сесть и когда пересесть.',
  Рак: 'На общей встрече новенький всё время стоит в стороне. Можно принести ему чай, познакомить с кем-то из компании и дать освоиться в своём темпе.',
  Лев: 'Во дворе хотят устроить праздник. Кто-то предлагает концерт, показывает соседям, как всё может выглядеть, а потом сам берётся договориться о площадке.',
  Дева: 'Друзья постоянно путают день репетиции. В переписке обнаруживаются два разных расписания. Достаточно сверить даты и закрепить одно сообщение, чтобы всем стало проще.',
  Весы: 'Двое друзей спорят о выходных. Один хочет на концерт, другому хочется спокойно поговорить. Можно предложить поужинать вместе перед концертом. Так у них будет время пообщаться, а любитель музыки успеет к началу.',
  Скорпион: 'После ремонта в прихожей снова гаснет свет. Можно записать, когда это происходит, сравнить наблюдения и передать мастеру точное описание. Так легче добраться до причины.',
  Стрелец: 'В книжном клубе спорят, какую книгу читать дальше. Можно напомнить, зачем все собираются, и предложить на месяц одну общую тему. Выбирать следующую книгу уже проще.',
  Козерог: 'До переезда месяц. Если заранее выделить вечер на документы, другой на коробки, а последний оставить свободным, большое дело распадается на вполне посильные части.',
  Водолей: 'В общем чате каждый вечер теряются предложения о встрече. Можно собрать варианты в один опрос и предложить друзьям выбрать время прямо там. Старый спор решается новым способом.',
  Рыбы: 'Друг отвечает «всё нормально», но говорит тише обычного. Можно дать ему время, а потом спросить, хочется ли поговорить или просто вместе прогуляться.',
};

const strengthDialogues = {
  Овен:'«Мы пока только обсуждаем идею. С чего начать?» — «Дай мне полчаса на первый образец, и посмотрим вместе».',
  Телец:'«Мы когда-нибудь закончим эту полку?» — «Сегодня соберём одну секцию. Если она встанет ровно, завтра соберём вторую».',
  Близнецы:'«Я потерялся в переписке. О чём мы договорились?» — «Сейчас соберу три решения в одно сообщение».',
  Рак:'«Я здесь впервые и пока никого не знаю». — «Пойдём со мной. Я покажу, где мы сидим, и познакомлю тебя с ребятами».',
  Лев:'«Кто покажет заказчику наш макет?» — «Я покажу. Объясню, зачем мы выбрали этот вариант, и запишу замечания».',
  Дева:'«Почему заказы иногда уходят без номера квартиры?» — «Это поле в форме почти не видно. Перенесём его рядом с адресом и проверим».',
  Весы:'«Мне хочется встретиться в тихом месте, а Саше хочется гулять». — «Тогда как насчёт прогулки до маленького кафе у парка?»',
  Скорпион:'«Почему в конце недели не сходятся цифры?» — «Давай найдём первый день, когда появился разрыв. Тогда поймём, где искать».',
  Стрелец:'«Какую часть проекта показать первой?» — «А что человек должен понять после нашей встречи? С этого и начнём».',
  Козерог:'«Мы успеем всё к переезду?» — «Давай по порядку. Сегодня закажем коробки, завтра разберём книги, а в субботу останется только погрузить».',
  Водолей:'«Как собрать идеи, если на встрече все перебивают друг друга?» — «А если каждый сначала напишет одну идею в общий документ? Потом обсудим их по очереди».',
  Рыбы:'«Я не могу объяснить, что меня смущает в этом рисунке». — «Он выглядит как пустая комната. Может, хочется добавить что-то живое?»',
};

export function strengthFollowUpAnswer(chart, withExample, illustration='', conversation=false) {
  if (!chart?.calculated?.positions || chart.partner || chart.partnerMissing || chart.subject?.kind === 'unknown') return null;
  const point = ['sun', 'mercury'].find(key => !chart.uncertainPositions?.includes(key)
    && !(key === 'sun' && chart.solarSignUncertain) && STRENGTH_EXAMPLES[chart.calculated.positions[key]?.sign]);
  if (!point) return null;
  const sign = chart.calculated.positions[point].sign;
  const scene = illustration || (conversation ? strengthDialogues[sign] : '');
  return withExample && scene ? `Вот как может проявиться умение ${STRENGTHS[sign]}. ${scene}`
    : withExample ? `Например, вот как может выглядеть умение ${STRENGTHS[sign]}. ${STRENGTH_EXAMPLES[sign]}`
    : `Речь об умении ${STRENGTHS[sign]}.`;
}

const EVERYDAY_OVERVIEW = {
  Овен:'Когда хочется что-то изменить, тебе может быть проще сделать первую попытку и уже потом решить, как продолжать.',
  Телец:'Тебе может нравиться делать что-то понемногу, пока не получится вещь, которой уже можно пользоваться.',
  Близнецы:'Бывает, разберёшься в чём-то новом — и тут же хочется рассказать об этом другим. Похоже ли это на тебя?',
  Рак:'Ты можешь замечать, когда кому-то рядом нужна помощь. Иногда достаточно принести чай и дать человеку выговориться.',
  Лев:'Возможно, самое приятное для тебя в общем деле — предложить свою идею и увидеть, как другие её подхватят.',
  Дева:'Может быть, тебе легко заметить маленькую помеху и придумать, как её убрать, чтобы всем стало удобнее.',
  Весы:'Когда двое хотят разного, тебе может быть легко услышать обоих и предложить что-то, что устроит каждого.',
  Скорпион:'Возможно, тебе интересно разобраться, почему что-то происходит. Хочется задать ещё один вопрос, даже когда первое объяснение уже есть.',
  Стрелец:'Тебе может быть легче взяться за дело, когда понятно, к чему оно ведёт и зачем тебе это нужно.',
  Козерог:'Большое дело может пойти легче, если заранее выбрать, с чего начать и что спокойно оставить на завтра.',
  Водолей:'Когда привычный способ всем надоел, тебе может быть интересно попробовать устроить всё иначе и посмотреть, что из этого выйдет.',
  Рыбы:'Ты можешь замечать настроение человека по голосу или паузе в разговоре. Чтобы понять, так ли это, можно просто спросить, как у него дела.',
};

export function natalOverviewAnswer(chart, question, message, length='medium') {
  const topic=question.split('\nУточнение: ')[0];
  if (!isNatalOverview(topic) || applicationClarification(question) || chart?.partner || chart?.partnerMissing
    || (chart?.subject?.kind && chart.subject.kind!=='visitor')) return null;
  const positions=chart?.calculated?.positions;
  const sun=positions?.sun;
  if (!sun || !STRENGTHS[sun.sign] || chart.solarSignUncertain || chart.uncertainPositions?.includes('sun')) return null;
  const strength=STRENGTHS[sun.sign], example=STRENGTH_EXAMPLES[sun.sign];
  if (isExampleFollowUp(message)) return example;
  if (isSimplificationRequest(message)||asksForMeaning(message)) return EVERYDAY_OVERVIEW[sun.sign];
  if (!isNatalOverview(message)&&!isElaborationFollowUp(message)) return null;
  const opening=`Возможно, тебе хорошо удаётся ${strength}. В твоей карте Солнце в ${SIGN_PREPOSITIONAL[sun.sign]}. В астрологии его связывают с тем, как человек выбирает цель и движется к ней.`;
  if (length==='short') return opening;
  if (length!=='detailed'&&!isElaborationFollowUp(message)) return opening+' Вспомни дело, которое в последнее время особенно тебя увлекло. Что тебе больше всего нравилось в самом процессе?';
  const moon=positions.moon;
  const mood=moon&&QUALITIES[moon.sign]&&!chart.uncertainPositions?.includes('moon')
    ? `\n\nЕсть и другая сторона — что помогает тебе почувствовать себя на своём месте. В карте Луна в ${SIGN_PREPOSITIONAL[moon.sign]}. В таком прочтении важны ${QUALITIES[moon.sign]}. Вспомни вечер после напряжённого дня. В какой момент стало хоть чуть-чуть легче?`
    : '\n\nВспомни похожий момент из своей жизни. Что в нём особенно тебя увлекло? Иногда любимая часть дела занимает всего пять минут, но именно ради неё хочется продолжать.';
  return opening+' Например, вот как это может выглядеть. '+example+mood;
}
function groundedStrengths(facts, length, selected, illustration) {
  const sun = facts.positions.sun;
  const strength = STRENGTHS[sun?.sign];
  const mercury = facts.positions.mercury;
  const second = STRENGTHS[mercury?.sign];
  const who = selected ? 'сильных сторон этого человека' : 'твоих сильных сторон';
  const opening = strength
    ? `Возможно, одна из ${who} — умение ${strength}. В карте такую тему связывают с Солнцем в ${SIGN_PREPOSITIONAL[sun.sign]}.`
    : selected ? 'Полезно посмотреть, какие занятия даются этому человеку легче всего. Это подскажет, какие навыки уже помогают справляться с задачами.'
      : 'Вспомни занятие, в котором ты чувствуешь себя уверенно. По тому, что даётся тебе легче всего, можно понять, на какие навыки ты уже опираешься.';
  if (length === 'short') return opening;
  const another = strength && second && second !== strength
    ? ` Ещё может получаться ${second}. Такое прочтение даёт Меркурий в ${SIGN_PREPOSITIONAL[mercury.sign]}, когда речь об общении и учёбе.`
    : '';
  if (strength && illustration && length === 'medium') {
    return opening + ' ' + illustration + (another ? '\n\n' + another.trimStart() : '');
  }
  if (selected) {
    const example = 'Посмотри, проявлялось ли это в обычной жизни. Например, в разговоре с близкими или в деле, где нужно с кем-то договориться. Можно вспомнить пару ситуаций и сравнить, что помогло в каждой. Так яснее, какие навыки у этого человека уже есть и в каких занятиях они пригодятся.';
    return length==='detailed' ? opening + another + '\n\n' + example : opening + another;
  }
  if (length !== 'detailed') return opening + another + ' Вспомни два случая, когда у тебя это получилось. Что тогда помогло?';
  const moon = facts.positions.moon;
  const extra = moon
    ? `\n\nЕсть ещё сторона, которую легко не заметить. Луна в ${SIGN_PREPOSITIONAL[moon.sign]}${moon.house ? `, в ${moon.house}-м доме` : ''}. Её в карте смотрят, когда хотят понять, что даёт чувство опоры. Вспомни, что помогает тебе вернуть спокойствие, когда дело идёт не по плану. Иногда именно этот привычный способ собраться и помогает проявить сильную сторону.`
    : '';
  return opening + another + extra + '\n\nВозьми пару примеров из жизни. Один может быть совсем будничным: разговор с коллегой, дело по дому или помощь знакомому. Вспомни, что именно помогло тебе справиться. Если в обоих случаях выручал похожий подход, попробуй применить его к задаче, которая ждёт тебя сейчас. Так легче понять, в чём твоя сила и когда она пригодится.';
}
function groundedSupport(facts) {
  const moon = facts.positions.moon;
  return `${moon ? `Луна в ${SIGN_PREPOSITIONAL[moon.sign]} — один из показателей для разговора об эмоциональной опоре. ` : ''}Причину тревоги или усталости по карте установить нельзя. На сегодня попробуй убрать одну необязательную задачу, выделить спокойное время для отдыха и записать, что именно сейчас тревожит. Выбери из списка одну вещь, на которую можешь повлиять, и самый небольшой следующий шаг. Если сил мало, начни с отдыха и поддержки близкого человека.`;
}
