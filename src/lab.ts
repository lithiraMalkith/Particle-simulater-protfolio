import { setupChat } from './chat';

type Question = [prompt: string, answers: string[], correct: number, explanation: string];

export function setupLab(lab: HTMLElement, social: HTMLElement) {
  const assistant = lab.querySelector<HTMLElement>('.pf-assistant')!;
  const stopChat = setupChat(lab, social);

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
    stopChat();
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
