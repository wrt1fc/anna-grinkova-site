import {elementOf, SIGN_PREPOSITIONAL} from './anna-method.js';
import {explicitThirdPersonGender} from './chat-subject.js';
import {isElaborationFollowUp, isExampleFollowUp, isMeaningClarification, wantsNoAstroTerms} from './chat-topics.js';

// Scenes are possible ways to rest. Only the Moon's placement is a calculated fact.
const rest = {
  fire: {
    idea:'сменить занятие и немного подвигаться', short:'Пройдись немного.', scene:'После длинного созвона можно оставить телефон на столе и пройтись вокруг дома. Возвращаться легче, когда между работой и вечером была хотя бы короткая прогулка.',
    funny:'Представь: встреча закончилась, а ты всё ещё мысленно поднимаешь руку в видеозвонке. Пора вывести себя на прогулку. Коллег можно оставить в ноутбуке.',
  },
  earth: {
    idea:'перейти к чему-то знакомому и неспешному', short:'Замедли темп.', scene:'Закрой рабочие вкладки и приготовь себе что-нибудь привычное. Так у вечера появится понятное начало, а к недописанному письму можно вернуться завтра.',
    funny:'Ноутбук закрыт, чай заварен, а ты всё ещё ведёшь совещание с чайником. Дай ему спокойно вскипеть и займись ужином: на сегодня повестка закончилась.',
  },
  air: {
    idea:'переключить внимание и недолго поболтать о чём-то приятном', short:'Смени тему.', scene:'По дороге домой можно позвонить другу и расспросить о его дне. Иногда нескольких минут разговора хватает, чтобы перестать мысленно дописывать рабочее письмо.',
    funny:'Иногда лучший способ выйти из рабочего чата — позвонить другу и узнать, как там его кот. У кота за день тоже были важные дела, но отчёт он не пришлёт.',
  },
  water: {
    idea:'выбрать тихую паузу и дать впечатлениям дня улечься', short:'Выключи уведомления.', scene:'После насыщенного дня можно убрать телефон, устроиться поудобнее и включить одну любимую песню. Когда она закончится, спроси себя, хочется ли поговорить или ещё немного помолчать.',
    funny:'Представь, что ты уже на диване, а рабочий чат всё ещё сидит рядом и рассказывает про дедлайны. Выключи уведомления хотя бы на одну песню. Диван снова целиком твой.',
  },
};

export function isRestReading(question) {
  const topic=question.split('\nУточнение: ')[0];
  return /отдых|отдохн|восстан(?:овление|овиться|овить\s+силы|авлива\p{L}*)|выдохнуть/iu.test(topic)
    && /(?:моей|мою|своей|его|е[её])\s+(?:натальной\s+)?карт|по\s+(?:натальной\s+)?карте/iu.test(topic);
}

export function restReading(chart, question, message, length, tone, serious) {
  if(!isRestReading(question)||chart?.partner||chart?.partnerMissing)return null;
  const topic=question.split('\nУточнение: ')[0];
  const selected=chart?.subject?.kind==='selected';
  const target=explicitThirdPersonGender(topic);
  if(chart?.subject?.kind==='unknown'||target&&(!selected||target==='mixed'||target!==chart.subject.gender))
    return 'О ком речь? Для разбора отдыха по карте выбери профиль этого человека.';
  if(selected && /моей|мою|устаю|мне|моя/iu.test(topic))return 'Сейчас открыта карта близкого человека. Для разбора своего отдыха выбери «Моя карта».';
  if(!selected && /(?:его|е[её])\s+(?:натальной\s+)?карт/iu.test(topic))return 'Выбери карту человека, о котором спрашиваешь, в разделе «Близкие люди».';
  if(!chart?.calculated)return 'Для личного разбора отдыха нужна карта рождения. Добавь дату и город рождения в профиле.';
  const moon=chart.calculated.positions?.moon;
  const variant=moon&&!chart.uncertainPositions?.includes('moon')&&rest[elementOf(moon.sign)];
  if(!variant)return 'В течение этих суток Луна меняет знак. Для личного разбора отдыха по Луне пригодится время рождения.';
  const brief=isMeaningClarification(message)||wantsNoAstroTerms(message);
  const example=selected?'Например, после длинного дня можно предложить '+variant.idea+' и спросить, хочется ли этого сейчас.':variant.scene;
  if(isExampleFollowUp(message))return tone==='playful'&&!serious&&!selected?variant.funny:example;
  if(brief&&selected)return 'Этому человеку может помочь '+variant.idea+'.';
  if(brief)return length==='short'?variant.short:'Попробуй '+variant.idea+'. '+example;
  const lead=(selected?'Для восстановления этому человеку':'Чтобы отдохнуть, тебе')+' может подойти такой способ: '+variant.idea+'.';
  const fact='В '+(selected?'выбранной':'твоей')+' карте Луна в '+SIGN_PREPOSITIONAL[moon.sign]+'. По Луне в таком вопросе смотрят, что помогает почувствовать себя спокойнее.';
  if(length==='short')return lead+' '+fact;
  return lead+' '+fact+'\n\n'+example+(length==='detailed'||isElaborationFollowUp(message)?' Можно сравнить два похожих вечера: после какого из них напряжение отпускало быстрее? По этому ощущению легче подобрать длину паузы и понять, когда хочется снова включиться в дела.':'');
}
