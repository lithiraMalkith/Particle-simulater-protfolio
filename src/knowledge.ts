import { projects, type Project } from './data.js';

// Only the curated paragraphs above "Sources" are answer material. The links
// and file paths below it are an audit trail for maintainers.
function sections(markdown: string) {
  const [title, ...parts] = markdown.replace(/\r/g, '').split('\n## Sources')[0].split('\n## ');
  return {
    title: title.replace(/^# /, '').trim(),
    notes: parts.map(part => {
      const [heading, ...lines] = part.split('\n');
      const text = lines.join(' ').trim();
      return { heading, tags: words(heading), body: words(text), text };
    }),
  };
}

const synonyms = new Map(Object.entries({
  ml: 'machine learning', asr: 'transcription', stt: 'transcription', trainning: 'training',
  train: 'training', trained: 'training', retrained: 'training', finetuned: 'tuning', tuned: 'tuning',
  modified: 'modification', modify: 'modification', modifying: 'modification', modifiying: 'modification',
  classifiers: 'classifier', algorithms: 'algorithm', models: 'model', evaluated: 'evaluation',
  score: 'accuracy', f1: 'accuracy', speakers: 'validation', features: 'feature', data: 'dataset',
  preprocess: 'preprocessing', labels: 'recording', signs: 'sign', recordings: 'recording', collect: 'collection',
  api: 'backend', server: 'backend', database: 'backend', stack: 'architecture', tech: 'architecture',
  stock: 'inventory', sizes: 'inventory', shipping: 'delivery', coupon: 'discounts', discount: 'discounts',
  rotate: 'rotation', rotates: 'rotation', scrolling: 'scroll', reservations: 'reservation',
  payment: 'payments', tickets: 'ticket', book: 'booking', orders: 'order', animations: 'animation',
  performance: 'optimization', challenges: 'challenge', switch: 'switching',
  scored: 'accuracy', scores: 'accuracy', results: 'accuracy', metrics: 'accuracy', accurate: 'accuracy',
  validate: 'validation', validated: 'validation', winner: 'selection', won: 'selection', selected: 'selection',
  classify: 'classifier', emotions: 'emotion', voices: 'recording',
  technologies: 'architecture', technology: 'architecture',
  price: 'prices', pricing: 'prices', images: 'image', uploads: 'upload', carts: 'cart',
  turns: 'rotation', rendering: 'render', rendered: 'render', scrolls: 'scroll',
  bookings: 'booking', filter: 'filters', size: 'inventory', switches: 'switching',
  particles: 'particle', animated: 'animation', animate: 'animation', transcribe: 'transcription',
  contribute: 'contribution', contributed: 'contribution', contributions: 'contribution', responsibilities: 'role',
  fast: 'speed', milliseconds: 'latency', p95: 'latency', understand: 'comprehension', understandable: 'comprehension',
  deployed: 'deployment', hosted: 'deployment', library: 'libraries', framework: 'frameworks',
  evaluate: 'evaluation', tested: 'evaluation', test: 'evaluation', measure: 'evaluation',
  limitations: 'limitation', drawbacks: 'limitation', limits: 'limitation', problems: 'challenge',
  adapt: 'modification', adapted: 'modification', changed: 'modification', change: 'modification',
}));

function words(text: string) {
  const tokens = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const ignore = /^(a|an|as|the|are|in|and|of|what|which|how|about|with|or|is|it|its|do|does|did|this|to|i|he|his|use|uses|used|from|for|on|by|that|can|app|project|was|were|at|has|have|you|s|there|be|when|if|any|work)$/;
  return new Set(tokens.filter(word => !ignore.test(word)).flatMap(word => (synonyms.get(word) ?? word).split(' ')));
}

const aliases = projects.map(project => {
  const labels = [project.title, project.source?.split('/').pop() ?? project.title];
  if (project.title === 'MacBook Pro') labels.push('MacBook');
  if (project.title === 'Ceylon Wall Decor') labels.push('Ceylon Wall Deco');
  const patterns = labels.map(label => label.toLowerCase().replace(/[^a-z0-9]/g, '').split('').join('[\\s-]*'));
  return { project, pattern: new RegExp('\\b(?:' + patterns.join('|') + ')\\b', 'i') };
});

export function mentionedProjects(text: string) {
  return aliases.filter(({ pattern }) => pattern.test(text)).map(({ project }) => project);
}

type Result = {
  answer: string;
  facts: string[];
  projects: Project[];
  scope?: string;
  contact?: boolean;
  catalog?: boolean;
  needsPrevious?: boolean;
};

const unknown = 'That detail isn’t listed here. You can ask Lithira directly on LinkedIn.';
const personal = /\b(salary|hourly|rates?|pricing|availability|available for|age|degree|awards?|achievements?|address|years|gpa|graduat\w*|team size|sole developer|spoken languages|languages does he speak)\b/i;
// Handle direct requests locally, even when the visitor misspells "contact".
// Project contact forms, phone performance and project GitHub links stay searchable.
function asksForContact(question: string, project: boolean) {
  const text = question.toLowerCase().replace(/\b(conatct|contatc|contcat|contct|cantact|contect)\b/g, 'contact');
  if (/\bwhy (should|would) (i|we) hire\b/.test(text)) return false;
  if (/\b(contact (number|no|info\w*|details)|(?:phone|mobile|cell|telephone)\s*(?:no|number)|e[- ]?mail|whats\s?app|linked ?in)\b/.test(text)) return true;
  if (/\b(reach (him|you|lithira|out)|get in touch|(?:contact|call|message|hire|connect with) (him|you|lithira)|(?:his|your|lithira.s) (?:phone|number|mobile)|collaborate with)\b/.test(text)) return true;
  if (project || /\b(contact (form|page|route|api|endpoint|inquiries)|github (repo\w*|source)|source code)\b/.test(text)) return false;
  return /\b(contact|socials?|github|git hub|contacting|telephone|phone no|reachable|collaborations?)\b/.test(text)
    || /^(?:phone|mobile|number|call)[ ?!.]*$/.test(text);
}
const profileTopics: [RegExp, string][] = [
  [/\b(strengths?|good at|stand out|why (?:should|would) (?:i|we) hire|best work|strongest)\b/i, 'Strengths'],
  [/\b(university|sliit|college|where did he study|where does he study)\b/i, 'Research'],
  [/\b(3d|three\.?js|animation|webgl|react three fiber)\b/i, 'Animation'],
  [/\b(o[ /.-]?l|ordinary level)\b/i, 'Ordinary'],
  [/\b(a[ /.-]?l|advanced level)\b/i, 'Advanced'],
  [/\b(speciali[sz]ation|deep ?learning\.?ai|courses?|coursework|education|academic background|qualifications?|certifications?|certificates?)\b/i, 'Coursework'],
  [/\b(interns?|internships?|code ?zela|work experience|professional experience|employ\w*|job history|worked at|worked for)\b/i, 'Experience'],
  [/\b(backend|server.side|databases?|apis?|full.stack)\b/i, 'Backend'],
  [/\b(machine learning|ml|ai projects?|artificial intelligence|research)\b/i, 'Machine'],
  [/\b(assistant|chatbot|ai lab|gpt|quizz?es|quiz|chat)\b/i, 'Assistant'],
  [/\b(mobile|performance|optimi[sz]\w*|frame rate|fps)\b/i, 'Performance'],
  [/\b(particles?|glow|lights?|logos?|effects?)\b/i, 'Particle'],
  [/\bexperience\b/i, 'Experience'],
  [/\b(stack|skills?|technology|technologies|tools|frontend|react|tailwind|three\.?js|gsap|portfolio|hello|hi|who)\b/i, 'Skills'],
];

export function createKnowledge(markdown: string[]) {
  const docs = new Map(markdown.map(sections).map(doc => [doc.title, doc.notes]));
  for (const title of ['Lithira', ...projects.map(project => project.title)]) {
    if (!docs.get(title)?.length) throw new Error('Missing portfolio notes for ' + title);
  }
  const profile = docs.get('Lithira')!;
  return (question: string, previous = '', scope?: string): Result => {
    const explicit = mentionedProjects(question);
    const prior = mentionedProjects(previous);
    const last = projects.find(p => p.title === scope) ?? (prior.length === 1 ? prior[0] : undefined);
    if (asksForContact(question, !!explicit.length)) {
      const answer = profile.find(note => note.heading.startsWith('Contact'))!.text;
      return { answer, facts: [answer], projects: [], contact: true };
    }
    if (!explicit.length && /\b(looking for|seeking|career goals?|preferred roles?|open to|availability|available for|accepting work|cv|resume|résumé)\b/i.test(question)) {
      const answer = 'Message Lithira on LinkedIn to discuss a role, check his availability or request his résumé.';
      return { answer, facts: [answer], projects: [], contact: true };
    }
    let topic = profileTopics.find(([pattern]) => pattern.test(question))?.[1];
    const followUp = /\b(it|its|that|there|those|these|they|same|used|which model|what about|(this|other|previous|earlier|first) (app|project|one)|did he|did lithira)\b/i.test(question);
    const general = /\b(your|his|lithira|portfolio|projects?|skills?|experience|contact|linkedin)\b/i.test(question);
    let selected = explicit.slice(0, 3);
    if (!selected.length && /\b(whisper|sinhala|sign language|emotion classifier|gloss|wav2vec2|meralion)\b/i.test(question)) {
      selected = [projects.find(p => p.title === 'SignSpeak')!];
    }
    const role = /\b(roles?|contribut\w*|responsibilit\w*|worked alone|sole developer|who (worked on|handled|did|developed|built)|what did (he|lithira) work on)\b/i.test(question);
    if (!last && !topic && (role || followUp)) {
      topic = profileTopics.find(([pattern]) => pattern.test(previous))?.[1];
    }
    const projectTopic = !topic || topic === 'Backend' || topic === 'Machine' || topic === 'Animation' ||
      (followUp && ['Particle', 'Skills', 'Performance'].includes(topic));
    const continuing = !selected.length && !!last && (!general || followUp || role) && projectTopic;
    if (continuing) {
      selected = [last];
    }
    if ((!explicit.length && personal.test(question) && !role && !/\b(frame rate|refresh rate)\b/i.test(question)) ||
        (role && topic !== 'Experience' && selected[0]?.title !== 'SignSpeak')) {
      return { answer: unknown, facts: [unknown], projects: [], contact: true };
    }
    if (!selected.length && topic) {
      const topics = /\b(education|academic background)\b/i.test(question) ? ['Coursework', 'Ordinary', 'Advanced']
        : /\b(o[ /.-]?l|ordinary level)\b/i.test(question) && /\b(a[ /.-]?l|advanced level)\b/i.test(question)
          ? ['Ordinary', 'Advanced'] : [topic];
      const answer = topics.map(prefix => profile.find(note => note.heading.startsWith(prefix))!.text).join(' ');
      const related = mentionedProjects(answer);
      return { answer, facts: [answer], projects: related,
        scope: related.length === 1 ? related[0].title : undefined };
    }
    if (!selected.length && /\b(projects?|work|built|demos?|examples?|showcase|creat\w*)\b/i.test(question)) {
      return {
        answer: 'Here are some projects to explore.', projects: projects.slice(0, 3), catalog: true,
        facts: projects.map(p => p.title + ' — ' + p.description),
      };
    }
    if (!selected.length) {
      return { answer: 'I don’t have that information. Try asking about SignSpeak, New Step or the tools behind this site.',
        facts: [], projects: [] };
    }
    // Keep the project across topics. Only repeat a prior question for a
    // request like "Tell me more" that depends on its exact wording.
    const needsPrevious = continuing && /^(?:can you |please )?(?:elaborate|explain (?:that|more)|tell me more|more details?|go on|why|how)[ .?!]*$/i.test(question);
    const subject = needsPrevious ? previous : question;
    // Remove names so "sign speak" doesn't boost the dictionary section.
    const query = words(aliases.reduce((q, { pattern }) => q.replace(pattern, ' '), subject));
    if (selected[0].title === 'SignSpeak' && !query.size && /\bhow\b/i.test(question)) {
      query.add('pipeline');
      query.add('transcript');
    }
    const facts: string[] = [];
    const answers = selected.map(project => {
      const notes = docs.get(project.title)!;
      const ranked = notes.map(note => {
        let score = 0;
        for (const word of query) {
          if (note.tags.has(word)) score += 4;
          else if (note.body.has(word)) score++;
        }
        if ((query.has('accuracy') || query.has('evaluation')) && note.tags.has('validation')) score += 8;
        if (query.has('selection') && note.tags.has('selection')) score += 4;
        if (query.has('whisper') && note.tags.has('whisper')) score += 4;
        if (role && note.tags.has('role')) score += 8;
        return { note, score };
      }).sort((a, b) => b.score - a.score);
      const best = ranked.filter(item => item.score > 0).slice(0, selected.length === 1 ? 3 : 1);
      const detail = best.length ? best : ranked.slice(0, 2);
      facts.push([project.title + ' — ' + project.description, ...detail.map(item => item.note.text)].join('\n'));
      const text = best[0]?.note.text ?? project.description;
      return selected.length > 1 ? project.title + ' — ' + text : text;
    });
    return { answer: answers.join('\n\n'), facts, projects: selected,
      scope: selected.length === 1 ? selected[0].title : undefined, needsPrevious };
  };
}
