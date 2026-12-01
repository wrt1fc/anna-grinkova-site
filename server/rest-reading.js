import {elementOf, SIGN_PREPOSITIONAL} from './anna-method.js';
import {introduceExample} from './chat-example-intro.js';
import {explicitThirdPersonGender} from './chat-subject.js';
import {isElaborationFollowUp, isExampleFollowUp, isMeaningClarification, requestsConversationExample, wantsNoAstroTerms} from './chat-topics.js';

// Scenes are possible ways to rest. Only the Moon's placement is a calculated fact.
const rest = {
  fire: {
    dialogue:'«Хочешь сразу домой?» — «Давай пройдём одну остановку пешком. После дня за столом хочется размяться».',
    idea:'сменить занятие и немного подвигаться', short:'Пройдись немного.', scene:'После длинного созвона можно встать из-за стола и спросить у близкого: «Пройдёмся до магазина? Хочется хоть немного размяться».',
    example:'«Пойду домой пешком хотя бы одну остановку. Хочешь со мной?» Короткой прогулки иногда хватает, чтобы переключиться с работы на вечер.',
    funny:'После третьего созвона друг зовёт ещё поиграть онлайн. Можно ответить: «Я за, но сначала пройдёмся? Хочу убедиться, что ниже плеч я тоже существую».',
    secondFunny:'После дня за экраном можно позвать близкого на улицу: «Давай за хлебом длинной дорогой? Мои ноги сегодня ходили только за зарядкой».',
  },
  earth: {
    dialogue:'«Тебе помочь с ужином?» — «Давай вместе нарежем овощи. Мне сейчас приятно заняться чем-то знакомым и никуда не спешить».',
    idea:'перейти к чему-то знакомому и неспешному', short:'Замедли темп.', scene:'После работы можно поставить чайник и заняться ужином: «Я сейчас спокойно нарежу овощи. К тому письму вернусь завтра».',
    example:'Можно начать с привычного дела, например полить цветы и сказать себе: «За ближайшие пять минут мне никуда не нужно торопиться».',
    funny:'После встречи друг спрашивает: «Какой план на вечер?» Можно ответить: «У меня суп. Первым пунктом морковка, всё остальное подождёт». И спокойно заняться ужином.',
    secondFunny:'После длинного рабочего дня можно взяться за тесто. «Что по срокам?» — «Как поднимется, так и испечём». Иногда приятно заняться делом, где можно просто подождать.',
  },
  air: {
    dialogue:'«Обсудим, как прошла встреча?» — «Чуть позже. Расскажи, как тебе вчерашний фильм? Хочется переключиться».',
    idea:'переключить внимание и недолго поболтать о чём-то приятном', short:'Смени тему.', scene:'По дороге домой можно позвонить другу: «Давай немного про что-нибудь приятное. Как тебе вчерашний фильм?» Так легче мысленно выйти из рабочего разговора.',
    example:'Можно открыть семейный чат и спросить: «Покажешь, что у тебя выросло на балконе?» Несколько минут простого разговора помогут переключиться.',
    funny:'Друг начинает с привычного «Ну как работа?». Можно ответить: «Я сейчас скорее хочу узнать, удалось ли тебе отвоевать кресло у кота». Так разговор сам сворачивает к приятному.',
    secondFunny:'После работы можно позвонить знакомому: «У меня перерыв от серьёзных вопросов. Расскажи, как на репетиции барабанщик оказался за пианино?»',
  },
  water: {
    dialogue:'«Рассказать, что у меня за день случилось?» — «Очень хочу послушать. Можно сначала пять минут просто посидеть рядом в тишине?»',
    idea:'выбрать тихую паузу и дать впечатлениям дня улечься', short:'Выключи уведомления.', scene:'После насыщенного дня можно убрать телефон и включить любимую песню. Когда она закончится, спроси себя: «Хочется поговорить или ещё немного посидеть в тишине?»',
    example:'Дома можно сразу попросить о паузе: «Я хочу рассказать про день, только давай чуть позже. Посижу на кухне с чаем и приду».',
    funny:'После работы на телефон приходят три голосовых подряд. Можно ответить: «Послушаю после чая. Сейчас хочу пять минут, когда мне даже чайник ничего не рассказывает». И убрать телефон.',
    secondFunny:'Вечером близкий предлагает сериал или подкаст. Можно сказать: «Давай минутку посидим у окна? Там трамвай едет, а ему, в отличие от рабочего чата, отвечать не надо».',
  },
};

export function isRestReading(question) {
  const topic=question.split('\nУточнение: ')[0];
  return /отдых|отдохн|восстан(?:овление|овиться|овить\s+силы|авлива\p{L}*)|выдохнуть/iu.test(topic)
    && /(?:моей|мою|своей|его|е[её])\s+(?:натальной\s+)?карт|по\s+(?:натальной\s+)?карте/iu.test(topic);
}

export function restReading(chart, question, message, length, tone, serious, history = []) {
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
  if(isExampleFollowUp(message)){
    const playful=tone==='playful'&&!serious&&!selected;
    const first=playful?variant.funny:example;
    const second=playful?variant.secondFunny:selected?'Можно спросить: «Хочешь сегодня '+variant.idea+'? Что для этого устроим?»':variant.example;
    const options = !playful && requestsConversationExample(message) ? [variant.dialogue,second,first] : [first,second,variant.dialogue];
    const fresh = options.find(scene=>!history.some(turn=>turn.role==='assistant'&&turn.content.includes(scene)));
    return fresh ? introduceExample(fresh) : 'После чего труднее всего переключиться на отдых? Подберу пример для этой ситуации.';
  }
  if(brief&&selected)return 'Этому человеку может помочь '+variant.idea+'.';
  if(brief)return length==='short'?variant.short:'Попробуй '+variant.idea+'.\n\n'+introduceExample(example);
  const lead=(selected?'Для восстановления этому человеку':'Чтобы отдохнуть, тебе')+' может подойти такой способ: '+variant.idea+'.';
  const fact='В '+(selected?'выбранной':'твоей')+' карте Луна в '+SIGN_PREPOSITIONAL[moon.sign]+'. По Луне в таком вопросе смотрят, что помогает почувствовать себя спокойнее.';
  if(length==='short')return lead+' '+fact;
  return lead+' '+fact+'\n\n'+introduceExample(example)+(length==='detailed'||isElaborationFollowUp(message)?' Можно сравнить два похожих вечера: после какого из них напряжение отпускало быстрее? По этому ощущению легче подобрать длину паузы и понять, когда хочется снова включиться в дела.':'');
}
