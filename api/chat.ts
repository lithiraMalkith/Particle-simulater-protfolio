import { createChat } from '../server/chat.js';

const chat = createChat(process.env.AI_GATEWAY_API_KEY);

export default {
  fetch(request: Request) {
    return chat(request, request.headers.get('x-vercel-forwarded-for') ?? 'unknown');
  },
};
