import React from 'react';

export default function Header() {
  return (
    <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid #e0e0e0', marginBottom: 24 }}>
      <h1 style={{ margin: 0, fontSize: 24 }}>Demo Store</h1>
      <nav style={{ display: 'flex', gap: 16 }}>
        <a href="#" style={{ color: '#1976d2', textDecoration: 'none' }}>Home</a>
        <a href="#" style={{ color: '#1976d2', textDecoration: 'none' }}>Products</a>
        <a href="#" style={{ color: '#1976d2', textDecoration: 'none' }}>About</a>
      </nav>
      <button
        id="loginBtn"
        aria-label="Log in to your account"
        style={{ padding: '8px 20px', background: '#1976d2', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 }}
      >
        Log In
      </button>
    </header>
  );
}
