import { github, macbook, projects, particleDemo, techSummaries, type Project } from './data';

type Link = Pick<Project, 'title' | 'url'>;
type Intent = [examples: string[], answer: string, links?: Link[]];
type Question = [prompt: string, answers: string[], correct: number, explanation: string];

function projectLink(project: Link) {
  const link = document.createElement('a');
  link.href = project.url;
  link.className = 'pf-project-link';
  link.textContent = project.title + ' ↗';
  return link;
}

export function setupLab(lab: HTMLElement, social: HTMLElement) {
  // The AI lab matches questions against local examples.
  const intents: Intent[] = [
    [['projects work portfolio demo links', 'show projects', 'what have you built'], 'Here are a few projects to explore.', [...projects.slice(0, 3), github]],
    ...projects.filter(project => project.image).map((project): Intent => [
      [project.title, project.source!.split('/').pop()!], project.description, [project, { title: 'Source code', url: project.source! }],
    ]),
    [['macbook apple product rotation', 'how does macbook rotate', '3d laptop scroll gsap', 'macbook github code source'], macbook.description, [macbook, {title: 'Source code', url: macbook.source}]],
    [['particles study rendering comparison', 'webgl animation', 'particle logos'], 'I scatter the points of one logo across the screen, then move them into the shape of the next one.', [particleDemo]],
    [['light effects', 'glow sun cyan gradient', 'scroll animation'], 'After the last logo, the particles fade as cyan light rises from below. The next glow comes from above.'],
    [['tech stack', 'skills tools languages', 'what technologies do you use', 'frontend developer'], 'I use React, Tailwind CSS and Three.js. This portfolio uses TypeScript, WebGL and GSAP ScrollTrigger.'],
    [['react components hooks'], techSummaries[0]],
    [['tailwind css responsive design'], techSummaries[1]],
    [['three.js 3d', 'three js camera controls'], techSummaries[2]],
    [['who are you', 'about lithira', 'hello hi'], 'I’m Lithira’s portfolio assistant. Ask me about the projects, tools or scroll effects.'],
    [['ai model how do you work', 'chat assistant'], 'I compare your question with short examples stored on this page and choose the closest prepared answer.'],
    [['contact linkedin github social profile'], 'Find Lithira on', Array.from(social.querySelectorAll<HTMLAnchorElement>('a[target]'), link => ({title: link.textContent.replace(' ↗', ''), url: link.href}))],
  ];
  function words(text: string) {
    return new Set((text.toLowerCase().match(/[a-z0-9]+/g) || [])
      .filter(token => !/^(a|s|is|the|an|do|does|i|my|and|how|it|your|are|what|you|me|about|for|in|can|to|tell|of|on)$/.test(token))
      .map(token => token.replace(/s$/, '')));
  }
  const examples = intents.flatMap(([samples, reply, links]) =>
    samples.map(sample => ({ tokens: words(sample), reply, links })));
  function chatReply(question: string) {
    const query = words(question);
    let best, score = 0;
    for (const example of examples) {
      let matches = 0;
      for (const token of example.tokens) if (query.has(token)) matches++;
      const similarity = matches / Math.sqrt(example.tokens.size * query.size || 1);
      if (similarity > score) { best = example; score = similarity; }
    }
    const answer = document.createElement('p');
    answer.textContent = best?.reply || 'Try asking about the MacBook project, the particle effects or my tech stack.';
    for (const project of best?.links || []) answer.append(projectLink(project));
    return answer;
  }

  const assistant = lab.querySelector<HTMLElement>('.pf-assistant')!;
  const labForm = assistant.querySelector<HTMLFormElement>('form')!;
  const labInput = labForm.querySelector<HTMLInputElement>('input')!;
  const labAnswer = assistant.querySelector<HTMLElement>('.pf-answer')!;
  function askLab(question: string) {
    if (!question) return;
    labInput.value = question;
    labForm.querySelector<HTMLButtonElement>('button')!.disabled = false;
    labAnswer.replaceChildren(chatReply(question));
    if (lab.scrollHeight > lab.clientHeight) lab.scrollTop = lab.scrollHeight;
  }
  labInput.addEventListener('input', () => {
    labForm.querySelector<HTMLButtonElement>('button')!.disabled = !labInput.value.trim();
    if (!labInput.value.trim()) labAnswer.replaceChildren();
  });
  labForm.addEventListener('submit', event => {
    event.preventDefault();
    labInput.blur();
    askLab(labInput.value.trim());
  });
  assistant.querySelectorAll<HTMLButtonElement>('.pf-suggestions button').forEach(button =>
    button.addEventListener('click', () => askLab(button.textContent)));

  const quizzes: Question[][] = [
    [
      ['Which hook stores a counter between renders?', ['useEffect', 'useState', 'useId'], 1, 'useState keeps a value and gives you a function to update it.'],
      ['What helps React track items when a list changes order?', ['A stable key', 'A CSS class', 'A title'], 0, 'A stable key identifies each item even when its position changes.'],
      ['How does a parent pass data to a child component?', ['Selectors', 'Events only', 'Props'], 2, 'Props are inputs a parent supplies to a child.'],
    ],
    [
      ['Which object determines the viewpoint of a scene?', ['Light', 'Mesh', 'Camera'], 2, 'The camera sets the viewpoint and projection.'],
      ['What defines a mesh’s shape?', ['Geometry', 'Material', 'Texture'], 0, 'Geometry stores the vertices that define the shape.'],
      ['Which object draws a cloud of individual points?', ['Line', 'Points', 'Group'], 1, 'Three.js renders a Points object as a collection of particles.'],
    ],
  ];
  const quiz = lab.querySelector<HTMLElement>('.pf-quiz')!;
  const quizTitle = quiz.querySelector<HTMLElement>('h3')!;
  const choices = quiz.querySelector<HTMLElement>('.pf-choices')!;
  const feedback = quiz.querySelector<HTMLElement>('.pf-feedback')!;
  const next = quiz.querySelector<HTMLButtonElement>('.pf-next')!;
  const quizButtons = [...assistant.querySelectorAll<HTMLButtonElement>('.pf-quiz-list button')];
  let topicIndex = 0, questionIndex = 0, score = 0;
  function showQuestion() {
    const questions = quizzes[topicIndex];
    const finished = questionIndex === questions.length;
    quiz.querySelector<HTMLElement>('.pf-quiz-count')!.textContent = finished ? 'Quiz complete' :
      'Question ' + (questionIndex + 1) + ' of ' + questions.length;
    choices.replaceChildren();
    feedback.textContent = '';
    next.hidden = !finished;
    next.textContent = finished ? 'Try again' : questionIndex === questions.length - 1 ? 'See score →' : 'Next question →';
    if (finished) {
      quizTitle.textContent = score + ' out of ' + questions.length + ' correct';
    } else {
      const [question, options, correct, explanation] = questions[questionIndex];
      quizTitle.textContent = question;
      options.forEach((option, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = option;
        button.addEventListener('click', () => {
          for (const choice of choices.querySelectorAll<HTMLButtonElement>('button')) choice.disabled = true;
          choices.children[correct].classList.add('is-right');
          if (i === correct) score++;
          else button.classList.add('is-wrong');
          feedback.textContent = (i === correct ? 'Correct! ' : 'The answer is ' + options[correct] + '. ') + explanation;
          next.hidden = false;
          next.focus({ preventScroll: true });
        });
        choices.append(button);
      });
    }
    quizTitle.focus({ preventScroll: true });
  }
  function startQuiz(index: number) {
    topicIndex = index;
    questionIndex = score = 0;
    assistant.hidden = true;
    quiz.hidden = false;
    lab.querySelector<HTMLElement>('h2')!.firstChild!.textContent = index ? 'Three.js quiz' : 'React quiz';
    showQuestion();
  }
  quizButtons.forEach((button, index) => button.addEventListener('click', () => startQuiz(index)));
  next.addEventListener('click', () => {
    if (questionIndex === quizzes[topicIndex].length) return startQuiz(topicIndex);
    questionIndex++;
    showQuestion();
  });
  quiz.querySelector<HTMLElement>('.pf-quit')!.addEventListener('click', () => {
    quiz.hidden = true;
    assistant.hidden = false;
    lab.querySelector<HTMLElement>('h2')!.firstChild!.textContent = 'Ask my AI';
    quizButtons[topicIndex].focus({ preventScroll: true });
  });

}
