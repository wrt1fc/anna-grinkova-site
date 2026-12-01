// Only call this for an illustrative scene, never for a message drafted for the visitor to send.
const HAS_INTRO = /^(?:к примеру|например|представь|допустим|скажем|вот (?:пример|как)|(?:это|так) может (?:выглядеть|звучать))(?=[\s,.:!?—]|$)/iu;

export function introduceExample(scene) {
  if (!scene || HAS_INTRO.test(scene.trimStart())) return scene;
  return 'К примеру:\n' + scene;
}
