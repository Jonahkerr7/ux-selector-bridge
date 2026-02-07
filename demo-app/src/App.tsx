import React from 'react';
import Header from './components/Header';
import ProductCard from './components/ProductCard';
import ContactForm from './components/ContactForm';

export default function App() {
  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <Header />
      <main>
        <h2>Products</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
          <ProductCard
            title="Wireless Headphones"
            price={79.99}
            description="Premium sound quality with noise cancellation"
          />
          <ProductCard
            title="Smart Watch"
            price={199.99}
            description="Track your fitness and stay connected"
          />
          <ProductCard
            title="Bluetooth Speaker"
            price={49.99}
            description="Portable speaker with 12-hour battery life"
          />
        </div>
        <ContactForm />
      </main>
    </div>
  );
}
