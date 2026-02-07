import React, { useState } from 'react';

export default function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`Message sent from ${name}`);
  };

  return (
    <section style={{ marginTop: 40, padding: 24, background: '#fafafa', borderRadius: 8 }}>
      <h2>Contact Us</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 400 }}>
        <input
          id="contactName"
          type="text"
          placeholder="Your Name"
          aria-label="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: 4, fontSize: 14 }}
        />
        <input
          id="contactEmail"
          type="email"
          placeholder="Email Address"
          aria-label="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: 4, fontSize: 14 }}
        />
        <textarea
          id="contactMessage"
          placeholder="Your message..."
          aria-label="Your message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: 4, fontSize: 14, resize: 'vertical' }}
        />
        <button
          type="submit"
          aria-label="Send message"
          style={{ padding: '10px 20px', background: '#1976d2', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14, alignSelf: 'flex-start' }}
        >
          Send Message
        </button>
      </form>
    </section>
  );
}
