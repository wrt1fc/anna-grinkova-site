// Only call this for an illustrative scene, never for a message drafted for the visitor to send.
const HAS_INTRO = /^(?:к примеру|например|представь|допустим|скажем|вот (?:пример|как)|(?:это|так) может (?:выглядеть|звучать))(?=[\s,.:!?—]|$)/iu;
const LABEL = 'К примеру:\n';

export function introduceExample(scene) {
  if (!scene || HAS_INTRO.test(scene.trimStart())) return scene;
  return LABEL + scene;
}

export function alreadyIllustrated(answer, previousAnswers) {
  // Older saved replies can contain the same scene with a different introduction.
  const start = answer.indexOf(LABEL);
  const body = start < 0 ? answer : answer.slice(start + LABEL.length);
  return previousAnswers.some(previous => previous.includes(body));
}
