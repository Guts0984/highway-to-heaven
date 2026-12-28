# F8. Support chat

A passenger asks a question. The AI answers first, and a human takes over when needed.

**Starts with:** login (F1), bookings (F4).
**Not included:** attachments, chat for guests, AI that changes anything.

## 1. What must always be true

1. The AI only reads. It can't cancel, refund or book.
2. The AI sees only the bookings of the person it talks to.
3. If the AI fails, a human gets the chat.
4. No message is lost when a connection drops.

## 2. The normal path

```text
Passenger asks: "Can I cancel my flight?"
        ↓
api saves the message and leaves a job
        ↓
worker sends the question to Gemini
        ↓
Gemini asks for the passenger's bookings,
and the worker gives them
        ↓
The answer appears in the chat
        ↓
Passenger writes: "I want a human"
        ↓
The chat appears in the agents' queue
        ↓
An agent answers live
```

The AI works in the worker, so a slow answer never blocks the api.

## 3. States

```text
A new chat is WithAI. From there:

WithAI           →  WaitingForAgent   asked for a human,
                                      or the AI failed
WaitingForAgent  →  WithAgent         an agent takes it
Any of them      →  Closed
```

Writing in a closed chat starts a new one.

## 4. The AI

**Which one answers:**

```text
Gemini
        ↓  error, limit reached, or over 20 seconds
Ollama, if it is running
        ↓  fails or is off
Human agent
```

**What it can use:**

- `getMyBookings`: Route, dates, fare, status
- `getFlightStatus`: Status, gate, times
- `searchHelp`: Airport info and fare rules
- `askForAgent`: Hands the chat to a human

**Safety:**

- **The user comes from the login, never from the AI.** So "show me Anna's bookings" finds nothing.
- Names, emails and birth dates aren't sent to Gemini, because Google may use free-tier data. The chat says that an AI is answering and asks people not to type personal data.
- At most 5 tool calls per answer and the last 20 messages as context.
- Answers are shown as plain text, never as HTML.
- 20 AI messages per hour per user. After that, the chat offers a human.

**Check first:** create the Gemini key and confirm that the free tier really covers this model. We only read that on other websites, not on Google's own.

## 5. What can go wrong

- **Two agents take the same chat:** The first gets it, the second sees "Already taken"
- **Passenger loses the connection:** On return, the page loads every message after the last one it has
- **Message sent twice because of a bad network:** Each message has an ID from the browser, the second is ignored
- **Passenger asks for a human while the AI is writing:** The late AI answer is thrown away
- **Agent replies while the passenger is away:** Email after 2 minutes if it's still unread
- **No agent is there:** The chat waits, and the passenger is told they'll get an email

## 6. Endpoints

- `POST /conversations`: Starts a chat
- `GET /conversations/{id}/messages?after=`: Messages, also after a reconnect
- `POST /conversations/{id}/messages`: Sends a message
- `POST /conversations/{id}/handoff`: "I want a human"
- `GET /staff/conversations`: Queue and own chats
- `POST /staff/conversations/{id}/take`, `/close`: Agent actions

**Live:** `message.created`, `conversation.updated`, `typing`. Typing isn't saved. Before a browser may listen to a chat, the server checks that the chat belongs to that user or agent.

## 7. Tables

- `conversation`: `user_id`, `agent_id`, `status`
- `message`: `conversation_id` + `client_id` unique, author (passenger, AI, agent), text, `read_at`

## 8. Pages

- **Chat window:** On every page after login: messages, typing, "Talk to a human"
- **Staff: support:** Queue, open chat, the passenger's bookings next to it

## 9. Who builds what, in order

A finished step gets **Done** at the end of its line.

- **F8.1** Claude: tables, states, endpoints, live messages. Deleting an account also deletes its messages
- **F8.2** **Owner, task A:** chat window
- **F8.3** Claude: `LlmPort`, Gemini, Ollama and fake adapters, `getFlightStatus` as the example
- **F8.4** **Owner, task B:** `getMyBookings` tool
- **F8.5** Claude: handoff, agent pages, email
- **F8.6** Both: e2e test, review, deploy

### Task A: chat window (frontend)

Message list, input, sending, live messages, typing, scrolling to the newest. A sent message appears at once and shows an error with "Try again" if it fails.

**You learn:** showing a result before the server confirms it, and handling failure.

### Task B: `getMyBookings` (backend, module boundaries)

A tool for the AI. It takes the user from the login, calls the booking module's public interface and returns only the allowed fields.

**You learn:** one module using another without touching its tables, and never trusting input from an AI.

## 10. Tests

All tests use the fake AI, never Gemini.

**Unit**

- Allowed state changes

**Integration**

- Gemini fails: Ollama is asked. Both fail: a human gets the chat.
- The AI asks for another user's bookings: it gets only the current user's
- The data sent to the AI contains no name, email or birth date
- Two agents take one chat: one succeeds
- Passenger on api 1 and agent on api 2 see each other's messages

**e2e**

- Ask the AI, ask for a human, the agent answers, close

## 11. Done when

- [ ] The AI answers a question about a real demo booking
- [ ] With the AI switched off, the chat still reaches a human
- [ ] Reloading the page loses nothing
