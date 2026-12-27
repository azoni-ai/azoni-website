import React from 'react';
import { Link } from 'react-router-dom';
import { useChat } from '../../hooks/useChat';
import plainText from '../../utils/plainText';

const SUGGESTIONS = [
  "What has Charlton built?",
  "How could AI help my business?",
  "How does this chatbot work?",
];

// What an answer drew on, as the chat page lists it.
const sourcesOf = (m) => [...new Set([
  'Current profile',
  ...(m.rag.topChunks || []).map((chunk) => chunk.title).filter(Boolean),
  ...(m.fitness?.enabled ? ['Live app data'] : []),
])];

// The small chat window behind the button (FloatingAssistant). It asks and logs through
// the same hook as the chat page, so both give the same answers from the same model.
const HeroChatPrompt = ({ floating = false, autoFocus = false }) => {
  const { messages, input, setInput, isLoading, messagesEndRef, sendMessage } = useChat();

  // The hook opens with the chat page's greeting. This window has its own intro, so its
  // conversation starts at the visitor's first question.
  const firstQuestion = messages.findIndex((m) => m.role === 'user');
  const conversation = firstQuestion === -1 ? [] : messages.slice(firstQuestion);
  const waiting = isLoading && !conversation[conversation.length - 1]?.streaming;

  const onSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const suggestions = <div className="hero-chat-suggestions" aria-label="Suggested questions">
    {SUGGESTIONS.map(s => <button key={s} type="button" className="hero-chat-suggestion" onClick={() => sendMessage(s)} disabled={isLoading}>{s}</button>)}
  </div>;

  return (
    <div className="hero-chat" aria-label="Azoni AI chat">
      {floating && conversation.length === 0 && <div className="hero-chat-start"><p className="hero-chat-intro">Hi, I&rsquo;m Azoni AI. Ask about Charlton&rsquo;s work or an idea for your business.</p>{suggestions}</div>}
      <form className="hero-chat-form" onSubmit={onSubmit}>
        <label className="hero-chat-label" htmlFor="hero-chat-input">
          Ask the Azoni assistant
        </label>
        <div className="hero-chat-inputwrap">
          {/* Stays open for typing while an answer arrives; sending waits for it. */}
          <input
            id="hero-chat-input"
            className="hero-chat-input"
            type="text"
            placeholder="Ask a question"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            autoComplete="off"
            autoFocus={autoFocus}
            maxLength={12000}
          />
          <button
            type="submit"
            className="hero-chat-send"
            disabled={isLoading || !input.trim()}
            aria-label="Send question"
          >
            {isLoading ? (
              <span className="hero-chat-spinner" aria-hidden="true" />
            ) : (
              <span aria-hidden="true">→</span>
            )}
          </button>
        </div>

        {!floating && conversation.length === 0 && suggestions}
      </form>

      {conversation.length > 0 && (
        <div className="hero-chat-thread" role="log" aria-label="Chat conversation" aria-live="polite" aria-busy={isLoading}>
          {conversation.map((m, i) => (
            <div key={i} className={`hero-chat-msg hero-chat-msg--${m.role}`}>
              {m.role === 'user' ? (
                <p className="hero-chat-msg-body hero-chat-msg-body--user">{m.content}</p>
              ) : (
                <div className="hero-chat-msg-body hero-chat-msg-body--assistant">
                  <p className="hero-chat-msg-label">Azoni AI</p>
                  {m.streaming && !m.content ? (
                    <p className="hero-chat-msg-text--dim">{m.status || 'Looking into that…'}</p>
                  ) : (
                    <div className="hero-chat-msg-text">
                      {plainText(m.content, m.streaming).split('\n').filter((line) => line.trim()).map((line, idx) => (
                        <p key={idx}>{line}</p>
                      ))}
                    </div>
                  )}
                  {m.rag && !m.streaming && <details className="hero-chat-answer-details"><summary>Sources and details</summary>
                    <p className="hero-chat-msg-sources">
                      <span className="hero-chat-msg-sources-label">Drew from</span>
                      {sourcesOf(m).map((title) => <span key={title} className="hero-chat-msg-source-chip">{title}</span>)}
                    </p>
                    {m.usage?.modelName && <p className="hero-chat-msg-meta">Written by {m.usage.modelName}</p>}
                  </details>}
                </div>
              )}
            </div>
          ))}
          {waiting && (
            <div className="hero-chat-msg hero-chat-msg--assistant">
              <div className="hero-chat-msg-body hero-chat-msg-body--assistant hero-chat-msg-body--loading">
                <p className="hero-chat-msg-label">Azoni AI</p>
                <p className="hero-chat-msg-text--dim">Looking into that…</p>
              </div>
            </div>
          )}
          {!isLoading && <div className="hero-chat-cta-row">
            {/* Carry the whole thread into the full chat via router state, so the
                conversation continues instead of re-asking the question from scratch.
                Both use this tab's session id, so the log keeps them together. */}
            <Link
              to="/chat"
              state={{ heroThread: conversation.map(({ role, content }) => ({ role, content })) }}
              className="hero-chat-continue"
            >
              Continue in full chat →
            </Link>
          </div>}
          {/* Only marks this thread as the one to scroll; hidden, so it takes no room. */}
          <span ref={messagesEndRef} hidden />
        </div>
      )}
    </div>
  );
};

export default HeroChatPrompt;
