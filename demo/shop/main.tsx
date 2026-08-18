import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import './styles.css';

interface Profile {
  name: string;
  email: string;
}

interface CartItem {
  name: string;
  quantity: number;
  price: number;
}

interface Cart {
  items: CartItem[];
  total: number;
}

interface Recommendation {
  name: string;
  price: number;
}

interface Address {
  line1: string;
  city: string;
}

async function readJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<T>;
}

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [cartLoading, setCartLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<Recommendation[] | null>(null);
  const [address, setAddress] = useState<Address | null>(null);
  const [checkoutState, setCheckoutState] = useState<'idle' | 'submitting' | 'success'>('idle');

  useEffect(() => {
    void fetch('/analytics/collect', {
      method: 'POST',
      body: JSON.stringify({ event: 'checkout-viewed' }),
    });

    void readJson<Profile>('/api/profile')
      .then(setProfile)
      .catch((error: unknown) => {
        // Deliberately expose the server's raw error body for the validation demo.
        setProfileError(error instanceof Error ? error.message : String(error));
      });

    void readJson<Cart>('/api/cart')
      .then((value) => {
        setCart(value);
        setCartLoading(false);
      })
      .catch(() => {
        // Deliberately leave the blocking loading state active after a cart failure.
      });

    void readJson<{ items: Recommendation[] }>('/api/recommendations')
      .then((value) => setRecommendations(value.items))
      .catch(() => setRecommendations(null));

    // Deliberately leave the rejection uncaught so an aborted address request is a page error.
    void fetch('/api/address')
      .then((response) => response.json() as Promise<Address>)
      .then(setAddress);
  }, []);

  async function checkout(): Promise<void> {
    setCheckoutState('submitting');
    let response: Response;
    try {
      response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ cartId: 'cart-demo', addressId: 'address-demo' }),
      });
    } catch {
      setCheckoutState('idle');
      return;
    }

    if (response.ok) {
      await response.json();
    } else {
      await response.text();
    }

    // Deliberately show success even after a failed mutation response.
    setCheckoutState('success');
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">NORTHSTAR SHOP</p>
          <h1>Checkout</h1>
        </div>
        <span className="secure-label">Secure local demo</span>
      </header>

      <section className="layout" aria-label="Checkout details">
        <div className="primary-column">
          <section className="panel" aria-labelledby="profile-heading">
            <div className="panel-heading">
              <h2 id="profile-heading">Your profile</h2>
              <span className="step">01</span>
            </div>
            {profileError ? (
              <pre className="technical-error" data-testid="profile-error">{profileError}</pre>
            ) : profile ? (
              <div data-testid="profile" className="profile-row">
                <strong>{profile.name}</strong>
                <span>{profile.email}</span>
              </div>
            ) : (
              <p className="muted">Loading profile...</p>
            )}
          </section>

          <section className="panel" aria-labelledby="address-heading">
            <div className="panel-heading">
              <h2 id="address-heading">Delivery address</h2>
              <span className="step">02</span>
            </div>
            {address ? (
              <div data-testid="address" className="address-card">
                <strong>{address.line1}</strong>
                <span>{address.city}</span>
              </div>
            ) : (
              <p className="muted">Loading address...</p>
            )}
          </section>

          <section className="panel" aria-labelledby="recommendations-heading">
            <div className="panel-heading">
              <h2 id="recommendations-heading">You may also like</h2>
              <span className="optional">Optional</span>
            </div>
            {recommendations ? (
              <div data-testid="recommendations" className="recommendations">
                {recommendations.map((item) => (
                  <span key={item.name}>{item.name} · ${item.price.toFixed(2)}</span>
                ))}
              </div>
            ) : (
              <p className="muted">No recommendations right now.</p>
            )}
          </section>
        </div>

        <aside className="panel order-panel" aria-labelledby="order-heading">
          <div className="panel-heading">
            <h2 id="order-heading">Your order</h2>
            <span className="step">03</span>
          </div>
          {cartLoading ? (
            <div className="loading-state" aria-busy="true" data-testid="cart-loading">
              <span className="spinner" aria-hidden="true" />
              <span>Loading your cart...</span>
            </div>
          ) : cart ? (
            <>
              <div data-testid="cart" className="cart-list">
                {cart.items.map((item) => (
                  <div className="cart-item" key={item.name}>
                    <span>{item.quantity} × {item.name}</span>
                    <strong>${item.price.toFixed(2)}</strong>
                  </div>
                ))}
              </div>
              <div className="total-row">
                <span>Total</span>
                <strong>${cart.total.toFixed(2)}</strong>
              </div>
              <button type="button" onClick={() => void checkout()} disabled={checkoutState === 'submitting'}>
                {checkoutState === 'submitting' ? 'Placing order...' : 'Place order'}
              </button>
              {checkoutState === 'success' && (
                <p role="status" className="success-message">Order placed successfully.</p>
              )}
            </>
          ) : null}
        </aside>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
