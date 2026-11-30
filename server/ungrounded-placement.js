import {SIGN_PREPOSITIONAL} from './anna-method.js';
import {POINT_NAMES} from './astro-chart.js';
import {declinesPersonalChart} from './chat-grounding-scope.js';
import {foreignChartReference} from './chat-subject.js';

const points=Object.values(POINT_NAMES).join('|');
const signs=Object.entries(SIGN_PREPOSITIONAL);
const signPattern=signs.flat().join('|');
const ordinals=['первом','втором','третьем','четвёртом','пятом','шестом','седьмом','восьмом','девятом','десятом','одиннадцатом','двенадцатом'];
const housePattern='(?:1[0-2]|[1-9])(?:[-‑]?(?:м|ом))?|'+ordinals.join('|').replace('ё','[её]');
const afterPoint=String.raw`(?:\s+(?:у\s+(?:меня|тебя|вас|него|не[её])|в\s+(?:твоей|вашей|моей|его|е[её]|выбранной)\s+(?:натальной\s+)?карте|стоит|находится|расположен[ао]?|попадает)){0,3}\s*[,–—:-]?\s*`;
const placement=new RegExp(String.raw`(?<!\p{L})(?<point>`+points+String.raw`)(?!\p{L})`+afterPoint+
  String.raw`(?:в|во)\s+(?:знаке\s+)?(?:(?<sign>`+signPattern+String.raw`)(?!\p{L})(?:\s*,?\s*(?:и\s+)?(?:в|во)\s+(?<alsoHouse>`+housePattern+String.raw`)\s+доме)?|(?<house>`+housePattern+String.raw`)\s+доме)(?!\p{L})`,'giu');
const ownerWord=/(?<!\p{L})(?:у\s+(?:меня|тебя|вас)|тво[йяёеи]\p{L}*|ваш[аиуе]?\p{L}*|мо(?:й|я|ё|е|ей|его|ём|ем))(?!\p{L})/iu;
const female=/(?<!\p{L})(?:у\s+не[её]|е[её]|сестры|мамы|матери|жены|дочери)(?!\p{L})/iu;
const male=/(?<!\p{L})(?:у\s+него|его|брата|мужа|отца|папы|сына)(?!\p{L})/iu;
const selectedChart=/(?:выбранной|открытой)\s+(?:натальной\s+)?карте/iu;
function owner(text){
 if(female.test(text))return 'female';
 if(male.test(text))return 'male';
 if(ownerWord.test(text))return 'visitor';
 return selectedChart.test(text)?'selected':null;
}
const personalQuestion=question=>/(?:в|по)\s+(?:моей|его|е[её]|своей|этой)\s+(?:натальной\s+)?карте|(?<!\p{L})(?:мой|моя|моё|у\s+меня)\s+(?:Марс|Луна|Солнце|Венера|Меркурий|Юпитер|Сатурн|асцендент)/iu.test(question)||foreignChartReference(question);
const quoted=/«[^»]*»|“[^”]*”|"[^"\n]*"/gu;
const openCondition=/(?:если(?:\s+бы)?|допустим|предположим|представь|в\s+(?:условном\s+)?примере|нельзя\s+(?:сказать|утверждать)|не\s*(?:известно|факт|значит))(?:[,\s]+что)?(?:\s+[^,;.!?]{0,50})?[,:\s]*$/iu;
const currentSky=/транзитн\p{L}*|на\s+небе|текущ\p{L}*\s+положени|на\s+сегодня/iu;
const theory=/(?:в\s+астрологии|в\s+учебник\p{L}*|теоретически|условный\s+пример|у\s+некоторых\s+людей)/iu;
function coordinates({sign,house,alsoHouse}) {
 const name=sign&&signs.find(pair=>pair.some(form=>form.toLowerCase()===sign.toLowerCase()))?.[0];
 const h=house??alsoHouse;
 const n=h&&(/^\d/u.test(h)?parseInt(h,10):ordinals.findIndex(o=>o.replace('ё','е')===h.toLowerCase().replace('ё','е'))+1);
 return [name&&'sign:'+name,n&&'house:'+n].filter(Boolean);
}
function claims(text, input, impliedOwner) {
 const result=[];
 for(const sentence of text.replace(quoted,' ').match(/[^.!?;\n]+[.!?;]?/gu)??[]) {
  for(const m of sentence.matchAll(placement)){
   const prefix=sentence.slice(0,m.index);
   const local=prefix.split(/[,;]\s*(?:но\s+|зато\s+|а\s+|ведь\s+|потому\s+что\s+)?/iu).at(-1);
   const tail=sentence.slice(m.index+m[0].length);
   const suffixOwner=tail.match(/^\s+у\s+(?:меня|тебя|него|не[её])(?=\s|[,.!?]|$)/iu)?.[0]??'';
   const target=owner(local+' '+m[0]+' '+suffixOwner);
   const scope=target??impliedOwner;
   if(!scope||openCondition.test(prefix)||currentSky.test(local+' '+m[0]))continue;
   if(!target&&(theory.test(sentence)||/сегодня|сейчас|завтра/iu.test(sentence)))continue;
   if(sentence.trimEnd().endsWith('?') && (!input||!/^,\s*(?:а\s+)?(?:как|что|почему|чем|зачем)/iu.test(tail)))continue;
   if(input&&/(?:правда\s+ли|разве|может\s+ли|возможно|не\s+уверен|интересно[, ]+ли)/iu.test(prefix))continue;
   for(const place of coordinates(m.groups))result.push({scope,point:m.groups.point.toLowerCase(),place});
  }
 }
 return result;
}

// When no calculated chart reached the writer, a reported placement can still
// be discussed, but it must match the point, owner and value the user supplied.
export function ungroundedPlacementReply(answer,{chart,question='',message='',forecast,history=[]}={}) {
 const withoutChart=declinesPersonalChart(question)||declinesPersonalChart(message);
 if(!withoutChart && chart?.calculated?.positions && chart?.subject?.kind!=='unknown' && Object.keys(chart.calculated.positions).length)return null;
 const implied=personalQuestion(question) ? (owner(question)??(forecast?.subject?'selected':'visitor')) : null;
 const assertions=claims(answer,false,implied);
 if(!assertions.length)return null;
 if(withoutChart)return 'Давай обсудим саму ситуацию. Что в ней сейчас важнее всего для тебя?';
 const source=[...history.slice(-4).filter(turn=>turn.role==='user').map(turn=>turn.content),question,message];
 const reported=source.flatMap(text=>claims(text,true,null));
 if(assertions.every(a=>reported.some(s=>s.point===a.point&&s.place===a.place&&s.scope===a.scope)))return null;
 if(foreignChartReference(question)||assertions.some(a=>['female','male'].includes(a.scope)))
   return 'О ком именно ты спрашиваешь? Выбери нужного человека в разделе «Близкие люди» и уточни, какую планету посмотреть.';
 return 'Какое положение проверить в карте? Можно спросить, например, в каком знаке Луна или в каком доме Венера.';
}
