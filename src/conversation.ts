import { mentionedProjects, type createKnowledge } from './knowledge';

type Search = ReturnType<typeof createKnowledge>;
type Turn = { question: string; project?: string };

// Keep completed questions in this tab only. Resolve a reference here so the
// API never needs the whole transcript or any generated answer as evidence.
export function createConversation(retrieve: Search) {
  const history: Turn[] = [];
  function prepare(question: string) {
    let turn = history.at(-1);
    const names = mentionedProjects(question);
    if (names.length) {
      turn = undefined;
    } else if (/\b(previous|other|earlier|first) (project|one|app)\b/i.test(question)) {
      const earlier = history.filter(t => t.project && t.project !== turn?.project);
      turn = /\bfirst\b/i.test(question) ? earlier[0] : earlier.at(-1);
    }
    const context = retrieve(question, turn?.question, turn?.project);
    const body = turn && context.scope === turn.project
      ? { question, previous: turn.question, project: turn.project } : { question };
    return {
      context, body,
      complete() {
        // A contact detour should neither replace the current project nor
        // cause a private contact request to be sent with a later follow-up.
        if (context.contact || context.needsPrevious) return;
        history.push({ question, project: context.scope });
        if (history.length > 4) history.shift();
      },
    };
  }
  return { prepare, clear: () => { history.length = 0; } };
}

const followUps: Record<string, string[]> = {
  SignSpeak: ['What was his role?', 'Which model did he modify?', 'How did he evaluate it?', 'What were its limitations?'],
  'New Step': ['How does stock work?', 'How is delivery calculated?', 'How do coupons work?'],
  'Ceylon Wall Decor': ['How does the design studio work?', 'How are custom requests stored?'],
  PulseTix: ['Where do the events come from?', 'Are payments real?', 'How does the WebGL effect work?'],
  'Verdant Estates': ['How are properties filtered?', 'Where are inquiries stored?'],
  'Creamy Heaven': ['Where is the cart stored?', 'How does the 3D model work?'],
  'Venue Reserve': ['How is double booking handled?', 'How are payments recorded?'],
  'Lola Studio': ['How does inventory work?', 'Where do image uploads go?'],
  'MacBook Pro': ['How does scroll rotation work?', 'How are models switched?'],
};

export function suggestionsFor(context: ReturnType<Search>, question: string) {
  const more = context.scope && followUps[context.scope];
  const choices = more || (context.contact
    ? ['What has Lithira built?', 'What are his strengths?']
    : ['How does SignSpeak work?', 'How can I contact Lithira?', 'What’s his experience?']);
  const start = choices.indexOf(question) + 1;
  return [...choices.slice(start), ...choices.slice(0, start)].filter(q => q !== question).slice(0, 2);
}
