import { github, type Project } from './data';
import { createKnowledge, mentionedProjects } from './knowledge';
import { createConversation, suggestionsFor } from './conversation';

type Link = Pick<Project, 'title' | 'url'>;

const markdown = import.meta.glob<string>('../knowledge/**/*.md', {
  query: '?raw', import: 'default', eager: true,
});

function projectLink(project: Link) {
  const link = document.createElement('a');
  link.href = project.url;
  link.target = '_blank';
  link.rel = 'noopener';
  link.className = 'pf-project-link';
  link.textContent = project.title + ' ↗';
  return link;
}

export function setupChat(lab: HTMLElement, social: HTMLElement) {
  const profiles = Array.from(social.querySelectorAll<HTMLAnchorElement>('a[target]'), link => ({
    title: link.textContent.replace(' ↗', ''), url: link.href,
  })).sort((a, b) => Number(b.title === 'LinkedIn') - Number(a.title === 'LinkedIn'));

  function appendLinks(matches: Project[], extra: Link[]) {
    // Only catalog and profile links can become clickable.
    const links: Link[] = matches.slice(0, 3);
    if (matches.length === 1 && matches[0].source) {
      links.push({ title: 'Source code', url: matches[0].source });
    }
    links.push(...extra);
    if (links.length) {
      const row = document.createElement('div');
      row.append(...links.map(projectLink));
      answer.append(row);
    }
  }

  const form = lab.querySelector<HTMLFormElement>('.pf-composer')!;
  const input = form.querySelector('input')!;
  const submit = form.querySelector('button')!;
  const suggestions = lab.querySelector<HTMLElement>('.pf-suggestions')!;
  const conversation = lab.querySelector<HTMLElement>('.pf-conversation')!;
  const prompt = conversation.querySelector<HTMLElement>('.pf-question')!;
  const answer = conversation.querySelector<HTMLElement>('.pf-answer')!;
  const status = conversation.querySelector<HTMLElement>('.pf-answer-tools span')!;
  const starters = Array.from(suggestions.querySelectorAll('button'), button => button.textContent);
  let memory: ReturnType<typeof createConversation> | undefined;
  let pending: AbortController | undefined;

  function showSuggestions(questions: string[]) {
    suggestions.replaceChildren(...questions.map(question => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = question;
      return button;
    }));
    suggestions.hidden = false;
  }

  function updateForm() {
    submit.disabled = !pending && !input.value.trim();
    submit.textContent = pending ? '■' : '↑';
    submit.setAttribute('aria-label', pending ? 'Stop answer' : 'Ask');
    input.placeholder = conversation.hidden ? 'Ask about my work…' : 'Ask a follow-up…';
    answer.setAttribute('aria-busy', String(!!pending));
  }
  function stop() {
    if (!pending) return;
    pending.abort();
    pending = undefined;
    status.textContent = 'Stopped';
    if (!answer.textContent) answer.textContent = 'Answer stopped.';
    updateForm();
  }
  async function ask(question: string) {
    if (!question || pending) return;
    memory ??= createConversation(createKnowledge(Object.values(markdown)));
    const { context, body, complete } = memory.prepare(question);
    const controller = new AbortController();
    pending = controller;
    const timeout = window.setTimeout(() => controller.abort(), 18000);
    suggestions.hidden = true;
    conversation.hidden = false;
    prompt.textContent = question;
    const text = document.createTextNode('');
    answer.replaceChildren(text);
    status.textContent = 'Thinking…';
    input.value = '';
    updateForm();
    let frame = 0;
    let buffer = '';
    function flush() {
      if (pending === controller && buffer) text.appendData(buffer);
      buffer = '';
      frame = 0;
    }
    try {
      if (context.contact) {
        answer.textContent = context.answer;
        appendLinks([], profiles);
        status.textContent = 'Portfolio Assistant';
        return;
      }
      const response = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body), signal: controller.signal,
      });
      if (!response.ok || !response.body || !response.headers.get('content-type')?.startsWith('text/plain')) {
        throw new Error('Live chat unavailable');
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (pending !== controller) return;
        if (done) break;
        buffer += value;
        if (!frame) frame = requestAnimationFrame(flush);
        if (status.textContent !== 'Answering…') status.textContent = 'Answering…';
      }
      cancelAnimationFrame(frame);
      flush();
      if (!text.data.trim()) throw new Error('Empty response');
      const lower = text.data.toLowerCase();
      appendLinks(mentionedProjects(text.data), profiles.filter(p => lower.includes(p.title.toLowerCase())));
      status.textContent = 'Portfolio Assistant';
    } catch {
      if (pending !== controller) return;
      answer.textContent = context.answer;
      appendLinks(context.projects, context.catalog ? [github] : []);
      status.textContent = 'Live chat unavailable · Saved answer';
    } finally {
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
      if (pending === controller) {
        complete();
        showSuggestions(suggestionsFor(context, question));
        pending = undefined;
        updateForm();
      }
    }
  }
  conversation.querySelector('.pf-clear')!.addEventListener('click', () => {
    stop();
    memory?.clear();
    input.value = prompt.textContent = status.textContent = '';
    answer.replaceChildren();
    conversation.hidden = true;
    showSuggestions(starters);
    updateForm();
    input.focus({ preventScroll: true });
  });
  input.addEventListener('input', updateForm);
  // A phone keyboard can shrink the visible area without resizing the stage.
  // Scroll only AI Lab while typing so the gesture controller stays in place.
  const viewport = window.visualViewport;
  function revealComposer() {
    if (!viewport || document.activeElement !== input || viewport.scale !== 1 || !lab.closest('.pf-scene')) return;
    const visibleBottom = viewport.offsetTop + viewport.height;
    const available = visibleBottom - lab.getBoundingClientRect().top;
    lab.style.maxHeight = Math.max(120, available) + 'px';
    const overlap = form.getBoundingClientRect().bottom + 12 - visibleBottom;
    if (overlap > 0) lab.scrollTop += overlap;
  }
  input.addEventListener('focus', () => {
    viewport?.addEventListener('resize', revealComposer);
    requestAnimationFrame(revealComposer);
  });
  input.addEventListener('blur', () => {
    viewport?.removeEventListener('resize', revealComposer);
    lab.style.removeProperty('max-height');
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (pending) return stop();
    input.blur();
    void ask(input.value.trim());
  });
  suggestions.addEventListener('click', event => {
    if (event.target instanceof HTMLButtonElement) void ask(event.target.textContent);
  });
  return stop;
}
