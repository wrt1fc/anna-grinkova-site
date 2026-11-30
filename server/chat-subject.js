// Shared by grounding and publication: a relative's planet is personal data,
// while one's own Moon and the choice of a partner is an own-chart question.
const RELATIVE='(?<!\\p{L})(?:сестры|брата|матери|мамы|отца|папы|сына|дочери|реб[её]нка|подруги|друга|коллеги|мужа|жены|партн[её]ра)(?!\\p{L})';
const OBJECT='(?:планет\\p{L}*|Марс\\p{L}*|Венер\\p{L}*|Лун\\p{L}*|Солнц\\p{L}*|Меркур\\p{L}*|Юпитер\\p{L}*|Сатурн\\p{L}*|Уран\\p{L}*|Нептун\\p{L}*|Плутон\\p{L}*|асцендент\\p{L}*|карт\\p{L}*|гороскоп\\p{L}*)';
const TARGET=new RegExp(`${OBJECT}\\s+(?:рождения\\s+)?(?:у\\s+)?(?:(?:моей|моего|нашей|нашего)\\s+)?${RELATIVE}|у\\s+(?:(?:моей|моего|нашей|нашего)\\s+)?${RELATIVE}\\s+${OBJECT}`,'iu');
// A possessive pronoun attached to a planet in a position question identifies
// another chart even when the speaker omits the person's name.
const ownerPronoun='(?:у\\s+н(?:его|е[её])|его|е[её])';
const locationWords='(?:где|в\\s+каком\\s+(?:знаке|доме))';
const between=`(?:\\s+${locationWords})?\\s+`;
const PRONOUN_POINT=new RegExp(`(?<!\\p{L})(?:${ownerPronoun}${between}${OBJECT}|${OBJECT}${between}${ownerPronoun})(?!\\p{L})`,'iu');
// Normalize only grammatical insertions in a position question. Keep the
// original question for chronology, interpretation, and compound requests.
export function positionQuestionWording(question){
 return question.replace(/(?<=\p{L})[-‑]то(?!\p{L})/giu,'')
   .replace(/(?<!\p{L})на\s+какой\s+знак(?:\s+зодиака)?\s+указывает(?!\p{L})/giu,'в каком знаке')
   .replace(/(?<!\p{L})в\s+каком\s+(у\s+н(?:его|е[её]))\s+(доме|знаке)(?!\p{L})/giu,'в каком $2 $1')
   .replace(/(?<!\p{L})(?:в\s+(?:натальной\s+)?карте|транзитн\p{L}*|натальн(?:ая|ый|ое)|сейчас|расположен[ао]?|находится|стоит)(?!\p{L})/giu,' ')
   .replace(/\s+/gu,' ').trim();
}
export function pronounPositionReference(question){
 const text=positionQuestionWording(question);
 return /(?<!\p{L})(?:где|в\s+каком\s+(?:знаке|доме))(?!\p{L})/iu.test(text)&&PRONOUN_POINT.test(text);
}
export const foreignChartReference=question=>TARGET.test(question)||TARGET.test(positionQuestionWording(question))||pronounPositionReference(question);

export function explicitThirdPersonGender(question){
 const female=/(?<!\p{L})(?:она|ей|е[её]|не[её])(?!\p{L})/iu.test(question);
 const male=/(?<!\p{L})(?:он|ему|его|него)(?!\p{L})/iu.test(question);
 if(female&&male)return 'mixed';
 return female?'female':male?'male':null;
}

// An explicit, bounded identity for the calculation, never a birth record.
export function chartSubject(subject=null){
 if(!subject||subject.kind==='visitor')return {kind:'visitor'};
 if(subject.kind==='unknown'||!['partner','child','parent','sibling','other'].includes(subject.relation))return {kind:'unknown'};
 return {kind:'selected',relation:subject.relation,...(typeof subject.label==='string'?{label:subject.label.slice(0,80)}:{}),...(['male','female'].includes(subject.gender)?{gender:subject.gender}:{})};
}
