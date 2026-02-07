import React from 'react';

interface ProductCardProps {
  title: string;
  price: number;
  description: string;
}

export default function ProductCard({ title, price, description }: ProductCardProps) {
  return (
    <div className="product-card" style={{ border: '1px solid #e0e0e0', borderRadius: 8, padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ height: 120, background: '#f5f5f5', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9e9e9e' }}>
        Image
      </div>
      <h3 style={{ margin: 0, fontSize: 16 }}>{title}</h3>
      <p style={{ margin: 0, fontSize: 13, color: '#757575' }}>{description}</p>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
        <span style={{ fontWeight: 700, fontSize: 18 }}>${price.toFixed(2)}</span>
        <button
          className="add-to-cart"
          aria-label={`Add ${title} to cart`}
          style={{ padding: '6px 14px', background: '#4caf50', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13 }}
        >
          Add to Cart
        </button>
      </div>
    </div>
  );
}
