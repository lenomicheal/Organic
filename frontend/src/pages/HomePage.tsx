import { Link } from "react-router-dom";

export function HomePage() {
  return (
    <div className="page-container">
      <section className="hero-panel">
        <div className="hero-copy">
          <span className="eyebrow">Good food, thoughtfully picked</span>
          <h1>Fresh choices for your everyday table.</h1>
          <p>
            Explore quality essentials, place your order in a few easy steps,
            and follow its journey in real time.
          </p>
          <Link className="button" to="/products">
            Explore products
          </Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <span className="hero-leaf leaf-one" />
          <span className="hero-leaf leaf-two" />
          <span className="hero-circle">Fresh<br />daily</span>
        </div>
      </section>
      <section className="benefit-row" aria-label="Store benefits">
        <article>
          <span className="benefit-icon">01</span>
          <div>
            <h2>Carefully selected</h2>
            <p>Everyday products, easy to browse.</p>
          </div>
        </article>
        <article>
          <span className="benefit-icon">02</span>
          <div>
            <h2>Simple checkout</h2>
            <p>Review your cart before placing an order.</p>
          </div>
        </article>
        <article>
          <span className="benefit-icon">03</span>
          <div>
            <h2>Live order updates</h2>
            <p>Follow each step from placed to delivered.</p>
          </div>
        </article>
      </section>
    </div>
  );
}
